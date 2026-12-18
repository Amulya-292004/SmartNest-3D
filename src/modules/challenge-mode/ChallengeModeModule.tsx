import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Cpu,
  Dna,
  Lock,
  Play,
  RotateCcw,
  Sliders,
  Star,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, CHALLENGE_MISSIONS } from '../../data/challenges';
import { useHomeStore } from '../../state/homeStore';
import { simulateDailyEnergy } from '../../simulation/energyModel';

export function ChallengeModeModule() {
  const {
    appliances,
    tariff,
    solarBattery,
    simHour,
    activeMissionLevel,
    missionFuzzyApplied,
    missionGAApplied,
    lastMissionEvaluation,
    progress,
    startMission,
    submitMissionCheck,
    resetChallengeProgress,
    setActiveSection,
  } = useHomeStore();

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const activeMission = useMemo(
    () => CHALLENGE_MISSIONS.find((m) => m.level === activeMissionLevel) ?? null,
    [activeMissionLevel]
  );

  const highestUnlocked = Math.min(
    6,
    (progress.completedLevels.length > 0 ? Math.max(...progress.completedLevels) : 0) + 1
  );

  const totalStars = Object.values(progress.bestScores).reduce(
    (sum, s) => sum + (s?.stars ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header & Progress Overview */}
      <section className="pastel-surface-tint-peach rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Gamified Energy Management · Saved Locally via localStorage</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
              SmartNest Energy Challenge Mode
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Complete 6 progressive scenarios using real appliance controls, Mamdani Fuzzy Logic, Genetic Algorithm scheduling, and solar-battery optimization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Score
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-amber-800 dark:text-amber-300">
                {progress.totalPoints}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / 600
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Stars Earned
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {totalStars}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ 18</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Completed
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {progress.completedLevels.length} / 6
              </div>
            </div>
            <button
              type="button"
              onClick={resetChallengeProgress}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-amber-300 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:border-amber-500 dark:hover:text-amber-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Progress
            </button>
          </div>
        </div>

        {/* Spring Progress Bar */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-amber-100/90 dark:bg-slate-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-500 to-amber-400"
            initial={{ width: 0 }}
            animate={{ width: `${Math.round((progress.completedLevels.length / 6) * 100)}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          />
        </div>
      </section>

      {/* Active Mission Live Evaluation Panel */}
      {activeMission && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="pastel-surface-tint-mint rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
                Active Mission · {activeMission.subtitle}
              </div>
              <h3 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                {activeMission.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {activeMission.description}
              </p>
            </div>
            <motion.button
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={submitMissionCheck}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              Evaluate Mission Score
            </motion.button>
          </div>

          {/* Live Telemetry vs Mission Targets */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80">
              <div className="text-slate-500 dark:text-slate-400 font-medium">
                Net Daily Cost vs Budget
              </div>
              <div
                className={`mt-1 font-mono text-base font-bold tabular-nums ${
                  summary.netDailyCost <= activeMission.dailyBudgetInr
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                ₹{summary.netDailyCost.toFixed(2)} / ₹{activeMission.dailyBudgetInr.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80">
              <div className="text-slate-500 dark:text-slate-400 font-medium">
                Daily Energy vs Target
              </div>
              <div
                className={`mt-1 font-mono text-base font-bold tabular-nums ${
                  summary.totalDailyEnergyKwh <= activeMission.maxDailyEnergyKwh
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {summary.totalDailyEnergyKwh.toFixed(1)} / {activeMission.maxDailyEnergyKwh.toFixed(1)} kWh
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80">
              <div className="text-slate-500 dark:text-slate-400 font-medium">
                Solar & Battery Share
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {summary.solarSharePercent.toFixed(1)}%
                {activeMission.minSolarSharePercent
                  ? ` (Goal ≥ ${activeMission.minSolarSharePercent}%)`
                  : ''}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80">
              <div className="text-slate-500 dark:text-slate-400 font-medium">Algorithms Applied</div>
              <div className="mt-1 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                Fuzzy:{' '}
                <span
                  className={
                    missionFuzzyApplied
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {missionFuzzyApplied ? 'Applied' : 'Pending'}
                </span>{' '}
                · GA:{' '}
                <span
                  className={
                    missionGAApplied
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {missionGAApplied ? 'Applied' : 'Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Objectives, Constraints & Quick Action Shortcuts */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-slate-200/80 bg-white/95 p-4 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80">
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-2">
                Mission Objectives
              </div>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4">
                {activeMission.objectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/95 p-4 flex flex-col justify-between shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/80">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100 mb-2">
                  Constraints & Shortcuts
                </div>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {activeMission.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('appliance-control')}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:bg-teal-950/60 dark:hover:text-teal-200 cursor-pointer"
                >
                  <Sliders className="h-3 w-3 text-teal-600 dark:text-teal-400" /> Appliances
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('fuzzy-lab')}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-violet-500 dark:hover:bg-violet-950/60 dark:hover:text-violet-200 cursor-pointer"
                >
                  <Cpu className="h-3 w-3 text-violet-600 dark:text-violet-400" /> Fuzzy Lab
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('genetic-studio')}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:bg-teal-950/60 dark:hover:text-teal-200 cursor-pointer"
                >
                  <Dna className="h-3 w-3 text-teal-600 dark:text-teal-400" /> GA Studio
                </button>
              </div>
            </div>
          </div>

          {/* Last Evaluation Rubric Breakdown */}
          {lastMissionEvaluation && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className={`rounded-2xl border p-4 ${
                lastMissionEvaluation.passed
                  ? 'border-emerald-300 bg-emerald-50/90 dark:border-emerald-700/70 dark:bg-emerald-950/50'
                  : 'border-amber-300 bg-amber-50/90 dark:border-amber-700/70 dark:bg-amber-950/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {lastMissionEvaluation.passed ? 'Mission Complete!' : 'Needs Optimization'} —{' '}
                    {lastMissionEvaluation.total} / 100 Points
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((n) => (
                      <motion.div
                        key={n}
                        initial={{ scale: 0.4, rotate: -25 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 18, delay: n * 0.08 }}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            n <= lastMissionEvaluation.stars
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5 text-center font-mono text-xs">
                {[
                  { label: 'Efficiency', val: `${lastMissionEvaluation.energyEfficiency}/25` },
                  { label: 'Budget', val: `${lastMissionEvaluation.budgetCompliance}/25` },
                  { label: 'Comfort', val: `${lastMissionEvaluation.comfortMaintained}/25` },
                  { label: 'Optimization', val: `${lastMissionEvaluation.optimizationBonus}/15` },
                  { label: 'Completion', val: `${lastMissionEvaluation.missionCompletion}/10` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/80 bg-white/90 p-2 shadow-2xs dark:border-slate-700/70 dark:bg-slate-900/80"
                  >
                    <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">
                      {item.label}
                    </div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">{item.val}</div>
                  </div>
                ))}
              </div>

              <ul className="mt-3 space-y-1 text-xs text-slate-700 dark:text-slate-200 list-disc pl-4">
                {lastMissionEvaluation.feedback.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </motion.div>
          )}
        </motion.section>
      )}

      {/* 6 Mission Level Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CHALLENGE_MISSIONS.map((mission, idx) => {
          const isUnlocked = mission.level <= highestUnlocked;
          const isCompleted = progress.completedLevels.includes(mission.level);
          const best = progress.bestScores[mission.level];
          const isCurrent = activeMissionLevel === mission.level;

          return (
            <motion.div
              key={mission.level}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28, delay: idx * 0.04 }}
              whileHover={isUnlocked ? { y: -3 } : undefined}
              className={`flex flex-col justify-between rounded-2xl p-4 transition-colors ${
                isCurrent
                  ? 'pastel-surface-tint-mint ring-2 ring-teal-400/70 dark:ring-teal-400/60'
                  : isCompleted
                  ? 'pastel-surface-tint-mint'
                  : isUnlocked
                  ? 'pastel-surface'
                  : 'border border-slate-200/70 bg-slate-100/75 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">
                    Budget ≤ ₹{mission.dailyBudgetInr.toFixed(0)} · Energy ≤{' '}
                    {mission.maxDailyEnergyKwh} kWh
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          best && n <= best.stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                  {mission.title}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                  {mission.subtitle}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {mission.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 dark:border-slate-700/70 pt-3">
                <div className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {best
                    ? `Best: ${best.total}/100`
                    : isUnlocked
                    ? 'Ready'
                    : 'Complete previous level'}
                </div>
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => startMission(mission.level)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    !isUnlocked
                      ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
                      : isCurrent
                      ? 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950 cursor-pointer'
                      : 'border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-600 hover:text-white dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-500 dark:hover:text-slate-950 cursor-pointer'
                  }`}
                >
                  {!isUnlocked ? (
                    <>
                      <Lock className="h-3.5 w-3.5" /> Locked
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />{' '}
                      {isCurrent ? 'Reload Level' : 'Start Mission'}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* 5 Event-Driven Achievements */}
      <section className="pastel-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
            <Award className="h-4 w-4" />
          </span>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Achievements ({progress.unlockedAchievements.length} / {ACHIEVEMENTS.length} Unlocked)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = progress.unlockedAchievements.includes(ach.id);
            return (
              <motion.div
                key={ach.id}
                whileHover={{ y: -2 }}
                className={`rounded-xl border p-3.5 text-xs ${
                  unlocked
                    ? 'border-amber-300 bg-amber-50/85 shadow-2xs dark:border-amber-700/70 dark:bg-amber-950/45'
                    : 'border-slate-200/80 bg-slate-50/80 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-bold ${
                      unlocked
                        ? 'text-amber-900 dark:text-amber-200'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {ach.title}
                  </span>
                  <Award
                    className={`h-4 w-4 ${
                      unlocked
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {unlocked ? ach.description : ach.criteria}
                </p>
                <div className="mt-2 font-mono text-[10px] font-bold">
                  {unlocked ? (
                    <span className="text-emerald-700 dark:text-emerald-300">Unlocked</span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">Locked</span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
