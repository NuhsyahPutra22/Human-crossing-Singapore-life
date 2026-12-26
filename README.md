# Human Crossing: Singapore Life

A cozy 3D multigenerational life sim. React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand, Tailwind CSS and IndexedDB. No server is needed yet.

```
npm install
npm run dev            # play locally
npm test               # simulated lifetimes, money rules, map reachability
npm run build          # normal build in dist/ (Vercel detects Vite by itself)
npm run build:single   # one portable HTML file in dist-single/
```

## Layout
- `src/config/policy.ts`: every CPF, tax, education and cost figure. Update rules here only.
- `src/config/content.ts`: food, goods, jobs, clubs, festivals and life events.
- `src/config/service.ts`: National Service terms, allowances, branches and vocations (fictional).
- `src/config/housing.ts`: home types, prices, eligibility, grants, duties, planning rules, contractors and building costs.
- `src/game/plan.ts`, `src/game/property.ts`: floor plans and home ownership. `src/world/house.ts` turns a plan into 3D. `src/ui/Builder.tsx` is the designer.
- `src/config/family.ts`: relationship rules (adults only), weddings, babies, adoption, chores and family events.
- `src/game/love.ts`, `src/game/household.ts`: relationships, children, and switching between household members. `src/ui/Family.tsx` is the Kin app.
- `src/config/business.ts`, `economy.ts`, `transport.ts`: 16 business types, the simulated economy and assets, vehicles, COE and fares.
- `src/game/company.ts`, `src/game/wealth.ts`: trading, staff, investments, licences and vehicles. `src/world/city.ts` holds Marina Quay and the driving circuit.
- `src/config/finance.ts`: insurance, card, loan and hospital figures.
- `src/config/legacy.ts`, `src/game/legacy.ts`: retirement, wills, settling an estate, heirlooms and family achievements. `src/ui/Legacy.tsx` is the Legacy app.
- `src/config/fun.ts`, `src/game/fun.ts`: daily missions, stars and dress-up. `src/world/Fun.tsx` and `decor.ts` hold stars, pets, trampolines, traffic and town decorations.
- `src/config/travel.ts`, `src/world/trip.ts`: the four holiday places.
- `src/config/roadmap.ts`: what the in-game "Coming next" app lists as not built.
- `src/game/`: simulation (`sim.ts`, `family.ts`), actions (`store.ts`), interactions (`spots.ts`), saves (`save.ts`).
- `src/world/`: town, interiors, characters, neighbours and pathfinding. All models are procedural.
- `src/ui/`: HUD, phone, mini-games, cards and title screens.

## Built
Phases 1 to 7. Characters have voices (`src/game/voice.ts`): the browser's speech engine when it has one, a synthesised murmur when it does not.

## Not built
Extra districts, multiplayer, Supabase cloud saves.

All money is virtual. The rules are simplified for play and are not financial advice.
