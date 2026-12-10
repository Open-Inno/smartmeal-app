import {
  FreshnessLevel,
  FridgeCategory,
  FridgeItem,
  FridgeKpis,
  InventoryViewFilter,
  MatchedIngredient,
  Recipe,
  RecipeMatch,
  ShelfId,
  StorageZone,
} from '../types/smartmeal';

export const FRIDGE_CATEGORIES: FridgeCategory[] = [
  'Produits laitiers',
  'Fruits & Légumes',
  'Viandes & Poissons',
  'Boissons',
  'Restes',
  'Conserves & Bocaux',
  'Épicerie sèche',
];

export const ZONE_CATEGORIES: Record<StorageZone, FridgeCategory[]> = {
  frigo: [
    'Viandes & Poissons',
    'Produits laitiers',
    'Fruits & Légumes',
    'Restes',
    'Boissons',
  ],
  placard: ['Conserves & Bocaux', 'Épicerie sèche', 'Boissons'],
};

export const CATEGORY_EMOJI: Record<FridgeCategory, string> = {
  'Produits laitiers': '🥛',
  'Fruits & Légumes': '🥬',
  'Viandes & Poissons': '🍗',
  Boissons: '🧃',
  Restes: '🍲',
  'Conserves & Bocaux': '🥫',
  'Épicerie sèche': '🍝',
};

export interface ShelfDefinition {
  id: ShelfId;
  zone: StorageZone;
  title: string;
}

export const KITCHEN_SHELVES: ShelfDefinition[] = [
  { id: 'frais_viandes', zone: 'frigo', title: 'Frais & Viandes' },
  { id: 'laitiers_restes', zone: 'frigo', title: 'Produits laitiers & Restes' },
  { id: 'bac_legumes', zone: 'frigo', title: 'Bac à légumes' },
  { id: 'conserves_bocaux', zone: 'placard', title: 'Conserves & Bocaux' },
  { id: 'epicerie_seche', zone: 'placard', title: 'Épicerie sèche' },
];

export function assignItemToShelf(item: Pick<FridgeItem, 'zone' | 'category'>): ShelfId {
  if (item.zone === 'placard') {
    if (item.category === 'Conserves & Bocaux') {
      return 'conserves_bocaux';
    }
    return 'epicerie_seche';
  }

  if (item.category === 'Fruits & Légumes') {
    return 'bac_legumes';
  }
  if (item.category === 'Produits laitiers' || item.category === 'Restes') {
    return 'laitiers_restes';
  }
  return 'frais_viandes';
}

export function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalIsoDate(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return new Date(NaN);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 0, 0, 0, 0);
}

export function addDaysIso(days: number, referenceDate: Date = new Date()): string {
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  base.setDate(base.getDate() + days);
  return formatLocalIsoDate(base);
}

export function daysUntilExpiration(
  expirationDate: string | null,
  referenceDate: Date = new Date()
): number | null {
  if (!expirationDate) {
    return null;
  }
  const target = parseLocalIsoDate(expirationDate);
  if (Number.isNaN(target.getTime())) {
    return 0;
  }
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export interface FreshnessMeta {
  level: FreshnessLevel;
  daysRemaining: number | null;
  label: string;
}

export function getFreshnessMeta(
  expirationDate: string | null,
  referenceDate: Date = new Date()
): FreshnessMeta {
  if (!expirationDate) {
    return {
      level: 'no_dlc',
      daysRemaining: null,
      label: 'Sans DLC',
    };
  }

  const daysRemaining = daysUntilExpiration(expirationDate, referenceDate);
  if (daysRemaining === null) {
    return {
      level: 'no_dlc',
      daysRemaining: null,
      label: 'Sans DLC',
    };
  }

  if (daysRemaining < 0) {
    const absDays = Math.abs(daysRemaining);
    return {
      level: 'expired',
      daysRemaining,
      label: absDays === 1 ? 'Périmé depuis 1 jour' : `Périmé depuis ${absDays} jours`,
    };
  }

  if (daysRemaining === 0) {
    return {
      level: 'urgent',
      daysRemaining,
      label: "Expire aujourd'hui",
    };
  }

  if (daysRemaining < 3) {
    return {
      level: 'urgent',
      daysRemaining,
      label: daysRemaining === 1 ? 'Expire demain' : `Expire dans ${daysRemaining} jours`,
    };
  }

  if (daysRemaining > 180) {
    return {
      level: 'long_life',
      daysRemaining,
      label: 'Longue conservation',
    };
  }

  return {
    level: 'fresh',
    daysRemaining,
    label: `Frais · ${daysRemaining} jours`,
  };
}

export function computeFridgeKpis(
  items: FridgeItem[],
  referenceDate: Date = new Date()
): FridgeKpis {
  let urgentCount = 0;
  let expiredCount = 0;
  let freshCount = 0;
  let totalUnits = 0;

  for (const item of items) {
    totalUnits += Math.max(0, item.quantity);
    const meta = getFreshnessMeta(item.expirationDate, referenceDate);
    if (meta.level === 'expired') {
      expiredCount += 1;
    } else if (meta.level === 'urgent') {
      urgentCount += 1;
    } else {
      freshCount += 1;
    }
  }

  return {
    totalItems: items.length,
    totalUnits,
    urgentCount,
    expiredCount,
    freshCount,
  };
}

export function filterItemsByView(
  items: FridgeItem[],
  viewFilter: InventoryViewFilter,
  referenceDate: Date = new Date()
): FridgeItem[] {
  return items
    .filter((item) => viewFilter === 'all' || item.zone === viewFilter)
    .sort((a, b) => {
      const daysA = daysUntilExpiration(a.expirationDate, referenceDate);
      const daysB = daysUntilExpiration(b.expirationDate, referenceDate);
      const rankA = daysA === null ? Number.MAX_SAFE_INTEGER : daysA;
      const rankB = daysB === null ? Number.MAX_SAFE_INTEGER : daysB;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return a.name.localeCompare(b.name, 'fr');
    });
}

export function getUrgentItems(
  items: FridgeItem[],
  referenceDate: Date = new Date()
): FridgeItem[] {
  return items
    .filter((item) => {
      const days = daysUntilExpiration(item.expirationDate, referenceDate);
      return days !== null && days >= 0 && days < 3;
    })
    .sort((a, b) => {
      const daysA = daysUntilExpiration(a.expirationDate, referenceDate) ?? 0;
      const daysB = daysUntilExpiration(b.expirationDate, referenceDate) ?? 0;
      return daysA - daysB;
    });
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function predictReceiptLineItem(
  rawLabel: string,
  referenceDate: Date = new Date()
): {
  zone: StorageZone;
  category: FridgeCategory;
  expirationDate: string | null;
  predictionHint: string;
} {
  const norm = normalizeText(rawLabel);

  if (norm.includes('sel') || norm.includes('poivre') || norm.includes('epice')) {
    return {
      zone: 'placard',
      category: 'Épicerie sèche',
      expirationDate: null,
      predictionHint: 'Sans date de péremption',
    };
  }

  if (
    norm.includes('boite') ||
    norm.includes('conserve') ||
    norm.includes('bocal') ||
    norm.includes('haricot') ||
    norm.includes('sauce')
  ) {
    return {
      zone: 'placard',
      category: 'Conserves & Bocaux',
      expirationDate: addDaysIso(1095, referenceDate),
      predictionHint: '+3 ans (Conserve)',
    };
  }

  if (
    norm.includes('pate') ||
    norm.includes('penne') ||
    norm.includes('riz') ||
    norm.includes('farine') ||
    norm.includes('sucre')
  ) {
    return {
      zone: 'placard',
      category: 'Épicerie sèche',
      expirationDate: addDaysIso(730, referenceDate),
      predictionHint: '+2 ans',
    };
  }

  if (norm.includes('poulet') || norm.includes('boeuf') || norm.includes('saumon') || norm.includes('steak')) {
    return {
      zone: 'frigo',
      category: 'Viandes & Poissons',
      expirationDate: addDaysIso(4, referenceDate),
      predictionHint: '+4 jours',
    };
  }

  if (norm.includes('tomate') || norm.includes('salade') || norm.includes('epinard') || norm.includes('pomme')) {
    return {
      zone: 'frigo',
      category: 'Fruits & Légumes',
      expirationDate: addDaysIso(5, referenceDate),
      predictionHint: '+5 jours',
    };
  }

  return {
    zone: 'frigo',
    category: 'Produits laitiers',
    expirationDate: addDaysIso(6, referenceDate),
    predictionHint: '+6 jours',
  };
}

export function matchRecipesToFridge(
  recipes: Recipe[],
  items: FridgeItem[],
  referenceDate: Date = new Date(),
  limit: number = 3
): RecipeMatch[] {
  const usableItems = items.filter((item) => {
    if (item.quantity <= 0) return false;
    const days = daysUntilExpiration(item.expirationDate, referenceDate);
    return days === null || days >= 0;
  });

  const indexedItems = usableItems
    .map((item) => {
      const days = daysUntilExpiration(item.expirationDate, referenceDate);
      return {
        item,
        daysRank: days === null ? Number.MAX_SAFE_INTEGER : days,
        normalizedName: normalizeText(item.name),
        isUrgent: days !== null && days >= 0 && days < 3,
      };
    })
    .sort((a, b) => a.daysRank - b.daysRank);

  const scored: Array<RecipeMatch & { score: number }> = recipes.map((recipe) => {
    const matchedIngredients: MatchedIngredient[] = recipe.ingredients.map((ing) => {
      const found = indexedItems.find((entry) =>
        ing.keywords.some((kw) => entry.normalizedName.includes(normalizeText(kw)))
      );

      return {
        name: ing.name,
        amount: ing.amount,
        inFridge: Boolean(found),
        isUrgent: Boolean(found?.isUrgent),
        matchedItemName: found?.item.name,
      };
    });

    const inFridgeCount = matchedIngredients.filter((m) => m.inFridge).length;
    const urgentMatchesCount = matchedIngredients.filter((m) => m.isUrgent).length;
    const totalIngredients = matchedIngredients.length;
    const matchPercentage =
      totalIngredients > 0 ? Math.round((inFridgeCount / totalIngredients) * 100) : 0;

    const score = urgentMatchesCount * 45 + matchPercentage;

    return {
      recipe,
      matchPercentage,
      inFridgeCount,
      totalIngredients,
      urgentMatchesCount,
      ingredients: matchedIngredients,
      score,
    };
  });

  return scored
    .sort((a, b) => {
      if (b.urgentMatchesCount !== a.urgentMatchesCount) {
        return b.urgentMatchesCount - a.urgentMatchesCount;
      }
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return a.recipe.prepMinutes - b.recipe.prepMinutes;
    })
    .slice(0, limit)
    .map(({ score: _score, ...rest }) => rest);
}

export function formatShortFrenchDate(isoDate: string | null): string {
  if (!isoDate) {
    return 'Aucune';
  }
  const parsed = parseLocalIsoDate(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: parsed.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(parsed);
}
