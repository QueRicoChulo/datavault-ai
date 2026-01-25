
import { Injectable } from '@angular/core';
import { GoogleGenAI } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private ai: GoogleGenAI;
  private apiKey = process.env.API_KEY || '';

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: this.apiKey });
  }

  async generateResponse(userQuery: string, context: string, systemInstruction?: string) {
    if (!this.apiKey) {
      throw new Error("API Key is missing.");
    }

    const defaultInstruction = "You are a helpful AI assistant that has access to the user's archived data. Use the provided context to answer their questions about their past conversations. If the context doesn't help, say so, but try to be helpful.";

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
            { role: 'user', parts: [{ text: `Context from my data:\n${context}\n\nMy Question: ${userQuery}` }] }
        ],
        config: {
          systemInstruction: systemInstruction || defaultInstruction
        }
      });
      return response.text;
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  }
}
