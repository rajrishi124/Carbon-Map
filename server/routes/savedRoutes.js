const express = require('express');
const router = express.Router();
const SavedRoute = require('../models/SavedRoute');
const { getOwnerFilter } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const routes = await SavedRoute.find(getOwnerFilter(req)).sort({ createdAt: -1 });
    res.json({ success: true, count: routes.length, data: routes });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, source, destination, distanceKm, mode, fuelType, passengers, frequencyPerWeek, isRecurring, co2PerTripKg, co2SavedVsCarKg } = req.body;
    if (!source || !destination || !distanceKm || !mode) {
      return res.status(400).json({ success: false, message: 'Source, destination, distance, and mode are required.' });
    }
    const saved = await SavedRoute.create({
      userId: req.user?.id || null,
      name: String(name || `${source} → ${destination}`).trim().slice(0, 140),
      source: String(source).trim(),
      destination: String(destination).trim(),
      distanceKm: Number(distanceKm),
      mode: String(mode),
      fuelType: String(fuelType || 'petrol'),
      passengers: Math.max(1, Number(passengers) || 1),
      frequencyPerWeek: Math.max(1, Number(frequencyPerWeek) || 1),
      isRecurring: Boolean(isRecurring),
      co2PerTripKg: Number(co2PerTripKg) || 0,
      co2SavedVsCarKg: Number(co2SavedVsCarKg) || 0,
    });
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await SavedRoute.findOneAndDelete({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!deleted) return res.status(404).json({ success: false, message: 'Saved route not found.' });
    res.json({ success: true, message: 'Saved route deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

