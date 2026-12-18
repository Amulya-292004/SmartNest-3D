import { SolarBatteryConfig } from '../types/smartHome';

export const WEATHER_PRESETS: Record<
  SolarBatteryConfig['weatherPreset'],
  { sunlightIntensity: number; description: string }
> = {
  'Clear Sky': {
    sunlightIntensity: 88,
    description: 'Strong direct solar irradiance peaking near solar noon (12:00–13:00).',
  },
  'Partly Cloudy': {
    sunlightIntensity: 56,
    description: 'Intermittent cloud cover reducing rooftop PV output to moderate levels.',
  },
  Overcast: {
    sunlightIntensity: 24,
    description: 'Diffuse sky radiation only; battery and grid cover most demand.',
  },
  Night: {
    sunlightIntensity: 0,
    description: 'No solar irradiance; household relies on battery storage and utility grid.',
  },
};

/**
 * Simulated hourly rooftop solar PV output (kW) using a bell-shaped solar elevation model
 * between 06:00 and 18:00 local time. Clearly labeled as a simulated educational model.
 */
export function computeSimulatedSolarKw(
  hour: number,
  config: SolarBatteryConfig
): number {
  const h = ((hour % 24) + 24) % 24;
  if (h < 6 || h > 18 || config.sunlightIntensity <= 0) {
    return 0;
  }
  const normalizedDayAngle = ((h - 6) / 12) * Math.PI;
  const solarCurve = Math.pow(Math.max(0, Math.sin(normalizedDayAngle)), 1.35);
  const irradianceFactor = Math.max(0, Math.min(1, config.sunlightIntensity / 100));
  return Number((config.panelPeakKw * irradianceFactor * solarCurve).toFixed(4));
}

export interface HourlyPowerBalance {
  solarToLoadKw: number;
  solarToBatteryKw: number;
  remainingSolarKw: number;
  batteryToLoadKw: number;
  gridToLoadKw: number;
  nextBatteryKwh: number;
  nextBatterySocPercent: number;
  conservationErrorKw: number;
}

/**
 * Computes physics-consistent 1-hour energy balance with strict energy conservation,
 * battery capacity bounds, C-rate charge/discharge limits, and conversion efficiency.
 */
export function resolveHourlyEnergyBalance(
  loadKw: number,
  solarKw: number,
  currentBatteryKwh: number,
  config: SolarBatteryConfig
): HourlyPowerBalance {
  const safeLoad = Math.max(0, loadKw);
  const safeSolar = Math.max(0, solarKw);
  const minBatteryKwh = (config.minSocPercent / 100) * config.batteryCapacityKwh;
  const clampedBatteryKwh = Math.max(minBatteryKwh, Math.min(config.batteryCapacityKwh, currentBatteryKwh));
  const eff = Math.max(0.5, Math.min(1, config.efficiency));

  // 1. Direct solar to household appliances
  const solarToLoadKw = Math.min(safeSolar, safeLoad);
  const excessSolarKw = Math.max(0, safeSolar - solarToLoadKw);
  const unmetLoadKw = Math.max(0, safeLoad - solarToLoadKw);

  let nextBatteryKwh = clampedBatteryKwh;
  let solarToBatteryKw = 0;
  let remainingSolarKw = 0;
  let batteryToLoadKw = 0;
  let gridToLoadKw = 0;

  if (excessSolarKw > 0) {
    // Charge battery from surplus solar respecting headroom, charge rate, and efficiency
    const headroomKwh = Math.max(0, config.batteryCapacityKwh - nextBatteryKwh);
    const maxInputForHeadroom = headroomKwh / eff;
    solarToBatteryKw = Math.min(excessSolarKw, config.maxChargeKw, maxInputForHeadroom);
    nextBatteryKwh = Math.min(config.batteryCapacityKwh, nextBatteryKwh + solarToBatteryKw * eff);
    remainingSolarKw = Math.max(0, excessSolarKw - solarToBatteryKw);
  }

  if (unmetLoadKw > 0) {
    // Discharge battery to meet remaining load respecting usable energy, discharge rate, and efficiency
    const usableKwh = Math.max(0, nextBatteryKwh - minBatteryKwh);
    const maxDeliverableKw = Math.min(config.maxDischargeKw, usableKwh * eff);
    batteryToLoadKw = Math.min(unmetLoadKw, maxDeliverableKw);
    nextBatteryKwh = Math.max(minBatteryKwh, nextBatteryKwh - batteryToLoadKw / eff);
    gridToLoadKw = Math.max(0, unmetLoadKw - batteryToLoadKw);
  }

  const loadBalanceError = Math.abs(solarToLoadKw + batteryToLoadKw + gridToLoadKw - safeLoad);
  const solarBalanceError = Math.abs(solarToLoadKw + solarToBatteryKw + remainingSolarKw - safeSolar);
  const conservationErrorKw = Math.max(loadBalanceError, solarBalanceError);

  return {
    solarToLoadKw,
    solarToBatteryKw,
    remainingSolarKw,
    batteryToLoadKw,
    gridToLoadKw,
    nextBatteryKwh,
    nextBatterySocPercent: (nextBatteryKwh / config.batteryCapacityKwh) * 100,
    conservationErrorKw,
  };
}
