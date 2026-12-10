/**
 * MUNDIVO Offline Agricultural Knowledge Base
 *
 * Curated, locally available agricultural guidance for use when Mundi AI
 * cannot reach the Gemini-powered online service. This is a STATIC knowledge
 * base - it is NOT a local AI model and does not access live data. All
 * responses are clearly labeled as limited offline assistance.
 *
 * Topics cover common Zimbabwean farming concerns: crops, livestock, pests,
 * diseases, soil, irrigation and basic agribusiness planning.
 */

export type OfflineKnowledgeEntry = {
  id: string;
  keywords: string[]; // lowercase keywords matched against user query
  title: string;
  response: string;
  category: 'crops' | 'livestock' | 'pests' | 'disease' | 'soil' | 'irrigation' | 'agribusiness' | 'general';
};

const KNOWLEDGE_BASE: OfflineKnowledgeEntry[] = [
  {
    id: 'offline_maize_fertilizer',
    keywords: ['maize', 'corn', 'fertilizer', 'compound d', 'ammonium nitrate', 'top dressing', 'yield', 'seed'],
    title: 'Maize Fertiliser & Planting Guide (Offline)',
    category: 'crops',
    response: `### 🌽 Maize Fertiliser Guide — Offline Assistance

**Basal Fertiliser (at planting):**
- Apply 350–400 kg/ha of Compound D (7:14:7) at planting.
- Place 5 cm to the side and 5 cm below the seed.

**Top Dressing:**
- 1st top dressing (4 weeks after emergence / knee-high): 200 kg/ha Ammonium Nitrate (AN).
- 2nd top dressing (8 weeks / tasseling): 150–200 kg/ha Ammonium Nitrate or Urea.

**Plant Population:**
- 44,000 to 55,000 plants/ha (rows 90 cm apart, plants 20–25 cm apart within rows).

**Varieties by Region:**
- Regions I & II (high rainfall >800mm): SC719, SC727, PAN 53, Pioneer 30Y73.
- Region III (medium rainfall 650–800mm): SC608, SC649, Seed Co Tsoko.
- Regions IV & V (low rainfall <600mm): SC419, SC529, or early maturing drought hybrids.

*This is offline guidance. For site-specific fertiliser recommendations, get a soil test from Agritex or a certified laboratory.*`,
  },
  {
    id: 'offline_yellow_leaves',
    keywords: ['yellow', 'leaf', 'leaves', 'chlorosis', 'nitrogen', 'deficiency'],
    title: 'Yellowing Leaves Diagnosis (Offline)',
    category: 'disease',
    response: `### 🍃 Yellowing Leaves — Offline Diagnosis

Yellowing (chlorosis) commonly indicates:

1. **Nitrogen deficiency** (most common): Yellowing starts at tips of older, lower leaves and moves up the midrib in a 'V' shape.
   - Action: Top-dress with Ammonium Nitrate or Urea. Ensure soil moisture or apply before light rain.

2. **Waterlogging / root suffocation:** Uniform yellowing after heavy rain or in heavy red clay with poor drainage.
   - Action: Improve furrows, break hardpan, allow root zone aeration.

3. **Soil acidity (pH < 5.2):** Plant stunted, phosphorus and nitrogen uptake locked.
   - Action: Apply Agricultural Lime or Dolomitic Lime based on an Agritex soil test.

4. **Maize Streak Virus or Leaf Blight:** Discontinuous chlorotic streaks along leaf veins.
   - Action: Rogue infected seedlings early; spray systemic insecticide for leafhoppers if infestation is high.

*Offline assistance only. For exact diagnosis, inspect under leaves for pests and check soil moisture at 15 cm depth. Consult your local Agritex officer for confirmation.*`,
  },
  {
    id: 'offline_boran_cattle',
    keywords: ['cattle', 'cow', 'boran', 'tick', 'january disease', 'theileriosis', 'livestock', 'beef'],
    title: 'Cattle Health & Tick-Borne Disease (Offline)',
    category: 'livestock',
    response: `### 🐂 Cattle Herd Health — Offline Guidance

**Theileriosis (January Disease) Prevention:**
- Strict 5-5-4 dipping protocol: dip every 5 days, then 5 days, then 4 days during high-risk rainy summer (Nov–Apr).
- Use registered acaricides (e.g., Triatix, Decatix, or Amitraz-based dips).
- Supplement with tick grease in ears, under tail, and between hooves.

**Early Treatment of Theileriosis:**
- Symptoms: Swollen lymph nodes, high fever (>40°C), respiratory distress, frothing at mouth, anemia, weakness.
- Action: Administer Buparvaquone combined with long-acting Oxytetracycline in early stage. Contact Veterinary Services immediately.

**Dry Season Supplementation (May–Oct):**
- Natural veld protein drops below 4%. Provide High-Protein Winter Licks (Urea, Cottonseed cake, Molasses).

*Offline assistance only. For sick livestock, contact a certified veterinarian or Veterinary Services officer.*`,
  },
  {
    id: 'offline_fall_armyworm',
    keywords: ['armyworm', 'pest', 'aphid', 'spray', 'insecticide', 'insect', 'worm'],
    title: 'Pest Management — Fall Armyworm (Offline)',
    category: 'pests',
    response: `### 🐛 Fall Armyworm & Pest Control — Offline Guidance

**Fall Armyworm (Spodoptera frugiperda):**
- Scouting: Check the funnel of young maize plants twice weekly for window-pane feeding and frass.
- Chemical control: Spray early morning or late dusk using Emamectin Benzoate, Chlorantraniliprole (Coragen), or Spinetoram (Radiant). Direct nozzle into the maize whorl.
- Biological/traditional: Fine wood ash or sand with chili powder into whorls can help smallholders.

**Aphids & Red Spider Mites:**
- Spray Imidacloprid, Acetamiprid, or Neem oil extract early in infestation before leaf curling.

*Offline assistance only. Always follow chemical label directions and wear protective equipment. Consult an Agritex officer for severe infestations.*`,
  },
  {
    id: 'offline_soil_health',
    keywords: ['soil', 'ph', 'lime', 'fertilizer', 'compost', 'organic matter', 'fertility', 'improve'],
    title: 'Soil Health & Fertility (Offline)',
    category: 'soil',
    response: `### 🌱 Soil Health — Offline Guidance

**Organic Matter:**
- Incorporate 5–10 tonnes/ha of decomposed cattle kraal manure, goat manure, or crop residue compost before disk harrowing.
- Improves cation exchange capacity (CEC) and moisture retention.

**pH Correction:**
- Most sub-Saharan soils are slightly acidic (pH 4.5–5.5).
- Apply Dolomitic Lime (Calcium + Magnesium) at 500 kg to 1.5 tonnes/ha, 4–6 weeks before planting.

**Basal Fertiliser:**
- Use Compound D (7:14:7) or Compound C (6:17:15) banded at planting (5 cm to side and 5 cm below seed).

**Crop Rotation:**
- Rotate cereals (maize/wheat) with legumes (soybeans, cowpeas, groundnuts, sugar beans) to fix nitrogen and break nematode cycles.

*Offline assistance only. For precise recommendations, get a soil test from Agritex or a certified laboratory.*`,
  },
  {
    id: 'offline_irrigation',
    keywords: ['irrigation', 'drip', 'borehole', 'solar', 'water', 'pump'],
    title: 'Irrigation & Water Management (Offline)',
    category: 'irrigation',
    response: `### 💧 Irrigation & Water — Offline Guidance

**Water Requirements:**
- Vegetables (tomatoes, cabbage, onions): approx. 30,000–50,000 litres/hectare/day during peak summer.

**Solar Pumping Setup:**
- Borehole yield: Minimum 3 m³/hr for 1 hectare; 8–15 m³/hr for 3–5 hectares.
- Solar array: 3.0 kW to 5.5 kW with brushless DC helical rotor submersible pump.
- Elevated storage: 10,000–20,000 L tank on 6 m steel stand for gravity-fed drip irrigation.

**Drip Advantages:**
- Saves 60% more water than overhead sprinklers.
- Cuts foliar fungal diseases by keeping leaves dry.

*Offline assistance only. For system design, consult a certified irrigation specialist.*`,
  },
  {
    id: 'offline_poultry',
    keywords: ['chicken', 'broiler', 'layer', 'poultry', 'bird', 'feed', 'vaccine'],
    title: 'Poultry Management (Offline)',
    category: 'livestock',
    response: `### 🐔 Poultry Management — Offline Guidance

**Brooding (Days 1–14):**
- Maintain 32°C–34°C using charcoal heaters, gas brooders, or infra-red lamps.
- Supply Broiler Starter Crumbs (20–22% crude protein) and fresh water with stress pack/electrolytes.

**Vaccination Schedule:**
- Day 1: Newcastle Disease + Infectious Bronchitis.
- Day 10: Gumboro (Infectious Bursal Disease) in drinking water.
- Day 18: Gumboro Booster.
- Day 24: Newcastle LaSota strain booster.

**Feed Conversion Ratio (FCR):**
- Target 1.55–1.65 (~3.2 kg feed to produce 2.0 kg live bird at 35–40 days).

**Market:**
- Dressed whole bird wholesale in Zimbabwe averages $3.80–$4.50/bird. Net profit margin target: $0.80–$1.20 per bird after feed and mortality (~3%).

*Offline assistance only. For disease outbreaks, contact a veterinarian immediately.*`,
  },
  {
    id: 'offline_pfumvudza',
    keywords: ['pfumvudza', 'intwasa', 'conservation', 'basin', 'mulch', 'climate smart'],
    title: 'Pfumvudza / Intwasa (Offline)',
    category: 'crops',
    response: `### 🌾 Pfumvudza / Intwasa — Offline Guidance

The Pfumvudza model uses precision conservation agriculture for high yields:

**Plot Dimensions:**
- Standard plot: 39 m × 16 m (0.0624 ha).
- 52 rows with 28 planting basins per row (total 1,456 basins).

**Basin Digging:**
- 15 cm length × 15 cm width × 15 cm depth.
- Row spacing 75 cm; basin spacing within rows 60 cm.

**Fertility Placement:**
- Place 1 handful (~50 g) compost or cured manure + 1 bottle cap (~5 g) Compound D into each basin, covered with thin soil layer before planting.

**Mulching:**
- Cover entire inter-row area with dry grass mulch to retain rainwater and prevent weeds.

*Offline assistance only. For implementation support, contact your local Agritex extension officer.*`,
  },
  {
    id: 'offline_agribusiness',
    keywords: ['budget', 'price', 'margin', 'cost', 'profit', 'market', 'sell', 'investment', 'finance'],
    title: 'Agribusiness Planning (Offline)',
    category: 'agribusiness',
    response: `### 💰 Agribusiness Planning — Offline Guidance

**Before Planting High-Value Horticulture:**
- Verify market demand at major wholesale depots (e.g., Mbare Musika in Harare, Renkini in Bulawayo) to avoid peak glut periods.

**Record Keeping:**
- Maintain strict operational records of seed, chemical, diesel and labor inputs.
- Calculate Cost of Production per hectare or per unit accurately.

**Returns:**
- Be realistic about projected returns. High-value crops (macadamia, coffee, citrus) offer export potential but require certification and consistent quality.

**Financing:**
- Agricultural loans and input financing are available through registered institutions. Prepare a written business plan with cash-flow projections.

*Offline assistance only. For financing and contracts, consult a qualified agribusiness advisor or loan officer.*`,
  },
  {
    id: 'offline_general',
    keywords: ['help', 'advice', 'farming', 'agriculture', 'zimbabwe', 'agronomy'],
    title: 'General Farming Advice (Offline)',
    category: 'general',
    response: `### 🌾 Mundi Offline Agricultural Assistant

You are currently offline. Mundi cannot reach the online Gemini-powered agronomy service. Here is limited offline assistance:

**Core Best Practices for Zimbabwean Farming:**
1. Match planting dates to your agro-ecological rainfall zone (Regions I & II receive 750–1000mm+; Regions III, IV & V require drought-tolerant hybrids).
2. Use conservation agriculture (Pfumvudza/Intwasa): minimum soil disturbance, permanent organic mulch, precision basin planting.
3. Verify market demand before planting high-value horticulture.
4. Keep strict records of seed, chemical, diesel and labor inputs.
5. Consult your local Agritex extension officer for field-specific advice.

**To get help offline, ask about:**
- Maize fertiliser and planting
- Yellowing leaves / crop disease
- Cattle health and tick control
- Fall armyworm and pest management
- Soil health and fertility
- Irrigation and solar boreholes
- Poultry management
- Pfumvudza / Intwasa
- Agribusiness planning

*This is offline, knowledge-base assistance only. It does not use Gemini, does not access live data, and does not replace professional agronomy advice.*`,
  },
];

/**
 * Searches the offline knowledge base for entries matching the query.
 * Returns all matching entries sorted by relevance (more keyword matches first).
 */
export function searchOfflineKnowledge(query: string): OfflineKnowledgeEntry[] {
  const q = query.toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);

  const scored = KNOWLEDGE_BASE.map((entry) => {
    let matches = 0;
    for (const word of words) {
      if (entry.keywords.some((k) => k.includes(word) || word.includes(k))) {
        matches += 1;
      }
    }
    return { entry, matches };
  });

  return scored
    .filter((item) => item.matches > 0)
    .sort((a, b) => b.matches - a.matches)
    .map((item) => item.entry);
}

/**
 * Returns a formatted offline response for a user query, or null if no
 * knowledge base entry matches.
 */
export function getOfflineAgronomyResponse(query: string): string | null {
  const matches = searchOfflineKnowledge(query);
  if (matches.length === 0) return null;

  const best = matches[0];
  return `### 📱 OFFLINE MODE — Mundi Offline Assistant

You are currently offline. The following is limited offline agricultural guidance, NOT a Gemini AI response and NOT based on live data.

${best.response}

---
💬 Ask about: maize fertiliser, yellow leaves, cattle health, fall armyworm, soil health, irrigation, poultry, pfumvudza, or agribusiness planning.

*When you reconnect, Mundi will restore access to the full Gemini-powered agronomy service.*`;
}
