import test from 'node:test';
import assert from 'node:assert/strict';
import '../site/src/hand-gesture.js';
const {begin,move}=globalThis.TCGHandGesture;
test('short tap stays undecided',()=>{const s={scrollLeft:20};const g=begin(100,100,s);assert.equal(move(g,103,102),null);assert.equal(s.scrollLeft,20)});
test('left swipe scrolls right without playing',()=>{const s={scrollLeft:20};const g=begin(100,100,s);assert.equal(move(g,60,98),'scroll');assert.equal(s.scrollLeft,60);assert.equal(move(g,55,10),'scroll');assert.equal(s.scrollLeft,65)});
test('right swipe scrolls left without playing',()=>{const s={scrollLeft:80};const g=begin(100,100,s);assert.equal(move(g,140,103),'scroll');assert.equal(s.scrollLeft,40)});
test('upward gesture stays a play gesture even over another column',()=>{const s={scrollLeft:20};const g=begin(100,100,s);assert.equal(move(g,101,80),'play');assert.equal(move(g,180,75),'play');assert.equal(s.scrollLeft,20)});
test('downward gesture does not play or open a card',()=>{const g=begin(100,100,{scrollLeft:0});assert.equal(move(g,102,120),'cancel');assert.equal(move(g,102,50),'cancel')});
