import {
  AiRiskAssessment,
  AiRiskTier,
  ApplianceLoads,
  DemoScenario,
  EventSeverity,
  RelayState,
  SafetyEventLogItem,
  SystemStatus,
  TelemetryPacket,
} from '../types/telemetry';

export const SUPPLY_VOLTAGE_V = 230;
export const RATED_CURRENT_A = 5.0;

export const APPLIANCE_SPECS = {
  laptopCharger: { name: 'Laptop Charger', watts: 65, currentA: 65 / SUPPLY_VOLTAGE_V }, // ~0.28 A
  hairDryerLow: { name: 'Hair Dryer (Low)', watts: 600, currentA: 600 / SUPPLY_VOLTAGE_V }, // ~2.61 A
  hairDryerHigh: { name: 'Hair Dryer (High)', watts: 1100, currentA: 1100 / SUPPLY_VOLTAGE_V }, // ~4.78 A
  ironBox: { name: 'Iron Box', watts: 1000, currentA: 1000 / SUPPLY_VOLTAGE_V }, // ~4.35 A
} as const;

export const SCENARIO_META: Record<
  DemoScenario,
  { label: string; description: string }
> = {
  NORMAL: {
    label: 'Normal Operation',
    description: 'Laptop Charger only (~31°C, stable baseline current)',
  },
  OVERLOAD: {
    label: 'Overload Fault',
    description: 'Heavy appliances active (load ≥ 100%, auto-trip after 2 DANGER ticks)',
  },
  OVERHEATING: {
    label: 'Overheating Probe',
    description: 'Warm air near DS18B20 probe (climbs past 45°C → 60°C, ≥ 5°C/min)',
  },
  WIRING_ANOMALY: {
    label: 'Wiring Anomaly (Arcing)',
    description: 'Erratic current fluctuation ≥ 1.0 A accompanied by thermal rise',
  },
  RISK_PROGRESSION: {
    label: 'Risk Progression (20s Auto-Ramp)',
    description: 'Auto-ramps over ~20s: Normal → Warning → Danger → Relay CUT',
  },
};

export interface SimulatorSnapshot {
  telemetry: TelemetryPacket;
  history: TelemetryPacket[];
  scenario: DemoScenario;
  loads: ApplianceLoads;
  dangerStreak: number;
  recoveryNotice: string | null;
  healthScore: number;
  events: SafetyEventLogItem[];
}

const HISTORY_WINDOW_SECONDS = 30;

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeLoadsCurrent(loads: ApplianceLoads): number {
  let total = 0;
  if (loads.laptopCharger) {
    total += APPLIANCE_SPECS.laptopCharger.currentA;
  }
  if (loads.hairDryer === 'LOW') {
    total += APPLIANCE_SPECS.hairDryerLow.currentA;
  } else if (loads.hairDryer === 'HIGH') {
    total += APPLIANCE_SPECS.hairDryerHigh.currentA;
  }
  if (loads.ironBox) {
    total += APPLIANCE_SPECS.ironBox.currentA;
  }
  return total;
}

export function computeLoadsWatts(loads: ApplianceLoads): number {
  let total = 0;
  if (loads.laptopCharger) total += APPLIANCE_SPECS.laptopCharger.watts;
  if (loads.hairDryer === 'LOW') total += APPLIANCE_SPECS.hairDryerLow.watts;
  else if (loads.hairDryer === 'HIGH') total += APPLIANCE_SPECS.hairDryerHigh.watts;
  if (loads.ironBox) total += APPLIANCE_SPECS.ironBox.watts;
  return total;
}

/**
 * Exact ESP32 firmware threshold evaluation.
 */
export function evaluateEsp32Status(
  loadPct: number,
  tempC: number,
  fluctuationA: number,
  tempRiseCPerMin: number
): SystemStatus {
  if (loadPct >= 100 || tempC >= 60 || tempRiseCPerMin >= 5) {
    return 'DANGER';
  }
  if (loadPct >= 80 || tempC >= 45 || fluctuationA >= 1.0) {
    return 'WARNING';
  }
  return 'NORMAL';
}

export class Room103Simulator {
  private time_s = 0;
  private scenarioTick = 0;
  private scenario: DemoScenario = 'NORMAL';
  private loads: ApplianceLoads = {
    laptopCharger: true,
    hairDryer: 'OFF',
    ironBox: false,
  };
  private temp_C = 31.0;
  private smoke_raw = 195;
  private relay: RelayState = 'ON';
  private dangerStreak = 0;
  private clearLoadTicks = 0;
  private recoveryNotice: string | null = null;
  private recoveryNoticeTicks = 0;
  private lastCurrentA = APPLIANCE_SPECS.laptopCharger.currentA;
  private recentCurrents: number[] = [];
  private recentTemps: number[] = [];
  private history: TelemetryPacket[] = [];
  private healthScore = 92;
  private lastLoggedStatus: SystemStatus = 'NORMAL';
  private eventSeq = 0;
  private events: SafetyEventLogItem[] = [];

  constructor() {
    // Seed initial tick at t=0
    const initial = this.buildPacket(
      APPLIANCE_SPECS.laptopCharger.currentA,
      0.02,
      0.0,
      'NORMAL'
    );
    this.history = [initial];
    this.pushEvent('Digital Twin initialized — Room 103 online (65W base load)', 'info');
  }

  public getSnapshot(): SimulatorSnapshot {
    return {
      telemetry: this.history[this.history.length - 1],
      history: [...this.history],
      scenario: this.scenario,
      loads: { ...this.loads },
      dangerStreak: this.dangerStreak,
      recoveryNotice: this.recoveryNotice,
      healthScore: Math.round(this.healthScore),
      events: [...this.events],
    };
  }

  private pushEvent(message: string, severity: EventSeverity): void {
    const now = new Date();
    const timestamp = now.toTimeString().slice(0, 8);
    this.eventSeq += 1;
    const item: SafetyEventLogItem = {
      id: `evt-${this.eventSeq}`,
      timestamp,
      message,
      severity,
    };
    this.events = [item, ...this.events].slice(0, 6);
  }

  public clearRecoveryNotice(): SimulatorSnapshot {
    this.recoveryNotice = null;
    this.recoveryNoticeTicks = 0;
    return this.getSnapshot();
  }

  public setLoads(nextLoads: Partial<ApplianceLoads>): SimulatorSnapshot {
    const prev = this.loads;
    this.loads = { ...this.loads, ...nextLoads };
    if (this.scenario === 'RISK_PROGRESSION') {
      this.scenario = 'NORMAL';
    }
    this.clearLoadTicks = 0;
    const expectedCurrent = computeLoadsCurrent(this.loads);
    const expectedLoadPct = Math.round((expectedCurrent / RATED_CURRENT_A) * 100);
    if (this.relay === 'ON') {
      this.lastCurrentA = expectedCurrent;
      this.recentCurrents = [expectedCurrent];
    }

    if (nextLoads.ironBox !== undefined && nextLoads.ironBox !== prev.ironBox) {
      this.pushEvent(
        nextLoads.ironBox
          ? `Iron Box switched ON (Load ${expectedLoadPct}%)`
          : `Iron Box switched OFF (Load ${expectedLoadPct}%)`,
        nextLoads.ironBox ? 'warning' : 'info'
      );
    }
    if (nextLoads.hairDryer !== undefined && nextLoads.hairDryer !== prev.hairDryer) {
      this.pushEvent(
        nextLoads.hairDryer === 'OFF'
          ? `Hair Dryer switched OFF (Load ${expectedLoadPct}%)`
          : `Hair Dryer set to ${nextLoads.hairDryer} (${nextLoads.hairDryer === 'HIGH' ? '1100W' : '600W'}, Load ${expectedLoadPct}%)`,
        nextLoads.hairDryer === 'HIGH' ? 'danger' : nextLoads.hairDryer === 'LOW' ? 'warning' : 'info'
      );
    }
    if (
      nextLoads.laptopCharger !== undefined &&
      nextLoads.laptopCharger !== prev.laptopCharger
    ) {
      this.pushEvent(
        `Laptop Charger switched ${nextLoads.laptopCharger ? 'ON' : 'OFF'}`,
        'info'
      );
    }

    return this.getSnapshot();
  }

  public setScenario(scenario: DemoScenario): SimulatorSnapshot {
    this.scenario = scenario;
    this.scenarioTick = 0;
    this.relay = 'ON';
    this.dangerStreak = 0;
    this.clearLoadTicks = 0;
    this.recoveryNotice = null;
    this.recoveryNoticeTicks = 0;
    this.lastLoggedStatus = 'NORMAL';
    this.recentCurrents = [];
    this.recentTemps = [];

    switch (scenario) {
      case 'NORMAL':
        this.loads = { laptopCharger: true, hairDryer: 'OFF', ironBox: false };
        this.temp_C = 31.0;
        this.smoke_raw = 195;
        break;
      case 'OVERLOAD':
        this.loads = { laptopCharger: true, hairDryer: 'HIGH', ironBox: false };
        this.temp_C = 37.5;
        this.smoke_raw = 240;
        break;
      case 'OVERHEATING':
        this.loads = { laptopCharger: true, hairDryer: 'OFF', ironBox: false };
        this.temp_C = 44.8;
        this.smoke_raw = 310;
        break;
      case 'WIRING_ANOMALY':
        this.loads = { laptopCharger: true, hairDryer: 'LOW', ironBox: false };
        this.temp_C = 39.5;
        this.smoke_raw = 360;
        break;
      case 'RISK_PROGRESSION':
        this.loads = { laptopCharger: true, hairDryer: 'OFF', ironBox: false };
        this.temp_C = 31.0;
        this.smoke_raw = 195;
        break;
    }

    const baseCurrent = computeLoadsCurrent(this.loads);
    const loadPct = (baseCurrent / RATED_CURRENT_A) * 100;
    this.lastCurrentA = baseCurrent;
    this.recentCurrents = [baseCurrent];
    this.recentTemps = [this.temp_C];

    const initialStatus = evaluateEsp32Status(loadPct, this.temp_C, 0.02, 0.0);
    this.lastLoggedStatus = initialStatus;

    const last = this.history[this.history.length - 1];
    if (last) {
      const refreshed = this.buildPacket(baseCurrent, 0.02, 0.0, initialStatus);
      this.history = [...this.history.slice(0, -1), refreshed];
    }

    this.pushEvent(`Scenario switched to ${SCENARIO_META[scenario].label}`, 'info');
    return this.getSnapshot();
  }

  /**
   * Restores relay = "ON" and clears the trip latch (mirrors sending 'R' to ESP32).
   */
  public resetRelay(): SimulatorSnapshot {
    const wasCut = this.relay === 'CUT';
    this.relay = 'ON';
    this.dangerStreak = 0;
    this.clearLoadTicks = 0;
    this.recoveryNotice = null;
    this.recoveryNoticeTicks = 0;

    // If resetting from a fault scenario, return to NORMAL and shed heavy loads
    // so the circuit does not immediately re-trip.
    if (this.scenario !== 'NORMAL') {
      this.scenario = 'NORMAL';
      this.scenarioTick = 0;
      this.loads = { laptopCharger: true, hairDryer: 'OFF', ironBox: false };
      this.temp_C = 31.0;
      this.smoke_raw = 195;
    }

    const baseCurrent = computeLoadsCurrent(this.loads);
    const loadPct = (baseCurrent / RATED_CURRENT_A) * 100;
    this.lastCurrentA = baseCurrent;
    this.recentCurrents = [baseCurrent];
    this.recentTemps = [this.temp_C];

    const status = evaluateEsp32Status(loadPct, this.temp_C, 0.02, 0.0);
    this.lastLoggedStatus = status;

    const last = this.history[this.history.length - 1];
    if (last) {
      const refreshed = this.buildPacket(baseCurrent, 0.02, 0.0, status);
      this.history = [...this.history.slice(0, -1), refreshed];
    }

    if (wasCut) {
      this.pushEvent("Manual Relay Reset executed (Send 'R')", 'success');
    }
    return this.getSnapshot();
  }

  /**
   * Advances simulation by 1 second (1 tick).
   */
  public tick(): SimulatorSnapshot {
    this.time_s += 1;
    this.scenarioTick += 1;

    if (this.recoveryNotice) {
      this.recoveryNoticeTicks += 1;
      if (this.recoveryNoticeTicks >= 4) {
        this.recoveryNotice = null;
        this.recoveryNoticeTicks = 0;
      }
    }

    // If relay is already CUT, current drops to 0.00 A and status remains DANGER
    // unless heavy loads were cleared for 2 consecutive ticks (auto-recovery).
    if (this.relay === 'CUT') {
      const heavyLoadsOff = !this.loads.ironBox && this.loads.hairDryer === 'OFF';
      const canAutoRecover =
        heavyLoadsOff &&
        this.scenario !== 'OVERHEATING' &&
        this.scenario !== 'WIRING_ANOMALY';

      // Smoothly cool back toward ambient while circuit is cut
      const coolingStep = canAutoRecover
        ? Math.max(-3.5, (31.0 - this.temp_C) * 0.25)
        : -0.18;
      this.temp_C = clamp(this.temp_C + coolingStep, 30.5, 95);
      this.smoke_raw = Math.max(195, Math.round(this.smoke_raw - 12));
      this.recentTemps.push(this.temp_C);
      if (this.recentTemps.length > 6) this.recentTemps.shift();

      if (canAutoRecover && this.temp_C < 60) {
        this.clearLoadTicks += 1;
        if (this.clearLoadTicks >= 2) {
          this.relay = 'ON';
          this.dangerStreak = 0;
          this.clearLoadTicks = 0;
          if (this.scenario === 'OVERLOAD') {
            this.scenario = 'NORMAL';
          }
          this.recoveryNotice = 'Load Cleared — Power Restored';
          this.recoveryNoticeTicks = 0;
          this.lastLoggedStatus = 'NORMAL';
          this.pushEvent('Load Cleared — Power Restored automatically', 'success');

          const baseCurrent = computeLoadsCurrent(this.loads);
          const restoredCurrent = Math.max(0, baseCurrent + (Math.random() - 0.5) * 0.03);
          this.lastCurrentA = restoredCurrent;
          this.recentCurrents = [restoredCurrent];
          const loadPct = (restoredCurrent / RATED_CURRENT_A) * 100;
          const restoredStatus = evaluateEsp32Status(loadPct, this.temp_C, 0.02, 0);
          const restoredPacket = this.buildPacket(
            restoredCurrent,
            0.02,
            0,
            restoredStatus
          );
          this.appendHistory(restoredPacket);
          return this.getSnapshot();
        }
      } else {
        this.clearLoadTicks = 0;
      }

      const packet = this.buildPacket(0.0, 0.0, 0.0, 'DANGER');
      this.healthScore = clamp(this.healthScore - (heavyLoadsOff ? 0 : 0.4), 35, 96);
      this.appendHistory(packet);
      return this.getSnapshot();
    }

    // Apply scenario-driven automatic load progression if in RISK_PROGRESSION
    if (this.scenario === 'RISK_PROGRESSION') {
      this.applyRiskProgressionStage();
    }

    const baseCurrent = computeLoadsCurrent(this.loads);
    let rawCurrent = baseCurrent;
    let deltaTemp = 0;
    let targetSmoke = 195 + baseCurrent * 12;

    if (this.scenario === 'NORMAL') {
      const jitter = (Math.random() - 0.5) * 0.04;
      rawCurrent = Math.max(0, baseCurrent + jitter);
      const loadRatio = Math.min(1.5, baseCurrent / RATED_CURRENT_A);
      const ambientTarget = 30.8 + Math.pow(loadRatio, 1.4) * 14.0;
      const rawStep = (ambientTarget - this.temp_C) * 0.08 + (Math.random() - 0.5) * 0.01;
      // Keep normal load thermal rise below 5°C/min (0.083°C/s) so heavy single loads (e.g. Iron Box) warm slowly without false rise-rate trip
      deltaTemp = clamp(rawStep, -0.35, 0.042);
    } else if (this.scenario === 'OVERLOAD') {
      const jitter = (Math.random() - 0.5) * 0.08;
      rawCurrent = Math.max(0, baseCurrent + jitter);
      deltaTemp = 0.08 + Math.random() * 0.05; // steady heating under overload
      targetSmoke = 280 + baseCurrent * 20;
    } else if (this.scenario === 'OVERHEATING') {
      const jitter = (Math.random() - 0.5) * 0.04;
      rawCurrent = Math.max(0, baseCurrent + jitter);
      // Ticks 1-5: climbs smoothly past 45°C (WARNING ~4.3°C/min), then surges past 60°C with rise >= 5°C/min
      if (this.scenarioTick <= 5) {
        deltaTemp = 0.072; // 4.32°C/min -> crosses 45°C on tick 3 as WARNING
      } else {
        deltaTemp = 15.2; // Rapid thermal runaway past 60°C with rise >= 5°C/min -> DANGER
      }
      targetSmoke = 420 + (this.temp_C - 35) * 14;
    } else if (this.scenario === 'WIRING_ANOMALY') {
      // Erratic arcing spikes >= 1.0 A
      const spikeDirection = this.scenarioTick % 2 === 0 ? 1 : -1;
      const spikeMagnitude = 0.68 + Math.random() * 0.35; // 1.36 - 2.06 A peak-to-peak swing
      rawCurrent = Math.max(0.05, baseCurrent + spikeDirection * spikeMagnitude);
      if (this.scenarioTick <= 6) {
        deltaTemp = 0.065; // ~3.9°C/min -> WARNING from fluctuation >= 1.0 A first
      } else {
        deltaTemp = 0.14; // ~8.4°C/min -> escalates to DANGER
      }
      targetSmoke = 480 + this.scenarioTick * 22;
    } else if (this.scenario === 'RISK_PROGRESSION') {
      const stage = this.scenarioTick;
      if (stage <= 6) {
        // Phase 1: Normal (0-6s)
        rawCurrent = Math.max(0, baseCurrent + (Math.random() - 0.5) * 0.04);
        deltaTemp = (31.2 - this.temp_C) * 0.1;
      } else if (stage <= 17) {
        // Phase 2: Warning (7-17s) - load >= 80% (<100%) & warm temp >= 45°C (<60°C), rise ~4.3°C/min (<5)
        const rampA = ((stage - 7) / 10) * 0.25; // stays in 4.63 - 4.88 A (92.6% - 97.6% load)
        const arcRipple = stage >= 12 ? (stage % 2 === 0 ? 0.08 : -0.08) : 0.02;
        rawCurrent = Math.max(0, baseCurrent + rampA + arcRipple);
        deltaTemp = 0.072; // ~4.3°C/min (below 5°C/min DANGER, keeps WARNING)
        targetSmoke = 320 + stage * 10;
      } else {
        // Phase 3: Danger (18s+) -> trips on 2nd consecutive DANGER tick (~19-20s)
        rawCurrent = Math.max(0, baseCurrent + 0.15 + (Math.random() - 0.5) * 0.1);
        deltaTemp = 15.0; // Crosses 60°C & >= 5°C/min -> DANGER
        targetSmoke = 640;
      }
    }

    // Update temp & smoke
    this.temp_C = clamp(this.temp_C + deltaTemp, 24, 95);
    this.smoke_raw = Math.round(
      clamp(this.smoke_raw + (targetSmoke - this.smoke_raw) * 0.35 + (Math.random() - 0.5) * 8, 150, 1023)
    );

    // Track rolling current & temp windows
    this.recentCurrents.push(rawCurrent);
    if (this.recentCurrents.length > 5) this.recentCurrents.shift();

    this.recentTemps.push(this.temp_C);
    if (this.recentTemps.length > 6) this.recentTemps.shift();

    // Fluctuation_A: peak-to-peak / instantaneous swing over recent samples
    const minC = Math.min(...this.recentCurrents);
    const maxC = Math.max(...this.recentCurrents);
    const stepDiff = Math.abs(rawCurrent - this.lastCurrentA);
    const fluctuationA =
      this.scenario === 'WIRING_ANOMALY'
        ? Math.max(maxC - minC, stepDiff)
        : this.scenario === 'RISK_PROGRESSION' && this.scenarioTick >= 12
          ? Math.max(maxC - minC, stepDiff)
          : Math.min(maxC - minC, stepDiff + 0.05);
    this.lastCurrentA = rawCurrent;

    // Temp rise rate (°C/min) from recent temperature slope
    let tempRiseCPerMin = 0;
    if (this.recentTemps.length >= 2) {
      const oldest = this.recentTemps[0];
      const newest = this.recentTemps[this.recentTemps.length - 1];
      const elapsedSeconds = this.recentTemps.length - 1;
      tempRiseCPerMin = Math.max(0, ((newest - oldest) / elapsedSeconds) * 60);
    }

    const loadPct = (rawCurrent / RATED_CURRENT_A) * 100;
    const evaluatedStatus = evaluateEsp32Status(
      loadPct,
      this.temp_C,
      fluctuationA,
      tempRiseCPerMin
    );

    if (evaluatedStatus === 'DANGER') {
      this.dangerStreak += 1;
      this.healthScore = clamp(this.healthScore - 2.4, 35, 96);
    } else if (evaluatedStatus === 'WARNING') {
      this.dangerStreak = 0;
      this.healthScore = clamp(this.healthScore - 0.8, 35, 96);
    } else {
      this.dangerStreak = 0;
      this.healthScore = clamp(this.healthScore + 0.35, 35, 94);
    }

    if (evaluatedStatus !== this.lastLoggedStatus) {
      if (evaluatedStatus === 'WARNING') {
        this.pushEvent(
          `High Risk / Warning Alert triggered (Load ${round(loadPct, 0)}%, ${round(this.temp_C, 1)}°C)`,
          'warning'
        );
      } else if (evaluatedStatus === 'DANGER') {
        this.pushEvent(
          `CRITICAL DANGER detected (Load ${round(loadPct, 0)}%, ${round(this.temp_C, 1)}°C)`,
          'danger'
        );
      } else if (this.lastLoggedStatus !== 'NORMAL') {
        this.pushEvent('Telemetry stabilized — status returned to NORMAL', 'success');
      }
      this.lastLoggedStatus = evaluatedStatus;
    }

    // Exact ESP32 Auto-Trip rule: If DANGER persists for 2 consecutive ticks, auto-trip relay
    if (this.dangerStreak >= 2) {
      this.relay = 'CUT';
      this.healthScore = clamp(this.healthScore - 4.0, 35, 96);
      this.pushEvent('Relay Auto-Cutoff executed (0.00 A isolated)', 'danger');
      const trippedPacket = this.buildPacket(0.0, 0.0, tempRiseCPerMin, 'DANGER');
      this.appendHistory(trippedPacket);
      return this.getSnapshot();
    }

    const packet = this.buildPacket(
      rawCurrent,
      fluctuationA,
      tempRiseCPerMin,
      evaluatedStatus
    );
    this.appendHistory(packet);
    return this.getSnapshot();
  }

  private applyRiskProgressionStage(): void {
    const t = this.scenarioTick;
    if (t <= 6) {
      // Normal: Laptop Charger only
      this.loads = { laptopCharger: true, hairDryer: 'OFF', ironBox: false };
    } else if (t <= 17) {
      // Warning: Laptop + Iron Box (~4.63 A = 92.6% load)
      this.loads = { laptopCharger: true, hairDryer: 'OFF', ironBox: true };
      if (t === 7) {
        // Seed recentTemps cleanly so slope stays < 5°C/min during WARNING phase
        this.temp_C = 45.1;
        this.recentTemps = [45.03, 45.1];
      }
    } else {
      // Danger: Laptop + Hair Dryer High (5.07 A >= 100%)
      this.loads = { laptopCharger: true, hairDryer: 'HIGH', ironBox: false };
    }
  }

  private buildPacket(
    currentA: number,
    fluctuationA: number,
    tempRiseCPerMin: number,
    status: SystemStatus
  ): TelemetryPacket {
    const safeCurrent = this.relay === 'CUT' ? 0 : Math.max(0, currentA);
    const loadPct = (safeCurrent / RATED_CURRENT_A) * 100;
    return {
      time_s: this.time_s,
      current_A: round(safeCurrent, 2),
      temp_C: round(this.temp_C, 1),
      smoke_raw: this.smoke_raw,
      load_pct: round(loadPct, 1),
      fluctuation_A: round(fluctuationA, 2),
      temp_rise_C_per_min: round(Math.max(0, tempRiseCPerMin), 1),
      status,
      relay: this.relay,
    };
  }

  private appendHistory(packet: TelemetryPacket): void {
    this.history.push(packet);
    if (this.history.length > HISTORY_WINDOW_SECONDS) {
      this.history = this.history.slice(this.history.length - HISTORY_WINDOW_SECONDS);
    }
  }
}

/**
 * Computes an AI/ML-style 0–100 Risk Score, SHAP-like feature attribution,
 * and a +1m / +3m / +5m intervention forecast from the latest telemetry packet.
 */
export function assessAiRisk(
  packet: TelemetryPacket,
  loads?: ApplianceLoads
): AiRiskAssessment {
  const isTripped = packet.relay === 'CUT';
  const connectedCurrentA = loads ? computeLoadsCurrent(loads) : packet.current_A;
  const connectedLoadPct = (connectedCurrentA / RATED_CURRENT_A) * 100;

  // When relay is ON, evaluate live measured telemetry; when CUT, reflect real-time
  // connected appliance demand alongside live probe temperature & cooling state.
  const effectiveCurrentA = isTripped ? connectedCurrentA : packet.current_A;
  const effectiveLoadPct = isTripped ? connectedLoadPct : packet.load_pct;

  // Load risk curve (0..100):
  // - Laptop (~5.7%) -> ~3.4
  // - Hair Dryer Low + Laptop (~57.8%) -> ~41
  // - Iron Box alone (~87%) -> ~79 (drives composite HIGH 68–78)
  // - Hair Dryer High + Laptop (~101%+) -> 90–100 (drives composite CRITICAL 86–98)
  let loadRisk: number;
  if (effectiveLoadPct <= 50) {
    loadRisk = clamp((effectiveLoadPct / 50) * 30, 2, 30);
  } else if (effectiveLoadPct < 80) {
    loadRisk = 30 + ((effectiveLoadPct - 50) / 30) * 44;
  } else if (effectiveLoadPct < 100) {
    loadRisk = 76 + ((effectiveLoadPct - 80) / 20) * 13;
  } else {
    loadRisk = 90 + clamp((effectiveLoadPct - 100) * 0.35, 0, 10);
  }

  // Thermal risk (probe temperature + rise rate)
  const tempLevelRisk = clamp(((packet.temp_C - 28) / 34) * 100, 2, 100);
  const tempRiseRisk = clamp((packet.temp_rise_C_per_min / 5.5) * 90, 2, 100);
  const combinedTempRise = Math.max(tempRiseRisk, tempLevelRisk);

  const fluctuationRisk = clamp((packet.fluctuation_A / 1.4) * 100, 2, 100);
  const baseCurrentRisk = clamp((effectiveCurrentA / RATED_CURRENT_A) * 90, 2, 100);

  // Fully dynamic composite 0–100 Risk Score driven by real-time telemetry
  const weightedAvg =
    combinedTempRise * 0.34 +
    loadRisk * 0.36 +
    fluctuationRisk * 0.2 +
    baseCurrentRisk * 0.1;
  const peakFactor = Math.max(loadRisk, combinedTempRise, fluctuationRisk);
  let rawScore = weightedAvg * 0.3 + peakFactor * 0.7;

  // Dynamic CRITICAL scaling (86–98) whenever an active overload (>=100%) or thermal danger persists
  const hasDangerCondition =
    effectiveLoadPct >= 100 ||
    packet.temp_C >= 60 ||
    (!isTripped && packet.temp_rise_C_per_min >= 5) ||
    (!isTripped && packet.status === 'DANGER');

  if (hasDangerCondition) {
    const overloadSeverity = clamp((effectiveLoadPct - 100) * 0.2, 0, 7);
    const thermalSeverity = clamp((packet.temp_C - 32) * 0.18, 0, 5);
    rawScore = Math.max(rawScore, 86 + overloadSeverity + thermalSeverity);
  }

  const score = Math.round(clamp(rawScore, 0, 98));

  let tier: AiRiskTier = 'SAFE';
  if (score >= 86) tier = 'CRITICAL';
  else if (score >= 66) tier = 'HIGH';
  else if (score >= 36) tier = 'WARNING';

  // SHAP-style relative percentage contributions summing to 100%
  const rawWeights = [
    {
      feature: 'Temperature Rise',
      weight: combinedTempRise * 0.34 + 2,
      color: '#f97316',
    },
    {
      feature: 'Electrical Load',
      weight: loadRisk * 0.34 + 3,
      color: '#38bdf8',
    },
    {
      feature: 'Current Fluctuation',
      weight: fluctuationRisk * 0.22 + 1.5,
      color: '#eab308',
    },
    {
      feature: 'Base Current',
      weight: baseCurrentRisk * 0.1 + 1.5,
      color: '#10b981',
    },
  ];

  const weightSum = rawWeights.reduce((acc, item) => acc + item.weight, 0);
  const percentages = rawWeights.map((item) =>
    Math.round((item.weight / weightSum) * 100)
  );
  // Adjust largest component so total equals exactly 100%
  const diff = 100 - percentages.reduce((a, b) => a + b, 0);
  if (diff !== 0) {
    let maxIdx = 0;
    for (let i = 1; i < percentages.length; i++) {
      if (percentages[i] > percentages[maxIdx]) maxIdx = i;
    }
    percentages[maxIdx] += diff;
  }

  const shap = rawWeights.map((item, idx) => ({
    feature: item.feature,
    percentage: percentages[idx],
    color: item.color,
  }));

  // What-If Intervention Curves (+1m, +3m, +5m)
  const baseStart = Math.max(score, 22);
  const withoutAction = [
    Math.round(clamp(baseStart + (100 - baseStart) * 0.28 + 6, 18, 99)),
    Math.round(clamp(baseStart + (100 - baseStart) * 0.58 + 14, 24, 100)),
    Math.round(clamp(baseStart + (100 - baseStart) * 0.82 + 20, 30, 100)),
  ];
  const withAction = [
    Math.round(clamp(baseStart * 0.65, 8, 62)),
    Math.round(clamp(baseStart * 0.38, 6, 34)),
    Math.round(clamp(baseStart * 0.22, 5, 18)),
  ];

  const interventionCurve = [
    { horizon: '+1m' as const, withoutAction: withoutAction[0], withAction: withAction[0] },
    { horizon: '+3m' as const, withoutAction: withoutAction[1], withAction: withAction[1] },
    { horizon: '+5m' as const, withoutAction: withoutAction[2], withAction: withAction[2] },
  ];

  let summary = 'Nominal thermal & current profile. Continuous monitoring active.';
  if (isTripped) {
    summary =
      connectedLoadPct < 80 && packet.temp_C < 60
        ? 'Heavy loads cleared — auto-restoring relay or press Reset Relay.'
        : 'Relay latched CUT after sustained DANGER. Turn off heavy loads or inspect Room 103.';
  } else if (tier === 'CRITICAL') {
    summary = 'Imminent electrical/thermal fault detected. Auto-trip armed.';
  } else if (tier === 'HIGH') {
    summary = 'Elevated risk trajectory. Shed heavy appliances immediately.';
  } else if (tier === 'WARNING') {
    summary = 'Threshold warning crossed. Monitor temperature slope and line stability.';
  }

  // Dynamic Preventive Recommendation based on top SHAP factor & active loads
  const topShap = shap.reduce((best, item) =>
    item.percentage > best.percentage ? item : best
  );

  let recommendation =
    'Nominal electrical & thermal profile. Keep 65W baseline load active; no intervention needed.';

  if (isTripped) {
    recommendation =
      connectedLoadPct < 80 && packet.temp_C < 60
        ? 'Heavy loads cleared — wait ~2s for auto-recovery or click Reset Relay to restore Room 103.'
        : 'Circuit isolated by ESP32 relay. Switch OFF Hair Dryer / Iron Box before resetting power.';
  } else if (loads?.hairDryer === 'HIGH') {
    const dropPct = Math.round(clamp(100 - interventionCurve[2].withAction, 45, 78));
    recommendation = `Critical heating load from Hair Dryer High (1100W). Switch off Hair Dryer immediately to cut predicted risk by ~${dropPct}%.`;
  } else if (loads?.ironBox) {
    const dropPct = Math.round(clamp(100 - interventionCurve[2].withAction, 48, 72));
    recommendation = `High resistive load from Iron Box (1000W). Switch off Iron Box to reduce predicted risk by ~${dropPct}%.`;
  } else if (topShap.feature === 'Temperature Rise' || packet.temp_C >= 45) {
    recommendation = `Elevated thermal slope (+${packet.temp_rise_C_per_min.toFixed(1)} °C/min, ${packet.temp_C.toFixed(1)}°C). Remove nearby heat source and ventilate Room 103.`;
  } else if (topShap.feature === 'Current Fluctuation' || packet.fluctuation_A >= 1.0) {
    recommendation = `Erratic current fluctuation (±${packet.fluctuation_A.toFixed(2)} A) detected. Inspect Room 103 socket contacts for loose wiring or arcing.`;
  } else if (loads?.hairDryer === 'LOW') {
    recommendation = 'Moderate 600W load active. Avoid pairing Hair Dryer with Iron Box on this 5.0 A branch circuit.';
  }

  return {
    score,
    tier,
    shap,
    interventionCurve,
    summary,
    recommendation,
  };
}
