import { create } from 'zustand';
import {
  INITIAL_APPLIANCES,
  INITIAL_ROOMS,
  INITIAL_SOLAR_BATTERY,
  INITIAL_TARIFF,
} from '../data/appliances';
import { CHALLENGE_MISSIONS } from '../data/challenges';
import {
  DEFAULT_GA_CONFIG,
  runCompleteGA,
} from '../algorithms/geneticAlgorithm';
import { evaluateMamdaniFuzzy } from '../algorithms/fuzzyLogic';
import { evaluateChallengeMission } from '../simulation/challengeEvaluator';
import { simulateDailyEnergy } from '../simulation/energyModel';
import { getTariffForHour, TARIFF_PRESETS } from '../simulation/tariffModel';
import { WEATHER_PRESETS } from '../simulation/solarBatteryModel';
import {
  Appliance,
  ChallengeProgress,
  ChallengeScoreBreakdown,
  DailySimulationSummary,
  ExteriorSelection,
  FuzzyInputs,
  GAConfig,
  GAGenerationSnapshot,
  NavSectionId,
  RoomEnvironmentState,
  RoomId,
  SolarBatteryConfig,
  TariffConfig,
} from '../types/smartHome';

const STORAGE_KEY = 'smartnest3d_progress_v1';
const THEME_STORAGE_KEY = 'smartnest3d_theme_v1';

function loadTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function applyThemeToDocument(theme: 'light' | 'dark') {
  try {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore SSR/storage errors
  }
}

const DEFAULT_PROGRESS: ChallengeProgress = {
  completedLevels: [],
  bestScores: {},
  totalPoints: 0,
  unlockedAchievements: [],
  fuzzyAppliedCount: 0,
  gaAppliedCount: 0,
  appliancesToggledCount: 0,
};

function loadProgress(): ChallengeProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ChallengeProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      bestScores: parsed.bestScores ?? {},
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(progress: ChallengeProgress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export interface BaselineSnapshot {
  label: string;
  dailyEnergyKwh: number;
  grossDailyCost: number;
  netDailyCost: number;
  solarSharePercent: number;
  schedules: Record<string, number>;
}

interface SmartHomeStore {
  activeSection: NavSectionId;
  sidebarCollapsed: boolean;
  theme: 'light' | 'dark';
  setActiveSection: (section: NavSectionId) => void;
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;

  // 3D Viewport controls
  viewMode: 'cutaway' | 'exterior';
  focusedRoom: RoomId | 'overview';
  selectedApplianceId: string | null;
  selectedExteriorId: ExteriorSelection['id'] | null;
  showRoomLabels: boolean;
  showApplianceLabels: boolean;
  cameraResetCounter: number;

  setViewMode: (mode: 'cutaway' | 'exterior') => void;
  setFocusedRoom: (room: RoomId | 'overview') => void;
  selectAppliance: (id: string | null) => void;
  selectExterior: (id: ExteriorSelection['id'] | null) => void;
  toggleRoomLabels: () => void;
  toggleApplianceLabels: () => void;
  triggerCameraReset: () => void;

  // Core simulation state
  simHour: number;
  appliances: Appliance[];
  rooms: RoomEnvironmentState[];
  tariff: TariffConfig;
  solarBattery: SolarBatteryConfig;
  fuzzyInputs: FuzzyInputs;
  fuzzySyncedWithHome: boolean;

  // Baseline comparison snapshot (captured before Fuzzy / GA apply)
  baselineSnapshot: BaselineSnapshot;

  // GA state
  gaConfig: GAConfig;
  gaHistory: GAGenerationSnapshot[];
  lastAppliedGASchedule: Record<string, number> | null;
  lastFuzzyAppliedAt: number | null;

  // Challenge Mode state
  activeMissionLevel: number | null;
  missionFuzzyApplied: boolean;
  missionGAApplied: boolean;
  lastMissionEvaluation: ChallengeScoreBreakdown | null;
  progress: ChallengeProgress;
  toastMessage: string | null;
  clearToast: () => void;

  // Actions
  setSimHour: (hour: number) => void;
  toggleAppliance: (id: string) => void;
  updateAppliance: (id: string, patch: Partial<Appliance>) => void;
  updateRoomEnv: (roomId: RoomEnvironmentState['id'], patch: Partial<RoomEnvironmentState>) => void;
  setTariffPreset: (preset: Exclude<TariffConfig['presetName'], 'Custom'>) => void;
  updateTariff: (patch: Partial<TariffConfig>) => void;
  setWeatherPreset: (preset: SolarBatteryConfig['weatherPreset']) => void;
  updateSolarBattery: (patch: Partial<SolarBatteryConfig>) => void;
  updateFuzzyInputs: (patch: Partial<FuzzyInputs>) => void;
  syncFuzzyInputsFromHome: () => void;

  // Integrated Soft Computing actions
  applyFuzzyRecommendations: () => void;
  setGAConfig: (patch: Partial<GAConfig>) => void;
  setGAHistory: (history: GAGenerationSnapshot[]) => void;
  runQuickGAOptimization: () => GAGenerationSnapshot[];
  applyOptimizedSchedule: (genes: Record<string, number>) => void;
  runFullIntegratedPipeline: () => {
    beforeCost: number;
    afterCost: number;
    beforeKwh: number;
    afterKwh: number;
  };
  captureBaseline: (label?: string) => void;
  resetSimulation: () => void;

  // Challenge actions
  startMission: (level: number) => void;
  submitMissionCheck: () => ChallengeScoreBreakdown | null;
  resetChallengeProgress: () => void;
}

function buildInitialBaseline(): BaselineSnapshot {
  const sim = simulateDailyEnergy(INITIAL_APPLIANCES, INITIAL_TARIFF, INITIAL_SOLAR_BATTERY, 14);
  const schedules: Record<string, number> = {};
  for (const app of INITIAL_APPLIANCES) {
    if (app.isFlexible) schedules[app.id] = app.startHour;
  }
  return {
    label: 'Initial Manual State',
    dailyEnergyKwh: sim.totalDailyEnergyKwh,
    grossDailyCost: sim.grossDailyCost,
    netDailyCost: sim.netDailyCost,
    solarSharePercent: sim.solarSharePercent,
    schedules,
  };
}

function checkAchievements(
  progress: ChallengeProgress,
  summary: DailySimulationSummary
): ChallengeProgress {
  const unlocked = new Set(progress.unlockedAchievements);

  if (progress.appliancesToggledCount >= 3 || progress.completedLevels.includes(1)) {
    unlocked.add('energy-explorer');
  }
  if (progress.fuzzyAppliedCount >= 1) {
    unlocked.add('fuzzy-master');
  }
  if (progress.gaAppliedCount >= 1) {
    unlocked.add('schedule-optimizer');
  }
  if (summary.solarSharePercent >= 40 || progress.completedLevels.includes(5)) {
    unlocked.add('solar-saver');
  }
  if (
    progress.completedLevels.includes(6) &&
    (progress.bestScores[6]?.total ?? 0) >= 80
  ) {
    unlocked.add('green-champion');
  }

  const next: ChallengeProgress = {
    ...progress,
    unlockedAchievements: Array.from(unlocked),
  };
  saveProgress(next);
  return next;
}

export const useHomeStore = create<SmartHomeStore>((set, get) => ({
  activeSection: 'command-center',
  sidebarCollapsed: false,
  theme: loadTheme(),
  setActiveSection: (section) => set({ activeSection: section }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setTheme: (theme) => {
    applyThemeToDocument(theme);
    set({ theme });
  },
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      applyThemeToDocument(next);
      return { theme: next };
    }),

  viewMode: 'cutaway',
  focusedRoom: 'overview',
  selectedApplianceId: null,
  selectedExteriorId: null,
  showRoomLabels: true,
  showApplianceLabels: false,
  cameraResetCounter: 0,

  setViewMode: (mode) => set({ viewMode: mode }),
  setFocusedRoom: (room) =>
    set({
      focusedRoom: room,
      viewMode: room === 'exterior' ? 'exterior' : 'cutaway',
    }),
  selectAppliance: (id) => set({ selectedApplianceId: id, selectedExteriorId: null }),
  selectExterior: (id) => set({ selectedExteriorId: id, selectedApplianceId: null }),
  toggleRoomLabels: () => set((s) => ({ showRoomLabels: !s.showRoomLabels })),
  toggleApplianceLabels: () => set((s) => ({ showApplianceLabels: !s.showApplianceLabels })),
  triggerCameraReset: () =>
    set((s) => ({
      focusedRoom: 'overview',
      selectedApplianceId: null,
      selectedExteriorId: null,
      cameraResetCounter: s.cameraResetCounter + 1,
    })),

  simHour: 14,
  appliances: INITIAL_APPLIANCES.map((a) => ({ ...a })),
  rooms: INITIAL_ROOMS.map((r) => ({ ...r })),
  tariff: { ...INITIAL_TARIFF },
  solarBattery: { ...INITIAL_SOLAR_BATTERY },
  fuzzyInputs: {
    temperature: 30,
    occupancy: 3,
    tariff: getTariffForHour(14, INITIAL_TARIFF),
    solarAvailability: INITIAL_SOLAR_BATTERY.sunlightIntensity,
  },
  fuzzySyncedWithHome: true,

  baselineSnapshot: buildInitialBaseline(),

  gaConfig: { ...DEFAULT_GA_CONFIG },
  gaHistory: [],
  lastAppliedGASchedule: null,
  lastFuzzyAppliedAt: null,

  activeMissionLevel: null,
  missionFuzzyApplied: false,
  missionGAApplied: false,
  lastMissionEvaluation: null,
  progress: loadProgress(),
  toastMessage: null,
  clearToast: () => set({ toastMessage: null }),

  setSimHour: (hour) => {
    const safeHour = ((Math.floor(hour) % 24) + 24) % 24;
    set((s) => ({
      simHour: safeHour,
      fuzzyInputs: s.fuzzySyncedWithHome
        ? {
            ...s.fuzzyInputs,
            tariff: getTariffForHour(safeHour, s.tariff),
          }
        : s.fuzzyInputs,
    }));
  },

  toggleAppliance: (id) => {
    set((s) => {
      const appliances = s.appliances.map((a) =>
        a.id === id ? { ...a, isOn: !a.isOn } : a
      );
      const summary = simulateDailyEnergy(appliances, s.tariff, s.solarBattery, s.simHour);
      const nextProgress = checkAchievements(
        { ...s.progress, appliancesToggledCount: s.progress.appliancesToggledCount + 1 },
        summary
      );
      return { appliances, progress: nextProgress };
    });
  },

  updateAppliance: (id, patch) => {
    set((s) => {
      const appliances = s.appliances.map((a) => (a.id === id ? { ...a, ...patch } : a));
      const summary = simulateDailyEnergy(appliances, s.tariff, s.solarBattery, s.simHour);
      const nextProgress = checkAchievements(
        { ...s.progress, appliancesToggledCount: s.progress.appliancesToggledCount + 1 },
        summary
      );
      return { appliances, progress: nextProgress };
    });
  },

  updateRoomEnv: (roomId, patch) => {
    set((s) => {
      const rooms = s.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r));
      const lr = rooms.find((r) => r.id === 'living-room');
      return {
        rooms,
        fuzzyInputs:
          roomId === 'living-room' && lr
            ? {
                ...s.fuzzyInputs,
                temperature: lr.temperatureC,
                occupancy: lr.occupancy,
              }
            : s.fuzzyInputs,
      };
    });
  },

  setTariffPreset: (preset) => {
    const nextTariff = { ...TARIFF_PRESETS[preset] };
    set((s) => ({
      tariff: nextTariff,
      fuzzyInputs: {
        ...s.fuzzyInputs,
        tariff: getTariffForHour(s.simHour, nextTariff),
      },
    }));
  },

  updateTariff: (patch) => {
    set((s) => {
      const nextTariff: TariffConfig = {
        ...s.tariff,
        ...patch,
        presetName: 'Custom',
      };
      return {
        tariff: nextTariff,
        fuzzyInputs: {
          ...s.fuzzyInputs,
          tariff: getTariffForHour(s.simHour, nextTariff),
        },
      };
    });
  },

  setWeatherPreset: (preset) => {
    const intensity = WEATHER_PRESETS[preset].sunlightIntensity;
    set((s) => ({
      solarBattery: {
        ...s.solarBattery,
        weatherPreset: preset,
        sunlightIntensity: intensity,
      },
      fuzzyInputs: {
        ...s.fuzzyInputs,
        solarAvailability: intensity,
      },
    }));
  },

  updateSolarBattery: (patch) => {
    set((s) => {
      const next = { ...s.solarBattery, ...patch };
      const summary = simulateDailyEnergy(s.appliances, s.tariff, next, s.simHour);
      const nextProgress = checkAchievements(s.progress, summary);
      return {
        solarBattery: next,
        fuzzyInputs:
          patch.sunlightIntensity !== undefined
            ? { ...s.fuzzyInputs, solarAvailability: patch.sunlightIntensity }
            : s.fuzzyInputs,
        progress: nextProgress,
      };
    });
  },

  updateFuzzyInputs: (patch) => {
    set((s) => {
      const nextInputs = { ...s.fuzzyInputs, ...patch };
      // Also reflect living-room temperature/occupancy changes into home state for live linkage
      const rooms = s.rooms.map((r) =>
        r.id === 'living-room'
          ? {
              ...r,
              temperatureC: patch.temperature !== undefined ? patch.temperature : r.temperatureC,
              occupancy: patch.occupancy !== undefined ? patch.occupancy : r.occupancy,
            }
          : r
      );
      const solarBattery =
        patch.solarAvailability !== undefined
          ? { ...s.solarBattery, sunlightIntensity: patch.solarAvailability }
          : s.solarBattery;
      return {
        fuzzyInputs: nextInputs,
        fuzzySyncedWithHome: false,
        rooms,
        solarBattery,
      };
    });
  },

  syncFuzzyInputsFromHome: () => {
    set((s) => {
      const lr = s.rooms.find((r) => r.id === 'living-room');
      return {
        fuzzySyncedWithHome: true,
        fuzzyInputs: {
          temperature: lr?.temperatureC ?? 28,
          occupancy: lr?.occupancy ?? 2,
          tariff: getTariffForHour(s.simHour, s.tariff),
          solarAvailability: s.solarBattery.sunlightIntensity,
        },
      };
    });
  },

  captureBaseline: (label = 'Manual Baseline') => {
    const s = get();
    const sim = simulateDailyEnergy(s.appliances, s.tariff, s.solarBattery, s.simHour);
    const schedules: Record<string, number> = {};
    for (const app of s.appliances) {
      if (app.isFlexible) schedules[app.id] = app.startHour;
    }
    set({
      baselineSnapshot: {
        label,
        dailyEnergyKwh: sim.totalDailyEnergyKwh,
        grossDailyCost: sim.grossDailyCost,
        netDailyCost: sim.netDailyCost,
        solarSharePercent: sim.solarSharePercent,
        schedules,
      },
    });
  },

  applyFuzzyRecommendations: () => {
    const s = get();
    const result = evaluateMamdaniFuzzy(s.fuzzyInputs, s.appliances, s.rooms);
    const recMap = new Map(result.recommendations.map((r) => [r.applianceId, r]));

    const nextAppliances = s.appliances.map((app) => {
      const rec = recMap.get(app.id);
      if (!rec) return app;
      if (app.isFlexible) {
        // Fuzzy sets priority; GA controls exact time slots
        return app;
      }
      return {
        ...app,
        isOn: rec.suggestedOn,
        level: app.supportsLevel ? rec.suggestedLevel : app.level,
      };
    });

    const summary = simulateDailyEnergy(nextAppliances, s.tariff, s.solarBattery, s.simHour);
    const nextProgress = checkAchievements(
      { ...s.progress, fuzzyAppliedCount: s.progress.fuzzyAppliedCount + 1 },
      summary
    );

    set({
      appliances: nextAppliances,
      lastFuzzyAppliedAt: Date.now(),
      missionFuzzyApplied: true,
      progress: nextProgress,
      toastMessage: `Applied Mamdani Fuzzy Logic recommendations — Live power is now ${summary.instantaneousPowerW.toFixed(0)} W (₹${summary.netDailyCost.toFixed(2)}/day).`,
    });
  },

  setGAConfig: (patch) => set((s) => ({ gaConfig: { ...s.gaConfig, ...patch } })),
  setGAHistory: (history) => set({ gaHistory: history }),

  runQuickGAOptimization: () => {
    const s = get();
    const history = runCompleteGA(s.appliances, s.tariff, s.solarBattery, s.gaConfig);
    set({ gaHistory: history });
    return history;
  },

  applyOptimizedSchedule: (genes) => {
    const s = get();
    const nextAppliances = s.appliances.map((app) =>
      genes[app.id] !== undefined ? { ...app, isOn: true, startHour: genes[app.id] } : app
    );
    const summary = simulateDailyEnergy(nextAppliances, s.tariff, s.solarBattery, s.simHour);
    const nextProgress = checkAchievements(
      { ...s.progress, gaAppliedCount: s.progress.gaAppliedCount + 1 },
      summary
    );

    set({
      appliances: nextAppliances,
      lastAppliedGASchedule: { ...genes },
      missionGAApplied: true,
      progress: nextProgress,
      toastMessage: `Applied Genetic Algorithm schedule — Net daily cost updated to ₹${summary.netDailyCost.toFixed(2)} (${summary.solarSharePercent}% solar share).`,
    });
  },

  runFullIntegratedPipeline: () => {
    const s = get();
    const beforeSim = simulateDailyEnergy(s.appliances, s.tariff, s.solarBattery, s.simHour);
    const beforeSchedules: Record<string, number> = {};
    for (const app of s.appliances) {
      if (app.isFlexible) beforeSchedules[app.id] = app.startHour;
    }

    // Step 1: Capture baseline
    const baselineSnapshot: BaselineSnapshot = {
      label: 'Before Integrated Optimization',
      dailyEnergyKwh: beforeSim.totalDailyEnergyKwh,
      grossDailyCost: beforeSim.grossDailyCost,
      netDailyCost: beforeSim.netDailyCost,
      solarSharePercent: beforeSim.solarSharePercent,
      schedules: beforeSchedules,
    };

    // Step 2: Run & apply Mamdani Fuzzy Logic for real-time room loads
    const fuzzyResult = evaluateMamdaniFuzzy(s.fuzzyInputs, s.appliances, s.rooms);
    const recMap = new Map(fuzzyResult.recommendations.map((r) => [r.applianceId, r]));
    const afterFuzzyApps = s.appliances.map((app) => {
      const rec = recMap.get(app.id);
      if (!rec || app.isFlexible) return app;
      return {
        ...app,
        isOn: rec.suggestedOn,
        level: app.supportsLevel ? rec.suggestedLevel : app.level,
      };
    });

    // Step 3: Run & apply Genetic Algorithm for 24h flexible appliance schedules
    const history = runCompleteGA(afterFuzzyApps, s.tariff, s.solarBattery, s.gaConfig);
    const bestGenes = history[history.length - 1].bestChromosome.genes;

    const finalApps = afterFuzzyApps.map((app) =>
      bestGenes[app.id] !== undefined ? { ...app, isOn: true, startHour: bestGenes[app.id] } : app
    );

    const afterSim = simulateDailyEnergy(finalApps, s.tariff, s.solarBattery, s.simHour);
    const nextProgress = checkAchievements(
      {
        ...s.progress,
        fuzzyAppliedCount: s.progress.fuzzyAppliedCount + 1,
        gaAppliedCount: s.progress.gaAppliedCount + 1,
      },
      afterSim
    );

    set({
      baselineSnapshot,
      appliances: finalApps,
      gaHistory: history,
      lastAppliedGASchedule: { ...bestGenes },
      lastFuzzyAppliedAt: Date.now(),
      missionFuzzyApplied: true,
      missionGAApplied: true,
      progress: nextProgress,
      toastMessage: `Integrated FL + GA complete: Daily cost reduced from ₹${beforeSim.netDailyCost.toFixed(2)} to ₹${afterSim.netDailyCost.toFixed(2)}.`,
    });

    return {
      beforeCost: beforeSim.netDailyCost,
      afterCost: afterSim.netDailyCost,
      beforeKwh: beforeSim.totalDailyEnergyKwh,
      afterKwh: afterSim.totalDailyEnergyKwh,
    };
  },

  resetSimulation: () => {
    const appliances = INITIAL_APPLIANCES.map((a) => ({ ...a }));
    const rooms = INITIAL_ROOMS.map((r) => ({ ...r }));
    const tariff = { ...INITIAL_TARIFF };
    const solarBattery = { ...INITIAL_SOLAR_BATTERY };
    set({
      simHour: 14,
      appliances,
      rooms,
      tariff,
      solarBattery,
      fuzzyInputs: {
        temperature: 30,
        occupancy: 3,
        tariff: getTariffForHour(14, tariff),
        solarAvailability: solarBattery.sunlightIntensity,
      },
      fuzzySyncedWithHome: true,
      baselineSnapshot: buildInitialBaseline(),
      gaHistory: [],
      lastAppliedGASchedule: null,
      lastFuzzyAppliedAt: null,
      activeMissionLevel: null,
      missionFuzzyApplied: false,
      missionGAApplied: false,
      lastMissionEvaluation: null,
      toastMessage: 'Simulation reset to documented initial defaults.',
    });
  },

  startMission: (level) => {
    const mission = CHALLENGE_MISSIONS.find((m) => m.level === level);
    if (!mission) return;

    const nextRooms = INITIAL_ROOMS.map((r) => {
      const ov = mission.setup.rooms[r.id];
      return ov ? { ...r, ...ov } : { ...r };
    });

    const nextTariff: TariffConfig = {
      ...INITIAL_TARIFF,
      ...(mission.setup.tariff ?? {}),
    };

    const nextSolar: SolarBatteryConfig = {
      ...INITIAL_SOLAR_BATTERY,
      ...(mission.setup.solar ?? {}),
    };

    const nextAppliances = INITIAL_APPLIANCES.map((a) => {
      const ov = mission.setup.applianceOverrides?.[a.id];
      return ov ? { ...a, ...ov } : { ...a };
    });

    const lr = nextRooms.find((r) => r.id === 'living-room');
    const baselineSim = simulateDailyEnergy(
      nextAppliances,
      nextTariff,
      nextSolar,
      mission.setup.simHour
    );
    const schedules: Record<string, number> = {};
    for (const app of nextAppliances) {
      if (app.isFlexible) schedules[app.id] = app.startHour;
    }

    set({
      simHour: mission.setup.simHour,
      rooms: nextRooms,
      tariff: nextTariff,
      solarBattery: nextSolar,
      appliances: nextAppliances,
      fuzzyInputs: {
        temperature: lr?.temperatureC ?? 28,
        occupancy: lr?.occupancy ?? 0,
        tariff: getTariffForHour(mission.setup.simHour, nextTariff),
        solarAvailability: nextSolar.sunlightIntensity,
      },
      fuzzySyncedWithHome: true,
      baselineSnapshot: {
        label: `Level ${level} Starting State`,
        dailyEnergyKwh: baselineSim.totalDailyEnergyKwh,
        grossDailyCost: baselineSim.grossDailyCost,
        netDailyCost: baselineSim.netDailyCost,
        solarSharePercent: baselineSim.solarSharePercent,
        schedules,
      },
      gaHistory: [],
      activeMissionLevel: level,
      missionFuzzyApplied: false,
      missionGAApplied: false,
      lastMissionEvaluation: null,
      toastMessage: `Loaded ${mission.title} scenario into the 3D Smart Home.`,
    });
  },

  submitMissionCheck: () => {
    const s = get();
    if (s.activeMissionLevel === null) return null;
    const mission = CHALLENGE_MISSIONS.find((m) => m.level === s.activeMissionLevel);
    if (!mission) return null;

    const summary = simulateDailyEnergy(s.appliances, s.tariff, s.solarBattery, s.simHour);
    const evalResult = evaluateChallengeMission(
      mission,
      s.appliances,
      s.rooms,
      summary,
      s.missionFuzzyApplied,
      s.missionGAApplied
    );

    let nextProgress = { ...s.progress };
    if (evalResult.passed) {
      const completedSet = new Set(nextProgress.completedLevels);
      completedSet.add(mission.level);
      const prevBest = nextProgress.bestScores[mission.level]?.total ?? 0;
      const bestScores = {
        ...nextProgress.bestScores,
        [mission.level]: evalResult.total >= prevBest ? evalResult : nextProgress.bestScores[mission.level],
      };
      const totalPoints = Object.values(bestScores).reduce((sum, b) => sum + b.total, 0);
      nextProgress = checkAchievements(
        {
          ...nextProgress,
          completedLevels: Array.from(completedSet).sort((a, b) => a - b),
          bestScores,
          totalPoints,
        },
        summary
      );
    }

    set({
      lastMissionEvaluation: evalResult,
      progress: nextProgress,
      toastMessage: evalResult.passed
        ? `Mission Passed! Scored ${evalResult.total}/100 (${evalResult.stars} stars).`
        : `Mission not yet complete (${evalResult.total}/100). Review feedback below.`,
    });

    return evalResult;
  },

  resetChallengeProgress: () => {
    saveProgress(DEFAULT_PROGRESS);
    set({
      progress: { ...DEFAULT_PROGRESS },
      activeMissionLevel: null,
      lastMissionEvaluation: null,
      toastMessage: 'Challenge progress and achievements cleared.',
    });
  },
}));
