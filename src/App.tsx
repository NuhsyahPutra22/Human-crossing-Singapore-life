import World from './world/World'
import { useGame } from './game/store'
import { Hud, useControls, usePointer } from './ui/Hud'
import { Modals } from './ui/Modals'
import { MiniGame } from './ui/Minis'
import { Card } from './ui/Cards'
import { Builder } from './ui/Builder'
import { Create, Title } from './ui/Title'
function Play() {
  useControls(); const p = usePointer(), mini = useGame(s => !!s.mini), queued = useGame(s => s.life!.queue.length > 0), fade = useGame(s => s.fade), deco = useGame(s => !!s.deco), builder = useGame(s => s.builder)
  return <div className="absolute inset-0"><div className="absolute inset-0 touch-none" {...(deco ? {} : p.handlers)}><World /></div><Hud stick={p.stick} />{fade > 0 && <div key={fade} className="fade absolute inset-0 z-20 bg-blue" />}{builder ? <Builder key={builder} /> : mini ? <MiniGame /> : queued ? <Card /> : <Modals />}</div>
}
export default function App() { const s = useGame(x => x.screen), has = useGame(x => !!x.life); return s === 'play' && has ? <Play /> : s === 'create' ? <Create /> : <Title /> }
