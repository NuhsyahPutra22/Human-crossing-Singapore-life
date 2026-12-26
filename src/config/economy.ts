/** SIMULATED ECONOMY AND INVESTMENTS. All assets are fictional, all money is virtual, and none of this is financial advice. */
export type PhaseId = 'boom' | 'steady' | 'slow' | 'slump'
export const PHASES: Record<PhaseId, { name: string; demand: number; drift: number; layoffs: number; homes: number; months: [number, number]; next: PhaseId[]; news: string[] }> = {
  boom: { name: 'Booming', demand: 1.16, drift: 0.007, layoffs: 0.4, homes: 1.9, months: [10, 26], next: ['steady', 'steady', 'slow'], news: ['Hiring is up across the island', 'Queues everywhere as shoppers spend more'] },
  steady: { name: 'Steady', demand: 1, drift: 0.001, layoffs: 1, homes: 1, months: [14, 36], next: ['boom', 'slow', 'steady'], news: ['Growth holds steady this year', 'Exports and spending in balance'] },
  slow: { name: 'Slowing', demand: 0.9, drift: -0.005, layoffs: 2, homes: 0.2, months: [8, 18], next: ['steady', 'steady', 'slump'], news: ['Shoppers tighten their belts', 'Firms put hiring on hold'] },
  slump: { name: 'In recession', demand: 0.76, drift: -0.016, layoffs: 4, homes: -1.4, months: [6, 14], next: ['steady', 'boom'], news: ['Economy shrinks for a second quarter', 'Relief package announced for small shops'] },
}
export interface Asset { id: string; name: string; kind: string; start: number; growth: number; vol: number; beta: number; yield: number; risk: 1 | 2 | 3 | 4 | 5; note: string; shariah?: boolean }
export const ASSETS: Asset[] = [
  { id: 'bond', name: 'Island Savings Bond', kind: 'Bond', start: 100, growth: 0, vol: 0, beta: 0, yield: 0.026, risk: 1, note: 'Price never moves. Pays steady interest' },
  { id: 'sukuk', name: 'Sinar Sukuk Fund', kind: 'Sukuk', start: 50, growth: 0.004, vol: 0.006, beta: 0.1, yield: 0.028, risk: 2, note: 'Shariah-screened, pays profit share', shariah: true },
  { id: 'index', name: 'Lion Island Index Fund', kind: 'Local shares', start: 30, growth: 0.035, vol: 0.034, beta: 1, yield: 0.034, risk: 3, note: 'Thirty of the island’s biggest companies' },
  { id: 'world', name: 'Whole World Fund', kind: 'Global shares', start: 80, growth: 0.066, vol: 0.038, beta: 0.9, yield: 0.014, risk: 3, note: 'Thousands of companies in one fund' },
  { id: 'amanah', name: 'Amanah World Fund', kind: 'Global shares', start: 40, growth: 0.066, vol: 0.041, beta: 0.85, yield: 0.012, risk: 3, note: 'Global shares, Shariah-screened', shariah: true },
  { id: 'reit', name: 'Rintis Property Trust', kind: 'Property trust', start: 12, growth: 0.012, vol: 0.036, beta: 1.1, yield: 0.055, risk: 3, note: 'Owns malls and offices, pays most of its rent out' },
  { id: 'gold', name: 'Gold Vault Fund', kind: 'Gold', start: 60, growth: 0.035, vol: 0.04, beta: -0.7, yield: 0, risk: 3, note: 'Often rises when shares fall', shariah: true },
  { id: 'tech', name: 'Merbok Robotics', kind: 'Single company', start: 18, growth: 0.085, vol: 0.115, beta: 1.8, yield: 0, risk: 5, note: 'One company. Can soar or sink' },
]
export const INVEST = { minAge: 18, fee: 0.0025, minBuy: 50 }
