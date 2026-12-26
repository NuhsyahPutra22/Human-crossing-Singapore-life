/** Rooms for playing with friends. The first player hosts, everyone else connects to them, and the host passes messages along. */
import { create } from 'zustand'
import type { DataConnection, Peer as PeerT } from 'peerjs'
import { MAX_PLAYERS, PHRASES, RACE_SECONDS, clean, newCode, type Envelope, type Info, type Listing, type Msg, type ShopCard } from './protocol'
import { live } from '../game/live'
import { mut, toast, useGame } from '../game/store'
import { active } from '../game/company'
import { bizType } from '../config/business'
import { makeOf } from '../config/market'
import { GOODS } from '../config/content'
import { book } from '../game/sim'
import { earn, track } from '../game/fun'
import { clamp } from '../game/rng'
import { sfx } from '../game/audio'
import { heartbeat } from './beat'
export interface Friend { id: string; info: Info; list: Listing[]; shops: ShopCard[]; scene: string }
export interface Race { seed: number; ends: number; caught: number[]; score: Record<string, number>; over: boolean }
interface Net { status: 'off' | 'joining' | 'on'; code: string; host: boolean; me: string; error: string; friends: Record<string, Friend>; mine: Listing[]; race: Race | null }
export const useNet = create<Net>(() => ({ status: 'off', code: '', host: false, me: '', error: '', friends: {}, mine: [], race: null }))
const get = useNet.getState, set = useNet.setState
/** Fast positions, kept outside React. */
export const spots = new Map<string, { s: string; x: number; y: number; z: number; r: number; v: number; c: string; at: number }>()
export const bubbles = new Map<string, { n: number; at: number }>()
const PREFIX = 'townlife-sg-', env = import.meta.env as Record<string, string | undefined>
let peer: PeerT | null = null, stop: (() => void) | null = null, visits = new Set<string>()
const wires = new Map<string, DataConnection>(), waiting = new Map<string, { price: number; at: number }>()
/** Friends only see each other in shared places. Homes and shops stay private. */
export function sceneKey() { const l = useGame.getState().life; if (!l) return ''; return ['own', 'lot', 'home', 'ward', 'bunk', 'wedding'].includes(l.scene) || l.scene.startsWith('biz') ? '' : l.scene === 'trip' ? 'trip-' + (l.trip?.id ?? '') : l.scene }
export const myInfo = (): Info => { const l = useGame.getState().life!; return { name: l.me.given, age: l.me.ageM, look: l.me.look, sex: l.me.sex, hat: l.fun.hat, pet: l.fun.pet } }
const myShops = (): ShopCard[] => active(useGame.getState().life!).slice(0, 4).map(b => ({ id: b.id, name: b.name, type: b.type, rating: b.rating, price: Math.max(1, Math.min(60, Math.round(bizType(b.type).ticket * b.price))) }))
function send(m: Msg) { const e: Envelope = { from: get().me, m }; for (const [id, w] of wires) if (w.open && (!('to' in m) || !get().host || m.to === id)) { try { w.send(e) } catch { /* a closing connection */ } } }
export const shareStall = () => send({ t: 'stall', list: get().mine, shops: myShops() })
const hello = () => { send({ t: 'info', info: myInfo() }); shareStall() }
const stock = (o: Pick<Listing, 'kind' | 'item'>) => { const l = useGame.getState().life!; return (o.kind === 'goods' ? l.goods[o.item] : l.bag[o.item]) ?? 0 }
export const itemName = (o: { kind: string; item: string }) => o.kind === 'goods' ? makeOf(o.item).name : GOODS.find(g => g.id === o.item)!.name
function drop(id: string) { const f = get().friends[id]; spots.delete(id); bubbles.delete(id); if (!f) return; const friends = { ...get().friends }; delete friends[id]; set({ friends }); toast(`${f.info.name} left the room`) }
function hear(from: string, m: Msg) {
  const F = get().friends, me = get().me
  switch (m.t) {
    case 'info': { const fresh = !F[from]; set({ friends: { ...F, [from]: F[from] ? { ...F[from], info: m.info } : { id: from, list: [], shops: [], scene: '', info: m.info } } }); if (fresh) { toast(`${m.info.name} is here!`); sfx('good'); hello() } break }
    case 'pos': { spots.set(from, { ...m, at: performance.now() }); if (F[from] && F[from].scene !== m.s) set({ friends: { ...F, [from]: { ...F[from], scene: m.s } } }); break }
    case 'say': bubbles.set(from, { n: m.n, at: performance.now() }); sfx('tap'); if (F[from] && F[from].scene !== sceneKey()) toast(`${F[from].info.name}: ${PHRASES[m.n]}`); break
    case 'stall': if (F[from]) set({ friends: { ...F, [from]: { ...F[from], list: m.list, shops: m.shops } } }); break
    // the seller decides, so nothing can be sold twice
    case 'buy': { if (m.to !== me) break; const o = get().mine.find(x => x.id === m.id), ok = !!o && o.price === m.price && o.left > 0 && stock(o) > 0 && !!F[from]; if (ok) { mut(l => { const box = o.kind === 'goods' ? l.goods : l.bag; box[o.item]--; book(l, `Sold to ${F[from].info.name}`, o.price); track(l, 'sold'); l.fun.sold = (l.fun.sold ?? 0) + 1 }); set({ mine: get().mine.map(x => x.id === o.id ? { ...x, left: Math.min(x.left - 1, stock(o)) } : x).filter(x => x.left > 0) }); toast(`${F[from].info.name} bought your ${itemName(o).toLowerCase()}`); sfx('coin'); shareStall() } send({ t: 'sold', to: from, key: m.key, ok, kind: o?.kind ?? 'goods', item: o?.item ?? '', price: m.price }); break }
    case 'sold': { if (m.to !== me) break; const w = waiting.get(m.key); if (!w) break; waiting.delete(m.key); if (!m.ok || m.price !== w.price) { toast('Too late, that one is gone'); sfx('bad'); break } mut(l => { book(l, `Bought from ${F[from]?.info.name ?? 'a friend'}`, -m.price); const box = m.kind === 'goods' ? l.goods : l.bag; box[m.item] = (box[m.item] ?? 0) + 1; track(l, 'trade') }); toast(`${itemName(m)} is yours`); sfx('coin'); break }
    case 'visit': { if (m.to !== me) break; const key = from + m.id + useGame.getState().life!.day, b = active(useGame.getState().life!).find(x => x.id === m.id); if (!b || visits.has(key)) break; visits.add(key); mut(l => { const q = l.biz.find(x => x.id === m.id)!; q.cash += Math.min(60, Math.round(bizType(q.type).ticket * q.price)); q.buzz = clamp(q.buzz + 2) }); toast(`${F[from]?.info.name ?? 'A friend'} visited ${b.name}`); break }
    case 'race': begin(m.seed); break
    case 'score': { const r = get().race; if (r) set({ race: { ...r, score: { ...r.score, [from]: m.n } } }); break }
    case 'gone': if (get().host) break; drop(m.id); break
    case 'full': leave('That room is full'); break
  }
}
/** A message from the network. The host stamps who it is really from, then passes it on. */
function arrive(wire: DataConnection, raw: any) {
  const m = clean(raw?.m); if (!m) return
  const from = get().host ? wire.peer : String(raw.from ?? '').slice(0, 60); if (!/^[A-Za-z0-9][\w-]{0,59}$/.test(from) || from === get().me) return
  if (get().host && m.t !== 'gone' && m.t !== 'full') { const e: Envelope = { from, m }; for (const [id, w] of wires) if (id !== from && w.open && (!('to' in m) || m.to === id)) w.send(e) }
  if ('to' in m && m.to !== get().me) return
  hear(from, m)
}
function wireUp(w: DataConnection) {
  w.on('open', () => { if (get().host && wires.size >= MAX_PLAYERS - 1) { w.send({ from: get().me, m: { t: 'full' } }); setTimeout(() => w.close(), 400); return } wires.set(w.peer, w); if (!get().host) { set({ status: 'on', error: '' }); toast(`Joined room ${get().code}`); sfx('party') } hello(); if (get().host) for (const f of Object.values(get().friends)) { w.send({ from: f.id, m: { t: 'info', info: f.info } }); w.send({ from: f.id, m: { t: 'stall', list: f.list, shops: f.shops } }) } })
  w.on('data', d => arrive(w, d)); const bye = () => { if (!wires.delete(w.peer)) return; if (get().host) { send({ t: 'gone', id: w.peer }); drop(w.peer) } else leave('The room has closed') }; w.on('close', bye); w.on('error', bye)
}
async function start(host: boolean, code: string) {
  leave(); set({ status: 'joining', code, host, error: '' }); let Peer: typeof PeerT
  try { Peer = (await import('peerjs')).Peer } catch { return leave('Online play could not load') }
  const server = env.VITE_PEER_HOST ? { host: env.VITE_PEER_HOST, port: +(env.VITE_PEER_PORT ?? 443), path: env.VITE_PEER_PATH ?? '/', secure: env.VITE_PEER_SECURE !== 'false' } : {}
  const p = peer = host ? new Peer(PREFIX + code, server) : new Peer(server), late = setTimeout(() => { if (get().status === 'joining' && peer === p) leave(host ? 'Could not reach the online service. It may be blocked on this page or network' : 'No answer from that room. Check the code and try again') }, 14000)
  p.on('open', id => { if (peer !== p) return; set({ me: id }); if (host) { set({ status: 'on' }); toast(`Room ${code} is open`); sfx('party') } else wireUp(p.connect(PREFIX + code, { reliable: true })); if (host) clearTimeout(late) })
  p.on('connection', w => { if (get().host && peer === p) wireUp(w) })
  p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id') { leave(); void start(true, newCode()) } else if (e.type === 'peer-unavailable') leave('No room has that code'); else if (get().status === 'joining') leave('Could not reach the online service. It may be blocked on this page or network') })
  p.on('disconnected', () => { if (peer === p && get().status === 'on') setTimeout(() => { if (peer === p && !p.destroyed) p.reconnect() }, 1500) })
  let n = 0, was = ''; stop = heartbeat(() => { if (get().status !== 'on' || !useGame.getState().life) return; const s = sceneKey(); send({ t: 'pos', s, x: +live.x.toFixed(2), y: +live.y.toFixed(2), z: +live.z.toFixed(2), r: +live.ry.toFixed(2), v: +live.speed.toFixed(1), c: useGame.getState().car ?? '' }); if (++n % 24 === 0) { quiet(); const now = JSON.stringify(myInfo()) + JSON.stringify(myShops()); if (now !== was) { was = now; hello() } for (const [k, w] of waiting) if (performance.now() - w.at > 9000) { waiting.delete(k); toast('Your friend did not answer') } } const r = get().race; if (r && !r.over && performance.now() > r.ends) finish() })
}
/** Someone who shuts their phone goes quiet first. The host lets them go after a while, and everyone leaves if the host is lost. */
const AWAY = 12000, LOST = 60000
export const isAway = (id: string) => performance.now() - (spots.get(id)?.at ?? 0) > AWAY
function quiet() { const now = performance.now(); for (const [id, w] of [...wires]) { const p = spots.get(id); if (!p || now - p.at < LOST) continue; if (!get().host) return leave('Lost touch with the room'); wires.delete(id); w.close(); send({ t: 'gone', id }); drop(id) } }
if (typeof addEventListener !== 'undefined') addEventListener('pagehide', () => { if (get().status !== 'off') leave() })
export const openRoom = () => start(true, newCode())
export const joinRoom = (code: string) => start(false, code)
export function leave(error = '') { stop?.(); stop = null; const p = peer; peer = null; wires.clear(); waiting.clear(); spots.clear(); bubbles.clear(); p?.destroy(); set({ status: 'off', code: '', host: false, me: '', error, friends: {}, race: null }); if (error) sfx('bad') }
export function say(n: number) { bubbles.set('me', { n, at: performance.now() }); send({ t: 'say', n }); sfx('tap') }
// ---------- trading ----------
export function putUp(kind: 'goods' | 'bag', item: string, price: number) { const o = { kind, item }, left = Math.min(99, stock(o)); if (!left) return; set({ mine: [...get().mine.filter(x => x.kind !== kind || x.item !== item), { id: kind + '-' + item, kind, item, price: Math.max(1, Math.min(999, Math.round(price * 2) / 2)), left }].slice(-12) }); shareStall(); sfx('good') }
export function takeDown(id: string) { set({ mine: get().mine.filter(x => x.id !== id) }); shareStall() }
export function buyFromFriend(f: Friend, o: Listing) { const l = useGame.getState().life!, held = [...waiting.values()].reduce((s, w) => s + w.price, 0); if (l.cash - held < o.price) { sfx('bad'); return toast('Not enough cash for that') } const key = Math.random().toString(36).slice(2, 12); waiting.set(key, { price: o.price, at: performance.now() }); send({ t: 'buy', to: f.id, id: o.id, price: o.price, key }) }
export function visitShop(f: Friend, s: ShopCard) { const l = useGame.getState().life!, key = 'v' + f.id + s.id + l.day; if (visits.has(key)) return toast('You already dropped by today'); if (l.cash < s.price) return toast('Not enough cash for that'); visits.add(key); const food = BIZFOOD.includes(s.type); mut(x => { book(x, `At ${s.name}`, -s.price); x.needs.fun = clamp(x.needs.fun + 8); if (food) x.needs.hunger = clamp(x.needs.hunger + 45); earn(x, 1) }); send({ t: 'visit', to: f.id, id: s.id, key: key.slice(-20) }); sfx('coin'); toast(`You support ${f.info.name}’s business`) }
const BIZFOOD = ['hawker', 'cafe', 'kopitiam', 'restaurant']
// ---------- star race ----------
function begin(seed: number) { set({ race: { seed, ends: performance.now() + RACE_SECONDS * 1000, caught: [], score: {}, over: false } }); useGame.setState({ modal: null }); sfx('party'); toast(sceneKey() === 'town' ? 'Star race! Catch as many as you can' : 'Star race in Rintis! Hurry back to join') }
export function startRace() { const seed = Math.floor(Math.random() * 1e6); send({ t: 'race', seed }); begin(seed) }
export function raceCatch(i: number) { const r = get().race; if (!r || r.over || r.caught.includes(i)) return; const caught = [...r.caught, i]; set({ race: { ...r, caught, score: { ...r.score, me: caught.length } } }); send({ t: 'score', n: caught.length }); sfx('star'); live.pop = performance.now() }
function finish() { const r = get().race!; set({ race: { ...r, over: true } }); const mine = r.caught.length, best = Math.max(0, ...Object.values(r.score)), won = mine > 0 && mine === best; mut(l => { earn(l, won ? 15 : 4); track(l, 'mini') }); sfx(won ? 'party' : 'good'); toast(won ? 'You won the star race! +15 stars' : 'Race over. +4 stars for playing'); setTimeout(() => { if (get().race?.seed === r.seed) set({ race: null }) }, 7000) }
useGame.subscribe(g => { if (g.screen !== 'play' && get().status !== 'off') leave() })
