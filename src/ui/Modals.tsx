import { useEffect, useState } from 'react'
import { hush, speak } from '../game/voice'
import { DATES } from '../config/family'
import { canCommit, dateBlock, mayDate, partner } from '../game/love'
import { Care } from './Family'
import { Stall } from './Market'
import { districtOf } from '../config/districts'
import { Mrt, Ride } from './Jalan'
import { freeRide } from '../game/wealth'
import { CCAS, GOODS, RECIPES, STALLS } from '../config/content'
import { POLICY } from '../config/policy'
import { eventNow, isStudent, years } from '../game/sim'
import { askOut, becomeCouple, goOnDate, withKid, busTo, chat, cook, dietOk, joinPlaza, mut, rest, sleep, startMini, toast, treat, useGame, useItem } from '../game/store'
import type { Life, Person } from '../game/types'
import { Bar, Icon, Sheet, money } from './bits'
import { FoodRows, Goods, MAP, Phone } from './Phone'
const close = () => useGame.setState({ modal: null })
function greeting(p: Person, l: Life) {
  const y = years(l.me.ageM), a = years(p.ageM), h = l.minute / 60, hi = h < 12 ? 'Good morning' : h < 18 ? 'Hello' : 'Good evening', ev = eventNow(l)
  if (a < 2) return 'Ba! Ba ba.'
  if (p.job === 'instructor') return l.ns.trained ? 'Good work today. Drink water, clean your boots, rest early.' : l.ns.hurt ? 'Light duty means light duty. No heroics.' : 'Listen up! Report to the board and give me your best.'
  if (p.job === 'bunkmate') return ['Did you hide any snacks? I found prawn crackers under my pillow.', 'My feet have resigned. The rest of me is still serving.', 'When we finish, first round of teh tarik is on me.', 'Cannot sleep. Is that you snoring, or the generator?'][p.id.charCodeAt(0) % 4]
  if (p.unit && y > 19) return 'Remember the obstacle course? My knees do.'
  if (['mother', 'father', 'grandmother', 'grandfather'].includes(p.rel)) return y < 2 ? 'Who is my clever little one? You are!' : y < 7 ? 'Hold my hand when we cross the road, okay?' : y < 18 ? (l.needs.hunger < 50 ? 'Have you eaten? You look thin.' : l.school.homework ? 'Homework first, then playground.' : 'How was your day? Tell me everything.') : l.needs.stress > 60 ? 'You work too hard. Come home for soup.' : 'You always have a key to this door.'
  if (p.id === l.love.partner) return l.love.stage === 'separated' ? 'I do not know what to say yet. But hello.' : l.love.tension > 55 ? 'Can we talk? Properly, I mean.' : p.hh ? (h > 18 ? 'Leave the dishes. Sit with me a while.' : 'You left your umbrella. I put it in your bag.') : 'I was hoping I would run into you.'
  if (['grandson', 'granddaughter'].includes(p.rel)) return a < 13 ? 'Can we feed the otters? You promised!' : 'Tell me about when you were young.'
  if (['son', 'daughter'].includes(p.rel) && p.kid) return a < 4 ? 'Up! Up!' : a < 13 ? `Look, I am getting really good at ${p.kid.talent}!` : a < 20 ? (p.bond > 60 ? 'Do not wait up. Okay, wait up a little.' : 'Fine. Everything is fine.') : 'You were right about most things. Do not let it go to your head.'
  if (['brother', 'sister'].includes(p.rel)) return y < 13 ? 'Race you to the lift!' : 'You still owe me a kopi from last week.'
  if (['niece', 'nephew', 'son', 'daughter'].includes(p.rel)) return a < 12 ? 'Tell me the story about the otters again!' : 'Any advice for me?'
  if (ev && !l.joinedEvent && a > 10) return `${hi}! Are you coming to the plaza? ${ev.name} is on.`
  if (l.weather === 'rain') return 'Wah, this rain. Good thing the void deck is dry.'
  if (p.traits.includes('funny')) return 'Why did the MRT blush? It saw the platform gap.'
  if (p.job === 'hawker') return 'Eat already or not? Today’s batch is a good one.'
  if (p.job === 'gardener') return 'The kai lan is almost ready. Patience is the best fertiliser.'
  if (p.rel === 'friend') return a < 10 ? 'Want to go on the swing after this?' : p.bond > 60 ? 'There you are! I saved you a seat.' : 'Oh hey, I have seen you around.'
  return p.bond > 50 ? `${hi}, ${l.me.given}! Always nice to see you.` : `${hi}. Lovely day, isn’t it?`
}
function Talk({ id }: { id: string }) {
  const l = useGame(s => s.life!), p = l.people.find(x => x.id === id)!, [line, setLine] = useState(() => greeting(p, l)), [gifts, setGifts] = useState(false), [plan, setPlan] = useState(false), romance = mayDate(l, p) && !l.seen.includes('no:' + p.id) || p.id === l.love.partner, block = p.id === l.love.partner || romance ? dateBlock(l, p) : null, taken = !!partner(l) && l.love.partner !== p.id, child = !!p.kid && p.hh && years(l.me.ageM) >= 18, mine = GOODS.filter(g => ['toy', 'flowers', 'book', 'snack'].includes(g.id) && l.bag[g.id])
  const y = years(l.me.ageM), say = () => speak(line, { id: p.id, age: years(p.ageM), sex: p.sex, firm: p.job === 'instructor' })
  useEffect(() => { say(); return hush }, [line])
  return <Sheet title={p.given} onClose={close}><p className="text-mute -mb-1">{p.line === 'family' ? `Your ${p.rel}` : p.job ?? 'Friend'}, {p.ageM < 24 ? `${p.ageM} month${p.ageM === 1 ? '' : 's'} old` : years(p.ageM)}. {p.traits.join(' and ')}.</p><button onClick={say} aria-label="Hear it again" className="flex gap-3 items-start text-left bg-sky rounded-2xl p-4"><span className="head flex-1 text-[22px] font-medium">{line}</span><span className="text-blue shrink-0"><Icon n="ear" /></span></button><div className="flex items-center gap-3"><b>Bond</b><Bar v={p.bond} c="#e0558f" h={10} /></div>
    {child && p.ageM < 36 && <Care p={p} />}{child && p.ageM >= 36 && p.ageM < 216 && <div className="flex gap-2">{p.ageM >= 84 && <button className="btn sm flex-1" onClick={() => withKid(p.id, 'kidhw')}>Homework together</button>}{p.ageM < 156 && <button className="btn sm flex-1" onClick={() => withKid(p.id, 'kidplay')}>Play together</button>}</div>}
    {plan ? <>{DATES.map(d => <button key={d.id} className="row" disabled={l.cash + l.savings < d.cost} onClick={() => goOnDate(p.id, d.id)}><span className="flex-1"><b>{d.name}</b><span className="block text-[14px]">{d.note}{d.likes.some(i => p.interests?.includes(i)) ? '. Sounds like their thing' : ''}</span></span><b className="head text-blue">{d.cost ? money(d.cost) : 'Free'}</b></button>)}<button className="btn blue sm" onClick={() => setPlan(false)}>Back</button></> : gifts ? <>{mine.map(g => <button key={g.id} className="row font-bold" onClick={() => { setLine(chat(p, 'gift', g.id)); setGifts(false) }}>{g.name}</button>)}<button className="btn blue sm" onClick={() => setGifts(false)}>Back</button></> : <div className="grid grid-cols-2 gap-2"><button className="btn pale" onClick={() => setLine(chat(p, 'chat'))}>{y < 2 ? 'Babble' : 'Chat'}</button><button className="btn pale" onClick={() => setLine(y < 2 ? 'Peekaboo to you too!' : chat(p, 'joke'))}>{y < 2 ? 'Peekaboo' : 'Tell a joke'}</button>{p.line === 'family' ? <button className="btn pale" onClick={() => setLine(chat(p, 'hug'))}>Hug</button> : <button className="btn pale" disabled={y < 7} onClick={() => setLine(chat(p, 'help'))}>Offer help</button>}<button className="btn pale" disabled={!mine.length} onClick={() => setGifts(true)}>Give a gift</button>{romance && !taken && <button className="btn col-span-2" disabled={!!block && !/stay friends/.test(block)} onClick={() => { const no = p.id === l.love.partner ? '' : askOut(p.id); if (no) setLine(no); else setPlan(true) }}>{block && !/stay friends/.test(block) ? block : 'Go on a date'}</button>}{canCommit(l, p) && <button className="btn col-span-2" onClick={() => setLine(becomeCouple(p.id))}>Ask to be a couple</button>}{p.id === l.love.partner && <button className="btn blue col-span-2" onClick={() => useGame.setState({ modal: { t: 'phone', app: 'family:Partner' } })}>About the two of you</button>}</div>}</Sheet>
}
export function Modals() {
  const m = useGame(s => s.modal), l = useGame(s => s.life!); if (!m) return null
  const y = years(l.me.ageM)
  switch (m.t) {
    case 'phone': return <Phone key={m.app ?? 'home'} app={m.app} />
    case 'talk': return l.people.some(p => p.id === m.id) ? <Talk key={m.id} id={m.id} /> : null
    case 'stall': return <Sheet title={STALLS[m.id].name} onClose={close}><p className="font-bold">Cash: {money(l.cash)}{y < 7 ? ', and your family is paying' : ''}</p><FoodRows stall={m.id} /><p className="text-[13px] text-mute">Prices include GST.</p></Sheet>
    case 'shop': return <Sheet title="Happy Basket Mart" onClose={close}><Goods /></Sheet>
    case 'cook': return <Sheet title="Cook at home" onClose={close}>{RECIPES.map(r => { const miss = r.needs.filter(n => !l.bag[n]), ok = dietOk(l.diet, r.tags); return <button key={r.id} className="row" disabled={!!miss.length || !ok} onClick={() => cook(r.id)}><span className="flex-1"><b>{r.name}</b><span className="block text-[14px]">{!ok ? `Not ${l.diet}` : miss.length ? 'Missing ' + miss.map(n => GOODS.find(g => g.id === n)!.name.toLowerCase()).join(', ') : 'You have everything'}</span></span><b className="head text-blue">Food +{r.hunger}</b></button> })}<p className="text-[14px]">Buy groceries at the minimart or in the Trolley app.</p></Sheet>
    case 'sleep': return <Sheet title="Bedtime" onClose={close}><p>{l.agePace ? `Sleeping moves life on by ${l.agePace === 12 ? 'a year' : l.agePace === 1 ? 'a month' : '3 months'}. Pay, bills and school all move with it.` : 'Ageing is paused. Sleeping moves on one day, and a month of pay and bills.'}</p><button className="btn" onClick={sleep}>{l.scene === 'bunk' ? 'Lights out' : 'Sleep until morning'}</button><button className="btn pale" onClick={() => { rest('nap'); close() }}>Just a nap</button><button className="btn blue" onClick={() => useGame.setState({ modal: { t: 'phone', app: 'settings' } })}>Change ageing pace or skip ahead</button></Sheet>
    case 'market': return districtOf(l.scene) ? <Stall /> : null
    case 'mrt': return <Mrt />
    case 'taxi': return <Ride how="taxi" />
    case 'drive': return <Ride how="car" />
    case 'bus': { const f = freeRide(l) ? 0 : isStudent(l) ? POLICY.busFare.student : y >= 60 ? POLICY.busFare.senior : POLICY.busFare.adult; return <Sheet title="Bus 214, estate loop" onClose={close}><p>{f ? `${money(f)} a ride` : l.pass ? 'Free with your pass' : 'Free for young children'}. It takes 15 minutes.</p>{MAP.filter(x => x[0] !== 'bus').map(([k, n]) => <button key={k} className="row font-bold" onClick={() => busTo(k)}>{n}</button>)}<p className="text-[14px]">For the other districts, take the MRT.</p></Sheet> }
    case 'cca': { const c = CCAS.find(x => x.id === l.school.cca); return <Sheet title="Co-curricular activities" onClose={close}>{c && <button className="btn" onClick={() => l.minute > 18 * 60 ? toast('Practice ends at 6 pm') : startMini(c.mini === 'timing' ? { kind: 'timing', title: c.name, hint: 'Find the rhythm', ctx: 'cca', rounds: 5, cta: 'Go' } : { kind: 'memory', title: c.name, hint: 'Match the parts', ctx: 'cca', rounds: 6 })}>Practise {c.name.toLowerCase()}</button>}<p>{c ? 'You can switch at any time.' : 'Pick one. Each builds a different skill.'}</p>{CCAS.map(x => <button key={x.id} className="row" disabled={x.id === l.school.cca} onClick={() => { mut(q => { q.school.cca = x.id }); toast(`Joined ${x.name}`) }}><b className="flex-1">{x.name}</b><span className="capitalize">{x.skill}</span></button>)}</Sheet> }
    case 'clinic': return <Sheet title="Rintis Polyclinic" onClose={close}><p>{l.needs.health > 80 ? 'You look well. A check-up never hurts.' : l.needs.health > 50 ? 'A little run down. Let us take a look.' : 'Come in, sit down. We will sort you out.'}</p><div className="flex items-center gap-3"><b>Health</b><Bar v={l.needs.health} c="#e2493a" h={10} /></div><button className="btn" onClick={treat}>{y < 18 ? 'See the doctor (family pays)' : `See the doctor, ${money(y >= 60 ? 9 : 18)}`}</button>{y >= 18 && <p className="text-[14px]">MediSave is used first if you have it: {money(l.cpf.ma)}.</p>}</Sheet>
    case 'plaza': { const e = eventNow(l); return e ? <Sheet title={e.name} onClose={close}><p className="text-[18px]">{e.line}</p><button className="btn" disabled={l.joinedEvent} onClick={joinPlaza}>{l.joinedEvent ? 'You joined today' : 'Join in'}</button><button className="btn blue" onClick={close}>Just looking</button></Sheet> : null }
    case 'bag': { const own = GOODS.filter(g => l.bag[g.id] > 0); return <Sheet title="Your bag" onClose={close}>{own.length ? own.map(g => <button key={g.id} className="row" onClick={() => useItem(g.id)}><span className="flex-1"><b>{g.name}</b><span className="block text-[14px]">{g.kind === 'furniture' ? 'Place it at home' : g.id === 'bicycle' ? 'Tap to get on or off' : g.note}</span></span><b className="head text-blue text-[18px]">×{l.bag[g.id]}</b></button>) : <p>Your bag is empty. The minimart has groceries, toys and furniture.</p>}</Sheet> }
    default: return null
  }
}
