import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, retryText } from '@/lib/rateLimit';
import { readJsonBody } from '@/lib/safeJson';
import { getGeminiModel, generateJSONResponse } from '@/lib/ai';
import { normalizeForecast, FORECAST_UNAVAILABLE } from '@/lib/forecast';

export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(`health-forecast:${getClientIp(request)}`, 10, 60000);
    if (!limit.allowed) {
      return NextResponse.json({ error: `Too many requests. Please try again in ${retryText(limit.retryAfterMs)}.` }, { status: 429 });
    }
    const parsed = await readJsonBody(request);
    if (parsed.error) return parsed.error;
    const json = parsed.data;
    const { healthData } = json;

    if (!healthData || !Array.isArray(healthData)) {
      return NextResponse.json({ error: 'Health data array is required' }, { status: 400 });
    }

    try {
      const model = getGeminiModel();
      const prompt = `
        You are a Health Policy Advisor and Predictive Analyst.
        Generate a health forecast report for these reported cases (last 30 days, grouped by place and disease; base your answer only on this data):
        ${JSON.stringify(healthData, null, 2)}
        
        IMPORTANT: Return ONLY a JSON object matching this structure:
        {
          "forecastSummary": "A concise overview of predicted health trends...",
          "highRiskAreas": ["District X", "District Y"],
          "trends": [
            { "month": "Jul", "predictedIncidents": 30 },
            { "month": "Aug", "predictedIncidents": 45 }
          ]
        }
        Do not return markdown code blocks or extra text. Return ONLY valid JSON.
      `;

      const aiData = await generateJSONResponse(model, prompt);
      const forecast = normalizeForecast(aiData);
      if (!forecast) return NextResponse.json({ error: FORECAST_UNAVAILABLE }, { status: 503 });
      return NextResponse.json(forecast);
    } catch (aiError) {
      console.warn("Health Forecast: Provider failed, returning explicit 503 response.", aiError);
      return NextResponse.json({
        error: FORECAST_UNAVAILABLE,
        status: 'unavailable',
        message: 'District incident predictive modeling could not be completed at this time.'
      }, { status: 503 });
    }
  } catch (error: any) {
    console.error('Health Forecast failed:', error);
    return NextResponse.json(
      { error: 'Forecast failed' },
      { status: 500 }
    );
  }
}
