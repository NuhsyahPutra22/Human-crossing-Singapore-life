/** Insurance, card and loan rules for the simulation. Simplified game values, not real products. */
export const FINANCE = {
  health: { name: 'Hospital plan', covers: 0.85, premium: (age: number) => Math.round(18 + Math.max(0, age - 30) * 1.4 + Math.max(0, age - 60) * 4) },
  life: { name: 'Family protection plan', payout: 100000, untilAge: 80, premium: (age: number) => Math.round(22 + Math.max(0, age - 28) * 1.9) },
  card: { minAge: 21, minPay: 2000, limitMonths: 2, yearlyRate: 0.26, minPayment: 0.05 },
  loan: { minAge: 21, minPay: 2000, maxMonths: 4, yearlyRate: 0.07, months: 36 },
  hospital: { chance: 0.018, bill: [900, 4200] as [number, number] },
  retrenchChance: 0.0018, severanceMonths: 2, annualLeave: 14,
}
