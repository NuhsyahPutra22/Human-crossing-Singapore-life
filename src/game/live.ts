/** Fast-changing values that must not trigger React renders. */
export const live = {
  x: 0, z: 0, ry: 0, speed: 0, yaw: Math.PI, pitch: 0.33, zoom: 9.4, joy: { x: 0, y: 0 }, keys: new Set<string>(), snap: true, clock: 0,
  npcs: new Map<string, { x: number; z: number; ry: number; speed: number }>(), fps: 60, drillT: 0, steer: 0, bumpAt: 0, y: 0, vy: 0, jump: false, air: false, walked: 0, orbs: [] as { x: number; y: number; z: number; gold?: boolean; n: number }[], pop: 0,
}
