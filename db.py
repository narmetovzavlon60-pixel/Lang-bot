import sqlite3
from config import DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT, course TEXT DEFAULT 'en',
  xp INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, streak_day TEXT,
  day TEXT, blocks INTEGER DEFAULT 0, state TEXT);
CREATE TABLE IF NOT EXISTS cards(
  user_id INTEGER, item_id TEXT, box INTEGER DEFAULT 0, due INTEGER,
  lapses INTEGER DEFAULT 0, PRIMARY KEY(user_id, item_id));
CREATE INDEX IF NOT EXISTS cards_due ON cards(user_id, due);
CREATE TABLE IF NOT EXISTS answers(
  id INTEGER PRIMARY KEY, user_id INTEGER, item_id TEXT,
  kind TEXT, ok INTEGER, given TEXT, ts INTEGER);
CREATE INDEX IF NOT EXISTS answers_user ON answers(user_id, ts);
"""

def connect(path=DB_PATH):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode=WAL")
    db.executescript(SCHEMA)
    return db
