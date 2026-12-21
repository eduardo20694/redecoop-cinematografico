# RedeCoop RS: página inicial cinematográfica

Nova página inicial da [RedeCoop RS](https://redecooprs.com.br/). Um filme em 3D avança conforme a pessoa rola: amanhecer, lavoura, rede, estrada e mesa. Depois vêm governança, cadastro, blog e contato.

Status: protótipo. Ainda não substitui o site atual.

## Site completo com o filme (`website-redecoop/`)

A pasta `website-redecoop/` é uma cópia do site oficial (RedeCoop-RS/redecoop_, React + Vite) com o filme integrado: login, cadastro, mapa das cooperativas, blog, contato e todas as páginas continuam iguais. Mudanças:

- Home: o filme 3D (`src/components/film/`) substitui o hero estático. A cena da rede acende as cidades das cooperativas que vêm da API. Sem WebGL, aparece o hero original (`HomeHeroClassic.tsx`).
- Páginas internas: entrada cinematográfica nos cabeçalhos (`src/styles/cinema.css`).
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
