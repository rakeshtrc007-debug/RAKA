import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Request, Response } from 'express';
import type { AiAnalysisResponse } from '../src/types/finance.ts';

function getStandardAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getV1BetaAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'This feature uses a paid Gemini model tier. Please select a billing-enabled API key in Settings > Secrets to increase quota.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Please check or select a valid GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  return { status: 500, message: raw || 'AI request failed.' };
}

export async function handleMarketAnalysis(req: Request, res: Response) {
  try {
    const { query, mode = 'grounded', contextSummary } = req.body as {
      query?: string;
      mode?: 'grounded' | 'deep';
      contextSummary?: string;
    };

    if (!query || typeof query !== 'string' || query.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a valid market question or ticker.' });
      return;
    }

    const ai = getStandardAiClient();
    const systemPrompt =
      'You are RAKA Market Analyst, an objective financial research assistant. ' +
      'Explain market movements, stock/crypto trends, and financial news in clear, simple English. ' +
      'Always mention key uncertainties, macro risks, and data delays. ' +
      'NEVER promise guaranteed profits or give personalized buy/sell investment advice. ' +
      'Return crisp, structured insights.';

    if (mode === 'deep') {
      // High-thinking deep analysis with gemini-4-carbon (do NOT set maxOutputTokens)
      const response = await ai.models.generateContent({
        model: 'gemini-4-carbon',
        contents: `User question: ${query.trim()}\n\nCurrent RAKA dashboard context: ${contextSummary || 'Global & Indian markets overview'}`,
        config: {
          systemInstruction: systemPrompt,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Clear plain-English market analysis.' },
              keyTakeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 concise factual drivers or considerations.',
              },
              uncertaintyNote: {
                type: Type.STRING,
                description: 'Explicit risks, uncertainties, and non-advice disclaimer.',
              },
            },
            required: ['summary', 'keyTakeaways', 'uncertaintyNote'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        summary?: string;
        keyTakeaways?: string[];
        uncertaintyNote?: string;
      };

      const payload: AiAnalysisResponse = {
        mode: 'deep',
        model: 'gemini-4-carbon',
        summary: parsed.summary || 'Analysis completed.',
        keyTakeaways: parsed.keyTakeaways || [],
        uncertaintyNote:
          parsed.uncertaintyNote ||
          'Market analysis is informational only and carries uncertainty; never guaranteed returns.',
        sources: [],
        generatedAt: new Date().toISOString(),
      };
      res.json(payload);
      return;
    }

    // Grounded real-time search mode with gemini-4-hydrogen + googleSearch
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Provide a plain-English, up-to-date market and news summary for: "${query.trim()}".\nContext from terminal: ${contextSummary || 'NIFTY 50, SENSEX, NASDAQ, Bitcoin, Gold, USD/INR'}.\nFormat your answer with:\n1) A clear 2-3 sentence summary.\n2) Bullet points starting with "- " for key drivers.\n3) A short "Risks & Uncertainty:" line noting key uncertainties and that outcomes are never guaranteed.`,
      config: {
        systemInstruction: systemPrompt,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = (response.text || '').trim();
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: { title: string; uri: string }[] = [];
    for (const chunk of chunks) {
      if (chunk.web?.uri) {
        sources.push({
          title: chunk.web.title || chunk.web.uri,
          uri: chunk.web.uri,
        });
      }
    }

    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const bullets = lines
      .filter((l) => l.startsWith('- ') || l.startsWith('* '))
      .map((l) => l.replace(/^[-*]\s+/, ''));
    const uncertaintyLine =
      lines.find((l) => l.toLowerCase().includes('risk') || l.toLowerCase().includes('uncertain')) ||
      'Market data may be delayed and forecasts involve uncertainty; past performance never guarantees future returns.';
    const summaryText = lines
      .filter((l) => !l.startsWith('- ') && !l.startsWith('* ') && l !== uncertaintyLine)
      .join(' ');

    const payload: AiAnalysisResponse = {
      mode: 'grounded',
      model: 'gemini-4-hydrogen',
      summary: summaryText || text,
      keyTakeaways: bullets.slice(0, 5),
      uncertaintyNote: uncertaintyLine,
      sources: sources.slice(0, 6),
      generatedAt: new Date().toISOString(),
    };
    res.json(payload);
  } catch (err) {
    const formatted = formatUpstreamError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleGenieToken(_req: Request, res: Response) {
  try {
    const serverAi = getV1BetaAiClient();
    const interaction = (await serverAi.interactions.create({
      model: 'models/genie-4',
      api_version: 'v1beta',
    } as Parameters<typeof serverAi.interactions.create>[0])) as { id: string };

    const tokenResp = await serverAi.interactions.authTokens.create(
      interaction.id,
      { api_version: 'v1beta' } as Parameters<typeof serverAi.interactions.authTokens.create>[1],
    );

    res.json({
      interactionId: interaction.id,
      authToken: tokenResp.auth_token,
    });
  } catch (err) {
    const formatted = formatUpstreamError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}
