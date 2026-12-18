import {
  Appliance,
  DailySimulationSummary,
  HourlyEnergyPoint,
  SolarBatteryConfig,
  TariffConfig,
} from '../types/smartHome';
import { computeSimulatedSolarKw, resolveHourlyEnergyBalance } from './solarBatteryModel';
import { formatHourLabel, getTariffForHour, getTariffTierForHour } from './tariffModel';

/**
 * Effective instantaneous electrical power draw (Watts) for a single appliance.
 */
export function getAppliancePowerW(appliance: Appliance): number {
  if (!appliance.isOn) return 0;
  const levelFactor = appliance.supportsLevel ? Math.max(0.2, Math.min(1, appliance.level)) : 1;
  return appliance.ratedPowerW * levelFactor * appliance.dutyCycle;
}

/**
 * Exact formula: Energy (kWh) = Power (W) × Operating Time (hours) / 1000
 */
export function getApplianceDailyKwh(appliance: Appliance): number {
  const powerW = getAppliancePowerW(appliance);
  return (powerW * appliance.durationHours) / 1000;
}

/**
 * Checks whether an appliance is scheduled to operate during a given hour (0-23).
 */
export function isApplianceActiveAtHour(appliance: Appliance, hour: number): boolean {
  if (!appliance.isOn || appliance.durationHours <= 0) return false;
  if (appliance.durationHours >= 24) return true;
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const start = ((Math.floor(appliance.startHour) % 24) + 24) % 24;
  const dur = Math.ceil(appliance.durationHours);
  for (let offset = 0; offset < dur; offset++) {
    if ((start + offset) % 24 === h) return true;
  }
  return false;
}

/**
 * Computes exact electricity cost of a single appliance over its scheduled hours using ToU tariffs.
 */
export function getApplianceDailyCost(appliance: Appliance, tariff: TariffConfig): number {
  if (!appliance.isOn || appliance.durationHours <= 0) return 0;
  const powerKw = getAppliancePowerW(appliance) / 1000;
  if (appliance.durationHours >= 24) {
    let total = 0;
    for (let h = 0; h < 24; h++) {
      total += powerKw * getTariffForHour(h, tariff);
    }
    return total;
  }
  const fullHours = Math.floor(appliance.durationHours);
  const fractional = appliance.durationHours - fullHours;
  let cost = 0;
  for (let i = 0; i < fullHours; i++) {
    const h = (appliance.startHour + i) % 24;
    cost += powerKw * getTariffForHour(h, tariff);
  }
  if (fractional > 0) {
    const h = (appliance.startHour + fullHours) % 24;
    cost += powerKw * fractional * getTariffForHour(h, tariff);
  }
  return cost;
}

/**
 * Runs a complete 24-hour deterministic energy, cost, solar, and battery simulation.
 */
export function simulateDailyEnergy(
  appliances: Appliance[],
  tariff: TariffConfig,
  solarBattery: SolarBatteryConfig,
  currentHour: number,
  scheduleOverrides?: Record<string, number>
): DailySimulationSummary {
  const effectiveAppliances = scheduleOverrides
    ? appliances.map((a) =>
        scheduleOverrides[a.id] !== undefined ? { ...a, startHour: scheduleOverrides[a.id] } : a
      )
    : appliances;

  // Instantaneous power reflects appliances currently toggled ON right now in the 3D house
  const instantaneousPowerW = effectiveAppliances.reduce(
    (sum, a) => sum + getAppliancePowerW(a),
    0
  );

  let batteryKwh = (solarBattery.batterySocPercent / 100) * solarBattery.batteryCapacityKwh;
  const hourly: HourlyEnergyPoint[] = [];

  let totalDailyEnergyKwh = 0;
  let grossDailyCost = 0;
  let netDailyCost = 0;
  let solarGeneratedKwh = 0;
  let solarSelfConsumedKwh = 0;
  let solarToBatteryKwh = 0;
  let remainingSolarKwh = 0;
  let batteryDischargedKwh = 0;
  let gridImportKwh = 0;
  let maxConservationError = 0;

  for (let h = 0; h < 24; h++) {
    let loadKw = 0;
    const activeFlexibleIds: string[] = [];

    for (const app of effectiveAppliances) {
      if (isApplianceActiveAtHour(app, h)) {
        const powerKw = getAppliancePowerW(app) / 1000;
        loadKw += powerKw;
        if (app.isFlexible) {
          activeFlexibleIds.push(app.id);
        }
      }
    }

    const solarKw = computeSimulatedSolarKw(h, solarBattery);
    const rate = getTariffForHour(h, tariff);
    const tier = getTariffTierForHour(h);

    const balance = resolveHourlyEnergyBalance(loadKw, solarKw, batteryKwh, solarBattery);
    batteryKwh = balance.nextBatteryKwh;

    const grossCost = loadKw * rate;
    const netCost = balance.gridToLoadKw * rate;

    totalDailyEnergyKwh += loadKw;
    grossDailyCost += grossCost;
    netDailyCost += netCost;
    solarGeneratedKwh += solarKw;
    solarSelfConsumedKwh += balance.solarToLoadKw;
    solarToBatteryKwh += balance.solarToBatteryKw;
    remainingSolarKwh += balance.remainingSolarKw;
    batteryDischargedKwh += balance.batteryToLoadKw;
    gridImportKwh += balance.gridToLoadKw;
    maxConservationError = Math.max(maxConservationError, balance.conservationErrorKw);

    hourly.push({
      hour: h,
      label: formatHourLabel(h),
      tariff: rate,
      tariffTier: tier,
      loadKw: Number(loadKw.toFixed(3)),
      solarKw: Number(solarKw.toFixed(3)),
      solarToLoadKw: Number(balance.solarToLoadKw.toFixed(3)),
      solarToBatteryKw: Number(balance.solarToBatteryKw.toFixed(3)),
      remainingSolarKw: Number(balance.remainingSolarKw.toFixed(3)),
      batteryToLoadKw: Number(balance.batteryToLoadKw.toFixed(3)),
      gridToLoadKw: Number(balance.gridToLoadKw.toFixed(3)),
      batterySocEnd: Number(balance.nextBatterySocPercent.toFixed(1)),
      grossCost: Number(grossCost.toFixed(4)),
      netCost: Number(netCost.toFixed(4)),
      activeFlexibleIds,
    });
  }

  const breakdownRaw = effectiveAppliances.map((app) => {
    const currentPowerW = getAppliancePowerW(app);
    const dailyKwh = getApplianceDailyKwh(app);
    const dailyCost = getApplianceDailyCost(app, tariff);
    return {
      id: app.id,
      name: app.name,
      shortName: app.shortName,
      roomId: app.roomId,
      isOn: app.isOn,
      currentPowerW: Number(currentPowerW.toFixed(1)),
      dailyKwh: Number(dailyKwh.toFixed(3)),
      dailyCost: Number(dailyCost.toFixed(3)),
      sharePercent: 0,
      startHour: app.startHour,
      durationHours: app.durationHours,
      isFlexible: app.isFlexible,
    };
  });

  const sumAppKwh = breakdownRaw.reduce((acc, item) => acc + item.dailyKwh, 0);
  const applianceBreakdown = breakdownRaw
    .map((item) => ({
      ...item,
      sharePercent: sumAppKwh > 0 ? Number(((item.dailyKwh / sumAppKwh) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.dailyKwh - a.dailyKwh);

  const highestConsumer =
    applianceBreakdown.length > 0 && applianceBreakdown[0].dailyKwh > 0
      ? {
          id: applianceBreakdown[0].id,
          name: applianceBreakdown[0].name,
          roomId: applianceBreakdown[0].roomId,
          dailyKwh: applianceBreakdown[0].dailyKwh,
          dailyCost: applianceBreakdown[0].dailyCost,
          currentPowerW: applianceBreakdown[0].currentPowerW,
        }
      : null;

  const cleanEnergySupplied = solarSelfConsumedKwh + batteryDischargedKwh;
  const solarSharePercent =
    totalDailyEnergyKwh > 0
      ? Math.min(100, Number(((cleanEnergySupplied / totalDailyEnergyKwh) * 100).toFixed(1)))
      : 0;

  // Also compute live instantaneous flow for currentHour based on currently ON instantaneous load
  const safeHour = ((Math.floor(currentHour) % 24) + 24) % 24;
  const liveSolarKw = computeSimulatedSolarKw(safeHour, solarBattery);
  const liveLoadKw = instantaneousPowerW / 1000;
  const liveBatteryKwh = (solarBattery.batterySocPercent / 100) * solarBattery.batteryCapacityKwh;
  const liveBalance = resolveHourlyEnergyBalance(liveLoadKw, liveSolarKw, liveBatteryKwh, solarBattery);
  const liveRate = getTariffForHour(safeHour, tariff);

  const currentHourFlow: HourlyEnergyPoint = {
    hour: safeHour,
    label: formatHourLabel(safeHour),
    tariff: liveRate,
    tariffTier: getTariffTierForHour(safeHour),
    loadKw: Number(liveLoadKw.toFixed(3)),
    solarKw: Number(liveSolarKw.toFixed(3)),
    solarToLoadKw: Number(liveBalance.solarToLoadKw.toFixed(3)),
    solarToBatteryKw: Number(liveBalance.solarToBatteryKw.toFixed(3)),
    remainingSolarKw: Number(liveBalance.remainingSolarKw.toFixed(3)),
    batteryToLoadKw: Number(liveBalance.batteryToLoadKw.toFixed(3)),
    gridToLoadKw: Number(liveBalance.gridToLoadKw.toFixed(3)),
    batterySocEnd: Number(liveBalance.nextBatterySocPercent.toFixed(1)),
    grossCost: Number((liveLoadKw * liveRate).toFixed(4)),
    netCost: Number((liveBalance.gridToLoadKw * liveRate).toFixed(4)),
    activeFlexibleIds: hourly[safeHour]?.activeFlexibleIds ?? [],
  };

  return {
    instantaneousPowerW: Number(instantaneousPowerW.toFixed(1)),
    instantaneousPowerKw: Number((instantaneousPowerW / 1000).toFixed(3)),
    totalDailyEnergyKwh: Number(totalDailyEnergyKwh.toFixed(2)),
    grossDailyCost: Number(grossDailyCost.toFixed(2)),
    netDailyCost: Number(netDailyCost.toFixed(2)),
    solarGeneratedKwh: Number(solarGeneratedKwh.toFixed(2)),
    solarSelfConsumedKwh: Number(solarSelfConsumedKwh.toFixed(2)),
    solarToBatteryKwh: Number(solarToBatteryKwh.toFixed(2)),
    remainingSolarKwh: Number(remainingSolarKwh.toFixed(2)),
    batteryDischargedKwh: Number(batteryDischargedKwh.toFixed(2)),
    gridImportKwh: Number(gridImportKwh.toFixed(2)),
    solarSharePercent,
    highestConsumer,
    applianceBreakdown,
    hourly,
    currentHourFlow,
    conservationErrorKw: Math.max(maxConservationError, liveBalance.conservationErrorKw),
  };
}
