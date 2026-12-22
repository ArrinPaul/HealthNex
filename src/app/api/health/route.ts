import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const runtime = 'edge';

// Public endpoint: cache the AI probe so each hit does not spend a paid API call.
// shortcut: per-instance cache for 5 minutes; use a shared store if exact freshness ever matters.
let aiStatusCache: { at: number; value: string } | null = null;

async function checkAIStatus() {
  if (aiStatusCache && Date.now() - aiStatusCache.at < 5 * 60_000) return aiStatusCache.value;
  const value = await probeAIStatus();
  aiStatusCache = { at: Date.now(), value };
  return value;
}

async function probeAIStatus() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return 'not_configured';
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    // Minimal token count check to verify key validity without generating content
    await model.countTokens("Ping"); 
    return 'operational';
  } catch (error) {
    console.error('AI Health Check Error:', error);
    return 'error';
  }
}

export async function GET() {
  try {
    const aiStatus = await checkAIStatus();

    return NextResponse.json({
      status: aiStatus === 'error' ? 'DEGRADED' : 'OK',
      timestamp: new Date().toISOString(),
      services: {
        chatbot: 'operational',
        suggestions: 'operational',
        healthData: 'operational',
        ai: aiStatus
      },
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    return NextResponse.json(
      { 
        status: 'ERROR',
        timestamp: new Date().toISOString(),
        error: 'Health check failed' 
      },
      { status: 500 }
    );
  }
}