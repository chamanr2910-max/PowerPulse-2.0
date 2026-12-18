export type SystemStatus = 'NORMAL' | 'WARNING' | 'DANGER';
export type RelayState = 'ON' | 'CUT';

/**
 * Exact ESP32 MicroPython firmware telemetry schema.
 */
export interface TelemetryPacket {
  time_s: number;
  current_A: number;
  temp_C: number;
  smoke_raw: number;
  load_pct: number;
  fluctuation_A: number;
  temp_rise_C_per_min: number;
  status: SystemStatus;
  relay: RelayState;
}

export type DemoScenario =
  | 'NORMAL'
  | 'OVERLOAD'
  | 'OVERHEATING'
  | 'WIRING_ANOMALY'
  | 'RISK_PROGRESSION';

export type HairDryerMode = 'OFF' | 'LOW' | 'HIGH';

export interface ApplianceLoads {
  laptopCharger: boolean; // 65W (~0.28 A)
  hairDryer: HairDryerMode; // OFF (0W), LOW (600W ~2.61 A), HIGH (1100W ~4.78 A)
  ironBox: boolean; // 1000W (~4.35 A)
}

export type AiRiskTier = 'SAFE' | 'WARNING' | 'HIGH' | 'CRITICAL';

export interface ShapContribution {
  feature: string;
  percentage: number;
  color: string;
}

export interface InterventionPoint {
  horizon: '+1m' | '+3m' | '+5m';
  withoutAction: number;
  withAction: number;
}

export interface AiRiskAssessment {
  score: number;
  tier: AiRiskTier;
  shap: ShapContribution[];
  interventionCurve: InterventionPoint[];
  summary: string;
  recommendation: string;
}

export type EventSeverity = 'info' | 'warning' | 'danger' | 'success';

export interface SafetyEventLogItem {
  id: string;
  timestamp: string;
  message: string;
  severity: EventSeverity;
}
