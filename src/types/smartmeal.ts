export type StorageZone = 'frigo' | 'placard';

export type InventoryViewFilter = 'all' | StorageZone;

export type FridgeCategory =
  | 'Produits laitiers'
  | 'Fruits & Légumes'
  | 'Viandes & Poissons'
  | 'Boissons'
  | 'Restes'
  | 'Conserves & Bocaux'
  | 'Épicerie sèche';

export type ShelfId =
  | 'frais_viandes'
  | 'laitiers_restes'
  | 'bac_legumes'
  | 'conserves_bocaux'
  | 'epicerie_seche';

export type FreshnessLevel = 'expired' | 'urgent' | 'fresh' | 'long_life' | 'no_dlc';

export type TabId = 'fridge' | 'scanner' | 'recipes' | 'esp32';

export type ApiMode = 'demo' | 'esp32';

export interface FridgeItem {
  id: string;
  name: string;
  zone: StorageZone;
  category: FridgeCategory;
  quantity: number;
  unit?: string;
  expirationDate: string | null; // YYYY-MM-DD or null for "Sans DLC"
  addedAt?: string;
}

export interface NewFridgeItemInput {
  name: string;
  zone: StorageZone;
  category: FridgeCategory;
  quantity: number;
  unit?: string;
  expirationDate: string | null;
}

export interface ReceiptScanEntry {
  id: string;
  rawLabel: string;
  recognizedAsFood: boolean;
  name: string;
  zone: StorageZone;
  category: FridgeCategory;
  quantity: number;
  expirationDate: string | null;
  predictionHint?: string;
}

export interface ReceiptReportResult {
  reportedCount: number;
  emailSentTo: string;
  ticketReference: string;
  timestampIso: string;
}

export interface EspStatus {
  deviceName: string;
  ecosystem: string;
  serialNumber: string;
  localIp: string;
  mdnsHost: string;
  firmwareVersion: string;
  uiVersion: string;
  temperatureCelsius: number;
  temperatureOptimal: boolean;
  doorOpen: boolean;
  doorOpenSeconds: number;
  powerWatts: number;
  littleFsUsedKb: number;
  littleFsTotalKb: number;
  wifiSsid: string;
  wifiRssi: number;
  uptimeSeconds: number;
  lastSyncIso: string;
}

export interface OtaCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseDate: string;
  changelog: string[];
  packageSizeKb: number;
  sourceServer: string;
}

export interface Recipe {
  id: string;
  title: string;
  prepMinutes: number;
  difficulty: 'Facile' | 'Moyen';
  servings: number;
  description: string;
  ingredients: {
    name: string;
    keywords: string[];
    amount: string;
  }[];
  steps: string[];
}

export interface MatchedIngredient {
  name: string;
  amount: string;
  inFridge: boolean;
  isUrgent: boolean;
  matchedItemName?: string;
}

export interface RecipeMatch {
  recipe: Recipe;
  matchPercentage: number;
  inFridgeCount: number;
  totalIngredients: number;
  urgentMatchesCount: number;
  ingredients: MatchedIngredient[];
}

export interface FridgeKpis {
  totalItems: number;
  totalUnits: number;
  urgentCount: number;
  expiredCount: number;
  freshCount: number;
}
