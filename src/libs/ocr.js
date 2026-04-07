import { GoogleGenAI } from '@google/genai';

let aiClient = null;

export async function initOCR() {
  if (aiClient) return aiClient;
  
  // Using the API Key provided by the user
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  
  if (!apiKey) {
    console.error("VITE_GEMINI_API_KEY is not defined in environment variables.");
    return null;
  }
  
  aiClient = new GoogleGenAI({ apiKey });
  return aiClient;
}

export async function extractText(dataUrl) {
  if (!aiClient) await initOCR();
  
  // dataUrl looks like "data:image/png;base64,iVBORw0KGgo..."
  const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");

  const prompt = `This is a tightly cropped screenshot of a single word or short sentence drawn cursively in the air. 
Read the writing. Respond with ONLY the exact plain English text written in the image. No formatting, no punctuation, no conversation.`;

  const response = await aiClient.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
           { text: prompt },
           { inlineData: { data: base64Data, mimeType: "image/png" } }
        ]
      }
    ]
  });

  if (response && response.text) {
     return response.text.trim();
  }
  return "";
}
