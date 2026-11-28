// REST API (presentation layer → business layer). Every route is a thin wrapper around LostFoundService.
import { Router } from 'express';
import { CATEGORIES, LOCATIONS, HIGH_VALUE_CATEGORIES } from '../db.js';
import { hashPassword, verifyPassword, newToken } from '../services/authService.js';
import { requireLogin, requireRole } from '../middleware/auth.js';

export function apiRouter({ service, users, sessions, notifications }) {
  const r = Router();
  const wrap = (fn) => (req, res, next) => {
    try { res.json(fn(req, res)); } catch (e) { next(e); }
  };

  // ---- Auth ----
  r.post('/auth/register', wrap((req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2) throw Object.assign(new Error('Enter your full name.'), { status: 400 });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw Object.assign(new Error('Enter a valid e-mail.'), { status: 400 });
    if (password.length < 8) throw Object.assign(new Error('Password must be at least 8 characters.'), { status: 400 });
    if (!req.body.kvkkConsent) throw Object.assign(new Error('You must accept the KVKK privacy notice.'), { status: 400 });
    if (users.findByEmail(email)) throw Object.assign(new Error('This e-mail is already registered.'), { status: 409 });
    const user = users.create({ name, email, passwordHash: hashPassword(password), role: 'student' });
    const token = newToken();
    sessions.create(token, user.id);
    res.status(201);
    return { token, user };
  }));

  r.post('/auth/login', wrap((req) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const row = users.findByEmail(email);
    if (!row || !verifyPassword(String(req.body.password || ''), row.password_hash)) {
      throw Object.assign(new Error('Wrong e-mail or password.'), { status: 401 });
    }
    const token = newToken();
    sessions.create(token, row.id);
    return { token, user: users.findById(row.id) };
  }));

  r.post('/auth/logout', requireLogin, wrap((req) => { sessions.delete(req.token); return { ok: true }; }));
  r.get('/me', requireLogin, wrap((req) => req.user));

  // ---- Reference data ----
  r.get('/meta', wrap(() => ({ categories: CATEGORIES, locations: LOCATIONS, highValueCategories: HIGH_VALUE_CATEGORIES })));

  // ---- Items ----
  r.get('/items', requireLogin, wrap((req) => service.listItems(req.user, {
    type: req.query.type, category: req.query.category, location: req.query.location,
    status: req.query.status, q: req.query.q, reporterId: req.query.mine ? req.user.id : undefined,
  })));
  r.post('/items', requireLogin, wrap((req, res) => { res.status(201); return service.reportItem(req.user, req.body); }));
  r.get('/items/:id', requireLogin, wrap((req) => service.getItem(req.user, Number(req.params.id))));
  r.post('/items/:id/cancel', requireLogin, wrap((req) => service.cancelItem(req.user, Number(req.params.id))));
  r.post('/matches/:id/dismiss', requireLogin, wrap((req) => service.dismissMatch(req.user, Number(req.params.id))));

  // ---- Claims ----
  r.get('/claims', requireLogin, wrap((req) => service.listClaims(req.user, { status: req.query.status })));
  r.post('/claims', requireLogin, wrap((req, res) => { res.status(201); return service.submitClaim(req.user, req.body); }));
  r.post('/claims/:id/decide', requireRole('staff', 'admin'), wrap((req) => service.decideClaim(req.user, Number(req.params.id), req.body)));
  r.post('/claims/:id/handover', requireRole('staff', 'admin'), wrap((req) => service.handOver(req.user, Number(req.params.id), req.body.code)));

  // ---- Notifications ----
  r.get('/notifications', requireLogin, wrap((req) => notifications.forUser(req.user.id)));
  r.post('/notifications/read', requireLogin, wrap((req) => { notifications.markAllRead(req.user.id); return { ok: true }; }));

  // ---- Staff / admin ----
  r.get('/stats', requireRole('staff', 'admin'), wrap((req) => service.stats(req.user)));
  r.post('/admin/expire', requireRole('admin'), wrap((req) => service.runExpiry(req.user)));

  return r;
}
