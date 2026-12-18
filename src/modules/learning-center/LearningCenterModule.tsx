import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Calculator, Cpu, Dna, Workflow } from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';

type LearnTab = 'fuzzy' | 'ga' | 'pipeline' | 'energy';

export function LearningCenterModule() {
  const { setActiveSection, theme } = useHomeStore();
  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<LearnTab>('fuzzy');

  const tabs: Array<{ id: LearnTab; label: string; icon: typeof BookOpen }> = [
    { id: 'fuzzy', label: '1. Soft Computing & Fuzzy Logic', icon: Cpu },
    { id: 'ga', label: '2. Genetic Algorithms', icon: Dna },
    { id: 'pipeline', label: '3. Integrated FL + GA System', icon: Workflow },
    { id: 'energy', label: '4. Energy Formulas & Viva Q&A', icon: Calculator },
  ];

  const pipelineSteps = [
    {
      x: 10,
      title: '1. Read Home',
      sub: 'Temp, Occ, Tariff, Solar',
      stroke: '#0EA5E9',
      fill: isDark ? '#0F2235' : '#F0F9FF',
      titleFill: isDark ? '#7DD3FC' : '#0369A1',
    },
    {
      x: 185,
      title: '2. Fuzzy Logic',
      sub: 'Mamdani 22 Rules → Centroid',
      stroke: '#8B5CF6',
      fill: isDark ? '#1E1833' : '#F5F3FF',
      titleFill: isDark ? '#C4B5FD' : '#6D28D9',
    },
    {
      x: 360,
      title: '3. Genetic Algo',
      sub: '24h Flexible Slot Search',
      stroke: '#14B8A6',
      fill: isDark ? '#102626' : '#F0FDFA',
      titleFill: isDark ? '#5EEAD4' : '#0F766E',
    },
    {
      x: 535,
      title: '4. Solar/Battery',
      sub: 'Hourly Conservation Model',
      stroke: '#F59E0B',
      fill: isDark ? '#251E13' : '#FFFBEB',
      titleFill: isDark ? '#FCD34D' : '#B45309',
    },
    {
      x: 710,
      title: '5. 3D Home & Bill',
      sub: 'Update Visuals & Compare',
      stroke: '#10B981',
      fill: isDark ? '#0F2520' : '#ECFDF5',
      titleFill: isDark ? '#6EE7B7' : '#047857',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pastel-surface-tint-lilac rounded-2xl p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
          <BookOpen className="h-4 w-4" />
          <span>Academic Reference · Soft Computing & Energy Management Guide</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
          SmartNest 3D Learning Center
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Clear, student-friendly explanations of every Soft Computing concept, mathematical equation, worked example, and architectural workflow implemented inside SmartNest 3D — ready for academic demonstration and viva defense.
        </p>

        {/* Spring-Gliding Tab Selector */}
        <div className="mt-4 inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-white/85 p-1.5 dark:border-slate-700/80 dark:bg-slate-900/75">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="learn-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-teal-600 dark:bg-teal-500 shadow-xs"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: SOFT COMPUTING & FUZZY LOGIC */}
      {activeTab === 'fuzzy' && (
        <motion.div
          key="fuzzy"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          <article className="pastel-surface rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              1. What Soft Computing Means
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">Hard Computing</strong> demands exact mathematical models and binary True/False logic (0 or 1). Real homes are uncertain: a room at 27.5°C is neither strictly "cold" nor strictly "extreme heat", and electricity scheduling across 24 hours has thousands of combinations.
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">Soft Computing</strong> (coined by Lotfi Zadeh) tolerates imprecision, partial truth, and approximation to achieve robust, low-cost, human-like intelligence. SmartNest 3D combines two pillars of Soft Computing:{' '}
              <strong className="text-violet-800 dark:text-violet-300">Fuzzy Logic</strong> (reasoning under uncertainty) and{' '}
              <strong className="text-teal-800 dark:text-teal-300">Genetic Algorithms</strong> (evolutionary search & optimization).
            </p>
          </article>

          <article className="pastel-surface-tint-lilac rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              2. What Fuzzy Logic Is & Membership Functions
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              In classical sets, an element either belongs (1) or does not belong (0). In a{' '}
              <strong className="text-slate-900 dark:text-slate-100">Fuzzy Set</strong>, every input value <em>x</em> receives a continuous{' '}
              <strong className="text-slate-900 dark:text-slate-100">membership degree μ(x) ∈ [0, 1]</strong>. SmartNest 3D uses{' '}
              <strong className="text-slate-900 dark:text-slate-100">Triangular Membership Functions</strong> defined by vertices (a, b, c):
            </p>
            <div className="rounded-xl border border-violet-200 bg-white/95 p-3 font-mono text-xs font-semibold text-violet-900 dark:border-violet-800/60 dark:bg-slate-900/80 dark:text-violet-200">
              μ(x; a, b, c) = max(0, min((x - a)/(b - a), (c - x)/(c - b)))
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">Worked Example:</strong> For Temperature = 27.5°C, with Comfortable = [19, 24, 29] and Hot = [26, 36, 40], we get μ_Comfortable = (29 − 27.5)/(29 − 24) ={' '}
              <strong className="text-teal-800 dark:text-teal-300">0.30</strong> and μ_Hot = (27.5 − 26)/(36 − 26) ={' '}
              <strong className="text-rose-700 dark:text-rose-300">0.15</strong>.
            </p>
          </article>

          <article className="pastel-surface rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              3. Fuzzification & IF–THEN Rule Evaluation
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">Fuzzification</strong> maps all 4 crisp sensor readings (Room Temperature, Occupancy, Tariff, Solar Availability) into membership degrees. Then the{' '}
              <strong className="text-slate-900 dark:text-slate-100">Mamdani Rule Base</strong> evaluates 22 linguistic rules:
            </p>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 font-mono text-xs text-teal-950 dark:border-teal-800/60 dark:bg-teal-950/45 dark:text-teal-200 space-y-1">
              <div className="font-semibold">AND Operator: α = min(μ_A(x), μ_B(y))</div>
              <div className="font-semibold">OR Operator:  α = max(μ_A(x), μ_B(y))</div>
              <div className="text-slate-600 dark:text-slate-300 pt-1">
                Example: IF Temp is Hot (0.40) AND Occupancy is Many (0.67) → α = min(0.40, 0.67) = 0.40
              </div>
            </div>
          </article>

          <article className="pastel-surface-tint-mint rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              4. Implication, Aggregation & Centroid Defuzzification
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Each fired rule clips its output triangle at height α (
              <strong className="text-slate-900 dark:text-slate-100">Mamdani Implication</strong>). All clipped output shapes are combined via point-wise maximum (
              <strong className="text-slate-900 dark:text-slate-100">Aggregation</strong>). Finally,{' '}
              <strong className="text-slate-900 dark:text-slate-100">Centroid Defuzzification</strong> computes the center of gravity to produce a single actionable percentage (0–100%):
            </p>
            <div className="rounded-xl border border-emerald-200 bg-white/95 p-3 font-mono text-xs font-semibold text-emerald-900 dark:border-emerald-800/60 dark:bg-slate-900/80 dark:text-emerald-200">
              y* = Σ [ y_i · μ_agg(y_i) ] / Σ [ μ_agg(y_i) ]   for y_i ∈ {'{0, 1, ..., 100}'}
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('fuzzy-lab')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-200 cursor-pointer"
            >
              Test this live in the Fuzzy Logic Laboratory <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </article>
        </motion.div>
      )}

      {/* TAB 2: GENETIC ALGORITHMS */}
      {activeTab === 'ga' && (
        <motion.div
          key="ga"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          <article className="pastel-surface-tint-mint rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              5. What Genetic Algorithms Are & Chromosomes
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              A <strong className="text-slate-900 dark:text-slate-100">Genetic Algorithm (GA)</strong> is a population-based metaheuristic inspired by Darwinian natural selection. Instead of brute-forcing every possible appliance schedule, a GA evolves a{' '}
              <strong className="text-slate-900 dark:text-slate-100">Population</strong> of candidate schedules across generations.
            </p>
            <div className="rounded-xl border border-teal-200 bg-white/95 p-3 font-mono text-xs text-teal-900 dark:border-teal-800/60 dark:bg-slate-900/80 dark:text-teal-200">
              <div className="font-semibold">
                Chromosome C = [ h_dishwasher, h_waterHeater, h_washer ]
              </div>
              <div className="mt-1 text-slate-600 dark:text-slate-300">
                Example Gene Vector: [ 11:00, 12:00, 13:00 ] (midday solar hours)
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Every gene is strictly bounded within its appliance's valid operating window so invalid schedules are prevented.
            </p>
          </article>

          <article className="pastel-surface rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              6. Fitness Function
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Every candidate chromosome is scored by simulating the entire 24-hour energy, solar, battery, and Indian Time-of-Use tariff model. Higher fitness means lower electricity cost (₹), strong solar utilization, high user comfort, and zero peak-power violations:
            </p>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3 font-mono text-xs font-semibold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:text-emerald-200">
              Fitness(C) = 100 / (1 + 0.0225·NetCost + Penalty) + w_c·Comfort + SolarBonus
            </div>
          </article>

          <article className="pastel-surface rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              7. Selection, Crossover & Mutation
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Tournament Selection (k=3):
                </strong>{' '}
                Randomly picks 3 chromosomes and selects the fittest parent, maintaining selection pressure while preserving diversity.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">
                  Single-Point Crossover:
                </strong>{' '}
                Splits Parent A and Parent B at a gene index and recombines their time slots to create offspring (e.g.,{' '}
                <code className="font-mono text-teal-800 dark:text-teal-300">[11, 18, 19]</code> ×{' '}
                <code className="font-mono text-teal-800 dark:text-teal-300">[20, 12, 13]</code> →{' '}
                <code className="font-mono text-emerald-800 dark:text-emerald-300">[11, 12, 13]</code>).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Bounded Mutation:</strong>{' '}
                Randomly perturbs a gene (±1 hour or new valid hour) to escape local optima and explore new low-tariff slots.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Elitism:</strong> Copies the top N best chromosomes unchanged into the next generation so the best solution never degrades.
              </li>
            </ul>
          </article>

          <article className="pastel-surface-tint-lilac rounded-2xl p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                8. Termination & Reproducibility
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Evolution stops once the configured maximum generation count is reached. Because SmartNest 3D uses a deterministic seeded PRNG (Mulberry32), running the GA twice with the same inputs and seed yields identical reproducible schedules and convergence curves — essential for scientific verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('genetic-studio')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-200 cursor-pointer"
            >
              Inspect live chromosomes in the GA Studio <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </article>
        </motion.div>
      )}

      {/* TAB 3: INTEGRATED FL + GA PIPELINE */}
      {activeTab === 'pipeline' && (
        <motion.div
          key="pipeline"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="pastel-surface rounded-2xl p-5 space-y-5"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              How Fuzzy Logic and Genetic Algorithm Work Together
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Keeping responsibilities separate makes the architecture clean, explainable, and scientifically sound: Fuzzy Logic reacts to{' '}
              <strong className="text-slate-900 dark:text-slate-100">right-now room context</strong>, while the Genetic Algorithm optimizes{' '}
              <strong className="text-slate-900 dark:text-slate-100">24-hour flexible schedules</strong>.
            </p>
          </div>

          {/* Animated Pastel SVG Flowchart */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-gradient-to-r from-sky-50/75 via-violet-50/55 to-emerald-50/75 p-4 dark:border-slate-700/80 dark:from-slate-900 dark:via-violet-950/35 dark:to-teal-950/40">
            <svg viewBox="0 0 880 180" className="min-w-[700px] w-full h-auto">
              {pipelineSteps.map((step, i) => (
                <g key={step.title}>
                  {i < 4 && (
                    <>
                      <path
                        d={`M ${step.x + 152} 88 L ${step.x + 184} 88`}
                        stroke={step.stroke}
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                        className="animate-dash-flow"
                      />
                      <circle r="3.5" fill={step.stroke}>
                        <animateMotion
                          dur="1.4s"
                          repeatCount="indefinite"
                          path={`M ${step.x + 152} 88 L ${step.x + 184} 88`}
                        />
                      </circle>
                    </>
                  )}
                  <rect
                    x={step.x}
                    y="42"
                    width="152"
                    height="92"
                    rx="14"
                    fill={step.fill}
                    stroke={step.stroke}
                    strokeWidth="1.8"
                  />
                  <text
                    x={step.x + 76}
                    y="80"
                    textAnchor="middle"
                    fill={step.titleFill}
                    className="text-[13px] font-bold"
                  >
                    {step.title}
                  </text>
                  <text
                    x={step.x + 76}
                    y="104"
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-300 text-[10px]"
                  >
                    {step.sub}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-violet-200/80 bg-violet-50/70 p-4 space-y-1.5 dark:border-violet-800/60 dark:bg-violet-950/45">
              <div className="font-bold text-violet-900 dark:text-violet-200">
                Role of Mamdani Fuzzy Logic
              </div>
              <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                Answers:{' '}
                <em>
                  "Given current room temperature, occupancy, tariff, and sunlight, how intensely should AC, fans, and lights operate right now?"
                </em>{' '}
                It turns off empty-room loads and trims brightness/cooling smoothly.
              </p>
            </div>
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/70 p-4 space-y-1.5 dark:border-teal-800/60 dark:bg-teal-950/45">
              <div className="font-bold text-teal-900 dark:text-teal-200">
                Role of Genetic Algorithm
              </div>
              <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                Answers:{' '}
                <em>
                  "At which hours across the 24-hour day should the Dishwasher, Water Heater, and Washing Machine start so total grid cost is minimized without violating peak limits?"
                </em>
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* TAB 4: ENERGY CALCULATIONS & VIVA Q&A */}
      {activeTab === 'energy' && (
        <motion.div
          key="energy"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          <article className="pastel-surface rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Energy Consumption & Cost Formulas
            </h3>
            <div className="space-y-2.5 font-mono text-xs font-semibold">
              <div className="rounded-xl border border-teal-200 bg-teal-50/75 p-3 text-teal-900 dark:border-teal-800/60 dark:bg-teal-950/45 dark:text-teal-200">
                Effective Power (W) = Rated_W × Operating_Level × Duty_Cycle
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50/75 p-3 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/45 dark:text-sky-200">
                Energy (kWh) = Power (W) × Operating_Time (hours) / 1000
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:text-emerald-200">
                Electricity Cost (₹) = Σ [ Grid_Import_kWh(h) × Tariff(h) ]
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
                Conservation Check: Solar→Load + Battery→Load + Grid→Load = Total_Load
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-slate-100">Example:</strong> A 1500 W Split AC at 80% level and 85% compressor duty draws{' '}
              <code className="font-mono text-teal-800 dark:text-teal-300">
                1500 × 0.80 × 0.85 = 1020 W
              </code>{' '}
              (1.02 kW). Over 6 hours, it uses{' '}
              <code className="font-mono text-teal-800 dark:text-teal-300">
                1020 × 6 / 1000 = 6.12 kWh
              </code>
              . At ₹7.20/kWh, that costs{' '}
              <code className="font-mono text-emerald-800 dark:text-emerald-300">₹44.06</code>.
            </p>
          </article>

          <article className="pastel-surface-tint-mint rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Common Academic Viva Questions & Clear Answers
            </h3>
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-teal-200/75 bg-white/95 p-3.5 shadow-2xs dark:border-teal-800/60 dark:bg-slate-900/80">
                <div className="font-bold text-teal-800 dark:text-teal-300">
                  Q1: Why use both Fuzzy Logic and Genetic Algorithm instead of just one?
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                  Fuzzy Logic excels at real-time linguistic reasoning under uncertain sensor readings (temperature, occupancy), whereas Genetic Algorithms excel at combinatorial 24-hour scheduling across ToU tariffs and solar curves.
                </p>
              </div>
              <div className="rounded-xl border border-teal-200/75 bg-white/95 p-3.5 shadow-2xs dark:border-teal-800/60 dark:bg-slate-900/80">
                <div className="font-bold text-teal-800 dark:text-teal-300">
                  Q2: How do you prevent invalid appliance schedules in the GA?
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                  Every gene is initialized and mutated strictly within each appliance's valid operating window [earliestStart, latestEnd − duration + 1], and peak concurrent kW limits are enforced via fitness penalties.
                </p>
              </div>
              <div className="rounded-xl border border-teal-200/75 bg-white/95 p-3.5 shadow-2xs dark:border-teal-800/60 dark:bg-slate-900/80">
                <div className="font-bold text-teal-800 dark:text-teal-300">
                  Q3: Does this app connect to physical IoT smart plugs?
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                  No — SmartNest 3D is a transparent, browser-based educational simulation using documented residential appliance power ratings and simulated solar/battery physics.
                </p>
              </div>
            </div>
          </article>
        </motion.div>
      )}
    </div>
  );
}
