import { GoogleGenAI } from "@google/genai";
import { SCANNER_SYSTEM_PROMPT, ASSISTANT_SYSTEM_PROMPT, MODELER_SYSTEM_PROMPT } from "../constants";
import { ScanResult, ChatMessage, Compound3DResult } from "../types";

// Helper to sanitize JSON string if model wraps it in markdown
const cleanJson = (text: string): string => {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```/, '').replace(/```$/, '');
  }
  return cleaned;
};

export class GeminiService {
  private ai: GoogleGenAI;
  private apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.API_KEY;
    if (this.apiKey) {
      this.ai = new GoogleGenAI({ apiKey: this.apiKey });
    } else {
      console.warn("API_KEY not found in environment.");
    }
  }

  async analyzeObject(imageBase64: string, userNote?: string): Promise<ScanResult> {
    if (!this.ai) throw new Error("API Key missing");

    const prompt = userNote 
      ? `Analyze this object. User note/question: "${userNote}"`
      : "Analyze this object.";

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: imageBase64.split(',')[1] || imageBase64 // handle data URI or raw base64
              }
            },
            { text: prompt }
          ]
        },
        config: {
          systemInstruction: SCANNER_SYSTEM_PROMPT,
          responseMimeType: 'application/json'
        }
      });

      if (response.text) {
        const jsonStr = cleanJson(response.text);
        return JSON.parse(jsonStr) as ScanResult;
      }
      throw new Error("No text response from model");
    } catch (error) {
      console.error("Gemini Analysis Error:", error);
      throw error;
    }
  }

  async generate3DModel(images: { front: string, left: string, right: string }): Promise<Compound3DResult> {
    if (!this.ai) throw new Error("API Key missing");

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            { text: "Front View:" },
            { inlineData: { mimeType: 'image/jpeg', data: images.front.split(',')[1] } },
            { text: "Left View:" },
            { inlineData: { mimeType: 'image/jpeg', data: images.left.split(',')[1] } },
            { text: "Right View:" },
            { inlineData: { mimeType: 'image/jpeg', data: images.right.split(',')[1] } },
          ]
        },
        config: {
          systemInstruction: MODELER_SYSTEM_PROMPT,
          responseMimeType: 'application/json'
        }
      });

      if (response.text) {
        const jsonStr = cleanJson(response.text);
        return JSON.parse(jsonStr) as Compound3DResult;
      }
      throw new Error("No text response from model");
    } catch (error) {
      console.error("3D Generation Error:", error);
      throw error;
    }
  }

  async chatWithAssistant(
    message: string, 
    image?: string | null, 
    context?: ScanResult, 
    history: ChatMessage[] = []
  ): Promise<string> {
    if (!this.ai) throw new Error("API Key missing");

    try {
      let systemInstructionWithContext = ASSISTANT_SYSTEM_PROMPT;
      
      if (context) {
        systemInstructionWithContext += `\n\nCURRENT CONTEXT (Last Scanned Object JSON):\n${JSON.stringify(context, null, 2)}`;
      } else {
        systemInstructionWithContext += `\n\nCURRENT CONTEXT: No object has been scanned yet.`;
      }

      // Convert internal ChatMessage history to Gemini history format
      // Note: We filter out the very last user message which is passed as 'message' arg to avoid duplication if the UI added it already
      const historyForModel = history.map(h => {
        const parts: any[] = [{ text: h.text }];
        if (h.image) {
          parts.push({ 
            inlineData: { 
              mimeType: 'image/jpeg', 
              data: h.image.split(',')[1] 
            } 
          });
        }
        return {
          role: h.role,
          parts: parts
        };
      });

      const chat = this.ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: systemInstructionWithContext,
        },
        history: historyForModel
      });

      // construct current message parts
      const msgParts: any[] = [{ text: message }];
      if (image) {
        msgParts.push({ 
            inlineData: { 
                mimeType: 'image/jpeg', 
                data: image.split(',')[1] 
            } 
        });
      }

      // Pass parts array to message
      const result = await chat.sendMessage({ message: msgParts });
      return result.text || "I'm sorry, I couldn't generate a response.";
    } catch (error) {
      console.error("Chat Error:", error);
      return "Error communicating with AI Assistant.";
    }
  }
}

export const geminiService = new GeminiService();