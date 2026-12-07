import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { assignSurvey, useSurveyUrl } from '../lib/study'

const look =
  'fixed bottom-5 right-[var(--gutter)] z-50 inline-flex h-11 items-center gap-2.5 rounded-full bg-kalk-2 pl-5 pr-4 text-small text-black shadow-[0_8px_24px_-8px_rgb(0_0_0/0.35),0_0_0_1px_rgb(0_0_0/0.08)] transition-transform duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5'

const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M2.5 7h9M7.5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/**
 * The way on to the survey, in the same corner of every page of the site. It belongs to the study,
 * not to Lågsol, and is drawn to look apart from the site: a floating pill, which the site has none of.
 */
export function SurveyLink() {
  const survey = useSurveyUrl()
  useEffect(() => assignSurvey(), [])
  const label = (
    <>
      <span>
        <span className="text-dim">Klar?</span> Fortsätt till enkäten
      </span>
      <Arrow />
    </>
  )
  // Its own landmark, so that it is not loose content outside the page's regions.
  return (
    <aside aria-label="Undersökningen">
      {survey ? (
        <a href={survey} className={look}>
          {label}
        </a>
      ) : (
        <Link to="/" className={look}>
          {label}
        </Link>
      )}
    </aside>
  )
}
