import { GoogleGenAI, Type } from "@google/genai";
import { Product } from "../types";

// Helper to initialize Gemini
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

// Analyze an image to extract barcode or find a matching product concept
export const scanBarcodeFromImage = async (base64Image: string): Promise<{ barcode: string | null, error?: string }> => {
  try {
    const ai = getAiClient();
    
    // We use a multimodal prompt to ask Gemini to perform OCR on the barcode
    const prompt = `
      Analyze this image of a product tag or barcode. 
      Identify the barcode number (digits) or SKU code clearly visible in the image.
      If a barcode is found, return it. If multiple are found, return the most prominent one.
      If no barcode is visible, return null.
      Return JSON: { "barcode": string | null }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image.split(',')[1] // Remove data:image/jpeg;base64, prefix
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            barcode: { type: Type.STRING, nullable: true }
          }
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return { barcode: result.barcode || null };

  } catch (error) {
    console.error("Gemini Scan Error:", error);
    return { barcode: null, error: "Failed to process image" };
  }
};

// Analyze a fashion item to suggest product details
export const analyzeFashionItem = async (base64Image: string): Promise<Partial<Product>> => {
  try {
    const ai = getAiClient();
    
    const prompt = `
      You are an expert fashion merchandiser. Analyze this image of a clothing item.
      Extract the following details to populate an inventory system:
      - A catchy, professional Name for the product.
      - A Category (e.g., Dresses, Tops, Outerwear, Pants, Accessories).
      - The primary Color.
      - A short, appealing Description.
      - Estimated Price (number only, in INR) based on visual quality (guess reasonably for the Indian market).
      - Suggested generic Barcode (12 digits) if none visible, or extract if visible.
      
      Return JSON.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image.split(',')[1]
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            category: { type: Type.STRING },
            color: { type: Type.STRING },
            description: { type: Type.STRING },
            price: { type: Type.NUMBER },
            barcode: { type: Type.STRING }
          }
        }
      }
    });

    const data = JSON.parse(response.text || '{}');
    
    return {
      name: data.name,
      category: data.category,
      color: data.color,
      description: data.description,
      price: data.price,
      barcode: data.barcode,
      size: 'M' // Default
    };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};