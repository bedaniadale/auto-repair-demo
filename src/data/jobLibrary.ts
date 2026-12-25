import type { EstimateLine } from '@/types'

/** Ready-made jobs the front desk can drop into an estimate. */
export interface LibraryJob {
  id: string
  title: string
  why: string
  findingKey: string
  severity: EstimateLine['severity']
  laborHours: number
  parts: { partId: string; quantity: number }[]
}

export const JOB_LIBRARY: LibraryJob[] = [
  {
    id: 'front_brakes',
    title: 'Front brake pads and rotors',
    why: 'The front pads are almost worn through and the rotors are scored. Stopping takes longer until these are replaced.',
    findingKey: 'brakes',
    severity: 'now',
    laborHours: 2.4,
    parts: [
      { partId: 'part_pads_f', quantity: 1 },
      { partId: 'part_rotor', quantity: 2 },
    ],
  },
  {
    id: 'rear_brakes',
    title: 'Rear brake pads',
    why: 'The rear pads have about 3 mm left. They will need replacing within the next few thousand miles.',
    findingKey: 'brakes',
    severity: 'soon',
    laborHours: 1.2,
    parts: [{ partId: 'part_pads_r', quantity: 1 }],
  },
  {
    id: 'battery',
    title: 'Replace battery',
    why: 'The battery failed its load test. It may leave you stranded on a cold morning.',
    findingKey: 'battery',
    severity: 'soon',
    laborHours: 0.4,
    parts: [{ partId: 'part_battery', quantity: 1 }],
  },
  {
    id: 'alternator',
    title: 'Replace alternator',
    why: 'The alternator is not keeping the battery charged, which is what makes the engine cut out.',
    findingKey: 'battery',
    severity: 'now',
    laborHours: 1.8,
    parts: [{ partId: 'part_alternator', quantity: 1 }],
  },
  {
    id: 'air_filters',
    title: 'Engine and cabin air filters',
    why: 'Both filters are clogged. New ones help fuel economy and clear up the air inside the car.',
    findingKey: 'filters',
    severity: 'soon',
    laborHours: 0.3,
    parts: [
      { partId: 'part_airfilter', quantity: 1 },
      { partId: 'part_cabinfilter', quantity: 1 },
    ],
  },
  {
    id: 'oil',
    title: 'Oil and filter change',
    why: 'You are due for an oil change based on your mileage.',
    findingKey: 'fluids',
    severity: 'routine',
    laborHours: 0.5,
    parts: [
      { partId: 'part_oil', quantity: 5 },
      { partId: 'part_oilfilter', quantity: 1 },
    ],
  },
  {
    id: 'struts',
    title: 'Front struts and wheel alignment',
    why: 'Both front struts are leaking, which causes the knock over bumps and wears your tires unevenly.',
    findingKey: 'suspension',
    severity: 'now',
    laborHours: 4.2,
    parts: [{ partId: 'part_strut', quantity: 2 }],
  },
  {
    id: 'timing',
    title: 'Timing belt, water pump and coolant',
    why: 'The timing belt is cracked and the water pump is weeping. If the belt breaks it can ruin the engine.',
    findingKey: 'belts',
    severity: 'now',
    laborHours: 6.5,
    parts: [
      { partId: 'part_timingkit', quantity: 1 },
      { partId: 'part_coolant', quantity: 3 },
    ],
  },
  {
    id: 'drive_belt',
    title: 'Drive belt',
    why: 'The drive belt is cracked along its ribs. It runs the alternator and power steering.',
    findingKey: 'belts',
    severity: 'soon',
    laborHours: 0.7,
    parts: [{ partId: 'part_drivebelt', quantity: 1 }],
  },
  {
    id: 'plugs',
    title: 'Spark plugs',
    why: 'Worn plugs are causing the misfire. New ones smooth out the idle and save fuel.',
    findingKey: 'codes',
    severity: 'now',
    laborHours: 1.1,
    parts: [{ partId: 'part_sparkplug', quantity: 4 }],
  },
  {
    id: 'o2',
    title: 'Oxygen sensor',
    why: 'This sensor is reading slowly, which turned on the check engine light and wastes fuel.',
    findingKey: 'codes',
    severity: 'now',
    laborHours: 0.9,
    parts: [{ partId: 'part_o2sensor', quantity: 1 }],
  },
  {
    id: 'tires',
    title: 'Four new tires, fitted and balanced',
    why: 'The tread is below the safe limit, so grip in the rain is poor.',
    findingKey: 'tires',
    severity: 'now',
    laborHours: 1.5,
    parts: [{ partId: 'part_tire', quantity: 4 }],
  },
  {
    id: 'thermostat',
    title: 'Thermostat housing and coolant',
    why: 'The housing is cracked and leaking coolant, so the engine runs hot in traffic.',
    findingKey: 'fluids',
    severity: 'now',
    laborHours: 2.1,
    parts: [
      { partId: 'part_thermostat', quantity: 1 },
      { partId: 'part_coolant', quantity: 1 },
    ],
  },
  {
    id: 'ac',
    title: 'Air conditioning leak test and recharge',
    why: 'The system is low on refrigerant, so it blows warm. We find the leak and refill it.',
    findingKey: 'fluids',
    severity: 'soon',
    laborHours: 1.6,
    parts: [{ partId: 'part_refrigerant', quantity: 2 }],
  },
  {
    id: 'wipers',
    title: 'Wiper blades',
    why: 'The blades are split and leave streaks across the windshield.',
    findingKey: 'glass',
    severity: 'soon',
    laborHours: 0.1,
    parts: [{ partId: 'part_wiper', quantity: 2 }],
  },
  {
    id: 'bulb',
    title: 'Headlight bulbs',
    why: 'One headlight is out. We replace both so they match.',
    findingKey: 'lights',
    severity: 'now',
    laborHours: 0.4,
    parts: [{ partId: 'part_bulb', quantity: 2 }],
  },
]
