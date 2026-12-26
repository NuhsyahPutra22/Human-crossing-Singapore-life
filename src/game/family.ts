import type { Background, Culture, HairStyle, Life, Look, Person, Rel, Sex } from './types'
import { INTERESTS } from '../config/family'
import { pick, range, uid, type Rand } from './rng'

const NAMES: Record<Exclude<Culture, 'mixed'>, { female: string[]; male: string[]; sur: string[] }> = {
  chinese: { female: ['Mei Ling', 'Xin Yi', 'Hui Min', 'Jia En', 'Shu Fen', 'Li Ting', 'Pei Shan'], male: ['Wei Jie', 'Jun Hao', 'Kai Xiang', 'Boon Kiat', 'Zhi Wei', 'Yong Sheng', 'Ah Seng'], sur: ['Tan', 'Lim', 'Lee', 'Ng', 'Ong', 'Goh', 'Chua'] },
  malay: { female: ['Nur Aisyah', 'Siti Hajar', 'Farah', 'Nadiah', 'Zulaikha', 'Rohani', 'Hidayah'], male: ['Irfan', 'Hakim', 'Danial', 'Faizal', 'Syafiq', 'Zainal', 'Rizwan'], sur: ['Rahman', 'Osman', 'Yusof', 'Salleh', 'Ismail', 'Kassim'] },
  indian: { female: ['Priya', 'Kavitha', 'Ananya', 'Deepa', 'Lakshmi', 'Shalini', 'Meera'], male: ['Arjun', 'Vikram', 'Suresh', 'Karthik', 'Ravi', 'Dinesh', 'Prakash'], sur: ['Nair', 'Pillai', 'Menon', 'Raj', 'Krishnan', 'Subramaniam'] },
  eurasian: { female: ['Clara', 'Michelle', 'Sophie', 'Denise', 'Rachel', 'Theresa'], male: ['Marcus', 'Adrian', 'Julian', 'Nigel', 'Gerard', 'Dominic'], sur: ['Pereira', 'De Souza', 'Oliveiro', 'Shepherdson', 'Sequeira'] },
}
const base = (c: Culture, r: Rand) => (c === 'mixed' ? pick(r, ['chinese', 'malay', 'indian', 'eurasian'] as const) : c)
export const randomGiven = (r: Rand, c: Culture, s: Sex) => pick(r, NAMES[base(c, r)][s])
export const randomSurname = (r: Rand, c: Culture) => pick(r, NAMES[base(c, r)].sur)
export function displayName(given: string, surname: string, culture: Culture, sex: Sex) {
  if (culture === 'chinese') return `${surname} ${given}`
  if (culture === 'malay') return `${given} ${sex === 'male' ? 'bin' : 'binte'} ${surname}`
  return `${given} ${surname}`
}
export const SKINS = ['#f6d3b3', '#eebc93', '#dba274', '#c1855a', '#9c6440', '#744a31']
export const HAIRS = ['#1d1a22', '#2f2320', '#4a3226', '#6b4530']
export const TOPS = ['#ff6b57', '#ffd23f', '#3f8efc', '#2fa36b', '#f29ac0', '#8a6df0', '#f7f4ee', '#19b5b0']
export const BOTTOMS = ['#22315a', '#5a4a42', '#6f7d95', '#c8a978', '#31343f']
export function randomLook(r: Rand, culture: Culture, sex: Sex, skin?: string): Look {
  const s = skin ?? pick(r, culture === 'indian' ? SKINS.slice(3) : culture === 'malay' ? SKINS.slice(1, 5) : culture === 'chinese' ? SKINS.slice(0, 3) : SKINS)
  const styles: HairStyle[] = sex === 'male' ? ['short', 'short', 'curly'] : ['bob', 'ponytail', 'bun', ...(culture === 'malay' ? ['tudung', 'tudung'] as HairStyle[] : [])]
  return { skin: s, hair: pick(r, HAIRS), style: pick(r, styles), top: pick(r, TOPS), bottom: pick(r, BOTTOMS), glasses: r() < 0.22 }
}
export const TRAITS = ['cheerful', 'curious', 'careful', 'stubborn', 'generous', 'quiet', 'funny', 'ambitious', 'dreamy', 'practical']
export function makePerson(r: Rand, culture: Culture, rel: Rel, ageM: number, sex: Sex, extra: Partial<Person> = {}): Person {
  const x = r(), first = pick(r, INTERESTS)
  return { likes: x < 0.1 ? 'all' : x < 0.15 ? (sex === 'male' ? 'men' : 'women') : sex === 'male' ? 'women' : 'men', interests: [first, pick(r, INTERESTS.filter(i => i !== first))], id: uid(r), given: randomGiven(r, culture, sex), sex, ageM: Math.round(ageM), look: randomLook(r, culture, sex), rel, traits: [pick(r, TRAITS), pick(r, TRAITS)].filter((t, i, a) => a.indexOf(t) === i), bond: 60, alive: true, ...extra }
}
export const BACKGROUNDS: Record<Background, { name: string; note: string; wage: [number, number]; savings: number; expenses: number; pocket: number; siblings: number[] }> = {
  lower: { name: 'Lower-income', note: 'Tight budget, generous bursaries', wage: [1500, 1300], savings: 2500, expenses: 2100, pocket: 25, siblings: [1, 2, 2] },
  middle: { name: 'Middle-income', note: 'Steady home, some help with fees', wage: [3600, 3000], savings: 22000, expenses: 4300, pocket: 50, siblings: [0, 1, 1, 2] },
  upper: { name: 'Upper-middle', note: 'Comfortable, high expectations', wage: [6800, 6000], savings: 90000, expenses: 8600, pocket: 90, siblings: [0, 1, 1] },
  wealthy: { name: 'Wealthy', note: 'Plenty of money, busy parents', wage: [16000, 9000], savings: 600000, expenses: 15000, pocket: 220, siblings: [0, 1, 2] },
  single: { name: 'Single parent', note: 'A small, close household', wage: [3100, 0], savings: 8000, expenses: 2300, pocket: 35, siblings: [0, 1] },
  multi: { name: 'Multigenerational', note: 'Grandparents live with you', wage: [2900, 2600], savings: 15000, expenses: 4100, pocket: 45, siblings: [1, 1, 2] },
}
const WORK = ['bus captain', 'nurse', 'clerk', 'technician', 'teacher', 'cook', 'engineer', 'accountant', 'shop owner']
export function buildFamily(r: Rand, culture: Culture, bg: Background, me: Person): Person[] {
  const B = BACKGROUNDS[bg], out: Person[] = []
  const kin = (rel: Rel, ageM: number, sex: Sex, x: Partial<Person> = {}) => { const p = makePerson(r, culture, rel, ageM, sex, { line: 'family', ...x }); out.push(p); return p }
  let gran: Person | undefined
  if (bg === 'multi') { gran = kin('grandmother', range(r, 58, 66) * 12, 'female', { bond: 70 }); kin('grandfather', range(r, 60, 68) * 12, 'male', { spouse: gran.id, bond: 65 }) }
  const mum = kin('mother', range(r, 26, 35) * 12, 'female', { bond: 80, job: pick(r, WORK), wage: B.wage[bg === 'single' ? 0 : 1], parent: gran?.id })
  if (bg !== 'single') kin('father', range(r, 27, 38) * 12, 'male', { bond: 75, job: pick(r, WORK), wage: B.wage[0], spouse: mum.id })
  me.parent = mum.id
  for (let i = 0, n = pick(r, B.siblings); i < n; i++) { const s: Sex = r() < 0.5 ? 'female' : 'male'; kin(s === 'female' ? 'sister' : 'brother', range(r, 18, 60) + i * 26, s, { parent: mum.id, bond: 60 }) }
  me.look.skin = r() < 0.6 ? mum.look.skin : me.look.skin
  return out
}
export function neighbours(r: Rand): Person[] {
  const roster: [Culture, Sex, number, string][] = [['chinese', 'male', 58, 'hawker'], ['malay', 'female', 49, 'hawker'], ['indian', 'male', 41, 'hawker'], ['chinese', 'female', 36, 'shopkeeper'], ['eurasian', 'female', 33, 'teacher'], ['indian', 'female', 45, 'doctor'], ['malay', 'male', 63, 'gardener'], ['chinese', 'male', 27, 'IT engineer']]
  return roster.map(([c, s, a, job]) => makePerson(r, c, 'neighbour', a * 12, s, { job, bond: 20, taken: a > 34 && r() < 0.7 }))
}
export const classmates = (r: Rand, ageM: number, n = 4): Person[] => Array.from({ length: n }, (_, i) => makePerson(r, 'mixed', 'friend', ageM + range(r, -4, 5), i % 2 ? 'male' : 'female', { bond: 15 }))

/** Works out how `p` is related to `me` from parent and spouse links, so any relative can become the player. */
export function relationTo(me: Person, p: Person, all: Person[]): Rel {
  if (p.line !== 'family') return p.rel
  const by = (id?: string) => (id ? (id === me.id ? me : all.find(x => x.id === id)) : undefined)
  const f = p.sex === 'female', up = by(me.parent), anchor = p.spouse ? by(p.spouse) : p
  const mate = (x: Person) => x.spouse ?? all.find(q => q.spouse === x.id && q.alive !== undefined)?.id, mine = mate(me), kin = (id?: string) => !!id && (id === me.id || id === mine)
  if (p.spouse === me.id || me.spouse === p.id) return f ? 'wife' : 'husband'
  if (up && anchor?.id === up.id) return f ? 'mother' : 'father'
  if (up?.parent && anchor?.id === up.parent) return f ? 'grandmother' : 'grandfather'
  if (kin(p.parent)) return f ? 'daughter' : 'son'
  if (p.parent && p.parent === me.parent) return f ? 'sister' : 'brother'
  const pp = by(p.parent)
  if (kin(pp?.parent)) return f ? 'granddaughter' : 'grandson'
  if (pp?.parent && pp.parent === me.parent) return f ? 'niece' : 'nephew'
  if (up?.parent && p.parent === up.parent) return f ? 'aunt' : 'uncle'
  if (up?.parent && pp?.parent === up.parent) return 'cousin'
  const sp = by(mine); if (sp?.parent && (p.id === sp.parent || p.parent === sp.parent || p.spouse === sp.parent)) return 'in-law'
  return 'relative'
}
export function heirsOf(l: Life): Person[] {
  // closest first, then eldest first, with sons and daughters treated alike
  const order: Rel[][] = [['son', 'daughter'], ['grandson', 'granddaughter'], ['wife', 'husband'], ['niece', 'nephew'], ['brother', 'sister'], ['cousin']], near = (p: Person) => order.findIndex(g => g.includes(p.rel))
  return l.people.filter(p => p.alive && near(p) >= 0 && p.ageM < l.me.ageM + 60 && p.ageM < 70 * 12).sort((a, b) => near(a) - near(b) || b.ageM - a.ageM)
}
