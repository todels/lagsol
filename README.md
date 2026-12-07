# Lågsol

Webbplats för Lågsol. Vite, React, TypeScript, React Three Fiber och Tailwind.

## Köra lokalt

```bash
npm install
npm run dev
```

## Bygga

```bash
npm run build      # statisk version i dist/
npm run preview    # visa dist/ lokalt
```

## Ljuset

Ljuset i rummen är förberäknat. `npm run bake` följer ljuset från fönstret och från varje lampa genom samma geometri som sidan ritar (`src/three/shapes.ts`) och skriver resultatet till `public/ljus/`. Kör det igen om en lampa, en möbel eller rummet ändras. Det tar ungefär en kvart.

```bash
npm run bake               # alla rum
BAKE=draft npm run bake    # snabb och kornig version att prova med
```

## Publicera

**Vercel.** Importera mappen som ett projekt. `vercel.json` anger byggkommando, mappen `dist` och att alla adresser ska gå till `index.html`.

**GitHub Pages.** Varje push till `main` bygger och publicerar sidan genom arbetsflödet i `.github/workflows/pages.yml`. Sajten ligger på en egen domän (`www.lagsol.com`, inställd under Settings → Pages) och byggs därför för roten. Varje sida får en egen fil, så att direktlänkar som `/lampor/stam` fungerar.

## Mappar

- `src/pages` – sidorna. Startsidans delar ligger i `src/pages/start`
- `src/components` – sidhuvud, sidfot, logotyp, formulärkontroller och ramen runt 3D-vyerna
- `src/lib` – produktdata, varukorg, skroll, hämtning av ljusfilerna
- `src/three` – 3D-vyerna
  - `shapes/` – lampornas och rummens geometri, delad med ljusberäkningen
  - `Views.tsx` – de tre stående 3D-vyerna, som byggs en gång och flyttas mellan sidorna
  - `Stage.tsx` – duken, kameran och efterbehandlingen
  - `Room.tsx`, `Lamp.tsx` – rummet och lamporna
  - `Reflections.tsx`, `Orbit.tsx` – speglingar och vridning av vyn
  - `stages.tsx` – de tre vyerna: hero, uppställning och produktvy
  - `bake.ts`, `surfaces.ts`, `kelvin.ts`, `dusk.ts` – det förberäknade ljuset, ytorna och ljusfärgen
- `scripts` – ljusberäkningen och hjälpskript för bygget
- `public/ljus` – det förberäknade ljuset, en fil per rum

## Kontroll

```bash
npm run check    # typkontroll
```
