/**
 * Retirement, wills and family legacy. A simplified game model, not legal, religious or financial advice.
 * Real estates follow the law that applies to each person, and Muslim estates in Singapore follow Muslim inheritance law.
 */
import type { Life } from '../game/types'
export const LEGACY = {
  willAge: 21, willFee: 300,
  /** Share of the estate taken by paperwork, with and without a will. */
  adminWithWill: 0.004, adminNoWill: 0.03, funeral: 6000,
  /** What a business loses when nobody was named to take over. */
  noSuccessor: { rating: 0.5, buzz: 22, mood: 18 }, homeSaleCost: 0.04, maxCharity: 50,
  retireFrom: 55, payoutFrom: [65, 70] as [number, number], drawRate: 0.04,
  rightSize: { age: 55, months: 12, maxRatio: 0.7, bonus: 30000 },
  leftOut: -15, remembered: 6,
}
export type Split = 'equal' | 'partner' | 'custom'
export const SPLITS: { id: Split; name: string; note: string }[] = [
  { id: 'equal', name: 'Equal shares', note: 'Partner and children each get the same' },
  { id: 'partner', name: 'All to my partner', note: 'Children receive it later, from them' },
  { id: 'custom', name: 'My own split', note: 'Set each share yourself' },
]
export interface Heirloom { id: string; name: string; note: string; skill?: 'knowledge' | 'fitness' | 'social' | 'creativity' | 'cooking'; plus?: number; ok: (l: Life) => boolean }
const count = (l: Life, k: string) => l.fun.count[k] ?? 0
export const HEIRLOOMS: Heirloom[] = [
  { id: 'mug', name: 'Jade-green enamel mug', note: 'Chipped, loved, still holds kopi', skill: 'social', plus: 5, ok: () => true },
  { id: 'recipe', name: 'Splattered recipe book', note: 'The margins are the best part', skill: 'cooking', plus: 18, ok: l => l.skills.cooking >= 35 || l.job?.id === 'hawker' || l.biz.some(b => ['hawker', 'cafe', 'kopitiam', 'restaurant'].includes(b.type)) },
  { id: 'dollar', name: 'First dollar, framed', note: 'From the first customer ever', skill: 'social', plus: 14, ok: l => l.biz.length > 0 },
  { id: 'notes', name: 'Annotated textbooks', note: 'Full of arrows and small jokes', skill: 'knowledge', plus: 14, ok: l => l.school.quals.some(q => q === 'uni' || q === 'poly') },
  { id: 'shoes', name: 'Lucky running shoes', note: 'They have stories. And holes', skill: 'fitness', plus: 16, ok: l => l.skills.fitness >= 50 || count(l, 'fitness') >= 8 },
  { id: 'camera', name: 'Old film camera', note: 'One photo still inside', skill: 'creativity', plus: 16, ok: l => l.album.length >= 5 || l.skills.creativity >= 50 },
  { id: 'quilt', name: 'Neighbours’ quilt', note: 'One square from every floor', skill: 'social', plus: 18, ok: l => l.community >= 40 },
  { id: 'fan', name: 'Rattan hand fan', note: 'Survived every power cut', skill: 'cooking', plus: 6, ok: l => l.me.ageM >= 80 * 12 },
]
export interface Feat { id: string; name: string; note: string; pts: number; ok: (l: Life) => boolean }
const kin = (l: Life, r: string[]) => l.people.filter(p => r.includes(p.rel)).length
export const FEATS = (H: { worth: (l: Life) => number; ready: (l: Life) => number }): Feat[] => [
  { id: 'home', name: 'Our own front door', note: 'Own a home', pts: 10, ok: l => l.homes.some(h => !h.rented) },
  { id: 'debtfree', name: 'Paid in full', note: 'Own a home with no loan left', pts: 15, ok: l => l.homes.some(h => !h.rented && h.loan < 1) },
  { id: 'degree', name: 'Cap and gown', note: 'Earn a degree', pts: 10, ok: l => l.school.quals.includes('uni') },
  { id: 'boss', name: 'Towkay', note: 'Start a business', pts: 10, ok: l => l.biz.length > 0 },
  { id: 'chain', name: 'Branch three', note: 'Run a business with 3 outlets', pts: 25, ok: l => l.biz.some(b => !b.closed && b.outlets >= 3) },
  { id: 'top', name: 'Corner office', note: 'Reach the top rank of any job', pts: 15, ok: l => l.job?.rank === 3 },
  { id: 'million', name: 'Seven figures', note: 'Net worth of $1 million', pts: 25, ok: l => l.mode !== 'sandbox' && H.worth(l) >= 1e6 },
  { id: 'service', name: 'Pink IC back', note: 'Complete National Service', pts: 10, ok: l => l.ns.phase === 'done' && l.ns.score > 0 },
  { id: 'love', name: 'Twenty years of kopi', note: 'Stay married for 20 years', pts: 20, ok: l => l.love.stage === 'married' && l.month - l.love.since >= 240 },
  { id: 'kids', name: 'Full table', note: 'Raise 3 children', pts: 15, ok: l => kin(l, ['son', 'daughter']) >= 3 },
  { id: 'grand', name: 'Grandparent', note: 'Welcome a grandchild', pts: 15, ok: l => kin(l, ['grandson', 'granddaughter']) > 0 },
  { id: 'kind', name: 'Heart of the estate', note: 'Reach 100 community spirit', pts: 15, ok: l => l.community >= 100 },
  { id: 'world', name: 'Four stamps', note: 'Photograph every holiday spot', pts: 25, ok: l => l.album.length >= 20 },
  { id: 'ready', name: 'Ready to rest', note: 'Fully fund your retirement', pts: 20, ok: l => l.me.ageM >= 55 * 12 && H.ready(l) >= 100 },
  { id: 'will', name: 'In good order', note: 'Write a will', pts: 5, ok: l => !!l.will },
  { id: 'gen2', name: 'The story goes on', note: 'Reach generation 2', pts: 10, ok: l => l.generation >= 2 },
  { id: 'gen3', name: 'Three generations', note: 'Reach generation 3', pts: 25, ok: l => l.generation >= 3 },
  { id: 'gen5', name: 'Family of the estate', note: 'Reach generation 5', pts: 50, ok: l => l.generation >= 5 },
  { id: 'island', name: 'Round the island', note: 'Visit all three new districts', pts: 15, ok: l => l.visited.length >= 3 }, { id: 'hawk', name: 'Known at the market', note: 'Sell 100 things you made or traded', pts: 20, ok: l => (l.fun.sold ?? 0) >= 100 },
  { id: 'empire', name: 'On every corner', note: 'Have branches in 3 districts', pts: 30, ok: l => new Set(l.biz.filter(b => !b.closed).flatMap(b => b.sites ?? [])).size >= 3 },
  { id: 'shelf', name: 'A crowded shelf', note: 'Collect 4 family heirlooms', pts: 25, ok: l => l.heirlooms.length >= 4 },
  { id: 'hundred', name: 'A letter for 100', note: 'Live to 100', pts: 25, ok: l => l.me.ageM >= 1200 },
]
export const RANKS: [number, string][] = [[0, 'New on the block'], [30, 'Familiar faces'], [80, 'Known by name'], [150, 'Pillars of the estate'], [240, 'Estate legends']]
/** Things to do once work stops. */
export const SILVER: { id: string; name: string; note: string; kind: 'timing' | 'memory'; hint: string; cta?: string; rounds: number; need?: 'grandkid' | 'expert' }[] = [
  { id: 'taichi', name: 'Morning tai chi', note: 'Health up, stress down', kind: 'timing', hint: 'Move slowly, stop in the green', cta: 'Flow', rounds: 5 },
  { id: 'kakis', name: 'Kopi with old friends', note: 'Closer to your friends', kind: 'memory', hint: 'Remember who ordered what', rounds: 6 },
  { id: 'grandkid', name: 'Day out with a grandchild', note: 'Bond and lots of fun', kind: 'timing', hint: 'Catch the bubbles', cta: 'Pop', rounds: 5, need: 'grandkid' },
  { id: 'mentor', name: 'Mentor a young worker', note: 'Community spirit and pride', kind: 'memory', hint: 'Match each problem to an answer', rounds: 6, need: 'expert' },
  { id: 'choir', name: 'Estate choir', note: 'Creativity and new friends', kind: 'timing', hint: 'Come in on the beat', cta: 'Sing', rounds: 6 },
]
export const BUCKET: { id: string; name: string; ok: (l: Life) => boolean }[] = [
  { id: 'snow', name: 'Build a snowman', ok: l => l.album.includes('snow:p0') }, { id: 'tulip', name: 'Stand in a field of tulips', ok: l => l.album.includes('bosphorus:p0') },
  { id: 'bounce', name: 'Bounce on a trampoline after 55', ok: l => count(l, 'oldbounce') > 0 }, { id: 'stage', name: 'Perform on stage 3 times', ok: l => count(l, 'perform') >= 3 },
  { id: 'fish', name: 'Go fishing 3 times', ok: l => count(l, 'fishing') >= 3 }, { id: 'garden', name: 'Tend the garden 5 times', ok: l => count(l, 'garden') >= 5 },
  { id: 'help', name: 'Volunteer 5 times', ok: l => count(l, 'volunteer') >= 5 }, { id: 'taichi', name: 'Do tai chi 5 times', ok: l => count(l, 'taichi') >= 5 },
  { id: 'will', name: 'Write your will', ok: l => !!l.will }, { id: 'grand', name: 'Spend a day with a grandchild', ok: l => count(l, 'grandkid') > 0 },
]
