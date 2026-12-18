import {
  Appliance,
  GAChromosome,
  GAConfig,
  GAGenerationSnapshot,
  SolarBatteryConfig,
  TariffConfig,
} from '../types/smartHome';
import { simulateDailyEnergy } from '../simulation/energyModel';

export const DEFAULT_GA_CONFIG: GAConfig = {
  populationSize: 28,
  generations: 30,
  crossoverRate: 0.8,
  mutationRate: 0.18,
  elitismCount: 2,
  maxConcurrentKw: 4.5,
  comfortWeight: 0.25,
  seed: 2026,
};

/**
 * Deterministic PRNG (Mulberry32) so identical inputs and seeds always yield reproducible GA evolution.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getValidStartRange(app: Appliance): [number, number] {
  const minStart = Math.max(0, app.allowedWindow[0]);
  const maxStart = Math.max(minStart, Math.min(23, app.allowedWindow[1] - Math.ceil(app.durationHours) + 1));
  return [minStart, maxStart];
}

function randomInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function evaluateChromosome(
  genes: Record<string, number>,
  appliances: Appliance[],
  tariff: TariffConfig,
  solarBattery: SolarBatteryConfig,
  config: GAConfig
): GAChromosome {
  const flexibleApps = appliances.filter((a) => a.isFlexible);

  // Enforce hard window constraints check
  let valid = true;
  let penalty = 0;

  for (const app of flexibleApps) {
    const [minStart, maxStart] = getValidStartRange(app);
    const start = genes[app.id];
    if (start === undefined || start < minStart || start > maxStart) {
      valid = false;
      penalty += 10;
    }
  }

  const sim = simulateDailyEnergy(appliances, tariff, solarBattery, 12, genes);

  // Check peak concurrent load constraint
  let peakLoadKw = 0;
  for (const h of sim.hourly) {
    if (h.loadKw > peakLoadKw) peakLoadKw = h.loadKw;
    if (h.loadKw > config.maxConcurrentKw) {
      penalty += (h.loadKw - config.maxConcurrentKw) * 1.8;
    }
  }

  // Compute user comfort alignment (0–100) based on preferred windows
  let comfortSum = 0;
  for (const app of flexibleApps) {
    const start = genes[app.id] ?? app.startHour;
    const [prefMin, prefMax] = app.preferredWindow;
    if (start >= prefMin && start <= prefMax) {
      comfortSum += 100;
    } else {
      const dist = start < prefMin ? prefMin - start : start - prefMax;
      comfortSum += Math.max(25, 100 - dist * 12);
    }
  }
  const comfortScore =
    flexibleApps.length > 0 ? Number((comfortSum / flexibleApps.length).toFixed(1)) : 100;

  // Objective: minimize netDailyCost (which naturally favors low ToU tariff & high midday solar!)
  // while respecting peak concurrency limit and softly rewarding comfort.
  const comfortBonus = config.comfortWeight * (comfortScore / 100) * 8;
  const solarBonus = (sim.solarSelfConsumedKwh / Math.max(1, sim.totalDailyEnergyKwh)) * 12;
  const costScore = 100 / (1 + sim.netDailyCost * 0.0225 + penalty);
  const fitness = Number((costScore + comfortBonus + solarBonus).toFixed(4));

  return {
    genes: { ...genes },
    fitness,
    netDailyCost: sim.netDailyCost,
    grossDailyCost: sim.grossDailyCost,
    peakLoadKw: Number(peakLoadKw.toFixed(2)),
    solarUtilizedKwh: Number((sim.solarSelfConsumedKwh + sim.batteryDischargedKwh).toFixed(2)),
    comfortScore,
    penalty: Number(penalty.toFixed(3)),
    valid: valid && penalty < 0.01,
  };
}

function tournamentSelect(population: GAChromosome[], rng: () => number, k = 3): GAChromosome {
  let best = population[Math.floor(rng() * population.length)];
  for (let i = 1; i < k; i++) {
    const candidate = population[Math.floor(rng() * population.length)];
    if (candidate.fitness > best.fitness) {
      best = candidate;
    }
  }
  return best;
}

function crossoverGenes(
  parentA: GAChromosome,
  parentB: GAChromosome,
  flexibleIds: string[],
  crossoverRate: number,
  rng: () => number
): Record<string, number> {
  if (rng() > crossoverRate || flexibleIds.length <= 1) {
    return { ...parentA.genes };
  }
  const splitPoint = 1 + Math.floor(rng() * (flexibleIds.length - 1));
  const childGenes: Record<string, number> = {};
  flexibleIds.forEach((id, idx) => {
    childGenes[id] = idx < splitPoint ? parentA.genes[id] : parentB.genes[id];
  });
  return childGenes;
}

function mutateGenes(
  genes: Record<string, number>,
  flexibleApps: Appliance[],
  mutationRate: number,
  rng: () => number
): Record<string, number> {
  const mutated = { ...genes };
  for (const app of flexibleApps) {
    if (rng() < mutationRate) {
      const [minStart, maxStart] = getValidStartRange(app);
      // Either small local shift (+/- 2 hrs) or full valid window jump
      if (rng() < 0.5) {
        const delta = rng() < 0.5 ? -1 : 1;
        mutated[app.id] = Math.max(minStart, Math.min(maxStart, mutated[app.id] + delta));
      } else {
        mutated[app.id] = randomInt(rng, minStart, maxStart);
      }
    }
  }
  return mutated;
}

export function initializeGAPopulation(
  appliances: Appliance[],
  tariff: TariffConfig,
  solarBattery: SolarBatteryConfig,
  config: GAConfig
): { snapshot: GAGenerationSnapshot; rng: () => number } {
  const rng = createSeededRng(config.seed);
  const flexibleApps = appliances.filter((a) => a.isFlexible);
  const population: GAChromosome[] = [];

  // Seed individual 0 with current manual schedule so GA always improves upon or matches baseline
  const baselineGenes: Record<string, number> = {};
  for (const app of flexibleApps) {
    const [minStart, maxStart] = getValidStartRange(app);
    baselineGenes[app.id] = Math.max(minStart, Math.min(maxStart, app.startHour));
  }
  population.push(evaluateChromosome(baselineGenes, appliances, tariff, solarBattery, config));

  while (population.length < config.populationSize) {
    const genes: Record<string, number> = {};
    for (const app of flexibleApps) {
      const [minStart, maxStart] = getValidStartRange(app);
      genes[app.id] = randomInt(rng, minStart, maxStart);
    }
    population.push(evaluateChromosome(genes, appliances, tariff, solarBattery, config));
  }

  population.sort((a, b) => b.fitness - a.fitness);

  const avgFitness =
    population.reduce((sum, c) => sum + c.fitness, 0) / population.length;
  const avgNetCost =
    population.reduce((sum, c) => sum + c.netDailyCost, 0) / population.length;

  const p1 = population[0];
  const p2 = population[Math.min(1, population.length - 1)];

  return {
    rng,
    snapshot: {
      generation: 0,
      bestFitness: p1.fitness,
      avgFitness: Number(avgFitness.toFixed(3)),
      bestNetCost: p1.netDailyCost,
      avgNetCost: Number(avgNetCost.toFixed(3)),
      bestChromosome: p1,
      sampleParents: [p1, p2],
      sampleCrossoverChild: p1,
      sampleMutatedChild: p1,
      population,
    },
  };
}

export function stepGAGeneration(
  previous: GAGenerationSnapshot,
  appliances: Appliance[],
  tariff: TariffConfig,
  solarBattery: SolarBatteryConfig,
  config: GAConfig,
  rng: () => number
): GAGenerationSnapshot {
  const flexibleApps = appliances.filter((a) => a.isFlexible);
  const flexibleIds = flexibleApps.map((a) => a.id);
  const sortedPrev = [...previous.population].sort((a, b) => b.fitness - a.fitness);

  const nextPop: GAChromosome[] = [];
  const eliteCount = Math.max(1, Math.min(config.elitismCount, config.populationSize - 1));
  for (let i = 0; i < eliteCount; i++) {
    nextPop.push(sortedPrev[i]);
  }

  let sampleParents: [GAChromosome, GAChromosome] = [sortedPrev[0], sortedPrev[1] ?? sortedPrev[0]];
  let sampleCrossoverChild = sortedPrev[0];
  let sampleMutatedChild = sortedPrev[0];
  let capturedSample = false;

  while (nextPop.length < config.populationSize) {
    const parentA = tournamentSelect(sortedPrev, rng, 3);
    const parentB = tournamentSelect(sortedPrev, rng, 3);
    const crossed = crossoverGenes(parentA, parentB, flexibleIds, config.crossoverRate, rng);
    const mutated = mutateGenes(crossed, flexibleApps, config.mutationRate, rng);
    const childEval = evaluateChromosome(mutated, appliances, tariff, solarBattery, config);

    if (!capturedSample) {
      sampleParents = [parentA, parentB];
      sampleCrossoverChild = evaluateChromosome(crossed, appliances, tariff, solarBattery, config);
      sampleMutatedChild = childEval;
      capturedSample = true;
    }

    nextPop.push(childEval);
  }

  nextPop.sort((a, b) => b.fitness - a.fitness);

  const avgFitness = nextPop.reduce((sum, c) => sum + c.fitness, 0) / nextPop.length;
  const avgNetCost = nextPop.reduce((sum, c) => sum + c.netDailyCost, 0) / nextPop.length;

  return {
    generation: previous.generation + 1,
    bestFitness: nextPop[0].fitness,
    avgFitness: Number(avgFitness.toFixed(3)),
    bestNetCost: nextPop[0].netDailyCost,
    avgNetCost: Number(avgNetCost.toFixed(3)),
    bestChromosome: nextPop[0],
    sampleParents,
    sampleCrossoverChild,
    sampleMutatedChild,
    population: nextPop,
  };
}

/**
 * Runs a full Genetic Algorithm evolution synchronously for quick one-click optimization
 * or returns the full generation history for convergence visualization.
 */
export function runCompleteGA(
  appliances: Appliance[],
  tariff: TariffConfig,
  solarBattery: SolarBatteryConfig,
  config: GAConfig = DEFAULT_GA_CONFIG
): GAGenerationSnapshot[] {
  const { snapshot: gen0, rng } = initializeGAPopulation(
    appliances,
    tariff,
    solarBattery,
    config
  );
  const history: GAGenerationSnapshot[] = [gen0];
  let current = gen0;

  for (let g = 1; g <= config.generations; g++) {
    current = stepGAGeneration(current, appliances, tariff, solarBattery, config, rng);
    history.push(current);
  }

  return history;
}
