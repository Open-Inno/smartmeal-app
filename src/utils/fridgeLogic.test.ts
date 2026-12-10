import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  assignItemToShelf,
  computeFridgeKpis,
  daysUntilExpiration,
  filterItemsByView,
  getFreshnessMeta,
  getUrgentItems,
  matchRecipesToFridge,
  predictReceiptLineItem,
} from './fridgeLogic';
import {
  ANTI_GASPI_RECIPES,
  createInitialFridgeItems,
  createSimulatedReceiptEntries,
} from '../data/seedData';

const REF_DATE = new Date(2026, 10, 15, 9, 0, 0); // 15 nov 2026

test('daysUntilExpiration computes calendar delta and handles null DLC', () => {
  assert.equal(daysUntilExpiration('2026-11-15', REF_DATE), 0);
  assert.equal(daysUntilExpiration('2026-11-16', REF_DATE), 1);
  assert.equal(daysUntilExpiration('2026-11-13', REF_DATE), -2);
  assert.equal(daysUntilExpiration(null, REF_DATE), null);
});

test('getFreshnessMeta classifies expired, urgent, fresh, long_life, and no_dlc', () => {
  assert.equal(getFreshnessMeta('2026-11-14', REF_DATE).level, 'expired');
  assert.equal(getFreshnessMeta('2026-11-15', REF_DATE).level, 'urgent');
  assert.equal(getFreshnessMeta('2026-11-17', REF_DATE).level, 'urgent');
  assert.equal(getFreshnessMeta('2026-11-20', REF_DATE).level, 'fresh');

  const longLife = getFreshnessMeta(addDaysIso(730, REF_DATE), REF_DATE);
  assert.equal(longLife.level, 'long_life');
  assert.equal(longLife.label, 'Longue conservation');

  const noDlc = getFreshnessMeta(null, REF_DATE);
  assert.equal(noDlc.level, 'no_dlc');
  assert.equal(noDlc.label, 'Sans DLC');
});

test('initial seed inventory spans Frigo and Placard zones with 2 urgent items', () => {
  const items = createInitialFridgeItems(REF_DATE);
  const frigoItems = filterItemsByView(items, 'frigo', REF_DATE);
  const placardItems = filterItemsByView(items, 'placard', REF_DATE);

  assert.ok(frigoItems.length >= 5);
  assert.ok(placardItems.length >= 3);

  const kpis = computeFridgeKpis(items, REF_DATE);
  assert.equal(kpis.urgentCount, 2);
  assert.equal(kpis.expiredCount, 0);
});

test('assignItemToShelf routes items to the 5 kitchen shelves accurately', () => {
  assert.equal(
    assignItemToShelf({ zone: 'frigo', category: 'Viandes & Poissons' }),
    'frais_viandes'
  );
  assert.equal(
    assignItemToShelf({ zone: 'frigo', category: 'Produits laitiers' }),
    'laitiers_restes'
  );
  assert.equal(
    assignItemToShelf({ zone: 'frigo', category: 'Restes' }),
    'laitiers_restes'
  );
  assert.equal(
    assignItemToShelf({ zone: 'frigo', category: 'Fruits & Légumes' }),
    'bac_legumes'
  );
  assert.equal(
    assignItemToShelf({ zone: 'placard', category: 'Conserves & Bocaux' }),
    'conserves_bocaux'
  );
  assert.equal(
    assignItemToShelf({ zone: 'placard', category: 'Épicerie sèche' }),
    'epicerie_seche'
  );
});

test('simulated receipt contains 6 food items and 2 unrecognized items with smart predictions', () => {
  const entries = createSimulatedReceiptEntries(REF_DATE);
  const food = entries.filter((e) => e.recognizedAsFood);
  const unknown = entries.filter((e) => !e.recognizedAsFood);

  assert.equal(food.length, 6);
  assert.equal(unknown.length, 2);

  const poulet = predictReceiptLineItem('Filets de poulet', REF_DATE);
  assert.equal(poulet.zone, 'frigo');
  assert.equal(poulet.expirationDate, addDaysIso(4, REF_DATE));

  const haricots = predictReceiptLineItem('Boîte Haricots Verts', REF_DATE);
  assert.equal(haricots.zone, 'placard');
  assert.equal(haricots.category, 'Conserves & Bocaux');
  assert.equal(haricots.expirationDate, addDaysIso(1095, REF_DATE));

  const sel = predictReceiptLineItem('Sel fin', REF_DATE);
  assert.equal(sel.zone, 'placard');
  assert.equal(sel.expirationDate, null);
});

test('matchRecipesToFridge prioritizes urgent items even when fresh duplicates exist', () => {
  const items = createInitialFridgeItems(REF_DATE);
  const urgent = getUrgentItems(items, REF_DATE);
  assert.equal(urgent.length, 2);

  const withFreshYogurtFirst = [
    {
      id: 'fresh-yogurt',
      name: 'Yaourts Nature x4',
      zone: 'frigo' as const,
      category: 'Produits laitiers' as const,
      quantity: 4,
      expirationDate: addDaysIso(7, REF_DATE),
    },
    ...items,
  ];
  const matches = matchRecipesToFridge(ANTI_GASPI_RECIPES, withFreshYogurtFirst, REF_DATE, 3);
  assert.equal(matches.length, 3);
  assert.ok(
    matches.some((m) => m.urgentMatchesCount >= 2),
    'Expected at least one recipe saving 2 urgent items'
  );
});
