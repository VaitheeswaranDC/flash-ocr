import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY;

if (!apiKey) {
  console.error("API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key-for-build' });

/**
 * Extracts text from an image or PDF file using Gemini Flash.
 */
export const performOCR = async (
  base64Data: string,
  mimeType: string
): Promise<string> => {
  try {
    // Determine prompt based on file type for better context
    const isPdf = mimeType === 'application/pdf';
    const promptText = isPdf 
      ? "Extract all text from this PDF document. Return the text exactly as it appears, preserving the structure and layout where possible. Do not include any markdown formatting, preambles, or explanations."
      : "Extract all visible text from this image. Return the text exactly as it appears. Do not include any markdown formatting, preambles, or explanations.";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
          {
            text: promptText,
          },
        ],
      },
    });

    if (!response.text) {
      throw new Error("No text was extracted from the document.");
    }

    return response.text;
  } catch (error) {
    console.error("OCR Error:", error);
    throw new Error(
      error instanceof Error ? error.message : "Failed to process document"
    );
  }
};