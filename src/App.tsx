import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { HeaderBar } from './components/HeaderBar';
import { KpiGrid } from './components/KpiGrid';
import { DigitalTwinCard } from './components/DigitalTwinCard';
import { LiveCharts } from './components/LiveCharts';
import { AiRiskPanel } from './components/AiRiskPanel';
import { HostelMiniMap } from './components/HostelMiniMap';
import {
  assessAiRisk,
  Room103Simulator,
  SimulatorSnapshot,
} from './services/simulator';
import { ApplianceLoads, DemoScenario } from './types/telemetry';

export function App() {
  const simulatorRef = useRef<Room103Simulator>(new Room103Simulator());
  const [snapshot, setSnapshot] = useState<SimulatorSnapshot>(() =>
    simulatorRef.current.getSnapshot()
  );
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSnapshot(simulatorRef.current.tick());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const handleScenarioChange = (scenario: DemoScenario) => {
    setSnapshot(simulatorRef.current.setScenario(scenario));
  };

  const handleUpdateLoads = (next: Partial<ApplianceLoads>) => {
    setSnapshot(simulatorRef.current.setLoads(next));
  };

  const handleResetRelay = () => {
    setSnapshot(simulatorRef.current.resetRelay());
  };

  const aiAssessment = useMemo(
    () => assessAiRisk(snapshot.telemetry, snapshot.loads),
    [snapshot.telemetry, snapshot.loads]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 relative overflow-x-hidden">
      {/* Auto-recovery Toast */}
      {snapshot.recoveryNotice && (
        <div
          role="status"
          className="fixed top-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-emerald-500/50 bg-slate-900/95 px-4 py-3 text-sm font-semibold text-emerald-200 shadow-2xl shadow-emerald-950/60 backdrop-blur"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span>{snapshot.recoveryNotice}</span>
          <button
            type="button"
            onClick={() => setSnapshot(simulatorRef.current.clearRecoveryNotice())}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {/* Subtle ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8 space-y-3">
        <HeaderBar
          scenario={snapshot.scenario}
          onScenarioChange={handleScenarioChange}
          isRunning={isRunning}
          onToggleRunning={() => setIsRunning((prev) => !prev)}
          relay={snapshot.telemetry.relay}
          status={snapshot.telemetry.status}
          timeS={snapshot.telemetry.time_s}
          onResetRelay={handleResetRelay}
        />

        <KpiGrid telemetry={snapshot.telemetry} />

        <LiveCharts history={snapshot.history} />

        <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <DigitalTwinCard
            loads={snapshot.loads}
            telemetry={snapshot.telemetry}
            aiTier={aiAssessment.tier}
            onUpdateLoads={handleUpdateLoads}
            onResetRelay={handleResetRelay}
          />
          <AiRiskPanel
            assessment={aiAssessment}
            healthScore={snapshot.healthScore}
            events={snapshot.events}
          />
        </section>

        <HostelMiniMap
          room103Status={snapshot.telemetry.status}
          room103Relay={snapshot.telemetry.relay}
          room103RiskTier={aiAssessment.tier}
          room103RiskScore={aiAssessment.score}
          room103CurrentA={snapshot.telemetry.current_A}
          room103TempC={snapshot.telemetry.temp_C}
          room103HealthScore={snapshot.healthScore}
        />
      </main>
    </div>
  );
}

export default App;
