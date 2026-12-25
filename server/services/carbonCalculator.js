const {
  getActivityDefinition,
  convertUnit,
  regionalElectricityFactors,
} = require('../config/emissionFactors');

/**
 * Deterministic, versioned carbon emissions calculation engine.
 * Never trusts frontend-supplied CO₂ values.
 *
 * @param {string} type - Activity type key or alias
 * @param {number|string} quantity - Numeric activity quantity
 * @param {object} [options] - Optional { unit, region }
 * @returns {object} Detailed calculation result + factor metadata
 */
function calculateCarbon(type, quantity, options = {}) {
  const definition = getActivityDefinition(type);
  if (!definition) {
    throw new Error(
      `Unsupported activity type: "${type}". Check /api/emission-factors for supported activities.`
    );
  }

  const numQuantity = parseFloat(quantity);
  if (isNaN(numQuantity) || !isFinite(numQuantity) || numQuantity <= 0) {
    throw new Error('Quantity must be a valid positive number greater than 0.');
  }

  // Optional unit conversion into the factor's base unit
  const inputUnit = options.unit || definition.unit;
  let baseQuantity = numQuantity;
  let wasConverted = false;

  if (inputUnit !== definition.unit) {
    const conv = convertUnit(numQuantity, inputUnit, definition.unit);
    baseQuantity = conv.value;
    wasConverted = conv.converted;
  }

  // DP2: Absurd Input Detection (checked in base unit)
  if (baseQuantity > definition.maxThreshold) {
    const labelWord = definition.unit === 'km' ? 'distance' : 'quantity';
    const error = new Error(
      `The entered ${labelWord} (${baseQuantity} ${definition.unit}) is unusually high. Maximum accepted is ${definition.maxThreshold} ${definition.unit}. Please check the value.`
    );
    error.isAbsurdInput = true;
    error.maxThreshold = definition.maxThreshold;
    error.unit = definition.unit;
    throw error;
  }

  // Optional regional electricity override
  let factorValue = definition.factor;
  let region = definition.region || 'GLOBAL';
  let sourceOrg = definition.sourceOrg;
  let factorStatus = definition.status;

  if (definition.key === 'electricity' && options.region) {
    const regKey = String(options.region).toUpperCase();
    const regDef = regionalElectricityFactors[regKey];
    if (regDef) {
      factorValue = regDef.factor;
      region = regKey;
      sourceOrg = regDef.sourceOrg;
      factorStatus = regDef.status;
    }
  }

  // Emissions = Activity Quantity × Applicable Emission Factor (kg CO₂e)
  const rawCo2 = baseQuantity * factorValue;
  const co2 = Number(rawCo2.toFixed(2));

  return {
    type: definition.key,
    label: definition.label,
    quantity: Number(baseQuantity.toFixed(4)),
    inputQuantity: numQuantity,
    inputUnit,
    unit: definition.unit,
    wasConverted,
    emissionFactor: factorValue,
    co2,
    category: definition.category,
    factorId: definition.id,
    factorVersion: definition.version,
    region,
    sourceOrg,
    sourceRef: definition.sourceRef,
    publicationYear: definition.publicationYear,
    boundary: definition.boundary,
    uncertainty: definition.uncertainty,
    factorStatus,
    formula: `${Number(baseQuantity.toFixed(4))} ${definition.unit} × ${factorValue.toFixed(2)} kg/${definition.unit} = ${co2.toFixed(2)} kg CO₂e`,
  };
}

module.exports = {
  calculateCarbon,
};
