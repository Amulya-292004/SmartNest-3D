export type RoomId =
  | 'living-room'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'laundry'
  | 'exterior';

export type NavSectionId =
  | 'command-center'
  | 'smart-home-3d'
  | 'appliance-control'
  | 'energy-monitoring'
  | 'fuzzy-lab'
  | 'genetic-studio'
  | 'solar-battery'
  | 'challenge-mode'
  | 'analytics'
  | 'learning-center';

export type ApplianceCategory =
  | 'lighting'
  | 'cooling'
  | 'fan'
  | 'entertainment'
  | 'kitchen'
  | 'water-heating'
  | 'laundry';

export interface Appliance {
  id: string;
  name: string;
  shortName: string;
  roomId: Exclude<RoomId, 'exterior'>;
  category: ApplianceCategory;
  ratedPowerW: number;
  minPowerW: number;
  maxPowerW: number;
  isOn: boolean;
  /** Intensity / operating level from 0.2 to 1.0 (or 1.0 for fixed-level appliances) */
  level: number;
  supportsLevel: boolean;
  levelLabel: string;
  /** Daily operating duration in hours */
  durationHours: number;
  minDurationHours: number;
  maxDurationHours: number;
  /** Duty cycle factor for intermittent appliances (e.g., fridge compressor = 0.42) */
  dutyCycle: number;
  /** Flexible appliances can be scheduled across 24h by user or Genetic Algorithm */
  isFlexible: boolean;
  /** Scheduled start hour (0-23) */
  startHour: number;
  /** Valid scheduling window for GA constraints */
  allowedWindow: [number, number];
  /** Preferred comfort window for soft comfort scoring */
  preferredWindow: [number, number];
  /** Always-on essential appliance flag (e.g., refrigerator) */
  isEssential?: boolean;
  /** Documentation note on rated wattage source */
  specNote: string;
}

export interface RoomEnvironmentState {
  id: Exclude<RoomId, 'exterior'>;
  name: string;
  temperatureC: number;
  occupancy: number;
}

export interface TariffConfig {
  presetName: 'Standard ToU' | 'High Peak Stress' | 'Flat Rate' | 'Custom';
  offPeakRate: number; // ₹/kWh (00:00-06:59, 22:00-23:59)
  midPeakRate: number; // ₹/kWh (07:00-16:59)
  peakRate: number; // ₹/kWh (17:00-21:59)
}

export interface SolarBatteryConfig {
  panelPeakKw: number; // e.g., 4.0 kW rooftop array
  sunlightIntensity: number; // 0-100%
  weatherPreset: 'Clear Sky' | 'Partly Cloudy' | 'Overcast' | 'Night';
  batteryCapacityKwh: number; // 10.0 kWh
  batterySocPercent: number; // 10-100%
  minSocPercent: number; // 10%
  maxChargeKw: number; // 3.5 kW
  maxDischargeKw: number; // 3.5 kW
  efficiency: number; // 0.92 (92% round-trip / conversion)
}

export interface HourlyEnergyPoint {
  hour: number;
  label: string;
  tariff: number;
  tariffTier: 'Off-Peak' | 'Mid-Peak' | 'Peak';
  loadKw: number;
  solarKw: number;
  solarToLoadKw: number;
  solarToBatteryKw: number;
  remainingSolarKw: number;
  batteryToLoadKw: number;
  gridToLoadKw: number;
  batterySocEnd: number;
  grossCost: number;
  netCost: number;
  activeFlexibleIds: string[];
}

export interface DailySimulationSummary {
  instantaneousPowerW: number;
  instantaneousPowerKw: number;
  totalDailyEnergyKwh: number;
  grossDailyCost: number;
  netDailyCost: number;
  solarGeneratedKwh: number;
  solarSelfConsumedKwh: number;
  solarToBatteryKwh: number;
  remainingSolarKwh: number;
  batteryDischargedKwh: number;
  gridImportKwh: number;
  solarSharePercent: number;
  highestConsumer: {
    id: string;
    name: string;
    roomId: RoomId;
    dailyKwh: number;
    dailyCost: number;
    currentPowerW: number;
  } | null;
  applianceBreakdown: Array<{
    id: string;
    name: string;
    shortName: string;
    roomId: Exclude<RoomId, 'exterior'>;
    isOn: boolean;
    currentPowerW: number;
    dailyKwh: number;
    dailyCost: number;
    sharePercent: number;
    startHour: number;
    durationHours: number;
    isFlexible: boolean;
  }>;
  hourly: HourlyEnergyPoint[];
  currentHourFlow: HourlyEnergyPoint;
  conservationErrorKw: number;
}

export interface FuzzyInputs {
  temperature: number; // 15-40 °C
  occupancy: number; // 0-6 people
  tariff: number; // 2.0-18.0 ₹/kWh
  solarAvailability: number; // 0-100%
}

export interface MembershipDegreeMap {
  [term: string]: number;
}

export interface FuzzyRuleEvaluation {
  id: string;
  description: string;
  antecedentText: string;
  consequentText: string;
  operator: 'AND' | 'OR';
  firingStrength: number;
  outputVariable: 'cooling' | 'lighting' | 'energySaving' | 'flexiblePriority';
  outputTerm: string;
  active: boolean;
}

export interface DefuzzifiedOutput {
  variable: 'cooling' | 'lighting' | 'energySaving' | 'flexiblePriority';
  label: string;
  crispValue: number; // 0-100
  linguisticSummary: string;
  unit: string;
  curve: Array<{ x: number; aggregated: number }>;
}

export interface FuzzyEvaluationResult {
  inputs: FuzzyInputs;
  memberships: {
    temperature: MembershipDegreeMap;
    occupancy: MembershipDegreeMap;
    tariff: MembershipDegreeMap;
    solarAvailability: MembershipDegreeMap;
  };
  rules: FuzzyRuleEvaluation[];
  activeRules: FuzzyRuleEvaluation[];
  outputs: {
    cooling: DefuzzifiedOutput;
    lighting: DefuzzifiedOutput;
    energySaving: DefuzzifiedOutput;
    flexiblePriority: DefuzzifiedOutput;
  };
  recommendations: Array<{
    applianceId: string;
    applianceName: string;
    action: string;
    suggestedOn: boolean;
    suggestedLevel: number;
    reason: string;
  }>;
  summaryMessage: string;
}

export interface GAConfig {
  populationSize: number;
  generations: number;
  crossoverRate: number;
  mutationRate: number;
  elitismCount: number;
  maxConcurrentKw: number;
  comfortWeight: number;
  seed: number;
}

export interface GAChromosome {
  genes: Record<string, number>; // applianceId -> startHour
  fitness: number;
  netDailyCost: number;
  grossDailyCost: number;
  peakLoadKw: number;
  solarUtilizedKwh: number;
  comfortScore: number; // 0-100
  penalty: number;
  valid: boolean;
}

export interface GAGenerationSnapshot {
  generation: number;
  bestFitness: number;
  avgFitness: number;
  bestNetCost: number;
  avgNetCost: number;
  bestChromosome: GAChromosome;
  sampleParents: [GAChromosome, GAChromosome];
  sampleCrossoverChild: GAChromosome;
  sampleMutatedChild: GAChromosome;
  population: GAChromosome[];
}

export interface ChallengeScoreBreakdown {
  energyEfficiency: number; // max 25
  budgetCompliance: number; // max 25
  comfortMaintained: number; // max 25
  optimizationBonus: number; // max 15
  missionCompletion: number; // max 10
  total: number; // max 100
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
  feedback: string[];
}

export interface ChallengeProgress {
  completedLevels: number[];
  bestScores: Record<number, ChallengeScoreBreakdown>;
  totalPoints: number;
  unlockedAchievements: string[];
  fuzzyAppliedCount: number;
  gaAppliedCount: number;
  appliancesToggledCount: number;
}

export interface ExteriorSelection {
  id: 'ext-solar' | 'ext-battery' | 'ext-grid';
  name: string;
}
