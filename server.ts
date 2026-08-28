import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

// Lazy initialize Gemini client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "" || apiKey === "dummy-key") {
    return null;
  }
  if (!genAIClient) {
    try {
      genAIClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    } catch (err) {
      console.warn("[Farm AI] Gemini client initialization error:", err);
      return null;
    }
  }
  return genAIClient;
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isKeyConfigured = !!apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "";
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "FarmVest API",
    geminiAvailable: isKeyConfigured,
  });
});

// Farm AI Chat Endpoint
app.post("/api/ai/chat", async (req, res) => {
  const { message = "", conversationHistory = [], imageBase64, imageMimeType, farmContext } = req.body || {};

  if (!message && !imageBase64) {
    return res.status(400).json({ error: "Message or image is required" });
  }

  const ai = getGenAI();

  // If Gemini client is unavailable or not configured, immediately use the local agronomy engine
  if (!ai) {
    const fallbackResponse = generateLocalAgriculturalResponse(message, farmContext);
    return res.json({
      reply: fallbackResponse,
      source: "farmvest-agronomy-engine",
    });
  }

  try {
    const systemInstruction = `You are Farm AI, the premier intelligent agricultural advisor and agronomy specialist for FarmVest.
You specialize in African and specifically Zimbabwean agricultural contexts, agro-ecological Natural Regions (I through V), soil types (red clays, sandy loams, black turf), local crops (maize, soybeans, sorghum, wheat, tobacco, groundnuts, vegetables, macadamia, citrus), livestock (cattle/Boran/Mashona/Brahman, Boer goats, broiler/layer poultry, pigs), pest control (fall armyworm, bollworms, aphids, tick-borne diseases like Theileriosis/January disease), irrigation systems (drip, pivot, solar borehole), and farm agribusiness financial planning.

Guidelines for your responses:
1. Provide practical, clear, structured, and easy-to-read agricultural advice with bullet points and bold key terms.
2. Tailor recommendations to realistic Zimbabwean/African weather seasons (Summer rainy season Oct-Apr, Winter cropping May-Aug, dry season).
3. If the user presents vague crop or livestock symptoms (e.g., "leaves are yellow", "chickens look lethargic"), offer the most likely causes (nitrogen deficiency vs overwatering vs root rot), ask clarifying diagnostic questions, and outline immediate practical steps.
4. Avoid claiming certainty on complex plant pathology without lab tests; include a brief cautionary note recommending confirmation from local Agritex extension officers or certified agronomists when high-value chemicals or severe infections are involved.
5. Provide actionable advice for sustainable, climate-smart farming, soil health improvement, composting, and water conservation.
6. When asked about farm budgets, pricing, or margins, provide realistic estimates in USD / regional currency with cost breakdown assumptions.`;

    let contents: any[] = [];

    // Add prior history if provided (convert format)
    if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      for (const item of conversationHistory.slice(-6)) {
        if (item.text) {
          contents.push({
            role: item.sender === "user" ? "user" : "model",
            parts: [{ text: item.text }],
          });
        }
      }
    }

    // Add current user prompt
    const currentParts: any[] = [];
    if (imageBase64) {
      currentParts.push({
        inlineData: {
          mimeType: imageMimeType || "image/jpeg",
          data: imageBase64.replace(/^data:image\/\w+;base64,/, ""),
        },
      });
    }
    if (message) {
      currentParts.push({
        text: farmContext 
          ? `[Farmer Context: Location: ${farmContext.location || 'Zimbabwe'}, Role: ${farmContext.role || 'Farmer'}, Name: ${farmContext.farmerName || 'User'}]\n\nUser Question: ${message}` 
          : message,
      });
    }

    contents.push({
      role: "user",
      parts: currentParts,
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: contents.length === 1 ? contents[0].parts : contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const replyText = response.text || "I have analyzed your agricultural inquiry. Please provide additional details regarding your soil type or irrigation setup for more tailored guidance.";

    return res.json({
      reply: replyText,
      source: "gemini-3.7-flash",
    });
  } catch (error: any) {
    // Graceful fallback without throwing unhandled exceptions
    console.warn("[Farm AI Notice] Falling back to Agronomy Engine due to:", error?.status || error?.message || "API condition");
    const fallbackResponse = generateLocalAgriculturalResponse(message, farmContext);
    return res.json({
      reply: fallbackResponse,
      source: "fallback-agronomy-advisor",
      note: "Served via FarmVest Agricultural Advisory Engine.",
    });
  }
});

// Helper for local agronomy fallback
function generateLocalAgriculturalResponse(query: string, context?: any): string {
  const q = (query || "").toLowerCase();
  
  if (q.includes("yellow") || q.includes("leaf") || q.includes("leaves") || q.includes("chlorosis")) {
    return `### 🌾 Diagnosis for Yellowing Leaves in Crops (e.g. Maize / Veggies)

Yellowing leaves (chlorosis) in Zimbabwean and African farming environments typically point to one of the following root causes:

1. **Nitrogen (N) Deficiency (Most Common):**
   - **Symptom:** Yellowing starts at the tip of older, lower leaves and moves up the midrib in a characteristic 'V' shape.
   - **Action:** Top-dress with Ammonium Nitrate (AN 34.5% N) or Urea. If soil is dry, ensure irrigation or apply before light rain. Organic alternative: Well-aerated compost tea or kraal manure extract.

2. **Waterlogging & Root Suffocation:**
   - **Symptom:** General uniform yellowing across the entire plant following heavy downpours or in heavy red clay soils with poor drainage.
   - **Action:** Improve furrows, break hardpan, and allow root zone aeration.

3. **Soil Acidity (Low pH < 5.2):**
   - **Symptom:** Plant is stunted; phosphorus and nitrogen uptake is locked even if fertilizer was applied.
   - **Action:** Apply Agricultural Lime or Dolomitic Lime based on an Agritex or laboratory soil test.

4. **Maize Streak Virus (MSV) or Leaf Blight:**
   - **Symptom:** Discontinuous chlorotic streaks along the leaf veins transmitted by leafhoppers (*Cicadulina mbila*).
   - **Action:** Rogue infected seedlings early; spray systemic insecticide for leafhoppers if infestation is high.

*Tip: For exact diagnosis, inspect under the leaf for pests and check soil moisture at 15cm depth.*`;
  }

  if (q.includes("cattle") || q.includes("cow") || q.includes("tick") || q.includes("january disease") || q.includes("theileriosis") || q.includes("livestock")) {
    return `### 🐂 Cattle Herd Health & Tick-Borne Disease Control

Preventing cattle mortality, specifically **Theileriosis (January Disease)** and Redwater, is critical across Zimbabwean rangelands:

1. **Strict 5-5-4 Dipping Protocol:**
   - Dip every 5 days, 5 days, then 4 days in high-risk rainy summer months (Nov–April) using registered acaricides (e.g., Triatix, Decatix, or Amitraz-based dips).
   - Supplement plunge dipping with **tick grease** applied in the ears, under the tail, and between the hooves where brown ear ticks (*Rhipicephalus appendiculatus*) congregate.

2. **Early Treatment of Theileriosis:**
   - **Symptoms:** Swollen lymph nodes (prescapular/parotid), high fever (>40°C), respiratory distress with frothing at the mouth, anemia, and weakness.
   - **Action:** Administer Buparvaquone (e.g., Buparvex / Butalex) combined with long-acting Oxytetracycline (OTC 20% or 30%) in the early stage. Contact Veterinary Services immediately.

3. **Dry Season Licking & Protein Supplementation:**
   - From May to October, natural veld protein drops below 4%. Provide High-Protein Winter Licks (containing Urea, Cottonseed cake, and Molasses) to prevent condition loss.`;
  }

  if (q.includes("soil") || q.includes("ph") || q.includes("fertilizer") || q.includes("improve") || q.includes("lime")) {
    return `### 🌱 Comprehensive Soil Health & Fertility Protocol

Improving African soils (specifically sandy soils and degraded loam) requires a balanced approach:

- **Organic Matter Boosting:** Incorporate 5–10 tonnes/hectare of decomposed cattle kraal manure, goat manure, or crop residue compost before disk harrowing. This dramatically improves cation exchange capacity (CEC) and moisture retention.
- **pH Correction:** Most sub-Saharan soils are slightly acidic (pH 4.5–5.5). Apply **Dolomitic Lime** (supplies both Calcium and Magnesium) at 500kg to 1.5 tonnes/ha 4–6 weeks prior to planting.
- **Basal Fertilizer:** Use Compound D (7:14:7) or Compound C (6:17:15) banded at planting (5cm to the side and 5cm below the seed) to stimulate vigorous seedling root establishment.
- **Crop Rotation:** Rotate cereals (maize/wheat) with legumes (soybeans, cowpeas, groundnuts, sugar beans) to naturally fix atmospheric nitrogen and break nematode cycles.`;
  }

  if (q.includes("poultry") || q.includes("chicken") || q.includes("broiler") || q.includes("layer") || q.includes("gumboro")) {
    return `### 🐔 Profitable Poultry Management Guide (500–1000 Birds)

1. **Brooding Phase (Days 1–14):**
   - Maintain temperature at 32°C–34°C using charcoal heaters, gas brooders, or infra-red lamps.
   - Supply Broiler Starter Crumbs with 20–22% crude protein and fresh water supplemented with stress pack / electrolytes.
2. **Biosecurity & Vaccination Schedule:**
   - **Day 1:** Newcastle Disease + Infectious Bronchitis (spray/eye drop at hatchery).
   - **Day 10:** Gumboro (Infectious Bursal Disease) in drinking water.
   - **Day 18:** Gumboro Booster.
   - **Day 24:** Newcastle LaSota strain booster.
3. **Feed Conversion Ratio (FCR) Target:**
   - Aim for an FCR of 1.55–1.65 (consuming ~3.2kg feed to produce a 2.0kg live bird at 35–40 days).
4. **Market & Economics:**
   - Dressed whole bird wholesale in Zimbabwe averages $3.80–$4.50/bird. Net profit margin target: $0.80–$1.20 per bird after feed and mortality (~3%).`;
  }

  if (q.includes("armyworm") || q.includes("pest") || q.includes("aphid") || q.includes("spray") || q.includes("insecticide")) {
    return `### 🐛 Effective Pest Management (Fall Armyworm & Aphids)

- **Fall Armyworm (*Spodoptera frugiperda*):**
  - **Scouting:** Check the funnel of young maize plants twice weekly for window pane feeding signs and frass (sawdust-like droppings).
  - **Chemical Controls:** Spray early morning or late dusk when larvae are active using Emamectin Benzoate, Chlorantraniliprole (Coragen), or Spinetoram (Radiant). Direct the nozzle straight into the maize whorl.
  - **Biological / Traditional:** Application of fine wood ash or sand with chili powder directly into whorls has proven effective for smallholders.

- **Aphids & Red Spider Mites:**
  - Spray Imidacloprid, Acetamiprid, or Neem oil extract early in the infestation before leaf curling occurs.`;
  }

  if (q.includes("pfumvudza") || q.includes("intwasa") || q.includes("conservation") || q.includes("basin")) {
    return `### 🌾 Pfumvudza / Intwasa Climate-Smart Production Model

The Pfumvudza model guarantees high yields (up to 1 tonne maize per 39m x 16m standard plot) using precision conservation agriculture:

1. **Plot Dimensions:** Standard plot size is 39m x 16m (0.0624 ha) with 52 rows and 28 planting basins per row (total 1,456 basins).
2. **Basin Digging:** 15cm length x 15cm width x 15cm depth. Row spacing is 75cm; basin spacing within rows is 60cm.
3. **Fertility Placement:** Place 1 handful (approx. 50g) of compost or cured manure + 1 bottle cap (approx. 5g) of Compound D fertilizer into each basin, covered with a thin layer of soil before planting.
4. **Mulching:** Cover the entire inter-row area with dry grass mulch to retain 100% of rainwater and prevent weed germination.`;
  }

  if (q.includes("irrigation") || q.includes("drip") || q.includes("borehole") || q.includes("solar") || q.includes("water")) {
    return `### 💧 Solar Borehole & Drip Irrigation Sizing Guide

For 1 to 5 hectares of commercial horticulture or orchards:

1. **Water Requirement:**
   - Vegetables (tomatoes, cabbage, onions) require approx. 30,000–50,000 liters/hectare/day during peak summer heat.
2. **Solar Pumping Setup:**
   - **Borehole Yield:** Minimum 3m³/hr for 1 hectare; 8–15m³/hr for 3–5 hectares.
   - **Solar Array:** 3.0kW to 5.5kW solar array with a high-efficiency brushless DC helical rotor submersible pump.
   - **Elevated Storage:** 10,000L to 20,000L tank on a 6-meter steel stand allows gravity feeding (1.0 bar) for drip irrigation without extra booster electricity.
3. **Drip Advantage:**
   - Saves 60% more water than overhead sprinklers and cuts foliar fungal diseases by keeping leaves dry.`;
  }

  if (q.includes("maize") || q.includes("corn") || q.includes("seed") || q.includes("yield")) {
    return `### 🌽 High-Yield Maize Agronomy Protocol (Target: 8–12 MT/Ha)

1. **Seed Variety Selection by Agro-Ecological Region:**
   - **Regions I & II (High Rainfall > 800mm):** SC719, SC727, PAN 53, or Pioneer 30Y73 (Long season, 140–150 days).
   - **Region III (Medium Rainfall 650–800mm):** SC608, SC649, Seed Co Tsoko (Medium season).
   - **Regions IV & V (Low Rainfall < 600mm):** SC419, SC529, or early maturing drought hybrids.

2. **Fertilizer Program (per Hectare):**
   - **Basal:** 350–400kg Compound D (7:14:7) at planting.
   - **1st Top Dressing (4 weeks post-emergence / knee-high):** 200kg Ammonium Nitrate (AN).
   - **2nd Top Dressing (8 weeks / tasseling):** 150–200kg Ammonium Nitrate (AN) or Urea.

3. **Plant Population:** 44,000 to 55,000 plants/ha (spaced 90cm between rows and 20–25cm within rows).`;
  }

  return `### 🌾 Farm AI Agricultural Advisory

Thank you for your inquiry on **${query}**.

Here are core agricultural best practices tailored for productive farming in Zimbabwe and Southern Africa:

1. **Agronomic Alignment:** Match your planting dates strictly to your agro-ecological rainfall zone (Regions I & II receive 750-1000mm+; Regions III, IV & V require drought-tolerant hybrid seeds like SC419/SC529, sorghum, or pearl millet).
2. **Moisture Conservation:** Utilize conservation agriculture principles (*Pfumvudza / Intwasa*)—minimum soil disturbance, permanent organic mulch, and precision basin planting.
3. **Market Alignment:** Before planting high-value horticulture (tomatoes, butternuts, onions, cabbages), verify market demand at major wholesale depots (e.g., Mbare Musika in Harare, Renkini in Bulawayo) to avoid peak glut periods.
4. **Agri-Financing & Records:** Maintain strict operational records of seed, chemical, diesel, and labor inputs to accurately calculate your Cost of Production per hectare or per unit.

*Please feel free to ask for specific calculations, disease diagnoses, livestock health protocols, or investment budgets!*`;
}

// Start Server and attach Vite in dev mode
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FarmVest Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
