import { useCallback, useEffect, useMemo, useState } from 'react';
import { EspDeviceView } from './components/EspDeviceView';
import { FridgeDashboard } from './components/FridgeDashboard';
import { Navigation } from './components/Navigation';
import { RecipesView } from './components/RecipesView';
import { ScannerAddView } from './components/ScannerAddView';
import { INITIAL_ESP_STATUS } from './data/seedData';
import { espApi } from './services/espApi';
import {
  ApiMode,
  EspStatus,
  FridgeItem,
  InventoryViewFilter,
  NewFridgeItemInput,
  TabId,
} from './types/smartmeal';
import { computeFridgeKpis, filterItemsByView } from './utils/fridgeLogic';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('fridge');
  const [apiMode, setApiMode] = useState<ApiMode>(() => espApi.getMode());
  const [baseUrl, setBaseUrl] = useState<string>(() => espApi.getBaseUrl());
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [status, setStatus] = useState<EspStatus>(INITIAL_ESP_STATUS);
  const [viewFilter, setViewFilter] = useState<InventoryViewFilter>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const [loadedItems, loadedStatus] = await Promise.all([
        espApi.getItems(),
        espApi.getStatus(),
      ]);
      setItems(loadedItems);
      setStatus(loadedStatus);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les données du boîtier SmartMeal.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, apiMode, baseUrl]);

  const kpis = useMemo(() => computeFridgeKpis(items), [items]);

  const filteredItems = useMemo(
    () => filterItemsByView(items, viewFilter),
    [items, viewFilter]
  );

  async function handleAddItem(input: NewFridgeItemInput) {
    const created = await espApi.addItem(input);
    setItems((prev) => [created, ...prev]);
  }

  async function handleAddItemsBatch(inputs: NewFridgeItemInput[]) {
    const created = await espApi.addItemsBatch(inputs);
    setItems((prev) => [...created, ...prev]);
    setViewFilter('all');
    setActiveTab('fridge');
  }

  async function handleReportUnrecognized(
    labels: string[],
    receiptFileName?: string
  ) {
    return espApi.reportUnrecognizedReceiptItems(labels, receiptFileName);
  }

  async function handleUpdateQuantity(id: string, nextQuantity: number) {
    try {
      const updated = await espApi.updateItemQuantity(id, nextQuantity);
      setItems((prev) => {
        if (!updated) {
          return prev.filter((item) => item.id !== id);
        }
        return prev.map((item) => (item.id === id ? updated : item));
      });
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Erreur lors de la mise à jour.'
      );
    }
  }

  async function handleDeleteItem(id: string) {
    try {
      await espApi.deleteItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Erreur lors de la suppression.'
      );
    }
  }

  async function handleResetDemo() {
    const seed = await espApi.resetDemoInventory();
    setItems(seed);
    setViewFilter('all');
  }

  function handleChangeMode(nextMode: ApiMode) {
    espApi.setMode(nextMode);
    setApiMode(nextMode);
    setApiError(null);
  }

  function handleChangeBaseUrl(nextUrl: string) {
    espApi.setBaseUrl(nextUrl);
    setBaseUrl(nextUrl);
  }

  async function handleCheckOta() {
    return espApi.checkOtaUpdates();
  }

  async function handleInstallDemoOta() {
    const nextStatus = await espApi.installDemoOtaUpdate();
    setStatus(nextStatus);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        urgentCount={kpis.urgentCount}
        apiMode={apiMode}
        firmwareVersion={status.firmwareVersion}
      />

      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {apiError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-800"
            >
              <div>
                <p className="font-semibold">Connexion ESP32 interrompue</p>
                <p className="text-xs text-red-700 mt-0.5">{apiError}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={loadData}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors cursor-pointer"
                >
                  Réessayer
                </button>
                {apiMode === 'esp32' && (
                  <button
                    type="button"
                    onClick={() => handleChangeMode('demo')}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors cursor-pointer"
                  >
                    Revenir en Mode Démo
                  </button>
                )}
              </div>
            </div>
          )}

          {isLoading ? (
            <div aria-busy="true" className="space-y-4">
              <div className="h-16 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="h-64 rounded-3xl bg-white border border-slate-200/80 animate-pulse" />
                <div className="h-64 rounded-3xl bg-white border border-slate-200/80 animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'fridge' && (
                <FridgeDashboard
                  items={items}
                  filteredItems={filteredItems}
                  kpis={kpis}
                  viewFilter={viewFilter}
                  onChangeViewFilter={setViewFilter}
                  status={status}
                  apiMode={apiMode}
                  onUpdateQuantity={handleUpdateQuantity}
                  onDeleteItem={handleDeleteItem}
                  onGoToScanner={() => setActiveTab('scanner')}
                  onResetDemo={handleResetDemo}
                />
              )}

              {activeTab === 'scanner' && (
                <ScannerAddView
                  onAddItem={handleAddItem}
                  onAddItemsBatch={handleAddItemsBatch}
                  onReportUnrecognized={handleReportUnrecognized}
                  onGoToFridge={() => setActiveTab('fridge')}
                />
              )}

              {activeTab === 'recipes' && <RecipesView items={items} />}

              {activeTab === 'esp32' && (
                <EspDeviceView
                  status={status}
                  apiMode={apiMode}
                  baseUrl={baseUrl}
                  onChangeMode={handleChangeMode}
                  onChangeBaseUrl={handleChangeBaseUrl}
                  onCheckOta={handleCheckOta}
                  onInstallDemoOta={handleInstallDemoOta}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
