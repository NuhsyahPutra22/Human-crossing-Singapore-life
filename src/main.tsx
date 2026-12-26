import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { No3D, Safe, has3D } from './ui/Oops'
import { begin, useGame } from './game/store'
import { live } from './game/live'
import { SPOTS } from './game/spots'
import type { Life } from './game/types'
// When a new version of a hosted page swaps in, carry the running life across.
type Hot = { snapshot?: (f: () => unknown) => void; ready?: (f: (d: any) => void) => void; data?: any }
const hot = (window as any).claude?.hot as Hot | undefined
hot?.snapshot?.(() => { const { life, slot, screen } = useGame.getState(); return life && screen === 'play' ? { slot, life: { ...life, pos: [live.x, live.z] } } : {} })
let started = false
const start = (d?: { slot?: number; life?: Life }) => { if (started) return; started = true; if (d?.life) begin(d.slot ?? 0, d.life); createRoot(document.getElementById('root')!).render(has3D() ? <Safe><App /></Safe> : <No3D />) }
if (hot?.ready) hot.ready(start); else start(hot?.data)
if (import.meta.env.DEV) Object.assign(window, { game: useGame, live, SPOTS })
