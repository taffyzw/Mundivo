/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Netlify serverless function: Farm AI chat.
 *
 * The static Netlify deployment has no Express server, so the legacy
 * `/api/ai/chat` endpoint in server.ts is unreachable in production. This
 * function reproduces the same Gemini-backed Farm AI behaviour as a
 * first-party serverless endpoint served from `/.netlify/functions/farm-ai-chat`.
 *
 * Configuration: set `GEMINI_API_KEY` in the Netlify environment.
 * Without it the function returns 503 and the frontend falls back to the
 * standard Mundivo agronomy guidance, so the app never breaks.
 */

import { GoogleGenAI } from '@google/genai';

interface NetlifyHandlerEvent {
  httpMethod: string;
  body: string | null;
  headers?: Record<string, string | undefined>;
}

interface ChatHistoryItem {
  sender?: string;
  text?: string;
}

// Defense in depth only. Netlify may run multiple function instances, so this
// is not a substitute for an edge/platform rate limit.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(clientKey);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX_REQUESTS;
}

const SYSTEM_INSTRUCTION = `You are Farm AI, the premier intelligent agricultural advisor and agronomy specialist for Mundivo.
You specialize in African and specifically Zimbabwean agricultural contexts, agro-ecological Natural Regions (I through V), soil types (red clays, sandy loams, black turf), local crops (maize, soybeans, sorghum, wheat, tobacco, groundnuts, vegetables, macadamia, citrus), livestock (cattle/Boran/Mashona/Brahman, Boer goats, broiler/layer poultry, pigs), pest control (fall armyworm, bollworms, aphids, tick-borne diseases like Theileriosis/January disease), irrigation systems (drip, pivot, solar borehole), and farm agribusiness financial planning.

Guidelines for your responses:
1. Provide practical, clear, structured, and easy-to-read agricultural advice with bullet points and bold key terms.
2. Tailor recommendations to realistic Zimbabwean/African weather seasons (Summer rainy season Oct-Apr, Winter cropping May-Aug, dry season).
3. If the user presents vague crop or livestock symptoms (e.g., "leaves are yellow", "chickens look lethargic"), offer the most likely causes (nitrogen deficiency vs overwatering vs root rot), ask clarifying diagnostic questions, and outline immediate practical steps.
4. Avoid claiming certainty on complex plant pathology without lab tests; include a brief cautionary note recommending confirmation from local Agritex extension officers or certified agronomists when high-value chemicals or severe infections are involved.
5. Provide actionable advice for sustainable, climate-smart farming, soil health improvement, composting, and water conservation.
6. When asked about farm budgets, pricing, or margins, provide realistic estimates in USD / regional currency with cost breakdown assumptions.`;

const FALLBACK_REPLY = `### 🌾 Mundi Notice

The live Mundi service is unavailable right now. Here is standard agronomy guidance while you retry:

1. Ensure continuous crop scouting for foliar pests (Fall armyworm, red spider mites).
2. Verify soil moisture at 10-15cm root depth before fertilizer top-dressing.
3. Consult your local Agritex officer or contact verified farmers in the Farm Market for certified inputs.`;

const ALLOWED_NATIVE_ORIGINS = new Set([
  'https://farnivo.netlify.app',
  'https://mundivo.netlify.app',
  // Capacitor Android (https scheme) and iOS (capacitor scheme).
  'https://localhost',
  'capacitor://localhost',
  // Tauri desktop webview origins.
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
  // Tauri development webview.
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

function corsHeaders(event: NetlifyHandlerEvent): Record<string, string> {
  const origin = event.headers?.origin || event.headers?.Origin || '';
  if (!ALLOWED_NATIVE_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const handleChat = async (event: NetlifyHandlerEvent) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Method not allowed.' }) };
  }

  const clientKey = String(
    event.headers?.['x-nf-client-connection-ip']
    || event.headers?.['x-forwarded-for']?.split(',')[0]
    || 'unknown',
  ).trim();
  if (isRateLimited(clientKey)) {
    return {
      statusCode: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
      body: JSON.stringify({ error: 'Too many Mundi requests. Please wait a minute and try again.' }),
    };
  }

  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Invalid request body.' }) };
  }

  const message = typeof body.message === 'string' ? body.message : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
  const history = Array.isArray(body.conversationHistory) ? (body.conversationHistory as ChatHistoryItem[]) : [];

  if (message.length > 4000 || imageBase64.length > 5_000_000) {
    return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Message or image is outside the allowed size.' }) };
  }
  if (!message.trim() && !imageBase64) {
    return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Message or image is required.' }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '' || apiKey === 'dummy-key') {
    // Not configured on this deployment yet: tell the client to use the
    // frontend fallback without exposing any configuration details.
    return { statusCode: 503, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Mundi is not configured on this deployment yet.' }) };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const contents: any[] = [];
    for (const item of history.slice(-6)) {
      if (item && item.text) {
        contents.push({
          role: item.sender === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }],
        });
      }
    }

    const currentParts: any[] = [];
    if (imageBase64) {
      currentParts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
        },
      });
    }
    if (message) {
      currentParts.push({
        text: `[Farmer Context: Location: Zimbabwe, Role: visitor]\n\nUser Question: ${message}`,
      });
    }
    contents.push({ role: 'user', parts: currentParts });

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: contents.length === 1 ? contents[0].parts : contents,
      config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.7 },
    });

    const replyText = response.text || 'I have analyzed your agricultural inquiry. Please provide additional details regarding your soil type or irrigation setup for more tailored guidance.';
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: replyText, source: 'gemini-3.7-flash' }),
    };
  } catch (error: any) {
    // Keep provider diagnostics in Netlify logs without ever logging the API key.
    const providerStatus = Number(error?.status || error?.statusCode || 0) || undefined;
    const providerCode = typeof error?.code === 'string' ? error.code.slice(0, 80) : undefined;
    const providerMessage = typeof error?.message === 'string'
      ? error.message.replace(/(key|token|authorization)\s*[:=]\s*\S+/gi, '$1=[redacted]').slice(0, 400)
      : 'Unknown Gemini provider error';
    console.error('[Farm AI] Gemini request failed', {
      status: providerStatus,
      code: providerCode,
      message: providerMessage,
    });
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Gemini request failed. Check the farm-ai-chat function logs for the provider error.',
        providerStatus,
        providerCode,
      }),
    };
  }
};

export const handler = async (event: NetlifyHandlerEvent) => {
  const cors = corsHeaders(event);

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: { ...cors, 'Content-Length': '0' },
      body: '',
    };
  }

  const response = await handleChat(event);
  return {
    ...response,
    headers: { ...cors, ...response.headers },
  };
};