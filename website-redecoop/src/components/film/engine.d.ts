/** [nome, longitude, latitude, peso (0.5 a 1.5), mostrar nome (1 ou 0)] */
export type CidadeFilme = [string, number, number, number, number]

export declare const CIDADES_REFERENCIA: CidadeFilme[]

export interface ElementosCinema {
  palco: HTMLElement
  canvas: HTMLCanvasElement
  rotulos: HTMLElement
  veu: HTMLElement
  corte: HTMLElement
}

export interface ElementosFilme {
  filme: HTMLElement
  cenas: HTMLElement[]
  capitulos: HTMLButtonElement[]
  play: HTMLButtonElement
}

/** Trecho do filme (0 a 5) percorrido pela rolagem de uma página. */
export type Faixa = [number, number]

export interface Cinema {
  definirFilme(f: ElementosFilme | null): void
  definirFaixa(f: Faixa, comCorte: boolean): void
  definirCidades(lista: CidadeFilme[]): void
  destruir(): void
}

export declare function suportaWebGL(): boolean
export declare function criarCinema(el: ElementosCinema): Cinema
export declare function cidadesDasCooperativas(coops: unknown[]): CidadeFilme[]
