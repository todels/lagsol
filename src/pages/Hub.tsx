import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { startPreload, useLoadProgress } from '../lib/preload'
import { assignSurvey, informed, surveyOffered, useSurveyUrl } from '../lib/study'
import { wantView } from '../lib/views'

/** What the wait is called, in the order the bar passes them. */
const STAGES: [number, string][] = [
  [0.25, 'Drar för gardinerna'],
  [0.5, 'Skruvar i glödlamporna'],
  [0.75, 'Putsar mässingen'],
  [1, 'Tänder lamporna'],
]

/**
 * The entry page: a short welcome and two choices. The site itself is already mounted behind it and loads while the
 * visitor is here, so "Besök hemsidan" opens a finished page. If it is pressed before everything
 * is in, a progress bar takes the visitor the rest of the way.
 */
export function Hub({ leaving }: { leaving: boolean }) {
  const navigate = useNavigate()
  const progress = useLoadProgress()
  const ready = progress >= 1
  const [waiting, setWaiting] = useState(false)

  useEffect(() => startPreload(), [])

  // Once the hero is on its way, the view for the three lamps is built too. It draws each lamp once and then asks for the line-up.
  useEffect(() => {
    if (progress > 0.25) wantView('product')
  }, [progress])

  // Which of the two versions this visitor gets is settled here, on arrival. The page says nothing
  // more than its heading until that is known: one version has a line the other must not show, and
  // nobody is let into the site before they have been given the page that is theirs.
  const survey = useSurveyUrl()
  useEffect(() => assignSurvey(), [])
  const known = survey !== null || !surveyOffered
  // The answer usually comes within a second or two. If it takes longer, say that something is happening.
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (known) return
    const t = window.setTimeout(() => setSlow(true), 1500)
    return () => window.clearTimeout(t)
  }, [known])

  useEffect(() => {
    if (!waiting || !ready) return
    // A short beat at 100 %, so the bar is seen to finish.
    const t = window.setTimeout(() => navigate('/hem'), 350)
    return () => window.clearTimeout(t)
  }, [waiting, ready, navigate])

  const percent = Math.round(progress * 100)
  const stage = ready ? 'Välkommen in' : (STAGES.find(([limit]) => progress < limit) ?? STAGES[STAGES.length - 1])[1]

  return (
    <div
      className="fixed inset-0 z-[60] grid items-start justify-items-center overflow-y-auto bg-kalk pb-10 pt-[max(3rem,16vh)] transition-opacity duration-500"
      style={{ opacity: leaving ? 0 : 1, pointerEvents: leaving ? 'none' : undefined }}
      aria-hidden={leaving || undefined}
    >
      <main className="w-[min(34rem,calc(100vw-4rem))]">
        <h1 className="text-h1">Välkommen till undersökningen!</h1>
        <p className="absolute mt-6 text-dim transition-opacity duration-300" style={{ opacity: slow && !known ? 1 : 0 }} role="status">
          {slow && !known ? 'Ett ögonblick…' : ''}
        </p>
        <div className="transition-opacity duration-500" style={{ opacity: known ? 1 : 0 }} inert={!known}>
          {informed(survey) && <p className="mt-6 border-l-2 border-black pl-4 text-lead font-medium">Webbplatsen du ska använda har skapats med hjälp av generativ AI.</p>}
          <p className="mt-6 text-lead text-dim">Vi undersöker hur webbplatser upplevs och är nyfikna på vad du tycker.</p>
          <ol className="mt-4 list-decimal space-y-2 pl-6 text-lead">
            <li>Gå igenom hela hemsidan: skrolla hela vägen ner på startsidan och öppna alla sidor och alla tre lamporna. Ta den tid du vill.</li>
            <li>Besvara därefter enkäten.</li>
          </ol>
          <p className="mt-4 text-dim">Allt tar ungefär 10 minuter.</p>
          <div className="mt-10 grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-primary h-16 text-[1.125rem]" aria-busy={waiting && !ready} onClick={() => (ready ? navigate('/hem') : setWaiting(true))}>
              Besök hemsidan
            </button>
            {survey ? (
              <a href={survey} className="btn btn-quiet h-16 text-[1.125rem]">
                Fyll i enkäten
              </a>
            ) : (
              <button type="button" className="btn btn-quiet h-16 text-[1.125rem] disabled:cursor-not-allowed disabled:opacity-45" disabled>
                Fyll i enkäten
              </button>
            )}
          </div>

          <div className="mt-8 h-12 transition-opacity duration-300" style={{ opacity: waiting ? 1 : 0 }} aria-hidden={!waiting}>
            <div className="flex items-baseline justify-between text-dim">
              <p aria-live="polite">{waiting ? `${stage}…` : ''}</p>
              <p className="tnum text-black">{percent} %</p>
            </div>
            <div
              role="progressbar"
              aria-label="Laddar hemsidan"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-3 h-[3px] overflow-hidden rounded-full bg-sten"
            >
              <div className="h-full origin-left rounded-full bg-glod transition-transform duration-500 ease-[var(--ease-out)]" style={{ transform: `scaleX(${progress})` }} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
