/** Holidays. Prices are simple game figures. Every place has five photo spots to find on foot. */
export type TripId = 'beach' | 'hills' | 'snow' | 'bosphorus'
export interface Trip { id: TripId; name: string; place: string; note: string; cost: number; leave: number; color: string; sky: string; spots: [string, number, number][] }
export const TRIPS: Trip[] = [
  { id: 'beach', name: 'Beach weekend', place: 'Bintan', note: 'A short ferry, a long nap', cost: 220, leave: 1, color: '#19a7a0', sky: '#9fe4f7', spots: [['Sandcastle', -11, 7], ['Fishing boat', 14, 9.5], ['Hammock palms', -14, -8], ['Beach hut', 6, -9], ['Lighthouse', 17, -3]] },
  { id: 'hills', name: 'Tea hills', place: 'Cameron Highlands', note: 'Cool air and warm scones', cost: 380, leave: 2, color: '#3f9e54', sky: '#c9ecf0', spots: [['Tea terraces', -13, -7], ['Strawberry patch', 12, 8], ['Tea house', 8, -8.6], ['Lookout deck', -13, 9], ['Windmill', 18, -1]] },
  { id: 'snow', name: 'Snow village', place: 'Hokkaido', note: 'Your first snowball fight', cost: 1500, leave: 5, color: '#5a86d6', sky: '#d5e6f7', spots: [['Snowman', -8, 7], ['Ice lanterns', 11, 7], ['Hot spring', -14, -7], ['Cabin', 6, -9], ['Frozen pond', 17, -4]] },
  { id: 'bosphorus', name: 'Tulip season', place: 'Istanbul', note: 'Tulips, ferries and tea in small glasses', cost: 1900, leave: 6, color: '#d9476b', sky: '#bfe3f5', spots: [['Tulip garden', -9, 7], ['Ferry pier', 15, 9.5], ['Lantern bazaar', -14, -8], ['Stone tower', 16, -6], ['Tea terrace', 3, -9]] },
]
export const TRAVEL = { half: [22, 15] as [number, number], minAge: 18, familyMax: 5, childRate: 0.6, stars: 5, allBonus: 25 }
export const tripOf = (id: string) => TRIPS.find(t => t.id === id)!
