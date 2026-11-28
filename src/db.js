// Data layer: opens the SQLite database, creates the schema and seeds demo data.
// Uses Node's built-in SQLite (node:sqlite, Node 22.5+), so no native packages are needed.
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './services/authService.js';

export const CATEGORIES = [
  'Electronics', 'Wallet / Cards', 'Keys', 'ID Card', 'Bag',
  'Clothing', 'Books / Notes', 'Jewelry', 'Water Bottle', 'Other',
];
export const HIGH_VALUE_CATEGORIES = ['Electronics', 'Wallet / Cards', 'ID Card', 'Jewelry'];
export const LOCATIONS = [
  'Library', 'Cafeteria', 'Block A', 'Block B', 'Block C', 'Gym',
  'Parking Lot', 'Dormitory', 'Lecture Hall', 'Computer Lab', 'Other',
];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','staff','admin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('lost','found')),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  color TEXT,
  brand TEXT,
  location TEXT NOT NULL,
  event_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  reporter_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lost_item_id INTEGER NOT NULL REFERENCES items(id),
  found_item_id INTEGER NOT NULL REFERENCES items(id),
  score INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested','dismissed','claimed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (lost_item_id, found_item_id)
);
CREATE TABLE IF NOT EXISTS claims (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  found_item_id INTEGER NOT NULL REFERENCES items(id),
  lost_item_id INTEGER REFERENCES items(id),
  claimant_id INTEGER NOT NULL REFERENCES users(id),
  proof_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','returned')),
  id_checked INTEGER,
  proof_matches INTEGER,
  decision_reason TEXT,
  handover_code TEXT,
  decided_by INTEGER REFERENCES users(id),
  decided_at TEXT,
  returned_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  item_id INTEGER REFERENCES items(id),
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_items_type_status ON items(type, status);
CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
`;

export function openDatabase(path = 'data.db') {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

// Demo accounts for the presentation. Passwords are hashed before storing.
export const DEMO_USERS = [
  { name: 'Ayse Student', email: 'ayse@campus.edu', password: 'demo1234', role: 'student' },
  { name: 'Mehmet Student', email: 'mehmet@campus.edu', password: 'demo1234', role: 'student' },
  { name: 'Security Office', email: 'security@campus.edu', password: 'demo1234', role: 'staff' },
  { name: 'System Admin', email: 'admin@campus.edu', password: 'demo1234', role: 'admin' },
];

export function seedIfEmpty(db) {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  if (n > 0) return false;
  const insert = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  for (const u of DEMO_USERS) insert.run(u.name, u.email, hashPassword(u.password), u.role);
  return true;
}
