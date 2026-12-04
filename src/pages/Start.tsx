import { Link } from 'react-router-dom'
import { useTitle } from '../lib/useTitle'
import { DaggDrawing } from './start/DaggDrawing'
import { Hero } from './start/Hero'
import { Lineup } from './start/Lineup'

const materials = [
  {
    name: 'Tryckt metall',
    text: 'Skärmarna trycks för hand över en form i svarven, en i taget. Metoden kallas metalltryckning och ger en skärm helt utan skarvar.',
  },
  {
    name: 'Opalglas',
    text: 'Globen till Dagg blåses i tre lager opalglas på ett glasbruk i Glasriket, sju mil från verkstaden.',
  },
  {
    name: 'Linne',
    text: 'Skärmen till Stam sys i oblekt linne från Hälsingland. Tyget är tätt nog att dölja ljuskällan och glest nog att släppa igenom ett sken.',
  },
  {
    name: 'Mässing',
    text: 'Mässingen borstas och lämnas olackad. Den mörknar med åren och kan poleras upp igen när du vill.',
  },
]

const facts = [
  { name: '2200–4000 K', text: 'Alla våra lampor kan ställas från 2200 kelvin, som en sen eftermiddag i december, till 4000 kelvin, som en klar förmiddag i mars.' },
  { name: 'Ett vrid', text: 'Du vrider en gång och sedan minns lampan ditt val.' },
  { name: 'Dold ljuskälla', text: 'Ljuskällan sitter alltid dold bakom glas, tyg eller en djup skärm. Du ska se ljuset, inte lampan som bländar.' },
]

export default function Start() {
  useTitle('Lågsol – lampor från Tranås')

  return (
    <main id="innehall" tabIndex={-1} className="outline-none">
      <Hero />

      {/* A strict grid: a rule, a narrow label column, the statement, then three facts on the same columns. */}
      <section aria-labelledby="ide" className="wrap pt-[clamp(5rem,9vw,8.5rem)]">
        <div className="grid-12 items-start border-t border-black pt-5">
          <p className="col-span-3 text-dim">Om ljuset</p>
          <h2 id="ide" className="col-span-9 text-[clamp(2rem,3.05vw,3.35rem)] font-medium leading-[1.1] tracking-[-0.026em]">
            Mellan oktober och mars står solen lågt över Sverige. Ljuset är varmt, kommer från sidan och tar slut tidigt på eftermiddagen. Det är det ljuset vi tar med in.
          </h2>
        </div>
        <dl className="grid-12 mt-[clamp(3.5rem,6vw,6rem)]">
          {facts.map((f, i) => (
            <div key={f.name} className={`col-span-3 border-t border-sten-2 pt-5 ${i === 0 ? 'col-start-4' : ''}`}>
              <dt className="tnum text-h3 font-medium">{f.name}</dt>
              <dd className="mt-3 max-w-[22rem] leading-[1.55] text-dim">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Lineup />

      {/* Same grid as above: a narrow text column, the drawing as a sheet with its title block, then the materials. */}
      <section aria-labelledby="hantverk" className="wrap py-[clamp(5rem,9vw,8.5rem)]">
        <div className="grid-12 items-start border-t border-black pt-5">
          <p className="col-span-3 text-dim">Hantverk</p>
          <h2 id="hantverk" className="col-span-8 text-h1">
            Gjorda i Småland, av material som tål att användas.
          </h2>
        </div>
        <div className="grid-12 mt-[clamp(3.5rem,6vw,6rem)] items-start">
          <div className="col-span-3 pr-[8%]">
            <p className="leading-[1.55] text-dim">
              Vi ritar, trycker, monterar och provar lamporna i vår verkstad i Tranås. Det vi inte kan göra själva köper vi av verkstäder vi kan cykla eller köra till samma dag.
            </p>
            <Link to="/om-oss" className="btn btn-quiet mt-8">
              Läs om verkstaden
            </Link>
          </div>
          <figure className="col-span-4 border border-sten-2 bg-kalk-2">
            <div className="px-[7%] pb-[3%] pt-[6%]">
              <DaggDrawing />
            </div>
            <figcaption className="grid grid-cols-[1fr_1.2fr_1fr] border-t border-sten-2 text-small text-dim">
              <span className="px-4 py-3 font-medium text-black">Dagg</span>
              <span className="border-l border-sten-2 px-4 py-3">Genomskärning</span>
              <span className="border-l border-sten-2 px-4 py-3">Mått i mm</span>
            </figcaption>
          </figure>
          <dl className="col-span-4 col-start-9 border-t border-sten-2">
            {materials.map((m) => (
              <div key={m.name} className="border-b border-sten-2 py-6">
                <dt className="text-h3 font-medium">{m.name}</dt>
                <dd className="mt-2 leading-[1.55] text-dim">{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  )
}
