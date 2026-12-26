/** BUSINESS RULES. Invented, simplified numbers for play. `customers` and `ticket` are per outlet per month at full popularity. */
export type BizKind = 'food' | 'shop' | 'office' | 'home'
export interface BizType { id: string; name: string; kind: BizKind; setup: number; rent: number; licence: number; customers: number; ticket: number; goods: number; capacity: number; mini: string; staff: string; wage: number; skill: 'cooking' | 'social' | 'knowledge' | 'creativity' | 'fitness'; note: string; spoil?: number; growth?: number }
const b = (id: string, name: string, kind: BizKind, setup: number, rent: number, licence: number, customers: number, ticket: number, goods: number, capacity: number, mini: string, staff: string, wage: number, skill: BizType['skill'], note: string, x: Partial<BizType> = {}): BizType => ({ id, name, kind, setup, rent, licence, customers, ticket, goods, capacity, mini, staff, wage, skill, note, ...x })
export const BIZ: BizType[] = [
  b('flea', 'Flea market booth', 'home', 400, 120, 30, 130, 14, 0.4, 320, 'change', 'Booth helper', 700, 'social', 'Cheap to start. Weekends at the plaza'),
  b('shopper', 'Personal shopping service', 'home', 300, 0, 30, 62, 38, 0.1, 90, 'team', 'Shopper', 1500, 'social', 'You shop so others do not have to'),
  b('online', 'Online shop', 'home', 1500, 0, 30, 190, 32, 0.52, 320, 'kit', 'Packer', 1700, 'creativity', 'Pack orders from your living room'),
  b('agency', 'Digital marketing agency', 'home', 3000, 0, 60, 7, 1450, 0.12, 5, 'figures', 'Executive', 3300, 'creativity', 'A few big clients, lots of deadlines'),
  b('itserv', 'IT services company', 'home', 4000, 0, 60, 22, 400, 0.14, 15, 'ticket', 'Technician', 3000, 'knowledge', 'Keep other people’s laptops alive'),
  b('hawker', 'Hawker stall', 'food', 18000, 1700, 320, 2600, 5, 0.38, 1700, 'order', 'Stall helper', 1900, 'cooking', 'Long hours, loyal regulars', { spoil: 0.3 }),
  b('cafe', 'Café', 'food', 58000, 5000, 420, 2150, 13, 0.36, 1050, 'order', 'Barista', 2200, 'cooking', 'Coffee, cake and a place to sit', { spoil: 0.3 }),
  b('kopitiam', 'Coffee shop', 'food', 120000, 9000, 600, 8600, 5.5, 0.41, 2200, 'order', 'Crew', 2000, 'cooking', 'Big, busy and open early', { spoil: 0.25 }),
  b('restaurant', 'Restaurant', 'food', 160000, 11000, 900, 1900, 30, 0.37, 480, 'order', 'Cook', 2700, 'cooking', 'High takings, high costs', { spoil: 0.35 }),
  b('boutique', 'Clothing boutique', 'shop', 45000, 4700, 60, 620, 42, 0.45, 430, 'change', 'Stylist', 2200, 'creativity', 'Taste matters as much as price'),
  b('retail', 'Retail shop', 'shop', 40000, 4200, 60, 3400, 9, 0.6, 2300, 'change', 'Cashier', 2000, 'social', 'Thin margins, steady footfall'),
  b('photo', 'Photography studio', 'office', 14000, 1900, 60, 17, 470, 0.12, 14, 'photo', 'Photographer', 2700, 'creativity', 'Weddings, babies and passport photos'),
  b('tuition', 'Tuition centre', 'office', 25000, 3200, 240, 72, 185, 0.05, 45, 'teach', 'Tutor', 3000, 'knowledge', 'Results bring referrals'),
  b('propman', 'Property management company', 'office', 9000, 1500, 200, 15, 580, 0.06, 12, 'homes', 'Manager', 3000, 'social', 'Look after other people’s homes'),
  b('logistics', 'Logistics company', 'office', 70000, 4300, 200, 1550, 14, 0.3, 620, 'route', 'Driver', 2400, 'knowledge', 'Routes, vans and early mornings'),
  b('startup', 'Technology startup', 'office', 30000, 2500, 60, 95, 130, 0.18, 130, 'bugs', 'Developer', 4600, 'knowledge', 'Slow start. Can grow much bigger', { growth: 0.022 }),
]
export const bizType = (id: string) => BIZ.find(x => x.id === id)!
export const COMPANY = { minAge: 18, registration: 115, maxBusinesses: 4, maxOutlets: 5, expansion: 0.75, taxRate: 0.17, taxFree: 20000, employerCpf: 0.17, utilities: 0.035, saleMonths: 14, warnMonths: 3, foodWait: 1 }
export const SUPPLIERS = [{ id: 'budget', name: 'Kilat Wholesale', price: 0.88, quality: 52, late: 0.12, note: 'Cheap, sometimes late' }, { id: 'steady', name: 'Rintis Trading', price: 1, quality: 72, late: 0.04, note: 'Dependable' }, { id: 'premium', name: 'Orchid Reserve', price: 1.2, quality: 93, late: 0.02, note: 'Customers notice the difference' }]
export const CAMPAIGNS = [{ id: 0, name: 'None', cost: 0, buzz: 0 }, { id: 1, name: 'Flyers and chat groups', cost: 180, buzz: 4 }, { id: 2, name: 'Social media ads', cost: 750, buzz: 10 }, { id: 3, name: 'Influencers and events', cost: 2600, buzz: 20 }]
export const REVIEWS: Record<'good' | 'mid' | 'price' | 'slow' | 'stock' | 'quality', string[]> = {
  good: ['Came for one thing, stayed for an hour.', 'My mother approves, and she approves of nothing.', 'Friendly people and it shows.', 'I have told my whole block about this place.'], mid: ['Not bad. Would come again if I am nearby.', 'Does what it says.', 'Decent, nothing fancy.'],
  price: ['Nice, but my wallet is crying.', 'You can get this cheaper two blocks away.'], slow: ['Waited so long I finished my podcast.', 'They need more staff, honestly.'], stock: ['Half the things were sold out.', 'Second time they ran out. Aiyo.'], quality: ['Looked better in the photo.', 'Quality has dropped lately.'],
}
