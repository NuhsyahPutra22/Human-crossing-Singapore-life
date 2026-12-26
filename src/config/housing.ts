/**
 * HOUSING RULES FOR THE SIMULATION. Modelled loosely on Singapore's 2026 rules, simplified, and all editable here.
 * Not official guidance: real eligibility, grants, duties and prices differ and change.
 */
export type HomeClass = 'rent' | 'hdb' | 'condo' | 'landed'
export interface HomeType { id: string; name: string; cls: HomeClass; w: number; d: number; beds: number; floors: number; bto?: number; price: number; land?: number; rent: number; upkeep: number; note: string }
const t = (id: string, name: string, cls: HomeClass, w: number, d: number, beds: number, floors: number, price: number, rent: number, upkeep: number, note: string, x: Partial<HomeType> = {}): HomeType => ({ id, name, cls, w, d, beds, floors, price, rent, upkeep, note, ...x })
export const HOME_TYPES: HomeType[] = [
  t('room', 'Rental room', 'rent', 7, 5, 0, 1, 0, 850, 0, 'One room of your own, no commitment'),
  t('publicrent', 'Public rental flat', 'rent', 8, 6, 1, 1, 0, 190, 0, 'Low rent for low-income households'),
  t('marketrent', 'Rental HDB flat', 'rent', 10, 8, 2, 1, 0, 2600, 0, 'Rent a whole flat at market price'),
  t('2room', '2-room flat', 'hdb', 8, 6, 1, 1, 340000, 1700, 38, 'Compact and easy to look after', { bto: 160000 }),
  t('3room', '3-room flat', 'hdb', 10, 8, 2, 1, 440000, 2500, 55, 'Two bedrooms', { bto: 260000 }),
  t('4room', '4-room flat', 'hdb', 12, 9, 3, 1, 620000, 3100, 70, 'Three bedrooms, the classic family flat', { bto: 380000 }),
  t('5room', '5-room flat', 'hdb', 14, 9, 3, 1, 750000, 3500, 85, 'Bigger living room', { bto: 510000 }),
  t('exec', 'Executive flat', 'hdb', 15, 10, 3, 1, 900000, 3800, 95, 'The roomiest flats, resale only'),
  t('condo', 'Condominium', 'condo', 13, 8, 2, 1, 1650000, 4600, 420, 'Pool and gym downstairs'),
  t('terrace', 'Terrace house', 'landed', 10, 14, 3, 2, 3300000, 6200, 160, 'Narrow plot, neighbours on both sides', { land: 2500000 }),
  t('semi', 'Semi-detached house', 'landed', 14, 16, 3, 2, 4900000, 8200, 220, 'Garden down one side', { land: 3700000 }),
  t('bungalow', 'Bungalow', 'landed', 18, 20, 4, 2, 9800000, 14500, 380, 'Garden all round', { land: 7600000 }),
  t('luxury', 'Luxury landed property', 'landed', 24, 22, 5, 3, 24000000, 32000, 900, 'Three floors and room for everything', { land: 18500000 }),
]
export const homeType = (id: string) => HOME_TYPES.find(x => x.id === id)!
export const HOUSING = {
  edition: 'Housing rules 2026 (simplified)',
  age: { adult: 21, single: 35, room: 18 },
  incomeCeiling: { family: 16000, single: 8000, publicRent: 2000 },
  singleBto: ['2room'],
  bto: { fee: 10, ballotChance: 0.42, retryBonus: 0.2, waitMonths: [36, 48] as [number, number], bookingFee: 1000 },
  grants: { enhanced: { family: [120000, 9000], single: [60000, 4500] }, resale: { family: [80000, 50000], single: [40000, 25000] }, nearParents: { family: 20000, single: 10000 } },
  loan: { ltv: 0.75, hdbRate: 0.026, bankRate: 0.031, minCash: 0.05, maxYears: 25, endAge: 65, msr: 0.3, tdsr: 0.55 },
  mopMonths: 60,
  // [slice size, rate] for buyer's stamp duty
  stampDuty: [[180000, 0.01], [180000, 0.02], [640000, 0.03], [500000, 0.04], [1500000, 0.05], [Infinity, 0.06]] as [number, number][],
  extraDuty: { citizen: [0, 0.2, 0.3], pr: [0.05, 0.3, 0.35], foreign: [0.6, 0.6, 0.6] },
  tax: { ownRate: 0.0012, letRate: 0.004 },
  agentFee: 0.02, growth: 0.021, modeCost: { cozy: 0.55, realistic: 1, challenge: 1, sandbox: 0 },
  loanClearedOnDeath: true,
}
/** Simplified planning rules for landed plots: cells of clear space at the edges, share of the plot covered, floors. */
export const PLANNING: Record<string, { setback: number; cover: number; floors: number }> = { terrace: { setback: 1, cover: 0.68, floors: 3 }, semi: { setback: 1, cover: 0.6, floors: 3 }, bungalow: { setback: 2, cover: 0.5, floors: 3 }, luxury: { setback: 2, cover: 0.5, floors: 3 } }
export const CONTRACTORS = [
  { id: 'huat', name: 'Ah Huat and Sons', note: 'Cheapest, but slower, and the finish can be rough', price: 0.86, time: 1.4, quality: 62 },
  { id: 'rintis', name: 'Rintis Builders', note: 'Fair price, usually on time', price: 1, time: 1, quality: 80 },
  { id: 'kapur', name: 'Studio Kapur', note: 'Dearer, quick and beautifully finished', price: 1.28, time: 0.75, quality: 97 },
]
export const BUILD_COST = { wall: 420, door: 650, window: 780, floor: 170, paint: 28, structure: 1500, roof: 240, demolish: 90, permit: 1800, permitMonths: 2, perMonthLanded: 90000, perMonthFlat: 15000 }
export interface Finish { id: string; name: string; color: string; alt: string; outdoor?: boolean }
export const FINISHES: Finish[] = [
  { id: 'wood', name: 'Timber', color: '#dcae7c', alt: '#d2a26e' }, { id: 'tile', name: 'White tile', color: '#eef2f4', alt: '#e2e8ec' }, { id: 'terrazzo', name: 'Terrazzo', color: '#e9ddd2', alt: '#dfd0c4' }, { id: 'heritage', name: 'Heritage tile', color: '#7fc0b8', alt: '#f4e3b8' }, { id: 'carpet', name: 'Carpet', color: '#9fb4d8', alt: '#97acd1' }, { id: 'dark', name: 'Dark oak', color: '#8a6248', alt: '#7f583f' },
  { id: 'patio', name: 'Patio', color: '#d9cbb8', alt: '#cdbda8', outdoor: true }, { id: 'deck', name: 'Deck', color: '#b9824f', alt: '#ad7745', outdoor: true },
]
export const PAINTS = ['#fff3e0', '#ffffff', '#ffd9cc', '#ffe08a', '#c9ecd4', '#bfe3f5', '#d9d2f7', '#f7c6dc', '#7fb6a8', '#4b6fb0']
export const ROOFS = { styles: [['flat', 'Flat'], ['gable', 'Gable'], ['hip', 'Hip']] as ['flat' | 'gable' | 'hip', string][], colors: ['#d9694a', '#8a4b3c', '#4b6fb0', '#3f8f74', '#6b7385', '#ffffff'] }
export interface Fixture { id: string; name: string; w: number; d: number; cost: number; where: 'in' | 'out'; flat?: boolean; joy?: number }
export const FIXTURES: Fixture[] = [
  { id: 'bed', name: 'Bed', w: 1, d: 2, cost: 900, where: 'in', flat: true }, { id: 'kitchen', name: 'Kitchen', w: 2, d: 1, cost: 6500, where: 'in', flat: true, joy: 3 }, { id: 'bath', name: 'Bathroom set', w: 1, d: 2, cost: 5200, where: 'in', flat: true, joy: 2 },
  { id: 'sofa', name: 'Sofa and TV', w: 2, d: 3, cost: 2400, where: 'in', flat: true, joy: 4 }, { id: 'dining', name: 'Dining table', w: 2, d: 2, cost: 1100, where: 'in', flat: true, joy: 2 }, { id: 'desk', name: 'Home office', w: 2, d: 1, cost: 1300, where: 'in', flat: true, joy: 2 }, { id: 'play', name: 'Playroom set', w: 2, d: 2, cost: 1500, where: 'in', flat: true, joy: 3 }, { id: 'wardrobe', name: 'Wardrobe', w: 1, d: 1, cost: 800, where: 'in', flat: true },
  { id: 'stairs', name: 'Stairs', w: 1, d: 3, cost: 9000, where: 'in' },
  { id: 'pool', name: 'Swimming pool', w: 3, d: 5, cost: 68000, where: 'out', joy: 10 }, { id: 'garage', name: 'Garage', w: 3, d: 4, cost: 32000, where: 'out', joy: 3 }, { id: 'beds', name: 'Vegetable bed', w: 2, d: 1, cost: 600, where: 'out', joy: 3 }, { id: 'tree', name: 'Frangipani tree', w: 1, d: 1, cost: 450, where: 'out', joy: 2 }, { id: 'hedge', name: 'Hedge', w: 1, d: 1, cost: 120, where: 'out', joy: 1 }, { id: 'pond', name: 'Koi pond', w: 2, d: 2, cost: 7800, where: 'out', joy: 6 },
]
