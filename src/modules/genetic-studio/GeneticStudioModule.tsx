import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Dna,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  StepForward,
} from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import {
  initializeGAPopulation,
  runCompleteGA,
  stepGAGeneration,
} from '../../algorithms/geneticAlgorithm';
import { simulateDailyEnergy } from '../../simulation/energyModel';
import { formatHourLabel, getTariffTierForHour } from '../../simulation/tariffModel';
import { GAGenerationSnapshot } from '../../types/smartHome';
import { getChartTheme } from '../../utils/chartTheme';

export function GeneticStudioModule() {
  const {
    appliances,
    tariff,
    solarBattery,
    simHour,
    gaConfig,
    gaHistory,
    theme,
    setGAConfig,
    setGAHistory,
    applyOptimizedSchedule,
    captureBaseline,
  } = useHomeStore();

  const isDark = theme === 'dark';
  const chartTheme = useMemo(() => getChartTheme(isDark), [isDark]);

  const [isRunning, setIsRunning] = useState(false);
  const rngRef = useRef<(() => number) | null>(null);

  const flexibleApps = useMemo(
    () => appliances.filter((a) => a.isFlexible),
    [appliances]
  );

  // Initialize Gen 0 cleanly whenever history is empty
  useEffect(() => {
    if (gaHistory.length === 0) {
      const { snapshot, rng } = initializeGAPopulation(
        appliances,
        tariff,
        solarBattery,
        gaConfig
      );
      rngRef.current = rng;
      setGAHistory([snapshot]);
    }
  }, [gaHistory.length, appliances, tariff, solarBattery, gaConfig, setGAHistory]);

  // Animated generation playback loop
  useEffect(() => {
    if (!isRunning) return;
    const latest = gaHistory[gaHistory.length - 1];
    if (!latest || latest.generation >= gaConfig.generations) {
      setIsRunning(false);
      return;
    }

    const timer = window.setTimeout(() => {
      if (!rngRef.current) {
        const init = initializeGAPopulation(appliances, tariff, solarBattery, gaConfig);
        rngRef.current = init.rng;
      }
      const next = stepGAGeneration(
        latest,
        appliances,
        tariff,
        solarBattery,
        gaConfig,
        rngRef.current
      );
      setGAHistory([...gaHistory, next]);
    }, 110);

    return () => window.clearTimeout(timer);
  }, [isRunning, gaHistory, gaConfig, appliances, tariff, solarBattery, setGAHistory]);

  const handleReset = () => {
    setIsRunning(false);
    const { snapshot, rng } = initializeGAPopulation(
      appliances,
      tariff,
      solarBattery,
      gaConfig
    );
    rngRef.current = rng;
    setGAHistory([snapshot]);
  };

  const handleStep = () => {
    setIsRunning(false);
    const latest = gaHistory[gaHistory.length - 1];
    if (!latest || latest.generation >= gaConfig.generations) return;
    if (!rngRef.current) {
      const init = initializeGAPopulation(appliances, tariff, solarBattery, gaConfig);
      rngRef.current = init.rng;
    }
    const next = stepGAGeneration(
      latest,
      appliances,
      tariff,
      solarBattery,
      gaConfig,
      rngRef.current
    );
    setGAHistory([...gaHistory, next]);
  };

  const handleRunAll = () => {
    setIsRunning(false);
    const full = runCompleteGA(appliances, tariff, solarBattery, gaConfig);
    setGAHistory(full);
  };

  const currentSnapshot: GAGenerationSnapshot | null =
    gaHistory.length > 0 ? gaHistory[gaHistory.length - 1] : null;
  const bestChrom = currentSnapshot?.bestChromosome ?? null;

  const manualSim = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const optimizedSim = useMemo(
    () =>
      bestChrom
        ? simulateDailyEnergy(appliances, tariff, solarBattery, simHour, bestChrom.genes)
        : manualSim,
    [appliances, tariff, solarBattery, simHour, bestChrom, manualSim]
  );

  const convergenceData = useMemo(
    () =>
      gaHistory.map((snap) => ({
        gen: snap.generation,
        bestFitness: Number(snap.bestFitness.toFixed(2)),
        avgFitness: Number(snap.avgFitness.toFixed(2)),
        bestCost: Number(snap.bestNetCost.toFixed(2)),
      })),
    [gaHistory]
  );

  const costImprovement = manualSim.netDailyCost - optimizedSim.netDailyCost;
  const genProgressPct = Math.min(
    100,
    Math.round(((currentSnapshot?.generation ?? 0) / Math.max(1, gaConfig.generations)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="pastel-surface-tint-mint flex flex-wrap items-start justify-between gap-4 rounded-2xl p-5">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
            <Dna className="h-4 w-4" />
            <span>Soft Computing Module 2 · Evolutionary Schedule Optimization</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            Genetic Algorithm Optimization Studio
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Each chromosome encodes valid 24-hour start times for flexible appliances (Dishwasher, Water Heater, Washing Machine). Through Tournament Selection, Single-Point Crossover, Bounded Mutation, and Elitism, the GA minimizes net electricity cost while respecting operating windows, peak load limits, and solar availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => {
              if (currentSnapshot && currentSnapshot.generation >= gaConfig.generations) {
                handleReset();
                setIsRunning(true);
              } else {
                setIsRunning((v) => !v);
              }
            }}
            className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isRunning ? 'Pause' : 'Start Evolution'}
          </motion.button>
          <button
            type="button"
            onClick={handleStep}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-900 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <StepForward className="h-3.5 w-3.5" />
            Step +1
          </button>
          <button
            type="button"
            onClick={handleRunAll}
            className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-100/80 px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-200/80 dark:border-violet-700/60 dark:bg-violet-950/60 dark:text-violet-200 dark:hover:bg-violet-900/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FastForward className="h-3.5 w-3.5" />
            Run to Gen {gaConfig.generations}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* GA Parameters & Live Generation KPI Bar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 pastel-surface rounded-2xl p-5 space-y-3.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Hyperparameters (Reproducible Seed)
          </h3>
          <div className="grid grid-cols-2 gap-3.5 text-xs">
            <label className="block">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Population</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {gaConfig.populationSize}
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={60}
                step={2}
                value={gaConfig.populationSize}
                onChange={(e) => {
                  setGAConfig({ populationSize: Number(e.target.value) });
                  setGAHistory([]);
                }}
                className="mt-1 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Generations</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {gaConfig.generations}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={5}
                value={gaConfig.generations}
                onChange={(e) => setGAConfig({ generations: Number(e.target.value) })}
                className="mt-1 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Crossover Rate</span>
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                  {Math.round(gaConfig.crossoverRate * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1.0}
                step={0.05}
                value={gaConfig.crossoverRate}
                onChange={(e) => setGAConfig({ crossoverRate: Number(e.target.value) })}
                className="mt-1 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Mutation Rate</span>
                <span className="font-mono font-bold text-violet-700 dark:text-violet-300">
                  {Math.round(gaConfig.mutationRate * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.5}
                step={0.01}
                value={gaConfig.mutationRate}
                onChange={(e) => setGAConfig({ mutationRate: Number(e.target.value) })}
                className="mt-1 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Max Load Limit</span>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  {gaConfig.maxConcurrentKw.toFixed(1)} kW
                </span>
              </div>
              <input
                type="range"
                min={2.5}
                max={7.0}
                step={0.5}
                value={gaConfig.maxConcurrentKw}
                onChange={(e) => {
                  setGAConfig({ maxConcurrentKw: Number(e.target.value) });
                  setGAHistory([]);
                }}
                className="mt-1 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                <span>Deterministic Seed</span>
              </div>
              <input
                type="number"
                value={gaConfig.seed}
                onChange={(e) => {
                  setGAConfig({ seed: Number(e.target.value) || 2026 });
                  setGAHistory([]);
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
          </div>
        </div>

        {/* Convergence Graph */}
        <div className="lg:col-span-7 pastel-surface rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Fitness & Cost Convergence Curve
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Generation {currentSnapshot?.generation ?? 0} of {gaConfig.generations} · Best Fitness{' '}
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                  {currentSnapshot?.bestFitness.toFixed(2) ?? '0.00'}
                </span>
              </p>
            </div>
            {bestChrom && (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => {
                  captureBaseline('Before GA Schedule');
                  applyOptimizedSchedule(bestChrom.genes);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Apply Best Schedule to 3D Home
              </motion.button>
            )}
          </div>

          {/* Animated Evolution Progress Bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 via-sky-400 to-violet-500"
              animate={{ width: `${genProgressPct}%` }}
              transition={{ type: 'spring', stiffness: 240, damping: 28 }}
            />
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={convergenceData} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                <XAxis dataKey="gen" tick={{ fill: chartTheme.axisTick, fontSize: 11 }} />
                <YAxis yAxisId="fit" tick={{ fill: chartTheme.axisTick, fontSize: 11 }} />
                <YAxis
                  yAxisId="cost"
                  orientation="right"
                  tick={{ fill: chartTheme.emeraldTick, fontSize: 11 }}
                  unit="₹"
                />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Line
                  yAxisId="fit"
                  type="monotone"
                  dataKey="bestFitness"
                  name="Best Fitness"
                  stroke={isDark ? '#2DD4BF' : '#0D9488'}
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  yAxisId="fit"
                  type="monotone"
                  dataKey="avgFitness"
                  name="Average Fitness"
                  stroke={isDark ? '#A78BFA' : '#7C3AED'}
                  strokeWidth={1.8}
                  dot={false}
                />
                <Line
                  yAxisId="cost"
                  type="monotone"
                  dataKey="bestCost"
                  name="Best Net Cost (₹)"
                  stroke={isDark ? '#34D399' : '#059669'}
                  strokeWidth={2.2}
                  strokeDasharray="4 2"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Before vs After Schedule Comparison + Genetic Operators Trace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Before vs After 24-Hour Schedule Timeline */}
        <section className="lg:col-span-7 pastel-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Before vs After Schedule Comparison (24-Hour Timeline)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Blush band marks Peak Tariff (17:00–21:59). Butter band marks Midday Solar Window (10:00–15:59).
              </p>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="text-slate-600 dark:text-slate-300">
                Current: ₹{manualSim.netDailyCost.toFixed(2)} → Best GA:{' '}
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  ₹{optimizedSim.netDailyCost.toFixed(2)}
                </span>
              </div>
              <div
                className={
                  costImprovement > 0
                    ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                    : 'text-teal-700 dark:text-teal-300'
                }
              >
                {costImprovement > 0.05
                  ? `Saves ₹${costImprovement.toFixed(2)}/day (${((costImprovement / Math.max(0.01, manualSim.netDailyCost)) * 100).toFixed(0)}%)`
                  : 'Schedule already at optimal cost'}
              </div>
            </div>
          </div>

          <div className="space-y-3 overflow-x-auto">
            <div className="min-w-[540px]">
              <div className="grid grid-cols-[120px_repeat(24,minmax(0,1fr))] gap-0.5 text-[9px] font-mono text-slate-600 dark:text-slate-400 mb-1.5">
                <span className="font-semibold">Appliance</span>
                {Array.from({ length: 24 }, (_, h) => {
                  const tier = getTariffTierForHour(h);
                  return (
                    <div
                      key={h}
                      className={`text-center rounded-sm py-0.5 font-semibold ${
                        tier === 'Peak'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                          : h >= 10 && h <= 15
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {h}
                    </div>
                  );
                })}
              </div>

              {flexibleApps.map((app) => {
                const manualStart = app.startHour;
                const optStart = bestChrom?.genes[app.id] ?? app.startHour;
                const dur = Math.ceil(app.durationHours);

                return (
                  <div key={app.id} className="mt-2.5 space-y-1">
                    <div className="grid grid-cols-[120px_repeat(24,minmax(0,1fr))] gap-0.5 items-center">
                      <span className="truncate pr-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {app.shortName} (Now)
                      </span>
                      {Array.from({ length: 24 }, (_, h) => {
                        const active = h >= manualStart && h < manualStart + dur;
                        return (
                          <div
                            key={h}
                            className={`h-4 rounded-sm transition-colors ${
                              active
                                ? 'bg-slate-400 dark:bg-slate-500'
                                : 'bg-slate-100 dark:bg-slate-800/80'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-[120px_repeat(24,minmax(0,1fr))] gap-0.5 items-center">
                      <span className="truncate pr-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        {app.shortName} (GA)
                      </span>
                      {Array.from({ length: 24 }, (_, h) => {
                        const active = h >= optStart && h < optStart + dur;
                        return (
                          <div
                            key={h}
                            className={`h-4 rounded-sm transition-colors ${
                              active
                                ? 'bg-emerald-500 dark:bg-emerald-400'
                                : 'bg-slate-100 dark:bg-slate-800/80'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live Genetic Operators Inspector */}
        <section className="lg:col-span-5 pastel-surface-tint-lilac rounded-2xl p-5 space-y-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Live Genetic Operators Inspector
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Actual chromosomes sampled from Generation {currentSnapshot?.generation ?? 0}.
            </p>
          </div>

          {currentSnapshot && (
            <div className="space-y-2.5 text-xs">
              {[
                {
                  label: 'Parent A (Tournament Selected)',
                  chrom: currentSnapshot.sampleParents[0],
                  tone: 'border-slate-200 bg-white/90 dark:border-slate-700/80 dark:bg-slate-900/75',
                },
                {
                  label: 'Parent B (Tournament Selected)',
                  chrom: currentSnapshot.sampleParents[1],
                  tone: 'border-slate-200 bg-white/90 dark:border-slate-700/80 dark:bg-slate-900/75',
                },
                {
                  label: 'Single-Point Crossover Offspring',
                  chrom: currentSnapshot.sampleCrossoverChild,
                  tone: 'border-teal-200 bg-teal-50/70 dark:border-teal-800/60 dark:bg-teal-950/45',
                },
                {
                  label: 'Post-Mutation Offspring',
                  chrom: currentSnapshot.sampleMutatedChild,
                  tone: 'border-violet-200 bg-violet-50/75 dark:border-violet-800/60 dark:bg-violet-950/45',
                },
                {
                  label: 'Best Valid Elite Candidate',
                  chrom: currentSnapshot.bestChromosome,
                  tone: 'border-emerald-300 bg-emerald-50/85 dark:border-emerald-700/70 dark:bg-emerald-950/50',
                },
              ].map((item) => (
                <div key={item.label} className={`rounded-xl border p-3 shadow-2xs ${item.tone}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {item.label}
                    </span>
                    <span className="font-mono font-bold text-teal-800 dark:text-teal-300 tabular-nums">
                      Fit {item.chrom.fitness.toFixed(2)} · ₹{item.chrom.netDailyCost.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {flexibleApps.map((app) => (
                      <span key={app.id}>
                        {app.shortName}:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {formatHourLabel(item.chrom.genes[app.id] ?? app.startHour)}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Top Candidate Chromosomes Population Table */}
      {currentSnapshot && (
        <section className="pastel-surface rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Top Candidate Schedules in Generation {currentSnapshot.generation}
          </h3>
          <p className="mb-3 text-xs text-slate-600 dark:text-slate-300">
            Ranked by composite fitness (cost minimization + solar alignment + peak constraint compliance + user comfort).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Rank</th>
                  {flexibleApps.map((app) => (
                    <th key={app.id} className="py-2 px-3 font-semibold">
                      {app.shortName} Gene
                    </th>
                  ))}
                  <th className="py-2 px-3 text-right font-semibold">Net Cost</th>
                  <th className="py-2 px-3 text-right font-semibold">Peak kW</th>
                  <th className="py-2 px-3 text-right font-semibold">Comfort</th>
                  <th className="py-2 px-3 text-right font-semibold">Fitness</th>
                  <th className="py-2 pl-3 text-right font-semibold">Valid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {currentSnapshot.population.slice(0, 8).map((chrom, idx) => (
                  <tr
                    key={idx}
                    className={
                      idx === 0
                        ? 'bg-emerald-50/80 text-slate-900 font-semibold dark:bg-emerald-950/45 dark:text-slate-100'
                        : 'text-slate-700 hover:bg-slate-50/80 dark:text-slate-300 dark:hover:bg-slate-800/50'
                    }
                  >
                    <td className="py-2.5 pr-3 font-bold">#{idx + 1}</td>
                    {flexibleApps.map((app) => (
                      <td key={app.id} className="py-2.5 px-3">
                        {formatHourLabel(chrom.genes[app.id] ?? app.startHour)}
                      </td>
                    ))}
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-300">
                      ₹{chrom.netDailyCost.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right">{chrom.peakLoadKw.toFixed(2)} kW</td>
                    <td className="py-2.5 px-3 text-right">{chrom.comfortScore.toFixed(0)}%</td>
                    <td className="py-2.5 px-3 text-right font-bold text-teal-700 dark:text-teal-300">
                      {chrom.fitness.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <span
                        className={
                          chrom.valid
                            ? 'font-bold text-emerald-700 dark:text-emerald-300'
                            : 'font-bold text-rose-600 dark:text-rose-400'
                        }
                      >
                        {chrom.valid ? 'YES' : 'PENALTY'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
