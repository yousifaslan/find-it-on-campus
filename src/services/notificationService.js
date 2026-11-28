// OBSERVER pattern: services publish domain events; subscribers react (here: save in-app notifications).
// New channels (e.g. e-mail, SMS) can subscribe without changing the code that publishes events.
import { EventEmitter } from 'node:events';

export class EventBus extends EventEmitter {}

export function registerNotificationSubscribers(bus, notificationRepo) {
  bus.on('match.found', ({ lost, found, score }) => {
    notificationRepo.create(lost.reporter_id,
      `Possible match (${score}%) for your lost "${lost.title}": a "${found.title}" was found at ${found.location}.`, lost.id);
    notificationRepo.create(found.reporter_id,
      `The "${found.title}" you found may belong to someone who reported a lost item.`, found.id);
  });
  bus.on('claim.submitted', ({ claim, item, staffIds }) => {
    for (const id of staffIds) notificationRepo.create(id, `New claim #${claim.id} for "${item.title}" needs review.`, item.id);
  });
  bus.on('claim.decided', ({ claim, item, action, reason }) => {
    const msg = action === 'APPROVE'
      ? `Your claim for "${item.title}" was approved. Show code ${claim.handover_code} at the Security Office.`
      : `Your claim for "${item.title}" was not approved yet: ${reason}`;
    notificationRepo.create(claim.claimant_id, msg, item.id);
  });
  bus.on('item.returned', ({ claim, item }) => {
    notificationRepo.create(claim.claimant_id, `"${item.title}" was handed over to you. Case closed.`, item.id);
    notificationRepo.create(item.reporter_id, `Thank you! The "${item.title}" you found was returned to its owner.`, item.id);
  });
}
