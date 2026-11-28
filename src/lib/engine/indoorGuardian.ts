// Indoor Air Guardian Engine
// Practical guidance for reducing indoor particulate exposure: cooking ventilation, purifier
// sizing (CADR) and a DIY box-fan filter. AEROVA never claims to measure indoor air; there are
// no indoor sensors. Statements are general guidance, not measurements or medical advice.

export interface CadrCalculation {
  roomAreaSqFt: number;
  ceilingHeightFt: number;
  roomVolumeCuFt: number;
  recommendedCadrCfm: number;
  airChangesPerHour: number;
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

  const guidance = `For a ${safeArea} sq ft space, a certified purifier delivering at least ${recommendedCadr} CFM (or ~${Math.round(recommendedCadr * 1.7)} m³/h) provides ${targetAch} complete air washes every hour.`;

  return {
    roomAreaSqFt: safeArea,
    ceilingHeightFt: safeHeight,
    roomVolumeCuFt: volume,
    recommendedCadrCfm: recommendedCadr,
    airChangesPerHour: targetAch,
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
        why: 'Starting the fan first helps it capture smoke and combustion fumes from the moment the burner is lit.',
      },
      {
        id: 'k-2',
        text: 'Keep kitchen door closed or isolate from living spaces during frying',
        why: 'Frying produces fine particles that can drift into other rooms and linger for a long time.',
      },
      {
        id: 'k-3',
        text: 'Keep exhaust fan running for 5 full minutes after cooking finishes',
        why: 'Helps clear lingering particles and combustion by-products such as NO2 and CO.',
      },
      {
        id: 'k-4',
        text: 'Cover pans with lids when boiling or simmering',
        why: 'Reduces steam and the amount of cooking aerosol released into the room.',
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
        why: 'A purifier running in a closed room can lower particle levels before you sleep.',
      },
      {
        id: 'b-2',
        text: 'Check window seals and close bedroom door to isolate the clean air volume',
        why: 'Stops unfiltered air from corridors or balconies diluting the cleaned air.',
      },
      {
        id: 'b-3',
        text: 'Avoid burning scented candles, incense (agarbatti), or mosquito coils',
        why: 'Burning incense, candles and mosquito coils releases fine particles into the room.',
      },
      {
        id: 'b-4',
        text: 'Wash bed linens weekly in warm water to reduce dust mite allergen load',
        why: 'Dust-mite allergens can irritate airways, which matters most if you are already sensitive to pollution.',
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
        why: 'Reduces the drafts that carry outdoor dust under the door.',
      },
      {
        id: 'l-2',
        text: 'Adopt a strict "shoes-off" policy at the front entrance',
        why: 'Shoes can carry road dust and soot into the home.',
      },
      {
        id: 'l-3',
        text: 'Damp-mop hard floors instead of using dry brooms or feather dusters',
        why: 'Dry sweeping stirs settled dust back into the air you breathe.',
      },
      {
        id: 'l-4',
        text: 'Position air purifiers at least 1-2 feet away from walls and curtains',
        why: 'Leaves room for air to be drawn in from all sides.',
      },
    ],
  },
];

export const DIY_BOX_FAN_GUIDE = {
  title: 'Corsi-Rosenthal Box-Fan Air Cleaner (Low-Cost DIY)',
  summary:
    'A low-cost, open-source air cleaner design that pairs a box fan with MERV 13 (or better) furnace filters. It is not a certified medical or consumer appliance.',
  materials: [
    '1 standard 20-inch box fan (a recent model with current safety features)',
    '1 to 4 furnace filters rated MERV 13 or better (20" x 20" x 1" or 2")',
    'Duct tape or packing tape',
    'Cardboard shroud with an 18-inch circular opening',
  ],
  steps: [
    'Place the box fan so it blows air outward (away from the filters).',
    'Tape the MERV 13 filter(s) firmly to the intake side, matching the airflow arrows and sealing every seam.',
    'Tape a cardboard circular shroud to the top face of the fan to stop air short-circuiting around the edges.',
    'Run on Low or Medium speed and do not leave older fans running unattended. Follow the fan manufacturer’s safety instructions.',
  ],
  scientificNotice:
    'Independent university and agency tests have found that well-built Corsi-Rosenthal boxes can remove a large share of fine particles. Results depend on the filters used, the number of filters, fan speed and how well it is sealed.',
};
