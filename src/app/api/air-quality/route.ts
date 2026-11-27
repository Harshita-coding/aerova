import { NextRequest, NextResponse } from 'next/server';
import { fetchAirQualityData } from '@/lib/aqi/openMeteo';
import { AQIScaleType } from '@/types/airQuality';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get('lat') || '28.6304';
    const lonStr = searchParams.get('lon') || '77.2177';
    const name = searchParams.get('name') || 'Connaught Place, New Delhi';
    const scale = (searchParams.get('scale') as AQIScaleType) || 'US_EPA';

    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);

    if (isNaN(lat) || isNaN(lon)) {
      return NextResponse.json(
        { error: 'Invalid latitude or longitude parameters' },
        { status: 400 }
      );
    }

    const data = await fetchAirQualityData(lat, lon, name, scale);
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error in /api/air-quality:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve air quality data', details: error.message },
      { status: 500 }
    );
  }
}
