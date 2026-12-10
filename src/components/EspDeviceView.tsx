import {
  CheckCircle2,
  Cpu,
  DownloadCloud,
  HardDrive,
  RefreshCw,
  Server,
  Wifi,
} from 'lucide-react';
import { useState } from 'react';
import { ApiMode, EspStatus, OtaCheckResult } from '../types/smartmeal';

interface EspDeviceViewProps {
  status: EspStatus;
  apiMode: ApiMode;
  baseUrl: string;
  onChangeMode: (mode: ApiMode) => void;
  onChangeBaseUrl: (url: string) => void;
  onCheckOta: () => Promise<OtaCheckResult>;
  onInstallDemoOta: () => Promise<void>;
}

export function EspDeviceView({
  status,
  apiMode,
  baseUrl,
  onChangeMode,
  onChangeBaseUrl,
  onCheckOta,
  onInstallDemoOta,
}: EspDeviceViewProps) {
  const [isCheckingOta, setIsCheckingOta] = useState(false);
  const [isInstallingOta, setIsInstallingOta] = useState(false);
  const [otaResult, setOtaResult] = useState<OtaCheckResult | null>(null);
  const [otaError, setOtaError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState(baseUrl);
  const [urlSaved, setUrlSaved] = useState(false);

  const littleFsPercent = Math.min(
    100,
    Math.round((status.littleFsUsedKb / status.littleFsTotalKb) * 100)
  );
  const littleFsTotalMb = Math.round(status.littleFsTotalKb / 1024);

  async function handleCheckOta() {
    setIsCheckingOta(true);
    setOtaError(null);
    try {
      const result = await onCheckOta();
      setOtaResult(result);
    } catch (err) {
      setOtaError(
        err instanceof Error
          ? err.message
          : 'Impossible de contacter le serveur de mise à jour LifeStyle.'
      );
    } finally {
      setIsCheckingOta(false);
    }
  }

  async function handleInstallDemoOta() {
    setIsInstallingOta(true);
    setOtaError(null);
    try {
      await onInstallDemoOta();
      setOtaResult((prev) =>
        prev
          ? {
              ...prev,
              updateAvailable: false,
              currentVersion: prev.latestVersion,
            }
          : null
      );
    } finally {
      setIsInstallingOta(false);
    }
  }

  function handleSaveUrl() {
    onChangeBaseUrl(urlDraft);
    setUrlSaved(true);
    setTimeout(() => setUrlSaved(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900">
          Boîtier ESP32 &amp; LifeStyle
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Télémétrie système, stockage LittleFS et synchronisation OTA avec la plateforme mère LifeStyle.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Hardware Specifications Card */}
        <section
          aria-label="Informations techniques du boîtier"
          className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  {status.deviceName}
                </h2>
                <p className="text-xs text-slate-500">
                  Plateforme mère : {status.ecosystem}
                </p>
              </div>
            </div>

            <span className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap">
              {status.firmwareVersion}
            </span>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Numéro de série</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                {status.serialNumber}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Adresse IP locale / mDNS</dt>
              <dd className="font-mono font-medium text-slate-900 text-right tabular-nums">
                {status.localIp} · {status.mdnsHost}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Firmware &amp; Interface Web</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                {status.firmwareVersion} (UI {status.uiVersion})
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 inline-flex items-center gap-1.5">
                <Wifi className="h-4 w-4 text-slate-400" />
                <span>Réseau Wi-Fi</span>
              </dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                {status.wifiSsid} ({status.wifiRssi} dBm)
              </dd>
            </div>
          </dl>

          {/* LittleFS Flash Storage Bar */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <HardDrive className="h-4 w-4 text-slate-400" />
                <span>Mémoire Flash LittleFS</span>
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {status.littleFsUsedKb} Ko / {littleFsTotalMb} Mo utilisés ({littleFsPercent} %)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={littleFsPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Occupation mémoire Flash LittleFS"
              className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-transform duration-200"
                style={{ width: `${littleFsPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Right Column: OTA + Mode Switch */}
        <div className="lg:col-span-5 space-y-6">
          {/* OTA Update Card */}
          <section
            aria-label="Mises à jour LifeStyle OTA"
            className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <DownloadCloud className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Mises à jour LifeStyle (OTA)
                </h2>
                <p className="text-xs text-slate-500">
                  Synchronisation Over-The-Air sans démontage
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckOta}
              disabled={isCheckingOta || isInstallingOta}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${isCheckingOta ? 'animate-spin' : ''}`}
              />
              <span>
                {isCheckingOta
                  ? 'Vérification auprès de LifeStyle…'
                  : 'Vérifier les mises à jour LifeStyle (OTA)'}
              </span>
            </button>

            {otaError && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 bg-red-50 border border-red-200/80 rounded-xl p-3"
              >
                {otaError}
              </p>
            )}

            {otaResult && otaResult.updateAvailable && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-display font-bold text-amber-800">
                    Nouvelle version {otaResult.latestVersion} disponible
                  </span>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {otaResult.packageSizeKb} Ko
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Source : <span className="font-mono">{otaResult.sourceServer}</span> ·{' '}
                  {otaResult.releaseDate}
                </p>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {otaResult.changelog.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>

                {apiMode === 'demo' && (
                  <button
                    type="button"
                    onClick={handleInstallDemoOta}
                    disabled={isInstallingOta}
                    className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isInstallingOta
                      ? 'Déploiement LittleFS en cours…'
                      : `Simuler la mise à jour vers ${otaResult.latestVersion}`}
                  </button>
                )}
              </div>
            )}

            {otaResult && !otaResult.updateAvailable && (
              <div className="pt-4 border-t border-slate-100 flex items-center gap-2.5 text-emerald-800 text-xs font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Votre boîtier est à jour ({otaResult.currentVersion}).
                </span>
              </div>
            )}
          </section>

          {/* Demo vs Real ESP32 Mode Toggle */}
          <section
            aria-label="Mode de connexion API"
            className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Source de données API
                </h2>
                <p className="text-xs text-slate-500">
                  Basculez entre la simulation locale et les endpoints REST ESP32
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Mode Démo ou API ESP32 réelle"
              className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl"
            >
              <button
                type="button"
                aria-pressed={apiMode === 'demo'}
                onClick={() => onChangeMode('demo')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  apiMode === 'demo'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mode Démo
              </button>
              <button
                type="button"
                aria-pressed={apiMode === 'esp32'}
                onClick={() => onChangeMode('esp32')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  apiMode === 'esp32'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                API ESP32 réelle
              </button>
            </div>

            {apiMode === 'esp32' ? (
              <div className="space-y-2.5 pt-1">
                <label
                  htmlFor="esp-base-url"
                  className="block text-xs font-medium text-slate-700"
                >
                  Hôte du boîtier ESP32 (vide si servi depuis LittleFS)
                </label>
                <div className="flex gap-2">
                  <input
                    id="esp-base-url"
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder="http://smartmeal.local"
                    className="flex-1 min-w-0 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={handleSaveUrl}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    {urlSaved ? 'Enregistré' : 'Appliquer'}
                  </button>
                </div>
                <p className="text-[11px] font-mono text-slate-500 leading-relaxed">
                  Endpoints : GET /api/status · GET/POST /api/items · POST /api/items/batch · DELETE /api/items/:id · POST /api/ota/check
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed">
                Les données sont stockées localement dans votre navigateur (<span className="font-mono">localStorage</span>) pour tester l’application sans matériel connecté.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
