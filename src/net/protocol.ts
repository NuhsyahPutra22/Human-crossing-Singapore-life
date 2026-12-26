/** What friends may send each other, and strict checks on everything that arrives. No free typing, no real money. */
import type { Look, Sex } from '../game/types'
import { MAKES } from '../config/market'
import { GOODS } from '../config/content'
import { UNLOCKS } from '../config/fun'
import { VEHICLES } from '../config/transport'
export const MAX_PLAYERS = 8, RACE_SECONDS = 60
export const PHRASES = ['Hello!', 'Follow me!', 'Haha!', 'Wow!', 'Thank you!', 'Kopi?', 'Nice hat!', 'Race me!', 'So sleepy…', 'Bye bye!']
export interface Info { name: string; age: number; look: Look; sex: Sex; hat: string; pet: string }
export interface Listing { id: string; kind: 'goods' | 'bag'; item: string; price: number; left: number }
export interface ShopCard { id: string; name: string; type: string; rating: number; price: number }
export type Msg =
  | { t: 'info'; info: Info } | { t: 'pos'; s: string; x: number; y: number; z: number; r: number; v: number; c: string } | { t: 'say'; n: number }
  | { t: 'stall'; list: Listing[]; shops: ShopCard[] } | { t: 'buy'; to: string; id: string; price: number; key: string } | { t: 'sold'; to: string; key: string; ok: boolean; kind: 'goods' | 'bag'; item: string; price: number }
  | { t: 'visit'; to: string; id: string; key: string } | { t: 'race'; seed: number } | { t: 'score'; n: number } | { t: 'gone'; id: string } | { t: 'full' }
export interface Envelope { from: string; m: Msg }
const str = (v: unknown, n: number) => typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .,'’&\-!?#:_]/gu, '').slice(0, n) : '', num = (v: unknown, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a, hex = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '#8a6df0'
const STYLES = ['short', 'bob', 'ponytail', 'bun', 'curly', 'tudung', 'songkok']
const oneOf = (v: unknown, a: string[]) => typeof v === 'string' && a.includes(v) ? v : ''
export const sellable = (kind: string, item: string) => kind === 'goods' ? MAKES.some(m => m.id === item) : kind === 'bag' && GOODS.some(g => g.id === item)
/** Returns a clean copy of a message, or null if it makes no sense. */
export function clean(raw: any): Msg | null {
  if (!raw || typeof raw !== 'object') return null
  switch (raw.t) {
    case 'info': { const i = raw.info ?? {}, L = i.look ?? {}; return { t: 'info', info: { name: str(i.name, 14) || 'Friend', age: Math.round(num(i.age, 0, 1400)), sex: i.sex === 'male' ? 'male' : 'female', look: { skin: hex(L.skin), hair: hex(L.hair), top: hex(L.top), bottom: hex(L.bottom), style: (oneOf(L.style, STYLES) || 'short') as Look['style'], glasses: !!L.glasses }, hat: oneOf(i.hat, UNLOCKS.map(u => u.id)), pet: oneOf(i.pet, UNLOCKS.map(u => u.id)) } } }
    case 'pos': return { t: 'pos', s: str(raw.s, 20), x: num(raw.x, -80, 80), y: num(raw.y, 0, 20), z: num(raw.z, -80, 80), r: num(raw.r, -1000, 1000), v: num(raw.v, -30, 40), c: oneOf(raw.c, VEHICLES.map(v => v.id)) }
    case 'say': return { t: 'say', n: Math.round(num(raw.n, 0, PHRASES.length - 1)) }
    case 'stall': return { t: 'stall', list: (Array.isArray(raw.list) ? raw.list : []).slice(0, 12).filter((x: any) => x && sellable(x.kind, x.item)).map((x: any) => ({ id: str(x.id, 24), kind: x.kind, item: x.item, price: Math.round(num(x.price, 1, 999) * 2) / 2, left: Math.round(num(x.left, 0, 99)) })), shops: (Array.isArray(raw.shops) ? raw.shops : []).slice(0, 4).map((x: any) => ({ id: str(x?.id, 16), name: str(x?.name, 22) || 'Shop', type: str(x?.type, 16), rating: num(x?.rating, 1, 5), price: Math.round(num(x?.price, 1, 60)) })) }
    case 'buy': return { t: 'buy', to: str(raw.to, 60), id: str(raw.id, 24), price: num(raw.price, 1, 999), key: str(raw.key, 24) }
    case 'sold': return sellable(raw.kind, raw.item) || !raw.ok ? { t: 'sold', to: str(raw.to, 60), key: str(raw.key, 24), ok: !!raw.ok, kind: raw.kind === 'bag' ? 'bag' : 'goods', item: str(raw.item, 16), price: num(raw.price, 0, 999) } : null
    case 'visit': return { t: 'visit', to: str(raw.to, 60), id: str(raw.id, 16), key: str(raw.key, 24) }
    case 'race': return { t: 'race', seed: Math.round(num(raw.seed, 0, 1e6)) }
    case 'score': return { t: 'score', n: Math.round(num(raw.n, 0, 60)) }
    case 'gone': return { t: 'gone', id: str(raw.id, 60) }
    case 'full': return { t: 'full' }
    default: return null
  }
}
export const newCode = (r = Math.random) => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(r() * 32)]).join('')
export const tidyCode = (s: string) => s.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 5)
