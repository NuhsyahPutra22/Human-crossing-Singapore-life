/** The parts of the island you can visit, and what each is like for business. All places are invented. */
export type DistrictId = 'cempaka' | 'angsa' | 'orchard'
export type AreaId = 'town' | 'city' | 'track' | DistrictId
export interface Act { id: string; name: string; kind: 'timing' | 'memory'; hint: string; cta?: string; rounds: number; cost: number; fun: number; calm: number; skill: 'creativity' | 'knowledge' | 'fitness' | 'social' | 'cooking'; done: string }
export interface District { id: DistrictId; name: string; note: string; color: string; half: [number, number]; ride: string; host: [string, string]; at: Record<string, [number, number]>; units: [number, number][]; acts: Act[] }
export const DISTRICTS: District[] = [
  { id: 'cempaka', name: 'Lorong Cempaka', note: 'Old shophouses, lanterns and the night market', color: '#d9476b', half: [33, 18], ride: 'Take the MRT', host: ['Uncle Rahim', 'songkok'],
    at: { mrt: [-26, 7.6], taxi: [30, 7.6], pitch: [12, 5.6], host: [7.6, 4.8], batik: [-19.5, -6.8], museum: [19.5, -6.8], cart: [-10, 5.8] }, units: [[-6.5, -6.8], [0, -6.8], [6.5, -6.8]],
    acts: [{ id: 'batik', name: 'Batik painting', kind: 'memory', hint: 'Match the patterns', rounds: 6, cost: 12, fun: 16, calm: 14, skill: 'creativity', done: 'Your batik is drying in the sun' }, { id: 'museum', name: 'Shophouse museum', kind: 'memory', hint: 'Pair each old object with its use', rounds: 6, cost: 5, fun: 10, calm: 8, skill: 'knowledge', done: 'You could give the tour yourself now' }] },
  { id: 'angsa', name: 'Pulau Angsa', note: 'A quiet island of kampung houses and mangroves', color: '#1f8f86', half: [31, 17], ride: 'Take the ferry', host: ['Aunty Lat', 'bun'],
    at: { mrt: [-26, 12.6], taxi: [-20, 12.6], pitch: [4, 5.6], host: [-0.4, 4.8], kayak: [21, 13.6], birds: [25, -4.4], camp: [-20, -6.4], cart: [11.5, 5.8] }, units: [[-6, -6.6], [2, -6.6], [10, -6.6]],
    acts: [{ id: 'kayak', name: 'Kayak the mangroves', kind: 'timing', hint: 'Paddle on the beat', cta: 'Paddle', rounds: 6, cost: 15, fun: 24, calm: 18, skill: 'fitness', done: 'A heron watched you the whole way' }, { id: 'birds', name: 'Spot birds from the tower', kind: 'memory', hint: 'Find the matching pairs', rounds: 6, cost: 0, fun: 12, calm: 18, skill: 'knowledge', done: 'Three hornbills in one morning' }, { id: 'camp', name: 'Toast marshmallows', kind: 'timing', hint: 'Golden, not burnt', cta: 'Turn', rounds: 4, cost: 6, fun: 20, calm: 20, skill: 'cooking', done: 'Golden outside, lava inside' }] },
  { id: 'orchard', name: 'Sky Garden', note: 'Giant flower towers, a hedge maze and smart shops', color: '#7a62e0', half: [33, 20], ride: 'Take the MRT', host: ['Ms Devi', 'curly'],
    at: { mrt: [-27, 12.6], taxi: [31, 12.6], pitch: [0, 8.2], host: [-4.4, 7.4], skate: [-27, -5], stars: [2.4, -11.2], maze: [16.05, -4.35], gate: [18.35, 5.4], cart: [8.4, 9.6] }, units: [[-19, -5.8], [-12.500, -5.8], [-6, -5.8]],
    acts: [{ id: 'skate', name: 'Skate the bowl', kind: 'timing', hint: 'Push at the right moment', cta: 'Push', rounds: 6, cost: 0, fun: 26, calm: 8, skill: 'fitness', done: 'You landed it. Mostly' }, { id: 'stars', name: 'Look through the telescope', kind: 'memory', hint: 'Match the constellations', rounds: 6, cost: 4, fun: 14, calm: 16, skill: 'knowledge', done: 'Saturn really does have rings' }] },
]
export const districtOf = (id: string) => DISTRICTS.find(d => d.id === id)
/** How each kind of business does in each place, and what rent costs there. */
export const SITES: { id: string; name: string; rent: number; food: number; shop: number; office: number; units: number }[] = [
  { id: 'town', name: 'Rintis', rent: 1, food: 1, shop: 1, office: 1, units: 4 }, { id: 'cempaka', name: 'Lorong Cempaka', rent: 1.15, food: 1.28, shop: 1.1, office: 0.85, units: 3 }, { id: 'angsa', name: 'Pulau Angsa', rent: 0.65, food: 0.95, shop: 0.85, office: 0.7, units: 3 }, { id: 'orchard', name: 'Sky Garden', rent: 1.35, food: 1.1, shop: 1.36, office: 1.25, units: 3 },
]
export const site = (id: string) => SITES.find(s => s.id === id) ?? SITES[0]
