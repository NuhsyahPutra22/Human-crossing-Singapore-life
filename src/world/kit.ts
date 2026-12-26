/** Builds whole scenes out of coloured primitives merged into one geometry, so a town costs two draw calls. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export interface Box2 { x: number; z: number; w: number; d: number; y0?: number; y1?: number; ghost?: boolean }
export interface Sign { text: string; x: number; y: number; z: number; ry: number; w: number; h: number; bg: string; fg: string }
const col = new THREE.Color()
export class Kit {
  solid: THREE.BufferGeometry[] = []; glow: THREE.BufferGeometry[] = []; colliders: Box2[] = []; signs: Sign[] = []
  private m = new THREE.Matrix4(); private ry = 0
  /** Run `f` in a local frame moved to (x,z) and turned by a multiple of 90 degrees. */
  at(x: number, z: number, ry: number, f: () => void) { const pm = this.m.clone(), pr = this.ry; this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)); this.ry += ry; f(); this.m = pm; this.ry = pr }
  private put(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, glow: boolean, rot?: [number, number, number], s?: [number, number, number]) {
    let q = g.index ? g.toNonIndexed() : g
    const t = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot ?? [0, 0, 0]))), new THREE.Vector3(...(s ?? [1, 1, 1])))
    q.applyMatrix4(this.m.clone().multiply(t)); q.deleteAttribute('uv'); q.computeVertexNormals()
    col.set(color); const n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3)
    q.setAttribute('color', new THREE.BufferAttribute(c, 3)); (glow ? this.glow : this.solid).push(q)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, o: { glow?: boolean; solid?: boolean; rot?: [number, number, number] } = {}) { this.put(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, !!o.glow, o.rot); if (o.solid) this.block(x, z, w, d, y, y + h) }
  cyl(x: number, y: number, z: number, r: number, h: number, c: string, o: { top?: number; seg?: number; solid?: boolean; rot?: [number, number, number]; glow?: boolean } = {}) { this.put(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 10), c, x, y + h / 2, z, !!o.glow, o.rot); if (o.solid) this.block(x, z, r * 1.7, r * 1.7, y, y + h) }
  ball(x: number, y: number, z: number, r: number, c: string, s: [number, number, number] = [1, 1, 1], detail = 1) { this.put(new THREE.IcosahedronGeometry(r, detail), c, x, y, z, false, undefined, s) }
  /** Pitched roof: gable along the longer side, or hipped on all four. */
  roof(x: number, y: number, z: number, w: number, d: number, h: number, c: string, hip: boolean) {
    const long = w >= d, a = (long ? w : d) / 2, b = (long ? d : w) / 2, r = hip ? Math.max(0.01, a - b) : a, v = (i: number, yy: number, j: number) => (long ? [i, yy, j] : [j, yy, i]), T = [v(-a, 0, b), v(a, 0, b), v(r, h, 0), v(-a, 0, b), v(r, h, 0), v(-r, h, 0), v(a, 0, -b), v(-a, 0, -b), v(-r, h, 0), v(a, 0, -b), v(-r, h, 0), v(r, h, 0), v(a, 0, b), v(a, 0, -b), v(r, h, 0), v(-a, 0, -b), v(-a, 0, b), v(-r, h, 0)]
    if (!long) for (let i = 0; i < T.length; i += 3) [T[i + 1], T[i + 2]] = [T[i + 2], T[i + 1]]
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T.flat()), 3)); this.put(g, c, x, y + 0.12, z, false); this.box(x, y, z, w, 0.14, d, '#ffffff')
  }
  ring(x: number, y: number, z: number, r: number, t: number, c: string, rot: [number, number, number] = [0, 0, 0], arc = Math.PI * 2) { this.put(new THREE.TorusGeometry(r, t, 6, 18, arc), c, x, y, z, false, rot) }
  block(x: number, z: number, w: number, d: number, y0 = 0, y1 = 3, ghost = false) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(this.m), turn = Math.abs(Math.sin(this.ry)) > 0.5; this.colliders.push({ x: p.x, z: p.z, w: turn ? d : w, d: turn ? w : d, y0, y1, ghost }) }
  sign(text: string, x: number, y: number, z: number, w: number, h: number, bg: string, fg = '#ffffff', ry = 0) { const p = new THREE.Vector3(x, y, z).applyMatrix4(this.m); this.signs.push({ text, x: p.x, y: p.y, z: p.z, ry: this.ry + ry, w, h, bg, fg }) }
  build() { const j = (a: THREE.BufferGeometry[]) => (a.length ? mergeGeometries(a)! : null); return { solid: j(this.solid), glow: j(this.glow), colliders: this.colliders, signs: this.signs } }
}
export type Built = ReturnType<Kit['build']>
