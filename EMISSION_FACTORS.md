# CarbonMap — Emission Factors & Methodology

Registry Version: **`2.0.0`** (`server/config/emissionFactors.js`)

Formula:
$$\text{Emissions (kg CO}_2\text{e)} = \text{Activity Quantity (base unit)} \times \text{Applicable Emission Factor}$$

## Factor Classifications
1. **`legacy-baseline`**: Preserves exact factors enforced by the original CarbonMap specification and calculator tests:
   - Car: `0.20 kg/km`, Bike/Motorcycle: `0.10 kg/km`, Bus: `0.08 kg/km`, Train/Metro: `0.04 kg/km`, Flight: `0.25 kg/km`
   - Electricity: `0.80 kg/kWh`, LPG: `3.00 kg/kg`, Wood: `1.80 kg/kg`, Coal: `2.40 kg/kg`
   - Vegetarian Meal: `1.00 kg/meal`, Non-Vegetarian Meal: `2.50 kg/meal`
2. **`reference-estimate`**: Extended category defaults (EVs, regional electricity grids, food items, spend-based lifestyle screening, waste treatment) with source organization, reference URL, publication year, calculation boundary, and uncertainty note. These are planning defaults — verify against your official regional authority (e.g., UK DESNZ/DEFRA, US EPA, IPCC, IEA, CEA India) for audited disclosures.

Every saved activity records `factorId`, `factorVersion`, `region`, and `factorStatus` for historical traceability.

