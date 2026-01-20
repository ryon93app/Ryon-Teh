
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Listing, Closing, DailyRecord, ChatMessage } from "../types";

export class SalesAssistantService {
  // Creating a new instance right before making an API call ensures the most up-to-date API key is used.

  async generateSalesPitch(asset: Listing): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `
      TACTICAL SALES MISSION:
      Generate a professional, high-impact 30-second sales pitch for a real estate listing.
      
      ASSET PROFILE:
      - Property: ${asset.property}
      - Contact: ${asset.owner} (${asset.role})
      - Comm Value: RM ${asset.value.toLocaleString()}
      - Objective: ${asset.type === 'Sale' ? 'Sales Acquisition' : 'Leasing Agreement'}

      DIRECTIVE:
      Use a sophisticated, results-driven tone. Highlight ROI and market scarcity. Keep it under 80 words.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      // Use .text property to extract content
      return response.text?.trim() || "Briefing data unavailable.";
    } catch (error) {
      console.error("Pitch generation failed", error);
      return "CRITICAL: Tactical link severed. Manual pitch required.";
    }
  }

  async getActionPlan(pipeline: Listing[], closings: Closing[], history: Record<string, DailyRecord>): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const totalEarned = closings.reduce((sum, c) => sum + (Number(c.value) || 0), 0);
    const topLeads = [...pipeline].sort((a, b) => b.value - a.value).slice(0, 3);
    const leadNames = topLeads.map(l => `${l.property} (RM ${l.value.toLocaleString()})`).join(", ");

    const prompt = `
      SYSTEM IDENTITY: You are an Elite Real Estate Action Coach.
      MISSION GOAL: Help the agent reach RM 1,000,000 in commissions.
      
      CURRENT STATS:
      - Total Earned: RM ${totalEarned.toLocaleString()}
      - Pipeline Strength: ${pipeline.length} active targets.
      - High-Value Targets: ${leadNames}
      
      DIRECTIVE:
      Provide a "BATTLE PLAN" to achieve the RM 1M target. 
      Format with 3 distinct sections:
      1. IMMEDIATE STRIKE (Next 24h: Which lead to call right now?)
      2. VOLUME TACTIC (Weekly: How many viewings/calls are needed based on current progress?)
      3. STRATEGIC PIVOT (Where is the biggest untapped commission in their current list?)
      
      Keep it punchy, authoritative, and strictly focused on ACTION. No generic fluff.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      // Use .text property to extract content
      return response.text?.trim() || "Action plan link failed.";
    } catch (error) {
      return "COACH LINK OFFLINE: Focus on your highest value lead immediately.";
    }
  }

  async getVoiceBriefing(text: string): Promise<ArrayBuffer | null> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say this with authority: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        // Decode raw PCM data from base64 string
        const binaryString = atob(base64Audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
      }
      return null;
    } catch (error) {
      console.error("TTS link failed", error);
      return null;
    }
  }

  async getChatResponse(
    messages: ChatMessage[],
    pipeline: Listing[],
    closings: Closing[]
  ): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const context = `COMMANDER SYSTEM: Pipeline ${pipeline.length}, Wins ${closings.length}. Respond as a high-level strategic advisor. Keep responses concise and tactical.`;
    const contents = [
      { role: 'user', parts: [{ text: context }] },
      ...messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }))
    ];

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents as any,
      });
      // Use .text property to extract content
      return response.text?.trim() || "Comm signal lost.";
    } catch (error) {
      return "SIGNAL ERROR: Tactical link severed.";
    }
  }
}

export const assistantService = new SalesAssistantService();
