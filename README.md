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

**GitHub Pages.** Lägg mappen i ett GitHub-repo med huvudgrenen `main`, och välj "GitHub Actions" som källa under Settings → Pages. Arbetsflödet i `.github/workflows/pages.yml` bygger med rätt bassökväg (`/<repo>/`) och kopierar `index.html` till `404.html`, så att djuplänkar som `/lampor/stam` fungerar.

## Mappar

- `src/pages` – sidorna
- `src/components` – sidhuvud, sidfot, logotyp och gemensamma delar
- `src/three` – lamporna, rummet och 3D-scenerna
- `src/lib` – produktdata, varukorg, skroll
- `scripts` – ljusberäkningen
- `public/ljus` – det förberäknade ljuset, en fil per rum
- `docs` – arbetsmaterial som inte publiceras
