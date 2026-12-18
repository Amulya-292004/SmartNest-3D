import {
  Appliance,
  DefuzzifiedOutput,
  FuzzyEvaluationResult,
  FuzzyInputs,
  FuzzyRuleEvaluation,
  RoomEnvironmentState,
} from '../types/smartHome';
import { FUZZY_RULE_BASE } from './fuzzyRules';
import { fuzzifyVariable, OUTPUT_FUZZY_SETS, triangularMF } from './membershipFunctions';

function classifyCrispOutput(
  variable: DefuzzifiedOutput['variable'],
  value: number
): string {
  if (variable === 'cooling') {
    if (value < 18) return 'Off (Standby)';
    if (value < 45) return 'Low Eco Cooling';
    if (value < 74) return 'Balanced Cooling';
    return 'High Cooling';
  }
  if (variable === 'lighting') {
    if (value < 16) return 'Off';
    if (value < 65) return 'Eco Dimmed';
    return 'Full Brightness';
  }
  if (variable === 'energySaving') {
    if (value < 35) return 'Normal Mode';
    if (value < 68) return 'Moderate Saving';
    return 'Aggressive Saving';
  }
  if (value < 35) return 'Defer to Off-Peak / Solar';
  if (value < 66) return 'Run if Needed';
  return 'Ideal Window — Run Now';
}

/**
 * Performs Mamdani implication (min clipping), max aggregation across all rules
 * for a given output variable, and exact Centroid defuzzification over [0, 100].
 */
function defuzzifyOutput(
  variable: DefuzzifiedOutput['variable'],
  evaluatedRules: FuzzyRuleEvaluation[]
): DefuzzifiedOutput {
  const outputDef = OUTPUT_FUZZY_SETS[variable];
  const matchingRules = evaluatedRules.filter(
    (r) => r.outputVariable === variable && r.firingStrength > 0
  );

  const samples = 101; // 0, 1, 2, ..., 100
  const curve: Array<{ x: number; aggregated: number }> = [];
  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < samples; i++) {
    const x = i;
    let aggMu = 0;

    for (const rule of matchingRules) {
      const set = outputDef.sets.find((s) => s.term === rule.outputTerm);
      if (!set) continue;
      // Mamdani implication: clip output MF at rule firing strength
      const rawMu = triangularMF(x, set.a, set.b, set.c);
      const clipped = Math.min(rule.firingStrength, rawMu);
      // Max aggregation across rules
      if (clipped > aggMu) aggMu = clipped;
    }

    curve.push({ x, aggregated: Number(aggMu.toFixed(4)) });
    numerator += x * aggMu;
    denominator += aggMu;
  }

  const crispValue =
    denominator > 1e-6 ? Number((numerator / denominator).toFixed(1)) : 0;

  return {
    variable,
    label: outputDef.label,
    crispValue,
    linguisticSummary: classifyCrispOutput(variable, crispValue),
    unit: outputDef.unit,
    curve,
  };
}

/**
 * Full Mamdani-style Fuzzy Inference System (FIS):
 * 1. Fuzzification using triangular membership functions
 * 2. Rule evaluation using Min (AND) and Max (OR)
 * 3. Mamdani clipping implication & Max aggregation
 * 4. Centroid defuzzification
 * 5. Per-appliance smart-home action mapping
 */
export function evaluateMamdaniFuzzy(
  inputs: FuzzyInputs,
  appliances: Appliance[],
  rooms: RoomEnvironmentState[]
): FuzzyEvaluationResult {
  const memberships = {
    temperature: fuzzifyVariable('temperature', inputs.temperature),
    occupancy: fuzzifyVariable('occupancy', inputs.occupancy),
    tariff: fuzzifyVariable('tariff', inputs.tariff),
    solarAvailability: fuzzifyVariable('solarAvailability', inputs.solarAvailability),
  };

  const rules: FuzzyRuleEvaluation[] = FUZZY_RULE_BASE.map((ruleDef) => {
    const condDegrees = ruleDef.conditions.map(
      (c) => memberships[c.variable][c.term] ?? 0
    );
    const firingStrength =
      ruleDef.operator === 'AND'
        ? Math.min(...condDegrees)
        : Math.max(...condDegrees);

    return {
      id: ruleDef.id,
      description: ruleDef.description,
      antecedentText: ruleDef.antecedentText,
      consequentText: ruleDef.consequentText,
      operator: ruleDef.operator,
      firingStrength: Number(firingStrength.toFixed(4)),
      outputVariable: ruleDef.outputVariable,
      outputTerm: ruleDef.outputTerm,
      active: firingStrength > 0.001,
    };
  });

  const activeRules = rules
    .filter((r) => r.active)
    .sort((a, b) => b.firingStrength - a.firingStrength);

  const outputs = {
    cooling: defuzzifyOutput('cooling', rules),
    lighting: defuzzifyOutput('lighting', rules),
    energySaving: defuzzifyOutput('energySaving', rules),
    flexiblePriority: defuzzifyOutput('flexiblePriority', rules),
  };

  // Map room-specific and global fuzzy outputs to concrete appliance recommendations
  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  const recommendations = appliances.map((app) => {
    const room = roomMap.get(app.roomId);
    const roomOcc = room ? room.occupancy : inputs.occupancy;
    const roomTemp = room ? room.temperatureC : inputs.temperature;

    // Evaluate room-local fuzzy degrees if room differs from active lab inputs
    const localResult =
      room && (room.temperatureC !== inputs.temperature || room.occupancy !== inputs.occupancy)
        ? evaluateCoreOutputsOnly({
            temperature: roomTemp,
            occupancy: roomOcc,
            tariff: inputs.tariff,
            solarAvailability: inputs.solarAvailability,
          })
        : outputs;

    if (app.isEssential) {
      return {
        applianceId: app.id,
        applianceName: app.name,
        action: 'Maintain Eco Baseload (80%)',
        suggestedOn: true,
        suggestedLevel: localResult.energySaving.crispValue > 65 ? 0.75 : 0.85,
        reason: 'Essential refrigeration must stay active; eco compressor level saves power during peak tariff.',
      };
    }

    if (app.category === 'cooling') {
      const coolScore = localResult.cooling.crispValue;
      if (roomOcc === 0 || coolScore < 20) {
        return {
          applianceId: app.id,
          applianceName: app.name,
          action: 'Turn OFF AC',
          suggestedOn: false,
          suggestedLevel: 0.4,
          reason:
            roomOcc === 0
              ? `${room?.name ?? 'Room'} is unoccupied (0 people) — Fuzzy Cooling = ${coolScore}%.`
              : `Room temperature (${roomTemp}°C) needs no active AC — Fuzzy Cooling = ${coolScore}%.`,
        };
      }
      const targetLevel = Math.max(0.45, Math.min(1, Number((coolScore / 100).toFixed(2))));
      return {
        applianceId: app.id,
        applianceName: app.name,
        action: `Set AC to ${Math.round(targetLevel * 100)}%`,
        suggestedOn: true,
        suggestedLevel: targetLevel,
        reason: `Mamdani Cooling = ${coolScore}% (${localResult.cooling.linguisticSummary}) for ${roomTemp}°C & ${roomOcc} occupant(s).`,
      };
    }

    if (app.category === 'fan') {
      const coolScore = localResult.cooling.crispValue;
      if (roomOcc === 0) {
        return {
          applianceId: app.id,
          applianceName: app.name,
          action: 'Turn OFF Fan',
          suggestedOn: false,
          suggestedLevel: 0.4,
          reason: `${room?.name ?? 'Room'} has 0 occupants — eliminates idle airflow power.`,
        };
      }
      const fanLevel = Math.max(0.45, Math.min(0.95, Number(((coolScore + 15) / 100).toFixed(2))));
      return {
        applianceId: app.id,
        applianceName: app.name,
        action: `Run Fan at ${Math.round(fanLevel * 100)}%`,
        suggestedOn: roomTemp >= 23,
        suggestedLevel: fanLevel,
        reason: `Low-wattage fan assists thermal comfort at ${roomTemp}°C (Energy Saving = ${localResult.energySaving.crispValue}%).`,
      };
    }

    if (app.category === 'lighting') {
      const lightScore = localResult.lighting.crispValue;
      if (roomOcc === 0 || lightScore < 18) {
        return {
          applianceId: app.id,
          applianceName: app.name,
          action: 'Switch OFF Lights',
          suggestedOn: false,
          suggestedLevel: 0.3,
          reason: `${room?.name ?? 'Room'} is empty or ambient daylight suffices (Fuzzy Lighting = ${lightScore}%).`,
        };
      }
      const dimLevel = Math.max(0.35, Math.min(1, Number((lightScore / 100).toFixed(2))));
      return {
        applianceId: app.id,
        applianceName: app.name,
        action: `Dim Lights to ${Math.round(dimLevel * 100)}%`,
        suggestedOn: true,
        suggestedLevel: dimLevel,
        reason: `Fuzzy Lighting = ${lightScore}% (${localResult.lighting.linguisticSummary}) given solar ${inputs.solarAvailability}% & tariff ₹${inputs.tariff.toFixed(2)}.`,
      };
    }

    if (app.category === 'entertainment') {
      if (roomOcc === 0 || localResult.energySaving.crispValue > 75) {
        return {
          applianceId: app.id,
          applianceName: app.name,
          action: roomOcc === 0 ? 'Turn OFF TV' : 'Eco Backlight (70%)',
          suggestedOn: roomOcc > 0,
          suggestedLevel: 0.7,
          reason:
            roomOcc === 0
              ? 'Room is empty — shut down standby/active TV draw.'
              : 'High tariff / aggressive saving mode recommends eco backlight.',
        };
      }
      return {
        applianceId: app.id,
        applianceName: app.name,
        action: 'Standard Viewing (80%)',
        suggestedOn: app.isOn,
        suggestedLevel: 0.8,
        reason: 'Moderate energy-saving setting preserves comfort.',
      };
    }

    // Flexible appliances (Dishwasher, Water Heater, Washing Machine)
    const flexScore = outputs.flexiblePriority.crispValue;
    if (flexScore >= 64) {
      return {
        applianceId: app.id,
        applianceName: app.name,
        action: 'Prioritize During Solar / Off-Peak',
        suggestedOn: true,
        suggestedLevel: 1,
        reason: `Flexible Priority = ${flexScore}% — favorable solar (${inputs.solarAvailability}%) or low tariff (₹${inputs.tariff.toFixed(2)}).`,
      };
    }
    return {
      applianceId: app.id,
      applianceName: app.name,
      action: 'Defer via Genetic Algorithm',
      suggestedOn: true,
      suggestedLevel: 1,
      reason: `Flexible Priority = ${flexScore}% — shift out of current tariff (₹${inputs.tariff.toFixed(2)}/kWh) using GA optimization.`,
    };
  });

  const summaryMessage = `Mamdani FIS fired ${activeRules.length} of ${rules.length} rules: Cooling ${outputs.cooling.crispValue}% (${outputs.cooling.linguisticSummary}), Lighting ${outputs.lighting.crispValue}%, Energy-Saving ${outputs.energySaving.crispValue}%, Flexible Priority ${outputs.flexiblePriority.crispValue}%.`;

  return {
    inputs,
    memberships,
    rules,
    activeRules,
    outputs,
    recommendations,
    summaryMessage,
  };
}

function evaluateCoreOutputsOnly(inputs: FuzzyInputs) {
  const memberships = {
    temperature: fuzzifyVariable('temperature', inputs.temperature),
    occupancy: fuzzifyVariable('occupancy', inputs.occupancy),
    tariff: fuzzifyVariable('tariff', inputs.tariff),
    solarAvailability: fuzzifyVariable('solarAvailability', inputs.solarAvailability),
  };

  const rules: FuzzyRuleEvaluation[] = FUZZY_RULE_BASE.map((ruleDef) => {
    const condDegrees = ruleDef.conditions.map(
      (c) => memberships[c.variable][c.term] ?? 0
    );
    const firingStrength =
      ruleDef.operator === 'AND'
        ? Math.min(...condDegrees)
        : Math.max(...condDegrees);
    return {
      id: ruleDef.id,
      description: ruleDef.description,
      antecedentText: ruleDef.antecedentText,
      consequentText: ruleDef.consequentText,
      operator: ruleDef.operator,
      firingStrength,
      outputVariable: ruleDef.outputVariable,
      outputTerm: ruleDef.outputTerm,
      active: firingStrength > 0.001,
    };
  });

  return {
    cooling: defuzzifyOutput('cooling', rules),
    lighting: defuzzifyOutput('lighting', rules),
    energySaving: defuzzifyOutput('energySaving', rules),
    flexiblePriority: defuzzifyOutput('flexiblePriority', rules),
  };
}
