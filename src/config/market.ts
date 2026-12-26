/** Community market. Goods you make or buy, and what each district likes. Invented prices for play. */
export interface Make { id: string; name: string; cost: number; minutes: number; batch: number; price: number; skill: 'cooking' | 'creativity' | 'knowledge' | 'fitness'; need: number; loves: string; cool: string; color: string }
export const MAKES: Make[] = [
  { id: 'kueh', name: 'Kueh lapis', cost: 6, minutes: 60, batch: 6, price: 4, skill: 'cooking', need: 0, loves: 'cempaka', cool: 'angsa', color: '#e0558f' },
  { id: 'candle', name: 'Pandan candle', cost: 9, minutes: 50, batch: 4, price: 8, skill: 'creativity', need: 0, loves: 'orchard', cool: 'cempaka', color: '#4cc38a' },
  { id: 'sambal', name: 'Jar of sambal', cost: 10, minutes: 70, batch: 4, price: 9, skill: 'cooking', need: 15, loves: 'angsa', cool: 'orchard', color: '#d8322c' },
  { id: 'plush', name: 'Knitted otter', cost: 14, minutes: 90, batch: 3, price: 18, skill: 'creativity', need: 20, loves: 'angsa', cool: 'cempaka', color: '#8a6248' },
  { id: 'tarts', name: 'Pineapple tarts', cost: 16, minutes: 90, batch: 5, price: 13, skill: 'cooking', need: 35, loves: 'cempaka', cool: 'angsa', color: '#e0a800' },
  { id: 'radio', name: 'Restored radio', cost: 30, minutes: 120, batch: 1, price: 85, skill: 'knowledge', need: 45, loves: 'cempaka', cool: 'orchard', color: '#5a4a42' },
  { id: 'batik', name: 'Batik tote', cost: 24, minutes: 110, batch: 3, price: 29, skill: 'creativity', need: 45, loves: 'orchard', cool: 'angsa', color: '#3f6fb0' },
  { id: 'chest', name: 'Little wooden chest', cost: 38, minutes: 150, batch: 1, price: 125, skill: 'creativity', need: 65, loves: 'orchard', cool: 'cempaka', color: '#a5694b' },
]
export const makeOf = (id: string) => MAKES.find(m => m.id === id)!
export const MARKET = { minAge: 10, pitch: 10, hours: 120, loved: 1.4, cool: 0.72, swing: 0.22, sellers: 5, footfall: 15 }
export const SELLERS = ['Mdm Chua', 'Pak Salleh', 'Priya', 'Old Mr Lim', 'Fiona', 'Cikgu Aini', 'Ravi', 'Auntie Rose']
