import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Clock,
  Minus,
  Package,
  Pencil,
  Plus,
  Refrigerator,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  ApiMode,
  EspStatus,
  FridgeItem,
  FridgeKpis,
  InventoryViewFilter,
} from '../types/smartmeal';
import {
  CATEGORY_EMOJI,
  KITCHEN_SHELVES,
  assignItemToShelf,
  getFreshnessMeta,
} from '../utils/fridgeLogic';
import { TelemetryBanner } from './TelemetryBanner';

interface FridgeDashboardProps {
  items: FridgeItem[];
  filteredItems: FridgeItem[];
  kpis: FridgeKpis;
  viewFilter: InventoryViewFilter;
  onChangeViewFilter: (view: InventoryViewFilter) => void;
  status: EspStatus;
  apiMode: ApiMode;
  onUpdateQuantity: (id: string, nextQuantity: number) => void;
  onDeleteItem: (id: string) => void;
  onGoToScanner: () => void;
  onResetDemo: () => void;
}

const VIEW_OPTIONS: Array<{ id: InventoryViewFilter; label: string }> = [
  { id: 'all', label: 'Tout' },
  { id: 'frigo', label: 'Mon Frigo' },
  { id: 'placard', label: 'Placards & Conserves' },
];

export function FridgeDashboard({
  items,
  filteredItems,
  kpis,
  viewFilter,
  onChangeViewFilter,
  status,
  apiMode,
  onUpdateQuantity,
  onDeleteItem,
  onGoToScanner,
  onResetDemo,
}: FridgeDashboardProps) {
  const [isEditing, setIsEditing] = useState(false);

  const showFridge = viewFilter === 'all' || viewFilter === 'frigo';
  const showPlacard = viewFilter === 'all' || viewFilter === 'placard';

  const fridgeShelves = KITCHEN_SHELVES.filter((s) => s.zone === 'frigo');
  const placardShelves = KITCHEN_SHELVES.filter((s) => s.zone === 'placard');

  function renderItemTile(item: FridgeItem) {
    const freshness = getFreshnessMeta(item.expirationDate);
    const emoji = CATEGORY_EMOJI[item.category];

    const badgeStyle =
      freshness.level === 'expired'
        ? 'text-red-700 bg-red-50'
        : freshness.level === 'urgent'
          ? 'text-amber-800 bg-amber-50'
          : freshness.level === 'long_life'
            ? 'text-amber-900 bg-amber-100/70'
            : freshness.level === 'no_dlc'
              ? 'text-slate-600 bg-slate-100'
              : 'text-emerald-700 bg-emerald-50';

    return (
      <article
        key={item.id}
        data-testid="inventory-tile"
        className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-2xs flex flex-col justify-between gap-2.5"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <span
              aria-hidden="true"
              className="h-9 w-9 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-lg shrink-0"
            >
              {emoji}
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-semibold text-slate-900 leading-snug break-words">
                {item.name}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">{item.category}</p>
            </div>
          </div>

          {!isEditing && (
            <span
              aria-label={`Quantité : ${item.quantity}`}
              className="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-lg tabular-nums shrink-0"
            >
              x{item.quantity}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold tabular-nums leading-none whitespace-nowrap ${badgeStyle}`}
          >
            {freshness.level === 'expired' && (
              <XCircle className="h-3 w-3 shrink-0" />
            )}
            {freshness.level === 'urgent' && (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            )}
            {freshness.level === 'fresh' && (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            )}
            {(freshness.level === 'long_life' || freshness.level === 'no_dlc') && (
              <Clock className="h-3 w-3 shrink-0" />
            )}
            <span>{freshness.label}</span>
          </span>

          {isEditing && (
            <div className="flex items-center gap-1 shrink-0">
              <div className="flex items-center bg-slate-50 border border-slate-200/80 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                  aria-label={`Diminuer la quantité de ${item.name}`}
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-slate-700 hover:bg-white transition-colors cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span
                  aria-label={`Quantité de ${item.name}`}
                  className="w-6 text-center text-xs font-mono font-semibold text-slate-900 tabular-nums"
                >
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                  aria-label={`Augmenter la quantité de ${item.name}`}
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-slate-700 hover:bg-white transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                aria-label={`Supprimer ${item.name}`}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Primary Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900">
            Inventaire
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Vue intérieure de votre réfrigérateur et de vos placards connectés.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            aria-pressed={isEditing}
            className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              isEditing
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isEditing ? (
              <>
                <Check className="h-4 w-4" />
                <span>Terminer</span>
              </>
            ) : (
              <>
                <Pencil className="h-4 w-4" />
                <span>Modifier</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onGoToScanner}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors duration-150 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter</span>
          </button>
        </div>
      </div>

      {/* Simplified ESP32 Hardware Banner */}
      <TelemetryBanner status={status} />

      {/* View Selector + Quick KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sélecteur de zone d'inventaire"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {VIEW_OPTIONS.map((option) => {
            const active = viewFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeViewFilter(option.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Compact KPI Summary */}
        <section
          aria-label="Indicateurs rapides"
          className="grid grid-cols-3 gap-2 sm:gap-3"
        >
          <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center gap-2 shadow-2xs">
            <Package className="h-4 w-4 text-slate-400 hidden sm:block shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 truncate">En stock</p>
              <p className="text-sm font-display font-bold text-slate-900 tabular-nums">
                {kpis.totalItems} <span className="font-normal text-xs text-slate-500">({kpis.totalUnits})</span>
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center gap-2 shadow-2xs">
            <AlertTriangle
              className={`h-4 w-4 hidden sm:block shrink-0 ${
                kpis.urgentCount > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 truncate">Urgents</p>
              <p
                className={`text-sm font-display font-bold tabular-nums ${
                  kpis.urgentCount > 0 ? 'text-amber-600' : 'text-slate-900'
                }`}
              >
                {kpis.urgentCount}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center gap-2 shadow-2xs">
            <XCircle
              className={`h-4 w-4 hidden sm:block shrink-0 ${
                kpis.expiredCount > 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 truncate">Périmés</p>
              <p
                className={`text-sm font-display font-bold tabular-nums ${
                  kpis.expiredCount > 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {kpis.expiredCount}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Empty Global State */}
      {items.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center shadow-xs">
          <p className="text-base font-display font-semibold text-slate-900">
            Votre inventaire est vide
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Scannez un ticket de caisse ou ajoutez un aliment pour remplir vos étagères.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToScanner}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              Ajouter des produits
            </button>
            {apiMode === 'demo' && (
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restaurer l’inventaire démo</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Kitchen Interior Furniture Layout */
        <div
          data-testid="kitchen-interior"
          className={`grid grid-cols-1 ${
            showFridge && showPlacard ? 'xl:grid-cols-12' : ''
          } gap-5 items-start`}
        >
          {/* Section Réfrigérateur */}
          {showFridge && (
            <section
              aria-label="Réfrigérateur — Vue intérieure"
              className={`${
                showPlacard ? 'xl:col-span-7' : ''
              } rounded-3xl bg-gradient-to-b from-sky-50/90 via-sky-50/50 to-slate-50/90 border border-sky-200/80 p-4 sm:p-5 space-y-4`}
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-sky-200/70">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-white/90 border border-sky-200/70 text-sky-700 flex items-center justify-center shrink-0">
                    <Refrigerator className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-display font-bold text-slate-900">
                      Réfrigérateur
                    </h2>
                    <p className="text-xs text-sky-800/80 tabular-nums">
                      Froid ventilé · {status.temperatureCelsius.toFixed(1)} °C
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-sky-900 bg-white/80 px-2.5 py-1 rounded-lg tabular-nums">
                  {filteredItems.filter((i) => i.zone === 'frigo').length} articles
                </span>
              </div>

              <div className="divide-y divide-sky-200/70 space-y-4">
                {fridgeShelves.map((shelf, idx) => {
                  const shelfItems = filteredItems.filter(
                    (item) =>
                      item.zone === 'frigo' && assignItemToShelf(item) === shelf.id
                  );

                  return (
                    <div
                      key={shelf.id}
                      className={idx > 0 ? 'pt-4' : ''}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <h3 className="text-xs font-display font-bold tracking-wide text-sky-900/90">
                          {shelf.title}
                        </h3>
                        <span className="text-[11px] font-mono text-sky-700/80 tabular-nums">
                          {shelfItems.length}
                        </span>
                      </div>

                      {shelfItems.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-2">
                          Aucun article sur cette étagère
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {shelfItems.map(renderItemTile)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section Garde-manger / Placards & Conserves */}
          {showPlacard && (
            <section
              aria-label="Placards et conserves — Vue intérieure"
              className={`${
                showFridge ? 'xl:col-span-5' : ''
              } rounded-3xl bg-gradient-to-b from-amber-50/80 via-amber-50/45 to-orange-50/35 border border-amber-200/80 p-4 sm:p-5 space-y-4`}
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-amber-200/70">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-white/90 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
                    <Archive className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-display font-bold text-slate-900">
                      Placards &amp; Conserves
                    </h2>
                    <p className="text-xs text-amber-900/75">
                      Garde-manger tempéré · Longue durée
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-amber-900 bg-white/80 px-2.5 py-1 rounded-lg tabular-nums">
                  {filteredItems.filter((i) => i.zone === 'placard').length} articles
                </span>
              </div>

              <div className="divide-y divide-amber-200/70 space-y-4">
                {placardShelves.map((shelf, idx) => {
                  const shelfItems = filteredItems.filter(
                    (item) =>
                      item.zone === 'placard' && assignItemToShelf(item) === shelf.id
                  );

                  return (
                    <div
                      key={shelf.id}
                      className={idx > 0 ? 'pt-4' : ''}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <h3 className="text-xs font-display font-bold tracking-wide text-amber-900/90">
                          {shelf.title}
                        </h3>
                        <span className="text-[11px] font-mono text-amber-800/80 tabular-nums">
                          {shelfItems.length}
                        </span>
                      </div>

                      {shelfItems.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-2">
                          Aucun article sur cette étagère
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 gap-2.5">
                          {shelfItems.map(renderItemTile)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
