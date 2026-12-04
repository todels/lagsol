import { Link } from 'react-router-dom'
import { useTitle } from '../components/ui'

const steps = [
  {
    name: 'Tryckning',
    text: 'En rund plåt spänns upp mot en form i svarven och pressas över den med ett långt tryckstål, medan allt snurrar. Det tar ungefär tolv minuter att trycka en kupa och ungefär två år att lära sig göra det jämnt.',
  },
  {
    name: 'Lackering',
    text: 'Aluminiumskärmarna blästras och pulverlackeras hos ett lackeri i Aneby, två mil norrut. Pulverlack ger en matt, tålig yta som inte flagnar. Mässingen lackar vi inte alls.',
  },
  {
    name: 'Glas och linne',
    text: 'Opalglaset kommer från ett glasbruk i Glasriket och linnet från ett väveri i Hälsingland. Skärmarna till Stam syr vi själva, på en maskin som stod kvar i huset när vi flyttade in.',
  },
  {
    name: 'Montering',
    text: 'Varje lampa monteras av en person från början till slut. LED-modulen och drivdonet sitter med skruv och kontakt, inte lim, så att de går att byta den dag de behöver bytas.',
  },
  {
    name: 'Provning',
    text: 'Innan en lampa packas lyser den i fyra timmar på full effekt. Vi mäter ljusflöde och färgtemperatur och provar dimmern i båda ändar. Sedan packas den i wellpapp och formpressad pappersmassa, utan plast.',
  },
]

const facts = [
  { label: 'Grundat', value: '2015' },
  { label: 'Verkstad', value: 'Tranås' },
  { label: 'Medarbetare', value: '9' },
  { label: 'Lampor i sortimentet', value: '3' },
]

export default function OmOss() {
  useTitle('Om oss – Lågsol')
  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter pt-[var(--nav-h)]">
      <div className="wrap grid-12 pt-[clamp(4rem,7vw,7rem)]">
        <h1 className="col-span-10 text-display font-medium">En verkstad i Tranås, nio personer och tre lampor.</h1>
      </div>

      <section aria-labelledby="historia" className="wrap grid-12 pt-[clamp(4rem,7vw,7rem)]">
        <h2 id="historia" className="col-span-4 text-h2">
          Hur det började
        </h2>
        <div className="prose col-span-6 col-start-6">
          <p>
            Lågsol startade hösten 2015 i en hyrd del av en gammal möbelfabrik vid Svartån i Tranås. Maja hade ritat armaturer åt andra i åtta år. Tor hade lärt sig metalltryckning av sin
            morfar, som tryckte kastruller och lampskärmar i samma stad.
          </p>
          <p>
            Den första lampan var en pendel till Majas eget kök. Hon ville ha ett ljus som gick att ha tänt hela kvällen utan att det kändes som en arbetsplats, och som gick att vrida upp
            när läxorna skulle göras. Den lampan blev så småningom Kupa. Originalet hänger kvar över köksbordet.
          </p>
          <p>
            De första fyrtio lamporna såldes till vänner, grannar och en restaurang i Jönköping. Sedan 2019 säljer vi bara direkt, härifrån, och skickar till hela Norden. Det gör att vi
            vet vem som har köpt varje lampa och kan hjälpa till om något går sönder.
          </p>
        </div>
      </section>

      <section aria-label="Lågsol i korthet" className="wrap pt-[clamp(4rem,7vw,7rem)]">
        <dl className="grid grid-cols-4 border-y border-sten-2">
          {facts.map((f, i) => (
            <div key={f.label} className={`py-9 ${i > 0 ? 'border-l border-sten-2 pl-8' : ''}`}>
              <dt className="text-dim">{f.label}</dt>
              <dd className="tnum mt-2 text-h1">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="verkstaden" className="wrap grid-12 pt-[clamp(4rem,7vw,7rem)]">
        <h2 id="verkstaden" className="col-span-4 text-h2">
          Verkstaden
        </h2>
        <div className="prose col-span-6 col-start-6">
          <p>
            Vi sitter kvar i samma hus, men har tagit över hela bottenvåningen. Där finns två trycksvarvar, en monteringsbänk för varje lampa, ett mörkrum där vi mäter ljus och ett litet
            lager. Kontoret är ett bord vid fönstret.
          </p>
          <p>
            Vi är nio personer. Fyra arbetar i verkstaden, två med formgivning och konstruktion, en med inköp och två med allt som har med kunder att göra. Den som svarar på ditt mejl sitter
            tio meter från den som byggde din lampa.
          </p>
        </div>
      </section>

      <section aria-labelledby="princip" className="mt-[clamp(5rem,9vw,9rem)] bg-mossa text-kalk">
        <div className="wrap grid-12 py-[clamp(5rem,9vw,9rem)]">
          <h2 id="princip" className="col-span-9 text-[clamp(2.25rem,3.6vw,4rem)] font-medium leading-[1.06] tracking-[-0.028em]">
            Vi gör hellre tre lampor riktigt bra än trettio som är ganska bra.
          </h2>
          <p className="col-span-5 col-start-8 mt-12 text-lead text-kalk/85">
            En ny lampa hos oss tar ungefär tre år från första skiss till första leverans. Vi lägger inte till något i sortimentet förrän vi själva har haft den hemma en hel vinter.
          </p>
        </div>
      </section>

      <section aria-labelledby="tillverkning" className="wrap grid-12 py-[clamp(5rem,9vw,9rem)]">
        <div className="col-span-4">
          <h2 id="tillverkning" className="sticky top-[calc(var(--nav-h)+2.5rem)] text-h2">
            Så tillverkas en lampa
          </h2>
        </div>
        <ol className="col-span-7 col-start-6 border-t border-sten-2">
          {steps.map((s, i) => (
            <li key={s.name} className="grid grid-cols-[3.5rem_11rem_1fr] gap-x-4 border-b border-sten-2 py-8">
              <span className="tnum pt-[0.2rem] text-dim" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="text-h3">{s.name}</h3>
              <p className="text-[1.125rem] leading-[1.55] text-dim">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Se lamporna" className="wrap pb-[clamp(5rem,9vw,9rem)]">
        <div className="flex items-end justify-between border-t border-sten-2 pt-10">
          <p className="max-w-[34rem] text-h2 font-medium">Vill du se vad som kommer ut ur verkstaden?</p>
          <div className="flex gap-3">
            <Link to="/lampor" className="btn btn-primary">
              Se lamporna
            </Link>
            <Link to="/support" className="btn btn-quiet">
              Kontakta oss
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
