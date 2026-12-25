import { NextRequest } from 'next/server';
import { privateJsonResponse } from '@/lib/apiResponse';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { checkAiLimit } from '@/lib/aiLimit';
import { bodyTooLarge } from '@/lib/attachmentValidation';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function POST(request: NextRequest) {
  try {
    const rateLimit = await checkAiLimit(request, 'ai-report', 5);
    if (!rateLimit.allowed) {
      return privateJsonResponse({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    if (bodyTooLarge(request, MAX_FILE_SIZE)) {
      return privateJsonResponse({ error: 'File too large. Maximum size: 10MB' }, { status: 413 });
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return privateJsonResponse({ error: 'Invalid upload.' }, { status: 400 });
    }
    const image = formData.get('image') as File;

    if (!image) {
      return privateJsonResponse({ error: 'No image provided' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(image.type)) {
      return privateJsonResponse({ error: 'Invalid file type. Allowed: JPEG, PNG, WebP, GIF' }, { status: 400 });
    }

    if (image.size > MAX_FILE_SIZE) {
      return privateJsonResponse({ error: 'File too large. Maximum size: 10MB' }, { status: 413 });
    }

    const geminiApiKey = process.env.GOOGLE_AI_API_KEY;
    if (!geminiApiKey || geminiApiKey === 'your_gemini_api_key_here') {
      return privateJsonResponse({
        error: "AI Service Not Configured",
        message: "Please configure GOOGLE_AI_API_KEY for document processing."
      }, { status: 503 });
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);


    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            patientName: { type: SchemaType.STRING },
            age: { type: SchemaType.STRING },
            gender: { type: SchemaType.STRING },
            symptoms: { 
              type: SchemaType.ARRAY,
              items: { type: SchemaType.STRING }
            },
            diagnosis: { type: SchemaType.STRING }
          },
          required: ["patientName", "age", "gender", "symptoms", "diagnosis"]
        }
      }
    });

    // Convert file to base64
    const buffer = await image.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString('base64');

    const prompt = `
      Extract the following information from this medical report image. 
      If any field is missing, return "Unknown" for strings or an empty array for lists.
    `;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: image.type
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();

    return privateJsonResponse({ data: JSON.parse(text) });
  } catch (error) {
    // The AI provider failing is a gateway problem, not a server bug.
    console.error('OCR Error:', error);
    return privateJsonResponse({ error: 'Failed to process document' }, { status: 502 });
  }
}
