import { JOB_LIBRARY } from '@/data/jobLibrary'
import { DEFAULT_CHECKLIST, stageMeta } from '@/lib/stages'
import { at, computeTotals, daysAgo, estimateTotals, hoursAgo, money } from '@/lib/utils'
import type {
  Asset,
  Customer,
  CustomerNotification,
  Decision,
  EstimateLine,
  InspectionItem,
  LaborEntry,
  Part,
  PartLine,
  PartOrder,
  Priority,
  Stage,
  StockMovement,
  Technician,
  WorkOrder,
} from '@/types'

export const SHOP = {
  name: 'TorqueDesk',
  tagline: 'Independent auto repair',
  addressLine1: '1420 Camshaft Avenue',
  addressLine2: 'Portland, OR 97202',
  phone: '(503) 555-0142',
  email: 'service@torquedesk.example',
  advisor: 'Owen Marsh',
  taxRate: 8.5,
  shopSuppliesRate: 6,
  laborRateDefault: 145,
}

/** The job the "Try this first" guide walks through. */
export const GUIDE_JOB_ID = 'wo_1047'

const tech = (id: string, name: string, specialty: string, hourlyRate: number, weeklyCapacity: number, color: string): Technician => ({
  id, name, specialty, hourlyRate, weeklyCapacity, color, active: true,
})

export const seedTechnicians: Technician[] = [
  tech('tech_marco', 'Marco Delgado', 'Engines and transmissions', 155, 40, '#1f5f8b'),
  tech('tech_priya', 'Priya Raman', 'Electrical and diagnostics', 165, 40, '#6b4aa0'),
  tech('tech_dee', 'Dee Okafor', 'Brakes and suspension', 145, 36, '#23704a'),
  tech('tech_sam', 'Sam Whitfield', 'Oil, tires and general service', 125, 32, '#8a5a12'),
  tech('tech_lena', 'Lena Fischer', 'Final checks and road tests', 150, 24, '#a23a5e'),
]

const part = (
  id: string, sku: string, name: string, category: string, supplier: string, location: string,
  quantityOnHand: number, reorderPoint: number, unitCost: number, unitPrice: number,
): Part => ({ id, sku, name, category, supplier, location, quantityOnHand, reorderPoint, unitCost, unitPrice })

export const seedParts: Part[] = [
  part('part_pads_f', 'BRK-1042', 'Front brake pads, ceramic', 'Brakes', 'Northline Auto Supply', 'A1-03', 14, 6, 38.5, 89),
  part('part_pads_r', 'BRK-1060', 'Rear brake pads, ceramic', 'Brakes', 'Northline Auto Supply', 'A1-04', 11, 6, 34, 79),
  part('part_rotor', 'BRK-2210', 'Front brake rotor', 'Brakes', 'Northline Auto Supply', 'A1-06', 12, 6, 54, 122),
  part('part_oil', 'FLD-0530', 'Synthetic oil 5W-30, 1 qt', 'Fluids', 'Cascade Lubricants', 'C2-01', 96, 40, 6.2, 13.5),
  part('part_oilfilter', 'FLT-3301', 'Oil filter', 'Filters', 'Northline Auto Supply', 'C1-08', 42, 15, 5.4, 16),
  part('part_airfilter', 'FLT-3410', 'Engine air filter', 'Filters', 'Northline Auto Supply', 'C1-11', 5, 8, 11.75, 32),
  part('part_cabinfilter', 'FLT-3522', 'Cabin air filter', 'Filters', 'Northline Auto Supply', 'C1-12', 13, 6, 9.5, 28),
  part('part_alternator', 'ELC-7702', 'Alternator, 140A', 'Electrical', 'Voltcore Rebuilds', 'B3-02', 0, 1, 168, 389),
  part('part_battery', 'ELC-5510', 'AGM battery, group 48', 'Electrical', 'Voltcore Rebuilds', 'B1-01', 7, 4, 124, 249),
  part('part_bulb', 'ELC-1107', 'Headlight bulb, H11', 'Electrical', 'Voltcore Rebuilds', 'B1-09', 18, 8, 7.4, 22),
  part('part_o2sensor', 'ELC-3388', 'Oxygen sensor, upstream', 'Electrical', 'Voltcore Rebuilds', 'B3-09', 6, 3, 62, 158),
  part('part_sparkplug', 'ENG-1180', 'Iridium spark plug', 'Engine', 'Northline Auto Supply', 'B2-07', 58, 24, 9.8, 24.5),
  part('part_timingkit', 'ENG-4420', 'Timing belt and water pump kit', 'Engine', 'Meridian Parts Group', 'B4-03', 2, 2, 187, 412),
  part('part_drivebelt', 'ENG-3105', 'Drive belt', 'Engine', 'Meridian Parts Group', 'B4-06', 9, 4, 19, 48),
  part('part_thermostat', 'ENG-5240', 'Thermostat housing', 'Engine', 'Meridian Parts Group', 'B4-08', 0, 1, 61, 138),
  part('part_coolant', 'FLD-8800', 'Coolant concentrate, 1 gal', 'Fluids', 'Cascade Lubricants', 'C2-05', 18, 8, 14.5, 34),
  part('part_refrigerant', 'FLD-9134', 'A/C refrigerant, 1 lb', 'Fluids', 'Cascade Lubricants', 'C2-08', 10, 6, 21, 52),
  part('part_strut', 'SUS-6120', 'Front strut assembly', 'Suspension', 'Meridian Parts Group', 'D1-02', 4, 4, 96, 219),
  part('part_tire', 'TIR-2255', 'All-season tire, 225/55R17', 'Tires', 'Westgate Tire', 'E1-01', 12, 8, 88, 164),
  part('part_wiper', 'ACC-0090', 'Wiper blade, 22 in', 'Accessories', 'Northline Auto Supply', 'E2-01', 31, 12, 7.9, 21),
]

const cust = (
  id: string, name: string, phone: string, address: string,
  preferredContact: Customer['preferredContact'], days: number, notes?: string,
): Customer => ({
  id, name, phone, address, preferredContact, notes,
  email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
  createdAt: daysAgo(days),
})

export const seedCustomers: Customer[] = [
  cust('cus_chen', 'Maya Chen', '(503) 555-0126', '3115 SE Clinton St, Portland, OR', 'sms', 410, 'Drives to Bend most weekends.'),
  cust('cus_ramirez', 'Alicia Ramirez', '(503) 555-0119', '882 SE Belmont St, Portland, OR', 'sms', 720, 'Works days, so text after 5 PM.'),
  cust('cus_okonkwo', 'Daniel Okonkwo', '(503) 555-0164', '17 NW Overton St, Portland, OR', 'email', 510),
  cust('cus_hartley', 'Grace Hartley', '(971) 555-0188', '4410 N Vancouver Ave, Portland, OR', 'sms', 340, 'Runs a shuttle business, so a van off the road is urgent.'),
  cust('cus_lindqvist', 'Ove Lindqvist', '(503) 555-0102', '2201 SE Division St, Portland, OR', 'phone', 288),
  cust('cus_bright', 'Simone Bright', '(971) 555-0143', '640 SW Alder St, Portland, OR', 'email', 152),
  cust('cus_navarro', 'Hector Navarro', '(503) 555-0177', '1300 NE Broadway, Portland, OR', 'sms', 631),
  cust('cus_rahman', 'Nadia Rahman', '(503) 555-0155', '718 NE Alberta St, Portland, OR', 'sms', 96),
  cust('cus_becker', 'Tom Becker', '(971) 555-0131', '2904 N Lombard St, Portland, OR', 'sms', 44),
  cust('cus_whitaker', 'Joan Whitaker', '(503) 555-0190', '5520 SW Vermont St, Portland, OR', 'phone', 905, 'Call rather than text. First owner of the Lexus.'),
  cust('cus_adeyemi', 'Ruth Adeyemi', '(971) 555-0117', '1822 NE Fremont St, Portland, OR', 'email', 265),
  cust('cus_kowalski', 'Paul Kowalski', '(503) 555-0138', '9036 N Willamette Blvd, Portland, OR', 'sms', 480),
  cust('cus_doyle', 'Erin Doyle', '(971) 555-0169', '407 SE 28th Ave, Portland, OR', 'sms', 77),
  cust('cus_silva', 'Andre Silva', '(503) 555-0184', '6411 SE Foster Rd, Portland, OR', 'sms', 19),
]

const car = (
  photo: string, customerId: string, year: string, make: string, model: string, color: string,
  engine: string, mileage: number, plate: string, serial: string, notes?: string,
): Asset => ({ id: `ast_${photo}`, customerId, year, make, model, color, engine, mileage, plate, serial, photo: `cars/${photo}`, notes })

export const seedAssets: Asset[] = [
  car('outback', 'cus_chen', '2019', 'Subaru', 'Outback Touring', 'White', '3.6L flat six', 71240, 'DEMO 201', '4S4BSETC1K3000201', 'Sunroof sticks. Do not open it.'),
  car('civic', 'cus_ramirez', '2018', 'Honda', 'Civic Coupe', 'Green', '1.5L turbo', 84210, 'DEMO 202', '2HGFC3B90JH000202'),
  car('tacoma', 'cus_ramirez', '2017', 'Toyota', 'Tacoma Limited', 'Red', '3.5L V6', 121880, 'DEMO 203', '3TMGZ5AN1HM000203'),
  car('f150', 'cus_okonkwo', '2019', 'Ford', 'F-150 XLT', 'Black', '2.7L V6 turbo', 62430, 'DEMO 204', '1FTEW1EP2KF000204'),
  car('sprinter', 'cus_hartley', '2020', 'Mercedes-Benz', 'Sprinter 2500', 'Black', '3.0L V6 diesel', 118500, 'DEMO 205', 'WD4PF1CD3LP000205', 'Shuttle van, in use every day.'),
  car('transit', 'cus_hartley', '2023', 'Ford', 'Transit 250', 'White', '3.5L V6', 31460, 'DEMO 206', '1FTBR1C80PK000206'),
  car('xc60', 'cus_lindqvist', '2020', 'Volvo', 'XC60 T5', 'White', '2.0L turbo', 58310, 'DEMO 207', 'YV4102RK4L1000207'),
  car('mini', 'cus_bright', '2013', 'Mini', 'Cooper Hardtop', 'Blue', '1.6L four', 92770, 'DEMO 208', 'WMWSU3C55DT000208'),
  car('rav4', 'cus_navarro', '2010', 'Toyota', 'RAV4 Limited', 'Silver', '2.5L four', 164020, 'DEMO 209', '2T3DF4DV3AW000209'),
  car('prius', 'cus_rahman', '2018', 'Toyota', 'Prius Three', 'White', '1.8L hybrid', 78900, 'DEMO 210', 'JTDKBRFU5J3000210'),
  car('golf', 'cus_becker', '2018', 'Volkswagen', 'Golf GTI', 'Dark grey', '2.0L turbo', 66350, 'DEMO 211', '3VW447AU6JM000211'),
  car('lexus', 'cus_whitaker', '2005', 'Lexus', 'RX 330', 'White', '3.3L V6', 148600, 'DEMO 212', '2T2HA31U05C000212'),
  car('crv', 'cus_adeyemi', '2012', 'Honda', 'CR-V EX-L', 'Dark red', '2.4L four', 133150, 'DEMO 213', '5J6RM4H79CL000213'),
  car('silverado', 'cus_kowalski', '2018', 'Chevrolet', 'Silverado 1500', 'White', '5.3L V8', 97480, 'DEMO 214', '1GCVKREC0JZ000214'),
  car('camry', 'cus_doyle', '2016', 'Toyota', 'Camry Hybrid', 'Black', '2.5L hybrid', 104230, 'DEMO 215', '4T1BD1FK3GU000215'),
  car('wrangler', 'cus_silva', '2016', 'Jeep', 'Wrangler Sahara', 'White', '3.6L V6', 88140, 'DEMO 216', '1C4AJWBG4GL000216'),
  car('accord', 'cus_adeyemi', '2017', 'Honda', 'Accord Sport', 'White', '2.4L four', 69980, 'DEMO 217', '1HGCR2F19HA000217'),
]

type Measure = NonNullable<InspectionItem['measure']>
type Finding = [status: InspectionItem['status'], note?: string, measure?: Measure]

const pads = (value: number, where = 'Front pads'): Measure => ({ label: where, value, whenNew: 12, unit: 'mm' })
const tread = (value: number): Measure => ({ label: 'Tread', value, whenNew: 10, unit: '/32 in' })
const volts = (value: number): Measure => ({ label: 'Under load', value, whenNew: 12.6, unit: 'V' })

interface SeedLine {
  job: string
  decision?: Decision
  done?: boolean
  why?: string
}

interface SeedJob {
  n: number
  car: string
  stage: Stage
  priority?: Priority
  title: string
  reported: string
  /** Hours since check-in. */
  age: number
  promised: [days: number, hour: number, minute?: number]
  techs: string[]
  /** Anything not listed was checked and is good; leave out entirely for "not inspected yet". */
  findings?: Record<string, Finding>
  /** Hours ago. */
  sent?: number
  viewed?: number
  answered?: number
  via?: 'phone page' | 'phone call'
  lines?: SeedLine[]
  qc?: string
  invoice?: { number: string; issued: number; paid?: number; method?: 'cash' | 'card' | 'transfer' | 'check' }
  reply?: string
  fuel?: number
  leftInside?: string
  discount?: number
}

const yes = (job: string, done = false): SeedLine => ({ job, decision: 'approved', done })
const no = (job: string, why?: string): SeedLine => ({ job, decision: 'declined', why })

const JOBS: SeedJob[] = [
  {
    n: 1049, car: 'wrangler', stage: 'intake', title: 'Steering shakes at highway speed',
    reported: 'Steering wheel shakes between 60 and 70 mph. It started after I hit a pothole last week.',
    age: 0.7, promised: [2, 16], techs: ['tech_dee'], fuel: 60, leftInside: 'Tow strap behind the seat.',
  },
  {
    n: 1048, car: 'prius', stage: 'intake', priority: 'high', title: 'Brake pedal feels soft',
    reported: 'The brake pedal goes down further than it used to. No warning lights.',
    age: 1.6, promised: [1, 17], techs: [], fuel: 35,
  },
  {
    n: 1047, car: 'outback', stage: 'diagnosis', title: 'Grinding noise when braking',
    reported: 'Loud grinding from the front when I stop, worse in the morning. I am driving to Bend this weekend.',
    age: 4, promised: [1, 16, 30], techs: ['tech_dee'], fuel: 45, leftInside: 'Garage remote on the visor.',
    findings: {
      brakes: ['fail', 'Front pads almost gone, rotors scored. Rear pads fine.', pads(2)],
      battery: ['attention', 'Failed the load test. Original battery.', volts(9.4)],
      filters: ['attention', 'Engine and cabin filters clogged.'],
      tires: ['ok', 'Even wear on all four.', tread(7)],
      codes: ['ok', 'No stored codes.'],
    },
    lines: [{ job: 'front_brakes' }, { job: 'battery' }, { job: 'air_filters' }],
  },
  {
    n: 1045, car: 'golf', stage: 'diagnosis', title: 'Engine misfire at idle',
    reported: 'Rough idle, and the check engine light flashes when I pull away.',
    age: 22, promised: [1, 12], techs: ['tech_priya'], fuel: 70,
    findings: { codes: ['fail', 'P0302, misfire on cylinder 2.'], belts: ['attention', 'Small cracks along the ribs.'], tires: ['ok', undefined, tread(6)] },
    sent: 2, viewed: 1.5, lines: [{ job: 'plugs' }, { job: 'drive_belt' }],
  },
  {
    n: 1044, car: 'lexus', stage: 'diagnosis', title: 'Timing belt due, coolant smell',
    reported: 'Sweet smell after long drives. The timing belt is due as well.',
    age: 28, promised: [3, 15], techs: ['tech_marco'], fuel: 50,
    findings: {
      belts: ['fail', 'Timing belt cracked at 148,600 miles.'], fluids: ['fail', 'Coolant weeping from the water pump.'],
      glass: ['attention', 'Wipers split and streaking.'], brakes: ['ok', undefined, pads(8)],
    },
    sent: 5, lines: [{ job: 'timing' }, { job: 'wipers' }],
  },
  {
    n: 1042, car: 'f150', stage: 'waiting_parts', priority: 'high', title: 'Battery light on, engine cut out',
    reported: 'Battery light flickers on the freeway and the truck stalled once at a light.',
    age: 50, promised: [1, 15], techs: ['tech_priya'], fuel: 70, leftInside: 'Locked toolbox in the bed.',
    findings: { battery: ['fail', 'Alternator failing. Voltage drops under load.', volts(10.8)], codes: ['attention', 'P0562, low system voltage.'] },
    sent: 30, viewed: 29, answered: 28, via: 'phone page', lines: [yes('alternator'), yes('oil')],
    reply: 'Go ahead with both please. Can you text me when the part lands?',
  },
  {
    n: 1040, car: 'mini', stage: 'waiting_parts', title: 'Overheats in traffic',
    reported: 'Temperature climbs when I sit in traffic, then drops again on the freeway.',
    age: 54, promised: [2, 12], techs: ['tech_marco'], fuel: 25,
    findings: { fluids: ['fail', 'Thermostat housing cracked, losing coolant.'], tires: ['attention', 'Replace before winter.', tread(4)] },
    sent: 46, viewed: 45, answered: 44, via: 'phone page',
    lines: [yes('thermostat'), no('tires', 'The tread is getting low. Worth replacing before winter.')],
  },
  {
    n: 1041, car: 'tacoma', stage: 'in_progress', title: 'Clunk over bumps',
    reported: 'Knocking from the front over speed bumps, and it leans more in corners.',
    age: 52, promised: [0, 17], techs: ['tech_dee'], fuel: 60,
    findings: { suspension: ['fail', 'Both front struts leaking.'], filters: ['attention', 'Engine and cabin filters dirty.'], tires: ['ok', 'Slight wear on the inner edge.', tread(7)] },
    sent: 48, viewed: 47, answered: 46, via: 'phone page', lines: [yes('struts'), yes('air_filters', true)],
  },
  {
    n: 1043, car: 'crv', stage: 'in_progress', title: 'Air conditioning blows warm',
    reported: 'The A/C was fine last month, now it only blows warm air.',
    age: 30, promised: [0, 16], techs: ['tech_priya'], fuel: 40,
    findings: { fluids: ['attention', 'A/C low on refrigerant. No leak visible yet.'], lights: ['fail', 'Left headlight out.'] },
    sent: 26, viewed: 25, answered: 25, via: 'phone call', lines: [yes('ac'), yes('bulb', true)],
  },
  {
    n: 1039, car: 'sprinter', stage: 'quality_check', priority: 'urgent', title: 'Brakes squeal, service due',
    reported: 'Brakes squeal at low speed. It needs its regular service too, and I need it back on the road fast.',
    age: 70, promised: [0, 14, 30], techs: ['tech_marco', 'tech_lena'], fuel: 30, leftInside: 'Shuttle signs in the back.',
    findings: { brakes: ['fail', 'Rotors below minimum thickness.', pads(1)], fluids: ['attention', 'Oil change overdue by 900 miles.'] },
    sent: 60, viewed: 60, answered: 59, via: 'phone page', lines: [yes('front_brakes', true), yes('rear_brakes', true), yes('oil', true)],
  },
  {
    n: 1037, car: 'xc60', stage: 'ready_pickup', title: 'Check engine light',
    reported: 'Check engine light came on two weeks ago and it is using more fuel.',
    age: 76, promised: [0, 15], techs: ['tech_priya'], fuel: 55,
    findings: { codes: ['fail', 'P0133, slow oxygen sensor.'], brakes: ['attention', 'Rear pads getting low.', pads(3, 'Rear pads')] },
    sent: 70, answered: 68, via: 'phone call', lines: [yes('o2', true), no('rear_brakes')],
    qc: 'Drove 12 miles. The code has not come back.', invoice: { number: 'INV-2046', issued: 3 },
  },
  {
    n: 1036, car: 'rav4', stage: 'ready_pickup', title: 'Slides in the rain, needs tires',
    reported: 'Slides in the rain. I think it needs tires.',
    age: 48, promised: [0, 14], techs: ['tech_sam'], fuel: 80,
    findings: { tires: ['fail', 'At the legal limit.', tread(2)] },
    sent: 44, viewed: 44, answered: 43, via: 'phone page', lines: [yes('tires', true)],
    qc: 'Balanced, no vibration at 65 mph.', invoice: { number: 'INV-2045', issued: 20, paid: 18, method: 'card' },
  },
  {
    n: 1034, car: 'silverado', stage: 'closed', title: 'Oil change and inspection', reported: 'Due for an oil change.',
    age: 120, promised: [-4, 16], techs: ['tech_sam'],
    findings: { fluids: ['attention', 'Oil due.'], brakes: ['attention', 'Rear pads getting low.', pads(3, 'Rear pads')] },
    sent: 118, answered: 117, via: 'phone call', lines: [yes('oil', true), no('rear_brakes')],
    qc: 'No leaks.', invoice: { number: 'INV-2044', issued: 100, paid: 98, method: 'card' },
  },
  {
    n: 1031, car: 'camry', stage: 'closed', title: 'Will not start in the morning', reported: 'Needs a jump start most mornings.',
    age: 196, promised: [-7, 15], techs: ['tech_priya'],
    findings: { battery: ['fail', 'Failed the load test.', volts(8.9)], glass: ['attention', 'Wipers streaking.'] },
    sent: 194, viewed: 193, answered: 193, via: 'phone page', lines: [yes('battery', true), yes('wipers', true)],
    qc: 'Started cold three times.', invoice: { number: 'INV-2042', issued: 172, paid: 171, method: 'card' },
  },
  {
    n: 1027, car: 'transit', stage: 'closed', title: '30,000 mile service', reported: 'First big service.',
    age: 380, promised: [-15, 12], techs: ['tech_sam'], findings: { filters: ['attention', 'Filters due.'] },
    sent: 379, answered: 379, via: 'phone call', lines: [yes('oil', true), yes('air_filters', true)],
    qc: 'All good.', invoice: { number: 'INV-2038', issued: 370, paid: 366, method: 'transfer' }, discount: 5,
  },
  {
    n: 1022, car: 'civic', stage: 'closed', title: 'Brakes grinding', reported: 'Grinding when I slow down.',
    age: 640, promised: [-25, 17], techs: ['tech_dee'],
    findings: { brakes: ['fail', 'Front pads worn out.', pads(1)], filters: ['attention', 'Cabin filter dirty.'] },
    sent: 636, viewed: 635, answered: 635, via: 'phone page', lines: [yes('front_brakes', true), no('air_filters')],
    qc: 'Stops straight, no noise.', invoice: { number: 'INV-2033', issued: 610, paid: 609, method: 'card' },
  },
  {
    n: 1018, car: 'accord', stage: 'closed', title: 'Headlight out, oil change', reported: 'Passenger headlight is out.',
    age: 860, promised: [-34, 15], techs: ['tech_sam'], findings: { lights: ['fail', 'Right headlight out.'] },
    sent: 858, answered: 858, via: 'phone call', lines: [yes('bulb', true), yes('oil', true)],
    qc: 'Both headlights aimed.', invoice: { number: 'INV-2029', issued: 840, paid: 840, method: 'cash' },
  },
]

const STAGE_PATH: Stage[] = ['intake', 'diagnosis', 'waiting_parts', 'in_progress', 'quality_check', 'ready_pickup', 'closed']
const ago = (h: number | undefined) => (h === undefined ? undefined : hoursAgo(h))

function buildHistory(j: SeedJob, waited: boolean): WorkOrder['history'] {
  const path = STAGE_PATH.slice(0, STAGE_PATH.indexOf(j.stage) + 1).filter((s) => s !== 'waiting_parts' || waited)
  const last = j.invoice?.paid ?? j.invoice?.issued ?? j.answered ?? j.age * 0.6
  const step = path.length > 1 ? (j.age - last) / (path.length - 1) : 0
  return path.map((to, i) => ({
    id: `wo_${j.n}_h${i}`,
    from: i === 0 ? null : path[i - 1]!,
    to,
    at: hoursAgo(j.age - step * i),
    by: SHOP.advisor,
  }))
}

export function buildSeedWorkOrders(): { workOrders: WorkOrder[]; movements: StockMovement[] } {
  const movements: StockMovement[] = []
  const partById = new Map(seedParts.map((p) => [p.id, p]))
  const library = new Map(JOB_LIBRARY.map((l) => [l.id, l]))

  const workOrders = JOBS.map((j): WorkOrder => {
    const id = `wo_${j.n}`
    const number = `WO-${j.n}`
    const asset = seedAssets.find((a) => a.id === `ast_${j.car}`)!
    const customer = seedCustomers.find((c) => c.id === asset.customerId)!
    const lead = seedTechnicians.find((t) => t.id === j.techs[0])
    const answeredAt = ago(j.answered)

    const partLines: PartLine[] = []
    const partOrders: PartOrder[] = []
    const laborEntries: LaborEntry[] = []

    const lines = (j.lines ?? []).map((l, i): EstimateLine => {
      const lib = library.get(l.job)!
      const line: EstimateLine = {
        id: `${id}_l${i}`,
        title: lib.title,
        why: l.why ?? lib.why,
        findingKey: lib.findingKey,
        severity: lib.severity,
        laborHours: lib.laborHours,
        laborRate: lead?.hourlyRate ?? SHOP.laborRateDefault,
        parts: lib.parts.map((p) => ({ ...p, unitPrice: partById.get(p.partId)!.unitPrice })),
        decision: l.decision ?? 'pending',
        decidedAt: l.decision ? answeredAt : undefined,
        done: l.done,
      }
      if (l.decision !== 'approved' || !answeredAt) return line

      laborEntries.push({
        id: `${id}_lb${i}`, technicianId: lead?.id ?? '', description: line.title, hours: line.laborHours,
        rate: line.laborRate, date: answeredAt, billable: true, estimateLineId: line.id,
      })
      line.parts.forEach((p, k) => {
        const item = partById.get(p.partId)!
        const base = {
          partId: item.id, sku: item.sku, name: item.name, quantity: p.quantity, unitPrice: p.unitPrice, unitCost: item.unitCost,
        }
        if (item.quantityOnHand === 0) {
          partOrders.push({ id: `${id}_po${i}${k}`, ...base, orderedAt: answeredAt, expectedAt: at(0, 15) })
          return
        }
        partLines.push({ id: `${id}_pl${i}${k}`, ...base, allocatedAt: answeredAt })
        movements.push({
          id: `${id}_mv${i}${k}`, partId: item.id, delta: -p.quantity, reason: 'allocation', workOrderId: id, at: answeredAt, note: `Used on ${number}`,
        })
      })
      return line
    })

    const history = buildHistory(j, partOrders.length > 0)
    const channel = customer.preferredContact === 'email' ? 'email' : 'sms'
    const note = (key: string, body: string, sentAt: string, extra: Partial<CustomerNotification> = {}): CustomerNotification => ({
      id: `${id}_n_${key}`,
      channel,
      to: channel === 'email' ? customer.email : customer.phone,
      subject: `${asset.make} ${asset.model}`,
      body,
      sentAt,
      automatic: true,
      ...extra,
    })
    const notifications = history
      .filter((h) => stageMeta(h.to).milestone)
      .map((h) => note(h.to, stageMeta(h.to).customerBody, h.at, { milestone: h.to }))

    const rates = { taxRate: SHOP.taxRate, discount: j.discount ?? 0, shopSuppliesRate: SHOP.shopSuppliesRate }
    if (j.sent !== undefined) {
      const total = money(estimateTotals(lines, rates).total)
      notifications.push(
        note('est', `Hi ${customer.name.split(' ')[0]}, your estimate for the ${asset.make} is ready: ${total}. Open it to choose what you want done.`, hoursAgo(j.sent), { automatic: false }),
      )
    }
    if (j.reply && answeredAt) notifications.push(note('reply', j.reply, answeredAt, { automatic: false, direction: 'in' }))
    notifications.sort((a, b) => a.sentAt.localeCompare(b.sentAt))

    const wo: WorkOrder = {
      id,
      number,
      customerId: customer.id,
      assetId: asset.id,
      stage: j.stage,
      priority: j.priority ?? 'normal',
      title: j.title,
      diagnosis: '',
      createdAt: hoursAgo(j.age),
      updatedAt: history[history.length - 1]!.at,
      promisedAt: at(...j.promised),
      closedAt: j.stage === 'closed' ? history[history.length - 1]!.at : undefined,
      intake: {
        mileage: asset.mileage,
        fuelLevel: j.fuel ?? 50,
        reportedIssues: j.reported,
        inspectionNotes: '',
        itemsLeftWithUnit: j.leftInside ?? '',
        checklist: DEFAULT_CHECKLIST.map((c) => {
          const f = j.findings?.[c.key]
          return { ...c, status: f?.[0] ?? (j.findings ? 'ok' : 'na'), note: f?.[1], measure: f?.[2] }
        }),
        photos: [],
        receivedBy: SHOP.advisor,
        receivedAt: hoursAgo(j.age),
      },
      assignedTechIds: j.techs,
      estimatedHours: lines.reduce((s, l) => s + l.laborHours, 0),
      estimate: {
        status: answeredAt ? 'answered' : j.sent !== undefined ? 'sent' : 'draft',
        lines,
        sentAt: ago(j.sent),
        viewedAt: ago(j.viewed),
        answeredAt,
        answeredVia: j.via,
      },
      laborEntries,
      partLines,
      partOrders,
      history,
      notifications,
      qualityCheck: j.qc
        ? { passed: true, checkedBy: 'Lena Fischer', checkedAt: hoursAgo((j.invoice?.issued ?? 1) + 0.5), notes: j.qc }
        : undefined,
      ...rates,
      portalToken: `td${j.n}`,
    }
    if (j.invoice) {
      const paid = j.invoice.paid !== undefined
      wo.invoice = {
        number: j.invoice.number,
        issuedAt: hoursAgo(j.invoice.issued),
        status: paid ? 'paid' : 'sent',
        paidAt: ago(j.invoice.paid),
        paymentMethod: j.invoice.method,
        amountPaid: paid ? computeTotals(wo).total : 0,
      }
    }
    return wo
  })

  movements.sort((a, b) => b.at.localeCompare(a.at))
  return { workOrders, movements }
}
