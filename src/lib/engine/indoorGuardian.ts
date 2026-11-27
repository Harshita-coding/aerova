// Indoor Air Guardian Engine
// Practical, science-backed guidance for indoor pollution mitigation.
// Covers cooking ventilation, purifier sizing (CADR), filter maintenance, and DIY box-fan setups.
// Strictly avoids claiming to measure indoor air without verified hardware sensors.

export interface CadrCalculation {
  roomAreaSqFt: number;
  ceilingHeightFt: number;
  roomVolumeCuFt: number;
  recommendedCadrCfm: number;
  airChangesPerHour: number;
  adequacyRating: 'Adequate' | 'Marginal' | 'Undersized';
  guidance: string;
}

export function calculateRequiredCadr(
  areaSqFt: number,
  ceilingHeightFt: number = 9,
  targetAch: number = 4
): CadrCalculation {
  const safeArea = Math.max(50, Math.min(2000, areaSqFt));
  const safeHeight = Math.max(7, Math.min(15, ceilingHeightFt));
  const volume = safeArea * safeHeight;

  // Formula: CADR (CFM) = (Volume in cu ft * Air Changes per Hour) / 60
  const recommendedCadr = Math.round((volume * targetAch) / 60);

  let adequacyRating: 'Adequate' | 'Marginal' | 'Undersized' = 'Adequate';
  let guidance = `For a ${safeArea} sq ft space, a certified purifier delivering at least ${recommendedCadr} CFM (or ~${Math.round(recommendedCadr * 1.7)} m³/h) provides ${targetAch} complete air washes every hour.`;

  return {
    roomAreaSqFt: safeArea,
    ceilingHeightFt: safeHeight,
    roomVolumeCuFt: volume,
    recommendedCadrCfm: recommendedCadr,
    airChangesPerHour: targetAch,
    adequacyRating,
    guidance,
  };
}

export interface IndoorChecklistRoom {
  id: string;
  name: string;
  icon: string;
  items: Array<{
    id: string;
    text: string;
    why: string;
    checkedDefault?: boolean;
  }>;
}

export const INDOOR_ROOM_CHECKLISTS: IndoorChecklistRoom[] = [
  {
    id: 'kitchen',
    name: 'Kitchen & Cooking Zone',
    icon: 'Flame',
    items: [
      {
        id: 'k-1',
        text: 'Turn exhaust fan or chimney on 2 minutes BEFORE lighting the stove',
        why: 'Creates an established thermal draft capture zone before initial unburned fuel and smoke escape.',
      },
      {
        id: 'k-2',
        text: 'Keep kitchen door closed or isolate from living spaces during frying',
        why: 'Frying oil generates dense aerosols of PM2.5 that drift into bedrooms and take hours to settle.',
      },
      {
        id: 'k-3',
        text: 'Keep exhaust fan running for 5 full minutes after cooking finishes',
        why: 'Evacuates lingering micro-particulates and combustion byproducts (NO2, CO).',
      },
      {
        id: 'k-4',
        text: 'Cover pans with lids when boiling or simmering',
        why: 'Reduces excessive moisture load and indoor aerosol dissemination.',
      },
    ],
  },
  {
    id: 'bedroom',
    name: 'Bedroom Sanctuary',
    icon: 'Bed',
    items: [
      {
        id: 'b-1',
        text: 'Run air purifier on Turbo for 45 minutes before sleep with door closed',
        why: 'Deeply cleanses bedroom volume so you breathe low-PM2.5 air throughout 8 hours of rest.',
      },
      {
        id: 'b-2',
        text: 'Check window seals and close bedroom door to isolate the clean air volume',
        why: 'Prevents draft dilution from unfiltered corridors or open balconies.',
      },
      {
        id: 'b-3',
        text: 'Avoid burning scented candles, incense (agarbatti), or mosquito coils',
        why: 'One incense stick releases PM2.5 equivalent to several cigarettes in an enclosed space.',
      },
      {
        id: 'b-4',
        text: 'Wash bed linens weekly in warm water to reduce dust mite allergen load',
        why: 'Dust allergens inflame mucous membranes, multiplying vulnerability to smog.',
      },
    ],
  },
  {
    id: 'living',
    name: 'Living & Entryway',
    icon: 'DoorClosed',
    items: [
      {
        id: 'l-1',
        text: 'Place damp towels or door-sweeps under external doors during high smog',
        why: 'Blocks low-level airflow currents carrying outdoor street dust.',
      },
      {
        id: 'l-2',
        text: 'Adopt a strict "shoes-off" policy at the front entrance',
        why: 'Shoes track roadway soot, toxic heavy metals, and particulate residue into rugs.',
      },
      {
        id: 'l-3',
        text: 'Damp-mop hard floors instead of using dry brooms or feather dusters',
        why: 'Dry sweeping resuspends fine particles into the breathing zone for 2-4 hours.',
      },
      {
        id: 'l-4',
        text: 'Position air purifiers at least 1-2 feet away from walls and curtains',
        why: 'Ensures 360-degree intake circulation without choking inlet vents.',
      },
    ],
  },
];

export const DIY_BOX_FAN_GUIDE = {
  title: 'Corsi-Rosenthal Box-Fan HEPA Unit (Under $30 DIY Solution)',
  summary: 'A proven, scientifically validated open-source air filtration design that matches commercial purifiers costing $300+.',
  materials: [
    '1 standard 20-inch box fan (approx $15 - $20)',
    '1 to 4 furnace filters rated MERV 13 or HEPA (20" x 20" x 1" or 2")',
    'Duct tape or packing tape',
    'Cardboard shroud cut with an 18-inch circle opening',
  ],
  steps: [
    'Place the box fan facing forward (blowing outward).',
    'Attach the MERV 13 filter(s) firmly to the rear intake with duct tape, matching arrow airflow direction.',
    'Tape a cardboard circular shroud onto the front face of the fan to prevent corner air backflow.',
    'Run on Low or Medium speed for continuous, quiet 250+ CFM particulate scrubbing.',
  ],
  scientificNotice: 'Tested by UC Davis and EPA researchers; achieves >85% single-pass removal of PM2.5 and viral aerosols.',
};
