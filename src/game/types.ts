import type { Diet, Qual } from '../config/content'
import type { BranchId, Fit } from '../config/service'
import type { PhaseId } from '../config/economy'
import type { MealPlan } from '../config/family'
import type { Plan } from './plan'
import type { CourseId } from '../config/policy'
export type Sex = 'female' | 'male'
export type Culture = 'chinese' | 'malay' | 'indian' | 'eurasian' | 'mixed'
export type Background = 'lower' | 'middle' | 'upper' | 'wealthy' | 'single' | 'multi'
export type Mode = 'cozy' | 'realistic' | 'sandbox' | 'challenge'
export type HairStyle = 'short' | 'bob' | 'ponytail' | 'bun' | 'curly' | 'tudung' | 'songkok'
export interface Look { skin: string; hair: string; style: HairStyle; top: string; bottom: string; glasses?: boolean }
export type Rel = 'self' | 'mother' | 'father' | 'guardian' | 'grandmother' | 'grandfather' | 'sister' | 'brother' | 'niece' | 'nephew' | 'son' | 'daughter' | 'grandson' | 'granddaughter' | 'husband' | 'wife' | 'in-law' | 'aunt' | 'uncle' | 'cousin' | 'relative' | 'friend' | 'neighbour'
export interface Person { id: string; given: string; sex: Sex; ageM: number; look: Look; rel: Rel; traits: string[]; bond: number; alive: boolean; job?: string; line?: string; unit?: boolean; parent?: string; spouse?: string; hh?: boolean; likes?: 'men' | 'women' | 'all'; taken?: boolean; interests?: string[]; kid?: Kid; wage?: number; wealth?: number }
export interface Will { split: 'equal' | 'partner' | 'custom'; shares: Record<string, number>; charity: number; homes: Record<string, string>; biz: Record<string, string>; heir: string; heirloom: string; made: number }
export interface Fun { stars: number; earned: number; day: number; quests: { id: string; n: number; done: boolean }[]; orbs: number[]; all: boolean; own: string[]; hat: string; pet: string; trail: string; count: Record<string, number>; news: string[]; sold?: number }
export interface Guide { done: string[]; off: boolean }
export interface Kid { grade: number; joy: number; talent: string; fund: number; school: string; care: { food: number; clean: number; rest: number; cuddle: number }; jabs: number; other?: string; adopted?: boolean; left?: boolean }
export interface Love { looking: 'men' | 'women' | 'all'; partner: string | null; stage: 'none' | 'dating' | 'engaged' | 'married' | 'separated'; trust: number; comm: number; tension: number; dates: number; since: number; last: number; met: string[] }
export interface Wedding { venue: string; guests: number; outfit: string; left: number; cost: number }
export interface Pregnancy { who: string; months: number; checks: number; due: boolean }
export interface Needs { hunger: number; energy: number; hygiene: number; fun: number; stress: number; health: number }
export interface Skills { knowledge: number; fitness: number; social: number; creativity: number; cooking: number }
export interface School { stage: 'none' | 'preschool' | 'primary' | 'secondary' | CourseId; monthsLeft: number; avg: number; attended: number; missed: number; cca: string | null; psle: number | null; sec: number | null; quals: Qual[]; attendedToday: boolean; homework: boolean; best: number }
export interface Employment { id: string; rank: number; perf: number; workedToday: boolean; partTime: boolean; months: number; off?: boolean; leave?: number }
export interface Placed { id: string; item: string; x: number; z: number; rot: number; lv?: number }
export interface Works { plan: Plan; left: number; total: number; by: string; cost: number }
export interface Property { id: string; type: string; name: string; value: number; paid: number; loan: number; monthly: number; rate: number; mop: number; plan: Plan; placed: Placed[]; condition: number; quality: number; tenant: number; rented: boolean; rentCost: number; works: Works | null; since: number }
export interface Bto { type: string; project: string; price: number; wait: number; stage: 'ballot' | 'choose' | 'building' | 'keys'; left: number; queueNo: number }
export interface LedgerRow { m: number; text: string; amt: number }
export interface Milestone { kind: 'birthday' | 'stage' | 'psle' | 'secexam' | 'pathway' | 'graduate' | 'loss' | 'job' | 'final' | 'event' | 'notice' | 'enlist' | 'vocation' | 'ord' | 'ict' | 'ballot' | 'keys' | 'wedding' | 'birth' | 'adopt' | 'enrol' | 'family' | 'kidbday'; title: string; text: string; data?: string }
export type Status = 'citizen' | 'pr' | 'foreign'
export interface Service { phase: 'none' | 'letter' | 'serving' | 'done' | 'exempt'; fit: Fit | null; branch: BranchId; voc: string | null; left: number; total: number; rank: number; score: number; trained: boolean; off: boolean; leave: number; hurt: number; volunteer: boolean; cycles: number; nextIct: number; ict: boolean; fitTestAge: number; best: number; held: Employment | null }
export interface Staff { id: string; given: string; wage: number; skill: number; mood: number; sex: Sex; look: Look }
export interface Business { id: string; type: string; name: string; outlets: number; cash: number; stock: number; auto: boolean; supplier: string; deal: number; dealAt: number; price: number; ads: number; buzz: number; rating: number; reviews: { stars: number; text: string }[]; staff: Staff[]; books: { m: number; sales: number; goods: number; pay: number; rent: number; other: number; profit: number; served: number; lost: number }[]; opened: number; wait: number; boost: number; worked: boolean; size: number; red: number; year: number; closed: boolean; sites?: string[] }
export interface Econ { phase: PhaseId; left: number; news: string; price: Record<string, number>; hist: Record<string, number[]>; coe: { car: number; bike: number } }
export interface Vehicle { id: string; type: string; coeLeft: number; bought: number; paid: number; cond: number; loan: number; monthly: number }
export interface Licence { theory: boolean; lessons: { car: number; bike: number }; car: boolean; bike: boolean }
export interface Drill { cls?: 'car' | 'bike'; test?: boolean; bumps?: number; kind: 'course' | 'nav' | 'drive'; targets: string[]; done: number }
export interface Life {
  v: 1; seed: number; mode: Mode; name: string; background: Background; culture: Culture; diet: Diet; surname: string
  me: Person; people: Person[]; needs: Needs; skills: Skills; school: School; job: Employment | null; retired: boolean
  cash: number; savings: number; studyLoan: number; cpf: { oa: number; sa: number; ma: number; ra: number }
  house: { savings: number; income: number; expenses: number }
  ytdIncome: number; lifetimeEarnings: number; lastIncome: number; lastExpenses: number
  ledger: LedgerRow[]; bag: Record<string, number>; placed: Placed[]
  year0: number; month: number; day: number; minute: number; agePace: 0 | 1 | 3 | 12; ageAfterBirthday: number
  queue: Milestone[]; log: { ageM: number; text: string }[]; seen: string[]
  community: number; happinessSum: number; happinessN: number; generation: number; ancestors: Ancestor[]; heirloom: string | null
  delivery: { targets: string[]; done: number } | null; weather: 'clear' | 'rain'; joinedEvent: boolean
  biz: Business[]; econ: Econ; invest: Record<string, { units: number; cost: number }>; vehicles: Vehicle[]; licence: Licence; pass: boolean
  love: Love; wedding: Wedding | null; pregnancy: Pregnancy | null; trying: boolean; adoption: number | null; familyLeave: number; helper: boolean; meals: MealPlan; chores: Record<string, string>; along: boolean; support: number; selves: Record<string, any>; dated: string[]
  homes: Property[]; homeId: string; at: string; level: number; bto: Bto | null; btoTries: number
  status: Status; ns: Service; drill: Drill | null; cover: { health: boolean; life: boolean }; card: { limit: number; owed: number; full: boolean } | null; loan: { owed: number; monthly: number } | null; budget: number
  will: Will | null; payFrom: number; downsize: { price: number; until: number } | null; bucket: string[]; album: string[]; trip: { id: string; found: string[] } | null; feats: { id: string; by: string; year: number }[]; heirlooms: { id: string; from: string }[]; fun: Fun; guide: Guide; goods: Record<string, number>; bought: Record<string, number>; marketRep: number; marketDay: number; visited: string[]; door: { scene: string; pos: [number, number] } | null
  scene: string; pos: [number, number]
}
export interface Ancestor { name: string; born: number; died: number; ageY: number; worth: number; job: string; service?: string; homes?: string[]; biz?: string[]; quals: string[]; happiness: number; community: number; earned: number; id?: string; look?: Look; sex?: Sex; line?: string; heirloom?: string }
