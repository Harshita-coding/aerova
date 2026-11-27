import { describe, it, expect } from 'vitest';
import { calculateRequiredCadr } from '../../src/lib/engine/indoorGuardian';

describe('Indoor Air Guardian & CADR Calculations', () => {
  it('correctly calculates required CADR for standard bedroom (200 sq ft, 9 ft ceiling)', () => {
    // Volume = 200 * 9 = 1800 cu ft
    // Required CADR for 4 ACH = (1800 * 4) / 60 = 120 CFM
    const result = calculateRequiredCadr(200, 9, 4);
    expect(result.roomVolumeCuFt).toBe(1800);
    expect(result.recommendedCadrCfm).toBe(120);
    expect(result.airChangesPerHour).toBe(4);
  });

  it('correctly scales CADR for larger living room (500 sq ft, 10 ft ceiling)', () => {
    // Volume = 500 * 10 = 5000 cu ft
    // Required CADR for 4 ACH = (5000 * 4) / 60 = 333 CFM
    const result = calculateRequiredCadr(500, 10, 4);
    expect(result.roomVolumeCuFt).toBe(5000);
    expect(result.recommendedCadrCfm).toBe(333);
  });

  it('enforces safe boundary limits on floor area inputs', () => {
    const tinyRoom = calculateRequiredCadr(10, 9, 4);
    expect(tinyRoom.roomAreaSqFt).toBe(50); // Clamped minimum

    const hugeWarehouse = calculateRequiredCadr(5000, 9, 4);
    expect(hugeWarehouse.roomAreaSqFt).toBe(2000); // Clamped maximum
  });
});
