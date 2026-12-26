/** Shown instead of a blank page when the game cannot draw or something breaks. */
import { Component, type ReactNode } from 'react'
let known: boolean | null = null
export function has3D() { if (known !== null) return known; try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); known = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext() } catch { known = false } return known }
function Note({ title, children }: { title: string; children: ReactNode }) { return <main role="alert" className="absolute inset-0 scroll grid place-items-center p-5 bg-[#9fdcf7]"><section className="w-full max-w-[420px] bg-white rounded-[26px] overflow-hidden"><h1 className="text-[28px] font-extrabold px-5 pt-6 pb-4 bg-kaya">{title}</h1><div className="p-5 flex flex-col gap-3 text-[17px]">{children}<button className="btn" onClick={() => location.reload()}>Try again</button></div></section></main> }
export const No3D = () => <Note title="Town Life needs 3D graphics"><p>This browser cannot draw 3D right now, so the town cannot load.</p><ul className="list-disc pl-5 flex flex-col gap-1.5"><li>Update your browser, or try Chrome, Safari or Edge.</li><li>On a computer, turn on graphics or hardware acceleration in the browser’s settings, then restart it.</li><li>Try another phone or computer.</li></ul><p>Any lives saved in this browser are safe.</p></Note>
export class Safe extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false }
  static getDerivedStateFromError() { return { broke: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() { return !this.state.broke ? this.props.children : has3D() ? <Note title="Something went wrong"><p>The game hit a problem and had to stop. Try again to load your last save. The game saves every 20 seconds.</p></Note> : <No3D /> }
}
