// REPOSITORY pattern: all SQL lives here. Routes and services never write SQL directly,
// so the database could be swapped (e.g. SQLite -> PostgreSQL) by changing only this file.

export class UserRepository {
  constructor(db) { this.db = db; }
  findByEmail(email) { return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email); }
  findById(id) { return this.db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(id); }
  create({ name, email, passwordHash, role = 'student' }) {
    const r = this.db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return this.findById(Number(r.lastInsertRowid));
  }
  staffIds() { return this.db.prepare("SELECT id FROM users WHERE role IN ('staff','admin')").all().map((r) => r.id); }
}

export class SessionRepository {
  constructor(db) { this.db = db; }
  create(token, userId, hours = 12) {
    this.db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', ?))")
      .run(token, userId, `+${hours} hours`);
  }
  findUser(token) {
    return this.db.prepare(`SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > datetime('now')`).get(token);
  }
  delete(token) { this.db.prepare('DELETE FROM sessions WHERE token = ?').run(token); }
}

export class ItemRepository {
  constructor(db) { this.db = db; }
  create(item) {
    const r = this.db.prepare(`INSERT INTO items (type, title, category, description, color, brand, location, event_date, reporter_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(item.type, item.title, item.category, item.description,
      item.color || null, item.brand || null, item.location, item.event_date, item.reporter_id);
    return this.findById(Number(r.lastInsertRowid));
  }
  findById(id) {
    return this.db.prepare(`SELECT i.*, u.name AS reporter_name FROM items i JOIN users u ON u.id = i.reporter_id WHERE i.id = ?`).get(id);
  }
  search({ type, category, location, status, q, reporterId } = {}) {
    const where = [];
    const args = [];
    if (type) { where.push('i.type = ?'); args.push(type); }
    if (category) { where.push('i.category = ?'); args.push(category); }
    if (location) { where.push('i.location = ?'); args.push(location); }
    if (status) { where.push('i.status = ?'); args.push(status); }
    if (reporterId) { where.push('i.reporter_id = ?'); args.push(reporterId); }
    if (q) { where.push('(i.title LIKE ? OR i.category LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
    const sql = `SELECT i.*, u.name AS reporter_name FROM items i JOIN users u ON u.id = i.reporter_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY i.created_at DESC, i.id DESC`;
    return this.db.prepare(sql).all(...args);
  }
  openOfType(type) {
    return this.db.prepare("SELECT * FROM items WHERE type = ? AND status IN ('OPEN','MATCHED')").all(type);
  }
  setStatus(id, status) {
    this.db.prepare("UPDATE items SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  }
  expireOlderThan(days) {
    const rows = this.db.prepare(`SELECT id FROM items WHERE type = 'found' AND status IN ('OPEN','MATCHED')
      AND created_at <= datetime('now', ?)`).all(`-${days} days`);
    for (const r of rows) this.setStatus(r.id, 'EXPIRED');
    return rows.length;
  }
  stats() {
    return {
      byStatus: this.db.prepare('SELECT type, status, COUNT(*) AS n FROM items GROUP BY type, status').all(),
      byCategory: this.db.prepare('SELECT category, COUNT(*) AS n FROM items GROUP BY category ORDER BY n DESC').all(),
      byLocation: this.db.prepare('SELECT location, COUNT(*) AS n FROM items GROUP BY location ORDER BY n DESC').all(),
    };
  }
}

export class MatchRepository {
  constructor(db) { this.db = db; }
  upsert(lostId, foundId, score) {
    this.db.prepare(`INSERT INTO matches (lost_item_id, found_item_id, score) VALUES (?, ?, ?)
      ON CONFLICT(lost_item_id, found_item_id) DO UPDATE SET score = excluded.score`).run(lostId, foundId, score);
  }
  forItem(itemId) {
    return this.db.prepare(`SELECT m.*, l.title AS lost_title, f.title AS found_title, f.location AS found_location,
        f.event_date AS found_date, l.reporter_id AS lost_reporter_id, f.status AS found_status
      FROM matches m JOIN items l ON l.id = m.lost_item_id JOIN items f ON f.id = m.found_item_id
      WHERE (m.lost_item_id = ? OR m.found_item_id = ?) AND m.status != 'dismissed' ORDER BY m.score DESC`).all(itemId, itemId);
  }
  countActiveFor(itemId) {
    return this.db.prepare(`SELECT COUNT(*) AS n FROM matches WHERE (lost_item_id = ? OR found_item_id = ?) AND status = 'suggested'`)
      .get(itemId, itemId).n;
  }
  setStatus(id, status) { this.db.prepare('UPDATE matches SET status = ? WHERE id = ?').run(status, id); }
  findById(id) { return this.db.prepare('SELECT * FROM matches WHERE id = ?').get(id); }
  total() { return this.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n; }
}

export class ClaimRepository {
  constructor(db) { this.db = db; }
  create({ foundItemId, lostItemId, claimantId, proofText }) {
    const r = this.db.prepare('INSERT INTO claims (found_item_id, lost_item_id, claimant_id, proof_text) VALUES (?, ?, ?, ?)')
      .run(foundItemId, lostItemId || null, claimantId, proofText);
    return this.findById(Number(r.lastInsertRowid));
  }
  findById(id) {
    return this.db.prepare(`SELECT c.*, i.title AS item_title, i.category AS item_category, i.description AS item_description,
        i.color AS item_color, i.brand AS item_brand, u.name AS claimant_name, u.email AS claimant_email
      FROM claims c JOIN items i ON i.id = c.found_item_id JOIN users u ON u.id = c.claimant_id WHERE c.id = ?`).get(id);
  }
  list({ status, claimantId, foundItemId } = {}) {
    const where = [];
    const args = [];
    if (status) { where.push('c.status = ?'); args.push(status); }
    if (claimantId) { where.push('c.claimant_id = ?'); args.push(claimantId); }
    if (foundItemId) { where.push('c.found_item_id = ?'); args.push(foundItemId); }
    return this.db.prepare(`SELECT c.*, i.title AS item_title, i.category AS item_category, i.description AS item_description,
        i.color AS item_color, i.brand AS item_brand, u.name AS claimant_name
      FROM claims c JOIN items i ON i.id = c.found_item_id JOIN users u ON u.id = c.claimant_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.created_at DESC, c.id DESC`).all(...args);
  }
  activeFor(foundItemId, claimantId) {
    return this.db.prepare("SELECT * FROM claims WHERE found_item_id = ? AND claimant_id = ? AND status IN ('pending','approved')")
      .get(foundItemId, claimantId);
  }
  update(id, fields) {
    const keys = Object.keys(fields);
    this.db.prepare(`UPDATE claims SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
      .run(...keys.map((k) => fields[k]), id);
    return this.findById(id);
  }
}

export class NotificationRepository {
  constructor(db) { this.db = db; }
  create(userId, message, itemId = null) {
    this.db.prepare('INSERT INTO notifications (user_id, message, item_id) VALUES (?, ?, ?)').run(userId, message, itemId);
  }
  forUser(userId) {
    return this.db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50').all(userId);
  }
  markAllRead(userId) { this.db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId); }
}
