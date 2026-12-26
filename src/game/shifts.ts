/** Turns a job or training type into a playable mini-game. */
import type { Mini } from './store'
import * as Q from './questions'
import { shuffle } from './rng'
const R = Math.random
type M = Omit<Mini, 'ctx'>
const timing = (title: string, hint: string, cta: string, rounds = 5): M => ({ kind: 'timing', title, hint, cta, rounds })
const quiz = (title: string, hint: string, questions: Q.Question[]): M => ({ kind: 'quiz', title, hint, questions })
const CARE = [{ name: 'Wound dressing for bed 3', parts: ['Gloves', 'Saline', 'Gauze', 'Tape'] }, { name: 'Blood pressure check for Mdm Rohani', parts: ['Cuff', 'Chart', 'Chair'] }, { name: 'Temperature round', parts: ['Thermometer', 'Wipes', 'Chart'] }, { name: 'Vaccination for a nervous boy', parts: ['Gloves', 'Swab', 'Vaccine', 'Sticker'] }, { name: 'Lunch for bed 7, soft diet', parts: ['Porridge', 'Spoon', 'Water'] }]
const KIT = [{ name: 'Field kit for section 1', parts: ['Water bottle', 'Poncho', 'Torch', 'Map'] }, { name: 'First aid bag', parts: ['Bandages', 'Gloves', 'Cold pack'] }, { name: 'Rain shelter', parts: ['Groundsheet', 'Poles', 'Rope', 'Pegs'] }, { name: 'Cookhouse resupply', parts: ['Rice', 'Oil', 'Vegetables', 'Eggs'] }, { name: 'Night walk set', parts: ['Torch', 'Batteries', 'Whistle'] }]
export function buildShift(kind: string): M {
  switch (kind) {
    case 'order': return { kind: 'order', title: 'Lunch rush', hint: 'Tap the parts of each dish', rounds: 4 }
    case 'care': return { kind: 'order', title: 'Ward round', hint: 'Fill the tray for each patient', rounds: 4, orders: shuffle(R, CARE) }
    case 'kit': return { kind: 'order', title: 'Stores counter', hint: 'Pack exactly what the list says', rounds: 4, orders: shuffle(R, KIT) }
    case 'change': return { kind: 'change', title: 'At the till', hint: 'Give the exact change', rounds: 4 }
    case 'route': return { kind: 'route', title: 'Shortest way there', hint: 'Tap squares from the yellow start to the flag', rounds: 3 }
    case 'cable': return { kind: 'route', title: 'Cable run', hint: 'Link the start to the flag with the fewest squares', rounds: 3 }
    case 'signal': return { kind: 'sequence', title: 'Signal lamps', hint: 'Watch the lamps, then repeat them', rounds: 4 }
    case 'team': return { kind: 'memory', title: 'Build the shelter together', hint: 'Match the parts with your section', rounds: 6 }
    case 'drill': return { kind: 'command', title: 'Drill practice', hint: 'Listen, then respond', rounds: 8 }
    case 'crane': return timing('Crane signals', 'Stop the beam over the green mark', 'Lower')
    case 'hose': return timing('Hose drill', 'Release the water when you are on target', 'Spray', 6)
    case 'convoy': return timing('Convoy spacing', 'Brake inside the safe gap', 'Brake', 6)
    case 'photo': return timing('Wedding shoot', 'Catch the smile at the right moment', 'Snap', 6)
    case 'teach': return quiz('Marking time', 'Check each pupil’s work', Q.marking(R))
    case 'aid': return quiz('First aid class', 'Choose the safest first step', Q.aid(R))
    case 'patrol': return quiz('On patrol', 'What would a good officer do?', Q.patrol(R))
    case 'cases': return quiz('Case desk', 'Decide fairly', Q.cases(R))
    case 'consult': return quiz('Consultation', 'Choose the safest next step', Q.consult(R))
    case 'homes': return quiz('Client meetings', 'Match the client to a home', Q.homes(R))
    case 'figures': return quiz('Morning figures', 'Read the numbers', Q.figures(R))
    case 'bugs': case 'logs': case 'ledger': case 'records': return { kind: 'spot', title: { bugs: 'Code review', logs: 'Security watch', ledger: 'Month-end close', records: 'Records office' }[kind], hint: 'Tap the line that is wrong', spots: Q.spots(R, kind) }
    case 'nappy': return { kind: 'order', title: 'Fresh nappy', hint: 'Everything you need, nothing you do not', rounds: 1, orders: [{ name: 'One very wriggly baby', parts: ['Wipes', 'Cream', 'Clean nappy', 'Funny face'] }, { name: '', parts: ['Umbrella', 'Chilli', 'Stapler', 'Kopi', 'Towel'] }] }
    default: return quiz('Support queue', 'Pick the best first fix', Q.tickets(R))
  }
}
