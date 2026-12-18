import { Appliance, RoomEnvironmentState, SolarBatteryConfig, TariffConfig } from '../types/smartHome';

export interface ChallengeMission {
  level: number;
  title: string;
  subtitle: string;
  description: string;
  objectives: string[];
  constraints: string[];
  dailyBudgetInr: number;
  maxDailyEnergyKwh: number;
  requiresFuzzy: boolean;
  requiresGA: boolean;
  minSolarSharePercent?: number;
  emptyRoomCheck?: boolean;
  peakShiftCheck?: boolean;
  setup: {
    simHour: number;
    rooms: Partial<Record<RoomEnvironmentState['id'], { temperatureC: number; occupancy: number }>>;
    tariff?: Partial<TariffConfig>;
    solar?: Partial<SolarBatteryConfig>;
    applianceOverrides?: Record<string, Partial<Appliance>>;
  };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  criteria: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'energy-explorer',
    title: 'Energy Explorer',
    description: 'Interacted with appliances and completed your first smart-home inspection.',
    criteria: 'Toggle or adjust at least 3 appliances or complete Level 1.',
  },
  {
    id: 'fuzzy-master',
    title: 'Fuzzy Master',
    description: 'Applied Mamdani Fuzzy Logic recommendations to adapt household comfort and efficiency.',
    criteria: 'Apply Fuzzy Logic recommendations to the smart home.',
  },
  {
    id: 'schedule-optimizer',
    title: 'Schedule Optimizer',
    description: 'Evolved and applied a valid Genetic Algorithm schedule to slash peak electricity bills.',
    criteria: 'Run and apply a Genetic Algorithm optimized schedule.',
  },
  {
    id: 'solar-saver',
    title: 'Solar Saver',
    description: 'Maximized self-consumption of simulated rooftop solar and home battery storage.',
    criteria: 'Achieve at least 40% solar energy share or complete Level 5.',
  },
  {
    id: 'green-champion',
    title: 'Green Champion',
    description: 'Mastered integrated Soft Computing energy management across the entire SmartNest home.',
    criteria: 'Complete Level 6 (Ultimate Energy Manager) with at least 80 points.',
  },
];

export const CHALLENGE_MISSIONS: ChallengeMission[] = [
  {
    level: 1,
    title: 'Level 1 — First Smart Home',
    subtitle: 'Learn appliance controls and real-time wattage',
    description:
      'Several high-draw appliances have been left running at maximum output during the afternoon. Explore the 3D home or Appliance Control desk to tune power demand below 2.5 kW while keeping the essential refrigerator and occupied Living Room comfortable.',
    objectives: [
      'Reduce total daily energy below 24.0 kWh',
      'Keep the daily electricity bill within ₹168.00',
      'Keep the essential Refrigerator ON and Living Room comfort maintained',
    ],
    constraints: [
      'Refrigerator must remain ON (essential baseload)',
      'Living Room has 2 occupants at 29°C — keep fan or AC available',
    ],
    dailyBudgetInr: 168,
    maxDailyEnergyKwh: 24.0,
    requiresFuzzy: false,
    requiresGA: false,
    setup: {
      simHour: 14,
      rooms: {
        'living-room': { temperatureC: 29, occupancy: 2 },
        bedroom: { temperatureC: 26, occupancy: 0 },
        kitchen: { temperatureC: 27, occupancy: 1 },
        bathroom: { temperatureC: 25, occupancy: 0 },
        laundry: { temperatureC: 25, occupancy: 0 },
      },
      solar: { sunlightIntensity: 55, weatherPreset: 'Partly Cloudy', batterySocPercent: 45 },
      applianceOverrides: {
        'lr-lights': { isOn: true, level: 1.0, durationHours: 8 },
        'lr-ac': { isOn: true, level: 1.0, durationHours: 8 },
        'br-ac': { isOn: true, level: 0.9, durationHours: 8 },
        'br-lights': { isOn: true, level: 1.0, durationHours: 6 },
        'ba-lights': { isOn: true, level: 1.0, durationHours: 5 },
      },
    },
  },
  {
    level: 2,
    title: 'Level 2 — The Electricity Bill',
    subtitle: 'Stay strictly within a tight daily budget',
    description:
      'Electricity rates have surged during evening peak hours (₹13.60/kWh). Trim unnecessary durations, dim bright lighting, and bring net daily electricity cost under ₹104.00 without leaving occupants in an uncomfortably hot room.',
    objectives: [
      'Keep net daily electricity cost ≤ ₹104.00',
      'Keep total daily energy consumption ≤ 18.0 kWh',
      'Maintain Living Room cooling or fan comfort for 3 occupants',
    ],
    constraints: [
      'Peak evening tariff is active (17:00–21:59 at ₹13.60/kWh)',
      'Refrigerator must stay ON',
    ],
    dailyBudgetInr: 104,
    maxDailyEnergyKwh: 18.0,
    requiresFuzzy: false,
    requiresGA: false,
    setup: {
      simHour: 18,
      rooms: {
        'living-room': { temperatureC: 31, occupancy: 3 },
        bedroom: { temperatureC: 28, occupancy: 1 },
        kitchen: { temperatureC: 28, occupancy: 1 },
        bathroom: { temperatureC: 25, occupancy: 0 },
        laundry: { temperatureC: 26, occupancy: 0 },
      },
      tariff: { presetName: 'Standard ToU', offPeakRate: 4.0, midPeakRate: 7.2, peakRate: 13.6 },
      solar: { sunlightIntensity: 40, weatherPreset: 'Partly Cloudy', batterySocPercent: 35 },
      applianceOverrides: {
        'lr-ac': { isOn: true, level: 1.0, durationHours: 9 },
        'br-ac': { isOn: true, level: 0.95, durationHours: 8 },
        'kt-dishwasher': { isOn: true, startHour: 19, durationHours: 2 },
        'ba-heater': { isOn: true, startHour: 18, durationHours: 2 },
        'la-washer': { isOn: true, startHour: 18, durationHours: 2 },
      },
    },
  },
  {
    level: 3,
    title: 'Level 3 — Empty House',
    subtitle: 'Eliminate phantom waste when rooms are unoccupied',
    description:
      'Everyone left for the afternoon, yet lights, TV, fans, and air conditioners are still running in empty rooms! Use Fuzzy Logic or direct 3D controls to shut down unoccupied loads and keep only essential baseload or smartly scheduled tasks.',
    objectives: [
      'Turn OFF non-essential active loads in empty rooms (Living Room, Bedroom, Bathroom)',
      'Keep daily energy consumption ≤ 14.0 kWh and daily cost ≤ ₹84.00',
      'Apply Fuzzy Logic inference to verify low-occupancy recommendations',
    ],
    constraints: [
      'All rooms have 0 occupants except Kitchen baseload (Refrigerator must remain ON)',
    ],
    dailyBudgetInr: 84,
    maxDailyEnergyKwh: 14.0,
    requiresFuzzy: true,
    requiresGA: false,
    emptyRoomCheck: true,
    setup: {
      simHour: 15,
      rooms: {
        'living-room': { temperatureC: 30, occupancy: 0 },
        bedroom: { temperatureC: 29, occupancy: 0 },
        kitchen: { temperatureC: 27, occupancy: 0 },
        bathroom: { temperatureC: 26, occupancy: 0 },
        laundry: { temperatureC: 26, occupancy: 0 },
      },
      tariff: { presetName: 'High Peak Stress', offPeakRate: 3.6, midPeakRate: 8.8, peakRate: 16.8 },
      solar: { sunlightIntensity: 60, weatherPreset: 'Partly Cloudy', batterySocPercent: 50 },
      applianceOverrides: {
        'lr-lights': { isOn: true, level: 1.0 },
        'lr-fan': { isOn: true, level: 0.9 },
        'lr-tv': { isOn: true, level: 1.0 },
        'lr-ac': { isOn: true, level: 0.95 },
        'br-lights': { isOn: true, level: 1.0 },
        'br-fan': { isOn: true, level: 0.8 },
        'br-ac': { isOn: true, level: 0.85 },
        'ba-lights': { isOn: true, level: 1.0 },
      },
    },
  },
  {
    level: 4,
    title: 'Level 4 — Peak Tariff Challenge',
    subtitle: 'Shift flexible appliances out of expensive peak windows',
    description:
      'Under the High Peak Stress tariff (₹16.80/kWh from 17:00 to 21:59), running the Dishwasher, Water Heater, and Washing Machine in the evening spikes your bill. Use the Genetic Algorithm Studio to find a valid low-cost schedule outside peak hours.',
    objectives: [
      'Run and apply the Genetic Algorithm schedule optimizer',
      'Move all 3 flexible appliances out of the 17:00–21:59 Peak window',
      'Keep net daily electricity cost ≤ ₹96.00',
    ],
    constraints: [
      'Dishwasher, Water Heater, and Washing Machine must remain ON (enabled in schedule)',
      'Respect allowed operating windows for every flexible appliance',
    ],
    dailyBudgetInr: 96,
    maxDailyEnergyKwh: 22.0,
    requiresFuzzy: false,
    requiresGA: true,
    peakShiftCheck: true,
    setup: {
      simHour: 19,
      rooms: {
        'living-room': { temperatureC: 26, occupancy: 2 },
        bedroom: { temperatureC: 25, occupancy: 1 },
        kitchen: { temperatureC: 26, occupancy: 1 },
        bathroom: { temperatureC: 24, occupancy: 0 },
        laundry: { temperatureC: 25, occupancy: 0 },
      },
      tariff: { presetName: 'High Peak Stress', offPeakRate: 3.6, midPeakRate: 8.0, peakRate: 16.8 },
      solar: { sunlightIntensity: 70, weatherPreset: 'Clear Sky', batterySocPercent: 50 },
      applianceOverrides: {
        'lr-ac': { isOn: true, level: 0.65, durationHours: 5 },
        'br-ac': { isOn: false },
        'kt-dishwasher': { isOn: true, startHour: 19, durationHours: 2 },
        'ba-heater': { isOn: true, startHour: 18, durationHours: 1 },
        'la-washer': { isOn: true, startHour: 18, durationHours: 2 },
      },
    },
  },
  {
    level: 5,
    title: 'Level 5 — Solar Power Challenge',
    subtitle: 'Align household demand with rooftop solar & battery storage',
    description:
      'Today is a bright Clear Sky day with 92% solar irradiance! Align flexible appliances with midday solar generation (10:00–15:00) so solar and battery power cover at least 45% of your daily energy demand and slash grid imports.',
    objectives: [
      'Achieve at least 45% simulated solar energy share',
      'Keep net daily electricity cost ≤ ₹72.00',
      'Use Genetic Algorithm scheduling to capture peak midday solar generation',
    ],
    constraints: [
      'Keep flexible loads enabled so solar self-consumption is genuinely utilized',
      'Respect battery capacity and efficiency limits',
    ],
    dailyBudgetInr: 72,
    maxDailyEnergyKwh: 20.0,
    requiresFuzzy: false,
    requiresGA: true,
    minSolarSharePercent: 45,
    setup: {
      simHour: 12,
      rooms: {
        'living-room': { temperatureC: 28, occupancy: 2 },
        bedroom: { temperatureC: 26, occupancy: 0 },
        kitchen: { temperatureC: 27, occupancy: 1 },
        bathroom: { temperatureC: 25, occupancy: 0 },
        laundry: { temperatureC: 25, occupancy: 0 },
      },
      tariff: { presetName: 'Standard ToU', offPeakRate: 4.0, midPeakRate: 7.2, peakRate: 13.6 },
      solar: { sunlightIntensity: 92, weatherPreset: 'Clear Sky', batterySocPercent: 60 },
      applianceOverrides: {
        'lr-ac': { isOn: true, level: 0.75, durationHours: 6 },
        'br-ac': { isOn: false },
        'kt-dishwasher': { isOn: true, startHour: 20, durationHours: 2 },
        'ba-heater': { isOn: true, startHour: 19, durationHours: 1 },
        'la-washer': { isOn: true, startHour: 20, durationHours: 2 },
      },
    },
  },
  {
    level: 6,
    title: 'Level 6 — Ultimate Energy Manager',
    subtitle: 'Combine Fuzzy Logic + Genetic Algorithm + Solar Optimization',
    description:
      'It is a hot summer day with high peak tariffs and strong rooftop solar. Run the full integrated Soft Computing pipeline: use Mamdani Fuzzy Logic to optimize real-time room loads AND evolve an optimal 24-hour schedule with the Genetic Algorithm.',
    objectives: [
      'Apply Mamdani Fuzzy Logic recommendations',
      'Run and apply Genetic Algorithm schedule optimization',
      'Achieve net daily electricity cost ≤ ₹76.00 and solar share ≥ 40%',
    ],
    constraints: [
      'Maintain occupant comfort in the Living Room (32°C, 3 occupants)',
      'Keep Refrigerator ON and flexible appliances scheduled within valid windows',
    ],
    dailyBudgetInr: 76,
    maxDailyEnergyKwh: 19.5,
    requiresFuzzy: true,
    requiresGA: true,
    minSolarSharePercent: 40,
    peakShiftCheck: true,
    setup: {
      simHour: 14,
      rooms: {
        'living-room': { temperatureC: 32, occupancy: 3 },
        bedroom: { temperatureC: 29, occupancy: 0 },
        kitchen: { temperatureC: 28, occupancy: 1 },
        bathroom: { temperatureC: 26, occupancy: 0 },
        laundry: { temperatureC: 27, occupancy: 0 },
      },
      tariff: { presetName: 'High Peak Stress', offPeakRate: 3.6, midPeakRate: 8.0, peakRate: 16.8 },
      solar: { sunlightIntensity: 88, weatherPreset: 'Clear Sky', batterySocPercent: 55 },
      applianceOverrides: {
        'lr-lights': { isOn: true, level: 1.0, durationHours: 7 },
        'lr-ac': { isOn: true, level: 1.0, durationHours: 8 },
        'br-ac': { isOn: true, level: 0.9, durationHours: 8 },
        'br-lights': { isOn: true, level: 1.0, durationHours: 5 },
        'kt-dishwasher': { isOn: true, startHour: 19, durationHours: 2 },
        'ba-heater': { isOn: true, startHour: 18, durationHours: 1 },
        'la-washer': { isOn: true, startHour: 18, durationHours: 2 },
      },
    },
  },
];
