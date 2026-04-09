import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function translateSignLanguage(base64Image: string, dialect: string = "ASL") {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", // Using 3.0 Flash for speed and multimodal
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image,
              },
            },
            {
              text: `You are an expert sign language interpreter. Translate the sign shown in this image to text. 
              Dialect: ${dialect}. 
              If multiple signs are possible, provide the most likely one. 
              Return only the translated word or phrase.`,
            },
          ],
        },
      ],
    });

    return response.text || "NO_SIGN_DETECTED";
  } catch (error) {
    console.error("Error translating sign language:", error);
    return "ERROR";
  }
}

export async function getSignDescription(text: string, dialect: string = "ASL") {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Describe how to perform the sign for "${text}" in ${dialect}. 
              Provide a concise, step-by-step description of hand shape, movement, and location.
              Format as a short paragraph.`,
            },
          ],
        },
      ],
    });

    return response.text || "No description available.";
  } catch (error) {
    console.error("Error getting sign description:", error);
    return "ERROR";
  }
}
