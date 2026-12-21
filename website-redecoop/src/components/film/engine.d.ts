/** [nome, longitude, latitude, peso (0.5 a 1.5), mostrar nome (1 ou 0)] */
export type CidadeFilme = [string, number, number, number, number]

export declare const CIDADES_REFERENCIA: CidadeFilme[]

export interface ElementosFilme {
  filme: HTMLElement
  palco: HTMLElement
  canvas: HTMLCanvasElement
  rotulos: HTMLElement
  veu: HTMLElement
  cenas: HTMLElement[]
  capitulos: HTMLButtonElement[]
  play: HTMLButtonElement
}

export interface Filme {
  definirCidades(lista: CidadeFilme[]): void
  destruir(): void
}

export declare function suportaWebGL(): boolean
export declare function criarFilme(el: ElementosFilme): Filme
export declare function cidadesDasCooperativas(coops: unknown[]): CidadeFilme[]
