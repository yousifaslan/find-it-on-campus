// Sample reports so the app is not empty during the demo. Added only when the database is first created.
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

export function seedDemoItems(service, users) {
  const ayse = users.findByEmail('ayse@campus.edu');
  const mehmet = users.findByEmail('mehmet@campus.edu');
  const security = users.findByEmail('security@campus.edu');
  const samples = [
    [security, { type: 'found', title: 'Black wireless earbuds case', category: 'Electronics', description: 'Small black charging case with earbuds inside, scratch on the lid.', color: 'Black', brand: 'Samsung', location: 'Library', event_date: daysAgo(2) }],
    [security, { type: 'found', title: 'Blue water bottle', category: 'Water Bottle', description: 'Metal bottle with university sticker and a dent at the bottom.', color: 'Blue', brand: 'Stanley', location: 'Gym', event_date: daysAgo(4) }],
    [mehmet, { type: 'found', title: 'Set of keys with red keychain', category: 'Keys', description: 'Three keys on a ring with a red Galatasaray keychain.', color: 'Red', brand: '', location: 'Cafeteria', event_date: daysAgo(1) }],
    [security, { type: 'found', title: 'Calculus notebook', category: 'Books / Notes', description: 'A4 spiral notebook full of MATH101 notes, name torn off.', color: 'Green', brand: '', location: 'Lecture Hall', event_date: daysAgo(6) }],
    [mehmet, { type: 'lost', title: 'Grey hoodie', category: 'Clothing', description: 'Grey oversized hoodie with a small logo on the chest, size L.', color: 'Grey', brand: 'Nike', location: 'Block B', event_date: daysAgo(3) }],
  ];
  for (const [user, item] of samples) service.reportItem(user, item);
  // Ayse lost her earbuds in the library -> the system auto-matches it with the found earbuds.
  service.reportItem(ayse, { type: 'lost', title: 'Black Samsung earbuds', category: 'Electronics', description: 'Black Samsung Galaxy Buds in charging case, the lid has a scratch.', color: 'Black', brand: 'Samsung', location: 'Library', event_date: daysAgo(2) });
}
