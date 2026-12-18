import React, { useState } from 'react';
import {
  Building2,
  Radio,
  X,
  Zap,
  Thermometer,
  ShieldCheck,
  Plug,
} from 'lucide-react';
import { AiRiskTier, RelayState, SystemStatus } from '../types/telemetry';
import { SUPPLY_VOLTAGE_V } from '../services/simulator';

interface HostelMiniMapProps {
  room103Status: SystemStatus;
  room103Relay: RelayState;
  room103RiskTier: AiRiskTier;
  room103RiskScore: number;
  room103CurrentA: number;
  room103TempC: number;
  room103HealthScore: number;
}

interface RoomNode {
  room: string;
  label: string;
  currentA: number;
  tempC: number;
  healthScore: number;
  riskScore: number;
  appliances: string;
  badgeText: string;
  badgeClass: string;
  cardClass: string;
  isActiveTwin?: boolean;
}

export const HostelMiniMap: React.FC<HostelMiniMapProps> = ({
  room103Status,
  room103Relay,
  room103RiskTier,
  room103RiskScore,
  room103CurrentA,
  room103TempC,
  room103HealthScore,
}) => {
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

  const room103Badge =
    room103Relay === 'CUT'
      ? {
          text: `CUT • ${room103RiskScore}`,
          badgeClass: 'border-red-500/50 bg-red-500/20 text-red-300',
          cardClass: 'border-red-500/60 bg-red-950/25 shadow-md shadow-red-950/40',
        }
      : room103Status === 'DANGER' || room103RiskTier === 'CRITICAL'
        ? {
            text: `DANGER • ${room103RiskScore}`,
            badgeClass: 'border-red-500/50 bg-red-500/20 text-red-300',
            cardClass: 'border-red-500/50 bg-red-950/20',
          }
        : room103RiskTier === 'HIGH'
          ? {
              text: `HIGH • ${room103RiskScore}`,
              badgeClass: 'border-orange-500/45 bg-orange-500/20 text-orange-300',
              cardClass: 'border-orange-500/50 bg-orange-950/20',
            }
          : room103Status === 'WARNING' || room103RiskTier === 'WARNING'
            ? {
                text: `WARNING • ${room103RiskScore}`,
                badgeClass: 'border-amber-500/45 bg-amber-500/20 text-amber-300',
                cardClass: 'border-amber-500/50 bg-amber-950/20',
              }
            : {
                text: `SAFE • ${room103RiskScore}`,
                badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
                cardClass: 'border-emerald-500/50 bg-emerald-950/20',
              };

  const rooms: RoomNode[] = [
    {
      room: '101',
      label: '0.42 A • 29.8°C',
      currentA: 0.42,
      tempC: 29.8,
      healthScore: 97,
      riskScore: 14,
      appliances: 'Laptop Charger (65W), LED Desk Lamp (18W)',
      badgeText: 'SAFE • 14',
      badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      cardClass: 'border-slate-800 bg-slate-950/60 hover:border-slate-600',
    },
    {
      room: '102',
      label: '1.15 A • 31.4°C',
      currentA: 1.15,
      tempC: 31.4,
      healthScore: 94,
      riskScore: 22,
      appliances: 'Study Monitor, Ceiling Fan, Phone Charger',
      badgeText: 'SAFE • 22',
      badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      cardClass: 'border-slate-800 bg-slate-950/60 hover:border-slate-600',
    },
    {
      room: '103',
      label: 'Active Twin',
      currentA: room103CurrentA,
      tempC: room103TempC,
      healthScore: room103HealthScore,
      riskScore: room103RiskScore,
      appliances: 'Live Interactive ESP32 Digital Twin Bench',
      badgeText: room103Badge.text,
      badgeClass: room103Badge.badgeClass,
      cardClass: `${room103Badge.cardClass} hover:brightness-110`,
      isActiveTwin: true,
    },
    {
      room: '104',
      label: '3.65 A • 38.2°C',
      currentA: 3.65,
      tempC: 38.2,
      healthScore: 79,
      riskScore: 44,
      appliances: 'Electric Kettle (800W), Laptop Charger',
      badgeText: 'WARNING • 44',
      badgeClass: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
      cardClass: 'border-slate-800 bg-slate-950/60 hover:border-amber-500/40',
    },
    {
      room: '105',
      label: '0.28 A • 29.2°C',
      currentA: 0.28,
      tempC: 29.2,
      healthScore: 98,
      riskScore: 11,
      appliances: 'Laptop Charger (65W) Standby',
      badgeText: 'SAFE • 11',
      badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      cardClass: 'border-slate-800 bg-slate-950/60 hover:border-slate-600',
    },
  ];

  const activePreview = rooms.find((r) => r.room === selectedRoom) ?? null;

  return (
    <>
      <footer className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur px-4 py-3 shadow-lg shadow-black/20">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-slate-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Hostel Block A — Floor Telemetry Strip
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Click any room node to inspect • Room 103 Live Digital Twin
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {rooms.map((node) => (
            <button
              key={node.room}
              type="button"
              onClick={() => setSelectedRoom(node.room)}
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${node.cardClass}`}
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white">
                  <span>Room {node.room}</span>
                  {node.isActiveTwin && (
                    <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                  )}
                </div>
                <div className="text-[10px] font-mono text-slate-400">
                  {node.isActiveTwin ? '103 (Active Twin)' : node.label}
                </div>
              </div>

              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold font-mono tracking-wide ${node.badgeClass}`}
              >
                {node.badgeText}
              </span>
            </button>
          ))}
        </div>
      </footer>

      {/* Room Quick-Preview Modal */}
      {activePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setSelectedRoom(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900/95 p-5 shadow-2xl shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">
                    Hostel Block A — Room {activePreview.room}
                  </h3>
                  {activePreview.isActiveTwin && (
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      LIVE TWIN
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Node Telemetry Quick-Preview
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                aria-label="Close room preview"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
                  <Zap className="h-3 w-3 text-sky-400" />
                  Load
                </div>
                <div className="mt-1 text-lg font-bold font-mono text-white">
                  {activePreview.currentA.toFixed(2)} A
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  {Math.round(activePreview.currentA * SUPPLY_VOLTAGE_V)} W
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
                  <Thermometer className="h-3 w-3 text-orange-400" />
                  Temp
                </div>
                <div className="mt-1 text-lg font-bold font-mono text-white">
                  {activePreview.tempC.toFixed(1)}°C
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  DS18B20 Probe
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  Health
                </div>
                <div className="mt-1 text-lg font-bold font-mono text-emerald-400">
                  {activePreview.healthScore}
                  <span className="text-xs text-slate-500">/100</span>
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  Risk {activePreview.riskScore}/100
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 py-2.5 flex items-center gap-2.5">
              <Plug className="h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Detected Appliances
                </div>
                <div className="text-xs text-slate-200">{activePreview.appliances}</div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold font-mono ${activePreview.badgeClass}`}
              >
                {activePreview.badgeText}
              </span>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
