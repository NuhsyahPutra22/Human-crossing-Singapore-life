import { create } from 'zustand'
import type { Life, Person, Placed } from './types'
import { addClock, type Ctx } from './clock'
import * as S from './sim'
import { clamp, uid } from './rng'
import { CCAS, FOODS, GOODS, JOBS, LIFE_EVENTS, RECIPES, type Diet } from '../config/content'
import { POLICY, type CourseId } from '../config/policy'
import { interview, lesson, type Question, type SpotRound } from './questions'
import { buildShift } from './shifts'
import { FINANCE } from '../config/finance'
import { FIT_TEXT, SERVICE, type BranchId } from '../config/service'
import { assess, campDay, enlist, post, todaysTraining, trainingDone, upgrade, volunteer } from './service'
import { CAMP } from '../world/camp'
import { CITY, TRACK } from '../world/city'
import * as C from './company'
import * as M from './wealth'
import { bizType } from '../config/business'
import { ROAD_RULES, TRANSPORT, vehicleType, type VClass } from '../config/transport'
import { babySound, hush } from './voice'
import * as V from './love'
import * as F from './household'
import { DATES, MENDS, TALKS } from '../config/family'
import { shuffle } from './rng'
import * as P from './property'
import type { Plan } from './plan'
import { homeType } from '../config/housing'
import { TOPS } from './family'
import { arrival, cellPos, doorOf, itemPos, sceneOf, standBy } from '../world/house'
import { live } from './live'
import { earn, track, unlock } from './fun'
import { checkGuide } from './guide'
import { checkBucket, checkFeats, distantCousin, signWill, topUp } from './legacy'
import { FUN, UNLOCKS } from '../config/fun'
import { LEGACY, SILVER } from '../config/legacy'
import { DISTRICTS, districtOf } from '../config/districts'
import { makeOf } from '../config/market'
import * as K from './market'
import { TRAVEL, tripOf } from '../config/travel'
import { ROOMS } from '../world/rooms'
import { PLACES } from '../world/town'
import { saveLife } from './save'
import { sfx } from './audio'

export type Modal = null | { t: 'stall'; id: string } | { t: 'talk'; id: string } | { t: 'phone'; app?: string } | { t: 'mrt' | 'taxi' | 'drive' | 'shop' | 'cook' | 'sleep' | 'bus' | 'cca' | 'clinic' | 'club' | 'bag' | 'plaza' | 'market' }
export interface Mini { kind: 'quiz' | 'timing' | 'memory' | 'order' | 'change' | 'sequence' | 'command' | 'spot' | 'route' | 'vows'; title: string; hint: string; ctx: string; questions?: Question[]; orders?: { name: string; parts: string[] }[]; spots?: SpotRound[]; rounds?: number; cta?: string; exam?: boolean }
export interface Deco { item: string; x: number; z: number; rot: number; from?: string }
interface State {
  screen: 'title' | 'create' | 'play'; slot: number; life: Life | null; near: { id: string; label: string } | null; modal: Modal; mini: Mini | null; speed: 0 | 1 | 4
  toasts: { id: number; text: string }[]; deco: Deco | null; nav: string | null; cam: 'third' | 'iso'; riding: boolean; car: string | null; saved: number; fade: number; inHouse: boolean; builder: string | null; flash: number
}
const R = Math.random
export const useGame = create<State>(() => ({ screen: 'title', slot: 0, life: null, near: null, modal: null, mini: null, speed: 1, toasts: [], deco: null, nav: null, cam: 'third', riding: false, car: null, saved: 0, fade: 0, inHouse: false, builder: null, flash: 0 }))
const set = useGame.setState, get = useGame.getState
let tid = 0
const chatted = new Map<string, number>()

export function toast(text: string) { const id = ++tid; set(s => ({ toasts: [...s.toasts.filter(t => t.text !== text).slice(-1), { id, text }] })); setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), 3400) }
export function mut(f: (l: Life) => void) { const l = get().life; if (!l) return; const n = structuredClone(l); f(n); checkGuide(n); const news = n.fun.news; n.fun.news = []; set({ life: n }); if (news.length) { sfx('party'); news.forEach((t, i) => setTimeout(() => toast(t), i * 500)) } }
const pass = (l: Life, min: number, ctx: Ctx = 'active') => addClock(l, min, ctx)
export const busy = () => { const s = get(); return !!(s.modal || s.mini || s.deco || s.builder || s.life?.queue.length) }

export async function save(quiet = true) { const { life, slot } = get(); if (!life) return; const l = structuredClone(life); if (l.scene !== 'ward') l.pos = [live.x, live.z]; await saveLife(slot, l); if (get().life) set({ saved: Date.now() }); if (!quiet) toast('Saved') }
export function begin(slot: number, old: Life) { const life = upgrade(old); set({ screen: 'play', slot, life, modal: null, mini: null, near: null, speed: 1, nav: null, deco: null, builder: null, inHouse: false, riding: false, car: null }); place(life.pos[0], life.pos[1]); live.yaw = 0; live.ry = Math.PI; live.clock = life.minute; void save() }
export function toTitle() { void save(); set({ screen: 'title', life: null, modal: null, mini: null, near: null }) }
function place(x: number, z: number) { live.x = x; live.z = z; live.speed = 0; live.snap = true; live.npcs.clear(); live.y = 0; live.vy = 0 }
export const isOutdoor = (s: string) => ['town', 'camp', 'lot', 'city', 'track', 'trip', 'cempaka', 'angsa', 'orchard'].includes(s)
export function go(scene: string, at?: [number, number]) {
  sfx('door'); hush(); const p = at ?? ROOMS[scene]?.entry ?? (scene === 'camp' ? CAMP.gate : scene === 'city' ? CITY.mrt : scene === 'track' ? TRACK.mrt : scene === 'trip' ? [0, 9] : districtOf(scene)?.at.mrt ?? PLACES.home)
  mut(l => { l.scene = scene; l.pos = p; if (districtOf(scene)) { track(l, 'district'); if (!l.visited.includes(scene)) { l.visited.push(scene); earn(l, 5); l.fun.news.push(`New place: ${districtOf(scene)!.name}. +5 stars`) } } }); place(p[0], p[1]); const out = isOutdoor(scene); live.ry = out ? 0 : Math.PI; if (scene !== 'own' && scene !== 'lot') set({ inHouse: false }); live.yaw = scene === 'town' && p[1] > 30 ? Math.PI : scene === 'camp' && p[0] < -28 ? -Math.PI / 2 : scene === 'track' ? Math.PI * 0.1 : districtOf(scene) && at === undefined || districtOf(scene) && p === districtOf(scene)!.at.mrt ? -Math.PI / 2 : 0
  set(s => ({ near: null, riding: false, car: null, fade: s.fade + 1 }))
}
const spend = (l: Life, text: string, amt: number) => { if (S.years(l.me.ageM) < 7 && l.cash < amt) { const k = Math.min(l.house.savings, amt); l.house.savings -= k; return true } if (l.cash < amt) { if (l.card && l.card.limit - l.card.owed >= amt) { l.card.owed += amt; l.ledger.unshift({ m: l.month, text: text + ' (card)', amt: -amt }); return true } return false } S.book(l, text, -amt); return true }
const bump = (l: Life, k: keyof Life['needs'], v: number) => { l.needs[k] = clamp(l.needs[k] + v) }

// ---------- food, shopping, home ----------
export const dietOk = (d: Diet, tags: string[]) => d === 'none' || tags.includes(d)
export function eat(id: string, fee = 0) { const f = FOODS.find(x => x.id === id)!; let ok = false; mut(l => { ok = spend(l, f.name + (fee ? ' (delivered)' : ''), f.price + fee); if (!ok) return; bump(l, 'hunger', f.hunger); bump(l, 'fun', f.fun); if (!fee) track(l, 'eat'); pass(l, fee ? 30 : 20, 'rest') }); if (ok) { sfx('coin'); toast(`${f.name}. Delicious.`); set({ modal: null }) } else { sfx('bad'); toast('Not enough cash for that') } }
export function buy(id: string) { const g = GOODS.find(x => x.id === id)!; let ok = false; mut(l => { ok = spend(l, g.name, g.price); if (ok) l.bag[id] = (l.bag[id] ?? 0) + 1 }); sfx(ok ? 'coin' : 'bad'); toast(ok ? `${g.name} is in your bag` : 'Not enough cash for that') }
export function useItem(id: string) {
  const g = GOODS.find(x => x.id === id)!
  if (g.kind === 'furniture') { if (!['home', 'own', 'lot'].includes(get().life!.scene)) return toast('Go home to place furniture'); const R2 = (n: number) => Math.round(n * 2) / 2; set({ modal: null, deco: { item: id, x: R2(live.x), z: R2(live.z), rot: 0 } }); return }
  if (id === 'bicycle') { if (get().life!.scene !== 'town') return toast('You can only cycle outdoors'); if (S.years(get().life!.me.ageM) < 6) return toast('Your feet do not reach the pedals yet'); set(s => ({ riding: !s.riding, car: null, modal: null })); return }
  if (g.kind === 'grocery' || id === 'umbrella' || id === 'flowers') return toast(g.kind === 'grocery' ? 'Use the stove at home to cook with this' : id === 'umbrella' ? 'It opens by itself when it rains' : 'Talk to someone and give it as a gift')
  mut(l => { if (id === 'snack') { l.bag.snack--; bump(l, 'hunger', 14); bump(l, 'fun', 4) } if (id === 'toy') { bump(l, 'fun', 12); pass(l, 20) } if (id === 'book') { l.bag.book--; l.skills.knowledge = clamp(l.skills.knowledge + 3); bump(l, 'fun', 5); bump(l, 'stress', -8); pass(l, 60, 'rest') } })
  sfx('good'); toast(id === 'snack' ? 'Crunchy' : id === 'toy' ? 'Round and round it goes' : 'You finish the novel in one go')
}
export function cook(id: string) { const c = RECIPES.find(x => x.id === id)!; mut(l => { c.needs.forEach(n => l.bag[n]--); bump(l, 'hunger', c.hunger); bump(l, 'fun', 5 + l.skills.cooking / 10); l.skills.cooking = clamp(l.skills.cooking + 4); l.people.forEach(p => { if (p.line === 'family' && p.alive) p.bond = clamp(p.bond + 2) }); pass(l, 45) }); sfx('good'); toast(`${c.name}, shared with the family`); set({ modal: null }) }
const roomOwner = (l: Life): { placed: Placed[] } => l.scene === 'home' ? l : l.homes.find(h => h.id === l.at)!
export function placeDeco() { const d = get().deco; if (!d) return; mut(l => { if (!d.from) l.bag[d.item]--; const p: Placed = { id: d.from ?? uid(R), item: d.item, x: d.x, z: d.z, rot: d.rot, lv: l.scene === 'home' ? 0 : l.level }, at = roomOwner(l); at.placed = at.placed.filter(q => q.id !== p.id).concat(p); if (!d.from) bump(l, 'fun', GOODS.find(g => g.id === d.item)?.joy ?? 3) }); sfx('good'); set({ deco: null }) }
export function storeDeco() { const d = get().deco; if (!d) return; if (d.from) mut(l => { const at = roomOwner(l); at.placed = at.placed.filter(p => p.id !== d.from); l.bag[d.item] = (l.bag[d.item] ?? 0) + 1 }); set({ deco: null }) }
const wake = () => { const l = get().life!, camp = l.ns.phase === 'serving' && campDay(l); if (!camp && P.myHome(l)) { enterHome(l.homeId, true); return get().life! } mut(x => { x.scene = camp ? 'bunk' : 'home'; x.level = 0 }); camp ? place(-1.4, 2.5) : place(4.7, -2.2); set({ inHouse: false }); return get().life! }
export function sleep() { set({ car: null }); mut(l => { S.endDay(l, R); track(l, 'sleep') }); const l = wake(); live.yaw = 0; live.clock = l.minute; set(s => ({ modal: null, near: null, riding: false, fade: s.fade + 1 })); void save(); sfx('good') }
export function skip(months: number) { mut(l => { S.skipTo(l, l.me.ageM + months, R) }); wake(); live.yaw = 0; live.clock = 7 * 60; set(s => ({ modal: null, near: null, riding: false, fade: s.fade + 1 })); void save(); sfx('good') }
export function rest(what: 'shower' | 'tv' | 'nap' | 'milk' | 'meal') {
  if (what === 'milk' && get().life!.me.ageM < 36) babySound('cry')
  mut(l => {
    if (what === 'shower') { bump(l, 'hygiene', 100); bump(l, 'stress', -5); pass(l, 20, 'rest') }
    if (what === 'tv') { bump(l, 'fun', 18); bump(l, 'stress', -10); pass(l, 60, 'rest') }
    if (what === 'nap') { bump(l, 'energy', 35); pass(l, 90, 'rest') }
    if (what === 'milk') { bump(l, 'hunger', 70); bump(l, 'fun', 6); l.people.forEach(p => { if (['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel)) p.bond = clamp(p.bond + 3) }); pass(l, 15, 'rest') }
    if (what === 'meal') { bump(l, 'hunger', 65); bump(l, 'stress', -4); l.people.forEach(p => { if (p.line === 'family' && p.alive) p.bond = clamp(p.bond + 2) }); pass(l, 35, 'rest') }
    track(l, 'rest'); track(l, what)
  }); sfx('good'); toast({ shower: 'Fresh and clean', tv: 'One more episode', nap: 'A good nap', milk: 'Warm milk and a cuddle', meal: 'Dinner together at the round table' }[what])
}

// ---------- mini-games ----------
export const startMini = (mini: Mini) => set({ mini, modal: null })
const level = (l: Life) => ({ preschool: 0, primary: 1, secondary: 2 } as Record<string, number>)[l.school.stage] ?? 3
export function startLesson() { const l = get().life!; l.school.stage === 'preschool' ? startMini({ kind: 'memory', title: 'Circle time', hint: 'Find the matching pairs', ctx: 'lesson', rounds: 4 }) : startMini({ kind: 'quiz', title: 'Today’s lesson', hint: 'Answer to raise your average', ctx: 'lesson', questions: lesson(R, level(l), 4) }) }
export function startHomework() { startMini({ kind: 'quiz', title: 'Homework', hint: 'A little practice at your desk', ctx: 'homework', questions: lesson(R, level(get().life!), 3) }) }
export function startExam(kind: 'psle' | 'secexam') { startMini({ kind: 'quiz', title: kind === 'psle' ? 'PSLE paper' : 'Secondary certificate paper', hint: 'Eight questions. No hints today', ctx: kind, exam: true, questions: lesson(R, kind === 'psle' ? 1 : 2, 8) }) }
export function startInterview(id: string) { startMini({ kind: 'quiz', title: `Interview: ${JOBS.find(j => j.id === id)!.name}`, hint: 'Pick what you would really say', ctx: 'interview:' + id, questions: interview(R) }) }
export function startShift() {
  const l = get().life!, d = JOBS.find(j => j.id === l.job!.id)!
  if (d.mini === 'delivery') { const keys = ['shop', 'club', 'clinic', 'campus', 'school', 'home', 'lift215', 'preschool', 'stall2', 'garden']; const t = keys.sort(() => R() - 0.5).slice(0, 4); mut(x => { x.delivery = { targets: t, done: 0 } }); go('town', PLACES.hub); set({ modal: null, nav: null }); toast('4 parcels loaded. Follow the yellow beam'); return }
  startMini({ ...buildShift(d.mini), ctx: 'shift' })
}
export function deliver() { let fin = false; mut(l => { if (!l.delivery) return; l.delivery.done++; pass(l, 25); if (l.delivery.done >= l.delivery.targets.length) { fin = true; l.delivery = null; S.finishShift(l, 0.9); l.skills.fitness = clamp(l.skills.fitness + 1.5); pass(l, 120) } }); sfx('coin'); toast(fin ? 'All parcels delivered. Shift done' : 'Signed for. On to the next one') }
export function finishMini(score: number) {
  const m = get().mini!; set({ mini: null }); sfx(score >= 0.5 ? 'good' : 'bad'); const pct = Math.round(score * 100), [ctx, arg, arg2] = m.ctx.split(':'); let extra = ''
  mut(l => {
    const sk = l.skills; track(l, 'mini'); if (score >= 0.8) track(l, 'ace'); if (['fishing', 'garden', 'perform', 'volunteer', 'fitness', 'swing', 'homework'].includes(ctx)) track(l, ctx); if (ctx === 'lesson') track(l, 'class:' + l.school.stage)
    switch (ctx) {
      case 'market': { const x = K.sell(l, arg, stallPrices, score); extra = x.n ? `Sold ${x.n} for $${x.total.toFixed(2)}` : 'Nobody bit today. Try kinder prices'; lastSale = x; pass(l, 120, 'rest'); break }
      case 'act': { const a = districtOf(arg)!.acts.find(q => q.id === arg2)!; track(l, 'outing'); bump(l, 'fun', a.fun * (0.6 + score * 0.6)); bump(l, 'stress', -a.calm); sk[a.skill] = clamp(sk[a.skill] + 1.5 + score * 2); for (const p of l.people) if (p.alive && p.hh && l.along) p.bond = clamp(p.bond + 1.5); extra = score >= 0.4 ? a.done : 'Tricky! It gets easier with practice'; pass(l, 60, 'rest'); break }
      case 'silver': { const a = SILVER.find(x => x.id === arg)!; track(l, arg); bump(l, 'fun', 12 + score * 12); bump(l, 'stress', -14); if (arg === 'taichi') { bump(l, 'health', 8); sk.fitness = clamp(sk.fitness + 1.5) } if (arg === 'kakis') l.people.forEach(p => { if (p.rel === 'friend' || p.rel === 'neighbour') p.bond = clamp(p.bond + 6) }); if (arg === 'grandkid') { const k = l.people.filter(p => p.alive && ['grandson', 'granddaughter'].includes(p.rel) && p.ageM >= 24).sort((x, y) => x.bond - y.bond)[0]; if (k) { k.bond = clamp(k.bond + 12); extra = `${k.given} asks when you can do this again` } } if (arg === 'mentor') { l.community += 5; sk.social = clamp(sk.social + 1.5) } if (arg === 'choir') { sk.creativity = clamp(sk.creativity + 3); l.community += 1 } checkBucket(l); extra ||= `${a.name}: a lovely ${l.minute < 720 ? 'morning' : 'afternoon'}`; pass(l, 90, 'rest'); break }
      case 'lesson': { const child = S.years(l.me.ageM) < 17; S.recordLesson(l, score); bump(l, 'stress', 6); bump(l, 'energy', -14); bump(l, 'hunger', -18); l.minute = Math.max(l.minute, child ? 13.5 * 60 : l.minute + 180); l.people.forEach(p => { if (p.rel === 'friend') p.bond = clamp(p.bond + 1.5) }); break }
      case 'homework': l.school.homework = false; l.school.avg = clamp(l.school.avg + score * 2.4); sk.knowledge = clamp(sk.knowledge + 1); bump(l, 'stress', 4); pass(l, 60); break
      case 'psle': case 'secexam': l.queue = l.queue.filter(q => q.kind !== ctx); S.sitPaper(l, ctx, score); break
      case 'interview': if (score >= 0.6) { S.hire(l, arg); l.queue.push({ kind: 'job', title: 'You got the job', text: `${JOBS.find(j => j.id === arg)!.name} at $${S.salary(l).toLocaleString()} a month before CPF${l.job!.partTime ? ', part-time on weekends while you study' : ', Monday to Friday'}. Head to the ${JOBS.find(j => j.id === arg)!.at.toLowerCase()} to start a shift.` }) } pass(l, 45); break
      case 'shift': S.finishShift(l, score); if (l.job?.id === 'hawker') sk.cooking = clamp(sk.cooking + 1.5); pass(l, l.job?.partTime ? 240 : 420, 'rest'); break
      case 'date': { const p = l.people.find(x => x.id === arg)!, d = V.dateScore(l, p, arg2, score); extra = score >= 0.6 ? (d.liked ? `${p.given} loved it. Good choice of place` : `A lovely evening with ${p.given}`) : `A bit awkward, but ${p.given} smiled at the end`; pass(l, 120, 'rest'); break }
      case 'mend': l.love.tension = clamp(l.love.tension - score * 45); l.love.trust = clamp(l.love.trust + (score - 0.3) * 18); l.love.comm = clamp(l.love.comm + score * 10); extra = score >= 0.6 ? 'You both breathe out. That helped' : 'It is a start. Some things take more than one talk'; pass(l, 45, 'rest'); break
      case 'vows': V.marry(l, score); l.queue.push({ kind: 'job', title: 'Just married!', text: `${V.partner(l)!.given} is laughing and crying at once. The room is on its feet. From today you share a home, a budget and the last curry puff.` }); break
      case 'baby': F.careFor(l, arg, arg2 as 'food', score); pass(l, 15, 'rest'); extra = { food: 'Burp! All full', clean: 'Fresh and powdery', rest: 'Fast asleep' }[arg2] ?? ''; break
      case 'kidhw': case 'kidplay': { const k = l.people.find(x => x.id === arg)!; k.bond = clamp(k.bond + 4 + score * 4); if (k.kid) { if (ctx === 'kidhw') k.kid.grade = clamp(k.kid.grade + score * 3); else k.kid.joy = clamp(k.kid.joy + 6) } bump(l, 'fun', 6); pass(l, 45, 'rest'); extra = ctx === 'kidhw' ? `${k.given} says you explain it better than the teacher` : `${k.given} wants to play again immediately`; break }
      case 'biz': { const b = l.biz.find(x => x.id === arg)!; C.workShift(l, b, score); pass(l, 300, 'rest'); extra = `${b.name}: a ${score > 0.8 ? 'brilliant' : score > 0.5 ? 'good' : 'rough'} day`; break }
      case 'theory': S.book(l, 'Theory test fee', -TRANSPORT.theoryFee); if (score >= TRANSPORT.theoryPass) { l.licence.theory = true; extra = 'Theory test passed. Lessons are open at Kranji'; S.say(l, 'Passed the driving theory test') } else extra = 'Not a pass yet. Read up and try again'; pass(l, 50); break
      case 'training': trainingDone(l, score, arg, R); break
      case 'medical': { const f = assess(l, score); l.queue.push({ kind: 'notice', title: `Medical result: ${f}`, text: `You are ${FIT_TEXT[f]}. ${f === 'E' ? 'The board will confirm your exemption.' : 'Your enlistment notice will come when you turn 18, or after your current course.'} Regular workouts before you enlist will make training easier.` }); pass(l, 60); break }
      case 'fittest': { const k = score * 0.75 + l.skills.fitness / 100 * 0.45, t = k > 0.85 ? 3 : k > 0.65 ? 2 : k > 0.42 ? 1 : 0, a = SERVICE.fitnessAward[t]; l.ns.fitTestAge = S.years(l.me.ageM); sk.fitness = clamp(sk.fitness + 2); if (a) S.book(l, 'Fitness test award', a); l.queue.push({ kind: 'notice', title: ['Not a pass yet', 'Fitness test: pass', 'Fitness test: silver', 'Fitness test: gold'][t], text: t ? `You earn $${a}. See you next year.` : 'No worries. Train at the fitness corner and try again next year.' }); pass(l, 45); break }
      case 'swing': bump(l, 'fun', 12 + score * 16); bump(l, 'stress', -8); pass(l, 25); break
      case 'steps': bump(l, 'fun', 20); sk.fitness = clamp(sk.fitness + 3); l.seen.push('steps'); if (score >= 0.34) { S.say(l, 'Took first steps'); l.people.forEach(p => { if (p.line === 'family') p.bond = clamp(p.bond + 6) }) } pass(l, 20); break
      case 'fitness': sk.fitness = clamp(sk.fitness + 1.5 + score * 2.5); bump(l, 'health', 4); bump(l, 'stress', -10); bump(l, 'energy', -14); bump(l, 'hygiene', -20); pass(l, 40); break
      case 'fishing': bump(l, 'fun', 14 + score * 12); bump(l, 'stress', -14); if (score > 0.6) S.say(l, 'Caught and released a fine tilapia'); pass(l, 60, 'rest'); break
      case 'garden': bump(l, 'stress', -12); bump(l, 'fun', 8); l.community += 2; if (score >= 0.5) l.bag.veg = (l.bag.veg ?? 0) + 1; pass(l, 45); break
      case 'cca': { const c = CCAS.find(x => x.id === l.school.cca); if (c) sk[c.skill] = clamp(sk[c.skill] + 2 + score * 2); bump(l, 'fun', 10); l.people.forEach(p => { if (p.rel === 'friend') p.bond = clamp(p.bond + 3) }); pass(l, 90); break }
      case 'perform': sk.creativity = clamp(sk.creativity + 2 + score * 3); bump(l, 'fun', 14); l.community += 1; pass(l, 60); break
      case 'volunteer': l.community += 4; sk.social = clamp(sk.social + 2); bump(l, 'fun', 8); pass(l, 90); break
    }
  })
  const msg: Record<string, string> = { training: `Training done, ${pct}%`, lesson: `Lesson done, ${pct}%`, homework: `Homework done, ${pct}%`, shift: `Shift done, ${pct}%`, swing: 'Higher! Higher!', steps: score >= 0.34 ? 'Your first steps! Everyone is cheering' : 'Wobble, sit, giggle. Try again soon', fitness: 'Good workout', fishing: score > 0.6 ? 'A fine tilapia! You let it go' : 'It got away', garden: score >= 0.5 ? 'You pick a bunch of kai lan to take home' : 'The seedlings are looking better', cca: 'Good session with the team', perform: 'The crowd claps along', volunteer: 'Food packs are ready for 40 homes', interview: score >= 0.6 ? '' : 'Not this time. You can try again' }
  if (ctx === 'interview' && score >= 0.6) mut(l => { if (S.years(l.me.ageM) >= 18 && l.people.filter(p => p.rel === 'friend').length < 16) for (let i = 0; i < 2; i++) V.newFriend(l, R, 'colleague') })
  if (ctx === 'vows') { void save(); live.clock = get().life!.minute; return }
  if (extra || msg[ctx]) toast(extra || msg[ctx]); live.clock = get().life!.minute; void save()
}

// ---------- people ----------
export function chat(p: Person, how: 'chat' | 'joke' | 'gift' | 'help' | 'hug', gift?: string): string {
  let line = ''
  mut(l => {
    const q = l.people.find(x => x.id === p.id)!, first = chatted.get(p.id) !== l.day, k = first ? 1 : 0.2; chatted.set(p.id, l.day); if (first) track(l, 'chat')
    const add = { chat: 5, joke: R() < 0.45 + l.skills.social / 200 || q.traits.includes('funny') ? 8 : -2, gift: 14, help: 8, hug: 7 }[how]
    if (how === 'gift' && gift) { l.bag[gift]--; track(l, 'gift') } if (how === 'joke' && add > 0) track(l, 'joke')
    q.bond = clamp(q.bond + add * (how === 'gift' ? 1 : k)); l.skills.social = clamp(l.skills.social + 0.6 * k); bump(l, 'fun', 5 * k + 1); if (how === 'help') { l.community += k; pass(l, 40) } else pass(l, 12)
    line = how === 'gift' ? 'For me? You shouldn’t have. Thank you!' : how === 'help' ? 'Many hands make light work. Thank you!' : how === 'hug' ? 'Come here, you.' : how === 'joke' ? (add > 0 ? 'Haha! I am stealing that one.' : 'Huh? Oh… I get it. Sort of.') : (first ? 'It was good talking to you.' : 'We have covered a lot today, haven’t we?')
  }); sfx('tap'); return line
}

// ---------- town ----------
export function busTo(id: string) { let ok = false; mut(l => { const y = S.years(l.me.ageM), f = y < 7 ? 0 : S.isStudent(l) ? POLICY.busFare.student : y >= 60 ? POLICY.busFare.senior : POLICY.busFare.adult; ok = f === 0 || M.freeRide(l) || l.cash >= f; if (!ok) return; if (f && !M.freeRide(l)) S.book(l, 'Bus fare', -f); pass(l, 15, 'rest') }); if (!ok) return toast('Not enough for the fare'); set({ modal: null }); go('town', PLACES[id]) }
export function treat() { let ok = false; mut(l => { const cost = S.years(l.me.ageM) >= 60 ? 9 : 18; if (S.years(l.me.ageM) < 18) { l.house.savings = Math.max(0, l.house.savings - cost); ok = true } else if (l.cpf.ma >= cost) { l.cpf.ma -= cost; ok = true } else ok = spend(l, 'Clinic visit', cost); if (ok) { if (l.job && !l.job.workedToday && l.needs.health < 65) { l.job.off = true; l.ledger.unshift({ m: l.month, text: 'Medical leave given for today', amt: 0 }) } bump(l, 'health', 28); bump(l, 'stress', -5); pass(l, 45, 'rest') } }); sfx(ok ? 'good' : 'bad'); toast(ok ? 'Check-up done. You feel better' : 'Not enough for the visit'); set({ modal: null }) }
export function joinPlaza() { mut(l => { const e = S.eventNow(l); if (!e) return; l.joinedEvent = true; l.community += 3; bump(l, 'fun', 25); bump(l, 'stress', -12); bump(l, 'hunger', 20); l.people.forEach(p => { p.bond = clamp(p.bond + 3) }); S.say(l, `Joined ${e.name} at the plaza`); if (S.years(l.me.ageM) >= 18 && l.people.filter(p => p.rel === 'friend').length < 16 && R() < 0.6) { const f = V.newFriend(l, R, 'neighbour', 30); l.queue.push({ kind: 'notice', title: `You met ${f.given}`, text: `You shared a table with ${f.given}, who likes ${f.interests!.join(' and ')}. Look for them around the estate.` }) } pass(l, 90, 'rest') }); sfx('party'); set({ modal: null }); toast('A lovely time with the neighbours') }
export function moveSavings(amt: number) { mut(l => { const a = amt > 0 ? Math.min(l.cash, amt) : -Math.min(l.savings, -amt); if (Math.abs(a) < 0.01) return; l.savings += a; S.book(l, a > 0 ? 'To savings' : 'From savings', -a) }); sfx('coin') }
export function quit() { mut(l => { l.job = null; l.delivery = null; S.say(l, 'Resigned to try something new') }); toast('You resigned') }
export function joinCourse(id: CourseId) { let ok = false; mut(l => { ok = S.enrol(l, id); if (ok) l.queue = l.queue.filter(q => q.kind !== 'pathway') }); if (ok) { sfx('party'); toast(`Enrolled: ${POLICY.education.courses[id].name}. Classes are at Lakeside Campus`); set({ nav: 'campus' }) } }
export function chooseEvent(i: number): string { const q = get().life!.queue[0], c = LIFE_EVENTS.find(e => e.id === q.data)!.choices[i]; mut(l => { S.applyFx(l, c.fx); S.say(l, `${q.title}: ${c.text.toLowerCase()}`) }); sfx('tap'); return c.result }
export function nextCard() { mut(l => { l.queue.shift() }); sfx('tap') }
export function continueAs(id: string) { const n = S.succeed(get().life!, id, R); set({ life: n }); place(0, 1.5); live.clock = n.minute; void save(); sfx('party') }

// ---------- service ----------
export function reportForEnlistment(branch: BranchId) { mut(l => { l.queue.shift(); l.ns.branch = branch; enlist(l, R) }); go('camp'); live.clock = get().life!.minute; void save() }
export function takePosting(id: string) { mut(l => { post(l, id); l.queue.shift() }); sfx('good'); void save() }
export function answerRecall(yes: boolean) { mut(l => { l.queue.shift(); if (yes) l.ns.ict = true }); if (yes) go('camp'); else toast('Deferred. Your unit will call again') }
export function applyVolunteer() { mut(l => volunteer(l)); set({ modal: null }) }
export function campLeave() { let ok = false; mut(l => { if (l.ns.phase === 'serving' && l.ns.leave > 0 && !l.ns.off) { l.ns.leave--; l.ns.off = true; ok = true } }); if (ok) { set({ modal: null }); goHome(); toast('Leave approved. Enjoy the day at home') } }
export function startTraining() {
  const l = get().life!, t = todaysTraining(l); if (l.ns.trained) return toast('Training is finished for today')
  if (t.id === 'course' || t.id === 'nav') { const targets = t.id === 'course' ? ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'] : ['n0', 'n1', 'n2', 'n3', 'n4', 'n5'].sort(() => R() - 0.5).slice(0, 4); mut(x => { x.drill = { kind: t.id as 'course', targets, done: 0 } }); if (t.id === 'course') { place(...CAMP.start); live.yaw = -Math.PI / 2; live.ry = Math.PI / 2 } live.drillT = 0; set({ near: null, modal: null }); toast(t.id === 'course' ? 'Run through every yellow beam!' : 'Use the compass to find four numbered posts'); return }
  startMini({ ...buildShift(t.id), ctx: 'training:' + t.id })
}
export function hitCheckpoint() { const l = get().life!, d = l.drill!; sfx('coin'); if (d.done + 1 < d.targets.length) mut(x => { x.drill!.done++ }); else {
  if (d.kind === 'drive') return endDrive(clamp(1.08 - (d.bumps ?? 0) * 0.13 - Math.max(0, live.drillT - 75) * 0.006, 0.1, 1))
  let len = 0; const pts = [d.kind === 'course' ? CAMP.start : CAMP.board, ...d.targets.map(t => CAMP[t])]; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  const ideal = len / 5.4, easy = d.kind === 'course' ? 1.8 : 2.6; endDrill(clamp(1.2 - (live.drillT / ideal - easy) * 0.16, 0.25, 1)) } }
export function endDrill(score: number) { const d = get().life!.drill; if (!d) return; if (d.kind === 'drive') return endDrive(score); mut(l => { l.drill = null; trainingDone(l, score, d.kind, R) }); live.clock = get().life!.minute; sfx(score > 0.5 ? 'party' : 'bad'); toast(`${d.kind === 'course' ? 'Obstacle course' : 'Navigation walk'} done, ${Math.round(score * 100)}%`); void save() }
export function sickBay() { mut(l => { l.ns.hurt = 0; bump(l, 'health', 22); bump(l, 'stress', -6); pass(l, 60, 'rest') }); sfx('good'); toast('Checked, bandaged and cleared by the medic') }

// ---------- finance ----------
export function toggleCover(k: 'health' | 'life') { mut(l => { l.cover[k] = !l.cover[k] }); const on = get().life!.cover[k]; toast(`${FINANCE[k].name} ${on ? 'started' : 'cancelled'}`) }
export function openCard() { mut(l => { l.card = { limit: Math.round(S.salary(l) * FINANCE.card.limitMonths / 100) * 100, owed: 0, full: true } }); sfx('good'); toast('Card approved. It is used when cash runs short') }
export function cardMode() { mut(l => { if (l.card) l.card.full = !l.card.full }) }
export function payCard() { mut(l => { if (!l.card) return; const a = Math.min(l.card.owed, Math.max(0, l.cash)); if (a <= 0) return; l.card.owed -= a; S.book(l, 'Credit card payment', -a) }); sfx('coin') }
export function closeCard() { mut(l => { if (l.card && l.card.owed < 1) l.card = null }) }
export function takeLoan(amt: number) { const i = FINANCE.loan.yearlyRate / 12, n = FINANCE.loan.months; mut(l => { l.loan = { owed: amt, monthly: Math.ceil(amt * i / (1 - (1 + i) ** -n)) }; S.book(l, 'Personal loan received', amt); S.say(l, `Took a personal loan of $${amt.toLocaleString()}`) }); sfx('coin') }
export function clearLoan() { let ok = false; mut(l => { if (l.loan && l.cash >= l.loan.owed) { S.book(l, 'Personal loan cleared', -l.loan.owed); l.loan = null; ok = true } }); toast(ok ? 'Loan cleared' : 'Not enough cash to clear it yet') }
export function setBudget(v: number) { mut(l => { l.budget = Math.max(0, v) }) }
export function takeLeave() { mut(l => { if (l.job && (l.job.leave ?? 14) > 0) { l.job.leave = (l.job.leave ?? 14) - 1; l.job.off = true; bump(l, 'stress', -10) } }); toast('Leave approved for today') }

// ---------- homes ----------
/** Steps into a home you own or rent. With `bed`, you wake up beside the bed. */
export function enterHome(id: string, bed = false) {
  const h = get().life!.homes.find(x => x.id === id); if (!h) return go('home'); if (h.tenant) return toast('Your tenant lives there now')
  set({ car: null }); let lv = 0, at = arrival(h); if (bed) for (let i = 0; i < h.plan.levels.length; i++) { const b = h.plan.levels[i].items.find(x => x.t === 'bed'); if (b) { lv = i; at = standBy(h.plan, i, b); break } }
  mut(l => { l.at = id; l.level = lv; l.scene = sceneOf(h); l.pos = at }); place(at[0], at[1]); live.yaw = 0; live.ry = Math.PI; if (!bed) sfx('door'); set(s => ({ near: null, riding: false, inHouse: lv > 0, fade: s.fade + 1 }))
}
export const goHome = () => { const l = get().life!; P.myHome(l) && !P.myHome(l)!.tenant ? enterHome(l.homeId) : go('home') }
export function leaveHome() { const l = get().life!, h = l.homes.find(x => x.id === l.at); mut(x => { x.level = 0 }); go('town', PLACES[h ? doorOf(h) : 'home']); if (h && doorOf(h) === 'condo') live.yaw = -Math.PI / 2 }
export function climb(dir: 1 | -1) {
  const l = get().life!, h = l.homes.find(x => x.id === l.at)!, from = l.level, st = h.plan.levels[dir > 0 ? from : from - 1].items.filter(i => i.t === 'stairs').sort((a, b) => { const d = (i: typeof a) => { const [x, z] = itemPos(h.plan, i); return Math.hypot(x - live.x, z - live.z) }; return d(a) - d(b) })[0]; if (!st) return
  const to = from + dir, at = dir > 0 ? cellPos(h.plan, st.x + (st.rot ? 2 : 0), st.z + (st.rot ? 0 : 2)) : standBy(h.plan, to, st); mut(x => { x.level = to; x.pos = at }); place(at[0], at[1]); set(s => ({ near: null, fade: s.fade + 1, inHouse: l.scene === 'lot' })); sfx('door')
}
export function moveInto(id: string) { mut(l => { l.homeId = id; S.say(l, id === 'family' ? 'Moved back to the family flat' : `Moved to ${l.homes.find(h => h.id === id)!.name}`) }); set({ modal: null }); toast('This is home now'); goHome(); void save() }
export function homeThing(t: string) {
  if (t === 'wardrobe') { mut(l => { const now = TOPS.indexOf(l.me.look.top); l.me.look.top = TOPS[(now + 1) % TOPS.length] }); sfx('tap'); return }
  mut(l => { if (t === 'pool') { bump(l, 'fun', 20); bump(l, 'stress', -12); bump(l, 'energy', -8); l.skills.fitness = clamp(l.skills.fitness + 2); pass(l, 40) } if (t === 'pond') { bump(l, 'stress', -12); bump(l, 'fun', 6); pass(l, 15, 'rest') } if (t === 'dining') { bump(l, 'stress', -8); bump(l, 'hunger', 10); pass(l, 20, 'rest') } if (t === 'play') { bump(l, 'fun', 16); l.skills.creativity = clamp(l.skills.creativity + 1); pass(l, 30) } })
  sfx('good'); toast({ pool: 'Ten laps and a long float', pond: 'The koi know you by now', dining: 'Kopi and biscuits at your own table', play: 'A tower, a race track, a small explosion' }[t] ?? '')
}
export function buyListing(x: P.Listing, price: number, share: number, plan: Plan) { let id = ''; mut(l => { const t = homeType(x.type), q = P.quote(l, t, price, x.how, share); if (!q.problem) id = P.buy(l, t, x.name, price, x.how, q, plan, R, x.condition).id }); if (id) { sfx('party'); set({ modal: null }); void save() } }
export function applyFlat(type: string, project: string, price: number, wait: number) { mut(l => P.applyBto(l, type, project, price, wait)); sfx('good'); toast('Application sent. The ballot is next month') }
export function openBallot() { let ok = false; mut(l => { ok = P.drawBallot(l, R).ok }); sfx(ok ? 'party' : 'bad'); void save(); return ok }
export function pickFloor(f: number) { mut(l => { P.bookFlat(l, f); l.queue.shift() }); sfx('good'); toast('Flat booked. Building starts soon'); void save() }
export function dropFlat(card = false) { mut(l => { l.bto = null; if (card) l.queue.shift(); S.say(l, 'Gave up a new flat') }) }
export function collectKeys(share: number, plan: Plan) { let ok = false; mut(l => { const b = l.bto!, t = homeType(b.type), q = P.quote(l, t, b.price, 'bto', share); if (q.problem) return; l.queue.shift(); P.buy(l, t, b.project, b.price, 'bto', q, plan, R); l.bto = null; ok = true }); if (ok) { sfx('party'); void save() } }
export function rentPlace(type: string) { let id = ''; mut(l => { id = P.rentHome(l, homeType(type), type === 'room' ? 'Room at Blk 215' : 'Blk 215 rental', R).id }); set({ modal: null }); sfx('good'); enterHome(id); toast('Welcome to your new place'); void save() }
const leaveIfInside = (id: string) => { const l = get().life!; if (l.at === id && ['own', 'lot'].includes(l.scene)) leaveHome() }
export function giveUpLease(id: string) { leaveIfInside(id); mut(l => P.endLease(l, id)); toast('Lease ended. Your things are in your bag') }
export function sellHome(id: string) { leaveIfInside(id); mut(l => P.sell(l, id)); sfx('coin'); toast('Sold. Your furniture is in your bag'); void save() }
export function letHome(id: string) { leaveIfInside(id); mut(l => { const h = l.homes.find(x => x.id === id)!; h.tenant = h.tenant ? 0 : P.letPrice(l, h) }); sfx('coin') }
export function fixHome(id: string) { mut(l => P.repair(l, id)); sfx('good'); toast('Good as new') }
export function beginWorks(id: string, draft: Plan, cid: string) { mut(l => P.startWorks(l, id, draft, cid)); set({ builder: null }); sfx('party'); const l = get().life!, h = l.homes.find(x => x.id === id)!; if (l.at === id && !h.works) mut(x => { x.level = Math.min(x.level, h.plan.levels.length - 1); }); if (l.at === id && ['own', 'lot'].includes(l.scene) && !h.works) enterHome(id); toast(h.works ? 'Contractor hired. Sleep to let time pass' : 'Built. Go and take a look'); void save() }

// ---------- love and family ----------
const quiz = (rows: [string, string, string[]][], n: number): Question[] => shuffle(R, rows).slice(0, n).map(([q, a, w]) => ({ q, answer: a, options: shuffle(R, [a, ...w]) }))
export function goOnDate(id: string, idea: string) { const l = get().life!, p = l.people.find(x => x.id === id)!, d = DATES.find(x => x.id === idea)!; if (V.dateBlock(l, p)) return; if (l.cash + l.savings < d.cost) return toast('Not enough cash for that'); startMini({ kind: 'quiz', title: d.name, hint: `An evening with ${p.given}`, ctx: `date:${id}:${idea}`, questions: quiz(TALKS, 3) }) }
export function askOut(id: string): string { const l = get().life!, p = l.people.find(x => x.id === id)!; if (V.open(l, p)) return ''; mut(x => { x.seen.push('no:' + id) }); return 'That is kind of you, but I would rather stay friends. I hope that is okay.' }
export function becomeCouple(id: string): string { const l = get().life!, p = l.people.find(x => x.id === id)!; if (!V.canCommit(l, p)) return 'Let us not rush. I like where this is going.'; mut(x => V.commit(x, x.people.find(q => q.id === id)!)); sfx('party'); void save(); return 'I was hoping you would ask. Yes!' }
export function proposeWith(ring: string): string { const l = get().life!; if (V.proposeBlock(l)) return ''; let ok = false; mut(x => { ok = V.propose(x, ring) }); if (!ok) { toast('Not enough for that ring'); return '' } sfx('party'); void save(); return 'Yes. Yes! Of course, yes!' }
export function planWedding(v: string, g: number, o: string, m: number) { let ok = false; mut(l => { ok = V.bookWedding(l, v, g, o, m) }); if (ok) { sfx('party'); toast(`Booked. The big day is in ${m} month${m > 1 ? 's' : ''}`) } else toast('Not enough for this plan yet') }
export function attendWedding() { mut(l => { l.queue.shift() }); go('wedding') }
export function mend() { startMini({ kind: 'quiz', title: 'Talk it through', hint: 'Listen first. Find the reply that helps', ctx: 'mend', questions: quiz(MENDS, 3) }) }
export function loveStep(k: 'part' | 'separate' | 'reconcile' | 'divorce') { mut(l => { if (k === 'part') V.partWays(l); if (k === 'separate') V.separate(l); if (k === 'reconcile') V.reconcile(l); if (k === 'divorce') V.divorce(l) }); sfx(k === 'reconcile' ? 'good' : 'tap'); void save() }
export function setLooking(v: 'men' | 'women' | 'all') { mut(l => { l.love.looking = v }) }
export function sayHello(i: number) { mut(l => { const p = V.profiles(l)[i]; if (p && !l.people.some(q => q.id === p.id)) l.people.push(p) }); sfx('good'); toast('They said hello back. Look for them around the estate') }
export function babyCare(id: string, what: 'food' | 'clean' | 'rest' | 'cuddle') { if (what === 'cuddle') { babySound('giggle'); mut(l => { F.careFor(l, id, 'cuddle', 1); pass(l, 10, 'rest') }); return } startMini(what === 'food' ? { kind: 'timing', title: 'Milk time', hint: 'Tilt the bottle just right', ctx: `baby:${id}:food`, rounds: 3, cta: 'Tilt' } : what === 'clean' ? { ...buildShift('nappy'), ctx: `baby:${id}:clean` } : { kind: 'sequence', title: 'Lullaby', hint: 'Repeat the tune softly', ctx: `baby:${id}:rest`, rounds: 2 }) }
export function withKid(id: string, what: 'kidhw' | 'kidplay') { const k = get().life!.people.find(p => p.id === id)!, y = S.years(k.ageM); startMini(what === 'kidhw' ? { kind: 'quiz', title: `Homework with ${k.given}`, hint: 'Work it out together', ctx: `kidhw:${id}`, questions: lesson(R, y < 13 ? 1 : 2, 3) } : { kind: 'memory', title: `Playtime with ${k.given}`, hint: 'Find the pairs together', ctx: `kidplay:${id}`, rounds: 5 }) }
export function checkup() { mut(l => { if (l.pregnancy) { l.pregnancy.checks++; l.pregnancy.due = false; l.love.trust = clamp(l.love.trust + 3); bump(l, 'stress', -6); pass(l, 60, 'rest') } }); sfx('good'); toast('A strong little heartbeat. All is well') }
export function babyJab() { let n = ''; mut(l => { const b = F.jabDue(l); if (b) { b.kid!.jabs++; b.kid!.care.cuddle = clamp(b.kid!.care.cuddle - 15); n = b.given; pass(l, 40, 'rest') } }); babySound('cry'); toast(`${n} was very brave. A sticker for each arm`) }
export function tryForBaby(on: boolean) { mut(l => { if (!on || !F.tryBlock(l)) l.trying = on }); toast(on ? 'You decide together to try for a baby' : 'You decide together to wait') }
export function applyAdoption() { let ok = false; mut(l => { if (!F.adoptBlock(l)) { const [a, b] = [5, 11]; l.adoption = a + Math.floor(R() * (b - a + 1)); ok = true } }); if (ok) toast('Application sent. The agency will visit, then call') }
export function welcomeBaby(names: { given: string; sex: 'female' | 'male' }[]) { mut(l => { l.queue.shift(); F.birth(l, R, names) }); babySound('cry'); sfx('party'); void save() }
export function welcomeAdopted(c: { given: string; sex: 'female' | 'male'; ageM: number }) { mut(l => { l.queue.shift(); F.finishAdoption(l, R, c) }); sfx('party'); void save() }
export function pauseAdoption() { mut(l => { l.queue.shift(); l.adoption = null }) }
export function chooseFamilyEvent(i: number): string { let t = ''; mut(l => { t = F.chooseFamily(l, l.queue[0].data!, i) }); sfx('tap'); return t }
export function enrolChild(pickId: string) { mut(l => { F.enrolKid(l, l.queue[0].data!, pickId); l.queue.shift() }); sfx('good') }
export function kidBirthday(cost: number, joy: number) { mut(l => { const k = l.people.find(p => p.id === l.queue[0].data); if (cost) P.payOut(l, 'Birthday party', cost); if (k?.kid) { k.kid.joy = clamp(k.kid.joy + joy); k.bond = clamp(k.bond + joy * 0.7); S.say(l, `Celebrated ${k.given}’s birthday`) } l.queue.shift() }); sfx('party') }
export function familyOuting(o: { name: string; cost: number; bond: number; hours: number }) { mut(l => { F.outing(l, o.cost, o.bond, o.name); pass(l, o.hours * 60, 'rest') }); sfx('party'); set({ modal: null }); toast(`${o.name}. A day to remember`); live.clock = get().life!.minute }
export function setHousehold(p: Partial<Pick<Life, 'helper' | 'meals' | 'along' | 'support'>>) { mut(l => Object.assign(l, p)) }
export function setChore(c: string, id: string) { mut(l => { if (id) l.chores[c] = id; else delete l.chores[c] }) }
export function inviteHome(id: string, on: boolean) { mut(l => { const p = l.people.find(x => x.id === id)!; p.hh = on; p.bond = clamp(p.bond + (on ? 8 : -2)); S.say(l, on ? `${p.given} moved in with you` : `${p.given} moved back home`) }) }
export function addFund(id: string, amt: number) { mut(l => { const k = l.people.find(p => p.id === id)!; const a = Math.min(amt, Math.max(0, l.cash)); if (a > 0) { S.book(l, `Education fund for ${k.given}`, -a); k.kid!.fund += a } }); sfx('coin') }
export function takeFamilyLeave() { mut(l => { if (l.job && l.familyLeave > 0) { l.familyLeave--; l.job.off = true; bump(l, 'stress', -8) } }); toast('Family leave approved for today') }
export function switchMember(id: string) { mut(l => F.switchTo(l, id, R)); const l = get().life!; set({ modal: null, near: null, nav: null, riding: false }); live.clock = l.minute; goHome(); toast(`You are now ${l.me.given}`); void save() }

// ---------- businesses ----------
const biz = (id: string, f: (l: Life, b: Life['biz'][number]) => void) => mut(l => { const b = l.biz.find(x => x.id === id); if (b) f(l, b) })
export function startBiz(type: string, name: string, extra: number, where = 'town') { const l = get().life!, t = bizType(type); if (C.openBlock(l, t)) return; mut(x => { C.openBiz(x, type, name, extra, R, where) }); sfx('party'); void save(); toast(`${name} is registered`) }
export function tuneBiz(id: string, p: Partial<Pick<Life['biz'][number], 'price' | 'ads' | 'auto' | 'supplier' | 'name'>>) { biz(id, (_, b) => { if (p.supplier && p.supplier !== b.supplier) { b.deal = 0; b.dealAt = -99 } Object.assign(b, p) }) }
export function bizMoney(id: string, amt: number) { biz(id, (l, b) => C.draw(l, b, amt)); sfx('coin') }
export function stockUp(id: string, n: number) { let ok = false; biz(id, (_, b) => { ok = C.restock(b, n) }); sfx(ok ? 'coin' : 'bad'); if (!ok) toast('Not enough in the business account') }
export function hireFor(id: string, i: number) { biz(id, (l, b) => { const s = staffPool(l, b)[i]; if (s && !b.staff.some(x => x.id === s.id)) C.hireStaff(b, structuredClone(s)) }); sfx('good') }
const pools = new Map<string, ReturnType<typeof C.applicants>>()
/** The same three applicants until the month changes. */
export function staffPool(l: Life, b: Life['biz'][number]) { const k = `${b.id}:${l.month}`; let p = pools.get(k); if (!p) { pools.clear(); pools.set(k, p = C.applicants(l, b, R)) } return p }
export function staffPay(id: string, sid: string, d: number) { biz(id, (_, b) => { const s = b.staff.find(x => x.id === sid)!; s.wage = Math.max(400, s.wage + d); s.mood = clamp(s.mood + Math.sign(d) * 4) }) }
export function letGo(id: string, sid: string) { biz(id, (_, b) => { const s = b.staff.find(x => x.id === sid)!; b.cash -= s.wage; b.staff = b.staff.filter(x => x !== s); b.staff.forEach(x => { x.mood = clamp(x.mood - 5) }) }) }
export function haggle(id: string, ask: number): boolean { let ok = false; biz(id, (l, b) => { ok = R() < C.dealChance(l, b, ask); b.dealAt = l.month; if (ok) b.deal = Math.max(b.deal, ask); l.skills.social = clamp(l.skills.social + 0.8) }); sfx(ok ? 'good' : 'bad'); return ok }
export function growBiz(id: string, where = 'town') { biz(id, (l, b) => { if (!C.expandBlock(l, b)) C.expand(l, b, where) }); sfx('party') }
export function leaveBiz(id: string) { mut(l => C.sellBiz(l, id)); const l = get().life!; if (l.scene.startsWith('biz') && l.at === id) go('town', PLACES.unit0); sfx('coin'); void save() }
export function workBiz(id: string) { const l = get().life!, b = l.biz.find(x => x.id === id)!; if (b.worked) return toast('You have done your part today'); if (b.wait) return toast('Waiting for the food licence'); if (l.minute > 20 * 60) return toast('Too late to start today'); startMini({ ...buildShift(bizType(b.type).mini), title: b.name, ctx: 'biz:' + id }) }
export function enterBiz(id: string) { const b = get().life!.biz.find(x => x.id === id)!, kind = bizType(b.type).kind; mut(l => { l.at = id; if (isOutdoor(l.scene)) l.door = { scene: l.scene, pos: [live.x, live.z] } }); set({ modal: null }); go(kind === 'food' ? 'bizfood' : kind === 'shop' ? 'bizshop' : 'bizoffice') }
// ---------- investments ----------
export function trade(id: string, amt: number) { let ok = false; mut(l => { ok = M.invest(l, id, amt) }); sfx(ok ? 'coin' : 'bad'); if (!ok) toast(amt > 0 ? 'Not enough cash, or below the $50 minimum' : 'Nothing to sell') }
// ---------- getting around ----------
export function setPass(on: boolean) { mut(l => { l.pass = on }) }
export const farFare = (l: Life) => M.freeRide(l) ? 0 : TRANSPORT.mrt[M.fareKind(l)]
export function rideTo(scene: string, spot?: [number, number], how: 'mrt' | 'taxi' = 'mrt') { const l = get().life!, from = l.scene, cost = how === 'mrt' ? farFare(l) : TRANSPORT.taxi.flag + (scene === from ? TRANSPORT.taxi.town : TRANSPORT.taxi.far); if (l.cash < cost) return toast('Not enough for the fare'); mut(x => { if (cost) S.book(x, how === 'mrt' ? 'MRT fare' : 'Taxi fare', -cost); pass(x, how === 'mrt' ? 25 : scene === from ? 6 : 14, 'rest'); if (how === 'mrt') x.needs.stress = clamp(x.needs.stress + 1) }); set({ modal: null }); go(scene, spot); live.clock = get().life!.minute }
export function getIn(type: string) { const l = get().life!; if (!['town', 'lot', 'city', 'orchard'].includes(l.scene)) return toast('Bring it out when you are outdoors'); live.speed = 0; live.steer = 0; set({ car: type, riding: false, modal: null, near: null }); sfx('door') }
export function getOut() { live.speed = 0; set({ car: null }); sfx('door') }
export function driveTo(scene: string, spot?: [number, number]) { const c = get().car; mut(l => pass(l, 12, 'rest')); set({ modal: null }); go(scene, spot); set({ car: c }); live.clock = get().life!.minute }
export function theoryTest() { startMini({ kind: 'quiz', title: 'Driving theory test', hint: 'Six questions. Get at least five right', ctx: 'theory', exam: true, questions: quiz(ROAD_RULES, 6) }) }
export function startDrive(cls: VClass, test: boolean) {
  const l = get().life!, fee = test ? TRANSPORT.testFee : TRANSPORT.lessonFee; if (l.cash < fee) return toast('Not enough for the fee'); if (l.minute > 19 * 60) return toast('The circuit closes at 7 pm')
  mut(x => { S.book(x, test ? 'Driving test fee' : 'Driving lesson', -fee); x.drill = { kind: 'drive', cls, test, bumps: 0, done: 0, targets: ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'] } }); place(...TRACK.start); live.ry = Math.PI / 2; live.yaw = -Math.PI / 2; live.drillT = 0; live.speed = 0; live.steer = 0; set({ modal: null, near: null, car: cls === 'car' ? 'small' : 'scooter' }); toast('Follow the yellow beams. Stop fully at the stop lines and in the bay')
}
export function crash() { const now = performance.now(); if (now - live.bumpAt < 900) return; live.bumpAt = now; sfx('bad'); if (get().life?.drill?.kind === 'drive') mut(l => { l.drill!.bumps = (l.drill!.bumps ?? 0) + 1 }) }
function endDrive(score: number) {
  const d = get().life!.drill!, k = d.cls!, ok = score >= TRANSPORT.testPass; mut(l => { l.drill = null; pass(l, 60); if (d.test) { if (ok) { l.licence[k] = true; S.say(l, `Got a ${k === 'car' ? 'car' : 'motorcycle'} licence`); l.queue.push({ kind: 'job', title: 'You can drive!', text: `Test passed with ${Math.round(score * 100)}%. Your ${k === 'car' ? 'car' : 'motorcycle'} licence arrives with a very serious photo.` }) } } else if (score > 0.3) l.licence.lessons[k]++ })
  set({ car: null }); place(...TRACK.office); live.yaw = Math.PI; live.clock = get().life!.minute; sfx(ok ? 'party' : 'bad'); if (!d.test || !ok) toast(d.test ? `${Math.round(score * 100)}%. You need ${TRANSPORT.testPass * 100}% to pass` : score > 0.3 ? `Lesson done, ${Math.round(score * 100)}%` : 'Lesson stopped early'); void save()
}
export function buyRide(type: string, loan: boolean) { let ok = false; mut(l => { ok = M.buyVehicle(l, type, loan, R) }); if (ok) { sfx('party'); set({ modal: null }); toast(`The ${vehicleType(type).name} is yours`); void save() } }
export function sellRide(id: string) { mut(l => M.sellVehicle(l, id)); set({ car: null }); sfx('coin') }
export function renewRide(id: string) { let ok = false; mut(l => { ok = M.renewCoe(l, id) }); toast(ok ? 'COE renewed for ten years' : 'Not enough for the renewal') }
export function serviceRide(id: string) { mut(l => { const v = l.vehicles.find(x => x.id === id)!; P.payOut(l, 'Vehicle servicing', M.serviceCost(v)); v.cond = 100 }); sfx('good') }
export { CITY, TRACK }

// ---------- stars, dress-up and holidays ----------
export function catchOrb(n: number, gold = false) { mut(l => { if (l.fun.orbs.includes(n)) return; l.fun.orbs.push(n); earn(l, gold ? FUN.gold : FUN.orb); track(l, 'orb'); if (gold) track(l, 'gold') }); live.pop = performance.now(); sfx(gold ? 'gold' : 'star'); if (gold) toast(`Golden star! +${FUN.gold}`) }
export function bounced() { sfx('boing'); mut(l => { track(l, 'bounce'); if (S.years(l.me.ageM) >= 55) track(l, 'oldbounce'); bump(l, 'fun', 2) }) }
export const didJump = () => mut(l => track(l, 'jump'))
export const walked = (m: number) => mut(l => track(l, 'walk', m))
export function strokeCat() { mut(l => { track(l, 'petcat'); bump(l, 'fun', 6); bump(l, 'stress', -6) }); sfx('good'); toast('Kopi purrs like a small motorbike') }
export function visitGrove() { const l = get().life!, a = l.ancestors; mut(x => { track(x, 'grove'); bump(x, 'stress', -12) }); sfx('good'); toast(a.length ? `You sit under ${a[a.length - 1].name.split(' ')[0]}’s tree for a while` : 'One day there will be a tree here for each of your family') }
export function wear(id: string) { let ok = false; mut(l => { ok = unlock(l, id) }); sfx(ok ? 'good' : 'bad'); if (!ok) toast(`You need ${UNLOCKS.find(u => u.id === id)!.cost} stars for that`) }
export const travellers = (l: Life) => l.people.filter(p => p.alive && p.hh && p.ageM >= 12).slice(0, TRAVEL.familyMax - 1)
export function tripCost(l: Life, id: string, family: boolean) { const t = tripOf(id); return l.mode === 'sandbox' ? 0 : Math.round(t.cost * (1 + (family ? travellers(l).reduce((n, p) => n + (p.ageM < 144 ? TRAVEL.childRate : 1), 0) : 0)) * (l.mode === 'cozy' ? 0.6 : 1)) }
export function tripBlock(l: Life, id: string, family: boolean): string | null { const t = tripOf(id); if (S.years(l.me.ageM) < TRAVEL.minAge) return `From age ${TRAVEL.minAge}`; if (l.ns.phase === 'serving' || l.ns.ict) return 'After your service'; if (l.pregnancy && l.pregnancy.who === l.me.id && l.pregnancy.months >= 7) return 'After the baby arrives'; if (l.trip || l.drill || l.delivery || l.scene === 'wedding') return 'Finish what you are doing first'; if (l.minute > 17 * 60) return 'Leave before 5 pm'; if (l.job && !l.job.partTime && (l.job.leave ?? 14) < t.leave) return `Needs ${t.leave} days of leave`; if (l.cash + l.savings < tripCost(l, id, family)) return 'Not enough cash and savings'; return null }
export function startTrip(id: string, family: boolean) { const l0 = get().life!; if (tripBlock(l0, id, family)) return; mut(l => { const t = tripOf(id), c = tripCost(l, id, family); if (c) P.payOut(l, `Holiday: ${t.place}`, c); if (l.job) { if (!l.job.partTime) l.job.leave = (l.job.leave ?? 14) - t.leave; l.job.off = true } l.along = family; l.trip = { id, found: [] }; l.minute = Math.max(l.minute, 9 * 60); S.say(l, `Holiday in ${t.place}`) }); set({ modal: null }); go('trip'); live.clock = get().life!.minute; live.yaw = 0; live.ry = Math.PI; toast(`Welcome to ${tripOf(id).place}. Find five photo spots`); void save() }
export function snap(spot: string) { const l0 = get().life!; if (!l0.trip || l0.trip.found.includes(spot)) return toast('You already have this one'); let all = false; mut(l => { const T = l.trip!, key = `${T.id}:${spot}`, first = !l.album.includes(key); T.found.push(spot); if (first) l.album.push(key); earn(l, first ? TRAVEL.stars : 1); bump(l, 'fun', 12); bump(l, 'stress', -8); for (const p of l.along ? travellers(l) : []) { const q = l.people.find(x => x.id === p.id)!; q.bond = clamp(q.bond + 3); if (q.kid) q.kid.joy = clamp(q.kid.joy + 4) } if (T.found.length === 5) { all = true; earn(l, first ? TRAVEL.allBonus : 5); if (l.love.partner && l.along) { l.love.tension = clamp(l.love.tension - 20); l.love.last = l.month } } checkFeats(l); checkBucket(l); pass(l, 20, 'rest') }); sfx('snap'); set(s => ({ flash: s.flash + 1 })); toast(all ? 'All five photos! What a holiday' : 'Say “kaya toast!” Photo saved'); live.clock = get().life!.minute }
export function endTrip() { mut(l => { l.trip = null; l.minute = Math.max(l.minute, 18 * 60); bump(l, 'energy', -20) }); goHome(); live.clock = get().life!.minute; toast('Home again. Your own pillow!'); void save() }
// ---------- retirement and legacy ----------
export function startSilver(id: string) { const a = SILVER.find(x => x.id === id)!; startMini({ kind: a.kind, title: a.name, hint: a.hint, ctx: 'silver:' + id, rounds: a.rounds, cta: a.cta }) }
export function retireNow() { set({ modal: null }); mut(l => { l.job = null; l.delivery = null; l.retired = true; S.say(l, 'Retired, and slept until nine'); earn(l, 20); l.queue.push({ kind: 'job', title: 'Happy retirement!', text: 'Your colleagues sing badly and mean every word. No more alarms. There is tai chi at the plaza, a bucket list in the Legacy app, and a whole estate that is glad to see you more. You can still work or run a business any time you like.' }) }); sfx('party') }
export function setPayFrom(y: number) { mut(l => { l.payFrom = clamp(y, LEGACY.payoutFrom[0], LEGACY.payoutFrom[1]) }) }
export function retirementTopUp(a: number) { let n = 0; mut(l => { n = topUp(l, a) }); sfx(n ? 'coin' : 'bad'); if (!n) toast('No cash to add right now') }
export function sign(w: Parameters<typeof signWill>[1]) { let ok = false; mut(l => { ok = signWill(l, w); checkFeats(l); checkBucket(l) }); sfx(ok ? 'good' : 'bad'); toast(ok ? 'Signed and witnessed' : 'Not enough cash for the fee'); void save(); return ok }
export function letLead(id: string) { if (!F.canSwitch(get().life!, get().life!.people.find(p => p.id === id))) return toast('Finish what you are doing first'); switchMember(id) }
export function callCousin() { let id = ''; mut(l => { id = distantCousin(l, R).id }); continueAs(id) }

// ---------- districts and the community market ----------
let stallPrices: Record<string, number> = {}
export let lastSale: ReturnType<typeof K.sell> | null = null
export function doAct(area: string, id: string) { const a = districtOf(area)!.acts.find(x => x.id === id)!, l = get().life!; if (S.years(l.me.ageM) < 4) return toast('A bit older first'); if (l.minute > 21 * 60) return toast('Closed for the night'); if (a.cost) { let ok = false; mut(x => { ok = spend(x, a.name, a.cost) }); if (!ok) return toast(`It costs $${a.cost}`); sfx('coin') } startMini({ kind: a.kind, title: a.name, hint: a.hint, ctx: `act:${area}:${id}`, rounds: a.rounds, cta: a.cta }) }
export function mazeBell() { const l = get().life!, key = 'maze' + l.day; if (l.seen.includes(key)) return toast('Ding! You found it again'); mut(x => { x.seen = x.seen.filter(s => !s.startsWith('maze')); x.seen.push(key); earn(x, 8); track(x, 'outing'); bump(x, 'fun', 15) }); sfx('gold'); toast('Ding! You solved the maze. +8 stars') }
export function makeGoods(id: string) { let n = 0; mut(l => { n = K.make(l, id); if (n) pass(l, makeOf(id).minutes, 'rest') }); sfx(n ? 'good' : 'bad'); if (n) toast(`You made ${n} ${makeOf(id).name.toLowerCase()}`); live.clock = get().life!.minute }
export function openStall(area: string, prices: Record<string, number>) { const l = get().life!; if (l.marketDay === l.day) return toast('One market a day. Come back tomorrow'); if (l.minute > 20.5 * 60) return toast('The market is packing up'); let ok = false; mut(x => { ok = spend(x, 'Market pitch', x.mode === 'sandbox' ? 0 : 10) }); if (!ok) return toast('The pitch costs $10'); stallPrices = prices; startMini({ ...buildShift('change'), title: 'Your market stall', hint: 'Give the right change to keep the queue moving', ctx: 'market:' + area }) }
export function buyGoods(area: string, key: string) { let ok = false; mut(l => { ok = K.buyFrom(l, area, key) }); sfx(ok ? 'coin' : 'bad'); if (!ok) toast('Not enough cash for that') }
export { DISTRICTS }
