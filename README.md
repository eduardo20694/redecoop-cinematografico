# RedeCoop RS: página inicial cinematográfica

Nova página inicial da [RedeCoop RS](https://redecooprs.com.br/). Um filme em 3D avança conforme a pessoa rola: amanhecer, lavoura, rede, estrada e mesa. Depois vêm governança, cadastro, blog e contato.

Status: protótipo. Ainda não substitui o site atual.

## Site completo, todo cinematográfico (`website-redecoop/`)

A pasta `website-redecoop/` é uma cópia do site oficial (RedeCoop-RS/redecoop_, React + Vite). Login, cadastro, mapa das cooperativas, blog, contato e todas as páginas continuam iguais; o que muda é que o site inteiro acontece dentro do filme:

- Um mundo 3D fica fixo atrás de todas as páginas (`src/components/cinema/CinemaProvider.tsx`, motor em `src/components/film/engine.js`). Cada página tem a sua cena e a rolagem move a câmera:
  Home: o filme inteiro; História: amanhecer e lavoura; Blog: lavoura; Governança, Cooperativismo de plataforma e Cooperativas: a rede no mapa; Serviços: a estrada; Contato: a mesa.
- Trocar de página pelo menu é um corte de cinema: a tela escurece e abre na cena da página nova.
- Menu de vidro escuro fixo, cabeçalhos de tela cheia sobre a cena e conteúdo em painéis flutuantes, com a cena aparecendo entre eles (`src/styles/cinema-site.css`).
- A rede do mapa acende as cidades das cooperativas que vêm da API.
- Sem WebGL, o site fica exatamente como o original. Quem pede menos movimento no aparelho vê cenas paradas.
- `vercel.json`: publicação na Vercel com analytics desligado e `noindex`, para não misturar visitas de teste com as do site real.

```bash
cd website-redecoop && npm install && npm run dev
```

## Rodar

Não precisa instalar nem compilar nada. Na pasta do projeto:

```bash
npx serve .
```

ou `python3 -m http.server 3000`, e abra o endereço que aparecer no terminal. É preciso internet, porque o Three.js (r128) e a fonte Archivo vêm de CDN.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `index.html` | Textos, links e seções |
| `css/estilo.css` | Visual, dividido por seção |
| `js/filme.js` | Cenas 3D, câmera, rolagem, menu e botão Assistir |

## Onde mexer em `js/filme.js`

- `CID`: cidades do mapa (nome, longitude, latitude, tamanho da luz, mostrar nome).
- `LIG`: ligações entre cidades, pela posição na lista `CID`.
- `rota`: caminho do caminhão.
- `quadro(p, t)`: direção de câmera. `p` vai de 0 a 5, uma unidade por cena.

A duração do filme é a altura de `#filme` no CSS. Quem pede menos movimento no aparelho vê cenas paradas, e sem WebGL a página mostra só os textos.

## Pendências

- [ ] Colocar o logo oficial (hoje é só texto)
- [ ] Ligar "Entrar" e "Fazer cadastro" aos endereços certos (hoje vão para a página inicial atual)
- [ ] Trocar as cidades de referência pela lista real de cooperativas
- [ ] Incluir fotos ou vídeos dos produtores
- [ ] Testar em celulares de verdade

## Créditos

Contorno do Rio Grande do Sul: [svg-maps](https://github.com/VictorCazanave/svg-maps), CC BY 4.0, simplificado e convertido em coordenadas.
