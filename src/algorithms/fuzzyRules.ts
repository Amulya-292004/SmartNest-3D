export interface FuzzyCondition {
  variable: 'temperature' | 'occupancy' | 'tariff' | 'solarAvailability';
  term: string;
}

export interface FuzzyRuleDefinition {
  id: string;
  description: string;
  operator: 'AND' | 'OR';
  conditions: FuzzyCondition[];
  outputVariable: 'cooling' | 'lighting' | 'energySaving' | 'flexiblePriority';
  outputTerm: string;
  antecedentText: string;
  consequentText: string;
}

/**
 * Complete validated 22-rule Mamdani Fuzzy Inference rule base covering
 * Cooling Intensity, Lighting Level, Energy-Saving Level, and Flexible Appliance Priority.
 */
export const FUZZY_RULE_BASE: FuzzyRuleDefinition[] = [
  // Cooling Intensity Rules (R1–R8)
  {
    id: 'R1',
    description: 'Turn off cooling whenever the room is completely empty.',
    operator: 'AND',
    conditions: [{ variable: 'occupancy', term: 'empty' }],
    outputVariable: 'cooling',
    outputTerm: 'off',
    antecedentText: 'Occupancy is Empty',
    consequentText: 'Cooling is Off',
  },
  {
    id: 'R2',
    description: 'Turn off cooling when ambient room temperature is already cold.',
    operator: 'AND',
    conditions: [{ variable: 'temperature', term: 'cold' }],
    outputVariable: 'cooling',
    outputTerm: 'off',
    antecedentText: 'Temperature is Cold',
    consequentText: 'Cooling is Off',
  },
  {
    id: 'R3',
    description: 'Use low fan-assisted cooling when comfortable with few occupants.',
    operator: 'AND',
    conditions: [
      { variable: 'temperature', term: 'comfortable' },
      { variable: 'occupancy', term: 'few' },
    ],
    outputVariable: 'cooling',
    outputTerm: 'low',
    antecedentText: 'Temperature is Comfortable AND Occupancy is Few',
    consequentText: 'Cooling is Low',
  },
  {
    id: 'R4',
    description: 'Use moderate cooling when comfortable temperature has many occupants.',
    operator: 'AND',
    conditions: [
      { variable: 'temperature', term: 'comfortable' },
      { variable: 'occupancy', term: 'many' },
    ],
    outputVariable: 'cooling',
    outputTerm: 'medium',
    antecedentText: 'Temperature is Comfortable AND Occupancy is Many',
    consequentText: 'Cooling is Medium',
  },
  {
    id: 'R5',
    description: 'Run high cooling when hot with many occupants and solar or low tariff helps.',
    operator: 'AND',
    conditions: [
      { variable: 'temperature', term: 'hot' },
      { variable: 'occupancy', term: 'many' },
    ],
    outputVariable: 'cooling',
    outputTerm: 'high',
    antecedentText: 'Temperature is Hot AND Occupancy is Many',
    consequentText: 'Cooling is High',
  },
  {
    id: 'R6',
    description: 'Use medium cooling when hot with few occupants under low or medium tariff.',
    operator: 'AND',
    conditions: [
      { variable: 'temperature', term: 'hot' },
      { variable: 'occupancy', term: 'few' },
      { variable: 'tariff', term: 'low' },
    ],
    outputVariable: 'cooling',
    outputTerm: 'high',
    antecedentText: 'Temperature is Hot AND Occupancy is Few AND Tariff is Low',
    consequentText: 'Cooling is High',
  },
  {
    id: 'R7',
    description: 'Moderate cooling when hot with few occupants during medium tariff.',
    operator: 'AND',
    conditions: [
      { variable: 'temperature', term: 'hot' },
      { variable: 'occupancy', term: 'few' },
      { variable: 'tariff', term: 'medium' },
    ],
    outputVariable: 'cooling',
    outputTerm: 'medium',
    antecedentText: 'Temperature is Hot AND Occupancy is Few AND Tariff is Medium',
    consequentText: 'Cooling is Medium',
  },
  {
    id: 'R8',
    description: 'Cap cooling to low-medium eco level when hot with few occupants under peak tariff and low solar.',
    operator: 'AND',
    conditions: [
      { variable: 'temperature', term: 'hot' },
      { variable: 'occupancy', term: 'few' },
      { variable: 'tariff', term: 'high' },
      { variable: 'solarAvailability', term: 'low' },
    ],
    outputVariable: 'cooling',
    outputTerm: 'low',
    antecedentText: 'Temperature is Hot AND Occupancy is Few AND Tariff is High AND Solar is Low',
    consequentText: 'Cooling is Low',
  },

  // Lighting Recommendation Rules (R9–R13)
  {
    id: 'R9',
    description: 'Switch off lights when the room is unoccupied.',
    operator: 'AND',
    conditions: [{ variable: 'occupancy', term: 'empty' }],
    outputVariable: 'lighting',
    outputTerm: 'off',
    antecedentText: 'Occupancy is Empty',
    consequentText: 'Lighting is Off',
  },
  {
    id: 'R10',
    description: 'Dim artificial lighting during strong daylight/solar availability with few people.',
    operator: 'AND',
    conditions: [
      { variable: 'occupancy', term: 'few' },
      { variable: 'solarAvailability', term: 'high' },
    ],
    outputVariable: 'lighting',
    outputTerm: 'dim',
    antecedentText: 'Occupancy is Few AND Solar Availability is High',
    consequentText: 'Lighting is Eco Dim',
  },
  {
    id: 'R11',
    description: 'Use eco dimmed lighting during high peak tariffs when few people are present.',
    operator: 'AND',
    conditions: [
      { variable: 'occupancy', term: 'few' },
      { variable: 'tariff', term: 'high' },
    ],
    outputVariable: 'lighting',
    outputTerm: 'dim',
    antecedentText: 'Occupancy is Few AND Tariff is High',
    consequentText: 'Lighting is Eco Dim',
  },
  {
    id: 'R12',
    description: 'Provide full lighting when many occupants are present and natural solar light is low.',
    operator: 'AND',
    conditions: [
      { variable: 'occupancy', term: 'many' },
      { variable: 'solarAvailability', term: 'low' },
    ],
    outputVariable: 'lighting',
    outputTerm: 'bright',
    antecedentText: 'Occupancy is Many AND Solar Availability is Low',
    consequentText: 'Lighting is Full Bright',
  },
  {
    id: 'R13',
    description: 'Provide balanced lighting when occupants are present under moderate solar.',
    operator: 'AND',
    conditions: [
      { variable: 'occupancy', term: 'few' },
      { variable: 'solarAvailability', term: 'medium' },
    ],
    outputVariable: 'lighting',
    outputTerm: 'dim',
    antecedentText: 'Occupancy is Few AND Solar Availability is Medium',
    consequentText: 'Lighting is Eco Dim',
  },

  // Energy-Saving Level Rules (R14–R17)
  {
    id: 'R14',
    description: 'Aggressive saving when room is empty AND electricity tariff is high.',
    operator: 'AND',
    conditions: [
      { variable: 'occupancy', term: 'empty' },
      { variable: 'tariff', term: 'high' },
    ],
    outputVariable: 'energySaving',
    outputTerm: 'aggressive',
    antecedentText: 'Occupancy is Empty AND Tariff is High',
    consequentText: 'Energy-Saving is Aggressive',
  },
  {
    id: 'R15',
    description: 'Aggressive saving whenever tariff is high AND solar availability is low.',
    operator: 'AND',
    conditions: [
      { variable: 'tariff', term: 'high' },
      { variable: 'solarAvailability', term: 'low' },
    ],
    outputVariable: 'energySaving',
    outputTerm: 'aggressive',
    antecedentText: 'Tariff is High AND Solar Availability is Low',
    consequentText: 'Energy-Saving is Aggressive',
  },
  {
    id: 'R16',
    description: 'Moderate energy saving when tariff is medium.',
    operator: 'AND',
    conditions: [{ variable: 'tariff', term: 'medium' }],
    outputVariable: 'energySaving',
    outputTerm: 'moderate',
    antecedentText: 'Tariff is Medium',
    consequentText: 'Energy-Saving is Moderate',
  },
  {
    id: 'R17',
    description: 'Normal operating profile when solar availability is high OR tariff is low.',
    operator: 'OR',
    conditions: [
      { variable: 'solarAvailability', term: 'high' },
      { variable: 'tariff', term: 'low' },
    ],
    outputVariable: 'energySaving',
    outputTerm: 'normal',
    antecedentText: 'Solar Availability is High OR Tariff is Low',
    consequentText: 'Energy-Saving is Normal',
  },

  // Flexible Appliance Priority Rules (R18–R22)
  {
    id: 'R18',
    description: 'Prioritize flexible appliances (washer, dishwasher, heater) when solar availability is high.',
    operator: 'AND',
    conditions: [{ variable: 'solarAvailability', term: 'high' }],
    outputVariable: 'flexiblePriority',
    outputTerm: 'run',
    antecedentText: 'Solar Availability is High',
    consequentText: 'Flexible Priority is Run Now',
  },
  {
    id: 'R19',
    description: 'Run flexible appliances when off-peak electricity tariff is low.',
    operator: 'AND',
    conditions: [{ variable: 'tariff', term: 'low' }],
    outputVariable: 'flexiblePriority',
    outputTerm: 'run',
    antecedentText: 'Tariff is Low',
    consequentText: 'Flexible Priority is Run Now',
  },
  {
    id: 'R20',
    description: 'Defer flexible appliances during peak tariff when solar availability is low.',
    operator: 'AND',
    conditions: [
      { variable: 'tariff', term: 'high' },
      { variable: 'solarAvailability', term: 'low' },
    ],
    outputVariable: 'flexiblePriority',
    outputTerm: 'defer',
    antecedentText: 'Tariff is High AND Solar Availability is Low',
    consequentText: 'Flexible Priority is Defer',
  },
  {
    id: 'R21',
    description: 'Neutral priority under medium tariff and medium solar availability.',
    operator: 'AND',
    conditions: [
      { variable: 'tariff', term: 'medium' },
      { variable: 'solarAvailability', term: 'medium' },
    ],
    outputVariable: 'flexiblePriority',
    outputTerm: 'neutral',
    antecedentText: 'Tariff is Medium AND Solar Availability is Medium',
    consequentText: 'Flexible Priority is Neutral',
  },
  {
    id: 'R22',
    description: 'Defer heavy flexible loads under medium tariff when solar is low and room temperature is hot.',
    operator: 'AND',
    conditions: [
      { variable: 'tariff', term: 'medium' },
      { variable: 'solarAvailability', term: 'low' },
      { variable: 'temperature', term: 'hot' },
    ],
    outputVariable: 'flexiblePriority',
    outputTerm: 'defer',
    antecedentText: 'Tariff is Medium AND Solar is Low AND Temperature is Hot',
    consequentText: 'Flexible Priority is Defer',
  },
];
