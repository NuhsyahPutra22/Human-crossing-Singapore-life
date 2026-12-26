/** Guided tasks. They teach the game one small step at a time, from birth to passing the story on. Ages are in months. */
import type { Life } from '../game/types'
import { JOBS } from './content'
export interface Step {
  id: string; from: number; to?: number
  text: string
  /** How to do it. {walk} and {use} become the right words for a phone or a keyboard. */
  how: string | ((l: Life) => string)
  /** Where the yellow beam stands: a town place, or "place>thing" for something indoors. */
  nav?: string | ((l: Life) => string | undefined)
  /** The phone app that does it, opened when the card is tapped. */
  app?: string
  /** False while the step cannot be done yet, so the next one is offered instead. */
  ready?: (l: Life) => boolean
  done: (l: Life) => boolean
}
export interface Chapter { id: string; name: string; steps: Step[] }
const Y = 12, n = (l: Life, k: string) => l.fun.count[k] ?? 0
const sleeps = (l: Life, target: number) => { if (!l.agePace) return 'Ageing is paused. Open Settings on your phone to start it again.'; const k = Math.max(1, Math.ceil((target - l.me.ageM) / l.agePace)); return `Go to your bed and sleep. About ${k} more sleep${k > 1 ? 's' : ''} to go.` }
export const GUIDE: Chapter[] = [
  { id: 'baby', name: 'Baby days', steps: [
    { id: 'home', from: 0, to: 11, text: 'Go home with your family', how: '{walk} to crawl to the yellow beam, then {use}.', nav: 'ward>exit', done: l => l.scene !== 'ward' },
    { id: 'milk', from: 0, to: 35, text: 'Drink some milk', how: 'Follow the beam to the kitchen, then {use}. This fills your orange food bubble.', nav: 'home>stove', done: l => n(l, 'milk') > 0 },
    { id: 'blocks', from: 0, to: 35, text: 'Play with your blocks', how: 'They are on the yellow mat. Playing fills your pink fun bubble.', nav: 'home>toys', done: l => n(l, 'fun') > 0 || l.seen.includes('steps') },
    { id: 'bath', from: 0, to: 35, text: 'Take a bath', how: 'The bathroom is the pale blue corner. This fills your blue clean bubble.', nav: 'home>shower', done: l => n(l, 'shower') > 0 },
    { id: 'sleep', from: 0, text: 'Sleep to grow older', how: l => l.agePace ? `Go to your bed and choose Sleep. You wake up ${l.agePace === 1 ? '1 month' : l.agePace === 12 ? '1 year' : l.agePace + ' months'} older.` : 'Go to your bed and choose Sleep to start a new day.', nav: 'home>bed', done: l => n(l, 'sleep') > 0 },
    { id: 'nine', from: 0, to: 11, text: 'Grow to 9 months', how: l => sleeps(l, 9), nav: 'home>bed', done: l => l.me.ageM >= 9 },
    { id: 'steps', from: 9, to: 35, text: 'Take your first steps', how: 'Go back to your blocks and try to stand up.', nav: 'home>toys', done: l => l.seen.includes('steps') },
    { id: 'one', from: 0, to: 23, text: 'Reach your first birthday', how: l => sleeps(l, 12) + ' Then you can go outside.', nav: 'home>bed', done: l => l.me.ageM >= 12 },
  ] },
  { id: 'town', name: 'Out and about', steps: [
    { id: 'out', from: 12, text: 'Go downstairs to the town', how: 'Walk to the front door, then {use}.', nav: 'home>door', done: l => l.scene === 'town' },
    { id: 'orbs', from: 12, text: 'Catch 3 stars', how: l => `Walk into the yellow stars floating around town. ${Math.min(3, n(l, 'orb'))} of 3 caught.`, done: l => n(l, 'orb') >= 3 },
    { id: 'chat', from: 12, text: 'Chat with someone', how: 'Walk up to anyone you see, then {use}.', done: l => n(l, 'chat') > 0 },
    { id: 'swing', from: 12, to: 12 * Y, text: 'Ride the swing', how: 'Tap when the marker is in the green.', nav: 'playground', done: l => n(l, 'swing') > 0 },
    { id: 'cat', from: 24, text: 'Stroke Kopi the tabby cat', how: 'Follow the beam to find Kopi.', nav: 'cat', done: l => n(l, 'petcat') > 0 },
    { id: 'dress', from: 24, text: 'Spend stars on something fun', how: 'Tap here to open the Star Shop. A red cap costs 25 stars.', app: 'stars', ready: l => l.fun.stars >= 25, done: l => l.fun.own.length > 0 },
    { id: 'four', from: 12, to: 4 * Y + 11, text: 'Grow to 4 years old', how: l => sleeps(l, 4 * Y) + ' Settings on your phone can also skip a year.', nav: 'home>bed', done: l => l.me.ageM >= 4 * Y },
    { id: 'preschool', from: 4 * Y, to: 7 * Y - 1, text: 'Go to preschool', how: 'It runs on weekdays until 2 pm. Go to the yellow desk inside, then {use}.', nav: 'preschool>desk', done: l => n(l, 'class:preschool') > 0 },
    { id: 'seven', from: 4 * Y, to: 7 * Y + 11, text: 'Grow to 7 years old', how: l => sleeps(l, 7 * Y) + ' Primary school comes next.', nav: 'home>bed', done: l => l.me.ageM >= 7 * Y },
  ] },
  { id: 'school', name: 'School days', steps: [
    { id: 'class', from: 7 * Y, to: 17 * Y - 1, text: 'Attend a school lesson', how: 'It runs on weekdays until 2 pm. Go to the yellow desk inside, then {use}.', nav: 'school>desk', done: l => n(l, 'class:primary') + n(l, 'class:secondary') > 0 },
    { id: 'homework', from: 7 * Y, to: 17 * Y - 1, text: 'Do your homework', how: 'Use the desk at home on the day you had a lesson. It raises your average.', nav: 'home>desk', ready: l => l.school.homework, done: l => n(l, 'homework') > 0 },
    { id: 'cca', from: 7 * Y, to: 17 * Y - 1, text: 'Join a CCA', how: 'Pick an after-school club at the board inside the school.', nav: 'school>cca', done: l => l.school.cca !== null },
    { id: 'eat', from: 7 * Y, text: 'Eat at the hawker centre', how: 'Follow the beam to a stall and choose a dish.', nav: 'stall2', done: l => n(l, 'eat') > 0 },
    { id: 'mission', from: 2 * Y, text: 'Finish a daily mission', how: 'Tap here to see today’s three. Each one pays 12 stars.', app: 'today', done: l => l.fun.quests.some(q => q.done) },
    { id: 'district', from: 8 * Y, text: 'Visit another district', how: 'Take the MRT and pick somewhere new, such as Sky Garden.', nav: 'mrt', done: l => l.visited.length > 0 },
    { id: 'psle', from: 7 * Y, to: 14 * Y, text: 'Sit your PSLE at 13', how: l => `Lessons and homework raise your average. ${sleeps(l, 13 * Y)}`, nav: 'home>bed', done: l => l.school.psle !== null },
    { id: 'sec', from: 13 * Y, to: 18 * Y, text: 'Finish secondary school at 17', how: l => `Keep your average up for the exam. ${sleeps(l, 17 * Y)}`, nav: 'home>bed', done: l => l.school.sec !== null },
  ] },
  { id: 'adult', name: 'Making your own way', steps: [
    { id: 'job', from: 17 * Y, to: 65 * Y, text: 'Get your first job', how: 'Tap here to open Job Kaki. Pick a job and pass the interview with 60%.', app: 'jobs', ready: l => l.school.stage === 'none' && l.ns.phase !== 'serving' && l.ns.phase !== 'letter' && !l.retired, done: l => !!l.job },
    { id: 'shift', from: 15 * Y, to: 65 * Y, text: 'Work a shift', how: l => l.job?.partTime ? 'Part-time shifts are on weekends. Start before 6 pm.' : 'Go to work on a weekday and start before 6 pm.', nav: l => JOBS.find(j => j.id === l.job?.id)?.nav, ready: l => !!l.job, done: l => !!l.job?.workedToday },
    { id: 'save', from: 18 * Y, text: 'Put $100 into savings', how: 'Tap here to open Purse, then tap Save 100.', app: 'bank', ready: l => l.cash >= 100, done: l => l.savings >= 100 },
    { id: 'homeown', from: 21 * Y, text: 'Get a home of your own', how: 'Tap here to open Rumah. You can rent a room, or save up to buy.', app: 'homes', ready: l => l.ns.phase !== 'serving', done: l => l.homes.length > 0 || !!l.bto },
    { id: 'holiday', from: 18 * Y, text: 'Take a holiday', how: 'Tap here to open Jetset and pick a place. Take one photo there.', app: 'trip', ready: l => l.ns.phase !== 'serving', done: l => l.album.length > 0 },
  ] },
  { id: 'later', name: 'Passing it on', steps: [
    { id: 'bucket', from: 55 * Y, text: 'Tick off 3 bucket list wishes', how: l => `Tap here to open Legacy and see your list. ${Math.min(3, l.bucket.length)} of 3 done.`, app: 'legacy', done: l => l.bucket.length >= 3 },
    { id: 'will', from: 55 * Y, text: 'Write your will', how: 'Tap here to open Legacy, then Will. Choose who carries your story on.', app: 'legacy', done: l => !!l.will },
  ] },
]
export const GUIDE_STARS = 5
