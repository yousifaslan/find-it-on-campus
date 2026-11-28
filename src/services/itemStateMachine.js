// STATE pattern (table-driven): every item moves only through the allowed transitions below.
// This is the same model drawn in the UML State Machine diagram.
//
//   OPEN --match found--> MATCHED --claim submitted--> CLAIM_PENDING --approved--> APPROVED --handed over--> RETURNED
//   OPEN/MATCHED --30 days without claim--> EXPIRED
//   OPEN/MATCHED --reporter cancels--> CANCELLED
//   CLAIM_PENDING --rejected--> MATCHED (or OPEN if no matches)

export const STATES = ['OPEN', 'MATCHED', 'CLAIM_PENDING', 'APPROVED', 'RETURNED', 'EXPIRED', 'CANCELLED'];

export const TRANSITIONS = {
  OPEN: ['MATCHED', 'CLAIM_PENDING', 'EXPIRED', 'CANCELLED', 'RETURNED'],
  MATCHED: ['OPEN', 'CLAIM_PENDING', 'EXPIRED', 'CANCELLED', 'RETURNED'],
  CLAIM_PENDING: ['APPROVED', 'MATCHED', 'OPEN'],
  APPROVED: ['RETURNED'],
  RETURNED: [],
  EXPIRED: [],
  CANCELLED: [],
};

export function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

export function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    const err = new Error(`Invalid status change: ${from} -> ${to}`);
    err.status = 409;
    throw err;
  }
}
