import { Link } from 'react-router-dom'
import { useTitle } from '../components/ui'
import { useCart } from '../lib/cart'

export default function Kassa() {
  const { count } = useCart()
  useTitle('Kassa – Lågsol')
  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter wrap grid min-h-[82vh] content-center pt-[var(--nav-h)]">
      <h1 className="max-w-[12em] text-h1">Kassan är stängd för tillfället.</h1>
      <div className="prose mt-7 max-w-[34rem] text-dim">
        <p>Vi tar inte emot beställningar via webben just nu. Inget har beställts och inget har dragits.</p>
        <p>
          {count > 0 ? 'Din varukorg ligger kvar på den här datorn tills kassan öppnar igen. ' : ''}
          Har du frågor om en lampa svarar vi gärna på{' '}
          <a href="mailto:hej@lagsol.se" className="link text-black">
            hej@lagsol.se
          </a>
          .
        </p>
      </div>
      <div className="mt-10 flex gap-3">
        <Link to="/varukorg" className="btn btn-primary">
          Tillbaka till varukorgen
        </Link>
        <Link to="/lampor" className="btn btn-quiet">
          Se lamporna
        </Link>
      </div>
    </main>
  )
}
