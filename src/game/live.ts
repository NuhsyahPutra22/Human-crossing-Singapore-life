/** Fast-changing values that must not trigger React renders. */
export const live = {
  x: 0, z: 0, ry: 0, speed: 0, yaw: Math.PI, pitch: 0.42, zoom: 7, joy: { x: 0, y: 0 }, keys: new Set<string>(), snap: true, clock: 0,
  npcs: new Map<string, { x: number; z: number; ry: number; speed: number }>(), fps: 60, drillT: 0, steer: 0, bumpAt: 0,
}
