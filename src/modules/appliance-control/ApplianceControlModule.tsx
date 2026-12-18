import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Power, Sliders, Zap } from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import { ROOM_LABELS } from '../../data/appliances';
import {
  getApplianceDailyCost,
  getApplianceDailyKwh,
  getAppliancePowerW,
  simulateDailyEnergy,
} from '../../simulation/energyModel';
import { formatHourLabel, getTariffTierForHour } from '../../simulation/tariffModel';
import { RoomId } from '../../types/smartHome';

export function ApplianceControlModule() {
  const {
    appliances,
    tariff,
    solarBattery,
    simHour,
    toggleAppliance,
    updateAppliance,
    setActiveSection,
    selectAppliance,
    setFocusedRoom,
  } = useHomeStore();

  const [roomFilter, setRoomFilter] = useState<'all' | Exclude<RoomId, 'exterior'>>('all');

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const filtered = useMemo(
    () =>
      roomFilter === 'all'
        ? appliances
        : appliances.filter((a) => a.roomId === roomFilter),
    [appliances, roomFilter]
  );

  const filterTabs: Array<{ id: 'all' | Exclude<RoomId, 'exterior'>; label: string }> = [
    { id: 'all', label: 'All Rooms (13)' },
    { id: 'living-room', label: 'Living Room' },
    { id: 'bedroom', label: 'Bedroom' },
    { id: 'kitchen', label: 'Kitchen' },
    { id: 'bathroom', label: 'Bathroom' },
    { id: 'laundry', label: 'Laundry' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Live Aggregate Summary */}
      <div className="pastel-surface-tint-mint flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Household Appliance Control Console
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Every toggle, level slider, schedule hour, and custom wattage rating immediately updates the 3D Smart Home, energy balance, and cost charts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-right">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Active Power
            </div>
            <div className="font-mono text-lg font-bold tabular-nums text-teal-700 dark:text-teal-300">
              {summary.instantaneousPowerW.toFixed(0)} W
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Daily Energy
            </div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {summary.totalDailyEnergyKwh.toFixed(2)} kWh
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Net Daily Cost
            </div>
            <div className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              ₹{summary.netDailyCost.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Animated Spring Room Filter Bar */}
      <div className="pastel-surface inline-flex flex-wrap items-center gap-1 rounded-2xl p-1.5">
        {filterTabs.map((tab) => {
          const active = roomFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoomFilter(tab.id)}
              className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="appliance-room-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-teal-600 dark:bg-teal-500 shadow-xs"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Appliance Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((app, index) => {
          const liveW = getAppliancePowerW(app);
          const dailyKwh = getApplianceDailyKwh(app);
          const dailyCost = getApplianceDailyCost(app, tariff);
          const tier = getTariffTierForHour(app.startHour);

          return (
            <motion.div
              key={app.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 320,
                damping: 28,
                delay: Math.min(index * 0.03, 0.24),
              }}
              whileHover={{ y: -3 }}
              className={`rounded-2xl p-4 transition-colors duration-300 ${
                app.isOn
                  ? 'pastel-surface-tint-mint'
                  : 'border border-slate-200/80 bg-white/75 shadow-xs dark:border-slate-700/75 dark:bg-slate-900/70'
              }`}
            >
              {/* Title & Power Switch */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span>{ROOM_LABELS[app.roomId]}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {app.isFlexible
                        ? 'Flexible Schedule'
                        : app.isEssential
                        ? 'Essential Baseload'
                        : 'Direct Control'}
                    </span>
                  </div>
                  <h3 className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {app.name}
                  </h3>
                </div>

                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={() => toggleAppliance(app.id)}
                  aria-label={`Toggle ${app.name}`}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                    app.isOn
                      ? 'bg-teal-600 text-white shadow-xs hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950'
                      : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {app.isOn ? 'ON' : 'OFF'}
                </motion.button>
              </div>

              {/* Computed Power / Energy / Cost Strip */}
              <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-200/75 dark:border-slate-700/70 py-2.5 text-center">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Live Power</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-teal-700 dark:text-teal-300">
                    {liveW.toFixed(0)} W
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Daily Energy</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {dailyKwh.toFixed(2)} kWh
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Gross Cost</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    ₹{dailyCost.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Interactive Parameter Controls */}
              <div className="mt-3 space-y-3 text-xs">
                {app.supportsLevel && (
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                        <Sliders className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                        {app.levelLabel}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                        {Math.round(app.level * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      step={5}
                      value={Math.round(app.level * 100)}
                      onChange={(e) =>
                        updateAppliance(app.id, { level: Number(e.target.value) / 100 })
                      }
                      className="w-full"
                    />
                  </div>
                )}

                {!app.isEssential && (
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                        <Clock className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                        Operating Duration
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {app.durationHours} hrs/day
                      </span>
                    </div>
                    <input
                      type="range"
                      min={app.minDurationHours}
                      max={app.maxDurationHours}
                      step={1}
                      value={app.durationHours}
                      onChange={(e) =>
                        updateAppliance(app.id, { durationHours: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                )}

                {!app.isEssential && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      Start Hour ({tier})
                    </span>
                    <select
                      value={app.startHour}
                      onChange={(e) =>
                        updateAppliance(app.id, { startHour: Number(e.target.value) })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-slate-800 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {Array.from({ length: 24 }, (_, h) => {
                        const disabled =
                          app.isFlexible &&
                          (h < app.allowedWindow[0] ||
                            h > app.allowedWindow[1] - Math.ceil(app.durationHours) + 1);
                        return (
                          <option key={h} value={h} disabled={disabled}>
                            {formatHourLabel(h)} ({getTariffTierForHour(h)})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                    <Zap className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    Rated Power (W)
                  </span>
                  <input
                    type="number"
                    min={app.minPowerW}
                    max={app.maxPowerW}
                    step={5}
                    value={app.ratedPowerW}
                    onChange={(e) => {
                      const val = Math.max(
                        app.minPowerW,
                        Math.min(app.maxPowerW, Number(e.target.value) || app.minPowerW)
                      );
                      updateAppliance(app.id, { ratedPowerW: val });
                    }}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-800 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 dark:border-slate-700/70 pt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="truncate pr-2" title={app.specNote}>
                  {app.specNote}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFocusedRoom(app.roomId);
                    selectAppliance(app.id);
                    setActiveSection('smart-home-3d');
                  }}
                  className="shrink-0 font-semibold text-teal-700 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-200 cursor-pointer"
                >
                  Inspect 3D
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
