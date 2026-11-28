// DECISION TABLE for approving a claim at the security office.
//
// Conditions:
//   C1  Student ID card checked by staff?          (Y/N)
//   C2  Owner's proof matches the hidden details?   (Y/N)
//   C3  High-value item (electronics, wallet, ID, jewelry)? (Y/N)
//   C4  Decided by an admin (not ordinary staff)?   (Y/N)
//
// Full table = 2^4 = 16 rules. After rule reduction ("-" = don't care) only 5 rules remain:
//
//   Rule | C1 | C2 | C3 | C4 | Action
//   R1   |  - |  N |  - |  - | REJECT              (proof does not match)
//   R2   |  N |  Y |  - |  - | NEED_ID             (keep pending, ask for student ID)
//   R3   |  Y |  Y |  N |  - | APPROVE
//   R4   |  Y |  Y |  Y |  N | NEED_ADMIN          (high-value item needs admin approval)
//   R5   |  Y |  Y |  Y |  Y | APPROVE
//
export const RULES = [
  { id: 'R1', when: (c) => !c.proofMatches, action: 'REJECT', reason: 'Proof of ownership does not match the item.' },
  { id: 'R2', when: (c) => c.proofMatches && !c.idChecked, action: 'NEED_ID', reason: 'Student ID must be checked before handover.' },
  { id: 'R3', when: (c) => c.proofMatches && c.idChecked && !c.highValue, action: 'APPROVE', reason: 'Ownership verified.' },
  { id: 'R4', when: (c) => c.proofMatches && c.idChecked && c.highValue && !c.byAdmin, action: 'NEED_ADMIN', reason: 'High-value item: an admin must approve.' },
  { id: 'R5', when: (c) => c.proofMatches && c.idChecked && c.highValue && c.byAdmin, action: 'APPROVE', reason: 'High-value item verified by admin.' },
];

export function decideClaim(conditions) {
  const rule = RULES.find((r) => r.when(conditions));
  return { rule: rule.id, action: rule.action, reason: rule.reason };
}
