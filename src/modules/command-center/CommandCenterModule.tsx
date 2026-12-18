import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BatteryCharging,
  Cpu,
  Dna,
  IndianRupee,
  RotateCcw,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { SmartHomeViewport } from '../../scenes/SmartHomeViewport';
import { useHomeStore } from '../../state/homeStore';
import { simulateDailyEnergy } from '../../simulation/energyModel';
import { evaluateMamdaniFuzzy } from '../../algorithms/fuzzyLogic';
import { formatHourLabel, getTariffTierForHour } from '../../simulation/tariffModel';

const springCard = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 26,
};

function getThermalTint(tempC: number) {
  if (tempC <= 21) return 'bg-sky-50/75 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-500/30';
  if (tempC >= 28) return 'bg-rose-50/70 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-500/30';
  return 'bg-emerald-50/55 dark:bg-emerald-950/35 border-emerald-200/75 dark:border-emerald-500/30';
}

export function CommandCenterModule() {
  const {
    appliances,
    rooms,
    tariff,
    solarBattery,
    simHour,
    fuzzyInputs,
    baselineSnapshot,
    lastAppliedGASchedule,
    lastFuzzyAppliedAt,
    setActiveSection,
    updateRoomEnv,
    applyFuzzyRecommendations,
    runFullIntegratedPipeline,
    resetSimulation,
  } = useHomeStore();

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const fuzzy = useMemo(
    () => evaluateMamdaniFuzzy(fuzzyInputs, appliances, rooms),
    [fuzzyInputs, appliances, rooms]
  );

  const costDelta = baselineSnapshot.netDailyCost - summary.netDailyCost;
  const kwhDelta = baselineSnapshot.dailyEnergyKwh - summary.totalDailyEnergyKwh;
  const savingsPct =
    baselineSnapshot.netDailyCost > 0
      ? (costDelta / baselineSnapshot.netDailyCost) * 100
      : 0;

  const flexibleApps = appliances.filter((a) => a.isFlexible);

  return (
    <div className="space-y-6">
      {/* Top 3D Smart Home Hero Centerpiece */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Interactive 3D Smart Home Command Center
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Click any 3D appliance or exterior solar/battery unit to control loads live, then run Mamdani Fuzzy Logic and Genetic Algorithm scheduling to compare savings in INR (₹).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <motion.button
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => runFullIntegratedPipeline()}
              className="flex items-center gap-2 rounded-xl bg-violet-600 dark:bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 dark:hover:bg-violet-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              Run Full FL + GA Optimization
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={resetSimulation}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/85 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs hover:border-teal-300 dark:hover:border-teal-500/60 hover:bg-teal-50/60 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </motion.button>
          </div>
        </div>

        <SmartHomeViewport compact />
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springCard, delay: 0.03 }}
          whileHover={{ y: -3 }}
          className="pastel-surface-tint-mint rounded-2xl p-4"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Live Power Draw</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-teal-100/80 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300">
              <Zap className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {summary.instantaneousPowerW.toFixed(0)}{' '}
            <span className="text-sm font-medium text-teal-700 dark:text-teal-300">W</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {summary.instantaneousPowerKw.toFixed(2)} kW instantaneous
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springCard, delay: 0.07 }}
          whileHover={{ y: -3 }}
          className="pastel-surface rounded-2xl p-4"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Daily Energy Usage</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-100/80 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300">
              <Zap className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {summary.totalDailyEnergyKwh.toFixed(2)}{' '}
            <span className="text-sm font-medium text-sky-700 dark:text-sky-300">kWh</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {kwhDelta > 0.05
              ? `Saved ${kwhDelta.toFixed(2)} kWh vs baseline`
              : `Baseline: ${baselineSnapshot.dailyEnergyKwh.toFixed(2)} kWh`}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springCard, delay: 0.11 }}
          whileHover={{ y: -3 }}
          className="pastel-surface-tint-mint rounded-2xl p-4"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Net Daily Cost (INR)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100/80 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            ₹{summary.netDailyCost.toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {costDelta > 0.5
              ? `Saved ₹${costDelta.toFixed(2)} (${savingsPct.toFixed(0)}%) vs ₹${baselineSnapshot.netDailyCost.toFixed(2)}`
              : `Gross w/o solar: ₹${summary.grossDailyCost.toFixed(2)}`}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springCard, delay: 0.15 }}
          whileHover={{ y: -3 }}
          className="pastel-surface-tint-peach rounded-2xl p-4"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Solar & Battery Share</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100/90 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
              <Sun className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
            {summary.solarSharePercent.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {summary.solarGeneratedKwh.toFixed(1)} kWh simulated PV
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springCard, delay: 0.19 }}
          whileHover={{ y: -3 }}
          className="pastel-surface-tint-lilac rounded-2xl p-4"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Battery State of Charge</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100/80 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300">
              <BatteryCharging className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {Math.round(solarBattery.batterySocPercent)}%
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, solarBattery.batterySocPercent))}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {((solarBattery.batterySocPercent / 100) * solarBattery.batteryCapacityKwh).toFixed(1)} / {solarBattery.batteryCapacityKwh.toFixed(0)} kWh
          </div>
        </motion.div>
      </section>

      {/* Two-Column Integrated Soft Computing Control & Room Environment */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live Integrated Soft Computing Pipeline */}
        <div className="lg:col-span-7 pastel-surface-tint-lilac rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Integrated Soft Computing Pipeline
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Fuzzy Logic handles real-time room decisions; Genetic Algorithm optimizes 24-hour flexible appliance slots.
              </p>
            </div>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => runFullIntegratedPipeline()}
              className="rounded-xl border border-violet-300 dark:border-violet-500/45 bg-violet-100/80 dark:bg-violet-500/20 px-3.5 py-1.5 text-xs font-semibold text-violet-900 dark:text-violet-200 hover:bg-violet-200/80 dark:hover:bg-violet-500/30 transition-colors cursor-pointer whitespace-nowrap"
            >
              Execute Pipeline
            </motion.button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Step A: Fuzzy Logic Live Summary */}
            <div className="rounded-xl border border-violet-200/70 dark:border-violet-500/25 bg-white/90 dark:bg-slate-900/75 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-violet-800 dark:text-violet-300">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300">
                    <Cpu className="h-3.5 w-3.5" />
                  </span>
                  1. Mamdani Fuzzy Logic
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {fuzzy.activeRules.length}/{fuzzy.rules.length} rules
                </span>
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: 'Cooling Output',
                    value: fuzzy.outputs.cooling.crispValue,
                    extra: fuzzy.outputs.cooling.linguisticSummary,
                    bar: 'bg-teal-500',
                    text: 'text-teal-800 dark:text-teal-300',
                  },
                  {
                    label: 'Lighting Output',
                    value: fuzzy.outputs.lighting.crispValue,
                    extra: '',
                    bar: 'bg-amber-400',
                    text: 'text-amber-800 dark:text-amber-300',
                  },
                  {
                    label: 'Energy-Saving Level',
                    value: fuzzy.outputs.energySaving.crispValue,
                    extra: '',
                    bar: 'bg-emerald-500',
                    text: 'text-emerald-800 dark:text-emerald-300',
                  },
                  {
                    label: 'Flexible Priority',
                    value: fuzzy.outputs.flexiblePriority.crispValue,
                    extra: '',
                    bar: 'bg-violet-500',
                    text: 'text-violet-800 dark:text-violet-300',
                  },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-300">{metric.label}</span>
                      <span className={`font-mono font-semibold tabular-nums ${metric.text}`}>
                        {metric.value}%{metric.extra ? ` · ${metric.extra}` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <motion.div
                        className={`h-full rounded-full ${metric.bar}`}
                        animate={{ width: `${metric.value}%` }}
                        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={applyFuzzyRecommendations}
                  className="flex-1 rounded-xl bg-violet-600 dark:bg-violet-500 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 dark:hover:bg-violet-400 transition-colors cursor-pointer"
                >
                  Apply Fuzzy
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('fuzzy-lab')}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-300 dark:hover:border-violet-500/50 transition-colors cursor-pointer"
                >
                  Open Lab <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              {lastFuzzyAppliedAt && (
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Fuzzy recommendations applied to 3D rooms
                </div>
              )}
            </div>

            {/* Step B: Genetic Algorithm Live Summary */}
            <div className="rounded-xl border border-teal-200/70 dark:border-teal-500/25 bg-white/90 dark:bg-slate-900/75 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-teal-800 dark:text-teal-300">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300">
                    <Dna className="h-3.5 w-3.5" />
                  </span>
                  2. Genetic Algorithm
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lastAppliedGASchedule ? 'GA Applied' : 'Manual'}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {flexibleApps.map((app) => {
                  const tier = getTariffTierForHour(app.startHour);
                  return (
                    <div
                      key={app.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50/90 dark:bg-slate-800/70 px-2.5 py-1.5 border border-slate-100 dark:border-slate-700/70"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200">{app.shortName}</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
                        {formatHourLabel(app.startHour)}–{formatHourLabel(app.startHour + app.durationHours)}{' '}
                        <span
                          className={
                            tier === 'Peak'
                              ? 'text-rose-600 dark:text-rose-400'
                              : tier === 'Off-Peak'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-300'
                          }
                        >
                          · {tier}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveSection('genetic-studio')}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-teal-600 dark:bg-teal-500 px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-400 transition-colors cursor-pointer"
                >
                  Open GA Studio <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Baseline: ₹{baselineSnapshot.netDailyCost.toFixed(2)} → Current: ₹{summary.netDailyCost.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Room Temperature & Occupancy Controls */}
        <div className="lg:col-span-5 pastel-surface rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Room Conditions (Live Inputs)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Slide room temperatures and occupancy to watch pastel thermal shifts and Fuzzy Logic respond live.
            </p>
          </div>

          <div className="space-y-2.5">
            {rooms.map((room) => (
              <div
                key={room.id}
                className={`rounded-xl border px-3.5 py-2.5 transition-colors duration-300 ${getThermalTint(
                  room.temperatureC
                )}`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
                  <span>{room.name}</span>
                  <span className="font-mono tabular-nums text-teal-800 dark:text-teal-300">
                    {room.temperatureC}°C · {room.occupancy} {room.occupancy === 1 ? 'person' : 'people'}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Temp ({room.temperatureC}°C)
                    <input
                      type="range"
                      min={16}
                      max={38}
                      step={1}
                      value={room.temperatureC}
                      onChange={(e) =>
                        updateRoomEnv(room.id, { temperatureC: Number(e.target.value) })
                      }
                      className="mt-1 w-full"
                    />
                  </label>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Occupancy ({room.occupancy})
                    <input
                      type="range"
                      min={0}
                      max={6}
                      step={1}
                      value={room.occupancy}
                      onChange={(e) =>
                        updateRoomEnv(room.id, { occupancy: Number(e.target.value) })
                      }
                      className="mt-1 w-full"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
