import { Cpu, Refrigerator, ScanBarcode, Sparkles } from 'lucide-react';
import { ApiMode, TabId } from '../types/smartmeal';

interface NavigationProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  urgentCount: number;
  apiMode: ApiMode;
  firmwareVersion: string;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: typeof Refrigerator;
}> = [
  {
    id: 'fridge',
    label: 'Inventaire',
    mobileLabel: 'Inventaire',
    icon: Refrigerator,
  },
  {
    id: 'scanner',
    label: 'Ajouter',
    mobileLabel: 'Ajouter',
    icon: ScanBarcode,
  },
  {
    id: 'recipes',
    label: 'Recettes IA',
    mobileLabel: 'Recettes',
    icon: Sparkles,
  },
  {
    id: 'esp32',
    label: 'Boîtier ESP32',
    mobileLabel: 'ESP32',
    icon: Cpu,
  },
];

export function Navigation({
  activeTab,
  onSelectTab,
  urgentCount,
  apiMode,
  firmwareVersion,
}: NavigationProps) {
  return (
    <>
      {/* Mobile Top Bar (compact 48px) */}
      <header className="md:hidden sticky top-0 z-30 h-12 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white font-display font-bold text-sm shrink-0">
            S
          </span>
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            SmartMeal
          </span>
          <span className="text-xs text-slate-400 whitespace-nowrap" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap truncate">
            LifeStyle
          </span>
        </div>

        <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 tabular-nums">
          {apiMode === 'demo' ? 'Mode Démo' : 'ESP32 Local'}
        </span>
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 bg-white border-r border-slate-200/80 min-h-screen sticky top-0 h-screen justify-between px-4 py-6">
        <div>
          <div className="px-2 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-display font-bold text-lg shrink-0">
                S
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-lg tracking-tight text-slate-900 leading-tight whitespace-nowrap">
                  SmartMeal
                </p>
                <p className="text-xs text-slate-500 whitespace-nowrap">
                  Écosystème LifeStyle
                </p>
              </div>
            </div>
          </div>

          <nav aria-label="Navigation principale" className="mt-6 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3 whitespace-nowrap">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>

                  {item.id === 'fridge' && urgentCount > 0 && (
                    <span className="text-xs font-mono font-semibold text-amber-700 tabular-nums">
                      {urgentCount} urgent{urgentCount > 1 ? 's' : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 px-2">
          <div className="text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700">
              {apiMode === 'demo' ? 'Simulation locale' : 'Connexion ESP32 active'}
            </p>
            <p className="font-mono text-[11px] text-slate-400">
              {apiMode === 'demo'
                ? `localStorage · ${firmwareVersion}`
                : `http://smartmeal.local · ${firmwareVersion}`}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar (60px height) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-white/95 backdrop-blur-md border-t border-slate-200/80 grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}
              />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
