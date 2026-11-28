// Composition root: builds every layer and wires them together (dependency injection).
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { openDatabase, seedIfEmpty } from './db.js';
import { UserRepository, SessionRepository, ItemRepository, MatchRepository, ClaimRepository, NotificationRepository } from './repositories/index.js';
import { MatchingService, WeightedScoreStrategy } from './services/matchingService.js';
import { EventBus, registerNotificationSubscribers } from './services/notificationService.js';
import { LostFoundService } from './services/lostFoundService.js';
import { authenticate } from './middleware/auth.js';
import { apiRouter } from './routes/api.js';
import { seedDemoItems } from './demoData.js';

const here = dirname(fileURLToPath(import.meta.url));

export function createApp({ dbPath = 'data.db', seedDemo = true } = {}) {
  const db = openDatabase(dbPath);
  const isNew = seedIfEmpty(db);

  const users = new UserRepository(db);
  const sessions = new SessionRepository(db);
  const items = new ItemRepository(db);
  const matches = new MatchRepository(db);
  const claims = new ClaimRepository(db);
  const notifications = new NotificationRepository(db);

  const bus = new EventBus();
  registerNotificationSubscribers(bus, notifications);
  const matching = new MatchingService(new WeightedScoreStrategy(), 50);
  const service = new LostFoundService({ items, matches, claims, users, bus, matching });
  if (isNew && seedDemo) seedDemoItems(service, users);

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(express.json({ limit: '50kb' }));
  app.use(authenticate(sessions));
  app.use('/api', apiRouter({ service, users, sessions, notifications }));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(express.static(join(here, '..', 'public')));

  // Central error handler: known errors return their status, unknown ones return 500 without details.
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Unexpected server error.' : err.message });
  });

  return { app, db, service };
}
