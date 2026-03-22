const data = require('./src/data/ranges/gto-4bb-200bb.json');
const total = 1326;
const getCombos = (hand) => {
  if (hand.length === 2) return 6;
  if (hand.endsWith('s')) return 4;
  if (hand.endsWith('o')) return 12;
  return 0;
};
for (const seat of Object.keys(data)) {
  const combos = data[seat].reduce((sum, h) => sum + getCombos(h), 0);
  console.log(`${seat}: ${combos} combos, ${(combos / total * 100).toFixed(2)}%`);
}
