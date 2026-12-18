import React from 'react';
import { Play, Pause, RotateCcw, Radio, ShieldAlert } from 'lucide-react';
import { DemoScenario, RelayState, SystemStatus } from '../types/telemetry';
import { SCENARIO_META } from '../services/simulator';

interface HeaderBarProps {
  scenario: DemoScenario;
  onScenarioChange: (scenario: DemoScenario) => void;
  isRunning: boolean;
  onToggleRunning: () => void;
  relay: RelayState;
  status: SystemStatus;
  timeS: number;
  onResetRelay: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  scenario,
  onScenarioChange,
  isRunning,
  onToggleRunning,
  relay,
  status,
  timeS,
  onResetRelay,
}) => {
  const isTripped = relay === 'CUT';

  return (
    <header className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur px-4 py-3 shadow-xl shadow-black/30">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand & Twin Badge */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>⚡ PowerPulse 2.0</span>
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
              <Radio className="h-3 w-3 animate-pulse text-emerald-400" />
              SOFTWARE DIGITAL TWIN • ESP32 READY
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs font-mono text-slate-300">
              t = {timeS}s
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            AI-Powered Electrical Safety Digital Twin — Hostel Block A • Room 103 (230V AC / 5.0 A Rated)
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scenario Selector */}
          <div className="flex flex-col">
            <label
              htmlFor="scenario-select"
              className="sr-only"
            >
              Demo Scenario
            </label>
            <select
              id="scenario-select"
              value={scenario}
              onChange={(e) => onScenarioChange(e.target.value as DemoScenario)}
              className="rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-sm font-medium text-slate-100 shadow-inner transition hover:border-slate-600 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {(Object.keys(SCENARIO_META) as DemoScenario[]).map((key) => (
                <option key={key} value={key} className="bg-slate-950 text-slate-100">
                  Scenario: {SCENARIO_META[key].label}
                </option>
              ))}
            </select>
          </div>

          {/* Start / Pause */}
          <button
            type="button"
            onClick={onToggleRunning}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              isRunning
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Start
              </>
            )}
          </button>

          {/* Prominent Reset Relay button when CUT */}
          {isTripped && (
            <button
              type="button"
              onClick={onResetRelay}
              className="inline-flex items-center gap-2 rounded-xl border border-red-400/60 bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-red-600/35 transition hover:bg-red-500 active:scale-[0.98] cursor-pointer animate-pulse"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Relay (Send &apos;R&apos;)
            </button>
          )}
        </div>
      </div>

      {/* Active scenario context / tripped banner */}
      {isTripped ? (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
          <span>
            <strong>AUTO-TRIP LATCHED:</strong> Sustained DANGER triggered ESP32 relay cut-off. Current dropped to 0.00 A. Clear heavy loads or press{' '}
            <span className="font-semibold text-white">Reset Relay (Send &apos;R&apos;)</span> to restore power.
          </span>
        </div>
      ) : (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-t border-slate-800/80 pt-2">
          <span>
            <span className="text-slate-500 font-medium">Active Profile:</span>{' '}
            <span className="text-slate-200">{SCENARIO_META[scenario].description}</span>
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            ESP32 Status:{' '}
            <span
              className={
                status === 'DANGER'
                  ? 'text-red-400 font-bold'
                  : status === 'WARNING'
                    ? 'text-amber-400 font-bold'
                    : 'text-emerald-400 font-bold'
              }
            >
              {status}
            </span>
          </span>
        </div>
      )}
    </header>
  );
};
