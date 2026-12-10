import {
  EspStatus,
  FridgeItem,
  OtaCheckResult,
  ReceiptScanEntry,
  Recipe,
} from '../types/smartmeal';
import { addDaysIso, predictReceiptLineItem } from '../utils/fridgeLogic';

export function createInitialFridgeItems(referenceDate: Date = new Date()): FridgeItem[] {
  return [
    {
      id: 'item-poulet-1',
      name: 'Filets de Poulet Fermier',
      zone: 'frigo',
      category: 'Viandes & Poissons',
      quantity: 2,
      unit: 'filets',
      expirationDate: addDaysIso(1, referenceDate),
      addedAt: addDaysIso(-3, referenceDate),
    },
    {
      id: 'item-yaourt-2',
      name: 'Yaourts Brassés Nature',
      zone: 'frigo',
      category: 'Produits laitiers',
      quantity: 4,
      unit: 'pots',
      expirationDate: addDaysIso(2, referenceDate),
      addedAt: addDaysIso(-5, referenceDate),
    },
    {
      id: 'item-saumon-3',
      name: 'Pavés de Saumon Frais',
      zone: 'frigo',
      category: 'Viandes & Poissons',
      quantity: 2,
      unit: 'pavés',
      expirationDate: addDaysIso(5, referenceDate),
      addedAt: addDaysIso(-1, referenceDate),
    },
    {
      id: 'item-epinards-4',
      name: 'Jeunes Pousses d’Épinards',
      zone: 'frigo',
      category: 'Fruits & Légumes',
      quantity: 1,
      unit: 'sachet',
      expirationDate: addDaysIso(4, referenceDate),
      addedAt: addDaysIso(-1, referenceDate),
    },
    {
      id: 'item-gratin-5',
      name: 'Gratin de Courgettes Maison',
      zone: 'frigo',
      category: 'Restes',
      quantity: 2,
      unit: 'portions',
      expirationDate: addDaysIso(3, referenceDate),
      addedAt: addDaysIso(-1, referenceDate),
    },
    {
      id: 'item-creme-6',
      name: 'Crème Fraîche Épaisse',
      zone: 'frigo',
      category: 'Produits laitiers',
      quantity: 1,
      unit: 'pot',
      expirationDate: addDaysIso(7, referenceDate),
      addedAt: addDaysIso(-2, referenceDate),
    },
    {
      id: 'item-tomates-conserve-7',
      name: 'Tomates Concassées Bio (Boîte)',
      zone: 'placard',
      category: 'Conserves & Bocaux',
      quantity: 3,
      unit: 'boîtes',
      expirationDate: addDaysIso(1095, referenceDate),
      addedAt: addDaysIso(-10, referenceDate),
    },
    {
      id: 'item-pates-8',
      name: 'Spaghetti Blé Complet 500g',
      zone: 'placard',
      category: 'Épicerie sèche',
      quantity: 2,
      unit: 'paquets',
      expirationDate: addDaysIso(730, referenceDate),
      addedAt: addDaysIso(-14, referenceDate),
    },
    {
      id: 'item-huile-9',
      name: "Huile d'Olive Vierge Extra",
      zone: 'placard',
      category: 'Épicerie sèche',
      quantity: 1,
      unit: 'bouteille',
      expirationDate: null,
      addedAt: addDaysIso(-30, referenceDate),
    },
  ];
}

export function createSimulatedReceiptEntries(
  referenceDate: Date = new Date()
): ReceiptScanEntry[] {
  const poulet = predictReceiptLineItem('Filets de poulet', referenceDate);
  const haricots = predictReceiptLineItem('Boîte Haricots Verts', referenceDate);
  const penne = predictReceiptLineItem('Pâtes Penne 500g', referenceDate);
  const sel = predictReceiptLineItem('Sel fin', referenceDate);
  const tomates = predictReceiptLineItem('Tomates Grappe Bio', referenceDate);
  const mozza = predictReceiptLineItem('Mozzarella di Bufala', referenceDate);

  return [
    {
      id: 'ocr-unk-1',
      rawLabel: 'SACS POUBELLE 30L',
      recognizedAsFood: false,
      name: 'SACS POUBELLE 30L',
      zone: 'placard',
      category: 'Épicerie sèche',
      quantity: 1,
      expirationDate: null,
    },
    {
      id: 'ocr-unk-2',
      rawLabel: 'ART. INCONNU #8841',
      recognizedAsFood: false,
      name: 'ART. INCONNU #8841',
      zone: 'placard',
      category: 'Épicerie sèche',
      quantity: 1,
      expirationDate: null,
    },
    {
      id: 'ocr-food-1',
      rawLabel: 'FILETS POULET X2',
      recognizedAsFood: true,
      name: 'Filets de poulet',
      quantity: 2,
      ...poulet,
    },
    {
      id: 'ocr-food-2',
      rawLabel: 'HARICOTS VERTS BTE',
      recognizedAsFood: true,
      name: 'Boîte Haricots Verts',
      quantity: 2,
      ...haricots,
    },
    {
      id: 'ocr-food-3',
      rawLabel: 'PATES PENNE 500G',
      recognizedAsFood: true,
      name: 'Pâtes Penne 500g',
      quantity: 2,
      ...penne,
    },
    {
      id: 'ocr-food-4',
      rawLabel: 'SEL FIN BALEINE',
      recognizedAsFood: true,
      name: 'Sel fin',
      quantity: 1,
      ...sel,
    },
    {
      id: 'ocr-food-5',
      rawLabel: 'TOMATES GRAPPE BIO',
      recognizedAsFood: true,
      name: 'Tomates Grappe Bio',
      quantity: 1,
      ...tomates,
    },
    {
      id: 'ocr-food-6',
      rawLabel: 'MOZZARELLA BUFALA',
      recognizedAsFood: true,
      name: 'Mozzarella di Bufala',
      quantity: 2,
      ...mozza,
    },
  ];
}

export interface ScanPreset {
  barcode: string;
  name: string;
  zone: FridgeItem['zone'];
  category: FridgeItem['category'];
  quantity: number;
  unit: string;
  shelfLifeDays: number | null;
}

export const BARCODE_SCAN_PRESETS: ScanPreset[] = [
  {
    barcode: '3033491274512',
    name: 'Yaourts Nature x4',
    zone: 'frigo',
    category: 'Produits laitiers',
    quantity: 4,
    unit: 'pots',
    shelfLifeDays: 7,
  },
  {
    barcode: '3270190208145',
    name: 'Filets de Poulet',
    zone: 'frigo',
    category: 'Viandes & Poissons',
    quantity: 3,
    unit: 'filets',
    shelfLifeDays: 3,
  },
  {
    barcode: '3083680045124',
    name: 'Boîte Maïs Doux Bio',
    zone: 'placard',
    category: 'Conserves & Bocaux',
    quantity: 2,
    unit: 'boîtes',
    shelfLifeDays: 1095,
  },
  {
    barcode: '3124480194218',
    name: 'Riz Basmati 1 kg',
    zone: 'placard',
    category: 'Épicerie sèche',
    quantity: 1,
    unit: 'paquet',
    shelfLifeDays: 730,
  },
];

export const INITIAL_ESP_STATUS: EspStatus = {
  deviceName: 'SmartMeal Node S3',
  ecosystem: 'LifeStyle Home',
  serialNumber: 'LS-SM-2026-8842',
  localIp: '192.168.1.45',
  mdnsHost: 'http://smartmeal.local',
  firmwareVersion: 'v1.0.0',
  uiVersion: 'v1.0.0',
  temperatureCelsius: 3.8,
  temperatureOptimal: true,
  doorOpen: false,
  doorOpenSeconds: 0,
  powerWatts: 45,
  littleFsUsedKb: 480,
  littleFsTotalKb: 4096,
  wifiSsid: 'LifeStyle_Home_5G',
  wifiRssi: -54,
  uptimeSeconds: 384120,
  lastSyncIso: new Date().toISOString(),
};

export const DEMO_OTA_RESULT: OtaCheckResult = {
  updateAvailable: true,
  currentVersion: 'v1.0.0',
  latestVersion: 'v1.1.0',
  releaseDate: '14 nov. 2026',
  packageSizeKb: 412,
  sourceServer: 'ota.lifestyle-iot.cloud/smartmeal',
  changelog: [
    'Compression Gzip LittleFS améliorée (-18 % de bande passante Wi-Fi)',
    'Endpoint batch POST /api/items/batch optimisé pour tickets OCR',
    'Synchronisation push instantanée vers le tableau de bord LifeStyle',
  ],
};

export const ANTI_GASPI_RECIPES: Recipe[] = [
  {
    id: 'rec-poulet-creme-epinards',
    title: 'Poêlée de Poulet Crème & Épinards',
    prepMinutes: 18,
    difficulty: 'Facile',
    servings: 2,
    description:
      'Une recette minute savoureuse pour sauver vos filets de poulet et vos pousses d’épinards en une seule poêle.',
    ingredients: [
      { name: 'Filets de poulet', keywords: ['poulet', 'volaille'], amount: '2 filets' },
      { name: 'Épinards frais', keywords: ['epinard', 'pousses'], amount: '150 g' },
      { name: 'Crème fraîche ou yaourt', keywords: ['creme', 'yaourt'], amount: '2 c. à soupe' },
      { name: 'Huile d’olive', keywords: ['huile', 'ail'], amount: '1 filet' },
    ],
    steps: [
      'Coupez les filets de poulet en lanières régulières et assaisonnez de sel et poivre.',
      'Faites dorer le poulet 6 minutes à feu vif dans une poêle avec un filet d’huile d’olive.',
      'Ajoutez les feuilles d’épinards lavées et laissez-les tomber 2 minutes en remuant.',
      'Baissez le feu, incorporez la crème fraîche (ou le yaourt brassé hors du feu) et laissez napper 2 minutes avant de servir.',
    ],
  },
  {
    id: 'rec-sauce-yaourt-saumon',
    title: 'Pavés de Saumon Sauce Yaourt & Herbes',
    prepMinutes: 20,
    difficulty: 'Facile',
    servings: 2,
    description:
      'Utilisez vos yaourts proches de la date limite pour préparer une sauce onctueuse et légère qui sublime le poisson.',
    ingredients: [
      { name: 'Yaourt nature brassé', keywords: ['yaourt'], amount: '2 pots' },
      { name: 'Pavés de saumon', keywords: ['saumon', 'poisson'], amount: '2 pavés' },
      { name: 'Épinards ou salade', keywords: ['epinard', 'salade', 'tomate'], amount: '100 g' },
      { name: 'Jus de citron ou orange', keywords: ['citron', 'orange', 'jus'], amount: '1 filet' },
    ],
    steps: [
      'Mélangez les yaourts nature avec une pointe de sel, du poivre et un filet d’agrume pour obtenir une sauce fraîche.',
      'Saisissez les pavés de saumon côté peau 4 minutes à feu moyen-vif, puis 2 minutes côté chair.',
      'Servez aussitôt avec les jeunes pousses d’épinards et nappez généreusement de sauce yaourt.',
    ],
  },
  {
    id: 'rec-gratin-revisite-poulet',
    title: 'Bowl Anti-Gaspi Poulet, Gratin & Sauce Yaourt',
    prepMinutes: 15,
    difficulty: 'Facile',
    servings: 2,
    description:
      'Transformez un reste de gratin et des ingrédients urgents en un déjeuner complet et zéro déchet.',
    ingredients: [
      { name: 'Reste de gratin ou légumes', keywords: ['gratin', 'courgette', 'legume'], amount: '2 portions' },
      { name: 'Filets de poulet', keywords: ['poulet', 'dinde'], amount: '150 g' },
      { name: 'Yaourt nature', keywords: ['yaourt', 'creme'], amount: '1 pot' },
      { name: 'Épinards ou tomates', keywords: ['epinard', 'tomate'], amount: '1 poignée' },
    ],
    steps: [
      'Réchauffez doucement le reste de gratin de courgettes au four ou à la poêle couverte.',
      'Faites saisir des dés de poulet dorés à l’ail ou aux épices douces pendant 6 minutes.',
      'Dressez dans deux bols avec les pousses fraîches et ajoutez une cuillère de yaourt frais assaisonné.',
    ],
  },
  {
    id: 'rec-marinade-yaourt-poulet',
    title: 'Émincé de Poulet Mariné au Yaourt Doux',
    prepMinutes: 25,
    difficulty: 'Moyen',
    servings: 2,
    description:
      'La marinade au yaourt attendrit la volaille en quelques minutes et valorise deux produits urgents à la fois.',
    ingredients: [
      { name: 'Filets de poulet', keywords: ['poulet'], amount: '2 filets' },
      { name: 'Yaourts nature', keywords: ['yaourt'], amount: '1 pot' },
      { name: 'Crème fraîche', keywords: ['creme'], amount: '1 c. à soupe' },
      { name: 'Épices curry ou paprika', keywords: ['curry', 'paprika'], amount: '1 c. à café' },
    ],
    steps: [
      'Enrobez les dés de poulet dans un mélange de yaourt nature et d’épices douces pendant 10 minutes.',
      'Saisissez à la poêle bien chaude pendant 7 minutes jusqu’à légère caramélisation.',
      'Liez le jus de cuisson avec une cuillère de crème fraîche en fin de cuisson.',
    ],
  },
  {
    id: 'rec-pates-tomates-poulet',
    title: 'Pâtes Fondantes Poulet & Tomates du Placard',
    prepMinutes: 22,
    difficulty: 'Facile',
    servings: 2,
    description:
      'Associe vos filets de poulet urgents aux réserves du garde-manger (pâtes et tomates concassées).',
    ingredients: [
      { name: 'Filets de poulet', keywords: ['poulet'], amount: '2 filets' },
      { name: 'Pâtes sèches', keywords: ['pate', 'penne', 'spaghetti'], amount: '200 g' },
      { name: 'Tomates concassées', keywords: ['tomate'], amount: '1 boîte' },
      { name: "Huile d'olive", keywords: ['huile'], amount: '1 c. à soupe' },
    ],
    steps: [
      'Faites cuire les pâtes dans un grand volume d’eau bouillante salée.',
      'Faites dorer les dés de poulet dans l’huile d’olive puis versez les tomates concassées et laissez mijoter 8 minutes.',
      'Mélangez les pâtes égouttées à la sauce bien chaude et servez aussitôt.',
    ],
  },
];
