import { HardDrive, Wifi, Zap } from 'lucide-react';
import { EspStatus } from '../types/smartmeal';

interface TelemetryBannerProps {
  status: EspStatus;
}

export function TelemetryBanner({ status }: TelemetryBannerProps) {
  const littleFsTotalMb = Math.round(status.littleFsTotalKb / 1024);

  return (
    <section
      aria-label="Statut du boîtier ESP32"
      className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3.5 sm:px-5 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-6 text-xs sm:text-sm">
        <div className="flex items-center gap-2 text-slate-700 min-w-0">
          <Wifi className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="font-semibold text-emerald-700 whitespace-nowrap">
            Connecté
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono text-xs text-slate-600 truncate">
            {status.mdnsHost}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>Prise secteur :</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {status.powerWatts} W
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>Mémoire locale :</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {status.littleFsUsedKb} Ko / {littleFsTotalMb} Mo
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
