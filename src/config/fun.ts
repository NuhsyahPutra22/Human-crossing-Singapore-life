/** Daily missions, collectables and unlockable dress-up. Stars are only for play and are never bought or sold for money. */
export interface Quest { id: string; kind: string; goal: number; text: string; from?: number; to?: number }
export const QUESTS: Quest[] = [
  { id: 'orbs6', kind: 'orb', goal: 6, text: 'Catch 6 stars around town', from: 2 }, { id: 'orbs12', kind: 'orb', goal: 12, text: 'Catch 12 stars around town', from: 6 },
  { id: 'gold', kind: 'gold', goal: 1, text: 'Reach the golden star on the giant kopi cup', from: 5 }, { id: 'bounce', kind: 'bounce', goal: 5, text: 'Bounce 5 times on a trampoline', from: 3 },
  { id: 'chat3', kind: 'chat', goal: 3, text: 'Chat with 3 different people' }, { id: 'joke', kind: 'joke', goal: 1, text: 'Make someone laugh', from: 5 }, { id: 'gift', kind: 'gift', goal: 1, text: 'Give someone a gift', from: 10 },
  { id: 'eat', kind: 'eat', goal: 1, text: 'Eat something from a hawker stall', from: 8 }, { id: 'ace', kind: 'ace', goal: 1, text: 'Score 80% or more in any mini-game' }, { id: 'mini2', kind: 'mini', goal: 2, text: 'Play 2 mini-games' },
  { id: 'jump', kind: 'jump', goal: 15, text: 'Jump 15 times', from: 2 }, { id: 'walk', kind: 'walk', goal: 250, text: 'Walk 250 metres', from: 2 }, { id: 'pet', kind: 'petcat', goal: 1, text: 'Stroke Kopi the tabby', from: 2 }, { id: 'grove', kind: 'grove', goal: 1, text: 'Visit the family grove', from: 6 },
  { id: 'make', kind: 'make', goal: 4, text: 'Make 4 things to sell', from: 10 }, { id: 'sold', kind: 'sold', goal: 5, text: 'Sell 5 things at a market', from: 10 }, { id: 'act', kind: 'outing', goal: 1, text: 'Try an activity in another district', from: 8 }, { id: 'district', kind: 'district', goal: 1, text: 'Visit another district', from: 8 },
  { id: 'nap', kind: 'rest', goal: 2, text: 'Eat, bathe or rest at home twice', to: 4 }, { id: 'play', kind: 'fun', goal: 1, text: 'Play with your blocks', to: 3 },
]
export const FUN = { questStars: 12, allBonus: 20, orb: 1, gold: 10, perLevel: 60, orbsPerDay: 26 }
export interface Unlock { id: string; slot: 'hat' | 'pet' | 'trail'; name: string; cost: number; color: string }
export const UNLOCKS: Unlock[] = [
  { id: 'cap', slot: 'hat', name: 'Red cap', cost: 25, color: '#e2493a' }, { id: 'straw', slot: 'hat', name: 'Straw hat', cost: 40, color: '#eac77b' }, { id: 'party', slot: 'hat', name: 'Party hat', cost: 40, color: '#e0558f' }, { id: 'flowers', slot: 'hat', name: 'Flower crown', cost: 60, color: '#ff9ec4' }, { id: 'phones', slot: 'hat', name: 'Headphones', cost: 70, color: '#1d3f94' }, { id: 'durian', slot: 'hat', name: 'Durian helmet', cost: 120, color: '#8fae3a' }, { id: 'crown', slot: 'hat', name: 'Paper crown', cost: 200, color: '#ffd23f' },
  { id: 'chick', slot: 'pet', name: 'Chick', cost: 50, color: '#ffd23f' }, { id: 'cat', slot: 'pet', name: 'Grey cat', cost: 80, color: '#9aa5b5' }, { id: 'dog', slot: 'pet', name: 'Brown puppy', cost: 80, color: '#c98d5a' }, { id: 'tortoise', slot: 'pet', name: 'Tortoise', cost: 90, color: '#5b9a5a' }, { id: 'otter', slot: 'pet', name: 'Baby otter', cost: 160, color: '#7a5540' }, { id: 'robot', slot: 'pet', name: 'Tin robot', cost: 220, color: '#58b7d8' },
  { id: 'bubbles', slot: 'trail', name: 'Bubble trail', cost: 60, color: '#bfe9ff' }, { id: 'petals', slot: 'trail', name: 'Petal trail', cost: 60, color: '#ff9ec4' }, { id: 'sparks', slot: 'trail', name: 'Gold sparkles', cost: 110, color: '#ffd23f' },
]
