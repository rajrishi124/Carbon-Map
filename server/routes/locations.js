const express = require('express');
const router = express.Router();
const SavedLocation = require('../models/SavedLocation');
const { getOwnerFilter } = require('../middleware/auth');

/**
 * Curated reference layer points (clearly marked as illustrative/reference placeholders
 * until live external OpenChargeMap / OpenAQ / municipal API keys are configured).
 */
const REFERENCE_LAYERS = [
  { id: 'ref-ev-1', name: 'Central EV Fast Charge Hub (Sample)', category: 'EV Charging', dataKind: 'regional', lat: 28.6139, lng: 77.2090, dataSource: 'Illustrative Reference Layer (configure external API for live stations)', updatedAt: null },
  { id: 'ref-rec-1', name: 'Municipal Material Recycling Drop-off (Sample)', category: 'Recycling', dataKind: 'regional', lat: 28.6315, lng: 77.2167, dataSource: 'Illustrative Reference Layer', updatedAt: null },
  { id: 'ref-green-1', name: 'City Botanical Green Park (Sample)', category: 'Green Space', dataKind: 'regional', lat: 28.5931, lng: 77.2197, dataSource: 'Illustrative Reference Layer', updatedAt: null },
  { id: 'ref-transit-1', name: 'Interchange Metro & Bus Hub (Sample)', category: 'Public Transit', dataKind: 'regional', lat: 28.6429, lng: 77.2191, dataSource: 'Illustrative Reference Layer', updatedAt: null },
  { id: 'ref-bike-1', name: 'Protected Cycling Corridor (Sample)', category: 'Bike Lane', dataKind: 'regional', lat: 28.6129, lng: 77.2295, dataSource: 'Illustrative Reference Layer', updatedAt: null },
  { id: 'ref-solar-1', name: 'Community Solar Microgrid (Sample)', category: 'Renewable', dataKind: 'regional', lat: 28.5672, lng: 77.2100, dataSource: 'Illustrative Reference Layer', updatedAt: null },
  { id: 'ref-ind-1', name: 'Industrial Estate Zone (Estimated)', category: 'Industrial', dataKind: 'estimated', lat: 28.5355, lng: 77.2700, emissionKg: 420, dataSource: 'Illustrative Estimated Marker — NOT audited inventory', updatedAt: null },
];

router.get('/layers', (req, res) => {
  const { category } = req.query;
  const items = category && category !== 'All'
    ? REFERENCE_LAYERS.filter((i) => i.category === category)
    : REFERENCE_LAYERS;

  res.json({
    success: true,
    isLiveExternalData: false,
    disclaimer: 'External map/EV/air-quality APIs are not configured in this environment. Displaying clearly labeled illustrative reference layers alongside your saved personal locations.',
    units: { emissions: 'kg CO₂e', airQuality: 'AQI index (NOT equivalent to CO₂e)' },
    data: items,
  });
});

router.get('/air-quality', (req, res) => {
  const hasKey = Boolean(process.env.AIR_QUALITY_API_KEY);
  res.json({
    success: true,
    isLiveExternalData: hasKey && false,
    configuredKey: hasKey,
    disclaimer: 'AQI measures ambient air pollutants (PM2.5, PM10, NO₂, O₃) and is NOT equivalent to CO₂e greenhouse gas emissions. Connect AIR_QUALITY_API_KEY (e.g. OpenAQ/WAQI) for live station feeds.',
    data: [
      { id: 'aq-info-1', station: 'Configure AIR_QUALITY_API_KEY for live stations', aqi: null, pm25: null, category: 'Air Quality', dataKind: 'air_quality', status: 'unavailable' },
    ],
  });
});

router.get('/', async (req, res, next) => {
  try {
    const ownerFilter = getOwnerFilter(req);
    const locations = await SavedLocation.find(ownerFilter).sort({ createdAt: -1 });
    res.json({ success: true, count: locations.length, data: locations });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, category, dataKind, lat, lng, emissionKg, aqi, notes } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Location name is required.' });
    }
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || numLat < -90 || numLat > 90 || !Number.isFinite(numLng) || numLng < -180 || numLng > 180) {
      return res.status(400).json({ success: false, message: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
    }
    const saved = await SavedLocation.create({
      userId: req.user?.id || null,
      name: String(name).trim(),
      category: category || 'Personal',
      dataKind: dataKind || 'personal',
      lat: numLat,
      lng: numLng,
      emissionKg: Number(emissionKg) || 0,
      aqi: aqi !== undefined && aqi !== '' && aqi !== null ? Number(aqi) : null,
      notes: String(notes || '').trim(),
      isPrivate: true,
      dataSource: 'User entry (private)',
    });
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await SavedLocation.findOneAndDelete({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!deleted) return res.status(404).json({ success: false, message: 'Location not found.' });
    res.json({ success: true, message: 'Location deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

