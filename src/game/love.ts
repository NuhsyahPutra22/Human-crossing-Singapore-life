/** Dating, commitment and separation. Adults only, always mutual. Pure functions over Life. */
import { DATES, INTERESTS, LOVE, OUTFITS, RINGS, VENUES, WEDDING } from '../config/family'
import type { Life, Love, Person } from './types'
import { book, say, years } from './sim'
import { makePerson } from './family'
import { payOut } from './property'
import { clamp, pick, range, seeded, type Rand } from './rng'
export const newLove = (): Love => ({ looking: 'all', partner: null, stage: 'none', trust: 0, comm: 0, tension: 0, dates: 0, since: 0, last: -99, met: [] })
export const partner = (l: Life) => l.people.find(p => p.id === l.love.partner && p.alive)
const wants = (likes: string | undefined, sex: string) => likes === 'all' || !likes || likes === (sex === 'male' ? 'men' : 'women')
/** Hard rule: both adults, close enough in age, not family. Everything romantic checks this first. */
export function mayDate(l: Life, p: Person): boolean {
  const a = l.me.ageM / 12, b = p.ageM / 12, low = Math.min(a, b)
  return p.alive && a >= LOVE.minAge && b >= LOVE.minAge && p.line !== 'family' && p.job !== 'instructor' && Math.abs(a - b) <= (low < 21 ? LOVE.youngGapYears : LOVE.maxGapYears)
}
export const shared = (l: Life, p: Person) => (p.interests ?? []).filter(i => (l.me.interests ?? []).includes(i))
export function match(l: Life, p: Person) { let h = 0; for (const c of [l.me.id, p.id].sort().join()) h = (h * 33 + c.charCodeAt(0)) >>> 0; return Math.round(clamp(42 + shared(l, p).length * 16 + (h % 27) + (p.traits.some(t => l.me.traits.includes(t)) ? 8 : 0))) }
export const open = (l: Life, p: Person) => mayDate(l, p) && !p.taken && !p.spouse && wants(p.likes, l.me.sex) && wants(l.love.looking, p.sex)
/** Why a date cannot happen now, or null. A no is final and friendly. */
export function dateBlock(l: Life, p: Person): string | null {
  if (!mayDate(l, p)) return 'not possible'
  if (l.love.partner && l.love.partner !== p.id) return 'You are already with someone'
  if (l.love.partner === p.id) return l.love.stage === 'separated' ? 'You are separated. Talk things through first' : l.dated.includes(p.id) ? 'You have already been out today' : null
  if (!open(l, p)) return `${p.given} would rather stay friends`
  if (p.bond < LOVE.askBond) return 'Get to know each other better first'
  return l.dated.includes(p.id) ? 'You have already been out today' : null
}
export function dateScore(l: Life, p: Person, ideaId: string, talk: number) {
  const idea = DATES.find(d => d.id === ideaId)!, liked = idea.likes.some(i => p.interests?.includes(i)), gain = (talk - 0.35) * 14 + (liked ? 6 : 1) + match(l, p) / 22, L = l.love
  payOut(l, idea.name, idea.cost); l.dated.push(p.id); p.bond = clamp(p.bond + gain); l.needs.fun = clamp(l.needs.fun + 14 + (liked ? 6 : 0)); l.needs.stress = clamp(l.needs.stress - 10)
  if (L.partner === p.id) { L.trust = clamp(L.trust + (talk - 0.3) * 12); L.comm = clamp(L.comm + talk * 8); L.tension = clamp(L.tension - 18 * talk); L.dates++; L.last = l.month } else { const m = L.met.filter(x => x === p.id).length; if (m < 9) L.met.push(p.id) }
  return { liked, gain }
}
export const datesWith = (l: Life, p: Person) => l.love.partner === p.id ? l.love.dates : l.love.met.filter(x => x === p.id).length
export const canCommit = (l: Life, p: Person) => !l.love.partner && open(l, p) && datesWith(l, p) >= LOVE.coupleDates && p.bond >= LOVE.coupleBond
export function commit(l: Life, p: Person) { l.love = { ...l.love, partner: p.id, stage: 'dating', trust: 35 + match(l, p) * 0.25, comm: 40, tension: 5, dates: datesWith(l, p), since: l.month, last: l.month, met: [] }; say(l, `Started a relationship with ${p.given}`) }
export function proposeBlock(l: Life): string | null { const p = partner(l), L = l.love; if (!p || L.stage !== 'dating') return 'not now'; if (years(l.me.ageM) < LOVE.marryAge || years(p.ageM) < LOVE.marryAge) return `You both need to be ${LOVE.marryAge}`; if (l.month - L.since < LOVE.proposeMonths) return `Give it time. ${LOVE.proposeMonths - (l.month - L.since)} more months together`; if (p.bond < LOVE.proposeBond || L.trust < LOVE.proposeTrust) return 'Grow your bond and trust first'; return null }
export function propose(l: Life, ring: string) { const p = partner(l)!, r = RINGS.find(x => x.id === ring)!; if (l.cash + l.savings < r.cost) return false; payOut(l, r.name, r.cost); l.love.stage = 'engaged'; l.love.trust = clamp(l.love.trust + 10); l.needs.fun = clamp(l.needs.fun + 25); say(l, `Got engaged to ${p.given}`); return true }
export const weddingCost = (venue: string, guests: number, outfit: string) => VENUES.find(v => v.id === venue)!.cost + OUTFITS.find(o => o.id === outfit)!.cost + (venue === 'registry' ? 12 : WEDDING.perGuest) * guests
export function bookWedding(l: Life, venue: string, guests: number, outfit: string, left: number) { const cost = weddingCost(venue, guests, outfit); if (l.cash + l.savings < cost) return false; payOut(l, 'Wedding booking', cost); l.wedding = { venue, guests, outfit, left, cost }; say(l, `Booked a wedding for ${guests} guests`); return true }
export function marry(l: Life, vows: number) {
  const p = partner(l)!, w = l.wedding!, gifts = Math.round(w.guests * WEDDING.giftPerGuest * (0.8 + l.skills.social / 250)); if (w.venue !== 'registry') book(l, 'Wedding gifts from guests', gifts)
  p.line = 'family'; p.hh = true; if (p.sex === l.me.sex) p.rel = p.sex === 'female' ? 'wife' : 'husband'; else p.rel = p.sex === 'female' ? 'wife' : 'husband'; p.spouse = l.me.id; p.taken = true; p.wage ??= 2600 + (p.id.charCodeAt(0) % 9) * 380; if (!p.job || p.job === 'bunkmate' || p.job === 'student') p.job = 'designer'
  l.love.stage = 'married'; l.love.trust = clamp(l.love.trust + 8 + vows * 10); l.love.tension = 0; l.love.since = l.month; l.wedding = null; l.needs.fun = 100; l.needs.stress = clamp(l.needs.stress - 30); l.people.forEach(q => { q.bond = clamp(q.bond + 4) }); say(l, `Married ${p.given}`)
}
export function partWays(l: Life) { const p = partner(l); if (p) { p.bond = clamp(p.bond - 30, 15); say(l, `Parted ways with ${p.given}`) } l.love = { ...newLove(), looking: l.love.looking }; l.wedding = null; l.trying = false }
export function separate(l: Life) { const p = partner(l)!; l.love.stage = 'separated'; l.love.since = l.month; p.hh = false; l.trying = false; say(l, `Separated from ${p.given}`) }
export function reconcile(l: Life) { const p = partner(l)!; l.love.stage = 'married'; l.love.tension = 20; p.hh = true; say(l, `Got back together with ${p.given}`) }
export const divorceWait = (l: Life) => Math.max(0, LOVE.separationMonths - (l.month - l.love.since))
/** Cash and savings are split; children stay close to both parents. */
export function divorce(l: Life) {
  const p = partner(l)!, half = Math.round((Math.max(0, l.cash) + l.savings) * LOVE.divorceShare); payOut(l, 'Divorce settlement', half); p.spouse = undefined; p.line = undefined; p.rel = 'friend'; p.hh = false; p.taken = false; p.bond = clamp(p.bond, 20, 45)
  for (const k of l.people) if (k.kid && k.parent === l.me.id) k.kid.other = p.id
  say(l, `Divorced ${p.given}`); l.love = { ...newLove(), looking: l.love.looking }
}
/** Three new profiles each quarter, all adults near your age. */
export function profiles(l: Life): Person[] { const s = seeded(l.seed + Math.floor(l.month / 3) * 733 + 5), y = l.me.ageM / 12; if (y < LOVE.minAge) return []; const gap = y < 28 ? 3 : 7; return Array.from({ length: 3 }, () => { const sex = l.love.looking === 'men' ? 'male' as const : l.love.looking === 'women' ? 'female' as const : s() < 0.5 ? 'male' as const : 'female' as const; return makePerson(s, 'mixed', 'friend', Math.max(LOVE.minAge * 12, l.me.ageM + range(s, -gap, gap) * 12), sex, { bond: 28, likes: l.me.sex === 'male' ? 'men' : 'women', job: pick(s, ['nurse', 'barista', 'engineer', 'teacher', 'florist', 'chef', 'analyst', 'illustrator']) }) }) }
export function newFriend(l: Life, r: Rand, job: string, bond = 22) { const y = l.me.ageM / 12, p = makePerson(r, 'mixed', 'friend', Math.max(LOVE.minAge * 12, l.me.ageM + range(r, -5, 6) * 12), r() < 0.5 ? 'female' : 'male', { bond, job, taken: y > 40 && r() < 0.4 }); l.people.push(p); return p }
export function loveMonth(l: Life, r: Rand, auto: boolean) {
  const p = partner(l), L = l.love; if (L.partner && !p) { l.love = { ...newLove(), looking: L.looking }; l.wedding = null; l.trying = false; return }
  if (!p) return; const quiet = l.month - L.last
  if (L.stage !== 'separated') { p.bond = clamp(p.bond + (auto ? 0.4 : quiet > 5 ? -1.2 : 0.2)); L.tension = clamp(L.tension + (auto ? (L.tension > 25 ? -2 : 0.5) : quiet > 5 ? 2.4 : 0.6) - L.comm / 90) ; if (L.tension > 60) L.trust = clamp(L.trust - 1.5) }
  if (l.wedding && --l.wedding.left <= 0 && !l.queue.some(q => q.kind === 'wedding')) l.queue.push({ kind: 'wedding', title: 'Your wedding day', text: `${p.given} is getting ready, the guests are arriving, and someone has already cried. Shall we?` })
}
export { INTERESTS }
