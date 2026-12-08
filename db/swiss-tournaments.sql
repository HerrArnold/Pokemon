-- V0.28 tournament storage. Times are Unix milliseconds.
CREATE TABLE IF NOT EXISTS tcg_tournaments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(trim(name)) > 0),
  mode TEXT NOT NULL,
  variant TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'running', 'finished', 'cancelled')),
  flamingo_plays INTEGER NOT NULL DEFAULT 0 CHECK(flamingo_plays IN (0, 1)),
  created_at INTEGER NOT NULL,
  round_count INTEGER CHECK(round_count >= 1),
  finished_at INTEGER
);

CREATE UNIQUE INDEX IF NOT EXISTS tcg_tournaments_one_active
  ON tcg_tournaments ((1)) WHERE status IN ('open', 'running');
CREATE INDEX IF NOT EXISTS tcg_tournaments_archive
  ON tcg_tournaments (created_at DESC) WHERE status = 'finished';

CREATE TABLE IF NOT EXISTS tcg_tournament_players (
  tournament_id TEXT NOT NULL,
  account_key TEXT NOT NULL,
  account_name TEXT NOT NULL,
  deck_key TEXT,
  joined_at INTEGER NOT NULL,
  withdrawn_at INTEGER,
  PRIMARY KEY (tournament_id, account_key),
  FOREIGN KEY (tournament_id) REFERENCES tcg_tournaments (id) ON DELETE CASCADE
);

CREATE TRIGGER IF NOT EXISTS tcg_tournament_deck_fixed
BEFORE UPDATE OF deck_key ON tcg_tournament_players
WHEN OLD.deck_key IS NOT NEW.deck_key AND EXISTS (
  SELECT 1 FROM tcg_tournaments
  WHERE id = OLD.tournament_id AND status <> 'open'
)
BEGIN
  SELECT RAISE(ABORT, 'Tournament deck is fixed after registration');
END;

CREATE TABLE IF NOT EXISTS tcg_tournament_rounds (
  tournament_id TEXT NOT NULL,
  round_number INTEGER NOT NULL CHECK(round_number >= 1),
  -- Measured on the same pause-aware clock as multiplayer matches.
  starts_at INTEGER NOT NULL,
  PRIMARY KEY (tournament_id, round_number),
  FOREIGN KEY (tournament_id) REFERENCES tcg_tournaments (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tcg_tournament_pairings (
  tournament_id TEXT NOT NULL,
  round_number INTEGER NOT NULL,
  table_number INTEGER NOT NULL CHECK(table_number >= 1),
  player_a TEXT NOT NULL,
  player_b TEXT,
  outcome TEXT NOT NULL CHECK(outcome IN ('pending', 'a', 'b', 'draw', 'bye')),
  lobby_code TEXT UNIQUE,
  game_id TEXT UNIQUE,
  PRIMARY KEY (tournament_id, round_number, table_number),
  FOREIGN KEY (tournament_id, round_number)
    REFERENCES tcg_tournament_rounds (tournament_id, round_number) ON DELETE CASCADE,
  FOREIGN KEY (tournament_id, player_a)
    REFERENCES tcg_tournament_players (tournament_id, account_key),
  FOREIGN KEY (tournament_id, player_b)
    REFERENCES tcg_tournament_players (tournament_id, account_key),
  CHECK(
    (player_b IS NULL AND outcome = 'bye' AND lobby_code IS NULL AND game_id IS NULL)
    OR
    (player_b IS NOT NULL AND player_a <> player_b AND outcome <> 'bye')
  )
);

CREATE TRIGGER IF NOT EXISTS tcg_tournament_one_pairing_per_round
BEFORE INSERT ON tcg_tournament_pairings
WHEN EXISTS (
  SELECT 1 FROM tcg_tournament_pairings
  WHERE tournament_id = NEW.tournament_id AND round_number = NEW.round_number
    AND (player_a IN (NEW.player_a, NEW.player_b) OR player_b IN (NEW.player_a, NEW.player_b))
)
BEGIN
  SELECT RAISE(ABORT, 'Tournament player already paired in this round');
END;
