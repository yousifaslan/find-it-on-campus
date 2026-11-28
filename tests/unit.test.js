// Unit tests for the decision table, state machine and matching strategy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideClaim } from '../src/services/claimDecision.js';
import { canTransition } from '../src/services/itemStateMachine.js';
import { WeightedScoreStrategy, MatchingService, CategoryLocationStrategy } from '../src/services/matchingService.js';

test('TC-01 decision table R1: proof does not match -> REJECT', () => {
  assert.equal(decideClaim({ idChecked: true, proofMatches: false, highValue: false, byAdmin: false }).action, 'REJECT');
});
test('TC-02 decision table R2: no student ID -> NEED_ID', () => {
  assert.equal(decideClaim({ idChecked: false, proofMatches: true, highValue: true, byAdmin: true }).action, 'NEED_ID');
});
test('TC-03 decision table R3: normal item verified -> APPROVE', () => {
  assert.equal(decideClaim({ idChecked: true, proofMatches: true, highValue: false, byAdmin: false }).action, 'APPROVE');
});
test('TC-04 decision table R4: high-value by staff -> NEED_ADMIN', () => {
  assert.equal(decideClaim({ idChecked: true, proofMatches: true, highValue: true, byAdmin: false }).action, 'NEED_ADMIN');
});
test('TC-05 decision table R5: high-value by admin -> APPROVE', () => {
  assert.equal(decideClaim({ idChecked: true, proofMatches: true, highValue: true, byAdmin: true }).action, 'APPROVE');
});
test('TC-06 decision table covers all 16 combinations', () => {
  for (let i = 0; i < 16; i++) {
    const c = { idChecked: !!(i & 1), proofMatches: !!(i & 2), highValue: !!(i & 4), byAdmin: !!(i & 8) };
    assert.ok(decideClaim(c).action);
  }
});
test('TC-07 state machine allows OPEN -> MATCHED and blocks RETURNED -> OPEN', () => {
  assert.equal(canTransition('OPEN', 'MATCHED'), true);
  assert.equal(canTransition('RETURNED', 'OPEN'), false);
  assert.equal(canTransition('APPROVED', 'CANCELLED'), false);
});

const lost = { type: 'lost', title: 'Black Samsung earbuds', description: 'black buds in case with scratch', color: 'Black', brand: 'Samsung', category: 'Electronics', location: 'Library', event_date: '2026-11-20' };
const sameFound = { type: 'found', title: 'Black earbuds case', description: 'case with scratch on lid', color: 'Black', brand: 'Samsung', category: 'Electronics', location: 'Library', event_date: '2026-11-20' };
const otherFound = { type: 'found', title: 'Blue bottle', description: 'metal bottle', color: 'Blue', brand: '', category: 'Water Bottle', location: 'Gym', event_date: '2026-11-01' };

test('TC-08 matching: same item scores high, different item scores low', () => {
  const s = new WeightedScoreStrategy();
  assert.ok(s.score(lost, sameFound) >= 80);
  assert.ok(s.score(lost, otherFound) < 20);
});
test('TC-09 matching service filters by threshold and sorts best first', () => {
  const m = new MatchingService(new WeightedScoreStrategy(), 50).findMatches(lost, [otherFound, sameFound]);
  assert.equal(m.length, 1);
  assert.equal(m[0].found, sameFound);
});
test('TC-10 strategy can be swapped at runtime', () => {
  const svc = new MatchingService(new WeightedScoreStrategy(), 50);
  svc.setStrategy(new CategoryLocationStrategy());
  assert.equal(svc.findMatches(lost, [sameFound])[0].score, 100);
});
