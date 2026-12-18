import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BatteryCharging, Info, ShieldCheck, Sun, Zap } from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import { simulateDailyEnergy } from '../../simulation/energyModel';
import { WEATHER_PRESETS } from '../../simulation/solarBatteryModel';
import { formatHourLabel } from '../../simulation/tariffModel';
import { SolarBatteryConfig } from '../../types/smartHome';
import { getChartTheme } from '../../utils/chartTheme';

export function SolarBatteryModule() {
  const {
    appliances,
    tariff,
    solarBattery,
    simHour,
    theme,
    setWeatherPreset,
    updateSolarBattery,
    setSimHour,
  } = useHomeStore();

  const isDark = theme === 'dark';
  const chartTheme = useMemo(() => getChartTheme(isDark), [isDark]);

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const flow = summary.currentHourFlow;
  const batteryStatus =
    flow.solarToBatteryKw > 0.01
      ? `Charging (+${flow.solarToBatteryKw.toFixed(2)} kW)`
      : flow.batteryToLoadKw > 0.01
      ? `Discharging (-${flow.batteryToLoadKw.toFixed(2)} kW)`
      : 'Standby (0.00 kW)';

  const solarActive = flow.solarKw > 0.01;
  const loadActive = flow.loadKw > 0.01;
  const chargingActive = flow.solarToBatteryKw > 0.01;
  const dischargingActive = flow.batteryToLoadKw > 0.01;
  const gridActive = flow.gridToLoadKw > 0.01;
  const inactiveStroke = isDark ? '#334155' : '#CBD5E1';
  const particleStroke = isDark ? '#0F172A' : '#FFFFFF';

  return (
    <div className="space-y-6">
      {/* Simulated Data Transparency Banner */}
      <div className="pastel-surface-tint-peach flex items-start gap-3 rounded-2xl px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <strong className="text-amber-900 dark:text-amber-200">Simulated Renewable Model:</strong> All solar irradiance curves, rooftop PV output, and LiFePO4 battery state-of-charge flows are simulated in-browser using a sinusoidal daytime irradiance curve, {Math.round(solarBattery.efficiency * 100)}% conversion efficiency, {solarBattery.maxChargeKw} kW charge/discharge C-rate limits, and strict hourly energy conservation.
        </div>
      </div>

      {/* Interactive Power Flow SVG + Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Animated SVG Energy Flow Diagram */}
        <section className="lg:col-span-7 pastel-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Live Simulated Energy Flow Balance ({formatHourLabel(simHour)})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Energy particles travel dynamically along active power transfer channels.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Balance Error: {summary.conservationErrorKw.toFixed(4)} kW
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-sky-50/80 via-white to-emerald-50/75 p-3 dark:border-slate-700/80 dark:from-slate-900/95 dark:via-slate-900 dark:to-teal-950/50">
            <svg viewBox="0 0 640 310" className="w-full h-auto">
              {/* Connection Paths */}
              {/* Solar -> Inverter */}
              <path
                d="M 160 72 L 290 155"
                fill="none"
                stroke={solarActive ? '#F59E0B' : inactiveStroke}
                strokeWidth={solarActive ? 4 : 2}
                strokeDasharray={solarActive ? '8 6' : undefined}
                className={solarActive ? 'animate-dash-flow' : undefined}
              />
              {solarActive && (
                <>
                  <circle r="5.5" fill="#F59E0B" stroke={particleStroke} strokeWidth="1.5">
                    <animateMotion dur="1.6s" repeatCount="indefinite" path="M 160 72 L 290 155" />
                  </circle>
                  <circle r="4" fill="#FDE047">
                    <animateMotion dur="1.6s" begin="0.8s" repeatCount="indefinite" path="M 160 72 L 290 155" />
                  </circle>
                </>
              )}

              {/* Inverter -> Appliances */}
              <path
                d="M 350 155 L 475 72"
                fill="none"
                stroke={loadActive ? (isDark ? '#2DD4BF' : '#0D9488') : inactiveStroke}
                strokeWidth={loadActive ? 4 : 2}
                strokeDasharray={loadActive ? '8 6' : undefined}
                className={loadActive ? 'animate-dash-flow' : undefined}
              />
              {loadActive && (
                <>
                  <circle r="5.5" fill="#14B8A6" stroke={particleStroke} strokeWidth="1.5">
                    <animateMotion dur="1.5s" repeatCount="indefinite" path="M 350 155 L 475 72" />
                  </circle>
                  <circle r="4" fill="#5EEAD4">
                    <animateMotion dur="1.5s" begin="0.75s" repeatCount="indefinite" path="M 350 155 L 475 72" />
                  </circle>
                </>
              )}

              {/* Inverter <-> Battery */}
              <path
                d="M 290 155 L 160 238"
                fill="none"
                stroke={
                  chargingActive
                    ? '#F59E0B'
                    : dischargingActive
                    ? '#10B981'
                    : inactiveStroke
                }
                strokeWidth={chargingActive || dischargingActive ? 4 : 2}
                strokeDasharray={chargingActive || dischargingActive ? '8 6' : undefined}
                className={chargingActive || dischargingActive ? 'animate-dash-flow' : undefined}
              />
              {chargingActive && (
                <circle r="5.5" fill="#F59E0B" stroke={particleStroke} strokeWidth="1.5">
                  <animateMotion dur="1.8s" repeatCount="indefinite" path="M 290 155 L 160 238" />
                </circle>
              )}
              {dischargingActive && (
                <circle r="5.5" fill="#10B981" stroke={particleStroke} strokeWidth="1.5">
                  <animateMotion dur="1.8s" repeatCount="indefinite" path="M 160 238 L 290 155" />
                </circle>
              )}

              {/* Grid -> Inverter */}
              <path
                d="M 475 238 L 350 155"
                fill="none"
                stroke={gridActive ? (isDark ? '#60A5FA' : '#2563EB') : inactiveStroke}
                strokeWidth={gridActive ? 4 : 2}
                strokeDasharray={gridActive ? '8 6' : undefined}
                className={gridActive ? 'animate-dash-flow' : undefined}
              />
              {gridActive && (
                <>
                  <circle r="5.5" fill="#3B82F6" stroke={particleStroke} strokeWidth="1.5">
                    <animateMotion dur="1.7s" repeatCount="indefinite" path="M 475 238 L 350 155" />
                  </circle>
                  <circle r="4" fill="#93C5FD">
                    <animateMotion dur="1.7s" begin="0.85s" repeatCount="indefinite" path="M 475 238 L 350 155" />
                  </circle>
                </>
              )}

              {/* Node 1: Rooftop Solar PV */}
              <g transform="translate(20, 28)">
                <rect
                  width="150"
                  height="86"
                  rx="14"
                  fill={isDark ? '#251E13' : '#FFFBEB'}
                  stroke="#F59E0B"
                  strokeWidth="1.6"
                />
                <text x="14" y="25" className="fill-amber-800 dark:fill-amber-300 text-[12px] font-bold">
                  Rooftop Solar PV
                </text>
                <text x="14" y="51" className="fill-slate-900 dark:fill-slate-100 font-mono text-[18px] font-bold">
                  {flow.solarKw.toFixed(2)} kW
                </text>
                <text x="14" y="71" className="fill-slate-600 dark:fill-slate-400 font-mono text-[10px]">
                  Surplus: {flow.remainingSolarKw.toFixed(2)} kW
                </text>
              </g>

              {/* Node 2: Household Demand */}
              <g transform="translate(470, 28)">
                <rect
                  width="150"
                  height="86"
                  rx="14"
                  fill={isDark ? '#102626' : '#F0FDFA'}
                  stroke="#14B8A6"
                  strokeWidth="1.6"
                />
                <text x="14" y="25" className="fill-teal-800 dark:fill-teal-300 text-[12px] font-bold">
                  Home Appliances
                </text>
                <text x="14" y="51" className="fill-slate-900 dark:fill-slate-100 font-mono text-[18px] font-bold">
                  {flow.loadKw.toFixed(2)} kW
                </text>
                <text x="14" y="71" className="fill-slate-600 dark:fill-slate-400 font-mono text-[10px]">
                  From Solar: {flow.solarToLoadKw.toFixed(2)} kW
                </text>
              </g>

              {/* Central Hybrid Inverter Hub */}
              <g transform="translate(264, 122)">
                <rect
                  width="112"
                  height="66"
                  rx="14"
                  fill={isDark ? '#1E1833' : '#F5F3FF'}
                  stroke={isDark ? '#A78BFA' : '#8B5CF6'}
                  strokeWidth="1.8"
                />
                <text
                  x="56"
                  y="29"
                  textAnchor="middle"
                  className="fill-violet-900 dark:fill-violet-200 text-[11px] font-bold"
                >
                  Hybrid Inverter
                </text>
                <text
                  x="56"
                  y="48"
                  textAnchor="middle"
                  className="fill-violet-700 dark:fill-violet-300 font-mono text-[10px] font-semibold"
                >
                  η = {Math.round(solarBattery.efficiency * 100)}%
                </text>
              </g>

              {/* Node 3: Battery Storage */}
              <g transform="translate(20, 198)">
                <rect
                  width="150"
                  height="86"
                  rx="14"
                  fill={isDark ? '#0F2520' : '#ECFDF5'}
                  stroke="#10B981"
                  strokeWidth="1.6"
                />
                <text x="14" y="25" className="fill-emerald-800 dark:fill-emerald-300 text-[12px] font-bold">
                  Battery Storage
                </text>
                <text x="14" y="51" className="fill-slate-900 dark:fill-slate-100 font-mono text-[18px] font-bold">
                  {Math.round(solarBattery.batterySocPercent)}% SoC
                </text>
                <text x="14" y="71" className="fill-slate-600 dark:fill-slate-400 font-mono text-[10px]">
                  {batteryStatus}
                </text>
              </g>

              {/* Node 4: Utility Grid */}
              <g transform="translate(470, 198)">
                <rect
                  width="150"
                  height="86"
                  rx="14"
                  fill={isDark ? '#132036' : '#EFF6FF'}
                  stroke="#3B82F6"
                  strokeWidth="1.6"
                />
                <text x="14" y="25" className="fill-blue-800 dark:fill-blue-300 text-[12px] font-bold">
                  Utility Grid
                </text>
                <text x="14" y="51" className="fill-slate-900 dark:fill-slate-100 font-mono text-[18px] font-bold">
                  {flow.gridToLoadKw.toFixed(2)} kW
                </text>
                <text x="14" y="71" className="fill-slate-600 dark:fill-slate-400 font-mono text-[10px]">
                  ₹{flow.tariff.toFixed(2)}/kWh ({flow.tariffTier})
                </text>
              </g>
            </svg>
          </div>

          {/* Exact Conservation Breakdown */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 text-xs">
            <div className="rounded-xl border border-amber-200/75 bg-amber-50/70 p-2.5 dark:border-amber-800/60 dark:bg-amber-950/40">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Solar → Load
              </div>
              <div className="mt-1 font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                {flow.solarToLoadKw.toFixed(2)} kW
              </div>
            </div>
            <div className="rounded-xl border border-amber-200/75 bg-yellow-50/70 p-2.5 dark:border-amber-800/60 dark:bg-yellow-950/35">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Solar → Battery
              </div>
              <div className="mt-1 font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                {flow.solarToBatteryKw.toFixed(2)} kW
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200/75 bg-emerald-50/70 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/40">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Battery → Load
              </div>
              <div className="mt-1 font-mono font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                {flow.batteryToLoadKw.toFixed(2)} kW
              </div>
            </div>
            <div className="rounded-xl border border-sky-200/75 bg-sky-50/70 p-2.5 dark:border-sky-800/60 dark:bg-sky-950/40">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Grid → Load
              </div>
              <div className="mt-1 font-mono font-bold text-blue-800 dark:text-blue-300 tabular-nums">
                {flow.gridToLoadKw.toFixed(2)} kW
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-2.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Surplus Solar
              </div>
              <div className="mt-1 font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                {flow.remainingSolarKw.toFixed(2)} kW
              </div>
            </div>
          </div>
        </section>

        {/* Solar & Battery Simulation Controls */}
        <section className="lg:col-span-5 pastel-surface-tint-peach rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
              <Sun className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Sunlight & Battery Controls
            </h3>
          </div>

          {/* Weather Presets */}
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(WEATHER_PRESETS) as Array<SolarBatteryConfig['weatherPreset']>).map(
              (preset) => {
                const active = solarBattery.weatherPreset === preset;
                return (
                  <motion.button
                    key={preset}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => setWeatherPreset(preset)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-100/90 text-amber-950 shadow-2xs dark:border-amber-500 dark:bg-amber-950/70 dark:text-amber-200'
                        : 'border-slate-200/85 bg-white/90 text-slate-700 hover:border-amber-300 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-amber-600'
                    }`}
                  >
                    <div>{preset}</div>
                    <div className="font-mono text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {WEATHER_PRESETS[preset].sunlightIntensity}% irradiance
                    </div>
                  </motion.button>
                );
              }
            )}
          </div>

          <div className="space-y-3 text-xs">
            <label className="block">
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Simulated Hour of Day
                </span>
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                  {formatHourLabel(simHour)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={23}
                value={simHour}
                onChange={(e) => setSimHour(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Sunlight Intensity
                </span>
                <span className="font-mono font-bold text-amber-800 dark:text-amber-300">
                  {solarBattery.sunlightIntensity}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={solarBattery.sunlightIntensity}
                onChange={(e) =>
                  updateSolarBattery({ sunlightIntensity: Number(e.target.value) })
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Rooftop Solar Array Peak Capacity
                </span>
                <span className="font-mono font-bold text-amber-800 dark:text-amber-300">
                  {solarBattery.panelPeakKw.toFixed(1)} kW
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                step={0.5}
                value={solarBattery.panelPeakKw}
                onChange={(e) => updateSolarBattery({ panelPeakKw: Number(e.target.value) })}
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Battery Initial State of Charge
                </span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {Math.round(solarBattery.batterySocPercent)}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={1}
                value={Math.round(solarBattery.batterySocPercent)}
                onChange={(e) =>
                  updateSolarBattery({ batterySocPercent: Number(e.target.value) })
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Battery Capacity
                </span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {solarBattery.batteryCapacityKwh.toFixed(0)} kWh
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={20}
                step={1}
                value={solarBattery.batteryCapacityKwh}
                onChange={(e) =>
                  updateSolarBattery({ batteryCapacityKwh: Number(e.target.value) })
                }
                className="w-full"
              />
            </label>
          </div>

          {/* Daily Totals Summary */}
          <div className="grid grid-cols-3 gap-2 border-t border-amber-200/70 dark:border-amber-800/60 pt-3 text-center text-xs">
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/75 py-2">
              <div className="text-slate-500 dark:text-slate-400">Solar Gen</div>
              <div className="font-mono font-bold text-amber-700 dark:text-amber-300">
                {summary.solarGeneratedKwh.toFixed(1)} kWh
              </div>
            </div>
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/75 py-2">
              <div className="text-slate-500 dark:text-slate-400">Batt Used</div>
              <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                {summary.batteryDischargedKwh.toFixed(1)} kWh
              </div>
            </div>
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/75 py-2">
              <div className="text-slate-500 dark:text-slate-400">Grid Import</div>
              <div className="font-mono font-bold text-blue-700 dark:text-blue-300">
                {summary.gridImportKwh.toFixed(1)} kWh
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 24-Hour Solar, Battery SoC & Grid Balance Chart */}
      <section className="pastel-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              24-Hour Simulated Solar Generation, Grid Import & Battery State of Charge
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Tracks hourly charging from surplus solar and discharging during evening peak demand.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> Solar (kW)
            </span>
            <span className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> Grid Import (kW)
            </span>
            <span className="flex items-center gap-1.5">
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Battery SoC (%)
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
                yAxisId="soc"
                orientation="right"
                domain={[0, 100]}
                tick={{ fill: chartTheme.emeraldTick, fontSize: 11 }}
                unit="%"
              />
              <Tooltip contentStyle={chartTheme.tooltipStyle} />
              <Area
                yAxisId="kw"
                type="monotone"
                dataKey="solarKw"
                name="Simulated Solar (kW)"
                stroke="#F59E0B"
                fill={isDark ? '#B45309' : '#FDE68A'}
                fillOpacity={isDark ? 0.35 : 0.55}
              />
              <Area
                yAxisId="kw"
                type="monotone"
                dataKey="gridToLoadKw"
                name="Grid Import (kW)"
                stroke={isDark ? '#60A5FA' : '#2563EB'}
                fill={isDark ? '#1D4ED8' : '#BFDBFE'}
                fillOpacity={isDark ? 0.35 : 0.45}
              />
              <Line
                yAxisId="soc"
                type="monotone"
                dataKey="batterySocEnd"
                name="Battery SoC (%)"
                stroke={isDark ? '#34D399' : '#059669'}
                strokeWidth={2.6}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
