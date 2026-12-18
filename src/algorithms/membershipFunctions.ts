export interface TriangularSet {
  term: string;
  label: string;
  a: number;
  b: number;
  c: number;
  color: string;
}

/**
 * Exact triangular membership function mu(x; a, b, c) with shoulder handling
 * when a === b (left shoulder) or b === c (right shoulder).
 */
export function triangularMF(x: number, a: number, b: number, c: number): number {
  if (a === b && x <= b) return 1;
  if (b === c && x >= b) return 1;
  if (x <= a || x >= c) return 0;
  if (x === b) return 1;
  if (x > a && x < b) return (x - a) / (b - a);
  return (c - x) / (c - b);
}

export const INPUT_FUZZY_SETS: Record<
  'temperature' | 'occupancy' | 'tariff' | 'solarAvailability',
  {
    name: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    sets: TriangularSet[];
  }
> = {
  temperature: {
    name: 'Room Temperature',
    unit: '°C',
    min: 15,
    max: 40,
    step: 0.5,
    sets: [
      { term: 'cold', label: 'Cold', a: 15, b: 15, c: 22.5, color: '#38BDF8' },
      { term: 'comfortable', label: 'Comfortable', a: 19, b: 24, c: 29, color: '#10B981' },
      { term: 'hot', label: 'Hot', a: 26, b: 36, c: 40, color: '#F97316' },
    ],
  },
  occupancy: {
    name: 'Room Occupancy',
    unit: 'people',
    min: 0,
    max: 6,
    step: 1,
    sets: [
      { term: 'empty', label: 'Empty', a: 0, b: 0, c: 1, color: '#94A3B8' },
      { term: 'few', label: 'Few People', a: 0.5, b: 2, c: 4, color: '#22D3EE' },
      { term: 'many', label: 'Many People', a: 3, b: 6, c: 6, color: '#A855F7' },
    ],
  },
  tariff: {
    name: 'Electricity Tariff',
    unit: '₹/kWh',
    min: 2.0,
    max: 18.0,
    step: 0.5,
    sets: [
      { term: 'low', label: 'Low', a: 2.0, b: 2.0, c: 6.4, color: '#10B981' },
      { term: 'medium', label: 'Medium', a: 4.8, b: 8.8, c: 12.8, color: '#F59E0B' },
      { term: 'high', label: 'High', a: 10.4, b: 18.0, c: 18.0, color: '#EF4444' },
    ],
  },
  solarAvailability: {
    name: 'Solar Availability',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    sets: [
      { term: 'low', label: 'Low', a: 0, b: 0, c: 35, color: '#64748B' },
      { term: 'medium', label: 'Medium', a: 25, b: 55, c: 80, color: '#F59E0B' },
      { term: 'high', label: 'High', a: 65, b: 100, c: 100, color: '#FACC15' },
    ],
  },
};

export const OUTPUT_FUZZY_SETS: Record<
  'cooling' | 'lighting' | 'energySaving' | 'flexiblePriority',
  {
    label: string;
    unit: string;
    sets: TriangularSet[];
  }
> = {
  cooling: {
    label: 'Recommended Cooling Intensity',
    unit: '%',
    sets: [
      { term: 'off', label: 'Off', a: 0, b: 0, c: 22, color: '#64748B' },
      { term: 'low', label: 'Low', a: 12, b: 32, c: 55, color: '#38BDF8' },
      { term: 'medium', label: 'Medium', a: 42, b: 64, c: 84, color: '#22D3EE' },
      { term: 'high', label: 'High', a: 72, b: 100, c: 100, color: '#F97316' },
    ],
  },
  lighting: {
    label: 'Lighting Recommendation',
    unit: '%',
    sets: [
      { term: 'off', label: 'Off', a: 0, b: 0, c: 20, color: '#64748B' },
      { term: 'dim', label: 'Eco Dim', a: 15, b: 48, c: 78, color: '#22D3EE' },
      { term: 'bright', label: 'Full Bright', a: 68, b: 100, c: 100, color: '#FACC15' },
    ],
  },
  energySaving: {
    label: 'Energy-Saving Level',
    unit: '%',
    sets: [
      { term: 'normal', label: 'Normal', a: 0, b: 0, c: 35, color: '#38BDF8' },
      { term: 'moderate', label: 'Moderate', a: 25, b: 55, c: 82, color: '#10B981' },
      { term: 'aggressive', label: 'Aggressive', a: 70, b: 100, c: 100, color: '#A855F7' },
    ],
  },
  flexiblePriority: {
    label: 'Flexible Appliance Priority',
    unit: '%',
    sets: [
      { term: 'defer', label: 'Defer', a: 0, b: 0, c: 35, color: '#EF4444' },
      { term: 'neutral', label: 'Neutral', a: 25, b: 52, c: 78, color: '#F59E0B' },
      { term: 'run', label: 'Run Now', a: 68, b: 100, c: 100, color: '#10B981' },
    ],
  },
};

export function fuzzifyVariable(
  variable: keyof typeof INPUT_FUZZY_SETS,
  crispValue: number
): Record<string, number> {
  const def = INPUT_FUZZY_SETS[variable];
  const clamped = Math.max(def.min, Math.min(def.max, crispValue));
  const degrees: Record<string, number> = {};
  for (const set of def.sets) {
    degrees[set.term] = Number(triangularMF(clamped, set.a, set.b, set.c).toFixed(4));
  }
  return degrees;
}
