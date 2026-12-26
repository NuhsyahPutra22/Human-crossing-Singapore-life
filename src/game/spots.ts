/** Everything the player can walk up to and use, with labels that depend on age, time and situation. */
import { JOBS, STALLS } from '../config/content'
import { PLACES } from '../world/town'
import * as S from './sim'
import type { Life } from './types'
import { CAMP } from '../world/camp'
import { itemPos, doorOf, isLanded, arrival } from '../world/house'
import { sizeOf } from './plan'
import { myHome } from './property'
import { fussy, jabDue } from './household'
import { campDay, inBasic, mustServeFirst, todaysTraining } from './service'
import { CITY, TRACK } from '../world/city'
import { active, sitesOf } from './company'
import { currentTask, type Task } from './guide'
import { DISTRICTS } from '../config/districts'
import { tip } from './market'
import { doAct, mazeBell } from './store'
import { bizType } from '../config/business'
import { enterBiz, workBiz, babyJab, checkup, climb, enterHome, goHome, homeThing, leaveHome, deliver, go, mut, rest, startHomework, startLesson, startMini, sickBay, startShift, startTraining, toast, useGame } from './store'
import { sfx } from './audio'
import { track } from './fun'
import { endTrip, snap, strokeCat, visitGrove } from './store'
import { TRIPS, tripOf } from '../config/travel'
export interface Spot { id: string; scene: string; x: number; z: number; r?: number; label: (l: Life) => string | null; run: (l: Life) => void }
const open = (m: any) => useGame.setState({ modal: m }), age = (l: Life) => S.years(l.me.ageM)
export const PLACE_IN: Record<string, Record<string, [number, number]>> = { town: PLACES, camp: CAMP, city: CITY, track: TRACK, ...Object.fromEntries(DISTRICTS.map(d => [d.id, { ...d.at, unit0: d.units[0], unit1: d.units[1], unit2: d.units[2] }])), get trip() { const t = useGame.getState().life?.trip; return t ? Object.fromEntries(tripOf(t.id).spots.map((s, i) => ['p' + i, [s[1], s[2]] as [number, number]])) : {} } }
const COLORS = ['#ff6b57', '#1f8f86', '#5a57c9', '#e0a800']
/** Businesses with a shopfront in the estate, in unit order. */
export const shopfronts = (l: Life, area = 'town') => active(l).map((b, i) => ({ b, color: COLORS[i % 4] })).filter(x => bizType(x.b.type).kind !== 'home' && sitesOf(x.b).includes(area)).slice(0, area === 'town' ? 4 : 3).map(x => ({ id: x.b.id, name: x.b.name, color: x.color }))
const at = (id: string, label: Spot['label'], run: Spot['run'], r?: number, key = id): Spot => ({ id, scene: 'town', x: PLACES[key][0], z: PLACES[key][1], r, label, run })
const inn = (scene: string, id: string, x: number, z: number, label: Spot['label'], run: Spot['run'], r?: number): Spot => ({ id: scene + ':' + id, scene, x, z, r, label, run })
export const schoolOpen = (l: Life) => !S.isWeekend(l) && l.minute >= 6.5 * 60 && l.minute < 14 * 60
export const shiftDue = (l: Life) => !!l.job && !l.job.workedToday && !l.job.off && (l.job.partTime ? S.isWeekend(l) : !S.isWeekend(l))
const jobAt = (l: Life, spot: string) => !!l.job && JOBS.find(j => j.id === l.job!.id)!.spot === spot
const workHere = (l: Life, spot: string) => jobAt(l, spot) && !l.job!.workedToday && !l.delivery
const shiftRun = (l: Life) => { if (!shiftDue(l)) return toast(l.job!.partTime ? 'Your part-time shifts are on weekends' : 'It is your day off'); if (l.minute > 18 * 60) return toast('Too late to start a shift today'); startShift() }
const byLift = (l: Life, place: string) => { const all = l.homes.filter(h => doorOf(h) === place && !h.tenant); return all.find(h => h.id === l.homeId) ?? all[0] }
const LABEL: Record<string, string> = { pool: 'Swim', pond: 'Feed the koi', dining: 'Sit down for kopi', play: 'Play', wardrobe: 'Change your outfit' }, SAME: Record<string, string> = { bed: 'home:bed', kitchen: 'home:stove', bath: 'home:shower', sofa: 'home:sofa', desk: 'home:desk', beds: 'garden' }
/** Things to use inside a home you own, worked out from its floor plan. */
function homeSpots(l: Life): Spot[] {
  const h = l.homes.find(x => x.id === l.at); if (!h) return []
  const out: Spot[] = [], p = h.plan, scene = l.scene, [ax, az] = arrival(h)
  if (l.level === 0) out.push({ id: 'own:exit', scene, x: ax, z: isLanded(h) ? p.d / 2 + 3.4 : az, r: 0.9, label: () => isLanded(h) ? 'Go to town' : 'Go downstairs', run: leaveHome })
  const add = (i: typeof p.levels[0]['items'][0], label: Spot['label'], run: Spot['run'], id: string) => { const [x, z] = itemPos(p, i), [w, d] = sizeOf(i); out.push({ id, scene, x, z, r: Math.max(w, d) / 2 + 0.55, label, run }) }
  p.levels[l.level]?.items.forEach((i, n) => { const id = `own:${i.t}${n}`; if (i.t === 'stairs') return add(i, () => 'Go upstairs', () => climb(1), id); const s = SAME[i.t] && SPOTS.find(q => q.id === SAME[i.t]); if (s) return add(i, s.label, s.run, id); if (LABEL[i.t]) add(i, () => LABEL[i.t], () => homeThing(i.t), id) })
  if (l.level > 0) p.levels[l.level - 1].items.forEach((i, n) => { if (i.t === 'stairs') add(i, () => 'Go downstairs', () => climb(-1), 'own:down' + n) })
  return out
}
export const homeNav = (l: Life) => { const h = myHome(l); return h && !h.tenant ? doorOf(h) : 'home' }
const campExit = (l: Life) => l.ns.trained && (l.ns.ict || l.ns.phase !== 'serving' || l.day % 7 === 4) || l.ns.off || !campDay(l)
const higher = (l: Life) => ['ite', 'poly', 'jc', 'uni', 'cert'].includes(l.school.stage)
export const SPOTS: Spot[] = [
  inn('ward', 'cot', 2.2, -1.4, () => 'Wave at the other babies', () => { sfx('good'); toast('A tiny fist waves back'); mut(l => { l.skills.social += 1 }) }),
  inn('ward', 'exit', 0, 3.2, () => 'Go home with your family', () => go('home', [1.6, 1.4]), 1.4),
  // home
  inn('home', 'door', 0, 4.8, l => S.canGoOut(l) ? 'Go downstairs' : l.me.ageM >= 0 ? 'Too small to go out yet' : null, l => S.canGoOut(l) ? go('town', PLACES.home) : toast('You can go out from your first birthday'), 1),
  inn('home', 'bed', 4.7, -2.4, () => 'Sleep', () => open({ t: 'sleep' })), inn('home', 'sofa', -0.4, -2, l => l.me.ageM < 12 ? 'Watch cartoons' : 'Watch TV', () => rest('tv'), 1.1),
  inn('home', 'stove', -6.3, -3, l => age(l) < 8 ? (l.me.ageM < 36 ? 'Cry for milk' : 'Ask for a snack') : 'Cook', l => age(l) < 8 ? rest('milk') : open({ t: 'cook' })),
  inn('home', 'table', -4.6, 3.1, l => age(l) >= 1 && l.minute >= 17 * 60 && l.minute < 21 * 60 && l.needs.hunger < 90 ? 'Family dinner' : age(l) < 1 ? 'Cry for milk' : 'Dinner is from 5 to 9 pm', l => age(l) < 1 ? rest('milk') : l.minute >= 17 * 60 && l.minute < 21 * 60 && l.needs.hunger < 90 ? rest('meal') : toast('Dinner is served from 5 to 9 pm')),
  inn('home', 'shower', 6.3, 4.1, l => age(l) < 4 ? 'Bath time' : 'Shower', () => rest('shower')),
  inn('home', 'desk', 6, 0.9, l => age(l) < 6 ? null : S.isStudent(l) ? (l.school.homework ? 'Do homework' : 'Homework is done') : 'Read a while', l => { if (S.isStudent(l)) return l.school.homework ? startHomework() : toast('No homework until your next lesson'); mut(x => { x.skills.knowledge = Math.min(100, x.skills.knowledge + 1); x.needs.stress = Math.max(0, x.needs.stress - 6); x.minute = Math.min(1430, x.minute + 60) }); toast('A quiet hour with a book') }),
  inn('home', 'toys', 1.8, 3.4, l => age(l) >= 9 ? null : l.me.ageM >= 9 && !l.seen.includes('steps') ? 'Try to stand up and walk' : 'Play with blocks', l => { if (l.me.ageM >= 9 && !l.seen.includes('steps')) return startMini({ kind: 'timing', title: 'First steps', hint: 'Tap when the marker is in the green', ctx: 'steps', rounds: 3, cta: 'Step' }); mut(x => { track(x, 'fun'); x.needs.fun = Math.min(100, x.needs.fun + 14); x.skills.creativity = Math.min(100, x.skills.creativity + 1); x.minute = Math.min(1430, x.minute + 25) }); sfx('good'); toast('The tower is taller than you are') }, 1.2),
  // town
  at('home', () => 'Take the lift home', () => go('home')), at('lift215', l => byLift(l, 'lift215') ? 'Take the lift to your flat' : 'Read the notice board', l => byLift(l, 'lift215') ? enterHome(byLift(l, 'lift215')!.id) : toast(S.eventNow(l) ? `${S.eventNow(l)!.name} at the plaza today` : 'Lost: one tabby cat, answers to Kopi')),
  at('condo', l => byLift(l, 'condo') ? 'Go up to your condo' : 'Tembusu Heights', l => byLift(l, 'condo') ? enterHome(byLift(l, 'condo')!.id) : toast('Residents only. Units are listed in the Rumah app')), at('bukit', l => byLift(l, 'bukit') ? 'Walk to your house' : 'Bukit Rintis', l => byLift(l, 'bukit') ? enterHome(byLift(l, 'bukit')!.id) : toast('Quiet lanes of landed homes. Plots are listed in the Rumah app'), 2),
  at('playground', l => age(l) > 80 ? 'Watch the children play' : 'Ride the swing', l => age(l) > 80 ? (mut(x => { x.needs.fun = Math.min(100, x.needs.fun + 14); x.minute = Math.min(1430, x.minute + 30) }), toast('A child hands you a leaf')) : startMini({ kind: 'timing', title: 'Swing', hint: 'Push off at the right moment', ctx: 'swing', rounds: 4, cta: 'Push' }), 3),
  at('plaza', l => S.eventNow(l) ? (l.joinedEvent ? `${S.eventNow(l)!.name}, already joined` : `Join ${S.eventNow(l)!.name}`) : 'Look around the plaza', l => S.eventNow(l) ? open({ t: 'plaza' }) : toast('Quiet today. Events are listed in your Calendar app'), 3),
  at('garden', () => 'Tend the garden', () => startMini({ kind: 'timing', title: 'Watering', hint: 'Stop the can in the green zone', ctx: 'garden', rounds: 3, cta: 'Pour' }), 2.2),
  at('fitness', l => age(l) < 6 ? 'Climb about' : 'Work out', () => startMini({ kind: 'timing', title: 'Fitness corner', hint: 'Keep the rhythm', ctx: 'fitness', rounds: 6, cta: 'Lift' }), 2.6), at('pond', () => 'Fish at the pond', () => startMini({ kind: 'timing', title: 'Fishing', hint: 'Strike when the float dips into the green', ctx: 'fishing', rounds: 3, cta: 'Strike' }), 1.8),
  at('grove', () => 'Sit in the family grove', visitGrove, 2.6), at('cat', () => 'Stroke Kopi the cat', strokeCat, 3.4),
  at('bench', () => 'Sit and rest', () => { mut(l => { l.needs.stress = Math.max(0, l.needs.stress - 12); l.needs.energy = Math.min(100, l.needs.energy + 8); l.minute = Math.min(1430, l.minute + 20) }); toast('Otters. Three of them') }), at('bus', () => 'Take the bus', () => open({ t: 'bus' })),
  ...Object.keys(STALLS).map((id, i) => at('stall' + i, () => STALLS[id].name, () => open({ t: 'stall', id }), 1.7)),
  at('hawkerjob', l => workHere(l, 'hawkerjob') ? 'Start your shift' : jobAt(l, 'hawkerjob') ? 'Shift done for today' : null, l => workHere(l, 'hawkerjob') && shiftRun(l)),
  ...([['safety', 'Rintis Safety Post', 'Police, rescue and service crews work here'], ['site', 'Upgrading works', 'Hard hats only. See Job Kaki to join the crew'], ['taxi', 'Take a taxi', 'taxi']] as const).map(([id, name, note]) => at(id, l => workHere(l, id) ? 'Start your shift' : name, l => workHere(l, id) ? shiftRun(l) : id === 'taxi' ? open({ t: 'taxi' }) : toast(jobAt(l, id) ? 'Shift done for today' : note), 2)),
  at('mrt', () => 'Take the MRT', () => open({ t: 'mrt' }), 2.4), ...[0, 1, 2, 3].map(i => at('unit' + i, l => shopfronts(l)[i] ? `Enter ${shopfronts(l)[i].name}` : 'Shop to let', l => shopfronts(l)[i] ? enterBiz(shopfronts(l)[i].id) : open({ t: 'phone', app: 'biz' }), 1.7)),
  ...['bizfood', 'bizshop', 'bizoffice'].flatMap(sc => [inn(sc, 'exit', 0, 4.5, () => 'Leave', l => l.door ? go(l.door.scene, l.door.pos) : go('town', PLACES['unit' + Math.max(0, shopfronts(l).findIndex(x => x.id === l.at))])), inn(sc, 'work', sc === 'bizshop' ? 3.6 : 0, sc === 'bizshop' ? -0.8 : sc === 'bizfood' ? -1.4 : 0.6, l => l.biz.find(b => b.id === l.at)?.worked ? 'Your work here is done today' : 'Work a shift', l => l.at && l.biz.some(b => b.id === l.at) && workBiz(l.at), 1.7), inn(sc, 'books', -4.8, 2.6, () => 'Check the books', l => open({ t: 'phone', app: 'biz:' + l.at }), 1.6)]),
  // Marina Quay and the driving circuit
  ...([['mrt', () => open({ t: 'mrt' }), 'Take the MRT'], ['showroom', () => open({ t: 'phone', app: 'jalan:Showroom' }), 'Browse vehicles'], ['exchange', () => open({ t: 'phone', app: 'invest' }), 'Marina Exchange'], ['bizhub', () => open({ t: 'phone', app: 'biz' }), 'Towkay Hub'], ['view', () => { mut(l => { l.needs.fun = Math.min(100, l.needs.fun + 14); l.needs.stress = Math.max(0, l.needs.stress - 16); l.minute = Math.min(1430, l.minute + 30) }); toast('The whole bay turns gold for a minute') }, 'Take in the view'], ['cart', () => open({ t: 'stall', id: 'kopi' }), 'Kopi Cart'], ['taxi', () => open({ t: 'taxi' }), 'Take a taxi']] as [string, () => void, string][]).map(([id, run, name]): Spot => ({ id: 'city:' + id, scene: 'city', x: CITY[id][0], z: CITY[id][1], r: 2.2, label: () => name, run })),
  { id: 'track:mrt', scene: 'track', x: TRACK.mrt[0], z: TRACK.mrt[1], r: 2.2, label: l => l.drill ? null : 'Take the MRT', run: () => open({ t: 'mrt' }) }, { id: 'track:office', scene: 'track', x: TRACK.office[0], z: TRACK.office[1], r: 2.4, label: l => l.drill ? null : 'Driving school', run: () => open({ t: 'phone', app: 'jalan:Licence' }) },
  // the new districts
  ...DISTRICTS.flatMap((d): Spot[] => { const on = (id: string, label: Spot['label'], run: Spot['run'], r = 2): Spot => ({ id: d.id + ':' + id, scene: d.id, x: d.at[id][0], z: d.at[id][1], r, label, run }); return [
    on('mrt', () => d.ride, () => open({ t: 'mrt' }), 2.2), on('taxi', () => d.id === 'angsa' ? 'Take the water taxi' : 'Take a taxi', () => open({ t: 'taxi' })), on('cart', () => 'Kopi Cart', () => open({ t: 'stall', id: 'kopi' })), on('pitch', l => age(l) < 10 ? 'Look at the market' : l.marketDay === l.day ? 'Your stall is done for today' : 'Open your market stall', () => open({ t: 'market' }), 2.2),
    on('host', () => `Ask ${d.host[0]} for a tip`, l => { sfx('good'); toast(tip(l, d.id)) }, 1.7), ...d.acts.map(a => on(a.id, () => a.name, () => doAct(d.id, a.id), 2.4)), ...(d.id === 'orchard' ? [on('maze', () => 'Ring the bell', () => mazeBell(), 1.5)] : []),
    ...d.units.map((u, i): Spot => ({ id: `${d.id}:unit${i}`, scene: d.id, x: u[0], z: u[1], r: 1.9, label: l => shopfronts(l, d.id)[i] ? `Enter ${shopfronts(l, d.id)[i].name}` : 'Unit to let', run: l => shopfronts(l, d.id)[i] ? enterBiz(shopfronts(l, d.id)[i].id) : open({ t: 'phone', app: 'biz' }) })),
  ] }),
  // Pulau Rintis training island
  { id: 'camp:gate', scene: 'camp', x: CAMP.gate[0], z: CAMP.gate[1], r: 2.2, label: l => campExit(l) ? 'Take the ferry home' : 'Ferry jetty', run: l => campExit(l) ? goHome() : toast(l.ns.trained ? 'Book-out is on Friday after training' : 'Finish today’s training first') },
  { id: 'camp:board', scene: 'camp', x: CAMP.board[0], z: CAMP.board[1], r: 2.4, label: l => l.drill ? null : l.ns.trained ? 'Training done for today' : `Start: ${todaysTraining(l).name}`, run: () => startTraining() },
  { id: 'camp:cook', scene: 'camp', x: CAMP.cook[0], z: CAMP.cook[1], r: 2.2, label: () => 'Eat at the cookhouse', run: () => { mut(l => { l.needs.hunger = 100; l.needs.fun = Math.min(100, l.needs.fun + 4); l.minute = Math.min(1430, l.minute + 30); l.people.forEach(p => { if (p.unit) p.bond = Math.min(100, p.bond + 1) }) }); sfx('good'); toast('Rice, curry chicken or tofu, and an orange. Free of charge') } },
  { id: 'camp:medical', scene: 'camp', x: CAMP.medical[0], z: CAMP.medical[1], r: 2.2, label: l => l.ns.hurt ? 'Get your injury treated' : 'Medical centre', run: l => l.ns.hurt || l.needs.health < 80 ? sickBay() : toast('You are in good shape. Off you go') },
  { id: 'camp:bunk', scene: 'camp', x: CAMP.bunk[0], z: CAMP.bunk[1], r: 2.2, label: () => 'Enter the bunk', run: () => go('bunk') },
  inn('wedding', 'exit', 0, 6.3, () => 'Step outside', () => goHome()), inn('wedding', 'altar', -0.2, -3.3, l => l.wedding ? 'Say your vows' : 'Take a photo together', l => l.wedding ? startMini({ kind: 'vows', title: 'Your vows', hint: 'Choose three promises', ctx: 'vows' }) : (sfx('party'), toast('Everyone say “sambal!”')), 1.8),
  inn('bunk', 'exit', 0, 4.5, () => 'Go outside', () => go('camp', CAMP.bunk)), inn('bunk', 'bed', -1.4, 2.3, () => 'Lights out', () => open({ t: 'sleep' }), 1.2), inn('bunk', 'shower', 5.6, 2.4, () => 'Shower', () => rest('shower'), 1.4),
  at('shop', () => 'Enter the minimart', () => go('shop')), at('club', () => 'Enter the community club', () => go('club')), at('clinic', () => 'Enter the polyclinic', () => go('clinic')), at('hub', () => 'Enter the work hub', () => go('hub')), at('school', () => 'Enter the school', () => go('classroom')), at('campus', () => 'Enter the campus', () => go('campus')), at('preschool', () => 'Enter the preschool', () => go('preschool')),
  // shop, clinic, club, hub
  inn('shop', 'exit', 0, 4.9, () => 'Leave', () => go('town', PLACES.shop)), inn('shop', 'till', 3.6, 1, l => workHere(l, 'shop:till') ? 'Start your shift' : 'Shop', l => workHere(l, 'shop:till') && shiftDue(l) ? shiftRun(l) : open({ t: 'shop' }), 1.6), inn('shop', 'shelf', -2.9, 2.2, () => 'Browse the shelves', () => open({ t: 'shop' }), 1.6),
  inn('clinic', 'exit', 0, 4.1, () => 'Leave', () => go('town', PLACES.clinic)), inn('clinic', 'desk', 0, -0.9, l => workHere(l, 'clinic:desk') ? 'Start your shift' : l.pregnancy?.due ? 'Pregnancy check-up' : jabDue(l) ? `Vaccination for ${jabDue(l)!.given}` : l.ns.phase === 'letter' && !l.ns.fit ? 'Service medical check' : 'See the doctor', l => workHere(l, 'clinic:desk') && shiftDue(l) ? shiftRun(l) : l.pregnancy?.due ? checkup() : jabDue(l) ? babyJab() : l.ns.phase === 'letter' && !l.ns.fit ? startMini({ kind: 'timing', title: 'Service medical', hint: 'Step test: keep a steady rhythm', ctx: 'medical', rounds: 5, cta: 'Step' }) : open({ t: 'clinic' }), 1.5),
  inn('club', 'exit', 0, 4.5, () => 'Leave', () => go('town', PLACES.club)), inn('club', 'desk', -4, -2.3, () => 'Volunteer desk', () => startMini({ kind: 'memory', title: 'Packing food parcels', hint: 'Pair up the matching items', ctx: 'volunteer', rounds: 6 }), 1.5), inn('club', 'stage', 2.6, -2.3, l => workHere(l, 'club:stage') ? 'Start your shoot' : 'Perform on stage', l => workHere(l, 'club:stage') && shiftDue(l) ? shiftRun(l) : startMini({ kind: 'timing', title: 'On stage', hint: 'Hit each beat', ctx: 'perform', rounds: 6, cta: 'Clap' }), 1.7), inn('club', 'board', -5.8, 0.6, () => 'Job board', () => open({ t: 'phone', app: 'jobs' }), 1.3),
  inn('hub', 'exit', 0, 4.5, () => 'Leave', () => go('town', PLACES.hub)), inn('hub', 'it', -0.2, -0.6, l => workHere(l, 'hub:it') ? 'Start your shift' : 'Office desks', l => workHere(l, 'hub:it') ? shiftRun(l) : toast(jobAt(l, 'hub:it') ? 'Shift done for today' : 'Eight kinds of work happen here. See Job Kaki'), 1.6), inn('hub', 'parcels', -4.2, 1.9, l => workHere(l, 'hub:parcels') ? 'Load your parcels' : 'Parcel counter', l => workHere(l, 'hub:parcels') ? shiftRun(l) : toast(jobAt(l, 'hub:parcels') ? 'No more parcels for you today' : 'Riders wanted. See Job Kaki'), 1.5),
  // schools
  ...(['classroom', 'preschool', 'campus'] as const).flatMap(sc => { const mine = (l: Life) => sc === 'preschool' ? l.school.stage === 'preschool' : sc === 'classroom' ? ['primary', 'secondary'].includes(l.school.stage) : higher(l); return [
    inn(sc, 'exit', 0, 5.4, () => 'Leave', () => go('town', PLACES[sc === 'classroom' ? 'school' : sc])),
    inn(sc, 'desk', sc === 'campus' ? 0 : -1.5, sc === 'campus' ? -0.4 : 1.6, l => mine(l) ? (l.school.attendedToday ? 'Lessons are done' : 'Start class') : sc === 'classroom' && workHere(l, 'classroom:desk') ? 'Start teaching' : 'Not your classroom', l => { if (sc === 'classroom' && workHere(l, 'classroom:desk')) return shiftRun(l); if (!mine(l)) return toast(sc === 'campus' ? 'Apply for a course in the Scholar app' : 'You are not enrolled here'); if (l.school.attendedToday) return toast('Lessons are done for today'); if (sc !== 'campus' && !schoolOpen(l)) return toast('Lessons run on weekdays until 2 pm'); if (sc === 'campus' && (S.isWeekend(l) || l.minute > 19 * 60)) return toast('Classes run on weekdays until 7 pm'); startLesson() }, 1.6),
    ...(sc === 'classroom' ? [inn(sc, 'cca', 5.4, -1, l => ['primary', 'secondary'].includes(l.school.stage) ? (l.school.cca ? 'CCA practice' : 'Join a CCA') : null, () => open({ t: 'cca' }), 1.6)] : []),
  ] }),
]
const tripSpots = (id: string): Spot[] => [...TRIPS.find(t => t.id === id)!.spots.map(([name, x, z], i): Spot => ({ id: 'trip:p' + i, scene: 'trip', x, z, r: 2.6, label: l => l.trip?.found.includes('p' + i) ? null : `Photo: ${name}`, run: () => snap('p' + i) })), { id: 'trip:exit', scene: 'trip', x: 7.6, z: 11.6, r: 1.7, label: () => 'Head home', run: endTrip }]
export function activeSpots(l: Life): Spot[] {
  if (l.scene === 'own' || l.scene === 'lot') return homeSpots(l)
  if (l.scene === 'trip' && l.trip) return tripSpots(l.trip.id)
  const a = SPOTS.filter(s => s.scene === l.scene)
  if (l.delivery && l.scene === 'town') { const k = l.delivery.targets[l.delivery.done]; if (k) a.unshift({ id: 'parcel', scene: 'town', x: PLACES[k][0], z: PLACES[k][1], r: 2.4, label: () => 'Hand over the parcel', run: deliver }) }
  return a
}
/** Rooms that count as being inside a place, and what the same furniture is called in a home you own. */
const INSIDE: Record<string, string[]> = { home: ['home', 'own', 'lot'], school: ['classroom'], preschool: ['preschool'], campus: ['campus'], ward: ['ward'] }, OWN: Record<string, string> = { stove: 'kitchen', shower: 'bath', door: 'exit' }
/** Where the yellow beam stands for a target. Points at the way out, or the MRT, when the target is somewhere else. */
export function beamAt(l: Life, key: string): { pos: [number, number]; final: boolean } | null {
  const [place, thing] = key.split('>'), spots = activeSpots(l), at = (s?: Spot, final = true) => s ? { pos: [s.x, s.z] as [number, number], final } : null
  if (thing && INSIDE[place]?.includes(l.scene)) { const own = OWN[thing] ?? thing; return at(spots.find(s => s.id === `${l.scene}:${thing}`) ?? spots.find(s => s.id.replace(/\d+$/, '') === 'own:' + own)) }
  const town = thing && place === 'home' ? homeNav(l) : place, p = PLACE_IN[l.scene]?.[town]; if (p) return { pos: p, final: true }
  if (!(town in PLACES)) return null
  return at(spots.find(s => s.id === 'home:door' || s.id === 'own:exit' || s.id === l.scene + ':exit' && l.scene !== 'trip') ?? spots.find(s => s.id === l.scene + ':mrt'), false)
}
export interface Tip { text: string; nav?: string; task?: Task; idle?: boolean }
/** What to do next, with a place to walk to: anything pressing first, then the guided task, then a gentle idea. */
export function suggest(l: Life): Tip | null {
  const t = pressing(l); if (t) return t
  const task = currentTask(l); if (task) return { text: task.text, nav: task.nav, task }
  const i = idea(l); return i && { ...i, idle: true }
}
function pressing(l: Life): Tip | null {
  const N = l.needs, y = age(l), stage = l.school.stage
  if (l.homes.some(h => !h.rented && !h.tenant && h.plan.levels[0].items.length) && l.homeId === 'family' && l.needs.hunger > 40 && l.ns.phase !== 'serving') return { text: 'Your new home is waiting. Move in with the Rumah app' }
  if (l.scene === 'trip' && l.trip) { const i = tripOf(l.trip.id).spots.findIndex((_, n) => !l.trip!.found.includes('p' + n)); return i < 0 ? { text: 'Every photo taken! The way home is by the sign' } : { text: `Photo spots found: ${l.trip.found.length} of 5`, nav: 'p' + i } }
  if (['classroom', 'preschool', 'campus'].includes(l.scene) && l.school.stage !== 'none' && !l.school.attendedToday) return { text: 'Walk to the yellow desk to start class', nav: `${l.scene === 'classroom' ? 'school' : l.scene}>desk` }
  if (l.delivery) return { text: `Deliver parcel ${l.delivery.done + 1} of ${l.delivery.targets.length}` }
  if (l.scene === 'camp' || l.scene === 'bunk') {
    if (l.drill) return { text: l.drill.kind === 'course' ? 'Run through every yellow beam' : 'Match your heading to the compass bearing' }
    if (N.hunger < 35) return { text: 'Hungry? The cookhouse is free', nav: 'cook' }
    if (l.ns.hurt) return { text: 'See the medic about your ankle', nav: 'medical' }
    if (!l.ns.trained) return { text: `Today: ${todaysTraining(l).name.toLowerCase()}. Report to the training board`, nav: 'board' }
    if (campExit(l)) return { text: 'Training done. The ferry home is at the jetty', nav: 'gate' }
    return { text: N.hygiene < 50 ? 'Shower and rest in your bunk' : inBasic(l) ? 'Chat with your bunkmates, then lights out' : 'Free evening. Lights out when you are ready', nav: 'bunk' }
  }
  if (l.drill?.kind === 'drive') return { text: 'Follow the yellow beams' }
  if (l.scene === 'track') return { text: 'Lessons and tests start at the driving school', nav: 'office' }
  if (l.scene === 'city') return { text: 'Vehicles, investments and business services are all here' }
  const D = DISTRICTS.find(d => d.id === l.scene); if (D && l.minute < 21.5 * 60 && N.energy > 15) { if (N.hunger < 32) return { text: 'Hungry? There is a kopi cart nearby', nav: 'cart' }; if (l.marketDay !== l.day && Object.values(l.goods).some(n => n > 0)) return { text: 'You have goods to sell. Open your stall', nav: 'pitch' }; const a = D.acts[l.day % D.acts.length]; return { text: `Try this: ${a.name.toLowerCase()}`, nav: a.id } }
  if (l.scene === 'wedding') return { text: l.wedding ? 'Walk up the aisle to say your vows' : 'Enjoy the party, then head out' }
  if (fussy(l)) return { text: `${fussy(l)!.given} is crying. Go home and see what is wrong`, nav: homeNav(l) }
  if (l.pregnancy?.due) return { text: 'A pregnancy check-up is due at the polyclinic', nav: 'clinic' }
  if (jabDue(l) && l.minute < 18 * 60) return { text: `${jabDue(l)!.given} is due for a vaccination`, nav: 'clinic' }
  if (l.ns.phase === 'letter' && !l.ns.fit) return { text: 'Go for your service medical at the polyclinic', nav: 'clinic' }
  if (l.minute > 21.5 * 60 || N.energy < 15) return { text: 'You are tired. Head home to bed', nav: 'home>bed' }
  if (N.hunger < 32) return y < 8 ? { text: 'You are hungry. Head to the kitchen at home', nav: 'home>stove' } : { text: 'You are hungry. Try the hawker centre', nav: 'stall2' }
  if (stage !== 'none' && !l.school.attendedToday && !S.isWeekend(l)) { if (stage === 'preschool' && schoolOpen(l)) return { text: 'Preschool is on, under Block 216', nav: 'preschool>desk' }; if (['primary', 'secondary'].includes(stage) && schoolOpen(l)) return { text: 'School is on until 2 pm, across the road', nav: 'school>desk' }; if (higher(l) && l.minute < 19 * 60) return { text: 'You have class at Lakeside Campus', nav: 'campus>desk' } }
  if (shiftDue(l) && l.minute < 18 * 60) { const j = JOBS.find(x => x.id === l.job!.id)!; return { text: `You have a shift: ${j.at.toLowerCase()}`, nav: j.nav } }
  if (N.hygiene < 25) return { text: 'Time for a shower at home', nav: 'home>shower' }
  return null
}
function idea(l: Life): Tip | null {
  const N = l.needs, y = age(l), stage = l.school.stage
  if (l.scene === 'ward') return { text: 'Crawl to the doorway to go home', nav: 'ward>exit' }
  if (l.me.ageM < 12) return l.me.ageM >= 9 && !l.seen.includes('steps') ? { text: 'Crawl to the blocks and try to walk', nav: 'home>toys' } : { text: 'Play, nap, then sleep to grow' }
  const shop = active(l).find(b => !b.worked && !b.wait); if (shop && !l.job && l.minute < 18 * 60) return { text: `${shop.name} could use you today`, nav: shopfronts(l).some(x => x.id === shop.id) ? 'unit' + shopfronts(l).findIndex(x => x.id === shop.id) : undefined }
  if (S.eventNow(l) && !l.joinedEvent) return { text: `${S.eventNow(l)!.name} is on at the plaza`, nav: 'plaza' }
  if (l.school.homework && y >= 6) return { text: 'Homework is waiting on your desk', nav: 'home>desk' }
  if (y >= 17 && !l.job && !active(l).length && !mustServeFirst(l) && !l.retired && stage === 'none' && y < 65) return { text: 'Open the phone to find a job or a course' }
  if (l.retired && !l.will && y >= 55) return { text: 'Write a will and plan ahead in the Legacy app' }
  if (N.fun < 45) return { text: 'You could use some fun. Try the playground or pond', nav: y < 14 ? 'playground' : 'pond' }
  return { text: l.fun.all ? 'Free time. Explore, chat, or sleep to move on' : 'Free time! Try today’s missions' }
}
