// Password hashing (scrypt + random salt) and session tokens, using only Node's crypto module.
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = scryptSync(password, salt, 64);
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

export function newToken() {
  return randomBytes(32).toString('hex');
}

export function newHandoverCode() {
  // 6-digit code the owner shows at the security office.
  return String(randomBytes(4).readUInt32BE() % 1_000_000).padStart(6, '0');
}
