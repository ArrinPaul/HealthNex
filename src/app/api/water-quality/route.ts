import { NextRequest, NextResponse } from 'next/server';
import { waterRisk } from '@/lib/waterRisk';
import { checkRateLimit, getClientIp, retryText } from '@/lib/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const limit = checkRateLimit(`water:${getClientIp(request)}`, 60, 60000);
    if (!limit.allowed) {
      return NextResponse.json({ error: `Too many requests. Please try again in ${retryText(limit.retryAfterMs)}.` }, { status: 429 });
    }
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get('lat');
    const lonStr = searchParams.get('lon');

    if (!latStr || !lonStr) {
      return NextResponse.json({ error: 'Missing latitude or longitude parameters' }, { status: 400 });
    }

    const lat = Number(latStr);
    const lon = Number(lonStr);

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return NextResponse.json({ 
        error: 'Invalid coordinates. Latitude must be between -90 and 90, and longitude between -180 and 180.' 
      }, { status: 400 });
    }

    // Fetch live weather data from Open-Meteo API (keyless, real-time)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation`;
    let res: Response;
    try {
      res = await fetch(weatherUrl, { signal: AbortSignal.timeout(8000) });
    } catch (fetchErr: any) {
      return NextResponse.json({
        error: 'Environmental telemetry provider unreachable',
        details: 'Failed to connect to meteorological provider to calculate environmental estimates.'
      }, { status: 502 });
    }
    
    if (!res.ok) {
      return NextResponse.json({
        error: 'Environmental telemetry provider unavailable',
        details: 'Meteorological data could not be retrieved from Open-Meteo API to compute runoff estimates.'
      }, { status: 502 });
    }

    const weatherData = await res.json();
    if (!weatherData.current) {
      return NextResponse.json({
        error: 'Incomplete meteorological telemetry',
        details: 'Weather provider returned incomplete current conditions.'
      }, { status: 502 });
    }

    const tempCelsius = typeof weatherData.current.temperature_2m === 'number' ? weatherData.current.temperature_2m : 25;
    const humidity = typeof weatherData.current.relative_humidity_2m === 'number' ? weatherData.current.relative_humidity_2m : 60;
    const rainfall = typeof weatherData.current.precipitation === 'number' ? weatherData.current.precipitation : 0.0;

    const risk = waterRisk({ temperature: tempCelsius, rainfall, humidity });

    return NextResponse.json({
      provenance: {
        dataType: 'modeled_estimate',
        isDirectMeasurement: false,
        model: 'weather_rule_estimate',
        description: 'Risk is estimated with a simple rule from current temperature, rainfall and humidity. It is not a test of your water.',
        weatherSource: 'Open-Meteo API',
        stationCoordinates: { lat, lon },
        retrievedAt: new Date().toISOString()
      },
      waterQuality: {
        riskLevel: risk.level,
        reason: risk.reason,
        isEstimated: true,
        dataType: 'modeled_estimate'
      },
      weather: {
        temperature: tempCelsius + 273.15, // Kelvin conversion for frontend compatibility
        rainfall,
        humidity,
        isDirectMeasurement: true,
        source: 'Open-Meteo API'
      }
    });

  } catch (error: any) {
    console.error('Water Quality API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch water quality data' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const { location, sampleId } = body;
    if (!location || !sampleId) {
      return NextResponse.json({ 
        error: 'Missing required fields: location and sampleId are required.' 
      }, { status: 400 });
    }
    
    return NextResponse.json(
      { 
        error: 'Direct laboratory analysis unsupported', 
        status: 'unsupported_operation',
        message: 'Direct sample ingestion and laboratory analysis is not supported on this endpoint. Please submit verified water quality test reports through authorized health worker portals.' 
      }, 
      { status: 501 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Analysis request failed' },
      { status: 500 }
    );
  }
}