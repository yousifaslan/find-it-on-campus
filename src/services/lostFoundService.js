// Business logic layer (FACADE): one entry point the API routes call for every lost-and-found use case.
import { CATEGORIES, LOCATIONS, HIGH_VALUE_CATEGORIES } from '../db.js';
import { assertTransition } from './itemStateMachine.js';
import { decideClaim } from './claimDecision.js';
import { newHandoverCode } from './authService.js';

export const EXPIRY_DAYS = 30;

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const isStaff = (user) => user && (user.role === 'staff' || user.role === 'admin');

// The handover code is a secret between the system and the owner: only the claimant
// receives it, so staff (and the finder) must get it from the owner at the desk.
function hideCode(claim, user) {
  if (!claim || claim.claimant_id === user.id) return claim;
  const { handover_code, ...rest } = claim;
  return { ...rest, handover_code: null };
}

export class LostFoundService {
  constructor({ items, matches, claims, users, bus, matching }) {
    Object.assign(this, { items, matches, claims, users, bus, matching });
  }

  // ---------- Items ----------
  validateItem(input) {
    const errors = [];
    const str = (v) => (typeof v === 'string' ? v.trim() : '');
    const item = {
      type: input.type,
      title: str(input.title),
      category: input.category,
      description: str(input.description),
      color: str(input.color),
      brand: str(input.brand),
      location: input.location,
      event_date: str(input.event_date),
    };
    if (!['lost', 'found'].includes(item.type)) errors.push('Type must be "lost" or "found".');
    if (item.title.length < 3 || item.title.length > 80) errors.push('Title must be 3–80 characters.');
    if (!CATEGORIES.includes(item.category)) errors.push('Choose a valid category.');
    if (!LOCATIONS.includes(item.location)) errors.push('Choose a valid campus location.');
    if (item.description.length < 10 || item.description.length > 1000) errors.push('Description must be 10–1000 characters.');
    const d = new Date(item.event_date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.event_date) || Number.isNaN(d.getTime())) errors.push('Date must be YYYY-MM-DD.');
    else if (d > new Date(Date.now() + 86_400_000)) errors.push('Date cannot be in the future.');
    if (errors.length) throw Object.assign(httpError(400, errors.join(' ')), { errors });
    return item;
  }

  reportItem(user, input) {
    const item = this.items.create({ ...this.validateItem(input), reporter_id: user.id });
    const opposite = item.type === 'lost' ? 'found' : 'lost';
    const candidates = this.items.openOfType(opposite).filter((c) => c.reporter_id !== user.id);
    const found = this.matching.findMatches(item, candidates);
    for (const m of found) {
      this.matches.upsert(m.lost.id, m.found.id, m.score);
      for (const it of [m.lost, m.found]) {
        const cur = this.items.findById(it.id);
        if (cur.status === 'OPEN') this.items.setStatus(it.id, 'MATCHED');
      }
      this.bus.emit('match.found', m);
    }
    return { item: this.items.findById(item.id), matchCount: found.length };
  }

  // Found items hide identifying details from the public: the owner must describe them to prove ownership.
  toPublic(item, user) {
    if (!item) return item;
    const canSeeAll = isStaff(user) || item.reporter_id === user?.id || item.type === 'lost';
    if (canSeeAll) return item;
    return { ...item, description: '(hidden — describe it in your claim to prove ownership)', color: null, brand: null, details_hidden: true };
  }

  listItems(user, filters) {
    return this.items.search(filters).map((i) => this.toPublic(i, user));
  }

  getItem(user, id) {
    const item = this.items.findById(id);
    if (!item) throw httpError(404, 'Item not found.');
    const result = { item: this.toPublic(item, user) };
    if (isStaff(user) || item.reporter_id === user.id) result.matches = this.matches.forItem(id);
    if (isStaff(user) || item.reporter_id === user.id) result.claims = this.claims.list({ foundItemId: id }).map((c) => hideCode(c, user));
    result.myClaim = this.claims.activeFor(id, user.id) || null;
    return result;
  }

  cancelItem(user, id) {
    const item = this.items.findById(id);
    if (!item) throw httpError(404, 'Item not found.');
    if (item.reporter_id !== user.id && !isStaff(user)) throw httpError(403, 'Only the reporter can cancel this item.');
    assertTransition(item.status, 'CANCELLED');
    this.items.setStatus(id, 'CANCELLED');
    return this.items.findById(id);
  }

  dismissMatch(user, matchId) {
    const m = this.matches.findById(matchId);
    if (!m) throw httpError(404, 'Match not found.');
    const lost = this.items.findById(m.lost_item_id);
    if (lost.reporter_id !== user.id && !isStaff(user)) throw httpError(403, 'Not your match.');
    this.matches.setStatus(matchId, 'dismissed');
    for (const id of [m.lost_item_id, m.found_item_id]) {
      const it = this.items.findById(id);
      if (it.status === 'MATCHED' && this.matches.countActiveFor(id) === 0) this.items.setStatus(id, 'OPEN');
    }
    return { ok: true };
  }

  // ---------- Claims ----------
  submitClaim(user, { foundItemId, lostItemId, proofText }) {
    const item = this.items.findById(Number(foundItemId));
    if (!item || item.type !== 'found') throw httpError(404, 'Found item not found.');
    if (item.reporter_id === user.id) throw httpError(400, 'You cannot claim an item you reported as found.');
    const proof = typeof proofText === 'string' ? proofText.trim() : '';
    if (proof.length < 15) throw httpError(400, 'Describe the item in detail (at least 15 characters) to prove it is yours.');
    if (lostItemId) {
      const lost = this.items.findById(Number(lostItemId));
      if (!lost || lost.type !== 'lost' || lost.reporter_id !== user.id) throw httpError(400, 'Linked lost report must be your own.');
    }
    assertTransition(item.status, 'CLAIM_PENDING');
    const claim = this.claims.create({ foundItemId: item.id, lostItemId: lostItemId ? Number(lostItemId) : null, claimantId: user.id, proofText: proof });
    this.items.setStatus(item.id, 'CLAIM_PENDING');
    this.bus.emit('claim.submitted', { claim, item, staffIds: this.users.staffIds() });
    return claim;
  }

  listClaims(user, filters = {}) {
    if (isStaff(user)) return this.claims.list(filters).map((c) => hideCode(c, user));
    return this.claims.list({ ...filters, claimantId: user.id });
  }

  decideClaim(user, claimId, { idChecked, proofMatches }) {
    if (!isStaff(user)) throw httpError(403, 'Only Security Office staff can decide claims.');
    const claim = this.claims.findById(claimId);
    if (!claim) throw httpError(404, 'Claim not found.');
    if (claim.status !== 'pending') throw httpError(409, `Claim is already ${claim.status}.`);
    const item = this.items.findById(claim.found_item_id);
    const decision = decideClaim({
      idChecked: !!idChecked,
      proofMatches: !!proofMatches,
      highValue: HIGH_VALUE_CATEGORIES.includes(item.category),
      byAdmin: user.role === 'admin',
    });
    const base = { id_checked: idChecked ? 1 : 0, proof_matches: proofMatches ? 1 : 0, decision_reason: `${decision.rule}: ${decision.reason}` };
    let updated;
    if (decision.action === 'APPROVE') {
      assertTransition(item.status, 'APPROVED');
      updated = this.claims.update(claimId, { ...base, status: 'approved', handover_code: newHandoverCode(), decided_by: user.id, decided_at: new Date().toISOString() });
      this.items.setStatus(item.id, 'APPROVED');
    } else if (decision.action === 'REJECT') {
      updated = this.claims.update(claimId, { ...base, status: 'rejected', decided_by: user.id, decided_at: new Date().toISOString() });
      this.items.setStatus(item.id, this.matches.countActiveFor(item.id) > 0 ? 'MATCHED' : 'OPEN');
    } else {
      updated = this.claims.update(claimId, base); // stays pending (NEED_ID / NEED_ADMIN)
    }
    this.bus.emit('claim.decided', { claim: updated, item, action: decision.action, reason: decision.reason });
    return { claim: hideCode(updated, user), decision };
  }

  handOver(user, claimId, code) {
    if (!isStaff(user)) throw httpError(403, 'Only Security Office staff can hand over items.');
    const claim = this.claims.findById(claimId);
    if (!claim) throw httpError(404, 'Claim not found.');
    if (claim.status !== 'approved') throw httpError(409, 'Claim must be approved before handover.');
    if (String(code || '').trim() !== claim.handover_code) throw httpError(400, 'Handover code is wrong.');
    const item = this.items.findById(claim.found_item_id);
    assertTransition(item.status, 'RETURNED');
    this.items.setStatus(item.id, 'RETURNED');
    if (claim.lost_item_id) {
      const lost = this.items.findById(claim.lost_item_id);
      if (['OPEN', 'MATCHED'].includes(lost.status)) this.items.setStatus(lost.id, 'RETURNED');
    }
    const updated = this.claims.update(claimId, { status: 'returned', returned_at: new Date().toISOString() });
    this.bus.emit('item.returned', { claim: updated, item });
    return hideCode(updated, user);
  }

  // ---------- Admin ----------
  runExpiry(user) {
    if (user.role !== 'admin') throw httpError(403, 'Admin only.');
    return { expired: this.items.expireOlderThan(EXPIRY_DAYS) };
  }

  stats(user) {
    if (!isStaff(user)) throw httpError(403, 'Staff only.');
    const s = this.items.stats();
    const count = (type, status) => s.byStatus.filter((r) => r.type === type && (!status || r.status === status)).reduce((a, r) => a + r.n, 0);
    const foundTotal = count('found');
    const returned = count('found', 'RETURNED');
    return {
      ...s,
      totals: {
        lost: count('lost'),
        found: foundTotal,
        returned,
        matches: this.matches.total(),
        pendingClaims: this.claims.list({ status: 'pending' }).length,
        returnRate: foundTotal ? Math.round((returned / foundTotal) * 100) : 0,
      },
    };
  }
}
