/**
 * Formatters and UI metadata for CarbonMap.
 * Synced with server/config/emissionFactors.js (v2.0.0).
 */

export const ACTIVITY_CONFIG = {
  // === Transport ===
  car: { key: 'car', label: 'Car (Baseline)', unit: 'km', factor: 0.20, category: 'Transport', maxThreshold: 2000, color: 'emerald', iconName: 'Car', description: 'Private passenger car (CarbonMap baseline)' },
  petrol_car: { key: 'petrol_car', label: 'Petrol Car', unit: 'km', factor: 0.19, category: 'Transport', maxThreshold: 2000, color: 'emerald', iconName: 'Car', description: 'Petrol passenger vehicle (reference estimate)' },
  diesel_car: { key: 'diesel_car', label: 'Diesel Car', unit: 'km', factor: 0.17, category: 'Transport', maxThreshold: 2000, color: 'teal', iconName: 'Car', description: 'Diesel passenger vehicle (reference estimate)' },
  electric_car: { key: 'electric_car', label: 'Electric Car (EV)', unit: 'km', factor: 0.06, category: 'Transport', maxThreshold: 2000, color: 'cyan', iconName: 'Zap', description: 'Battery EV on average mixed grid' },
  bike: { key: 'bike', label: 'Motorcycle / Scooter', unit: 'km', factor: 0.10, category: 'Transport', maxThreshold: 1500, color: 'cyan', iconName: 'Bike', description: 'Two-wheeler petrol commute' },
  bus: { key: 'bus', label: 'Public Bus', unit: 'km', factor: 0.08, category: 'Transport', maxThreshold: 1000, color: 'teal', iconName: 'Bus', description: 'City/regional bus transit' },
  train: { key: 'train', label: 'Train / Metro', unit: 'km', factor: 0.04, category: 'Transport', maxThreshold: 5000, color: 'indigo', iconName: 'Train', description: 'Rail & rapid metro transit' },
  flight: { key: 'flight', label: 'Flight', unit: 'km', factor: 0.25, category: 'Transport', maxThreshold: 20000, color: 'sky', iconName: 'Plane', description: 'Commercial passenger air travel' },
  cycling: { key: 'cycling', label: 'Cycling', unit: 'km', factor: 0.00, category: 'Transport', maxThreshold: 500, color: 'green', iconName: 'Bike', description: 'Zero-tailpipe cycling' },
  walking: { key: 'walking', label: 'Walking', unit: 'km', factor: 0.00, category: 'Transport', maxThreshold: 200, color: 'green', iconName: 'Footprints', description: 'Zero-emission walking' },

  // === Electricity & Energy ===
  electricity: { key: 'electricity', label: 'Grid Electricity', unit: 'kWh', factor: 0.80, category: 'Electricity', maxThreshold: 5000, color: 'amber', iconName: 'Zap', description: 'Grid power draw (regional override supported)' },
  electricity_renewable: { key: 'electricity_renewable', label: 'Renewable Energy', unit: 'kWh', factor: 0.04, category: 'Electricity', maxThreshold: 5000, color: 'teal', iconName: 'Sun', description: 'Solar, wind, or green-tariff electricity' },
  lpg: { key: 'lpg', label: 'LPG Gas', unit: 'kg', factor: 3.00, category: 'Electricity', maxThreshold: 100, color: 'orange', iconName: 'Flame', description: 'Cooking & heating LPG cylinder gas' },
  wood: { key: 'wood', label: 'Wood / Firewood', unit: 'kg', factor: 1.80, category: 'Electricity', maxThreshold: 500, color: 'yellow', iconName: 'TreePine', description: 'Firewood fuel combustion' },
  coal: { key: 'coal', label: 'Coal', unit: 'kg', factor: 2.40, category: 'Electricity', maxThreshold: 500, color: 'slate', iconName: 'Box', description: 'Coal fuel combustion' },

  // === Food ===
  veg_meal: { key: 'veg_meal', label: 'Vegetarian Meal', unit: 'meals', factor: 1.00, category: 'Food', maxThreshold: 50, color: 'green', iconName: 'Salad', description: 'Vegetarian meal (CarbonMap baseline)' },
  non_veg_meal: { key: 'non_veg_meal', label: 'Non-Vegetarian Meal', unit: 'meals', factor: 2.50, category: 'Food', maxThreshold: 50, color: 'red', iconName: 'Utensils', description: 'Meat, poultry, or seafood meal' },
  plant_based_meal: { key: 'plant_based_meal', label: 'Plant-Based Meal', unit: 'meals', factor: 0.50, category: 'Food', maxThreshold: 50, color: 'emerald', iconName: 'Leaf', description: 'Fully plant-based meal' },
  meat_beef: { key: 'meat_beef', label: 'Red Meat (kg)', unit: 'kg', factor: 27.00, category: 'Food', maxThreshold: 50, color: 'rose', iconName: 'Utensils', description: 'Beef / ruminant meat by weight' },
  dairy: { key: 'dairy', label: 'Dairy Products', unit: 'kg', factor: 3.20, category: 'Food', maxThreshold: 100, color: 'amber', iconName: 'Box', description: 'Milk, yogurt, butter & cheese average' },
  food_waste: { key: 'food_waste', label: 'Food Waste', unit: 'kg', factor: 2.50, category: 'Food', maxThreshold: 200, color: 'orange', iconName: 'Trash2', description: 'Discarded edible food sent to landfill' },

  // === Lifestyle (Spend-based screening estimates) ===
  shopping: { key: 'shopping', label: 'General Shopping', unit: 'USD', factor: 0.42, category: 'Lifestyle', maxThreshold: 50000, color: 'teal', iconName: 'ShoppingBag', description: 'Spend-based screening estimate' },
  clothing: { key: 'clothing', label: 'Clothing & Apparel', unit: 'USD', factor: 0.55, category: 'Lifestyle', maxThreshold: 20000, color: 'purple', iconName: 'Shirt', description: 'Spend-based apparel screening estimate' },
  electronics: { key: 'electronics', label: 'Electronics', unit: 'USD', factor: 0.65, category: 'Lifestyle', maxThreshold: 50000, color: 'indigo', iconName: 'Laptop', description: 'Spend-based electronics estimate' },
  household: { key: 'household', label: 'Household Goods', unit: 'USD', factor: 0.35, category: 'Lifestyle', maxThreshold: 25000, color: 'slate', iconName: 'Home', description: 'Furniture & home supplies estimate' },

  // === Waste ===
  general_waste: { key: 'general_waste', label: 'General Landfill Waste', unit: 'kg', factor: 0.58, category: 'Waste', maxThreshold: 500, color: 'slate', iconName: 'Trash2', description: 'Non-recycled mixed household waste' },
  recycling: { key: 'recycling', label: 'Recycled Waste', unit: 'kg', factor: 0.05, category: 'Waste', maxThreshold: 500, color: 'emerald', iconName: 'Recycle', description: 'Sorted paper, plastic, glass & metal' },
  composting: { key: 'composting', label: 'Composted Waste', unit: 'kg', factor: 0.02, category: 'Waste', maxThreshold: 500, color: 'green', iconName: 'Sprout', description: 'Organic kitchen & garden waste' },
};

export const CATEGORY_COLORS = {
  Transport: '#16A34A',
  Electricity: '#F59E0B',
  Food: '#064E3B',
  Lifestyle: '#14B8A6',
  Waste: '#64748B',
};

export function formatCo2(val) {
  if (val === undefined || val === null || isNaN(val)) return '0.00';
  return Number(val).toFixed(2);
}

export function formatDate(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

export function getActivityMeta(typeKey) {
  return ACTIVITY_CONFIG[typeKey] || {
    key: typeKey,
    label: typeKey || 'Activity',
    unit: 'units',
    factor: 0,
    category: 'Transport',
    maxThreshold: 1000,
    color: 'slate',
    iconName: 'Activity',
  };
}

export function toLocalDateStr(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
