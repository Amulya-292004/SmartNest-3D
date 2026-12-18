import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Play } from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import { simulateDailyEnergy } from '../../simulation/energyModel';
import { evaluateMamdaniFuzzy } from '../../algorithms/fuzzyLogic';
import { exportAnalyticsCsv } from '../../utils/exportCsv';
import { getChartTheme } from '../../utils/chartTheme';

const SOURCE_COLORS = ['#F59E0B', '#10B981', '#3B82F6'];

export function AnalyticsModule() {
  const {
    appliances,
    rooms,
    tariff,
    solarBattery,
    simHour,
    fuzzyInputs,
    baselineSnapshot,
    gaHistory,
    theme,
    runQuickGAOptimization,
  } = useHomeStore();

  const isDark = theme === 'dark';
  const chartTheme = useMemo(() => getChartTheme(isDark), [isDark]);

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const fuzzy = useMemo(
    () => evaluateMamdaniFuzzy(fuzzyInputs, appliances, rooms),
    [fuzzyInputs, appliances, rooms]
  );

  const sourceMix = useMemo(
    () =>
      [
        { name: 'Direct Solar PV', value: Number(summary.solarSelfConsumedKwh.toFixed(2)) },
        { name: 'Battery Discharged', value: Number(summary.batteryDischargedKwh.toFixed(2)) },
        { name: 'Utility Grid Import', value: Number(summary.gridImportKwh.toFixed(2)) },
      ].filter((s) => s.value > 0),
    [summary]
  );

  const comparisonData = useMemo(
    () => [
      {
        metric: 'Daily Energy (kWh)',
        Baseline: Number(baselineSnapshot.dailyEnergyKwh.toFixed(2)),
        Current: Number(summary.totalDailyEnergyKwh.toFixed(2)),
      },
      {
        metric: 'Daily Net Cost (₹)',
        Baseline: Number(baselineSnapshot.netDailyCost.toFixed(2)),
        Current: Number(summary.netDailyCost.toFixed(2)),
      },
      {
        metric: 'Monthly Est. (₹ ÷ 20)',
        Baseline: Number(((baselineSnapshot.netDailyCost * 30) / 20).toFixed(2)),
        Current: Number(((summary.netDailyCost * 30) / 20).toFixed(2)),
      },
    ],
    [baselineSnapshot, summary]
  );

  const dailySavedKwh = baselineSnapshot.dailyEnergyKwh - summary.totalDailyEnergyKwh;
  const dailySavedCost = baselineSnapshot.netDailyCost - summary.netDailyCost;

  return (
    <div className="space-y-6">
      {/* Header & CSV Export */}
      <div className="pastel-surface-tint-mint flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Energy Analytics & Soft Computing Reports
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            All metrics and charts are computed live from current simulation state in Indian Rupees (₹). Simulated savings are educational projections and do not guarantee real-world utility billing outcomes.
          </p>
        </div>
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => exportAnalyticsCsv(summary, baselineSnapshot, fuzzy, gaHistory)}
          className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          Download CSV Report
        </motion.button>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {[
          {
            label: 'Total Energy',
            value: `${summary.totalDailyEnergyKwh.toFixed(2)} kWh`,
            tone: 'text-slate-900 dark:text-slate-100',
            surface: 'pastel-surface',
          },
          {
            label: 'Net Daily Cost',
            value: `₹${summary.netDailyCost.toFixed(2)}`,
            tone: 'text-emerald-700 dark:text-emerald-300',
            surface: 'pastel-surface-tint-mint',
          },
          {
            label: 'Solar Contribution',
            value: `${summary.solarSharePercent.toFixed(1)}%`,
            tone: 'text-amber-700 dark:text-amber-300',
            surface: 'pastel-surface-tint-peach',
          },
          {
            label: 'Grid Consumption',
            value: `${summary.gridImportKwh.toFixed(2)} kWh`,
            tone: 'text-blue-700 dark:text-blue-300',
            surface: 'pastel-surface',
          },
          {
            label: 'Battery Status',
            value: `${Math.round(solarBattery.batterySocPercent)}% SoC`,
            tone: 'text-emerald-700 dark:text-emerald-300',
            surface: 'pastel-surface-tint-mint',
          },
          {
            label: 'Energy / Cost Saved',
            value: `${dailySavedKwh >= 0 ? '-' : '+'}${Math.abs(dailySavedKwh).toFixed(1)} kWh · ₹${Math.abs(dailySavedCost).toFixed(2)}`,
            tone:
              dailySavedCost >= 0
                ? 'text-teal-700 dark:text-teal-300'
                : 'text-amber-700 dark:text-amber-300',
            surface: 'pastel-surface-tint-lilac',
          },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26, delay: idx * 0.04 }}
            whileHover={{ y: -2 }}
            className={`${kpi.surface} rounded-2xl p-3.5`}
          >
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className={`mt-1.5 font-mono text-base font-bold tabular-nums ${kpi.tone}`}>
              {kpi.value}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Manual vs Optimized Comparison */}
        <div className="lg:col-span-6 pastel-surface rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Manual Baseline vs Current Optimized Comparison
          </h3>
          <p className="mb-4 text-xs text-slate-600 dark:text-slate-300">
            Baseline ({baselineSnapshot.label}) compared against current active smart-home configuration.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                <XAxis dataKey="metric" tick={{ fill: chartTheme.axisLabelStrong, fontSize: 11 }} />
                <YAxis tick={{ fill: chartTheme.axisTick, fontSize: 11 }} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Bar
                  dataKey="Baseline"
                  fill={isDark ? '#64748B' : '#94A3B8'}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Current"
                  fill={isDark ? '#2DD4BF' : '#0D9488'}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Energy Source Mix Donut */}
        <div className="lg:col-span-6 pastel-surface rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Daily Energy Source Mix (kWh)
          </h3>
          <p className="mb-4 text-xs text-slate-600 dark:text-slate-300">
            Breakdown of household demand supplied by rooftop solar, home battery storage, and utility grid.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceMix}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={4}
                  >
                    {sourceMix.map((_, idx) => (
                      <Cell key={idx} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTheme.tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3 text-xs">
              {sourceMix.map((s, idx) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2"
                >
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }}
                    />
                    {s.name}
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {s.value.toFixed(2)} kWh
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* GA Progress & Fuzzy Recommendations Report */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 pastel-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                GA Optimization Progress
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Best daily net cost evolution across Genetic Algorithm generations.
              </p>
            </div>
            {gaHistory.length <= 1 && (
              <button
                type="button"
                onClick={() => runQuickGAOptimization()}
                className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400 dark:text-slate-950 transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" /> Run GA Now
              </button>
            )}
          </div>
          {gaHistory.length > 1 ? (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gaHistory} margin={{ top: 6, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                  <XAxis dataKey="generation" tick={{ fill: chartTheme.axisTick, fontSize: 11 }} />
                  <YAxis tick={{ fill: chartTheme.axisTick, fontSize: 11 }} unit="₹" />
                  <Tooltip contentStyle={chartTheme.tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="bestNetCost"
                    name="Best Net Cost (₹)"
                    stroke={isDark ? '#34D399' : '#059669'}
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="avgNetCost"
                    name="Average Net Cost (₹)"
                    stroke={isDark ? '#A78BFA' : '#7C3AED'}
                    strokeWidth={1.8}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-44 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/80 text-xs text-slate-500 dark:border-slate-700/80 dark:bg-slate-900/60 dark:text-slate-400">
              Click "Run GA Now" or visit the Genetic Algorithm Studio to generate convergence data.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 pastel-surface-tint-lilac rounded-2xl p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Active Mamdani Fuzzy Logic Summary
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">{fuzzy.summaryMessage}</p>
          <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
            {fuzzy.recommendations.slice(0, 6).map((rec) => (
              <div
                key={rec.applianceId}
                className="flex items-center justify-between gap-2 rounded-xl border border-violet-200/70 bg-white/95 px-3 py-2 text-xs shadow-2xs dark:border-violet-800/60 dark:bg-slate-900/80"
              >
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {rec.applianceName}
                </span>
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">
                  {rec.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Complete Appliance Usage Table */}
      <section className="pastel-surface rounded-2xl p-5">
        <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-slate-100">
          Complete Appliance-Wise Consumption Report
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Appliance</th>
                <th className="py-2 px-3 font-semibold">State</th>
                <th className="py-2 px-3 text-right font-semibold">Live Power</th>
                <th className="py-2 px-3 text-right font-semibold">Duration</th>
                <th className="py-2 px-3 text-right font-semibold">Daily Energy</th>
                <th className="py-2 px-3 text-right font-semibold">Share</th>
                <th className="py-2 pl-3 text-right font-semibold">Gross Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
              {summary.applianceBreakdown.map((item) => (
                <tr
                  key={item.id}
                  className="text-slate-700 hover:bg-slate-50/75 dark:text-slate-300 dark:hover:bg-slate-800/50"
                >
                  <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900 dark:text-slate-100">
                    {item.name}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={
                        item.isOn
                          ? 'font-bold text-teal-700 dark:text-teal-300'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {item.isOn ? 'ON' : 'OFF'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">{item.currentPowerW.toFixed(0)} W</td>
                  <td className="py-2.5 px-3 text-right">{item.durationHours} h</td>
                  <td className="py-2.5 px-3 text-right">{item.dailyKwh.toFixed(2)} kWh</td>
                  <td className="py-2.5 px-3 text-right">{item.sharePercent.toFixed(1)}%</td>
                  <td className="py-2.5 pl-3 text-right font-bold text-emerald-700 dark:text-emerald-300">
                    ₹{item.dailyCost.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
