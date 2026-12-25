import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Map,
  Flame,
  Leaf,
  Wind,
  Compass,
  ZoomIn,
  ZoomOut,
  Maximize2,
  LocateFixed,
  Plus,
  Trash2,
  Search,
  Info,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Tabs } from '../components/ui/Primitives';
import RoutePlanner from './RoutePlanner';

const MAP_TABS = [
  { id: 'heatmap', label: 'Carbon Heatmap', icon: Flame },
  { id: 'green', label: 'Green Locations', icon: Leaf },
  { id: 'air', label: 'Air Quality', icon: Wind },
  { id: 'routes', label: 'Route Planner', icon: Compass },
];

const KIND_COLORS = {
  personal: '#16A34A',
  regional: '#14B8A6',
  industrial: '#E11D48',
  estimated: '#F59E0B',
  air_quality: '#6366F1',
};

export default function ExploreMap() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('heatmap');
  const [layers, setLayers] = useState([]);
  const [savedLocations, setSavedLocations] = useState([]);
  const [airQuality, setAirQuality] = useState(null);
  const [layerDisclaimer, setLayerDisclaimer] = useState('');

  // Controls
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [selectedLoc, setSelectedLoc] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [userCoords, setUserCoords] = useState(null);
  const mapContainerRef = useRef(null);

  // Add location form
  const [newLoc, setNewLoc] = useState({ name: '', category: 'Personal', lat: '28.6139', lng: '77.2090', emissionKg: '', notes: '' });

  const loadData = async () => {
    try {
      const [layerRes, locRes, aqRes] = await Promise.all([
        api.getMapLayers('All'),
        api.getSavedLocations(),
        api.getAirQuality(),
      ]);
      if (layerRes?.success) {
        setLayers(layerRes.data || []);
        setLayerDisclaimer(layerRes.disclaimer || '');
      }
      if (locRes?.success) setSavedLocations(locRes.data || []);
      if (aqRes?.success) setAirQuality(aqRes);
    } catch (err) {
      showToast(err.message || 'Failed to load map data.', 'error');
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allPoints = useMemo(() => {
    const combined = [
      ...savedLocations.map((l) => ({ ...l, id: l._id, isSaved: true })),
      ...layers.map((l) => ({ ...l, isSaved: false })),
    ];
    return combined.filter((p) => {
      if (activeTab === 'green' && p.dataKind === 'estimated') return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (search.trim() && !p.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
      return true;
    });
  }, [savedLocations, layers, categoryFilter, search, activeTab]);

  // Project lat/lng into a clean SVG canvas (auto-fit around active markers)
  const projected = useMemo(() => {
    if (!allPoints.length) return [];
    const lats = allPoints.map((p) => p.lat);
    const lngs = allPoints.map((p) => p.lng);
    const minLat = Math.min(...lats) - 0.04;
    const maxLat = Math.max(...lats) + 0.04;
    const minLng = Math.min(...lngs) - 0.04;
    const maxLng = Math.max(...lngs) + 0.04;
    const latSpan = Math.max(0.05, maxLat - minLat);
    const lngSpan = Math.max(0.05, maxLng - minLng);

    return allPoints.map((p) => ({
      ...p,
      x: 60 + ((p.lng - minLng) / lngSpan) * 680,
      y: 340 - ((p.lat - minLat) / latSpan) * 280,
    }));
  }, [allPoints]);

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: Number(pos.coords.latitude.toFixed(4)), lng: Number(pos.coords.longitude.toFixed(4)) };
        setUserCoords(coords);
        setNewLoc((prev) => ({ ...prev, lat: String(coords.lat), lng: String(coords.lng) }));
        showToast('Location captured privately in your session only.', 'success');
      },
      () => showToast('Location permission denied. You can still enter coordinates manually.', 'warning')
    );
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    try {
      const res = await api.saveLocation({
        ...newLoc,
        lat: Number(newLoc.lat),
        lng: Number(newLoc.lng),
        emissionKg: Number(newLoc.emissionKg) || 0,
      });
      if (res?.success) {
        showToast('Location saved privately.', 'success');
        setNewLoc({ name: '', category: 'Personal', lat: '28.6139', lng: '77.2090', emissionKg: '', notes: '' });
        await loadData();
      }
    } catch (err) {
      showToast(err.message || 'Failed to save location.', 'error');
    }
  };

  const handleDeleteLocation = async (id) => {
    try {
      await api.deleteLocation(id);
      showToast('Location removed.', 'success');
      if (selectedLoc?.id === id) setSelectedLoc(null);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Could not delete location.', 'error');
    }
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id]));
  };

  const handleFullscreen = () => {
    mapContainerRef.current?.requestFullscreen?.().catch(() => {});
  };

  const comparePoints = allPoints.filter((p) => compareIds.includes(p.id));

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Map className="w-6 h-6 text-emerald-600" />
          Explore Map
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Interactive sustainability layers, personal saved locations, air quality notes & eco route planner.
        </p>
      </div>

      <Tabs tabs={MAP_TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'routes' ? (
        <RoutePlanner />
      ) : activeTab === 'air' ? (
        <div className="climate-card p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Wind className="w-6 h-6 text-indigo-500 shrink-0" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Air Quality Monitoring (Distinct from CO₂e)</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {airQuality?.disclaimer || 'AQI measures local air pollutants (PM2.5, PM10, NO₂, O₃) and is NOT equivalent to CO₂e greenhouse gas emissions.'}
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
            <strong>Data Status:</strong> Live external Air Quality API key (<code className="font-mono">AIR_QUALITY_API_KEY</code>) is {airQuality?.configuredKey ? 'detected (adapter placeholder)' : 'not configured'}. No fabricated AQI readings are shown.
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {layerDisclaimer && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{layerDisclaimer}</span>
            </div>
          )}

          {/* Controls */}
          <div className="climate-card p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search locations..."
                className="input-field pl-9 text-xs"
              />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-field w-auto text-xs">
              <option value="All">All Layers</option>
              <option value="Personal">Personal</option>
              <option value="EV Charging">EV Charging</option>
              <option value="Recycling">Recycling</option>
              <option value="Green Space">Green Space</option>
              <option value="Public Transit">Public Transit</option>
              <option value="Bike Lane">Bike Lane</option>
              <option value="Renewable">Renewable</option>
              <option value="Industrial">Industrial (Estimated)</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <input type="checkbox" checked={showHeatmap} onChange={(e) => setShowHeatmap(e.target.checked)} className="rounded text-emerald-600" />
              Heatmap Overlay
            </label>
            <button type="button" onClick={handleGeolocate} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">
              <LocateFixed className="w-3.5 h-3.5 text-emerald-600" /> Use My Location
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Interactive Coordinate Map Canvas */}
            <div ref={mapContainerRef} className="lg:col-span-8 climate-card p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 flex-wrap">
                  {Object.entries(KIND_COLORS).map(([k, color]) => (
                    <span key={k} className="inline-flex items-center gap-1 text-[11px] capitalize text-slate-600 dark:text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                      {k.replace('_', ' ')}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(1))))} aria-label="Zoom out" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><ZoomOut className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(1))))} aria-label="Zoom in" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><ZoomIn className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={handleFullscreen} aria-label="Fullscreen map" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><Maximize2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
                <svg viewBox="0 0 800 400" className="w-full h-[360px]" role="img" aria-label="Interactive carbon emission coordinate map">
                  {/* Subtle coordinate grid */}
                  {Array.from({ length: 16 }).map((_, i) => (
                    <line key={`v-${i}`} x1={i * 50} y1={0} x2={i * 50} y2={400} stroke="#94a3b8" strokeOpacity="0.18" />
                  ))}
                  {Array.from({ length: 8 }).map((_, i) => (
                    <line key={`h-${i}`} x1={0} y1={i * 50} x2={800} y2={i * 50} stroke="#94a3b8" strokeOpacity="0.18" />
                  ))}

                  <g transform={`translate(400 200) scale(${zoom}) translate(-400 -200)`}>
                    {showHeatmap && projected.map((p) => {
                      const intensity = p.emissionKg ? Math.min(75, 22 + p.emissionKg / 8) : 28;
                      const col = KIND_COLORS[p.dataKind] || '#14B8A6';
                      return (
                        <circle key={`heat-${p.id}`} cx={p.x} cy={p.y} r={intensity} fill={col} fillOpacity="0.16" />
                      );
                    })}

                    {projected.map((p) => {
                      const col = KIND_COLORS[p.dataKind] || '#14B8A6';
                      const active = selectedLoc?.id === p.id;
                      return (
                        <g key={p.id} className="cursor-pointer" onClick={() => setSelectedLoc(p)}>
                          <circle cx={p.x} cy={p.y} r={active ? 11 : 8} fill={col} stroke="#ffffff" strokeWidth="2.5" />
                          <text x={p.x + 12} y={p.y + 4} fontSize="11" fontWeight="600" fill="currentColor" className="text-slate-800 dark:text-slate-100">
                            {p.name.slice(0, 22)}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>
              <p className="text-[11px] text-slate-400">
                Units: kg CO₂e (emissions). {userCoords ? `Session geolocation captured (${userCoords.lat}, ${userCoords.lng}) — kept private.` : 'Offline SVG vector grid (configure tile provider API key for street basemaps).'}
              </p>
            </div>

            {/* Sidebar: Location Details & Save Personal Location */}
            <div className="lg:col-span-4 space-y-4">
              {selectedLoc && (
                <div className="climate-card p-4 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white">{selectedLoc.name}</h3>
                    {selectedLoc.isSaved && (
                      <button type="button" onClick={() => handleDeleteLocation(selectedLoc.id)} className="text-rose-500 hover:text-rose-600" aria-label="Delete saved location">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500">{selectedLoc.category} • <span className="capitalize">{selectedLoc.dataKind}</span></p>
                  <p className="font-mono text-[11px]">Lat {selectedLoc.lat}, Lng {selectedLoc.lng}</p>
                  {selectedLoc.emissionKg > 0 && <p className="font-bold text-emerald-700 dark:text-emerald-400">{selectedLoc.emissionKg} kg CO₂e</p>}
                  <p className="text-[10px] text-slate-400">Source: {selectedLoc.dataSource}</p>
                  <button type="button" onClick={() => toggleCompare(selectedLoc.id)} className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
                    {compareIds.includes(selectedLoc.id) ? 'Remove from Compare' : 'Compare Location'}
                  </button>
                </div>
              )}

              {comparePoints.length === 2 && (
                <div className="climate-card p-4 text-xs space-y-2">
                  <h3 className="font-bold text-slate-900 dark:text-white">Location Comparison</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {comparePoints.map((c) => (
                      <div key={c.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                        <p className="font-bold truncate">{c.name}</p>
                        <p className="text-[10px] text-slate-500">{c.category}</p>
                        <p className="font-mono text-emerald-700 dark:text-emerald-400">{c.emissionKg || 0} kg CO₂e</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveLocation} className="climate-card p-4 space-y-2.5 text-xs">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-emerald-600" /> Save Private Location
                </h3>
                <input required type="text" placeholder="Location name" value={newLoc.name} onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })} className="input-field text-xs" />
                <select value={newLoc.category} onChange={(e) => setNewLoc({ ...newLoc, category: e.target.value })} className="input-field text-xs">
                  <option value="Personal">Personal</option>
                  <option value="EV Charging">EV Charging</option>
                  <option value="Recycling">Recycling</option>
                  <option value="Green Space">Green Space</option>
                  <option value="Public Transit">Public Transit</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input required type="number" step="any" placeholder="Latitude" value={newLoc.lat} onChange={(e) => setNewLoc({ ...newLoc, lat: e.target.value })} className="input-field text-xs" />
                  <input required type="number" step="any" placeholder="Longitude" value={newLoc.lng} onChange={(e) => setNewLoc({ ...newLoc, lng: e.target.value })} className="input-field text-xs" />
                </div>
                <input type="number" step="any" min="0" placeholder="Est. emissions (kg CO₂e)" value={newLoc.emissionKg} onChange={(e) => setNewLoc({ ...newLoc, emissionKg: e.target.value })} className="input-field text-xs" />
                <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  Save Location
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

