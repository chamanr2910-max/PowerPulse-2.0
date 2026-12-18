import React from 'react';
import { Zap, Thermometer, Gauge, ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';
import { TelemetryPacket } from '../types/telemetry';
import { RATED_CURRENT_A } from '../services/simulator';

interface KpiGridProps {
  telemetry: TelemetryPacket;
}

export const KpiGrid: React.FC<KpiGridProps> = ({ telemetry }) => {
  const {
    current_A,
    fluctuation_A,
    temp_C,
    temp_rise_C_per_min,
    load_pct,
    status,
    relay,
  } = telemetry;

  const loadBarWidth = Math.min(100, Math.max(0, load_pct));

  const loadColor =
    load_pct >= 100
      ? 'bg-red-500'
      : load_pct >= 80
        ? 'bg-amber-400'
        : load_pct >= 55
          ? 'bg-orange-400'
          : 'bg-emerald-400';

  const statusConfig =
    status === 'DANGER'
      ? {
          cardBorder: 'border-red-500/50',
          badgeBg: 'bg-red-500/15 text-red-300 border-red-500/40',
          accentText: 'text-red-400',
          Icon: ShieldAlert,
        }
      : status === 'WARNING'
        ? {
            cardBorder: 'border-amber-500/40',
            badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
            accentText: 'text-amber-400',
            Icon: AlertTriangle,
          }
        : {
            cardBorder: 'border-emerald-500/30',
            badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
            accentText: 'text-emerald-400',
            Icon: ShieldCheck,
          };

  const StatusIcon = statusConfig.Icon;

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Current (A) + Fluctuation */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-3.5 shadow-lg shadow-black/20 transition-all duration-300 hover:border-sky-500/40 hover:shadow-[0_0_20px_rgba(56,189,248,0.08)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Current (RMS)
          </span>
          <div className="rounded-lg bg-sky-500/10 p-2 text-sky-400 border border-sky-500/20">
            <Zap className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-white">
            {current_A.toFixed(2)}
          </span>
          <span className="text-sm font-medium text-slate-400">A</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-400">Fluctuation</span>
          <span
            className={`font-mono font-semibold ${
              fluctuation_A >= 1.0 ? 'text-amber-400' : 'text-slate-200'
            }`}
          >
            ±{fluctuation_A.toFixed(2)} A
          </span>
        </div>
      </div>

      {/* 2. Temperature (°C) + Rise Rate */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-3.5 shadow-lg shadow-black/20 transition-all duration-300 hover:border-orange-500/40 hover:shadow-[0_0_20px_rgba(249,115,22,0.08)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Probe Temperature
          </span>
          <div
            className={`rounded-lg p-2 border ${
              temp_C >= 60
                ? 'bg-red-500/10 text-red-400 border-red-500/25'
                : temp_C >= 45
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
            }`}
          >
            <Thermometer className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl sm:text-3xl font-bold font-mono tracking-tight ${
              temp_C >= 60
                ? 'text-red-400'
                : temp_C >= 45
                  ? 'text-amber-300'
                  : 'text-white'
            }`}
          >
            {temp_C.toFixed(1)}
          </span>
          <span className="text-sm font-medium text-slate-400">°C</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-400">Rise Rate</span>
          <span
            className={`font-mono font-semibold ${
              temp_rise_C_per_min >= 5
                ? 'text-red-400'
                : temp_rise_C_per_min >= 2.5
                  ? 'text-orange-400'
                  : 'text-slate-200'
            }`}
          >
            +{temp_rise_C_per_min.toFixed(1)} °C/min
          </span>
        </div>
      </div>

      {/* 3. Load (%) with color-coded progress bar */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-3.5 shadow-lg shadow-black/20 transition-all duration-300 hover:border-amber-500/40 hover:shadow-[0_0_20px_rgba(245,158,11,0.08)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Circuit Load
          </span>
          <div className="rounded-lg bg-orange-500/10 p-2 text-orange-400 border border-orange-500/20">
            <Gauge className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-white">
              {load_pct.toFixed(1)}
            </span>
            <span className="text-sm font-medium text-slate-400">%</span>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Rated {RATED_CURRENT_A.toFixed(1)} A
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${loadColor}`}
            style={{ width: `${loadBarWidth}%` }}
          />
        </div>
      </div>

      {/* 4. System Status & Relay */}
      <div
        className={`rounded-2xl bg-slate-900/70 border backdrop-blur p-3.5 shadow-lg shadow-black/20 transition-all duration-300 hover:brightness-110 ${statusConfig.cardBorder}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            System Status &amp; Relay
          </span>
          <div className={`rounded-lg p-2 border ${statusConfig.badgeBg}`}>
            <StatusIcon className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className={`text-xl sm:text-2xl font-extrabold tracking-tight ${statusConfig.accentText}`}>
            {status}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${
              relay === 'CUT'
                ? 'border-red-500/50 bg-red-500/20 text-red-300'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                relay === 'CUT' ? 'bg-red-400 animate-ping' : 'bg-emerald-400'
              }`}
            />
            RELAY {relay}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
          <span>MQ-2 Smoke ADC</span>
          <span className="font-mono text-slate-300">{telemetry.smoke_raw} raw</span>
        </div>
      </div>
    </section>
  );
};
