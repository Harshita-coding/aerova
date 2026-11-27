// Realistic Diurnal Urban Winter Smog Simulation (Clearly Identified Demo Fallback)
// Models real physical atmospheric dynamics:
// 1. Morning Radiation Inversion (05:00 - 09:00): Trapped ground pollution, peak PM2.5
// 2. Solar Convective Mixing (12:00 - 15:30): Thermal lift dispersion, lower-pollution outdoor window
// 3. Evening Vehicular & Biomass Peak (18:30 - 22:00): Stagnant winds, secondary peak

import { AirQualityPayload, HourlyAirData, DailyForecast, AQIScaleType } from '@/types/airQuality';
import { computeAqi } from './scales';
import { calculateCleanAirWindow } from './windowFinder';

export function generateRealisticDemoData(
  locationName: string = 'Connaught Place, New Delhi',
  latitude: number = 28.6304,
  longitude: number = 77.2177,
  scale: AQIScaleType = 'US_EPA',
  baseSeverity: 'high_smog' | 'moderate' = 'high_smog'
): AirQualityPayload {
  const now = new Date();
  const currentHour = now.getHours();

  // Baseline pollutant levels for urban winter scenario
  const basePm25 = baseSeverity === 'high_smog' ? 185 : 75;
  const basePm10 = baseSeverity === 'high_smog' ? 290 : 120;
  const baseNo2 = 65;
  const baseO3 = 35;
  const baseCo = 1850;
  const baseSo2 = 18;

  const hourly: HourlyAirData[] = [];
  const hoursCount = 24;

  for (let i = 0; i < hoursCount; i++) {
    const hour = (currentHour + i) % 24;
    const hourDate = new Date(now.getTime() + i * 3600 * 1000);
    const hourLabel = `${hour.toString().padStart(2, '0')}:00`;

    // Diurnal multiplier curve based on atmospheric stability
    let diurnalFactor = 1.0;
    if (hour >= 5 && hour <= 9) {
      diurnalFactor = 1.35 + 0.1 * Math.sin(((hour - 5) / 4) * Math.PI);
    } else if (hour >= 13 && hour <= 16) {
      diurnalFactor = 0.55 + 0.05 * Math.sin(((hour - 13) / 3) * Math.PI);
    } else if (hour >= 19 && hour <= 22) {
      diurnalFactor = 1.25 + 0.08 * Math.cos(((hour - 19) / 3) * Math.PI);
    } else if (hour >= 0 && hour <= 4) {
      diurnalFactor = 1.05;
    } else {
      diurnalFactor = 0.85;
    }

    const microVar = 1.0 + 0.04 * Math.sin(i * 1.7);
    const pm25Val = Math.round(basePm25 * diurnalFactor * microVar);
    const pm10Val = Math.round(basePm10 * diurnalFactor * microVar);
    const no2Val = Math.round(baseNo2 * (hour >= 8 && hour <= 11 ? 1.4 : 0.85));
    const o3Val = Math.round(baseO3 * (hour >= 12 && hour <= 16 ? 1.6 : 0.6));

    const computed = computeAqi(
      {
        pm2_5: pm25Val,
        pm10: pm10Val,
        nitrogen_dioxide: no2Val,
        ozone: o3Val,
        carbon_monoxide: baseCo,
        sulphur_dioxide: baseSo2,
      },
      scale
    );

    hourly.push({
      time: hourDate.toISOString(),
      hourLabel,
      pm2_5: pm25Val,
      pm10: pm10Val,
      nitrogen_dioxide: no2Val,
      ozone: o3Val,
      computedAqi: computed.aqiValue,
      category: computed.category,
    });
  }

  // Calculate clean air window with contiguous search & midnight verification
  const windowResult = calculateCleanAirWindow(hourly, 3);

  const currentHourly = hourly[0];
  const currentPollutants = {
    pm2_5: currentHourly.pm2_5,
    pm10: currentHourly.pm10,
    nitrogen_dioxide: currentHourly.nitrogen_dioxide,
    ozone: currentHourly.ozone,
    carbon_monoxide: baseCo,
    sulphur_dioxide: baseSo2,
  };
  const currentAqi = computeAqi(currentPollutants, scale);

  const dailyForecast: DailyForecast[] = [
    {
      date: now.toISOString().split('T')[0],
      dayName: 'Today',
      maxAqi: Math.max(...hourly.slice(0, 12).map((h) => h.computedAqi)),
      minAqi: Math.min(...hourly.slice(0, 12).map((h) => h.computedAqi)),
      avgPm25: Math.round(hourly.slice(0, 12).reduce((a, b) => a + b.pm2_5, 0) / 12),
      dominantCategory: currentAqi.category,
      recommendationSnippet: `Stagnant morning inversion. Lower-pollution window expected around ${windowResult.startHour} – ${windowResult.endHour}.`,
    },
    {
      date: new Date(now.getTime() + 86400000).toISOString().split('T')[0],
      dayName: 'Tomorrow',
      maxAqi: Math.round(currentAqi.aqiValue * 0.92),
      minAqi: Math.round(currentAqi.aqiValue * 0.58),
      avgPm25: Math.round(currentPollutants.pm2_5 * 0.88),
      dominantCategory: currentAqi.category,
      recommendationSnippet: 'Slight wind increase expected in afternoon. Smog levels remain elevated in morning.',
    },
    {
      date: new Date(now.getTime() + 172800000).toISOString().split('T')[0],
      dayName: 'Day After',
      maxAqi: Math.round(currentAqi.aqiValue * 0.85),
      minAqi: Math.round(currentAqi.aqiValue * 0.52),
      avgPm25: Math.round(currentPollutants.pm2_5 * 0.8),
      dominantCategory: 'Poor',
      recommendationSnippet: 'Moderate dispersion wave possible with westerly breeze.',
    },
  ];

  return {
    location: {
      name: locationName,
      country: 'India',
      latitude,
      longitude,
    },
    timestamp: now.toISOString(),
    dataSource: {
      provider: 'AEROVA Urban Atmospheric Model',
      model: 'Diurnal Inversion Physics Simulation (Fallback/Demo)',
      isDemoFallback: true,
      attributionUrl: 'https://open-meteo.com/en/docs/air-quality-api',
      retrievedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      observedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pollutantUnits: {
        pm2_5: 'µg/m³',
        pm10: 'µg/m³',
        nitrogen_dioxide: 'µg/m³',
        ozone: 'µg/m³',
        carbon_monoxide: 'µg/m³',
        sulphur_dioxide: 'µg/m³',
      },
    },
    current: {
      pollutants: currentPollutants,
      aqi: currentAqi,
      temperature: 19.5,
      relativeHumidity: 68,
      windSpeed: 4.2,
    },
    hourly,
    dailyForecast,
    cleanAirWindows: [
      {
        startHour: windowResult.startHour,
        endHour: windowResult.endHour,
        avgPm25: windowResult.avgPm25,
        qualityLabel: windowResult.qualityLabel,
        bestFor: windowResult.bestFor,
        crossesMidnight: windowResult.crossesMidnight,
      },
    ],
  };
}
