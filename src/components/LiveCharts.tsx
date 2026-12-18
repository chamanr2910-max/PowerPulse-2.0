import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Activity, ThermometerSun } from 'lucide-react';
import { TelemetryPacket } from '../types/telemetry';
import { RATED_CURRENT_A } from '../services/simulator';

interface LiveChartsProps {
  history: TelemetryPacket[];
}

export const LiveCharts: React.FC<LiveChartsProps> = ({ history }) => {
  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* Chart 1: Current (A) & Fluctuation (A) */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-3.5 shadow-lg shadow-black/20 transition-all duration-300 hover:border-slate-700">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-bold text-white">
              Current &amp; Fluctuation (30s Rolling)
            </h2>
          </div>
          <span className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[11px] font-mono text-slate-400">
            Rated {RATED_CURRENT_A.toFixed(1)} A
          </span>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={history}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="time_s"
                tickFormatter={(val: number) => `${val}s`}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <YAxis
                domain={[0, 'auto']}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                unit="A"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
                labelFormatter={(label: number) => `Time: ${label}s`}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <ReferenceLine
                y={RATED_CURRENT_A}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{
                  value: '5.0A Rated',
                  position: 'insideTopRight',
                  fill: '#f87171',
                  fontSize: 10,
                }}
              />
              <Line
                type="monotone"
                dataKey="current_A"
                name="Current (A)"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="fluctuation_A"
                name="Fluctuation (A)"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Temperature (°C) & Temp Rise (°C/min) */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-3.5 shadow-lg shadow-black/20 transition-all duration-300 hover:border-slate-700">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ThermometerSun className="h-4 w-4 text-orange-400" />
            <h2 className="text-sm font-bold text-white">
              Temperature &amp; Rise Rate (30s Rolling)
            </h2>
          </div>
          <span className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[11px] font-mono text-slate-400">
            Warn 45°C • Crit 60°C
          </span>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={history}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="time_s"
                tickFormatter={(val: number) => `${val}s`}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <YAxis
                yAxisId="temp"
                domain={[20, 'auto']}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                unit="°C"
              />
              <YAxis
                yAxisId="rise"
                orientation="right"
                domain={[0, 'auto']}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
                labelFormatter={(label: number) => `Time: ${label}s`}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <ReferenceLine
                yAxisId="temp"
                y={45}
                stroke="#f59e0b"
                strokeDasharray="4 4"
              />
              <ReferenceLine
                yAxisId="temp"
                y={60}
                stroke="#ef4444"
                strokeDasharray="4 4"
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp_C"
                name="Temperature (°C)"
                stroke="#f97316"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="rise"
                type="monotone"
                dataKey="temp_rise_C_per_min"
                name="Temp Rise (°C/min)"
                stroke="#fb7185"
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
