import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  BrainCircuit,
  Sparkles,
  SlidersHorizontal,
  ShieldCheck,
  Lightbulb,
  ScrollText,
} from 'lucide-react';
import { AiRiskAssessment, SafetyEventLogItem } from '../types/telemetry';

interface AiRiskPanelProps {
  assessment: AiRiskAssessment;
  healthScore: number;
  events: SafetyEventLogItem[];
}

export const AiRiskPanel: React.FC<AiRiskPanelProps> = ({
  assessment,
  healthScore,
  events,
}) => {
  const [showIntervention, setShowIntervention] = useState(false);

  const tierColors: Record<
    AiRiskAssessment['tier'],
    { badge: string; score: string; ring: string }
  > = {
    SAFE: {
      badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      score: 'text-emerald-400',
      ring: 'border-emerald-500/35',
    },
    WARNING: {
      badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      score: 'text-amber-400',
      ring: 'border-amber-500/35',
    },
    HIGH: {
      badge: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
      score: 'text-orange-400',
      ring: 'border-orange-500/35',
    },
    CRITICAL: {
      badge: 'border-red-500/50 bg-red-500/20 text-red-300',
      score: 'text-red-400',
      ring: 'border-red-500/45',
    },
  };

  const styles = tierColors[assessment.tier];

  // Circular SVG ring math for Electrical Health Score
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clampedHealth = Math.max(0, Math.min(100, healthScore));
  const strokeDashoffset = circumference - (clampedHealth / 100) * circumference;

  const healthColor =
    clampedHealth >= 85
      ? { stroke: '#10b981', text: 'text-emerald-400', label: 'OPTIMAL' }
      : clampedHealth >= 68
        ? { stroke: '#f59e0b', text: 'text-amber-400', label: 'STRESSED' }
        : { stroke: '#ef4444', text: 'text-red-400', label: 'DEGRADED' };

  const recommendationStyles =
    assessment.tier === 'CRITICAL'
      ? 'border-red-500/40 bg-red-500/10 text-red-200'
      : assessment.tier === 'HIGH'
        ? 'border-orange-500/40 bg-orange-500/10 text-orange-200'
        : assessment.tier === 'WARNING'
          ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200';

  const severityDot: Record<SafetyEventLogItem['severity'], string> = {
    info: 'bg-sky-400',
    warning: 'bg-amber-400',
    danger: 'bg-red-500',
    success: 'bg-emerald-400',
  };

  return (
    <div className="rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur p-4 shadow-lg shadow-black/20 transition-all duration-300 hover:border-slate-700/80 flex flex-col justify-between gap-3">
      {/* Header + ML Hook Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm sm:text-base font-bold text-white">
              AI Risk Intelligence &amp; Explainability
            </h2>
          </div>
          <p className="text-[11px] text-slate-400">{assessment.summary}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-medium text-sky-300">
          <Sparkles className="h-3 w-3 text-sky-400" />
          ML Hook Ready (Random Forest + SHAP)
        </span>
      </div>

      {/* Risk Score + Circular Health Score + SHAP Contributions */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-stretch">
        {/* Left: Risk Score + Circular Electrical Health Gauge */}
        <div className="md:col-span-5 grid grid-cols-2 gap-2.5">
          {/* Live Risk Score */}
          <div
            className={`rounded-xl border bg-slate-950/75 p-2.5 flex flex-col items-center justify-center text-center ${styles.ring}`}
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Risk Score
            </div>
            <div className={`mt-1 text-2xl sm:text-3xl font-extrabold font-mono ${styles.score}`}>
              {assessment.score}
              <span className="text-xs font-normal text-slate-500">/100</span>
            </div>
            <span
              className={`mt-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wider ${styles.badge}`}
            >
              {assessment.tier}
            </span>
          </div>

          {/* Circular Electrical Health Score */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-2.5 flex flex-col items-center justify-center text-center">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              Health
            </div>
            <div className="relative mt-1 flex items-center justify-center">
              <svg className="h-15 w-15 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke={healthColor.stroke}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 350ms ease, stroke 350ms ease' }}
                />
              </svg>
              <span
                className={`absolute text-xs font-extrabold font-mono ${healthColor.text}`}
              >
                {clampedHealth}
              </span>
            </div>
            <span className={`text-[9px] font-mono font-bold tracking-wider ${healthColor.text}`}>
              {healthColor.label}
            </span>
          </div>
        </div>

        {/* Right: Horizontal SHAP Attribution Chart */}
        <div className="md:col-span-7 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              SHAP Feature Attribution (%)
            </span>
            <span className="text-[10px] font-mono text-slate-500">Sum = 100%</span>
          </div>
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={assessment.shap}
                layout="vertical"
                margin={{ top: 0, right: 20, left: 4, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  unit="%"
                  stroke="#334155"
                />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={114}
                  tick={{ fill: '#e2e8f0', fontSize: 10 }}
                  stroke="#334155"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                    color: '#f8fafc',
                  }}
                  formatter={(value: number) => [`${value}%`, 'Contribution']}
                />
                <Bar
                  dataKey="percentage"
                  radius={[0, 5, 5, 0]}
                  barSize={13}
                  isAnimationActive={false}
                >
                  {assessment.shap.map((entry) => (
                    <Cell key={entry.feature} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommended Preventive Action */}
      <div className={`rounded-xl border px-3 py-2 flex items-start gap-2.5 ${recommendationStyles}`}>
        <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
            Recommended Preventive Action
          </div>
          <p className="text-xs leading-snug font-medium">{assessment.recommendation}</p>
        </div>
      </div>

      {/* What-If Intervention Preview Button + Comparison Chart */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowIntervention((prev) => !prev)}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
            showIntervention
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {showIntervention
            ? 'Hide Intervention Forecast'
            : 'Simulate Intervention (Turn Off Heavy Load)'}
        </button>

        {showIntervention && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-200">
                5-Minute Risk Trajectory Forecast (What-If Twin)
              </span>
              <span className="text-[11px] font-mono text-emerald-400">
                Peak Drop: {assessment.interventionCurve[2].withoutAction} →{' '}
                {assessment.interventionCurve[2].withAction}
              </span>
            </div>
            <div className="h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={assessment.interventionCurve}
                  margin={{ top: 4, right: 14, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="horizon"
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '11px',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Line
                    type="monotone"
                    dataKey="withoutAction"
                    name="Without Action"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: '#ef4444' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="withAction"
                    name="With Action"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: '#10b981' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Live Safety Event Log (Last 6 Events) */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <ScrollText className="h-3 w-3 text-slate-400" />
            Live Safety Event Log
          </span>
          <span className="text-[10px] font-mono text-slate-500">Latest {events.length}/6</span>
        </div>
        <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
          {events.map((evt) => (
            <div
              key={evt.id}
              className="flex items-center gap-2 text-[11px] font-mono text-slate-300 leading-tight"
            >
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${severityDot[evt.severity]}`} />
              <span className="text-slate-500 shrink-0">{evt.timestamp}</span>
              <span className="text-slate-600">—</span>
              <span className="truncate font-sans text-slate-200">{evt.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
