import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { cooperativeService } from '@/services/cooperative.service'
import type { Cinema, ElementosFilme, Faixa } from '@/components/film/engine.js'
import { CinemaContext, type CinemaContextValue } from './cinema-context'
import '@/styles/cinema-site.css'

/**
 * Cena de cada página no filme (0 a 5: amanhecer, lavoura, rede, estrada, mesa).
 * A rolagem da página percorre a faixa; a Home usa o filme inteiro.
 */
const FAIXAS: [string, Faixa][] = [
  ['/historia', [0.15, 1.85]],
  ['/blog/', [1.2, 1.8]],
  ['/blog', [1.05, 1.9]],
  ['/governanca', [2.12, 2.95]],
  ['/cooperativismo-de-plataforma', [2.3, 2.98]],
  ['/cooperativas', [2.6, 2.98]],
  ['/servicos', [3.05, 3.95]],
  ['/contato', [4.05, 4.99]],
]

function faixaDaRota(path: string): Faixa {
  if (path === '/') return [0, 0.6]
  return FAIXAS.find(([prefixo]) => path.startsWith(prefixo))?.[1] ?? [0.45, 1.0]
}

function suportaWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/**
 * Palco 3D fixo atrás do site inteiro. Fica montado entre as páginas: ao trocar de
 * rota a câmera corta para a cena da página nova, e a rolagem move a câmera.
 */
export function CinemaProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [estado, setEstado] = useState<CinemaContextValue['estado']>(() => (suportaWebGL() ? 'carregando' : 'sem3d'))
  const [totalCoops, setTotalCoops] = useState<number | null>(null)
  const cinema = useRef<Cinema | null>(null)
  const filmePendente = useRef<ElementosFilme | null>(null)
  const rotaAtual = useRef(pathname)
  const palcoRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rotulosRef = useRef<HTMLDivElement>(null)
  const veuRef = useRef<HTMLDivElement>(null)
  const corteRef = useRef<HTMLDivElement>(null)
  const quer3d = estado !== 'sem3d'

  useEffect(() => {
    if (!quer3d) return
    let cancelado = false
    let c: Cinema | null = null
    // o visual de cinema entra já, para a página não pular quando o 3D terminar de carregar
    document.documentElement.classList.add('cine')
    import('@/components/film/engine.js')
      .then(({ criarCinema, cidadesDasCooperativas }) => {
        if (cancelado) return
        c = criarCinema({
          palco: palcoRef.current!,
          canvas: canvasRef.current!,
          rotulos: rotulosRef.current!,
          veu: veuRef.current!,
          corte: corteRef.current!,
        })
        cinema.current = c
        c.definirFaixa(faixaDaRota(rotaAtual.current), false)
        c.definirFilme(filmePendente.current)
        palcoRef.current!.classList.add('pronto')
        setEstado('pronto')
        cooperativeService
          .getCooperatives()
          .then((lista) => {
            if (cancelado || !Array.isArray(lista)) return
            if (lista.length) setTotalCoops(lista.length)
            c?.definirCidades(cidadesDasCooperativas(lista))
          })
          .catch(() => {})
      })
      .catch(() => {
        if (cancelado) return
        document.documentElement.classList.remove('cine')
        setEstado('sem3d')
      })
    return () => {
      cancelado = true
      c?.destruir()
      cinema.current = null
      document.documentElement.classList.remove('cine')
    }
  }, [quer3d])

  // troca de página: corte para a cena da nova página
  useEffect(() => {
    if (rotaAtual.current === pathname) return
    rotaAtual.current = pathname
    cinema.current?.definirFaixa(faixaDaRota(pathname), true)
  }, [pathname])

  // altura do menu fixo, para os cabeçalhos das páginas
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const nav = document.querySelector<HTMLElement>('.site-navbar-wrap')
      if (nav) document.documentElement.style.setProperty('--nav-h', `${nav.offsetHeight}px`)
    })
    return () => cancelAnimationFrame(id)
  }, [pathname, estado])

  const registrarFilme = useCallback((f: ElementosFilme | null) => {
    filmePendente.current = f
    cinema.current?.definirFilme(f)
  }, [])

  const valor = useMemo(() => ({ estado, totalCoops, registrarFilme }), [estado, totalCoops, registrarFilme])

  return (
    <CinemaContext.Provider value={valor}>
      {quer3d && (
        <div ref={palcoRef} className="cine-palco" aria-hidden="true">
          <canvas ref={canvasRef} className="cine-canvas" />
          <div ref={veuRef} className="cine-veu" />
          <div ref={rotulosRef} className="cine-rotulos" />
          <div ref={corteRef} className="cine-corte" />
        </div>
      )}
      {children}
    </CinemaContext.Provider>
  )
}
