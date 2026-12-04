import type { ReactNode } from 'react'
import { AccordionItem } from '../components/Accordion'
import { useTitle } from '../lib/useTitle'
import { scrollToElement } from '../lib/scroll'

type Group = { id: string; title: string; items: { q: string; a: ReactNode }[] }

const groups: Group[] = [
  {
    id: 'leverans',
    title: 'Leverans',
    items: [
      {
        q: 'Hur lång är leveranstiden?',
        a: (
          <>
            <p>Lampor som finns i lager skickas inom 2–4 arbetsdagar. Lampor i borstad mässing tillverkas på beställning och skickas inom 2–3 veckor.</p>
            <p>Leveranstiden för varje färg står på lampans sida, under knappen Lägg i varukorg.</p>
          </>
        ),
      },
      {
        q: 'Vad kostar frakten?',
        a: (
          <>
            <p>Frakten är fri inom Sverige. Till Norge, Danmark och Finland kostar den 149 kr per beställning.</p>
            <p>Golvlampan Stam levereras till dörren. Dagg och Kupa levereras till närmaste ombud, eller till dörren om du väljer det i kassan.</p>
          </>
        ),
      },
      {
        q: 'Vilka länder levererar ni till?',
        a: <p>Sverige, Norge, Danmark och Finland. För leveranser till Norge tillkommer norsk moms och tull, som fraktbolaget tar ut vid leverans.</p>,
      },
    ],
  },
  {
    id: 'retur',
    title: 'Retur och ångerrätt',
    items: [
      {
        q: 'Kan jag ångra mitt köp?',
        a: (
          <>
            <p>Ja. Du har 30 dagars öppet köp, räknat från den dag du tar emot lampan. Lampan ska vara oanvänd eller bara provad, och skickas tillbaka i originalkartongen.</p>
            <p>Mejla oss på hej@lagsol.se så skickar vi en returfraktsedel. Returen är kostnadsfri inom Sverige. Pengarna är tillbaka inom fem arbetsdagar efter att vi har tagit emot lampan.</p>
          </>
        ),
      },
      {
        q: 'Lampan var skadad när den kom. Vad gör jag?',
        a: <p>Ta en bild av skadan och av kartongen och mejla oss samma dag om du kan. Vi skickar en ny lampa eller en ny del direkt och ordnar hämtning av den skadade. Du behöver inte vänta på fraktbolagets utredning.</p>,
      },
    ],
  },
  {
    id: 'garanti',
    title: 'Garanti',
    items: [
      {
        q: 'Hur lång garanti har lamporna?',
        a: (
          <>
            <p>
              Alla våra lampor har <strong className="font-sans font-semibold">5 års garanti</strong>. Garantin gäller från leveransdagen och täcker fel i material, tillverkning och
              elektronik. LED-modulen, drivdonet och dimmern ingår.
            </p>
            <p>Garantin följer lampan, inte köparen. Säljer du eller ger bort lampan gäller den återstående tiden för den nya ägaren.</p>
          </>
        ),
      },
      {
        q: 'Vad täcker garantin inte?',
        a: <p>Normalt slitage, repor och skador efter ovarsam hantering, samt lampor som har använts utomhus eller i våtrum. Att olackad mässing mörknar är inte ett fel, utan en egenskap hos materialet.</p>,
      },
      {
        q: 'Hur gör jag om något går sönder?',
        a: <p>Mejla oss och beskriv felet, gärna med en bild och ditt ordernummer. I de flesta fall skickar vi en ny del som du byter själv med en skruvmejsel. Annars hämtar vi lampan, lagar den i verkstaden och skickar tillbaka den utan kostnad.</p>,
      },
    ],
  },
  {
    id: 'skotsel',
    title: 'Skötsel',
    items: [
      {
        q: 'Hur rengör jag lampan?',
        a: (
          <>
            <p>Dra alltid ur sladden först. Lackerad metall torkas med en mjuk, torr eller lätt fuktad trasa. Använd inte lösningsmedel eller skurmedel.</p>
            <p>Opalglas torkas med en fuktad trasa och en droppe diskmedel. Linneskärmen dammas av med en klädvårdsrulle eller dammsugare med mjukt munstycke.</p>
          </>
        ),
      },
      {
        q: 'Hur sköter jag mässingen?',
        a: <p>Mässingen är olackad och mörknar med tiden, snabbast där man tar i den. Vill du ha tillbaka glansen polerar du med vanligt mässingsputs och en mjuk trasa, alltid i borstningens riktning. Vill du behålla patinan räcker det att damma.</p>,
      },
      {
        q: 'Kan lamporna användas i badrum eller utomhus?',
        a: <p>Nej. Lamporna har kapslingsklass IP20 och är gjorda för torra rum inomhus.</p>,
      },
      {
        q: 'Går ljuskällan att byta?',
        a: <p>Ja. LED-modulen är beräknad att hålla i minst 50 000 timmar, vilket motsvarar ungefär 25 år vid fem timmar om dagen. När den är slut beställer du en ny modul av oss och byter den med två skruvar.</p>,
      },
    ],
  },
  {
    id: 'kontakt',
    title: 'Kontakt',
    items: [
      {
        q: 'Hur når jag er?',
        a: (
          <p>
            Mejla{' '}
            <a href="mailto:hej@lagsol.se" className="link">
              hej@lagsol.se
            </a>
            . Vi svarar på vardagar, oftast samma dag och alltid inom en arbetsdag. Skriv gärna ordernumret om frågan gäller en beställning.
          </p>
        ),
      },
      {
        q: 'Kan jag besöka verkstaden?',
        a: <p>Ja, efter överenskommelse. Verkstaden ligger i Tranås och vi tar emot besök på fredagar. Mejla oss någon vecka i förväg, så ser vi till att någon har tid att visa runt.</p>,
      },
    ],
  },
]

export default function Support() {
  useTitle('Support och vanliga frågor – Lågsol')

  const jump = (id: string) => (e: React.MouseEvent) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    scrollToElement(el, -96)
    el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }

  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter pt-[var(--nav-h)]">
      <div className="wrap grid-12 pt-[clamp(4rem,7vw,7rem)]">
        <h1 className="col-span-8 text-display font-medium">Support och vanliga frågor</h1>
        <p className="col-span-4 col-start-9 self-end pb-3 text-lead text-dim">Hittar du inte svaret här? Mejla hej@lagsol.se, så svarar vi inom en arbetsdag.</p>
      </div>

      <div className="wrap grid-12 pb-[clamp(6rem,10vw,9rem)] pt-[clamp(3.5rem,6vw,6rem)]">
        <nav aria-label="Ämnen" className="col-span-3">
          <ul className="sticky top-[calc(var(--nav-h)+2.5rem)] space-y-1 text-[1.25rem]">
            {groups.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} onClick={jump(g.id)} className="inline-flex h-11 items-center">
                  <span className="draw">{g.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-8 col-start-5 space-y-20">
          {groups.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-rubrik`} className="scroll-mt-28">
              <h2 id={`${g.id}-rubrik`} tabIndex={-1} className="border-b border-black pb-5 text-h2 outline-none">
                {g.title}
              </h2>
              {g.items.map((item) => (
                <AccordionItem key={item.q} question={item.q}>
                  {item.a}
                </AccordionItem>
              ))}
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
