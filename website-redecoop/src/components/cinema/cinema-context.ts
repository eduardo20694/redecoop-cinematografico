import { createContext, useContext } from 'react'
import type { ElementosFilme } from '@/components/film/engine.js'

export interface CinemaContextValue {
  /** carregando: o 3D ainda não iniciou; pronto: rodando; sem3d: aparelho sem WebGL ou falha. */
  estado: 'carregando' | 'pronto' | 'sem3d'
  totalCoops: number | null
  registrarFilme: (f: ElementosFilme | null) => void
}

export const CinemaContext = createContext<CinemaContextValue>({
  estado: 'sem3d',
  totalCoops: null,
  registrarFilme: () => {},
})

export const useCinema = () => useContext(CinemaContext)
