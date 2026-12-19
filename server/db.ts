import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";

const path = process.env.UNOX_DB_PATH || ".data/unox.sqlite";
if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
export const db = new DatabaseSync(path);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS rooms (
    code TEXT PRIMARY KEY NOT NULL,
    version INTEGER NOT NULL,
    body TEXT NOT NULL,
    touched INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS last_active ON rooms(touched);
  CREATE TABLE IF NOT EXISTS relay (
    serial INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
    source TEXT NOT NULL,
    packet TEXT NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS by_room ON relay(code, serial);
  CREATE INDEX IF NOT EXISTS expires ON relay(at);
`);
export const roomByCode = db.prepare(
  "SELECT body FROM rooms WHERE code=? AND touched>=?",
);
export const sessionKey = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const clearRelay = db.prepare("DELETE FROM relay WHERE at < ?");
const clearRooms = db.prepare("DELETE FROM rooms WHERE touched < ?");
export const ttl = 86400000;
function expire() {
  clearRelay.run(Date.now() - 2000);
  clearRooms.run(Date.now() - ttl);
}
expire();
setInterval(expire, 2000).unref();
