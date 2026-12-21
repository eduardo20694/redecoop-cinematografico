import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { HomeHeroClassic } from '@/components/home/HomeHeroClassic'
import { useModal } from '@/contexts/ModalContext'
import { cooperativeService } from '@/services/cooperative.service'
import type { Filme } from './engine.js'
import '@/styles/film.css'

const CAPITULOS = ['Amanhecer', 'Lavoura', 'Rede', 'Estrada', 'Mesa']

function suportaWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/**
 * Abertura cinematográfica da Home: um filme 3D que avança com a rolagem
 * (amanhecer, lavoura, rede de cooperativas, estrada e mesa).
 * Sem WebGL, mostra o hero original.
 */
export function CinematicFilm() {
  const { openModal } = useModal()
  const [webgl] = useState(suportaWebGL)
  const [totalCoops, setTotalCoops] = useState<number | null>(null)
  const filmeRef = useRef<HTMLElement>(null)
  const palcoRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rotulosRef = useRef<HTMLDivElement>(null)
  const veuRef = useRef<HTMLDivElement>(null)
  const trilhoRef = useRef<HTMLDivElement>(null)
  const playRef = useRef<HTMLButtonElement>(null)

  // o filme começa atrás do menu flutuante
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('.site-navbar-wrap')
    if (!nav) return
    const sync = () => document.documentElement.style.setProperty('--nav-h', `${nav.offsetHeight}px`)
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(nav)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!webgl) return
    let filme: Filme | null = null
    let cancelado = false
    import('./engine.js').then(({ criarFilme, cidadesDasCooperativas }) => {
      if (cancelado) return
      const filmeEl = filmeRef.current!
      try {
        filme = criarFilme({
          filme: filmeEl,
          palco: palcoRef.current!,
          canvas: canvasRef.current!,
          rotulos: rotulosRef.current!,
          veu: veuRef.current!,
          cenas: [...filmeEl.querySelectorAll<HTMLElement>('.film-cena')],
          capitulos: [...trilhoRef.current!.querySelectorAll<HTMLButtonElement>('.film-cap')],
          play: playRef.current!,
        })
        filmeEl.classList.add('film--pronto')
      } catch {
        filmeEl.classList.add('film--sem-3d')
        return
      }
      cooperativeService
        .getCooperatives()
        .then((lista) => {
          if (cancelado || !Array.isArray(lista)) return
          if (lista.length) setTotalCoops(lista.length)
          filme?.definirCidades(cidadesDasCooperativas(lista))
        })
        .catch(() => {})
    })
    return () => {
      cancelado = true
      filme?.destruir()
    }
  }, [webgl])

  if (!webgl) return <HomeHeroClassic />

  return (
    <section ref={filmeRef} className="film" aria-label="Do campo à mesa">
      <div ref={palcoRef} className="film-palco">
        <canvas ref={canvasRef} className="film-canvas" aria-hidden="true" />
        <div ref={rotulosRef} className="film-rotulos" aria-hidden="true" />
        <div ref={veuRef} className="film-veu" />

        <article className="film-cena">
          <span className="film-kicker">Agricultura familiar · Economia solidária · RS</span>
          <h1>
            Organizar a <em>oferta,</em>
            <br />
            conectar <em>famílias</em>
          </h1>
          <p>
            A <strong>RedeCoop</strong> articula cooperativas da agricultura familiar no Rio Grande do Sul.
            Através da governança da cooperação solidária, otimizamos a relação de oferta e demanda entre as
            cooperativas que se articulam em rede.
          </p>
          <div className="film-acoes">
            <Button variant="yellow" arrow onClick={() => openModal('choose-login')} className="text-base">
              Acessar
            </Button>
            <Link to="/historia">
              <Button variant="secondary" className="film-bt-vidro">
                Nossa história
              </Button>
            </Link>
          </div>
        </article>

        <article className="film-cena">
          <span className="film-kicker">Agricultura familiar</span>
          <h2>Tudo começa na terra</h2>
          <p>Fortalecimento da produção local e cadeias curtas de comercialização: cada alimento da rede nasce no trabalho das famílias do campo.</p>
        </article>

        <article className="film-cena">
          <span className="film-kicker">Cooperação em rede</span>
          <h2>{totalCoops ? `${totalCoops} cooperativas` : 'Mais de 50 cooperativas'}, uma só rede</h2>
          <p>Mais cooperação, menos competição. Com a Governança da Cooperação Solidária, oferta e demanda se encontram entre as cooperativas e centrais do RS.</p>
        </article>

        <article className="film-cena">
          <span className="film-kicker">Logística compartilhada</span>
          <h2>A estrada também é compartilhada</h2>
          <p>Melhoria da operação logística através da intercooperação, encurtando o caminho entre quem produz e quem consome.</p>
        </article>

        <article className="film-cena">
          <span className="film-kicker">Para você · Para cooperativas</span>
          <h2>E chega à mesa de todo mundo</h2>
          <p>Conheça cooperativas e alimentos de qualidade da agricultura familiar, ou traga a sua cooperativa para a rede.</p>
          <div className="film-acoes">
            <Button variant="yellow" arrow onClick={() => openModal('register')} className="text-base">
              Cadastrar
            </Button>
            <Link to="/contato">
              <Button variant="secondary" className="film-bt-vidro">
                Quero entrar na rede
              </Button>
            </Link>
          </div>
        </article>

        <div ref={trilhoRef} className="film-trilho">
          {CAPITULOS.map((nome) => (
            <button key={nome} type="button" className="film-cap" aria-label={`Ir para ${nome}`}>
              <span>{nome}</span>
              <i />
            </button>
          ))}
          <button ref={playRef} type="button" className="film-play">
            Assistir
          </button>
        </div>
      </div>
    </section>
  )
}
