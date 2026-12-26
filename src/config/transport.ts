/** TRANSPORT RULES. Invented prices, including the simulated COE (the certificate needed to own a vehicle for ten years). */
export type VClass = 'bike' | 'car'
export interface VehicleType { id: string; name: string; cls: VClass; price: number; speed: number; roadTax: number; insurance: number; energy: number; upkeep: number; color: string; shape: 'scooter' | 'moto' | 'small' | 'family' | 'suv' | 'sport'; note: string }
export const VEHICLES: VehicleType[] = [
  { id: 'scooter', name: 'Kancil 125 scooter', cls: 'bike', price: 4200, speed: 11, roadTax: 60, insurance: 380, energy: 32, upkeep: 22, color: '#19b5b0', shape: 'scooter', note: 'Easy on fuel' }, { id: 'moto', name: 'Helang 400', cls: 'bike', price: 13800, speed: 14, roadTax: 190, insurance: 760, energy: 60, upkeep: 40, color: '#d8322c', shape: 'moto', note: 'Quick and light' },
  { id: 'small', name: 'Tupai hatchback', cls: 'car', price: 32000, speed: 12.5, roadTax: 620, insurance: 1200, energy: 150, upkeep: 70, color: '#ffd23f', shape: 'small', note: 'Small, simple, easy to park' }, { id: 'ev', name: 'Kelip electric', cls: 'car', price: 52000, speed: 14, roadTax: 1100, insurance: 1500, energy: 62, upkeep: 45, color: '#5fc0e8', shape: 'small', note: 'Cheap to run, quiet' },
  { id: 'family', name: 'Rusa family car', cls: 'car', price: 58000, speed: 13, roadTax: 980, insurance: 1450, energy: 210, upkeep: 95, color: '#f7f4ee', shape: 'suv', note: 'Room for everyone and the pram' }, { id: 'sport', name: 'Rimau GT', cls: 'car', price: 240000, speed: 17.5, roadTax: 3600, insurance: 5200, energy: 390, upkeep: 420, color: '#ff6b57', shape: 'sport', note: 'Nobody needs this' },
]
export const vehicleType = (id: string) => VEHICLES.find(v => v.id === id)!
export const TRANSPORT = {
  coeMonths: 120, coe: { car: { start: 92000, lo: 38000, hi: 155000, vol: 0.05 }, bike: { start: 8600, lo: 3200, hi: 14000, vol: 0.05 } }, downPayment: 0.4, loanRate: 0.045, loanMonths: 60, parking: { car: 110, bike: 15 }, scrap: 0.35, depreciation: 0.011,
  minAge: 18, theoryFee: 7, theoryPass: 0.75, lessonFee: 78, lessonsNeeded: 3, testFee: 38, testPass: 0.7,
  monthly: { payg: { adult: 96, student: 34, senior: 42 }, pass: { adult: 118, student: 48, senior: 58 }, withVehicle: 20 },
  mrt: { adult: 2.1, student: 0.8, senior: 1.2 }, taxi: { flag: 4.6, town: 5, far: 14 },
}
/** Theory test: road rules in plain words. Drive on the left. */
export const ROAD_RULES: [string, string, string[]][] = [
  ['Which side of the road do you drive on here?', 'The left', ['The right', 'The middle', 'Whichever is empty']], ['The traffic light turns amber and you can stop safely.', 'Stop', ['Speed up', 'Sound the horn and go', 'Close your eyes']], ['Someone steps onto a zebra crossing.', 'Stop and let them cross', ['Flash your lights and go', 'Swerve around them', 'Sound the horn']], ['You had two beers at dinner.', 'Take a taxi or the MRT home', ['Drive slowly', 'Drive with the windows down', 'Drink coffee and drive']],
  ['Your phone rings while you are driving.', 'Ignore it, or pull over safely first', ['Answer quickly', 'Read the message at 60 km/h', 'Ask it to be quiet']], ['Heavy rain starts on the expressway.', 'Slow down, lights on, leave more space', ['Follow the car in front closely', 'Switch on hazards and speed up', 'Brake hard']], ['An ambulance comes up behind with its siren on.', 'Give way safely', ['Race it', 'Stop dead in your lane', 'Follow right behind it']], ['Before changing lanes you should…', 'Check mirrors and blind spot, then signal', ['Just go', 'Signal after moving', 'Look only ahead']], ['A silver zone near a senior centre means…', 'Drive slowly and expect older people crossing', ['Silver cars only', 'Free parking', 'No need to slow down']],
]
