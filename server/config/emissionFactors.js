/**
 * Centralized, versioned emission factor registry for CarbonMap.
 *
 * IMPORTANT DATA INTEGRITY NOTICE:
 * - Legacy CarbonMap keys (car, bike, bus, train, flight, lpg, electricity, wood, coal,
 *   veg_meal, non_veg_meal) preserve the exact values enforced by the project's existing
 *   calculator test suite (status: 'legacy-baseline').
 * - Extended category factors (EVs, dairy, food waste, lifestyle, waste, etc.) are marked
 *   explicitly with source references and status: 'reference-estimate' — they are configurable
 *   planning defaults based on commonly cited public methodologies (UK DESNZ/DEFRA, IPCC AR6,
 *   US EPA GHG Emission Factors Hub, IEA/CEA India grid averages) and MUST NOT be represented
 *   as audited or site-specific measurements without verification for the user's region/year.
 */

const FACTOR_REGISTRY_VERSION = '2.0.0';

const EMISSION_FACTORS = {
  CAR: 0.20,
  BIKE: 0.10,
  BUS: 0.08,
  TRAIN: 0.04,
  FLIGHT: 0.25,
  LPG: 3.00,
  ELECTRICITY: 0.80,
  WOOD: 1.80,
  COAL: 2.40,
  VEG_MEAL: 1.00,
  NON_VEG_MEAL: 2.50,
};

const UNIT_CONVERSIONS = {
  distance: {
    base: 'km',
    factors: { km: 1, mi: 1.60934, m: 0.001 },
  },
  energy: {
    base: 'kWh',
    factors: { kWh: 1, MWh: 1000, Wh: 0.001 },
  },
  mass: {
    base: 'kg',
    factors: { kg: 1, g: 0.001, lb: 0.453592, t: 1000 },
  },
  meals: {
    base: 'meals',
    factors: { meals: 1, meal: 1 },
  },
  spend_usd: {
    base: 'USD',
    factors: { USD: 1, INR: 0.012, EUR: 1.08, GBP: 1.27 },
  },
};

function convertUnit(value, fromUnit, toUnit) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error('Value to convert must be a valid finite number.');
  }
  if (!fromUnit || !toUnit || fromUnit === toUnit) {
    return { value: num, unit: toUnit || fromUnit, converted: false };
  }
  const f = fromUnit.trim();
  const t = toUnit.trim();
  for (const group of Object.values(UNIT_CONVERSIONS)) {
    const keys = Object.keys(group.factors);
    const fKey = keys.find((k) => k.toLowerCase() === f.toLowerCase());
    const tKey = keys.find((k) => k.toLowerCase() === t.toLowerCase());
    if (fKey && tKey) {
      const inBase = num * group.factors[fKey];
      const out = inBase / group.factors[tKey];
      return { value: Number(out.toFixed(6)), unit: tKey, converted: true };
    }
  }
  throw new Error(`Unsupported unit conversion from "${fromUnit}" to "${toUnit}".`);
}

function getAllowedUnitsForBase(baseUnit) {
  for (const group of Object.values(UNIT_CONVERSIONS)) {
    if (group.base.toLowerCase() === String(baseUnit).toLowerCase()) {
      return Object.keys(group.factors);
    }
  }
  return [baseUnit];
}

const regionalElectricityFactors = {
  GLOBAL: { region: 'Global (Default Grid)', factor: 0.80, sourceOrg: 'CarbonMap Baseline (legacy)', year: 2024, status: 'legacy-baseline' },
  IN: { region: 'India (National Grid Avg)', factor: 0.71, sourceOrg: 'CEA India CO₂ Baseline Reference', year: 2024, status: 'reference-estimate' },
  US: { region: 'United States (Grid Avg)', factor: 0.39, sourceOrg: 'US EPA eGRID Reference', year: 2023, status: 'reference-estimate' },
  UK: { region: 'United Kingdom (Grid Avg)', factor: 0.21, sourceOrg: 'UK DESNZ/DEFRA Conversion Factors Ref', year: 2024, status: 'reference-estimate' },
  EU: { region: 'European Union (Grid Avg)', factor: 0.25, sourceOrg: 'EEA Grid Intensity Reference', year: 2023, status: 'reference-estimate' },
  RENEWABLE: { region: 'Certified Renewable / Solar', factor: 0.04, sourceOrg: 'IPCC AR5/AR6 Lifecycle Median Ref', year: 2022, status: 'reference-estimate' },
};

const makeDef = (opts) => ({
  id: opts.id || `cm-${opts.key}-v2`,
  key: opts.key,
  label: opts.label,
  unit: opts.unit,
  allowedUnits: opts.allowedUnits || getAllowedUnitsForBase(opts.unit),
  factor: opts.factor,
  category: opts.category,
  maxThreshold: opts.maxThreshold,
  region: opts.region || 'GLOBAL',
  sourceOrg: opts.sourceOrg || 'CarbonMap Legacy Baseline',
  sourceRef: opts.sourceRef || 'DECISIONS.md (CarbonMap Project Specification)',
  publicationYear: opts.publicationYear || 2025,
  version: opts.version || FACTOR_REGISTRY_VERSION,
  boundary: opts.boundary || 'Activity-based direct & operational estimate (kg CO₂e)',
  uncertainty: opts.uncertainty || '±15%–25% typical variance across vehicles/grids/diets',
  status: opts.status || 'legacy-baseline',
  description: opts.description || '',
});

const ACTIVITY_DEFINITIONS = {
  // === Transportation ===
  car: makeDef({
    key: 'car',
    label: 'Car',
    unit: 'km',
    factor: EMISSION_FACTORS.CAR,
    category: 'Transport',
    maxThreshold: 2000,
    status: 'legacy-baseline',
    description: 'Private passenger car (CarbonMap baseline factor)',
  }),
  petrol_car: makeDef({
    key: 'petrol_car',
    label: 'Petrol Car',
    unit: 'km',
    factor: 0.19,
    category: 'Transport',
    maxThreshold: 2000,
    sourceOrg: 'UK DESNZ/DEFRA Avg Passenger Car Ref',
    sourceRef: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    publicationYear: 2024,
    status: 'reference-estimate',
    description: 'Average petrol passenger car (tank-to-wheel + typical occupancy)',
  }),
  diesel_car: makeDef({
    key: 'diesel_car',
    label: 'Diesel Car',
    unit: 'km',
    factor: 0.17,
    category: 'Transport',
    maxThreshold: 2000,
    sourceOrg: 'UK DESNZ/DEFRA Avg Diesel Car Ref',
    sourceRef: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    publicationYear: 2024,
    status: 'reference-estimate',
    description: 'Average diesel passenger car (tailpipe estimate)',
  }),
  electric_car: makeDef({
    key: 'electric_car',
    label: 'Electric Car (EV)',
    unit: 'km',
    factor: 0.06,
    category: 'Transport',
    maxThreshold: 2000,
    sourceOrg: 'IEA / EPA EV Operational Ref (mixed grid)',
    sourceRef: 'https://www.epa.gov/greenvehicles',
    publicationYear: 2024,
    status: 'reference-estimate',
    description: 'Battery electric vehicle on average mixed electricity grid (~0.18 kWh/km)',
  }),
  bike: makeDef({
    key: 'bike',
    label: 'Bike/Motorcycle',
    unit: 'km',
    factor: EMISSION_FACTORS.BIKE,
    category: 'Transport',
    maxThreshold: 1500,
    status: 'legacy-baseline',
    description: 'Motorcycle / scooter travel',
  }),
  bus: makeDef({
    key: 'bus',
    label: 'Bus',
    unit: 'km',
    factor: EMISSION_FACTORS.BUS,
    category: 'Transport',
    maxThreshold: 1000,
    status: 'legacy-baseline',
    description: 'Public city or regional bus transit',
  }),
  train: makeDef({
    key: 'train',
    label: 'Train/Metro',
    unit: 'km',
    factor: EMISSION_FACTORS.TRAIN,
    category: 'Transport',
    maxThreshold: 5000,
    status: 'legacy-baseline',
    description: 'Rail & rapid metro transit',
  }),
  flight: makeDef({
    key: 'flight',
    label: 'Flight',
    unit: 'km',
    factor: EMISSION_FACTORS.FLIGHT,
    category: 'Transport',
    maxThreshold: 20000,
    status: 'legacy-baseline',
    description: 'Commercial air travel (passenger-km)',
  }),
  cycling: makeDef({
    key: 'cycling',
    label: 'Cycling',
    unit: 'km',
    factor: 0.00,
    category: 'Transport',
    maxThreshold: 500,
    sourceOrg: 'Direct operational zero-tailpipe factor',
    sourceRef: 'IPCC Transport Active Mobility Guidance',
    publicationYear: 2023,
    boundary: 'Operational tailpipe emissions (excludes bike manufacturing)',
    uncertainty: '0 kg operational tailpipe',
    status: 'reference-estimate',
    description: 'Zero-tailpipe active cycling commute',
  }),
  walking: makeDef({
    key: 'walking',
    label: 'Walking',
    unit: 'km',
    factor: 0.00,
    category: 'Transport',
    maxThreshold: 200,
    sourceOrg: 'Direct operational zero-tailpipe factor',
    sourceRef: 'IPCC Transport Active Mobility Guidance',
    publicationYear: 2023,
    boundary: 'Operational tailpipe emissions',
    uncertainty: '0 kg operational tailpipe',
    status: 'reference-estimate',
    description: 'Zero-emission walking trip',
  }),

  // === Electricity & Energy ===
  electricity: makeDef({
    key: 'electricity',
    label: 'Electricity',
    unit: 'kWh',
    factor: EMISSION_FACTORS.ELECTRICITY,
    category: 'Electricity',
    maxThreshold: 5000,
    status: 'legacy-baseline',
    description: 'Residential & workspace grid electricity',
  }),
  electricity_renewable: makeDef({
    key: 'electricity_renewable',
    label: 'Renewable Electricity',
    unit: 'kWh',
    factor: 0.04,
    category: 'Electricity',
    maxThreshold: 5000,
    sourceOrg: 'IPCC Lifecycle Median Solar/Wind Ref',
    sourceRef: 'https://www.ipcc.ch/',
    publicationYear: 2022,
    boundary: 'Cradle-to-grave lifecycle estimate',
    status: 'reference-estimate',
    description: 'Solar, wind, or certified green-tariff electricity',
  }),
  lpg: makeDef({
    key: 'lpg',
    label: 'LPG',
    unit: 'kg',
    factor: EMISSION_FACTORS.LPG,
    category: 'Electricity',
    maxThreshold: 100,
    status: 'legacy-baseline',
    description: 'Cooking & heating LPG cylinder gas',
  }),
  wood: makeDef({
    key: 'wood',
    label: 'Wood/Firewood',
    unit: 'kg',
    factor: EMISSION_FACTORS.WOOD,
    category: 'Electricity',
    maxThreshold: 500,
    status: 'legacy-baseline',
    description: 'Firewood fuel combustion',
  }),
  coal: makeDef({
    key: 'coal',
    label: 'Coal',
    unit: 'kg',
    factor: EMISSION_FACTORS.COAL,
    category: 'Electricity',
    maxThreshold: 500,
    status: 'legacy-baseline',
    description: 'Coal fuel combustion',
  }),

  // === Food ===
  veg_meal: makeDef({
    key: 'veg_meal',
    label: 'Vegetarian Meal',
    unit: 'meals',
    factor: EMISSION_FACTORS.VEG_MEAL,
    category: 'Food',
    maxThreshold: 50,
    status: 'legacy-baseline',
    description: 'Vegetarian meal (CarbonMap baseline factor)',
  }),
  non_veg_meal: makeDef({
    key: 'non_veg_meal',
    label: 'Non-Vegetarian Meal',
    unit: 'meals',
    factor: EMISSION_FACTORS.NON_VEG_MEAL,
    category: 'Food',
    maxThreshold: 50,
    status: 'legacy-baseline',
    description: 'Meat, poultry, or seafood meal (CarbonMap baseline factor)',
  }),
  plant_based_meal: makeDef({
    key: 'plant_based_meal',
    label: 'Plant-Based Meal',
    unit: 'meals',
    factor: 0.50,
    category: 'Food',
    maxThreshold: 50,
    sourceOrg: 'Poore & Nemecek / Our World in Data Ref',
    sourceRef: 'https://ourworldindata.org/food-choice-vs-eating-local',
    publicationYear: 2023,
    boundary: 'Cradle-to-retail food supply estimate',
    status: 'reference-estimate',
    description: 'Fully plant-based / vegan meal',
  }),
  meat_beef: makeDef({
    key: 'meat_beef',
    label: 'Red Meat (kg)',
    unit: 'kg',
    factor: 27.00,
    category: 'Food',
    maxThreshold: 50,
    sourceOrg: 'Our World in Data / IPCC Food Systems Ref',
    sourceRef: 'https://ourworldindata.org/environmental-impacts-of-food',
    publicationYear: 2023,
    boundary: 'Cradle-to-retail estimate (high regional variance)',
    uncertainty: '±30%–50% depending on farm system',
    status: 'reference-estimate',
    description: 'Beef / ruminant meat by weight',
  }),
  dairy: makeDef({
    key: 'dairy',
    label: 'Dairy Products (kg)',
    unit: 'kg',
    factor: 3.20,
    category: 'Food',
    maxThreshold: 100,
    sourceOrg: 'Our World in Data / FAO Dairy Ref',
    sourceRef: 'https://ourworldindata.org/environmental-impacts-of-food',
    publicationYear: 2023,
    boundary: 'Cradle-to-retail estimate',
    status: 'reference-estimate',
    description: 'Milk, yogurt, butter & cheese blended average',
  }),
  food_waste: makeDef({
    key: 'food_waste',
    label: 'Food Waste',
    unit: 'kg',
    factor: 2.50,
    category: 'Food',
    maxThreshold: 200,
    sourceOrg: 'FAO / EPA Food Waste Estimate Ref',
    sourceRef: 'https://www.epa.gov/warm',
    publicationYear: 2023,
    boundary: 'Landfill disposal + upstream waste estimate',
    status: 'reference-estimate',
    description: 'Discarded edible food sent to general waste',
  }),

  // === Lifestyle (Spend-based Illustrative Estimates) ===
  shopping: makeDef({
    key: 'shopping',
    label: 'General Shopping',
    unit: 'USD',
    factor: 0.42,
    category: 'Lifestyle',
    maxThreshold: 50000,
    sourceOrg: 'US EPA Supply Chain GHG Factors (Spend-Based Ref)',
    sourceRef: 'https://www.epa.gov/climateleadership/supply-chain-guidance',
    publicationYear: 2023,
    boundary: 'Cradle-to-shelf spend-based screening estimate',
    uncertainty: '±35%–50% (spend-based estimates are approximate)',
    status: 'reference-estimate',
    description: 'Screening estimate for general retail purchases',
  }),
  clothing: makeDef({
    key: 'clothing',
    label: 'Clothing & Apparel',
    unit: 'USD',
    factor: 0.55,
    category: 'Lifestyle',
    maxThreshold: 20000,
    sourceOrg: 'Spend-Based Apparel Screening Ref',
    sourceRef: 'https://www.epa.gov/climateleadership/supply-chain-guidance',
    publicationYear: 2023,
    boundary: 'Cradle-to-shelf spend-based screening estimate',
    uncertainty: '±40%',
    status: 'reference-estimate',
    description: 'Estimated footprint per USD spent on apparel',
  }),
  electronics: makeDef({
    key: 'electronics',
    label: 'Electronics',
    unit: 'USD',
    factor: 0.65,
    category: 'Lifestyle',
    maxThreshold: 50000,
    sourceOrg: 'Spend-Based Electronics Screening Ref',
    sourceRef: 'https://www.epa.gov/climateleadership/supply-chain-guidance',
    publicationYear: 2023,
    boundary: 'Cradle-to-shelf spend-based screening estimate',
    uncertainty: '±40%',
    status: 'reference-estimate',
    description: 'Estimated embodied footprint per USD on electronics',
  }),
  household: makeDef({
    key: 'household',
    label: 'Household Goods',
    unit: 'USD',
    factor: 0.35,
    category: 'Lifestyle',
    maxThreshold: 25000,
    sourceOrg: 'Spend-Based Household Goods Screening Ref',
    sourceRef: 'https://www.epa.gov/climateleadership/supply-chain-guidance',
    publicationYear: 2023,
    boundary: 'Cradle-to-shelf spend-based screening estimate',
    uncertainty: '±35%',
    status: 'reference-estimate',
    description: 'Furniture, appliances & home supplies screening estimate',
  }),

  // === Waste ===
  general_waste: makeDef({
    key: 'general_waste',
    label: 'General Landfill Waste',
    unit: 'kg',
    factor: 0.58,
    category: 'Waste',
    maxThreshold: 500,
    sourceOrg: 'UK DESNZ/DEFRA Mixed Municipal Waste Ref',
    sourceRef: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    publicationYear: 2024,
    boundary: 'End-of-life landfill treatment',
    status: 'reference-estimate',
    description: 'Non-recycled mixed household waste to landfill',
  }),
  recycling: makeDef({
    key: 'recycling',
    label: 'Recycled Waste',
    unit: 'kg',
    factor: 0.05,
    category: 'Waste',
    maxThreshold: 500,
    sourceOrg: 'UK DESNZ/DEFRA Recycling Processing Ref',
    sourceRef: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    publicationYear: 2024,
    boundary: 'Sorting & reprocessing (excludes avoided virgin material credit)',
    status: 'reference-estimate',
    description: 'Sorted paper, plastic, glass & metal recycling',
  }),
  composting: makeDef({
    key: 'composting',
    label: 'Composted Organic Waste',
    unit: 'kg',
    factor: 0.02,
    category: 'Waste',
    maxThreshold: 500,
    sourceOrg: 'EPA WARM / Composting Process Ref',
    sourceRef: 'https://www.epa.gov/warm',
    publicationYear: 2023,
    boundary: 'Aerobic composting process emissions',
    status: 'reference-estimate',
    description: 'Organic kitchen & garden waste composted',
  }),
};

const ALIAS_MAP = {
  car_travel: 'car',
  bus_travel: 'bus',
  motorcycle: 'bike',
  scooter: 'bike',
  metro: 'train',
  ev: 'electric_car',
  ev_car: 'electric_car',
  vegetarian_meal: 'veg_meal',
  non_vegetarian_meal: 'non_veg_meal',
  vegan_meal: 'plant_based_meal',
  cycle: 'cycling',
  walk: 'walking',
  solar: 'electricity_renewable',
  landfill: 'general_waste',
  compost: 'composting',
  recycle: 'recycling',
};

function getActivityDefinition(typeInput) {
  if (!typeInput || typeof typeInput !== 'string') return null;
  const clean = typeInput.trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (ACTIVITY_DEFINITIONS[clean]) {
    return ACTIVITY_DEFINITIONS[clean];
  }
  if (ALIAS_MAP[clean] && ACTIVITY_DEFINITIONS[ALIAS_MAP[clean]]) {
    return ACTIVITY_DEFINITIONS[ALIAS_MAP[clean]];
  }

  const match = Object.values(ACTIVITY_DEFINITIONS).find(
    (item) => item.label.toLowerCase() === typeInput.trim().toLowerCase()
  );
  return match || null;
}

function listCategories() {
  return ['Transport', 'Electricity', 'Food', 'Lifestyle', 'Waste'];
}

module.exports = {
  FACTOR_REGISTRY_VERSION,
  EMISSION_FACTORS,
  ACTIVITY_DEFINITIONS,
  UNIT_CONVERSIONS,
  regionalElectricityFactors,
  getActivityDefinition,
  convertUnit,
  listCategories,
};
