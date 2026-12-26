/** Game content tables: food, goods, jobs, clubs, events. All names are fictional. */
export type Diet = 'none' | 'halal' | 'vegetarian'
export interface Food { id: string; name: string; price: number; hunger: number; fun: number; tags: ('halal' | 'vegetarian')[]; stall: string; parts: string[] }
export const STALLS: Record<string, { name: string; color: string }> = {
  rice: { name: 'Uncle Boon Chicken Rice', color: '#ff6b57' },
  melayu: { name: 'Mak Yah Kitchen', color: '#2fa36b' },
  prata: { name: 'Velan Prata House', color: '#f2a516' },
  veg: { name: 'Lotus Leaf Vegetarian', color: '#7bb83f' },
  kopi: { name: 'Sunrise Kopi', color: '#8a5a3c' },
}
const f = (id: string, name: string, price: number, hunger: number, fun: number, tags: Food['tags'], stall: string, parts: string[]): Food => ({ id, name, price, hunger, fun, tags, stall, parts })
export const FOODS: Food[] = [
  f('chickenrice', 'Chicken rice', 4.5, 55, 6, [], 'rice', ['Rice', 'Chicken', 'Cucumber', 'Chilli']),
  f('fishball', 'Fishball noodles', 4.5, 50, 5, [], 'rice', ['Noodles', 'Fishballs', 'Soup', 'Chilli']),
  f('nasilemak', 'Nasi lemak', 4, 55, 8, ['halal'], 'melayu', ['Rice', 'Egg', 'Ikan bilis', 'Sambal']),
  f('meerebus', 'Mee rebus', 4, 50, 7, ['halal'], 'melayu', ['Noodles', 'Egg', 'Gravy', 'Lime']),
  f('satay', 'Satay (6 sticks)', 5.4, 40, 11, ['halal'], 'melayu', ['Satay', 'Cucumber', 'Onion', 'Peanut sauce']),
  f('laksa', 'Laksa', 5, 52, 9, ['halal'], 'melayu', ['Noodles', 'Prawns', 'Gravy', 'Sambal']),
  f('prata', 'Roti prata set', 3.2, 42, 7, ['halal', 'vegetarian'], 'prata', ['Prata', 'Dhal', 'Sugar']),
  f('tehtarik', 'Teh tarik', 1.6, 8, 8, ['halal', 'vegetarian'], 'prata', ['Tea', 'Milk', 'Pull it']),
  f('ecorice', 'Economic rice, 3 veg', 3.8, 50, 4, ['vegetarian', 'halal'], 'veg', ['Rice', 'Tofu', 'Cabbage', 'Long beans']),
  f('kayatoast', 'Kaya toast set', 4.2, 30, 8, ['halal', 'vegetarian'], 'kopi', ['Toast', 'Kaya', 'Butter', 'Egg']),
  f('kopi', 'Kopi', 1.4, 5, 6, ['halal', 'vegetarian'], 'kopi', ['Coffee', 'Milk', 'Hot water']),
  f('bubbletea', 'Bubble tea', 4.8, 12, 14, ['halal', 'vegetarian'], 'kopi', ['Tea', 'Milk', 'Pearls', 'Ice']),
]
export type ItemKind = 'grocery' | 'item' | 'furniture'
export interface Good { id: string; name: string; price: number; kind: ItemKind; note: string; size?: [number, number]; joy?: number }
const g = (id: string, name: string, price: number, kind: ItemKind, note: string, size?: [number, number], joy?: number): Good => ({ id, name, price, kind, note, size, joy })
export const GOODS: Good[] = [
  g('rice', 'Rice', 3.5, 'grocery', 'For cooking'), g('eggs', 'Eggs', 3.2, 'grocery', 'For cooking'),
  g('veg', 'Kai lan', 2.4, 'grocery', 'For cooking'), g('tofu', 'Tofu', 1.6, 'grocery', 'For cooking'),
  g('noodles', 'Noodles', 2.2, 'grocery', 'For cooking'), g('chicken', 'Halal chicken', 6.5, 'grocery', 'For cooking'),
  g('snack', 'Prawn crackers', 1.8, 'item', 'Eat it any time'), g('toy', 'Spinning top', 4.5, 'item', 'Play with it, or give it as a gift'),
  g('flowers', 'Orchids', 12, 'item', 'A lovely gift'), g('book', 'Library-sale novel', 6, 'item', 'Read for knowledge'),
  g('umbrella', 'Umbrella', 8, 'item', 'Keeps rain from spoiling your mood'), g('bicycle', 'Foldable bicycle', 180, 'item', 'Move much faster outdoors'),
  g('plant', 'Potted pandan', 14, 'furniture', '', [1, 1], 2), g('lamp', 'Paper lamp', 28, 'furniture', '', [1, 1], 3),
  g('rug', 'Batik rug', 45, 'furniture', '', [3, 2], 4), g('bookshelf', 'Bookshelf', 95, 'furniture', '', [2, 1], 5),
  g('armchair', 'Rattan armchair', 120, 'furniture', '', [1, 1], 5), g('aquarium', 'Aquarium', 160, 'furniture', '', [2, 1], 8),
  g('piano', 'Upright piano', 1400, 'furniture', '', [2, 1], 12), g('console', 'Games console', 420, 'furniture', '', [1, 1], 10),
]
export const RECIPES = [
  { id: 'friedrice', name: 'Egg fried rice', needs: ['rice', 'eggs'], hunger: 55, tags: ['halal', 'vegetarian'] },
  { id: 'tofubowl', name: 'Tofu and kai lan bowl', needs: ['rice', 'tofu', 'veg'], hunger: 62, tags: ['halal', 'vegetarian'] },
  { id: 'chickennoodle', name: 'Chicken noodle soup', needs: ['noodles', 'chicken', 'veg'], hunger: 75, tags: ['halal'] },
]
export type Qual = 'sec' | 'ite' | 'poly' | 'jc' | 'uni' | 'cert'
export interface Job { id: string; name: string; at: string; minAge: number; anyOf: Qual[]; pay: number; mini: string; note: string; ranks: string[]; spot: string; nav: string; service?: boolean }
const job = (id: string, name: string, at: string, spot: string, nav: string, minAge: number, anyOf: Qual[], pay: number, mini: string, note: string, ranks: string, service = false): Job => ({ id, name, at, spot, nav, minAge, anyOf, pay, mini, note, ranks: ranks.split('|'), service })
/** `spot` is where a shift starts, `nav` the place on the map that leads there. Entrepreneur arrives with businesses in Phase 6. */
export const JOBS: Job[] = [
  job('hawker', 'Hawker assistant', 'Hawker centre', 'hawkerjob', 'hawkerjob', 15, [], 2100, 'order', 'Assemble orders before the queue gets grumpy', 'Helper|Cook|Head cook|Stall manager'),
  job('retail', 'Retail assistant', 'Minimart', 'shop:till', 'shop', 15, [], 2200, 'change', 'Run the till and give the right change', 'Cashier|Senior cashier|Supervisor|Store manager'),
  job('rider', 'Delivery rider', 'Work hub', 'hub:parcels', 'hub', 16, [], 2500, 'delivery', 'Carry parcels across the estate. A bicycle helps', 'Rider|Star rider|Route lead|Dispatcher'),
  job('builder', 'Construction worker', 'Worksite', 'site', 'site', 18, [], 2600, 'crane', 'Lower each beam into place', 'Site worker|Rigger|Site supervisor|Site manager'),
  job('driver', 'Private-hire driver', 'Taxi stand', 'taxi', 'taxi', 21, [], 2900, 'route', 'Find the shortest way through traffic. The car is rented', 'Driver|Silver driver|Gold driver|Fleet lead'),
  job('photographer', 'Photographer', 'Community club', 'club:stage', 'club', 18, [], 2700, 'photo', 'Press the shutter when the moment is right', 'Assistant|Photographer|Lead photographer|Studio head'),
  job('agent', 'Real estate agent', 'Work hub', 'hub:it', 'hub', 21, ['sec'], 3000, 'homes', 'Match each client to the right home', 'Associate|Agent|Senior agent|Team director'),
  job('police', 'Police officer', 'Safety post', 'safety', 'safety', 19, ['sec'], 3400, 'patrol', 'Settle problems with good judgement', 'Constable|Sergeant|Inspector|Superintendent', true),
  job('firefighter', 'Firefighter', 'Safety post', 'safety', 'safety', 19, ['sec'], 3300, 'hose', 'Aim the hose where it counts', 'Firefighter|Section leader|Station officer|Commander', true),
  job('regular', 'Service regular', 'Safety post', 'safety', 'safety', 19, ['sec'], 3200, 'kit', 'Stay in uniform and train the next intake', 'Specialist|Senior specialist|Warrant officer|Camp commander', true),
  job('itsupport', 'IT support engineer', 'Work hub', 'hub:it', 'hub', 17, ['ite', 'poly', 'uni', 'cert'], 3300, 'ticket', 'Read the ticket, pick the right fix', 'Engineer I|Engineer II|Senior engineer|IT manager'),
  job('nurse', 'Nurse', 'Polyclinic', 'clinic:desk', 'clinic', 19, ['ite', 'poly', 'uni'], 3600, 'care', 'Prepare the right tray for every patient', 'Staff nurse|Senior nurse|Nurse clinician|Nurse manager'),
  job('civil', 'Civil servant', 'Work hub', 'hub:it', 'hub', 19, ['poly', 'uni', 'jc'], 3700, 'cases', 'Handle public cases fairly', 'Executive|Manager|Assistant director|Director'),
  job('accountant', 'Accountant', 'Work hub', 'hub:it', 'hub', 20, ['poly', 'uni'], 4000, 'ledger', 'Find the entry that does not add up', 'Associate|Accountant|Finance manager|Finance director'),
  job('engineer', 'Engineer', 'Work hub', 'hub:it', 'hub', 20, ['poly', 'uni'], 4300, 'cable', 'Route the cable with the least waste', 'Engineer|Senior engineer|Principal engineer|Chief engineer'),
  job('teacher', 'Teacher', 'School', 'classroom:desk', 'school', 20, ['uni'], 4400, 'teach', 'Check the class’s answers', 'Trainee teacher|Teacher|Senior teacher|Head of department'),
  job('developer', 'Software developer', 'Work hub', 'hub:it', 'hub', 19, ['poly', 'uni', 'cert'], 5000, 'bugs', 'Spot the line with the bug', 'Developer|Senior developer|Tech lead|Engineering manager'),
  job('cyber', 'Cybersecurity analyst', 'Work hub', 'hub:it', 'hub', 19, ['poly', 'uni', 'cert'], 5100, 'logs', 'Spot the suspicious log line', 'Analyst|Senior analyst|Security lead|Security head'),
  job('analyst', 'Financial analyst', 'Work hub', 'hub:it', 'hub', 21, ['uni'], 5200, 'figures', 'Read the figures and draw conclusions', 'Analyst|Associate|Vice president|Director'),
  job('doctor', 'Doctor', 'Polyclinic', 'clinic:desk', 'clinic', 23, ['uni'], 7200, 'consult', 'Listen, then choose the safest next step', 'Medical officer|Resident|Senior doctor|Consultant'),
]
export const CCAS = [
  { id: 'sports', name: 'Badminton', skill: 'fitness', mini: 'timing' }, { id: 'arts', name: 'Choir and dance', skill: 'creativity', mini: 'timing' },
  { id: 'robotics', name: 'Robotics club', skill: 'knowledge', mini: 'memory' }, { id: 'aid', name: 'First aid corps', skill: 'social', mini: 'memory' },
] as const
/** Month (0-11) the event lands in. Movable festivals use a fixed typical month; edit freely. */
export const EVENTS = [
  { month: 1, name: 'Chinese New Year', color: '#e8352e', line: 'Lion drums echo between the blocks. Neighbours are sharing pineapple tarts.' },
  { month: 2, name: 'Hari Raya Aidilfitri', color: '#2fa36b', line: 'The void deck smells of rendang and kuih. Everyone is welcome to sit.' },
  { month: 5, name: 'Flea market', color: '#f2a516', line: 'Tables of old records, toys and plants fill the plaza.' },
  { month: 7, name: 'National Day', color: '#e8352e', line: 'Flags hang from every corridor and the whole estate is singing.' },
  { month: 8, name: 'Mid-Autumn Festival', color: '#ff8a3d', line: 'Children parade with lanterns while elders pour tea.' },
  { month: 10, name: 'Deepavali', color: '#c13fa6', line: 'Rangoli patterns brighten the plaza and oil lamps line the path.' },
  { month: 11, name: 'Christmas', color: '#1c7a55', line: 'Carols, fairy lights and a very hot Santa.' },
]
export interface Choice { text: string; result: string; fx: Partial<Record<'fun' | 'stress' | 'health' | 'cash' | 'family' | 'knowledge' | 'social' | 'fitness' | 'creativity' | 'community' | 'grade', number>> }
export interface LifeEvent { id: string; from: number; to: number; title: string; text: string; choices: Choice[]; once?: boolean; needs?: 'job' | 'student' }
export const LIFE_EVENTS: LifeEvent[] = [
  { id: 'crayon', from: 2, to: 4, title: 'Crayon on the wall', text: 'You found a crayon. The living room wall is very white.', choices: [{ text: 'Draw a big sun', result: 'It is magnificent. Someone is sent for a sponge.', fx: { creativity: 6, fun: 10, family: -2 } }, { text: 'Find some paper', result: 'Your drawing goes up on the fridge.', fx: { creativity: 4, family: 5 } }] },
  { id: 'share', from: 4, to: 7, title: 'One ice cream left', text: 'The ice cream uncle has one stick left, and your friend wants it too.', choices: [{ text: 'Split it', result: 'Half each, and a friend for the week.', fx: { social: 6, fun: 5 } }, { text: 'Eat it quickly', result: 'Delicious. A little lonely.', fx: { fun: 9, social: -3 } }] },
  { id: 'wallet', from: 8, to: 80, title: 'A wallet on the bench', text: 'There is a wallet by the bus stop with $50 and an IC inside.', choices: [{ text: 'Return it to the owner', result: 'The owner tears up. It held her late husband’s photo.', fx: { community: 8, fun: 6, social: 3 } }, { text: 'Hand it to the community club', result: 'They track her down by evening.', fx: { community: 5, fun: 3 } }, { text: 'Keep the cash', result: 'You are $50 richer and sleep badly.', fx: { cash: 50, stress: 14, community: -8 } }] },
  { id: 'bully', from: 8, to: 16, title: 'Trouble at recess', text: 'Some classmates are mocking a new student’s lunch.', needs: 'student', choices: [{ text: 'Sit with the new student', result: 'You swap half your lunch. It is really good.', fx: { social: 8, community: 4 } }, { text: 'Tell a teacher', result: 'It stops by the next day.', fx: { community: 4, stress: -2 } }, { text: 'Look away', result: 'It bothers you all afternoon.', fx: { stress: 8 } }] },
  { id: 'exams', from: 12, to: 24, title: 'Burning the midnight oil', text: 'A big test is coming and you are behind.', needs: 'student', choices: [{ text: 'Study late all week', result: 'Your grades climb. So do your eye bags.', fx: { grade: 6, stress: 14, health: -3 } }, { text: 'Form a study group', result: 'Slower, but it sticks.', fx: { grade: 4, social: 5 } }, { text: 'Rest and trust yourself', result: 'You feel calm walking in.', fx: { stress: -10, fun: 5 } }] },
  { id: 'gig', from: 16, to: 40, title: 'Open mic at the club', text: 'The community club needs one more act tonight.', choices: [{ text: 'Get on stage', result: 'Your voice cracks once. They cheer anyway.', fx: { creativity: 8, fun: 12, social: 5 } }, { text: 'Help backstage', result: 'You learn how the lights work.', fx: { community: 5, social: 4 } }] },
  { id: 'overtime', from: 18, to: 64, title: 'Can you stay late?', text: 'Your boss needs help finishing something tonight.', needs: 'job', choices: [{ text: 'Stay and finish it', result: 'Overtime pay, and a grateful boss.', fx: { cash: 120, stress: 10 } }, { text: 'Offer first thing tomorrow', result: 'A fair compromise. Dinner is still warm at home.', fx: { family: 5, stress: -3 } }] },
  { id: 'scam', from: 18, to: 95, title: 'Urgent call', text: 'A caller says your bank account is frozen and wants your password.', choices: [{ text: 'Hang up and check with the bank', result: 'It was a scam. The bank thanks you for reporting it.', fx: { knowledge: 5, community: 4 } }, { text: 'Read out the password', result: 'They took $300 before the bank blocked it.', fx: { cash: -300, stress: 18, knowledge: 6 } }] },
  { id: 'leak', from: 25, to: 95, title: 'Ceiling leak', text: 'Water is dripping from upstairs into the kitchen.', choices: [{ text: 'Sort it out with the neighbour', result: 'You split the bill over kopi.', fx: { cash: -150, social: 5 } }, { text: 'Put a pail under it', result: 'Drip. Drip. Drip.', fx: { stress: 12 } }] },
  { id: 'garden', from: 45, to: 100, title: 'Rooftop plot', text: 'A community garden plot has opened up.', choices: [{ text: 'Grow vegetables', result: 'Your first kai lan harvest feeds four households.', fx: { health: 5, community: 8, fun: 8 } }, { text: 'Teach the children to plant', result: 'They name a chilli plant after you.', fx: { community: 10, social: 5 } }, { text: 'Leave it to others', result: 'You enjoy the view of it anyway.', fx: { stress: -3 } }] },
  { id: 'photo', from: 60, to: 105, title: 'The old photo album', text: 'You find an album you had forgotten.', choices: [{ text: 'Invite the family to look', result: 'The stories go on past midnight.', fx: { family: 10, fun: 10 } }, { text: 'Look through it quietly', result: 'What a life it has been.', fx: { stress: -12, fun: 5 } }] },
]
