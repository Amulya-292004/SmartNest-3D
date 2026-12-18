import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, IndianRupee, Lightbulb, Zap } from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import { simulateDailyEnergy } from '../../simulation/energyModel';
import { TARIFF_PRESETS, getTariffTierForHour } from '../../simulation/tariffModel';
import { getChartTheme } from '../../utils/chartTheme';

function AnimatedPowerGauge({
  powerW,
  isDark,
  maxW = 5500,
}: {
  powerW: number;
  isDark: boolean;
  maxW?: number;
}) {
  const ratio = Math.max(0, Math.min(1, powerW / maxW));
  const radius = 78;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  // Calculate live indicator bead position along semicircle (PI down to 0)
  const angle = Math.PI * (1 - ratio);
  const cx = 100 + radius * Math.cos(angle);
  const cy = 102 - radius * Math.sin(angle);
  const indicatorColor = ratio > 0.72 ? '#F43F5E' : ratio > 0.42 ? '#14B8A6' : '#10B981';

  return (
    <div className="flex flex-col items-center justify-center">
      <svg viewBox="0 0 200 124" className="w-60 h-36">
        <defs>
          <linearGradient id="pastel-gauge-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="50%" stopColor="#14B8A6" />
            <stop offset="82%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#F43F5E" />
          </linearGradient>
        </defs>

        {/* Subtle outer tick marks */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const a = Math.PI * (1 - t);
          const x1 = 100 + 90 * Math.cos(a);
          const y1 = 102 - 90 * Math.sin(a);
          const x2 = 100 + 95 * Math.cos(a);
          const y2 = 102 - 95 * Math.sin(a);
          return (
            <line
              key={t}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isDark ? '#334155' : '#CBD5E1'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Track */}
        <path
          d="M 22 102 A 78 78 0 0 1 178 102"
          fill="none"
          stroke={isDark ? '#1E293B' : '#E2E8F0'}
          strokeWidth="14"
          strokeLinecap="round"
        />

        {/* Active Pastel Gradient Arc */}
        <path
          d="M 22 102 A 78 78 0 0 1 178 102"
          fill="none"
          stroke="url(#pastel-gauge-grad)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />

        {/* Animated Indicator Bead on Arc Tip */}
        <circle
          cx={cx}
          cy={cy}
          r="7.5"
          fill={isDark ? '#0F172A' : '#FFFFFF'}
          stroke={indicatorColor}
          strokeWidth="3.5"
          style={{ transition: 'cx 0.45s ease, cy 0.45s ease' }}
        />

        <text
          x="100"
          y="78"
          textAnchor="middle"
          className="fill-slate-900 dark:fill-slate-100 font-mono text-2xl font-bold"
        >
          {powerW.toFixed(0)} W
        </text>
        <text
          x="100"
          y="98"
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
        >
          {(powerW / 1000).toFixed(2)} kW Instantaneous
        </text>
      </svg>
      <div className="flex w-52 justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span>0 kW</span>
        <span>{(maxW / 2000).toFixed(1)} kW</span>
        <span>{(maxW / 1000).toFixed(1)} kW</span>
      </div>
    </div>
  );
}

export function EnergyMonitoringModule() {
  const {
    appliances,
    rooms,
    tariff,
    solarBattery,
    simHour,
    baselineSnapshot,
    theme,
    setTariffPreset,
    updateTariff,
    setActiveSection,
  } = useHomeStore();

  const isDark = theme === 'dark';
  const chartTheme = useMemo(() => getChartTheme(isDark), [isDark]);

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const opportunities = useMemo(() => {
    const tips: Array<{
      title: string;
      detail: string;
      actionLabel: string;
      target: 'fuzzy-lab' | 'genetic-studio' | 'appliance-control';
    }> = [];
    const roomMap = new Map(rooms.map((r) => [r.id, r]));

    const emptyActive = appliances.filter((a) => {
      const rm = roomMap.get(a.roomId);
      return a.isOn && !a.isEssential && !a.isFlexible && rm && rm.occupancy === 0;
    });
    if (emptyActive.length > 0) {
      const wasteW = emptyActive.reduce((s, a) => s + a.ratedPowerW * a.level * a.dutyCycle, 0);
      tips.push({
        title: `${emptyActive.length} appliance(s) active in unoccupied rooms`,
        detail: `${emptyActive.map((a) => a.shortName).join(', ')} draw ~${Math.round(wasteW)} W in empty rooms. Run Mamdani Fuzzy Logic to cut phantom usage.`,
        actionLabel: 'Open Fuzzy Lab',
        target: 'fuzzy-lab',
      });
    }

    const peakFlex = appliances.filter(
      (a) => a.isFlexible && a.isOn && getTariffTierForHour(a.startHour) === 'Peak'
    );
    if (peakFlex.length > 0) {
      tips.push({
        title: `${peakFlex.length} flexible load(s) scheduled during Peak tariff (₹${tariff.peakRate.toFixed(2)}/kWh)`,
        detail: `Shifting ${peakFlex.map((a) => a.shortName).join(', ')} to Off-Peak or midday solar via the Genetic Algorithm can significantly lower daily grid costs.`,
        actionLabel: 'Optimize in GA Studio',
        target: 'genetic-studio',
      });
    }

    const highAcs = appliances.filter((a) => a.category === 'cooling' && a.isOn && a.level > 0.85);
    if (highAcs.length > 0) {
      tips.push({
        title: 'Air conditioner running near maximum output',
        detail: 'Lowering AC intensity from 100% to 70% while pairing with a 75 W ceiling fan cuts cooling kWh by ~30% with comparable thermal comfort.',
        actionLabel: 'Adjust Appliances',
        target: 'appliance-control',
      });
    }

    if (tips.length === 0) {
      tips.push({
        title: 'Home operating efficiently',
        detail: 'No unoccupied room waste or peak flexible tariff conflicts detected. Monitor solar self-consumption or test higher tariff scenarios.',
        actionLabel: 'Inspect Appliances',
        target: 'appliance-control',
      });
    }
    return tips;
  }, [appliances, rooms, tariff.peakRate]);

  const costSaved = baselineSnapshot.netDailyCost - summary.netDailyCost;

  return (
    <div className="space-y-6">
      {/* Top Row: Instantaneous Gauge + Scientific Formula Card + Tariff Config */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Power Gauge */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className="lg:col-span-4 pastel-surface-tint-mint rounded-2xl p-5 flex flex-col justify-between"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Instantaneous Power Gauge
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Power (W / kW) measures demand right now; Energy (kWh) accumulates Power over Time.
            </p>
          </div>
          <div className="my-3">
            <AnimatedPowerGauge powerW={summary.instantaneousPowerW} isDark={isDark} />
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-teal-200/60 dark:border-teal-800/60 pt-3 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Daily Accumulated</span>
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {summary.totalDailyEnergyKwh.toFixed(2)} kWh
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Net Daily Cost</span>
              <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                ₹{summary.netDailyCost.toFixed(2)}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Highest Consumer + Manual vs Optimized Comparison */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26, delay: 0.06 }}
          className="lg:col-span-4 pastel-surface-tint-peach rounded-2xl p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Cost & Top Consumer Spotlight
          </h2>

          {summary.highestConsumer ? (
            <div className="rounded-xl border border-amber-200/90 bg-white/90 p-3.5 shadow-2xs dark:border-amber-700/60 dark:bg-slate-900/80">
              <div className="flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
                <span className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Highest-Consuming Appliance
                </span>
                <span className="font-mono font-bold">
                  {summary.highestConsumer.currentPowerW} W
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {summary.highestConsumer.name}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {summary.highestConsumer.dailyKwh.toFixed(2)} kWh/day · ₹
                {summary.highestConsumer.dailyCost.toFixed(2)} gross
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white/80 p-3.5 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400">
              All appliances are currently OFF.
            </div>
          )}

          {/* Manual vs Optimized Delta */}
          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3.5 space-y-2 shadow-2xs dark:border-slate-700/75 dark:bg-slate-900/80">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Baseline vs Current Simulation
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                Baseline ({baselineSnapshot.label})
              </span>
              <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                {baselineSnapshot.dailyEnergyKwh.toFixed(2)} kWh · ₹
                {baselineSnapshot.netDailyCost.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Current Active State</span>
              <span className="font-mono font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                {summary.totalDailyEnergyKwh.toFixed(2)} kWh · ₹{summary.netDailyCost.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200/75 dark:border-slate-700/70 pt-2 text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Net Daily Difference</span>
              <span
                className={`font-mono tabular-nums ${
                  costSaved >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {costSaved >= 0
                  ? `-₹${costSaved.toFixed(2)} saved/day`
                  : `+₹${Math.abs(costSaved).toFixed(2)} higher`}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 font-mono text-[11px] text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-200">
            E (kWh) = P (W) × t (h) / 1000 · Cost (₹) = Σ (Grid_kWh × Tariff)
          </div>
        </motion.div>

        {/* Configurable Time-of-Use Tariff Editor */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26, delay: 0.12 }}
          className="lg:col-span-4 pastel-surface-tint-lilac rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Simulated Electricity Tariff (INR)
            </h2>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(TARIFF_PRESETS) as Array<keyof typeof TARIFF_PRESETS>).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTariffPreset(preset)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  tariff.presetName === preset
                    ? 'bg-violet-600 text-white shadow-xs dark:bg-violet-500'
                    : 'border border-slate-200 bg-white/90 text-slate-700 hover:border-violet-300 hover:text-violet-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-violet-500 dark:hover:text-violet-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-emerald-800 dark:text-emerald-300">
                  Off-Peak (00:00–06:59, 22:00–23:59)
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  ₹{tariff.offPeakRate.toFixed(2)}/kWh
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={0.5}
                value={tariff.offPeakRate}
                onChange={(e) => updateTariff({ offPeakRate: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-amber-800 dark:text-amber-300">
                  Mid-Peak (07:00–16:59)
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  ₹{tariff.midPeakRate.toFixed(2)}/kWh
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={14}
                step={0.5}
                value={tariff.midPeakRate}
                onChange={(e) => updateTariff({ midPeakRate: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-rose-700 dark:text-rose-300">
                  Peak Hours (17:00–21:59)
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  ₹{tariff.peakRate.toFixed(2)}/kWh
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={22}
                step={0.5}
                value={tariff.peakRate}
                onChange={(e) => updateTariff({ peakRate: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>
        </motion.div>
      </div>

      {/* 24-Hour Load, Solar & Tariff Composed Chart */}
      <div className="pastel-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              24-Hour Household Load, Solar Generation & Tariff Curve
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Computed directly from active appliance schedules, rated wattages, and simulated rooftop solar availability.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-500" /> Household Load (kW)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Simulated Solar (kW)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Tariff (₹/kWh)
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={summary.hourly} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
              <XAxis dataKey="label" tick={{ fill: chartTheme.axisTick, fontSize: 11 }} interval={2} />
              <YAxis yAxisId="kw" tick={{ fill: chartTheme.axisTick, fontSize: 11 }} unit=" kW" />
              <YAxis
                yAxisId="tariff"
                orientation="right"
                tick={{ fill: chartTheme.tariffTick, fontSize: 11 }}
                unit="₹"
                domain={[0, 22]}
              />
              <Tooltip contentStyle={chartTheme.tooltipStyle} />
              <Area
                yAxisId="kw"
                type="monotone"
                dataKey="solarKw"
                name="Simulated Solar (kW)"
                stroke="#F59E0B"
                fill={isDark ? '#B45309' : '#FDE68A'}
                fillOpacity={isDark ? 0.35 : 0.5}
              />
              <Bar
                yAxisId="kw"
                dataKey="loadKw"
                name="Household Load (kW)"
                fill="#14B8A6"
                radius={[6, 6, 0, 0]}
              />
              <Line
                yAxisId="tariff"
                type="stepAfter"
                dataKey="tariff"
                name="Tariff (₹/kWh)"
                stroke={isDark ? '#FB7185' : '#E11D48'}
                strokeWidth={2.2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row: Appliance-Wise Consumption Chart + Saving Opportunities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 pastel-surface rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Appliance-Wise Daily Energy Consumption (kWh)
          </h3>
          <p className="mb-4 text-xs text-slate-600 dark:text-slate-300">
            Ranked highest to lowest using E = P × t / 1000.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.applianceBreakdown.filter((a) => a.dailyKwh > 0)}
                layout="vertical"
                margin={{ top: 0, right: 20, left: 20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={chartTheme.gridStroke}
                  horizontal={false}
                />
                <XAxis type="number" tick={{ fill: chartTheme.axisTick, fontSize: 11 }} unit=" kWh" />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={110}
                  tick={{ fill: chartTheme.axisLabelStrong, fontSize: 11 }}
                />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Bar
                  dataKey="dailyKwh"
                  name="Daily Energy (kWh)"
                  fill={isDark ? '#2DD4BF' : '#0D9488'}
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 pastel-surface-tint-mint rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
              <Lightbulb className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Energy-Saving Opportunities
            </h3>
          </div>
          <div className="space-y-3">
            {opportunities.map((tip, idx) => (
              <motion.div
                key={idx}
                whileHover={{ x: 3 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                className="rounded-xl border border-teal-200/70 bg-white/90 p-3.5 space-y-2 shadow-2xs dark:border-teal-800/60 dark:bg-slate-900/80"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Zap className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  {tip.title}
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {tip.detail}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection(tip.target)}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-200 cursor-pointer"
                >
                  {tip.actionLabel} →
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
