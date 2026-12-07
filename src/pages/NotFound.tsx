import { Link } from 'react-router-dom'
import { useTitle } from '../lib/useTitle'

export default function NotFound() {
  useTitle('Sidan finns inte – Lågsol')
  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter wrap grid min-h-[78vh] content-center pt-[var(--nav-h)]">
      <h1 className="text-h1">Här är det släckt.</h1>
      <p className="mt-5 max-w-[30rem] text-lead text-dim">Sidan du letade efter finns inte, eller så har den flyttat.</p>
      <div className="mt-9 flex gap-3">
        <Link to="/lampor" className="btn btn-primary">
          Se lamporna
        </Link>
        <Link to="/hem" className="btn btn-quiet">
          Till startsidan
        </Link>
      </div>
    </main>
  )
}
