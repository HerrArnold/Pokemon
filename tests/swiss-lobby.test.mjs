import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequest } from '../functions/api/[[route]].js';

function fixture(tournaments=true) {
  const db = new DatabaseSync(':memory:');
  const migrations = ['schema','lobbies','mes-lobbies','lobby-requests','matches','results'];
  if (tournaments) migrations.push('swiss-tournaments');
  for (const name of migrations) db.exec(readFileSync(new URL('../db/'+name+'.sql',import.meta.url),'utf8'));
  const env = {
    TCG_DB: {
      prepare(sql) {
        const statement=db.prepare(sql);
        const bind=(...args)=>({
          first:async()=>statement.get(...args),
          all:async()=>({results:statement.all(...args)}),
          run:async()=>({meta:statement.run(...args)}),
          runInBatch:()=>({meta:statement.run(...args)})
        });
        return {bind,...bind()};
      },
      async batch(queries) {
        db.exec('BEGIN');
        try {
          // D1 executes each batch as one SQLite transaction.
          const output=queries.map(query=>query.runInBatch());
          db.exec('COMMIT');
          return output;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      }
    },
    LERNSAFARI_SERVICE: {
      async fetch(url,options) {
        if (url.endsWith('/admin-session')&&options.headers['X-Safari-Admin']==='fixture') return Response.json({ok:true});
        const token=options.headers.Authorization?.replace('Bearer ','');
        return token ? Response.json({username:token,role:'child'}) : new Response(null,{status:401});
      }
    }
  };
  const origin='https://arena.test';
  async function call(route, token, body, expected=200) {
    const request=new Request(origin+'/api/'+route,{
      method:body===undefined?'GET':'POST',
      headers:{Origin:origin,...(token?{Cookie:'tcg_session='+encodeURIComponent(token)}:{}),'Content-Type':'application/json'},
      body:body===undefined?undefined:JSON.stringify(body)
    });
    const response=await onRequest({request,env,params:{route:route.split('?')[0].split('/')}});
    const payload=await response.json();
    assert.equal(response.status,expected,route+': '+JSON.stringify(payload));
    return payload;
  }
  return {db,call};
}

const admin='admin:fixture';
const createBody={name:'Winterturnier',mode:'mes',variant:'standard',flamingoPlays:false};

test('normal lobbies work while the tournament migration is absent', async () => {
  const {call}=fixture(false);
  const normal=await call('lobby/current','Fuchs');
  assert.deepEqual(normal.open,[]);
  assert.equal(normal.tournament,null);
  await call('tournaments/current','Fuchs',undefined,503);
});

test('Swiss lobby, private matches, simultaneous polls, pause, withdrawal and archive', async () => {
  const {call,db}=fixture();
  const realNow=Date.now;
  let time=1_800_000_000_000;
  Date.now=()=>time;
  try {
    await call('tournaments/current','',undefined,401);
    await call('tournaments/create','Fuchs',createBody,403);
    await call('tournaments/create',admin,{...createBody,mode:'unreleased'},400);
    await call('tournaments/create',admin,{...createBody,mode:'tcg',variant:'mini'},400);
    const created=(await call('tournaments/create',admin,createBody,201)).tournament;
    const id=created.id;
    await call('tournaments/create',admin,createBody,409);
    assert.equal((await call('lobby/current','Fuchs')).tournament.id,id);
    await call('tournaments/join',admin,{tournament:id,deck:'fire'},403);
    await call('tournaments/start',admin,{tournament:id},409);
    await call('tournaments/join','Fuchs',{tournament:id,deck:'bogus'},400);
    for(const [p,deck] of [['Fuchs','fire'],['Otter','water'],['Dachs','grass'],['Marder','lightning'],['Hase','fire']]) {
      await call('tournaments/join',p,{tournament:id,deck});
      time++;
    }
    const opened=(await call('tournaments/start',admin,{tournament:id})).tournament;
    assert.equal(opened.rounds,3);
    assert.equal(opened.round,1);
    assert.equal(opened.matches.filter(m=>m.outcome==='pending').length,2);
    assert.equal((await call('lobby/current','Fuchs')).tournament,null);
    await call('tournaments/join','Fuchs',{tournament:id,deck:'grass'},409);
    const fixtures=opened.matches.filter(m=>m.game);
    const first=fixtures[0];
    const second=fixtures[1];
    const bystander=opened.matches.find(m=>m.outcome==='bye').first;
    await call('tournaments/match/current?id='+first.game,'Elch',undefined,403);
    await call('tournaments/match/current?id='+second.game,first.first,undefined,403);
    await call('tournaments/match/current?id='+first.game,bystander);
    await call('tournaments/match/current?id='+first.game,admin);
    const coin=(await call('tournaments/match/current?id='+first.game,first.first)).match;
    assert.equal(coin.phase,'coin');
    const played=(await call('tournaments/match/coin',first.first,{id:first.game,revision:coin.revision,choice:'heads'})).match;
    const privateView=(await call('tournaments/match/current?id='+first.game,bystander)).match;
    assert(privateView.spectator);
    assert(privateView.game.players.every(p=>!p.hand.length));
    assert.equal((await call('tournaments/match/current?id='+first.game,first.second)).match.game.players[0].hand.length,0);
    await call('tournaments/match/play',bystander,{id:first.game,revision:played.revision,action:{kind:'end'}},403);
    time=played.startAt+10;
    const turn=played.turn===0?first.first:first.second;
    const afterMove=(await call('tournaments/match/play',turn,{id:first.game,revision:played.revision,action:{kind:'end'}})).match;
    assert.notEqual(afterMove.turn,played.turn);
    const done=(await call('tournaments/match/forfeit',first.second,{id:first.game,revision:afterMove.revision})).match;
    assert.equal(done.winner,0);
    assert.equal((await call('tournaments/match/current?id='+second.game,first.first)).match.spectator,true);
    await call('results/replay?id='+first.game,first.first);
    await call('results/replay?id='+first.game,bystander,undefined,404);
    await call('results/replay?id='+first.game,admin);
    const readyToWait=(await call('tournaments/withdraw',second.second,{tournament:id})).tournament;
    assert.equal(readyToWait.standings.find(p=>p.name===second.second).withdrawn,true);
    assert.equal(readyToWait.nextAt,time+30_000);

    time+=10_000;
    await call('admin/pause',admin,{paused:true,confirm:true});
    time+=120_000;
    const held=(await call('tournaments/current','Fuchs')).tournament;
    assert.equal(held.round,1);
    assert.equal(held.paused,true);
    assert.equal(held.nextAt-held.serverNow,20_000);
    await call('admin/pause',admin,{paused:false,confirm:true});
    time+=19_999;
    assert.equal((await call('tournaments/current','Fuchs')).tournament.round,1);
    time++;
    await Promise.all([call('tournaments/match/current?id='+first.game,first.first),call('tournaments/current','Otter')]);
    const round2=(await call('tournaments/current','Fuchs')).tournament;
    assert.equal(round2.round,2);
    assert.equal(round2.matches.length,2);
    assert(!round2.matches.some(p=>[p.first,p.second].includes(second.second)));
    assert.equal(db.prepare('SELECT count(*) AS n FROM tcg_tournament_rounds WHERE tournament_id=?').get(id).n,2);

    const finish = async snapshot => {
      for (const pairing of snapshot.matches) {
        const preview=(await call('tournaments/match/current?id='+pairing.game,pairing.second)).match;
        await call('tournaments/match/forfeit',pairing.second,{id:pairing.game,revision:preview.revision});
      }
    };
    await finish(round2);
    const break2=(await call('tournaments/current','Fuchs')).tournament;
    assert.equal(break2.nextAt-break2.serverNow,30_000);
    time+=30_000;
    const round3=(await call('tournaments/current','Fuchs')).tournament;
    assert.equal(round3.round,3);
    await finish(round3);
    assert.equal((await call('tournaments/current','Fuchs')).tournament,null);
    const archive=(await call('tournaments/archive','Elch')).archive;
    assert.equal(archive[0].id,id);
    const archived=(await call('tournaments/archive?id='+id,'Elch')).tournament;
    assert.equal(archived.status,'finished');
    assert.equal(archived.standings.length,5);
    assert.equal(archived.results.length,7);
    assert.deepEqual([...new Set(archived.results.map(p=>p.round))],[1,2,3]);
    assert.equal(db.prepare('SELECT count(*) AS n FROM tcg_match_results').get().n,6);
  } finally {
    Date.now=realNow;
  }
});

test('Flamingo can play and Catch keeps its chosen game format', async () => {
  const {call}=fixture();
  const {tournament}=await call('tournaments/create',admin,{
    ...createBody,name:'Catch-Abend',mode:'catch',variant:'long',flamingoPlays:true
  },201);
  const id=tournament.id;
  await call('tournaments/join','Fuchs',{tournament:id});
  await call('tournaments/join','Otter',{tournament:id});
  await call('tournaments/start',admin,{tournament:id},409);
  await call('tournaments/join',admin,{tournament:id});
  const active=(await call('tournaments/start',admin,{tournament:id})).tournament;
  const game=active.matches.find(m=>m.game);
  const initial=(await call('tournaments/match/current?id='+game.game,game.first)).match;
  assert.equal(initial.goal,6);
  assert.equal(initial.variant,'long');
  const after=(await call('tournaments/match/coin',game.first,{id:game.game,revision:initial.revision,choice:'heads'})).match;
  assert.equal(after.phase,'play');
  assert.equal(after.endAt-after.startAt,600_000);
});

test('normal multiplayer matches still write results through the shared recorder', async () => {
  const {call}=fixture();
  await call('lobby/create','Fuchs',{mode:'tcg',variant:'standard'},400);
  const opened=(await call('lobby/create','Fuchs',{mode:'catch',variant:'short'})).lobby;
  await call('lobby/configure','Fuchs',{code:opened.code,mode:'tcg',variant:'mini'},409);
  await call('lobby/request','Otter',{code:opened.code});
  const requested=(await call('lobby/current','Fuchs')).lobby.requests[0];
  await call('lobby/decide','Fuchs',{code:opened.code,id:requested.id,decision:'accept'});
  for(const person of ['Fuchs','Otter']) await call('lobby/ready',person,{code:opened.code,ready:true});
  const {match}=await call('match/start','Fuchs',{});
  await call('match/forfeit','Otter',{revision:match.revision});
  const results=await call('results/mine','Fuchs');
  assert.deepEqual(results.opponents,[{opponent:'Otter',mode:'catch',games:1,wins:1,losses:0,draws:0}]);
});
