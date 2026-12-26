/**
 * GAME SIMULATION RULES — not financial, housing or education advice.
 * Every figure the simulation uses lives here so it can be updated without touching game code.
 * CPF rates follow the published 2026 table, simplified (no low-wage phase-in, no additional-wage ceiling).
 */
export const POLICY = {
  edition: 'Simulation rules 2026 (simplified)',
  cpf: {
    wageCeiling: 8000,
    // upTo = oldest age in the band. split = share of the total contribution to OA / SA-or-RA / MA.
    bands: [
      { upTo: 35, employee: 0.2, employer: 0.17, split: [0.6217, 0.1621, 0.2162] },
      { upTo: 45, employee: 0.2, employer: 0.17, split: [0.5677, 0.1891, 0.2432] },
      { upTo: 50, employee: 0.2, employer: 0.17, split: [0.5136, 0.2162, 0.2702] },
      { upTo: 55, employee: 0.2, employer: 0.17, split: [0.4055, 0.3108, 0.2837] },
      { upTo: 60, employee: 0.18, employer: 0.16, split: [0.353, 0.3382, 0.3088] },
      { upTo: 65, employee: 0.125, employer: 0.125, split: [0.14, 0.44, 0.42] },
      { upTo: 70, employee: 0.075, employer: 0.09, split: [0.0607, 0.303, 0.6363] },
      { upTo: 999, employee: 0.05, employer: 0.075, split: [0.08, 0.08, 0.84] },
    ],
    interest: { oa: 0.025, sa: 0.04, ma: 0.04, ra: 0.04 },
    retirementAccountAge: 55,
    retirementSum: 220000,
    payoutAge: 65,
    payoutMonths: 240,
  },
  tax: {
    // [chargeable income up to, rate on that slice]
    brackets: [[20000, 0], [30000, 0.02], [40000, 0.035], [80000, 0.07], [120000, 0.115], [160000, 0.15], [200000, 0.18], [Infinity, 0.2]] as [number, number][],
    earnedRelief: 1000,
  },
  gstRate: 0.09,
  savingsInterest: 0.015,
  livingCosts: { sharedHome: 420, soleOccupier: 980, ownHome: 560, phone: 22, transport: 90 },
  studyLoan: { monthlyRepayment: 180, interest: 0.03 },
  education: {
    preschoolAge: 4, primaryAge: 7, secondaryAge: 13, secondaryEndAge: 17,
    courses: {
      ite: { name: 'Institute of Skills', years: 2, fee: 500, minScore: 0, needs: ['sec'], grants: 'ite' },
      poly: { name: 'Polytechnic diploma', years: 3, fee: 3000, minScore: 50, needs: ['sec', 'ite'], grants: 'poly' },
      jc: { name: 'Junior college', years: 2, fee: 400, minScore: 65, needs: ['sec'], grants: 'jc' },
      uni: { name: 'University degree', years: 3, fee: 8500, minScore: 60, needs: ['poly', 'jc'], grants: 'uni' },
      cert: { name: 'Professional certificate', years: 1, fee: 1200, minScore: 0, needs: ['sec'], grants: 'cert' },
    },
    bursary: { lower: 0.85, single: 0.7, middle: 0.35, multi: 0.5, upper: 0, wealthy: 0 },
    scholarshipScore: 88,
  },
  busFare: { adult: 1.8, student: 0.7, senior: 1.0 },
  lifespan: { riskFrom: 78, certainBy: 108 },
}
export type CourseId = keyof typeof POLICY.education.courses
