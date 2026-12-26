/**
 * NATIONAL SERVICE, FICTIONALISED. Invented island camp and branches; terms and allowances are simplified game values.
 * Training is fitness, teamwork, first aid, navigation and logistics only. Change any figure here.
 */
export const SERVICE = {
  liableSex: 'male' as const, liableStatus: ['citizen', 'pr'], letterAgeM: 210, enlistAgeM: 216, latestAgeM: 276,
  termMonths: 24, volunteerMonths: 6, basicMonths: 3, annualLeave: 14,
  allowance: [800, 840, 930, 1180, 1500], completionAward: 3000,
  recall: { everyMonths: 24, cycles: 6, untilAge: 40, makeUpPay: 700 }, fitnessAward: [0, 200, 300, 500],
}
export type BranchId = 'army' | 'police' | 'rescue'
export const BRANCHES: Record<BranchId, { name: string; note: string; ranks: string[]; color: string }> = {
  army: { name: 'Island Army', note: 'Field, medical, supply and signals work', ranks: ['Recruit', 'Private', 'Corporal', 'Sergeant', 'Lieutenant'], color: '#5d7a43' },
  police: { name: 'Island Police', note: 'Neighbourhood patrols and helping the public', ranks: ['Trainee', 'Constable', 'Corporal', 'Sergeant', 'Inspector'], color: '#22406e' },
  rescue: { name: 'Island Rescue', note: 'Fire, ambulance and disaster response', ranks: ['Trainee', 'Private', 'Corporal', 'Sergeant', 'Lieutenant'], color: '#c9452f' },
}
export type Fit = 'A' | 'B' | 'C' | 'E'
export const FIT_TEXT: Record<Fit, string> = { A: 'fit for every role', B: 'fit for most roles', C: 'fit for support roles', E: 'exempt on medical grounds' }
export interface Vocation { id: string; name: string; branch: BranchId; fits: Fit[]; mini: string; note: string; skill: 'knowledge' | 'fitness' | 'social' | 'creativity' | 'cooking' }
const v = (id: string, name: string, branch: BranchId, fits: string, mini: string, skill: Vocation['skill'], note: string): Vocation => ({ id, name, branch, fits: fits.split('') as Fit[], mini, skill, note })
export const VOCATIONS: Vocation[] = [
  v('infantry', 'Infantry', 'army', 'A', 'nav', 'fitness', 'Long walks, map reading, looking after your section'),
  v('medic', 'Combat medic', 'army', 'AB', 'aid', 'social', 'First aid and calm hands'),
  v('logistics', 'Logistics specialist', 'army', 'ABC', 'route', 'knowledge', 'Plan the shortest supply runs'),
  v('supply', 'Supply assistant', 'army', 'ABC', 'kit', 'knowledge', 'Pack each kit list without a mistake'),
  v('transport', 'Transport operator', 'army', 'ABC', 'convoy', 'knowledge', 'Smooth, safe driving with good spacing'),
  v('signals', 'Communications specialist', 'army', 'ABC', 'signal', 'knowledge', 'Remember and repeat light signals'),
  v('admin', 'Administrative support', 'army', 'ABC', 'records', 'knowledge', 'Find mistakes in the records'),
  v('itsupport', 'IT support', 'army', 'ABC', 'ticket', 'knowledge', 'Keep every laptop in camp alive'),
  v('officer', 'Police officer', 'police', 'ABC', 'patrol', 'social', 'Settle problems with good judgement'),
  v('firefighter', 'Firefighter', 'rescue', 'AB', 'hose', 'fitness', 'Aim the hose where it counts'),
  v('responder', 'Emergency medical responder', 'rescue', 'ABC', 'aid', 'social', 'First on the scene'),
]
export const PROGRAMME = [
  { id: 'course', name: 'Obstacle course' }, { id: 'drill', name: 'Drill practice' }, { id: 'nav', name: 'Navigation walk' }, { id: 'aid', name: 'First aid class' }, { id: 'team', name: 'Teamwork task' },
]
/** Drill words are said in Malay, as is customary. */
export const COMMANDS: [string, string][] = [['Sedia!', 'Stand to attention'], ['Senang diri!', 'Stand at ease'], ['Ke kiri, pusing!', 'Turn left'], ['Ke kanan, pusing!', 'Turn right'], ['Hormat!', 'Salute'], ['Cepat, jalan!', 'Quick march']]
