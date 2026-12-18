import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Cpu, RefreshCw, Sparkles } from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import { evaluateMamdaniFuzzy } from '../../algorithms/fuzzyLogic';
import { INPUT_FUZZY_SETS, triangularMF } from '../../algorithms/membershipFunctions';
import { DefuzzifiedOutput } from '../../types/smartHome';
import { getChartTheme } from '../../utils/chartTheme';

/**
 * Interactive SVG plot of triangular membership functions with crisp input marker
 * and live membership degree points.
 */
function MembershipPlot({
  variableKey,
  crispValue,
  degrees,
  isDark,
}: {
  variableKey: keyof typeof INPUT_FUZZY_SETS;
  crispValue: number;
  degrees: Record<string, number>;
  isDark: boolean;
}) {
  const def = INPUT_FUZZY_SETS[variableKey];
  const width = 320;
  const height = 132;
  const padL = 28;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toX = (val: number) =>
    padL + ((val - def.min) / (def.max - def.min)) * plotW;
  const toY = (mu: number) => padT + (1 - mu) * plotH;

  const clampedX = Math.max(def.min, Math.min(def.max, crispValue));
  const markerX = toX(clampedX);

  return (
    <div className="rounded-xl border border-slate-200/85 bg-white/95 p-3.5 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/85">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-bold text-slate-800 dark:text-slate-100">{def.name}</span>
        <span className="font-mono font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
          {variableKey === 'tariff'
            ? `₹${crispValue.toFixed(2)} /kWh`
            : `${crispValue} ${def.unit}`}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32">
        {/* Horizontal grid lines at mu = 0, 0.5, 1.0 */}
        {[0, 0.5, 1].map((mu) => (
          <g key={mu}>
            <line
              x1={padL}
              x2={width - padR}
              y1={toY(mu)}
              y2={toY(mu)}
              stroke={isDark ? '#1E293B' : '#E2E8F0'}
              strokeDasharray={mu === 0 ? undefined : '3 3'}
            />
            <text
              x={padL - 5}
              y={toY(mu) + 3}
              textAnchor="end"
              className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]"
            >
              {mu.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Triangular MF Curves */}
        {def.sets.map((s) => {
          const pts: string[] = [];
          const steps = 40;
          for (let i = 0; i <= steps; i++) {
            const xVal = def.min + (i / steps) * (def.max - def.min);
            const yVal = triangularMF(xVal, s.a, s.b, s.c);
            pts.push(`${toX(xVal).toFixed(1)},${toY(yVal).toFixed(1)}`);
          }
          const areaPts = `${toX(def.min).toFixed(1)},${toY(0).toFixed(1)} ${pts.join(' ')} ${toX(def.max).toFixed(1)},${toY(0).toFixed(1)}`;
          return (
            <g key={s.term}>
              <polygon points={areaPts} fill={s.color} fillOpacity={isDark ? 0.22 : 0.18} />
              <polyline
                points={pts.join(' ')}
                fill="none"
                stroke={s.color}
                strokeWidth="2.2"
              />
            </g>
          );
        })}

        {/* Vertical Crisp Input Line */}
        <line
          x1={markerX}
          x2={markerX}
          y1={padT}
          y2={height - padB}
          stroke={isDark ? '#F8FAFC' : '#0F172A'}
          strokeWidth="1.6"
          strokeDasharray="4 2"
        />

        {/* Active Membership Dots */}
        {def.sets.map((s) => {
          const mu = degrees[s.term] ?? 0;
          if (mu <= 0.001) return null;
          return (
            <circle
              key={s.term}
              cx={markerX}
              cy={toY(mu)}
              r="4.5"
              fill={s.color}
              stroke={isDark ? '#0F172A' : '#FFFFFF'}
              strokeWidth="2"
            />
          );
        })}

        {/* Axis min / mid / max labels */}
        <text
          x={padL}
          y={height - 6}
          className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]"
        >
          {variableKey === 'tariff' ? `₹${def.min}` : def.min}
        </text>
        <text
          x={padL + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]"
        >
          {variableKey === 'tariff'
            ? `₹${((def.min + def.max) / 2).toFixed(0)}`
            : ((def.min + def.max) / 2).toFixed(0)}
        </text>
        <text
          x={width - padR}
          y={height - 6}
          textAnchor="end"
          className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]"
        >
          {variableKey === 'tariff' ? `₹${def.max}` : def.max}
        </text>
      </svg>

      {/* Computed Membership Degrees */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px]">
        {def.sets.map((s) => {
          const val = degrees[s.term] ?? 0;
          return (
            <div key={s.term} className="flex items-center gap-1.5 font-mono tabular-nums">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-slate-500 dark:text-slate-400">{s.label}:</span>
              <span
                className={
                  val > 0
                    ? 'font-bold text-slate-900 dark:text-slate-100'
                    : 'text-slate-400 dark:text-slate-500'
                }
              >
                {val.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FuzzyLabModule() {
  const {
    fuzzyInputs,
    appliances,
    rooms,
    theme,
    updateFuzzyInputs,
    syncFuzzyInputsFromHome,
    applyFuzzyRecommendations,
  } = useHomeStore();

  const isDark = theme === 'dark';
  const chartTheme = useMemo(() => getChartTheme(isDark), [isDark]);

  const [showAllRules, setShowAllRules] = useState(false);
  const [selectedOutputVar, setSelectedOutputVar] =
    useState<DefuzzifiedOutput['variable']>('cooling');

  const result = useMemo(
    () => evaluateMamdaniFuzzy(fuzzyInputs, appliances, rooms),
    [fuzzyInputs, appliances, rooms]
  );

  const displayedRules = showAllRules ? result.rules : result.activeRules;
  const activeOutput = result.outputs[selectedOutputVar];

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="pastel-surface-tint-lilac flex flex-wrap items-start justify-between gap-4 rounded-2xl p-5">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
            <Cpu className="h-4 w-4" />
            <span>Soft Computing Module 1 · Mamdani Fuzzy Inference System (FIS)</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            Fuzzy Logic Decision Laboratory
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Unlike rigid ON/OFF thermostats, Mamdani Fuzzy Logic converts real home measurements into linguistic degrees (Fuzzification), evaluates 22 human-readable IF–THEN rules using Min-AND / Max-OR operators, aggregates clipped output curves, and computes crisp control actions via Centroid Defuzzification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={syncFuzzyInputsFromHome}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-violet-300 hover:text-violet-900 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:border-violet-500 dark:hover:text-violet-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync From Home
          </motion.button>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={applyFuzzyRecommendations}
            className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400 dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Apply Recommendations to 3D Home
          </motion.button>
        </div>
      </div>

      {/* Step 1: Crisp Inputs & Live Triangular Fuzzification */}
      <section className="pastel-surface rounded-2xl p-5 space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            1. Crisp Inputs & Triangular Fuzzification
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Drag any slider to watch membership degrees μ(x), rule firing strengths, and centroid defuzzification update immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="rounded-xl border border-sky-200/80 bg-sky-50/55 p-3.5 text-xs dark:border-sky-800/60 dark:bg-sky-950/40">
            <div className="flex justify-between font-semibold">
              <span className="text-slate-700 dark:text-slate-200">Room Temperature</span>
              <span className="font-mono text-teal-800 dark:text-teal-300 tabular-nums">
                {fuzzyInputs.temperature.toFixed(1)} °C
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={40}
              step={0.5}
              value={fuzzyInputs.temperature}
              onChange={(e) => updateFuzzyInputs({ temperature: Number(e.target.value) })}
              className="mt-2.5 w-full"
            />
          </label>

          <label className="rounded-xl border border-emerald-200/80 bg-emerald-50/55 p-3.5 text-xs dark:border-emerald-800/60 dark:bg-emerald-950/40">
            <div className="flex justify-between font-semibold">
              <span className="text-slate-700 dark:text-slate-200">Room Occupancy</span>
              <span className="font-mono text-emerald-800 dark:text-emerald-300 tabular-nums">
                {fuzzyInputs.occupancy} {fuzzyInputs.occupancy === 1 ? 'person' : 'people'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={1}
              value={fuzzyInputs.occupancy}
              onChange={(e) => updateFuzzyInputs({ occupancy: Number(e.target.value) })}
              className="mt-2.5 w-full"
            />
          </label>

          <label className="rounded-xl border border-rose-200/80 bg-rose-50/55 p-3.5 text-xs dark:border-rose-800/60 dark:bg-rose-950/40">
            <div className="flex justify-between font-semibold">
              <span className="text-slate-700 dark:text-slate-200">Electricity Tariff</span>
              <span className="font-mono text-rose-800 dark:text-rose-300 tabular-nums">
                ₹{fuzzyInputs.tariff.toFixed(2)} /kWh
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={18}
              step={0.5}
              value={fuzzyInputs.tariff}
              onChange={(e) => updateFuzzyInputs({ tariff: Number(e.target.value) })}
              className="mt-2.5 w-full"
            />
          </label>

          <label className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs dark:border-amber-800/60 dark:bg-amber-950/40">
            <div className="flex justify-between font-semibold">
              <span className="text-slate-700 dark:text-slate-200">Solar Availability</span>
              <span className="font-mono text-amber-800 dark:text-amber-300 tabular-nums">
                {fuzzyInputs.solarAvailability}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={fuzzyInputs.solarAvailability}
              onChange={(e) => updateFuzzyInputs({ solarAvailability: Number(e.target.value) })}
              className="mt-2.5 w-full"
            />
          </label>
        </div>

        {/* 4 Membership Function Graphs */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MembershipPlot
            variableKey="temperature"
            crispValue={fuzzyInputs.temperature}
            degrees={result.memberships.temperature}
            isDark={isDark}
          />
          <MembershipPlot
            variableKey="occupancy"
            crispValue={fuzzyInputs.occupancy}
            degrees={result.memberships.occupancy}
            isDark={isDark}
          />
          <MembershipPlot
            variableKey="tariff"
            crispValue={fuzzyInputs.tariff}
            degrees={result.memberships.tariff}
            isDark={isDark}
          />
          <MembershipPlot
            variableKey="solarAvailability"
            crispValue={fuzzyInputs.solarAvailability}
            degrees={result.memberships.solarAvailability}
            isDark={isDark}
          />
        </div>
      </section>

      {/* Step 2 & 3: Rule Firing Table + Centroid Defuzzification Curve */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Rule Inference Table */}
        <section className="lg:col-span-7 pastel-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                2. Rule Evaluation & Implication ({result.activeRules.length} of {result.rules.length} Fired)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                AND rules take min(μ₁, μ₂, …); OR rules take max(μ₁, μ₂, …).
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs dark:border-slate-700 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setShowAllRules(false)}
                className={`rounded-lg px-2.5 py-1 font-semibold cursor-pointer transition-colors ${
                  !showAllRules
                    ? 'bg-violet-600 text-white shadow-2xs dark:bg-violet-500'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Active ({result.activeRules.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAllRules(true)}
                className={`rounded-lg px-2.5 py-1 font-semibold cursor-pointer transition-colors ${
                  showAllRules
                    ? 'bg-violet-600 text-white shadow-2xs dark:bg-violet-500'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                All ({result.rules.length})
              </button>
            </div>
          </div>

          <div className="max-h-[370px] overflow-y-auto space-y-2 pr-1">
            {displayedRules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                  rule.active
                    ? 'border-violet-200/90 bg-violet-50/60 dark:border-violet-700/60 dark:bg-violet-950/45'
                    : 'border-slate-200/70 bg-slate-50/70 opacity-65 dark:border-slate-800 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-violet-800 dark:text-violet-300">
                    {rule.id} ({rule.operator})
                  </span>
                  <span className="font-mono font-bold tabular-nums text-teal-700 dark:text-teal-300">
                    α = {rule.firingStrength.toFixed(3)}
                  </span>
                </div>
                <div className="mt-1 text-slate-700 dark:text-slate-200">
                  <span className="text-slate-500 dark:text-slate-400">IF </span>
                  {rule.antecedentText}
                  <span className="text-slate-500 dark:text-slate-400"> THEN </span>
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                    {rule.consequentText}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-500"
                    animate={{ width: `${Math.round(rule.firingStrength * 100)}%` }}
                    transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Step 3: Aggregation & Centroid Defuzzification */}
        <section className="lg:col-span-5 pastel-surface-tint-lilac rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              3. Aggregation & Centroid Defuzzification
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Center of Gravity: y* = Σ(y · μ_agg(y)) / Σ μ_agg(y)
            </p>
          </div>

          {/* 4 Output Summary Selector Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.values(result.outputs) as DefuzzifiedOutput[]).map((out) => {
              const selected = selectedOutputVar === out.variable;
              return (
                <motion.button
                  key={out.variable}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setSelectedOutputVar(out.variable)}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-violet-400 bg-white shadow-sm dark:border-violet-400 dark:bg-slate-900'
                      : 'border-slate-200/80 bg-white/70 hover:border-violet-200 dark:border-slate-700/80 dark:bg-slate-900/60 dark:hover:border-violet-700'
                  }`}
                >
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {out.label}
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {out.crispValue.toFixed(1)}%
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300 truncate">
                    {out.linguisticSummary}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Aggregated Output Area Curve */}
          <div className="rounded-xl border border-violet-200/75 bg-white/95 p-3.5 shadow-2xs dark:border-violet-800/60 dark:bg-slate-900/85">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {activeOutput.label}
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                Centroid y* = {activeOutput.crispValue.toFixed(1)}%
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activeOutput.curve}
                  margin={{ top: 8, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                  <XAxis dataKey="x" tick={{ fill: chartTheme.axisTick, fontSize: 10 }} unit="%" />
                  <YAxis domain={[0, 1]} tick={{ fill: chartTheme.axisTick, fontSize: 10 }} />
                  <Tooltip contentStyle={{ ...chartTheme.tooltipStyle, fontSize: '11px' }} />
                  <Area
                    type="monotone"
                    dataKey="aggregated"
                    name="Aggregated μ(y)"
                    stroke={isDark ? '#A78BFA' : '#7C3AED'}
                    fill={isDark ? '#6D28D9' : '#DDD6FE'}
                    fillOpacity={isDark ? 0.45 : 0.7}
                  />
                  <ReferenceLine
                    x={Math.round(activeOutput.crispValue)}
                    stroke={isDark ? '#34D399' : '#059669'}
                    strokeWidth={2.2}
                    strokeDasharray="4 2"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* Step 4: Actionable Appliance Recommendations Derived From Fuzzy Outputs */}
      <section className="pastel-surface-tint-mint rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              4. Resulting Appliance Action Recommendations
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">{result.summaryMessage}</p>
          </div>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={applyFuzzyRecommendations}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Apply All to Smart Home
          </motion.button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {result.recommendations.map((rec) => (
            <motion.div
              key={rec.applianceId}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-teal-200/75 bg-white/95 p-3.5 text-xs shadow-2xs dark:border-teal-800/60 dark:bg-slate-900/80"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {rec.applianceName}
                </span>
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">
                  {rec.action}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {rec.reason}
              </p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
