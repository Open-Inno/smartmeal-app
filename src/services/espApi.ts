import {
  DEMO_OTA_RESULT,
  INITIAL_ESP_STATUS,
  createInitialFridgeItems,
} from '../data/seedData';
import {
  ApiMode,
  EspStatus,
  FridgeItem,
  NewFridgeItemInput,
  OtaCheckResult,
  ReceiptReportResult,
} from '../types/smartmeal';

const STORAGE_KEYS = {
  MODE: 'smartmeal_api_mode_v1',
  BASE_URL: 'smartmeal_esp_base_url_v1',
  ITEMS: 'smartmeal_demo_items_v2',
  STATUS: 'smartmeal_demo_status_v2',
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in constrained webviews
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildUrl(baseUrl: string, path: string): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  return cleanBase ? `${cleanBase}${path}` : path;
}

async function espFetch<T>(
  baseUrl: string,
  path: string,
  options?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(buildUrl(baseUrl, path), {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Erreur ESP32 HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        'Délai dépassé : le boîtier ESP32 local ne répond pas sur le réseau.'
      );
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : 'Impossible de joindre le microcontrôleur ESP32.'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export const espApi = {
  getMode(): ApiMode {
    const mode = readStorage<ApiMode>(STORAGE_KEYS.MODE, 'demo');
    return mode === 'esp32' ? 'esp32' : 'demo';
  },

  setMode(mode: ApiMode): void {
    writeStorage(STORAGE_KEYS.MODE, mode);
  },

  getBaseUrl(): string {
    return readStorage<string>(STORAGE_KEYS.BASE_URL, '');
  },

  setBaseUrl(url: string): void {
    writeStorage(STORAGE_KEYS.BASE_URL, url.trim());
  },

  async getStatus(): Promise<EspStatus> {
    if (this.getMode() === 'esp32') {
      return espFetch<EspStatus>(this.getBaseUrl(), '/api/status');
    }

    const stored = readStorage<EspStatus | null>(STORAGE_KEYS.STATUS, null);
    if (!stored) {
      const fresh: EspStatus = {
        ...INITIAL_ESP_STATUS,
        lastSyncIso: new Date().toISOString(),
      };
      writeStorage(STORAGE_KEYS.STATUS, fresh);
      return fresh;
    }
    return stored;
  },

  async getItems(): Promise<FridgeItem[]> {
    if (this.getMode() === 'esp32') {
      return espFetch<FridgeItem[]>(this.getBaseUrl(), '/api/items');
    }

    const stored = readStorage<FridgeItem[] | null>(STORAGE_KEYS.ITEMS, null);
    if (!stored) {
      const seed = createInitialFridgeItems();
      writeStorage(STORAGE_KEYS.ITEMS, seed);
      return seed;
    }
    return stored;
  },

  async addItem(input: NewFridgeItemInput): Promise<FridgeItem> {
    if (this.getMode() === 'esp32') {
      return espFetch<FridgeItem>(this.getBaseUrl(), '/api/items', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    }

    const items = await this.getItems();
    const newItem: FridgeItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      zone: input.zone,
      category: input.category,
      quantity: Math.max(1, Math.round(input.quantity)),
      unit: input.unit?.trim() || undefined,
      expirationDate: input.expirationDate,
      addedAt: new Date().toISOString().slice(0, 10),
    };

    const next = [newItem, ...items];
    writeStorage(STORAGE_KEYS.ITEMS, next);
    return newItem;
  },

  async addItemsBatch(inputs: NewFridgeItemInput[]): Promise<FridgeItem[]> {
    if (this.getMode() === 'esp32') {
      return espFetch<FridgeItem[]>(this.getBaseUrl(), '/api/items/batch', {
        method: 'POST',
        body: JSON.stringify({ items: inputs }),
      });
    }

    const existing = await this.getItems();
    const todayIso = new Date().toISOString().slice(0, 10);
    const created: FridgeItem[] = inputs.map((input, idx) => ({
      id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      zone: input.zone,
      category: input.category,
      quantity: Math.max(1, Math.round(input.quantity)),
      unit: input.unit?.trim() || undefined,
      expirationDate: input.expirationDate,
      addedAt: todayIso,
    }));

    const next = [...created, ...existing];
    writeStorage(STORAGE_KEYS.ITEMS, next);
    return created;
  },

  async reportUnrecognizedReceiptItems(
    labels: string[],
    receiptFileName?: string
  ): Promise<ReceiptReportResult> {
    if (this.getMode() === 'esp32') {
      return espFetch<ReceiptReportResult>(
        this.getBaseUrl(),
        '/api/lifestyle/receipt-feedback',
        {
          method: 'POST',
          body: JSON.stringify({ labels, receiptFileName }),
        }
      );
    }

    await sleep(450);
    return {
      reportedCount: labels.length,
      emailSentTo: 'ocr-feedback@lifestyle-iot.cloud',
      ticketReference: `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
      timestampIso: new Date().toISOString(),
    };
  },

  async updateItemQuantity(id: string, quantity: number): Promise<FridgeItem | null> {
    const safeQuantity = Math.max(0, Math.round(quantity));

    if (this.getMode() === 'esp32') {
      if (safeQuantity === 0) {
        await this.deleteItem(id);
        return null;
      }
      return espFetch<FridgeItem>(this.getBaseUrl(), `/api/items/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity: safeQuantity }),
      });
    }

    const items = await this.getItems();
    if (safeQuantity === 0) {
      const filtered = items.filter((item) => item.id !== id);
      writeStorage(STORAGE_KEYS.ITEMS, filtered);
      return null;
    }

    let updatedItem: FridgeItem | null = null;
    const next = items.map((item) => {
      if (item.id === id) {
        updatedItem = { ...item, quantity: safeQuantity };
        return updatedItem;
      }
      return item;
    });

    writeStorage(STORAGE_KEYS.ITEMS, next);
    return updatedItem;
  },

  async deleteItem(id: string): Promise<void> {
    if (this.getMode() === 'esp32') {
      await espFetch<void>(this.getBaseUrl(), `/api/items/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      return;
    }

    const items = await this.getItems();
    const next = items.filter((item) => item.id !== id);
    writeStorage(STORAGE_KEYS.ITEMS, next);
  },

  async resetDemoInventory(): Promise<FridgeItem[]> {
    const seed = createInitialFridgeItems();
    writeStorage(STORAGE_KEYS.ITEMS, seed);
    return seed;
  },

  async checkOtaUpdates(): Promise<OtaCheckResult> {
    if (this.getMode() === 'esp32') {
      return espFetch<OtaCheckResult>(this.getBaseUrl(), '/api/ota/check', {
        method: 'POST',
      });
    }

    await sleep(650);
    const currentStatus = await this.getStatus();
    if (currentStatus.firmwareVersion === DEMO_OTA_RESULT.latestVersion) {
      return {
        ...DEMO_OTA_RESULT,
        updateAvailable: false,
        currentVersion: currentStatus.firmwareVersion,
      };
    }
    return {
      ...DEMO_OTA_RESULT,
      currentVersion: currentStatus.firmwareVersion,
    };
  },

  async installDemoOtaUpdate(): Promise<EspStatus> {
    await sleep(800);
    const current = await this.getStatus();
    const updated: EspStatus = {
      ...current,
      firmwareVersion: DEMO_OTA_RESULT.latestVersion,
      uiVersion: DEMO_OTA_RESULT.latestVersion,
      littleFsUsedKb: 462,
      lastSyncIso: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.STATUS, updated);
    return updated;
  },
};
