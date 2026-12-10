import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Mail,
  Plus,
  ReceiptText,
  ScanBarcode,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import {
  BARCODE_SCAN_PRESETS,
  createSimulatedReceiptEntries,
} from '../data/seedData';
import {
  FridgeCategory,
  NewFridgeItemInput,
  ReceiptReportResult,
  ReceiptScanEntry,
  StorageZone,
} from '../types/smartmeal';
import { addDaysIso, ZONE_CATEGORIES } from '../utils/fridgeLogic';

interface ScannerAddViewProps {
  onAddItem: (input: NewFridgeItemInput) => Promise<void>;
  onAddItemsBatch: (inputs: NewFridgeItemInput[]) => Promise<void>;
  onReportUnrecognized: (
    labels: string[],
    receiptFileName?: string
  ) => Promise<ReceiptReportResult>;
  onGoToFridge: () => void;
}

type AddMode = 'single' | 'receipt';
type ReceiptStep = 'upload' | 'step1_triage' | 'step2_confirm';

export function ScannerAddView({
  onAddItem,
  onAddItemsBatch,
  onReportUnrecognized,
  onGoToFridge,
}: ScannerAddViewProps) {
  const [mode, setMode] = useState<AddMode>('single');

  // --- Mode A: Single item state ---
  const [name, setName] = useState('');
  const [zone, setZone] = useState<StorageZone>('frigo');
  const [category, setCategory] = useState<FridgeCategory>('Produits laitiers');
  const [quantity, setQuantity] = useState<number>(1);
  const [noExpirationDate, setNoExpirationDate] = useState(false);
  const [expirationDate, setExpirationDate] = useState<string>(() => addDaysIso(7));
  const [scanIndex, setScanIndex] = useState(0);
  const [lastBarcode, setLastBarcode] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successName, setSuccessName] = useState<string | null>(null);

  // --- Mode B: 2-Step Receipt OCR state ---
  const [receiptStep, setReceiptStep] = useState<ReceiptStep>('upload');
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [receiptEntries, setReceiptEntries] = useState<ReceiptScanEntry[]>([]);
  const [selectedUnknownIds, setSelectedUnknownIds] = useState<string[]>([]);
  const [isReportingUnknown, setIsReportingUnknown] = useState(false);
  const [reportConfirmation, setReportConfirmation] =
    useState<ReceiptReportResult | null>(null);
  const [isSavingBatch, setIsSavingBatch] = useState(false);

  const availableCategories = ZONE_CATEGORIES[zone];

  function handleZoneChange(nextZone: StorageZone) {
    setZone(nextZone);
    const allowed = ZONE_CATEGORIES[nextZone];
    if (!allowed.includes(category)) {
      setCategory(allowed[0]);
    }
    if (nextZone === 'placard' && !noExpirationDate) {
      setExpirationDate(addDaysIso(1095));
    } else if (nextZone === 'frigo' && !noExpirationDate) {
      setExpirationDate(addDaysIso(7));
    }
  }

  function handleQuickScan() {
    setIsScanning(true);
    setErrorMessage(null);
    setSuccessName(null);

    const preset = BARCODE_SCAN_PRESETS[scanIndex % BARCODE_SCAN_PRESETS.length];
    setTimeout(() => {
      setName(preset.name);
      setZone(preset.zone);
      setCategory(preset.category);
      setQuantity(preset.quantity);
      if (preset.shelfLifeDays === null) {
        setNoExpirationDate(true);
      } else {
        setNoExpirationDate(false);
        setExpirationDate(addDaysIso(preset.shelfLifeDays));
      }
      setLastBarcode(preset.barcode);
      setScanIndex((prev) => prev + 1);
      setIsScanning(false);
    }, 280);
  }

  function applyShortcutDays(days: number) {
    setNoExpirationDate(false);
    setExpirationDate(addDaysIso(days));
    setErrorMessage(null);
  }

  async function handleSubmitSingle(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessName(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Veuillez saisir le nom du produit avant de l’ajouter.');
      return;
    }

    if (!noExpirationDate && !expirationDate) {
      setErrorMessage('Veuillez sélectionner une date de péremption ou choisir « Sans date ».');
      return;
    }

    if (!Number.isFinite(quantity) || quantity < 1) {
      setErrorMessage('La quantité doit être d’au moins 1 unité.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddItem({
        name: trimmedName,
        zone,
        category,
        quantity,
        expirationDate: noExpirationDate ? null : expirationDate,
      });

      setSuccessName(trimmedName);
      setName('');
      setQuantity(1);
      setLastBarcode(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erreur lors de l’ajout du produit.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // --- Mode B handlers ---
  function startReceiptOcrSimulation(fileName?: string) {
    const entries = createSimulatedReceiptEntries();
    const unknownIds = entries
      .filter((entry) => !entry.recognizedAsFood)
      .map((entry) => entry.id);

    setReceiptFileName(fileName ?? 'ticket_supermarche_20261115.jpg');
    setReceiptEntries(entries);
    setSelectedUnknownIds(unknownIds);
    setReportConfirmation(null);
    setReceiptStep('step1_triage');
  }

  function handleReceiptFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    startReceiptOcrSimulation(file.name);
  }

  function toggleUnknownSelection(id: string) {
    setSelectedUnknownIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSendUnknownFeedback() {
    if (selectedUnknownIds.length === 0) return;
    setIsReportingUnknown(true);
    try {
      const labels = receiptEntries
        .filter((e) => selectedUnknownIds.includes(e.id))
        .map((e) => e.rawLabel);

      const res = await onReportUnrecognized(
        labels,
        receiptFileName ?? undefined
      );
      setReportConfirmation(res);
      setReceiptEntries((prev) =>
        prev.filter((e) => !selectedUnknownIds.includes(e.id))
      );
      setSelectedUnknownIds([]);
    } finally {
      setIsReportingUnknown(false);
    }
  }

  function updateFoodEntry(
    id: string,
    patch: Partial<ReceiptScanEntry>
  ) {
    setReceiptEntries((prev) =>
      prev.map((entry) => {
        if (entry.id !== id) return entry;
        const nextZone = patch.zone ?? entry.zone;
        let nextCategory = patch.category ?? entry.category;
        if (patch.zone && !ZONE_CATEGORIES[nextZone].includes(nextCategory)) {
          nextCategory = ZONE_CATEGORIES[nextZone][0];
        }
        return {
          ...entry,
          ...patch,
          zone: nextZone,
          category: nextCategory,
        };
      })
    );
  }

  async function handleSaveAllBatch() {
    const foodEntries = receiptEntries.filter((e) => e.recognizedAsFood);
    if (foodEntries.length === 0) return;

    setIsSavingBatch(true);
    try {
      const payload: NewFridgeItemInput[] = foodEntries.map((entry) => ({
        name: entry.name.trim() || entry.rawLabel,
        zone: entry.zone,
        category: entry.category,
        quantity: Math.max(1, entry.quantity),
        expirationDate: entry.expirationDate,
      }));
      await onAddItemsBatch(payload);
    } finally {
      setIsSavingBatch(false);
    }
  }

  const unrecognizedItems = receiptEntries.filter((e) => !e.recognizedAsFood);
  const foodItems = receiptEntries.filter((e) => e.recognizedAsFood);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900">
          Ajouter des produits
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Ajoutez un article isolé ou importez un ticket de caisse complet avec prédiction de péremption.
        </p>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Mode d'ajout"
        className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-2xl max-w-full"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'single'}
          onClick={() => setMode('single')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            mode === 'single'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Article unique (Code-barres / Manuel)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'receipt'}
          onClick={() => setMode('receipt')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            mode === 'receipt'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ticket de caisse (Photo / OCR)
        </button>
      </div>

      {/* MODE A: Single Item */}
      {mode === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Simulated Barcode Scanner */}
          <section
            aria-label="Simulateur de scan code-barres"
            className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Scanner code-barres
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Viseur optique simulé pour démonstration rapide
              </p>
            </div>

            <div className="relative h-44 rounded-xl bg-slate-900 overflow-hidden flex flex-col items-center justify-center p-4 text-center">
              <div className="absolute top-4 left-4 h-5 w-5 border-t-2 border-l-2 border-emerald-400 rounded-tl-sm" />
              <div className="absolute top-4 right-4 h-5 w-5 border-t-2 border-r-2 border-emerald-400 rounded-tr-sm" />
              <div className="absolute bottom-4 left-4 h-5 w-5 border-b-2 border-l-2 border-emerald-400 rounded-bl-sm" />
              <div className="absolute bottom-4 right-4 h-5 w-5 border-b-2 border-r-2 border-emerald-400 rounded-br-sm" />

              <div
                className={`w-4/5 h-0.5 transition-opacity duration-200 ${
                  isScanning ? 'bg-emerald-400 opacity-100' : 'bg-emerald-500/60 opacity-75'
                }`}
              />

              <ScanBarcode className="h-9 w-9 text-slate-300 mt-3" />
              <p className="text-xs font-mono text-slate-300 mt-2 tabular-nums">
                {isScanning
                  ? 'Lecture EAN-13 en cours…'
                  : lastBarcode
                    ? `Code détecté : ${lastBarcode}`
                    : 'Placez le code-barres devant l’objectif'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleQuickScan}
              disabled={isScanning}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ScanBarcode className="h-4 w-4" />
              <span>Simuler un scan rapide</span>
            </button>
          </section>

          {/* Manual Product Form */}
          <section
            aria-label="Formulaire d'ajout manuel"
            className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs"
          >
            <h2 className="text-base font-display font-semibold text-slate-900">
              Informations du produit
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sélectionnez la zone de rangement et la durée de conservation.
            </p>

            <form onSubmit={handleSubmitSingle} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="product-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Nom du produit
                </label>
                <input
                  id="product-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Ex : Yaourts Nature x4, Boîte Haricots Verts…"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-1.5">
                    Zone
                  </span>
                  <div
                    role="group"
                    aria-label="Zone de rangement"
                    className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl min-h-[44px]"
                  >
                    <button
                      type="button"
                      aria-pressed={zone === 'frigo'}
                      onClick={() => handleZoneChange('frigo')}
                      className={`rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        zone === 'frigo'
                          ? 'bg-white text-sky-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Frigo
                    </button>
                    <button
                      type="button"
                      aria-pressed={zone === 'placard'}
                      onClick={() => handleZoneChange('placard')}
                      className={`rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        zone === 'placard'
                          ? 'bg-white text-amber-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Placard
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="product-category"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Catégorie
                  </label>
                  <select
                    id="product-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FridgeCategory)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="product-quantity"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Quantité
                  </label>
                  <input
                    id="product-quantity"
                    type="number"
                    min={1}
                    max={99}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="product-expiration"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Date de péremption (DLC)
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { days: 3, label: '+3 jours' },
                      { days: 7, label: '+7 jours' },
                      { days: 14, label: '+14 jours' },
                      { days: 1095, label: 'Longue durée (+3 ans)' },
                    ].map((shortcut) => (
                      <button
                        key={shortcut.days}
                        type="button"
                        onClick={() => applyShortcutDays(shortcut.days)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {shortcut.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={noExpirationDate}
                      onClick={() => setNoExpirationDate((prev) => !prev)}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        noExpirationDate
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Sans date
                    </button>
                  </div>
                </div>

                {noExpirationDate ? (
                  <p className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600 flex items-center">
                    Produit sans date limite de consommation (Sans DLC)
                  </p>
                ) : (
                  <input
                    id="product-expiration"
                    type="date"
                    value={expirationDate}
                    onChange={(e) => {
                      setExpirationDate(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                  />
                )}
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="text-sm font-medium text-red-700 bg-red-50 border border-red-200/80 rounded-xl px-3.5 py-2.5"
                >
                  {errorMessage}
                </p>
              )}

              {successName && (
                <div
                  role="status"
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-emerald-50 border border-emerald-200/80 rounded-xl px-4 py-3 text-emerald-900"
                >
                  <span className="inline-flex items-center gap-2 text-sm font-medium">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>« {successName} » ajouté à l’inventaire.</span>
                  </span>
                  <button
                    type="button"
                    onClick={onGoToFridge}
                    className="text-xs font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 self-start sm:self-auto cursor-pointer whitespace-nowrap"
                  >
                    Voir dans Inventaire
                  </button>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {isSubmitting ? 'Enregistrement…' : 'Ajouter à l’inventaire'}
                  </span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* MODE B: 2-Step Receipt OCR Flow */}
      {mode === 'receipt' && (
        <div className="space-y-6">
          {/* Upload / Capture Screen */}
          {receiptStep === 'upload' && (
            <section
              aria-label="Import ou simulation de ticket de caisse"
              className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs max-w-2xl space-y-6"
            >
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <ReceiptText className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-display font-bold text-slate-900">
                    Scanner un ticket de caisse (OCR)
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Importez une photo de votre ticket de courses pour extraire automatiquement vos achats, filtrer le non-alimentaire et prédire les dates de péremption.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="min-h-[120px] rounded-2xl border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-slate-50/70 p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors">
                  <Upload className="h-6 w-6 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-800">
                    Importer une photo du ticket
                  </span>
                  <span className="text-xs text-slate-500">
                    JPG, PNG ou prise photo mobile
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptFileUpload}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => startReceiptOcrSimulation()}
                  className="min-h-[120px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors"
                >
                  <Sparkles className="h-6 w-6 text-emerald-400" />
                  <span className="text-sm font-semibold">
                    Simuler le scan d&apos;un ticket de caisse complet
                  </span>
                  <span className="text-xs text-slate-300">
                    6 articles alimentaires + 2 lignes non reconnues
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* Step 1: Triage & Reporting of Unrecognized Items */}
          {receiptStep === 'step1_triage' && (
            <section
              aria-label="Étape 1 : Tri des articles non reconnus"
              className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    Étape 1 sur 2 · Analyse de {receiptFileName}
                  </p>
                  <h2 className="text-lg font-display font-bold text-slate-900 mt-0.5">
                    Tri &amp; signalement des articles non reconnus
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptStep('upload')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 self-start sm:self-auto cursor-pointer"
                >
                  Changer de ticket
                </button>
              </div>

              {unrecognizedItems.length > 0 ? (
                <div className="rounded-2xl bg-amber-50/75 border border-amber-200/80 p-4 sm:p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-display font-bold text-amber-950">
                        {unrecognizedItems.length} article
                        {unrecognizedItems.length > 1 ? 's' : ''} non reconnu
                        {unrecognizedItems.length > 1 ? 's' : ''} comme alimentaire
                        {unrecognizedItems.length > 1 ? 's' : ''}
                      </h3>
                      <p className="text-xs text-amber-900/85 mt-0.5">
                        Cochez les lignes erronées ou hors alimentation pour les signaler à LifeStyle et améliorer la reconnaissance OCR.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {unrecognizedItems.map((entry) => {
                      const checked = selectedUnknownIds.includes(entry.id);
                      return (
                        <label
                          key={entry.id}
                          className="flex items-center justify-between gap-3 bg-white border border-amber-200/70 rounded-xl px-3.5 py-2.5 cursor-pointer"
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUnknownSelection(entry.id)}
                              className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                            />
                            <span className="font-mono text-xs sm:text-sm font-medium text-slate-900 truncate">
                              {entry.rawLabel}
                            </span>
                          </span>
                          <span className="text-[11px] font-medium text-amber-800 shrink-0">
                            Non alimentaire / Inconnu
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleSendUnknownFeedback}
                    disabled={
                      selectedUnknownIds.length === 0 || isReportingUnknown
                    }
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-900 text-white text-xs sm:text-sm font-semibold hover:bg-amber-950 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    <span>
                      {isReportingUnknown
                        ? 'Transmission à LifeStyle…'
                        : 'Signaler la sélection à LifeStyle (API + envoi photo mail)'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 p-4 flex items-center gap-3 text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <p className="text-sm font-medium">
                    Tous les articles restants sont prêts pour la prédiction de conservation.
                  </p>
                </div>
              )}

              {reportConfirmation && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-4 text-xs sm:text-sm text-emerald-900 space-y-1"
                >
                  <p className="font-semibold inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>
                      Signalement transmis à LifeStyle ({reportConfirmation.reportedCount} article
                      {reportConfirmation.reportedCount > 1 ? 's' : ''})
                    </span>
                  </p>
                  <p className="text-xs text-emerald-800">
                    Photo du ticket envoyée par mail à{' '}
                    <span className="font-mono">{reportConfirmation.emailSentTo}</span> · Référence{' '}
                    <span className="font-mono font-semibold">
                      {reportConfirmation.ticketReference}
                    </span>
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500">
                  {foodItems.length} article{foodItems.length > 1 ? 's' : ''} alimentaire
                  {foodItems.length > 1 ? 's' : ''} prêt
                  {foodItems.length > 1 ? 's' : ''} pour l’étape suivante.
                </p>
                <button
                  type="button"
                  onClick={() => setReceiptStep('step2_confirm')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    Continuer vers l&apos;étape 2 ({foodItems.length} articles alimentaires)
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </section>
          )}

          {/* Step 2: Smart Date Prediction & Batch Save */}
          {receiptStep === 'step2_confirm' && (
            <section
              aria-label="Étape 2 : Prédiction des dates et enregistrement groupé"
              className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    Étape 2 sur 2 · Prédiction intelligente
                  </p>
                  <h2 className="text-lg font-display font-bold text-slate-900 mt-0.5">
                    Vérifier les zones et dates prédites ({foodItems.length} articles)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptStep('step1_triage')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 self-start sm:self-auto cursor-pointer"
                >
                  Retour à l&apos;étape 1
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {foodItems.map((entry) => (
                  <div
                    key={entry.id}
                    data-testid="receipt-food-row"
                    className="py-4 first:pt-1 last:pb-1 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:items-center"
                  >
                    <div className="lg:col-span-4 min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {entry.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {entry.category}
                        {entry.predictionHint ? ` · Prédit : ${entry.predictionHint}` : ''}
                      </p>
                    </div>

                    <div className="lg:col-span-3">
                      <div
                        role="group"
                        aria-label={`Zone pour ${entry.name}`}
                        className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl"
                      >
                        <button
                          type="button"
                          aria-pressed={entry.zone === 'frigo'}
                          onClick={() => updateFoodEntry(entry.id, { zone: 'frigo' })}
                          className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            entry.zone === 'frigo'
                              ? 'bg-white text-sky-800 shadow-2xs'
                              : 'text-slate-600'
                          }`}
                        >
                          Frigo
                        </button>
                        <button
                          type="button"
                          aria-pressed={entry.zone === 'placard'}
                          onClick={() => updateFoodEntry(entry.id, { zone: 'placard' })}
                          className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            entry.zone === 'placard'
                              ? 'bg-white text-amber-800 shadow-2xs'
                              : 'text-slate-600'
                          }`}
                        >
                          Placard
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-2 flex items-center gap-2">
                      <label className="sr-only" htmlFor={`qty-${entry.id}`}>
                        Quantité pour {entry.name}
                      </label>
                      <input
                        id={`qty-${entry.id}`}
                        type="number"
                        min={1}
                        max={99}
                        value={entry.quantity}
                        onChange={(e) =>
                          updateFoodEntry(entry.id, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-20 min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums text-slate-900"
                      />
                      <span className="text-xs text-slate-500">unités</span>
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                      {entry.expirationDate === null ? (
                        <span className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-medium text-slate-700 flex items-center">
                          Sans date de péremption
                        </span>
                      ) : (
                        <input
                          type="date"
                          aria-label={`Date de péremption pour ${entry.name}`}
                          value={entry.expirationDate}
                          onChange={(e) =>
                            updateFoodEntry(entry.id, {
                              expirationDate: e.target.value || null,
                            })
                          }
                          className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-mono tabular-nums text-slate-900"
                        />
                      )}

                      <button
                        type="button"
                        aria-pressed={entry.expirationDate === null}
                        onClick={() =>
                          updateFoodEntry(entry.id, {
                            expirationDate:
                              entry.expirationDate === null ? addDaysIso(7) : null,
                          })
                        }
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                          entry.expirationDate === null
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        Sans date
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveAllBatch}
                  disabled={isSavingBatch || foodItems.length === 0}
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  <span>
                    {isSavingBatch
                      ? 'Enregistrement ESP32…'
                      : "Tout enregistrer dans l'inventaire ESP32"}
                  </span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
