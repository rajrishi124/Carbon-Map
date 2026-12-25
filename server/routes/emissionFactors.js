const express = require('express');
const router = express.Router();
const {
  FACTOR_REGISTRY_VERSION,
  ACTIVITY_DEFINITIONS,
  regionalElectricityFactors,
  convertUnit,
  listCategories,
} = require('../config/emissionFactors');
const { calculateCarbon } = require('../services/carbonCalculator');

router.get('/', (req, res) => {
  const { category } = req.query;
  let factors = Object.values(ACTIVITY_DEFINITIONS);
  if (category && category !== 'All') {
    factors = factors.filter((f) => f.category.toLowerCase() === String(category).toLowerCase());
  }
  res.json({
    success: true,
    version: FACTOR_REGISTRY_VERSION,
    categories: listCategories(),
    regionalElectricityFactors,
    count: factors.length,
    data: factors,
  });
});

router.post('/convert', (req, res) => {
  try {
    const { value, fromUnit, toUnit } = req.body;
    const result = convertUnit(value, fromUnit, toUnit);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/preview', (req, res) => {
  try {
    const { type, quantity, unit, region } = req.body;
    const result = calculateCarbon(type, quantity, { unit, region });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
      ...(err.isAbsurdInput && { isAbsurdInput: true, maxThreshold: err.maxThreshold, unit: err.unit }),
    });
  }
});

module.exports = router;

