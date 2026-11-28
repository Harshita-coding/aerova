'use client';

import { useCallback, useEffect, useState } from 'react';
import { AirQualityPayload, AQIScaleType } from '@/types/airQuality';
import { SavedLocation } from '@/types/household';
import { generateRealisticDemoData } from '@/lib/aqi/demoData';

interface UseAirDataResult {
  airData: AirQualityPayload | null;
  isLoading: boolean;
  /** Set when live data could not be loaded. No data is shown in this case unless sample mode is chosen. */
  error: string | null;
  isSample: boolean;
  reload: () => void;
  enableSampleMode: () => void;
  disableSampleMode: () => void;
}

function looksLikePayload(value: unknown): value is AirQualityPayload {
  const v = value as Partial<AirQualityPayload> | null;
  return Boolean(v && v.current && v.current.pollutants && Array.isArray(v.hourly) && Array.isArray(v.cleanAirWindows));
}

/**
 * Loads live air-quality data for a location/scale.
 * - Cancels in-flight requests when inputs change, so a slow response can never overwrite a newer one.
 * - Never substitutes simulated data on failure; sample mode is an explicit user choice.
 * - Re-runs only when the actual coordinates, name or scale change (not on every profile edit).
 */
export function useAirData(
  location: SavedLocation,
  scale: AQIScaleType,
  enabled: boolean = true
): UseAirDataResult {
  const [airData, setAirData] = useState<AirQualityPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const { latitude, longitude, name } = location;

  useEffect(() => {
    if (!enabled) return;

    if (isSample) {
      setAirData(generateRealisticDemoData(name, latitude, longitude, scale));
      setError(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    // Never show another location's readings under this location's name.
    setAirData((prev) =>
      prev && (prev.location.latitude !== latitude || prev.location.longitude !== longitude) ? null : prev
    );

    (async () => {
      try {
        const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude), name, scale });
        const res = await fetch(`/api/air-quality?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: unknown = await res.json();
        if (!looksLikePayload(data)) throw new Error('Unexpected response shape');
        setAirData(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.warn('AEROVA: live air-quality request failed', err instanceof Error ? err.message : err);
        setAirData(null);
        setError('Live air-quality data is temporarily unavailable.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    })();

    return () => controller.abort();
  }, [enabled, isSample, latitude, longitude, name, scale, reloadToken]);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);
  const enableSampleMode = useCallback(() => setIsSample(true), []);
  const disableSampleMode = useCallback(() => {
    setIsSample(false);
    setReloadToken((n) => n + 1);
  }, []);

  return { airData, isLoading, error, isSample, reload, enableSampleMode, disableSampleMode };
}
