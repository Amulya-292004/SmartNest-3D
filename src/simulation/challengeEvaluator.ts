import { ChallengeMission } from '../data/challenges';
import {
  Appliance,
  ChallengeScoreBreakdown,
  DailySimulationSummary,
  RoomEnvironmentState,
} from '../types/smartHome';
import { getTariffTierForHour } from './tariffModel';

/**
 * Evaluates a Challenge Mode mission from actual live simulation metrics.
 * Rubric (100 points total):
 * - Energy efficiency: 25 pts
 * - Staying within budget: 25 pts
 * - Maintaining comfort: 25 pts
 * - Successful optimization (Fuzzy / GA / Solar): 15 pts
 * - Mission completion: 10 pts
 */
export function evaluateChallengeMission(
  mission: ChallengeMission,
  appliances: Appliance[],
  rooms: RoomEnvironmentState[],
  summary: DailySimulationSummary,
  fuzzyAppliedInMission: boolean,
  gaAppliedInMission: boolean
): ChallengeScoreBreakdown {
  const feedback: string[] = [];

  // 1. Energy efficiency (25 pts)
  const energyRatio = summary.totalDailyEnergyKwh / Math.max(1, mission.maxDailyEnergyKwh);
  let energyEfficiency = 0;
  if (summary.totalDailyEnergyKwh <= mission.maxDailyEnergyKwh) {
    energyEfficiency = 25;
    feedback.push(
      `Energy target met (${summary.totalDailyEnergyKwh.toFixed(1)} / ${mission.maxDailyEnergyKwh.toFixed(1)} kWh).`
    );
  } else {
    energyEfficiency = Math.max(0, Math.round(25 * (1 - (energyRatio - 1) * 1.4)));
    feedback.push(
      `Reduce daily energy below ${mission.maxDailyEnergyKwh.toFixed(1)} kWh (currently ${summary.totalDailyEnergyKwh.toFixed(1)} kWh).`
    );
  }

  // 2. Budget compliance (25 pts)
  let budgetCompliance = 0;
  if (summary.netDailyCost <= mission.dailyBudgetInr) {
    budgetCompliance = 25;
    feedback.push(
      `Within daily budget (₹${summary.netDailyCost.toFixed(2)} ≤ ₹${mission.dailyBudgetInr.toFixed(2)}).`
    );
  } else {
    const overRatio =
      (summary.netDailyCost - mission.dailyBudgetInr) /
      Math.max(20, mission.dailyBudgetInr);
    budgetCompliance = Math.max(0, Math.round(25 * (1 - overRatio * 1.5)));
    feedback.push(
      `Daily net cost (₹${summary.netDailyCost.toFixed(2)}) exceeds budget (₹${mission.dailyBudgetInr.toFixed(2)}).`
    );
  }

  // 3. Comfort & constraint compliance (25 pts)
  let comfortMaintained = 25;
  const fridge = appliances.find((a) => a.id === 'kt-fridge');
  if (fridge && !fridge.isOn) {
    comfortMaintained -= 12;
    feedback.push('Constraint violated: Essential Refrigerator was turned OFF.');
  }

  const livingRoom = rooms.find((r) => r.id === 'living-room');
  const lrAc = appliances.find((a) => a.id === 'lr-ac');
  const lrFan = appliances.find((a) => a.id === 'lr-fan');
  if (livingRoom && livingRoom.occupancy > 0 && livingRoom.temperatureC >= 29) {
    const hasCooling = Boolean((lrAc && lrAc.isOn) || (lrFan && lrFan.isOn));
    if (!hasCooling) {
      comfortMaintained -= 13;
      feedback.push(
        `Comfort penalty: Living Room is ${livingRoom.temperatureC}°C with ${livingRoom.occupancy} occupants and no cooling/fan active.`
      );
    }
  }

  // Empty room waste check (Level 3)
  let emptyRoomPassed = true;
  if (mission.emptyRoomCheck) {
    const emptyRoomIds = new Set(rooms.filter((r) => r.occupancy === 0).map((r) => r.id));
    const wastedLoads = appliances.filter(
      (a) =>
        !a.isEssential &&
        !a.isFlexible &&
        emptyRoomIds.has(a.roomId) &&
        a.isOn
    );
    if (wastedLoads.length > 0) {
      emptyRoomPassed = false;
      comfortMaintained = Math.max(0, comfortMaintained - Math.min(15, wastedLoads.length * 4));
      feedback.push(
        `${wastedLoads.length} appliance(s) still ON in empty rooms (${wastedLoads.map((a) => a.shortName).slice(0, 3).join(', ')}).`
      );
    } else {
      feedback.push('All non-essential appliances in empty rooms are cleanly switched OFF.');
    }
  }

  // Peak shift check (Levels 4 & 6)
  let peakShiftPassed = true;
  if (mission.peakShiftCheck) {
    const flexibleApps = appliances.filter((a) => a.isFlexible);
    const anyOff = flexibleApps.some((a) => !a.isOn);
    if (anyOff) {
      peakShiftPassed = false;
      comfortMaintained = Math.max(0, comfortMaintained - 10);
      feedback.push('Keep flexible appliances enabled so they are genuinely scheduled rather than disabled.');
    }
    const peakConflicts = flexibleApps.filter((a) => {
      if (!a.isOn) return false;
      for (let i = 0; i < Math.ceil(a.durationHours); i++) {
        if (getTariffTierForHour((a.startHour + i) % 24) === 'Peak') return true;
      }
      return false;
    });
    if (peakConflicts.length > 0) {
      peakShiftPassed = false;
      feedback.push(
        `${peakConflicts.map((a) => a.shortName).join(', ')} still overlap Peak hours (17:00–21:59).`
      );
    } else if (!anyOff) {
      feedback.push('All flexible appliances are cleanly scheduled outside Peak tariff hours.');
    }
  }

  // Solar share check (Levels 5 & 6)
  let solarPassed = true;
  if (mission.minSolarSharePercent !== undefined) {
    if (summary.solarSharePercent < mission.minSolarSharePercent) {
      solarPassed = false;
      feedback.push(
        `Solar share is ${summary.solarSharePercent}% — target is at least ${mission.minSolarSharePercent}%.`
      );
    } else {
      feedback.push(
        `Solar & battery self-consumption reached ${summary.solarSharePercent}% (target ≥ ${mission.minSolarSharePercent}%).`
      );
    }
  }

  comfortMaintained = Math.max(0, Math.min(25, comfortMaintained));

  // 4. Optimization bonus (15 pts)
  let optimizationBonus = 0;
  if (!mission.requiresFuzzy && !mission.requiresGA) {
    optimizationBonus =
      summary.netDailyCost <= mission.dailyBudgetInr &&
      summary.totalDailyEnergyKwh <= mission.maxDailyEnergyKwh
        ? 15
        : fuzzyAppliedInMission || gaAppliedInMission
          ? 10
          : 5;
  } else if (mission.requiresFuzzy && mission.requiresGA) {
    if (fuzzyAppliedInMission) optimizationBonus += 7;
    else feedback.push('Apply Mamdani Fuzzy Logic recommendations to earn full optimization score.');
    if (gaAppliedInMission) optimizationBonus += 8;
    else feedback.push('Run and apply the Genetic Algorithm schedule to earn full optimization score.');
  } else if (mission.requiresFuzzy) {
    if (fuzzyAppliedInMission) optimizationBonus = 15;
    else feedback.push('Run and apply Fuzzy Logic recommendations in the Fuzzy Lab or Command Center.');
  } else if (mission.requiresGA) {
    if (gaAppliedInMission) optimizationBonus = 15;
    else feedback.push('Run and apply the Genetic Algorithm schedule in the GA Studio or Command Center.');
  }

  const corePassed =
    summary.netDailyCost <= mission.dailyBudgetInr &&
    summary.totalDailyEnergyKwh <= mission.maxDailyEnergyKwh &&
    comfortMaintained >= 15 &&
    emptyRoomPassed &&
    peakShiftPassed &&
    solarPassed &&
    (!mission.requiresFuzzy || fuzzyAppliedInMission) &&
    (!mission.requiresGA || gaAppliedInMission);

  // 5. Mission completion (10 pts)
  const missionCompletion = corePassed ? 10 : 0;

  const total = Math.min(
    100,
    energyEfficiency + budgetCompliance + comfortMaintained + optimizationBonus + missionCompletion
  );

  const stars: 0 | 1 | 2 | 3 = !corePassed
    ? 0
    : total >= 90
      ? 3
      : total >= 78
        ? 2
        : 1;

  return {
    energyEfficiency,
    budgetCompliance,
    comfortMaintained,
    optimizationBonus,
    missionCompletion,
    total,
    stars,
    passed: corePassed,
    feedback,
  };
}
