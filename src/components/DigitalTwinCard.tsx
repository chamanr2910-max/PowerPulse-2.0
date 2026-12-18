import React from 'react';
import {
  Laptop,
  Wind,
  Flame,
  Volume2,
  VolumeX,
  Power,
  Cpu,
  RotateCcw,
  Zap,
  Activity,
  PlugZap,
  ShieldAlert,
} from 'lucide-react';
import {
  AiRiskTier,
  ApplianceLoads,
  HairDryerMode,
  TelemetryPacket,
} from '../types/telemetry';
import {
  APPLIANCE_SPECS,
  SUPPLY_VOLTAGE_V,
  computeLoadsCurrent,
  computeLoadsWatts,
} from '../services/simulator';

interface DigitalTwinCardProps {
  loads: ApplianceLoads;
  telemetry: TelemetryPacket;
  aiTier: AiRiskTier;
  onUpdateLoads: (next: Partial<ApplianceLoads>) => void;
  onResetRelay: () => void;
}

interface ConduitLinkProps {
  active: boolean;
  isCutBreak?: boolean;
  stroke: string;
  glow: string;
  duration: string;
}

/**
 * Animated SVG conduit with synchronized moving chevron arrows and glowing current packets.
 */
const ConduitLink: React.FC<ConduitLinkProps> = ({
  active,
  isCutBreak = false,
  stroke,
  glow,
  duration,
}) => {
  if (isCutBreak) {
    return (
      <div className="relative flex items-center justify-center h-7 w-full">
        <svg viewBox="0 0 52 24" className="h-6 w-full overflow-visible" aria-hidden="true">
          <line
            x1="0"
            y1="12"
            x2="16"
            y2="12"
            stroke="#ef4444"
            strokeWidth="2"
            strokeDasharray="3 3"
            strokeOpacity="0.55"
          />
          <circle
            cx="26"
            cy="12"
            r="8.5"
            fill="#450a0a"
            stroke="#ef4444"
            strokeWidth="1.5"
            style={{ filter: 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.85))' }}
          />
          <path
            d="M22.5 8.5 L29.5 15.5 M29.5 8.5 L22.5 15.5"
            stroke="#fca5a5"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="36"
            y1="12"
            x2="52"
            y2="12"
            stroke="#ef4444"
            strokeWidth="2"
            strokeDasharray="3 3"
            strokeOpacity="0.25"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="relative flex items-center justify-center h-7 w-full"
      style={{ '--flow-duration': duration } as React.CSSProperties}
    >
      <svg viewBox="0 0 48 24" className="h-6 w-full overflow-hidden" aria-hidden="true">
        {/* Base conduit track */}
        <line
          x1="0"
          y1="12"
          x2="48"
          y2="12"
          stroke="#1e293b"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Subtle active conductor rail */}
        <line
          x1="0"
          y1="12"
          x2="48"
          y2="12"
          stroke={stroke}
          strokeWidth="1.5"
          strokeOpacity={active ? 0.35 : 0.25}
        />

        {active && (
          <>
            {/* Glowing energy packet dashes */}
            <line
              x1="0"
              y1="12"
              x2="48"
              y2="12"
              stroke={stroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="5 13"
              className="flow-packets"
              style={{ filter: `drop-shadow(0 0 5px ${glow})` }}
            />

            {/* Synchronized moving chevron arrows (>>>) */}
            <g
              className="flow-chevrons"
              fill="none"
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: `drop-shadow(0 0 4px ${glow})` }}
            >
              {[-8, 8, 24, 40, 56].map((x) => (
                <path key={x} d={`M${x} 7.5 L${x + 4.5} 12 L${x} 16.5`} />
              ))}
            </g>
          </>
        )}
      </svg>
    </div>
  );
};

export const DigitalTwinCard: React.FC<DigitalTwinCardProps> = ({
  loads,
  telemetry,
  aiTier,
  onUpdateLoads,
  onResetRelay,
}) => {
  const { status, relay, current_A } = telemetry;
  const scheduledWatts = computeLoadsWatts(loads);
  const scheduledCurrent = computeLoadsCurrent(loads);
  const isDanger = status === 'DANGER';
  const isWarning = status === 'WARNING';
  const isNormal = status === 'NORMAL';
  const buzzerActive = isDanger || isWarning;
  const isCut = relay === 'CUT';
  const isFlowActive = !isCut && current_A > 0;

  // Dynamic speed, color & node styling based on status/severity
  const flowConfig = isCut
    ? {
        stroke: '#ef4444',
        glow: 'rgba(239, 68, 68, 0.45)',
        duration: '0.55s',
        badgeClass: 'border-red-500/45 bg-red-500/15 text-red-300',
        nodeBorder: 'border-red-500/35',
        nodeGlow: 'shadow-[0_0_16px_rgba(239,68,68,0.12)]',
        label: 'OPEN CIRCUIT (RELAY CUT)',
      }
    : isDanger || aiTier === 'CRITICAL'
      ? {
          stroke: '#ef4444',
          glow: 'rgba(239, 68, 68, 0.9)',
          duration: '0.55s',
          badgeClass: 'border-red-500/50 bg-red-500/15 text-red-300 animate-pulse',
          nodeBorder: 'border-red-500/45',
          nodeGlow: 'shadow-[0_0_18px_rgba(239,68,68,0.22)]',
          label: `CRITICAL SURGE (${current_A.toFixed(2)} A)`,
        }
      : isWarning || aiTier === 'WARNING' || aiTier === 'HIGH'
        ? {
            stroke: '#f59e0b',
            glow: 'rgba(245, 158, 11, 0.85)',
            duration: '1.2s',
            badgeClass: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
            nodeBorder: 'border-amber-500/40',
            nodeGlow: 'shadow-[0_0_16px_rgba(245,158,11,0.18)]',
            label: `ELEVATED FLOW (${current_A.toFixed(2)} A)`,
          }
        : {
            stroke: '#10b981',
            glow: 'rgba(16, 185, 129, 0.85)',
            duration: '2.2s',
            badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
            nodeBorder: 'border-emerald-500/35',
            nodeGlow: 'shadow-[0_0_16px_rgba(16,185,129,0.16)]',
            label: isFlowActive ? `LIVE FLOW (${current_A.toFixed(2)} A)` : 'STANDBY (0.00 A)',
          };

  const liveWatts = isCut ? 0 : Math.round(current_A * SUPPLY_VOLTAGE_V);

  return (
    <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-4 shadow-lg shadow-black/20 transition-all duration-300 hover:border-slate-700/80 flex flex-col justify-between gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm sm:text-base font-bold text-white">
              Room 103 Virtual Testbed
            </h2>
          </div>
          <p className="text-[11px] text-slate-400">
            Interactive load bench, live power bus &amp; ESP32 hardware mirror
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Connected Demand
          </div>
          <div className="text-xs font-mono font-semibold text-slate-200">
            {scheduledWatts} W • {scheduledCurrent.toFixed(2)} A
          </div>
        </div>
      </div>

      {/* Animated Live Circuit Flow */}
      <div className="rounded-xl border border-slate-800/90 bg-slate-950/90 px-3 py-2.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-sky-400" />
            Live AC Circuit Flow
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold ${flowConfig.badgeClass}`}
          >
            {flowConfig.label}
          </span>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)_32px_minmax(0,1fr)_44px_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)_44px_minmax(0,1fr)_52px_minmax(0,1fr)] items-center gap-1">
          {/* Node 1: 230V Mains */}
          <div
            className={`min-w-0 rounded-xl border bg-gradient-to-b from-slate-900 to-slate-950 px-2 py-2 text-center transition-all duration-300 ${
              isCut ? 'border-slate-700/80' : `${flowConfig.nodeBorder} ${flowConfig.nodeGlow}`
            }`}
          >
            <div className="mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-md bg-sky-500/15 text-sky-400 border border-sky-500/25">
              <Zap className="h-3 w-3" />
            </div>
            <div className="text-[10px] font-bold text-slate-100 truncate">230V Mains</div>
            <div className="text-[9px] font-mono text-slate-400 truncate">{SUPPLY_VOLTAGE_V}V AC</div>
          </div>

          {/* Conduit 1 */}
          <ConduitLink
            active={isFlowActive}
            stroke={flowConfig.stroke}
            glow={flowConfig.glow}
            duration={flowConfig.duration}
          />

          {/* Node 2: ACS712 Sensor */}
          <div
            className={`min-w-0 rounded-xl border bg-gradient-to-b from-slate-900 to-slate-950 px-2 py-2 text-center transition-all duration-300 ${
              isCut ? 'border-slate-700/80' : `${flowConfig.nodeBorder} ${flowConfig.nodeGlow}`
            }`}
          >
            <div className="mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-md bg-cyan-500/15 text-cyan-400 border border-cyan-500/25">
              <Activity className="h-3 w-3" />
            </div>
            <div className="text-[10px] font-bold text-slate-100 truncate">ACS712</div>
            <div className="text-[9px] font-mono text-sky-300 truncate">
              {current_A.toFixed(2)} A
            </div>
          </div>

          {/* Conduit 2 */}
          <ConduitLink
            active={isFlowActive}
            stroke={flowConfig.stroke}
            glow={flowConfig.glow}
            duration={flowConfig.duration}
          />

          {/* Node 3: 5V Relay */}
          <div
            className={`min-w-0 rounded-xl border bg-gradient-to-b from-slate-900 to-slate-950 px-2 py-2 text-center transition-all duration-300 ${
              isCut
                ? 'border-red-500/60 shadow-[0_0_18px_rgba(239,68,68,0.28)]'
                : `${flowConfig.nodeBorder} ${flowConfig.nodeGlow}`
            }`}
          >
            <div
              className={`mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-md border ${
                isCut
                  ? 'bg-red-500/20 text-red-400 border-red-500/40'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {isCut ? <ShieldAlert className="h-3 w-3" /> : <Power className="h-3 w-3" />}
            </div>
            <div className="text-[10px] font-bold text-slate-100 truncate">5V Relay</div>
            <div
              className={`text-[9px] font-mono font-bold truncate ${
                isCut ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {isCut ? 'OPEN' : 'CLOSED'}
            </div>
          </div>

          {/* Conduit 3 (Shows glowing red break ✕ when CUT) */}
          <ConduitLink
            active={isFlowActive}
            isCutBreak={isCut}
            stroke={flowConfig.stroke}
            glow={flowConfig.glow}
            duration={flowConfig.duration}
          />

          {/* Node 4: Active Loads */}
          <div
            className={`min-w-0 rounded-xl border bg-gradient-to-b from-slate-900 to-slate-950 px-2 py-2 text-center transition-all duration-300 ${
              isCut
                ? 'border-slate-800 opacity-45 grayscale'
                : `${flowConfig.nodeBorder} ${flowConfig.nodeGlow}`
            }`}
          >
            <div
              className={`mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-md border ${
                isCut
                  ? 'bg-slate-800 text-slate-500 border-slate-700'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              <PlugZap className="h-3 w-3" />
            </div>
            <div className="text-[10px] font-bold text-slate-100 truncate">Active Loads</div>
            <div className="text-[9px] font-mono text-slate-300 truncate">
              {isCut ? '0 W (Cut)' : `${liveWatts} W`}
            </div>
          </div>
        </div>
      </div>

      {/* Appliance Load Switches */}
      <div className="space-y-2">
        {/* 1. Laptop Charger (65W) */}
        <div className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-slate-950/60 px-3.5 py-2 transition-all duration-300 hover:border-slate-700 hover:bg-slate-950/90">
          <div className="flex items-center gap-2.5">
            <div
              className={`rounded-lg p-1.5 border transition-colors duration-300 ${
                loads.laptopCharger
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                  : 'border-slate-800 bg-slate-900 text-slate-500'
              }`}
            >
              <Laptop className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-semibold text-slate-100">
                Laptop Charger
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                65W • ~{APPLIANCE_SPECS.laptopCharger.currentA.toFixed(2)} A (Base Load)
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={loads.laptopCharger}
            onClick={() => onUpdateLoads({ laptopCharger: !loads.laptopCharger })}
            className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border transition-all duration-300 ${
              loads.laptopCharger
                ? 'border-emerald-400/50 bg-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                : 'border-slate-700 bg-slate-800'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform duration-300 mt-0.5 ${
                loads.laptopCharger ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* 2. Hair Dryer (Off / Low 600W / High 1100W) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-950/60 px-3.5 py-2 transition-all duration-300 hover:border-slate-700 hover:bg-slate-950/90">
          <div className="flex items-center gap-2.5">
            <div
              className={`rounded-lg p-1.5 border transition-colors duration-300 ${
                loads.hairDryer === 'HIGH'
                  ? 'border-red-500/40 bg-red-500/15 text-red-400'
                  : loads.hairDryer === 'LOW'
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                    : 'border-slate-800 bg-slate-900 text-slate-500'
              }`}
            >
              <Wind className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-semibold text-slate-100">
                Hair Dryer
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                Low 600W (~2.61 A) / High 1100W (~4.78 A)
              </div>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-0.5">
            {(['OFF', 'LOW', 'HIGH'] as HairDryerMode[]).map((mode) => {
              const active = loads.hairDryer === mode;
              const activeStyle =
                mode === 'HIGH'
                  ? 'bg-red-500/25 text-red-300 border-red-500/40 shadow-sm'
                  : mode === 'LOW'
                    ? 'bg-amber-500/25 text-amber-300 border-amber-500/40 shadow-sm'
                    : 'bg-slate-700 text-white border-slate-600';

              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateLoads({ hairDryer: mode })}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-all duration-200 cursor-pointer ${
                    active
                      ? activeStyle
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === 'OFF' ? 'Off' : mode === 'LOW' ? 'Low 600W' : 'High 1100W'}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Iron Box (1000W) */}
        <div className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-slate-950/60 px-3.5 py-2 transition-all duration-300 hover:border-slate-700 hover:bg-slate-950/90">
          <div className="flex items-center gap-2.5">
            <div
              className={`rounded-lg p-1.5 border transition-colors duration-300 ${
                loads.ironBox
                  ? 'border-orange-500/40 bg-orange-500/15 text-orange-400'
                  : 'border-slate-800 bg-slate-900 text-slate-500'
              }`}
            >
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-semibold text-slate-100">
                Iron Box
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                1000W • ~{APPLIANCE_SPECS.ironBox.currentA.toFixed(2)} A (Heavy Resistive)
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={loads.ironBox}
            onClick={() => onUpdateLoads({ ironBox: !loads.ironBox })}
            className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border transition-all duration-300 ${
              loads.ironBox
                ? 'border-orange-400/50 bg-orange-500/80 shadow-[0_0_12px_rgba(249,115,22,0.3)]'
                : 'border-slate-700 bg-slate-800'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform duration-300 mt-0.5 ${
                loads.ironBox ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Hardware LED Mirror + Buzzer + Relay Visual */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Hardware LED Mirror &amp; Actuator State
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {/* LED Array */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 flex items-center justify-around">
            <div className="flex flex-col items-center gap-1">
              <span
                className={`h-3.5 w-3.5 rounded-full border transition-all duration-300 ${
                  isNormal
                    ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.9)]'
                    : 'bg-emerald-950/70 border-slate-700'
                }`}
              />
              <span className="text-[9px] font-mono text-slate-400">GRN</span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <span
                className={`h-3.5 w-3.5 rounded-full border transition-all duration-300 ${
                  isWarning
                    ? 'bg-amber-400 border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : 'bg-amber-950/70 border-slate-700'
                }`}
              />
              <span className="text-[9px] font-mono text-slate-400">YLW</span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <span
                className={`h-3.5 w-3.5 rounded-full border transition-all duration-300 ${
                  isDanger
                    ? 'bg-red-500 border-red-200 shadow-[0_0_14px_rgba(239,68,68,0.95)] animate-pulse-fast'
                    : 'bg-red-950/70 border-slate-700'
                }`}
              />
              <span className="text-[9px] font-mono text-slate-400">RED</span>
            </div>
          </div>

          {/* Active Buzzer Indicator */}
          <div
            className={`rounded-xl border px-3 py-2 flex items-center gap-2 transition-all duration-300 ${
              isDanger
                ? 'border-red-500/40 bg-red-500/15 text-red-300'
                : isWarning
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400'
            }`}
          >
            {buzzerActive ? (
              <Volume2 className={`h-4 w-4 shrink-0 ${isDanger ? 'animate-pulse-fast' : ''}`} />
            ) : (
              <VolumeX className="h-4 w-4 shrink-0 text-slate-500" />
            )}
            <div className="leading-tight">
              <div className="text-[9px] uppercase tracking-wider opacity-75">
                Active Buzzer
              </div>
              <div className="text-[11px] font-bold font-mono">
                {isDanger ? 'ALARM (RAPID)' : isWarning ? 'BEEP (WARN)' : 'SILENT'}
              </div>
            </div>
          </div>

          {/* Relay Switch Visual + Inline Reset Button (only when CUT) */}
          <div
            className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5 transition-all duration-300 ${
              isCut
                ? 'border-red-500/50 bg-red-500/15 text-red-300'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Power className="h-3.5 w-3.5 shrink-0" />
              <div className="leading-tight">
                <div className="text-[9px] uppercase tracking-wider opacity-75">
                  Relay Contact
                </div>
                <div className="text-[11px] font-bold font-mono truncate">
                  {isCut ? 'CUT' : 'ON'}
                </div>
              </div>
            </div>

            {isCut && (
              <button
                type="button"
                onClick={onResetRelay}
                title="Reset ESP32 relay latch (Send 'R')"
                className="inline-flex items-center gap-1 rounded-lg border border-red-400/70 bg-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-md shadow-red-600/30 hover:bg-red-500 transition shrink-0 cursor-pointer animate-pulse"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
