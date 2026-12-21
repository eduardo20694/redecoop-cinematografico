// Mundo 3D do site: cinco cenas conduzidas pela rolagem, atrás de todas as páginas.
// Amanhecer e lavoura (cena A), rede e estrada (cena B), mesa (cena C).
// A posição no filme vai de 0 a 5, uma unidade por cena. Cada página ocupa uma faixa
// dessa linha (definirFaixa) e a rolagem da página percorre a faixa. Na Home, a seção
// do filme (definirFilme) percorre o filme inteiro, com textos, capítulos e botão Assistir.
// Os componentes React (CinemaBackdrop.tsx, CinematicFilm.tsx) montam o HTML.
import * as T from 'three'
import { CONTORNO_RS } from './contorno-rs.js'

// Cores definidas como no projeto original (sem gestão de cor automática do three).
T.ColorManagement.enabled = false
// As intensidades de luz foram ajustadas no modelo antigo de iluminação do three;
// no modelo físico atual o equivalente é multiplicar por π.
const LUZ = Math.PI

/** Cidades usadas enquanto a lista real de cooperativas não chega da API (ou se ela falhar).
 *  [nome, longitude, latitude, peso, mostrar nome] */
export const CIDADES_REFERENCIA = [
  ['Porto Alegre', -51.2, -30.0, 1.5, 1], ['Caxias do Sul', -51.18, -29.17, 1.1, 1], ['Passo Fundo', -52.4, -28.26, 1, 1],
  ['Erechim', -52.27, -27.63, 0.9, 1], ['Santa Rosa', -54.48, -27.87, 0.9, 1], ['Santa Maria', -53.8, -29.68, 1, 1],
  ['Pelotas', -52.4, -31.72, 1.1, 1], ['Santa Cruz do Sul', -52.43, -29.72, 0.9, 1], ['Vacaria', -50.93, -28.51, 0.7, 0],
  ['Ijuí', -53.91, -28.39, 0.8, 0], ['Cruz Alta', -53.6, -28.64, 0.7, 0], ['Frederico Westphalen', -53.39, -27.36, 0.7, 0],
  ['Sarandi', -52.92, -27.94, 0.6, 0], ['Carazinho', -52.79, -28.28, 0.6, 0], ['Ibirubá', -53.09, -28.63, 0.5, 0],
  ['Bagé', -54.1, -31.33, 0.7, 0],
]

export function suportaWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

const N = 5
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const mix = (a, b, t) => a + (b - a) * t
const V = (x, y, z) => new T.Vector3(x, y, z)

const RUIDO = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`

/**
 * @param {object} el
 * @param {HTMLElement} el.palco    camada fixa que ocupa a tela
 * @param {HTMLCanvasElement} el.canvas
 * @param {HTMLElement} el.rotulos  camada dos nomes das cidades
 * @param {HTMLElement} el.veu      véu de cor entre cenários
 * @param {HTMLElement} el.corte    cortina preta usada na troca de página
 */
export function criarCinema(el) {
  const { palco, canvas, rotulos, veu, corte } = el
  let filme = null, cenas = [], capitulos = [], play = null
  let faixa = [0.2, 0.9]
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches
  const cel = matchMedia('(max-width:760px),(pointer:coarse)').matches
  R.outputColorSpace = T.SRGBColorSpace
  R.toneMapping = T.ACESFilmicToneMapping
  R.shadowMap.enabled = true
  R.shadowMap.type = T.PCFShadowMap
  R.shadowMap.autoUpdate = false
  let dpr = Math.min(devicePixelRatio || 1, cel ? 1.6 : 1.75)
  const cam = new T.PerspectiveCamera(50, 1, 0.05, 900)
  let sd = 7
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647

  // une geometrias simples numa só, com cor por vértice
  const junta = (gs, lin) => {
    const p = [], n = [], c = []
    for (const [g0, cor] of gs) {
      const g = g0.index ? g0.toNonIndexed() : g0, k = new T.Color(cor)
      if (lin) k.convertSRGBToLinear()
      p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array)
      for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b)
    }
    const o = new T.BufferGeometry()
    o.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    o.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    o.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    return o
  }
  const cil = (a, b, h, s, x, y, z) => new T.CylinderGeometry(a, b, h, s).translate(x || 0, y || 0, z || 0)
  const cx = (a, b, c, x, y, z) => new T.BoxGeometry(a, b, c).translate(x || 0, y || 0, z || 0)

  /* ---------- cenas 1 e 2: amanhecer e lavoura ---------- */
  const A = new T.Scene(), uA = { t: { value: 0 }, sol: { value: V(0, 0, -1) }, dia: { value: 0 } }
  const CEU = RUIDO + `uniform vec3 sol;uniform float dia,t;
vec3 ceu(vec3 d){float h=max(d.y,0.),s=max(dot(d,sol),0.);
vec3 z=mix(vec3(.025,.06,.11),vec3(.17,.40,.56),dia),m=mix(vec3(.10,.10,.17),vec3(.72,.66,.58),dia),b=mix(vec3(.42,.17,.12),vec3(1.,.74,.42),dia);
vec3 c=mix(b,m,smoothstep(0.,.20,h));c=mix(c,z,smoothstep(.12,.62,h));
c+=vec3(1.,.48,.16)*pow(s,7.)*mix(.30,.38,dia)+vec3(1.,.78,.45)*pow(s,70.)*.5*smoothstep(-.03,.06,sol.y);return c;}`
  const alt = (x, z) => {
    const l = Math.abs(x), plano = ss(10, 46, l), f = ss(30, 170, -z)
    return Math.sin(x * 0.035 + 1.2) * Math.cos(z * 0.03) * 3.2 * plano + Math.sin(x * 0.075 + z * 0.05) * 1.1 * plano + Math.sin(z * 0.05) * 0.35
      + f * (7 + 9 * Math.sin(x * 0.021 + z * 0.013 + 0.7) + 5 * Math.sin(x * 0.043 - z * 0.02) + 2 * Math.sin(x * 0.11 + 2)) - ss(0, 60, -z) * (1 - f) * 1.6
  }
  { // terreno com lavoura, parcelas de cor e neblina
    const g = new T.PlaneGeometry(560, 360, cel ? 150 : 230, cel ? 110 : 170)
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -125)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, alt(p.getX(i), p.getZ(i)))
    g.computeVertexNormals()
    A.add(new T.Mesh(g, new T.ShaderMaterial({
      uniforms: uA,
      vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: CEU + `varying vec3 w,n;void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;
vec2 q=vec2(w.x*.86+w.z*.5,w.z*.86-w.x*.5)/34.;q+=ns(w.xz*.02)*.5;vec2 id=floor(q);float r=h2(id+3.),prin=1.-smoothstep(13.,13.6,abs(w.x));prin*=step(-62.,w.z);
vec3 a=mix(vec3(.13,.30,.10),vec3(.34,.42,.13),r);a=mix(a,vec3(.60,.46,.19),step(.72,r));a=mix(a,vec3(.24,.15,.09),step(.9,r));
float ang=h2(id)*3.14,l=sin((w.x*cos(ang)+w.z*sin(ang))*3.2);a*=1.+.22*l*exp(-d*.012);
vec2 bq=abs(fract(q)-.5);a=mix(a,vec3(.06,.13,.05),smoothstep(.465,.49,max(bq.x,bq.y)));
float ln=.5+.5*cos(w.x*6.2832/1.4);vec3 terra=vec3(.21,.115,.065)*(.75+.5*fbm(w.xz*5.));vec3 pf=mix(terra,vec3(.15,.33,.09),smoothstep(.55,.9,ln)*smoothstep(8.,40.,d)*.95);a=mix(a,pf,prin);
vec3 nn=normalize(n);float df=max(dot(nn,normalize(sol+vec3(0,.12,0))),0.);
vec3 c=a*(mix(vec3(.16,.21,.30),vec3(.50,.55,.55),dia)+vec3(1.9,1.05,.5)*df*smoothstep(-.04,.1,sol.y)*1.5);
vec3 fd=normalize(vec3(v.x,.015,v.z));float neb=1.-exp(-d*.0062-smoothstep(4.,-3.,w.y)*smoothstep(14.,90.,d)*.55*(.6+.8*ns(w.xz*.03+t*.03)));
gl_FragColor=vec4(mix(c,ceu(fd),neb),1.);}`,
    })))
  }
  // céu com sol, nuvens e estrelas
  A.add(new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({
    uniforms: uA, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: CEU + `varying vec3 w;void main(){vec3 d=normalize(w);vec3 c=ceu(d);float s=dot(d,sol);
float disco=smoothstep(.99925,.9995,s);vec2 p=d.xz/(max(d.y,0.)+.09);float n=fbm(p*vec2(.55,1.5)+vec2(t*.008,0.));float nu=smoothstep(.48,.78,n)*smoothstep(.015,.14,d.y);
vec3 cn=mix(mix(vec3(.22,.13,.18),vec3(.98,.76,.62),dia),vec3(1.,.60,.30),pow(max(s,0.),5.));c=mix(c,cn,nu*.75);
c=mix(c,max(c,vec3(1.,.95,.78)),disco*(1.-nu*.5));vec2 e=floor(d.xy*260.);c+=step(.9975,h2(e))*smoothstep(.15,.5,d.y)*(1.-smoothstep(0.,.35,dia))*.6;
gl_FragColor=vec4(c,1.);}`,
  })))
  // material das plantas, árvores, casa e pessoas: luz do céu + vento
  const plantado = (vento, extra) => new T.ShaderMaterial({
    uniforms: uA, vertexColors: true, side: T.DoubleSide,
    vertexShader: `uniform float t;varying vec3 w,c;varying float y;void main(){vec4 q=instanceMatrix*vec4(position,1.);y=position.y;
q.x+=sin(t*1.6+q.x*.6+q.z*.35)*${vento}*position.y*position.y;w=q.xyz;c=color;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: CEU + `varying vec3 w,c;varying float y;void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;float s=max(dot(v,sol),0.),lz=smoothstep(-.04,.1,sol.y);
vec3 k=c*(mix(vec3(.15,.2,.28),vec3(.62,.68,.62),dia)+vec3(1.,.62,.3)*lz*.35)*(.8+.4*h2(floor(w.xz*1.1)))${extra};
vec3 fd=normalize(vec3(v.x,.015,v.z));gl_FragColor=vec4(mix(k,ceu(fd),1.-exp(-d*.0062)),1.);}`,
  })
  { // mudas da lavoura
    const p = [], c = [], ix = []
    for (let f = 0; f < 11; f++) {
      const a = f * 2.4, L = 0.42 + 0.05 * (f % 3) + f * 0.012, in_ = f / 11, b = p.length / 3
      for (let s = 0; s <= 4; s++) {
        const u = s / 4, r = L * u * (1.05 - 0.72 * in_), y = 0.05 + L * (1.25 * u * (0.45 + in_) - 0.62 * u * u * (1 - in_ * 0.6)), wd = 0.15 * Math.sin(Math.PI * (0.12 + 0.86 * u)) * (1 - 0.3 * in_)
        for (const k of [-1, 0, 1]) {
          p.push(Math.cos(a) * r - Math.sin(a) * wd * k, y + (k ? 0.045 : 0), Math.sin(a) * r + Math.cos(a) * wd * k)
          const g = k ? 1 : 1.35, e = 0.35 + 0.65 * u
          c.push(0.17 * e * g + 0.05 * in_, 0.40 * e * g + 0.10 * in_, 0.08 * e * g)
        }
      }
      for (let s = 0; s < 4; s++) for (let k = 0; k < 2; k++) { const i = b + s * 3 + k; ix.push(i, i + 1, i + 3, i + 1, i + 4, i + 3) }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix)
    const lin = cel ? 6 : 9, co = cel ? 95 : 135
    const m = new T.InstancedMesh(g, plantado('.10', '+vec3(.46,.40,.06)*pow(s,5.)*lz*smoothstep(.1,.6,y)'), lin * 2 * co), M = new T.Object3D()
    let i = 0
    for (let l = -lin; l < lin; l++) for (let k = 0; k < co; k++) {
      const x = (l + (l >= 0 ? 1 : 0)) * 1.4 + (rnd() - 0.5) * 0.12, z = 46 - k * 0.72 + (rnd() - 0.5) * 0.2
      M.position.set(x, alt(x, z), z); M.rotation.set((rnd() - 0.5) * 0.2, rnd() * 6.3, (rnd() - 0.5) * 0.2); M.scale.setScalar(0.85 + rnd() * 0.5); M.updateMatrix(); m.setMatrixAt(i++, M.matrix)
    }
    m.frustumCulled = false; A.add(m)
  }
  const arauc = lin => {
    const gs = [[cil(0.13, 0.24, 8, 7, 0, 4), '#3a281d']]
    ;[[5.6, 2.0], [6.4, 2.7], [7.2, 3.1], [8, 2.5]].forEach(([y, r], k) => {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + k * 0.4, b = cil(0.05, 0.09, r, 5, 0, r / 2)
        b.rotateZ(-1.15); b.rotateY(a); b.translate(0, y - 0.4, 0); gs.push([b, '#2b2a1a'])
        const s = new T.SphereGeometry(0.62, 7, 5); s.scale(1.15, 0.5, 1.15); s.translate(Math.cos(a) * r * 0.94, y + r * 0.33, -Math.sin(a) * r * 0.94)
        gs.push([s, lin ? '#3d7038' : '#1d3b1c'])
      }
    })
    return junta(gs, lin)
  }
  { // araucárias
    const L = [[-30, -34, 1.25], [-37, -42, 1.05], [-24, -52, 0.95], [33, -40, 1.2], [41, -52, 1], [27, -66, 0.9], [-52, -60, 1.1]]
    for (let i = 0; i < 34; i++) { const x = (rnd() - 0.5) * 300, z = -75 - rnd() * 130; if (Math.abs(x) > 13) L.push([x, z, 0.8 + rnd() * 0.7]) }
    const m = new T.InstancedMesh(arauc(), plantado('0.0004', ''), L.length), M = new T.Object3D()
    L.forEach(([x, z, s], i) => { M.position.set(x, alt(x, z) - 0.2, z); M.rotation.y = i; M.scale.setScalar(s); M.updateMatrix(); m.setMatrixAt(i, M.matrix) })
    m.frustumCulled = false; A.add(m)
  }
  const um = (g, x, z, s, r) => {
    const m = new T.InstancedMesh(g, plantado('0.', '+c*c*step(1.5,c.r)*.5'), 1), M = new T.Object3D()
    M.position.set(x, alt(x, z) - 0.05, z); M.rotation.y = r || 0; M.scale.setScalar(s); M.updateMatrix(); m.setMatrixAt(0, M.matrix); m.frustumCulled = false; A.add(m)
  }
  { // casa e silo
    const tl = new T.CylinderGeometry(3.6, 3.6, 8.6, 3, 1); tl.rotateX(-Math.PI / 2)
    const t2 = tl.clone(); t2.scale(1, 0.5, 1); t2.translate(0, 4.2, 0)
    const jan = new T.Color(2.2, 1.35, 0.5)
    const g = junta([[cx(5.2, 3.4, 8, 0, 1.7, 0), '#8c3b2a'], [t2, '#4a2b22'], [cx(1.2, 2.2, 0.1, 0, 1.1, 4.05), '#3a2018'], [cx(0.9, 0.9, 0.12, -1.6, 2, 4.05), jan], [cx(0.9, 0.9, 0.12, 1.6, 2, 4.05), jan], [cx(0.12, 0.9, 0.9, 2.62, 2, 1.5), jan], [cil(1.3, 1.3, 6, 14, 5, 3, -1), '#b9b3a6'], [new T.ConeGeometry(1.45, 1.2, 14).translate(5, 6.6, -1), '#80796d']])
    um(g, 19, -36, 1.05, -0.5)
  }
  const gente = (roupa, calca, chapeu) => {
    const gs = [], s = (g, c) => gs.push([g, c])
    s(cil(0.09, 0.08, 0.85, 7, -0.1, 0.42), calca); s(cil(0.09, 0.08, 0.85, 7, 0.1, 0.42), calca); s(cil(0.2, 0.17, 0.62, 9, 0, 1.12), roupa)
    const b1 = cil(0.055, 0.05, 0.62, 6, 0, -0.28); b1.rotateZ(-0.18); b1.translate(-0.24, 1.38, 0); s(b1, roupa)
    const b2 = cil(0.055, 0.05, 0.62, 6, 0, -0.28); b2.rotateZ(0.32); b2.translate(0.24, 1.38, 0); s(b2, roupa)
    s(new T.SphereGeometry(0.13, 10, 8).translate(0, 1.6, 0), '#7a4a33')
    if (chapeu) { s(cil(0.32, 0.32, 0.025, 16, 0, 1.68), '#c79a55'); s(cil(0.13, 0.16, 0.15, 12, 0, 1.75), '#c79a55') } else s(new T.SphereGeometry(0.145, 10, 8).translate(0, 1.64, -0.02), '#2a1a14')
    return junta(gs)
  }
  um(gente('#a83228', '#2c3a52', 1), 3.5, -2, 1.12, 0.2); um(gente('#d9c9a8', '#4a3a30', 1), 4.9, -2.6, 1.05, -0.3); um(gente('#2f7a4c', '#3a4560', 0), 4.25, -1.8, 0.72, 0.1)

  /* ---------- cenas 3 e 4: rede e estrada ---------- */
  const B = new T.Scene(); B.background = new T.Color('#04110d')
  const W_ = 16.46
  const geo = (lo, la) => [(lo + 53.665) * W_ / 7.95, (la + 30.415) * 16 / 6.67]
  const P = (lo, la, h = 0.52) => { const [x, y] = geo(lo, la); return V(x, h, -y) }
  const uB = { cid: { value: [] }, cam_: { value: new T.Vector4(0, 0, 0, 0) }, dir: { value: new T.Vector2(0, 1) }, perto: { value: 0 } }
  const materialMapa = nc => new T.ShaderMaterial({
    uniforms: uB,
    vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: RUIDO + `uniform vec4 cid[${nc}];uniform vec4 cam_;uniform vec2 dir;uniform float perto;varying vec3 w,n;void main(){
vec2 q=w.xz*2.1+ns(w.xz*1.3)*.9;vec2 id=floor(q);float r=h2(id),a=h2(id+9.)*3.14;vec3 c=mix(vec3(.07,.27,.14),vec3(.16,.40,.15),r);c=mix(c,vec3(.36,.36,.13),step(.8,r));
float dc=length(w-cameraPosition);c*=1.+.35*sin((w.x*cos(a)+w.z*sin(a))*46.)*smoothstep(9.,3.,dc);c*=.75+.6*fbm(w.xz*.7);
float so=.82+.5*(fbm(w.xz*1.1+.12)-fbm(w.xz*1.1));c*=so;
float g=0.;for(int i=0;i<${nc};i++){float d=length(w.xz-cid[i].xy);g+=cid[i].w*cid[i].z*(.026/(d*d+.03)+.34*exp(-d*1.9));}
g*=1.-.88*perto;vec3 k=c*(1.+g*1.6)+vec3(1.,.60,.22)*g*.42;
vec2 e=w.xz-cam_.xy;float l=length(e),f=max(dot(e/max(l,.001),dir),0.);k+=(vec3(1.,.85,.55)*pow(f,14.)*exp(-l*1.7)*.7+vec3(.35,.22,.1)*exp(-l*4.))*cam_.w*(.5+c*4.);
if(n.y<.5)k=mix(vec3(.02,.07,.05),vec3(.16,.33,.20),smoothstep(.0,.5,w.y));
k=mix(k,vec3(.016,.067,.051),smoothstep(6.,15.,dc)*perto*.9);gl_FragColor=vec4(k,1.);}`,
  })
  const mapa = new T.Mesh((() => {
    const g = new T.ExtrudeGeometry(new T.Shape(CONTORNO_RS.map(p => new T.Vector2(p[0], p[1]))), { depth: 0.5, bevelEnabled: false })
    g.rotateX(-Math.PI / 2); return g
  })(), materialMapa(1))
  B.add(mapa)
  {
    const mar = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShaderMaterial({
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;void main(){float d=length(u*vec2(1.,.95));gl_FragColor=vec4(mix(vec3(.03,.15,.13),vec3(.016,.067,.051),smoothstep(3.,17.,d)),1.);}',
    }))
    mar.rotation.x = -Math.PI / 2; mar.position.y = -0.02; B.add(mar)
  }
  B.add(new T.HemisphereLight('#a9c8d8', '#23412f', 1.1 * LUZ))
  { const l = new T.DirectionalLight('#ffe2b8', 1.3 * LUZ); l.position.set(-4, 7, 6); B.add(l) }

  // Rede: luzes, ligações, casinhas e nomes. Refeita quando a lista de cooperativas chega.
  const rede = new T.Group(); B.add(rede)
  let CID = [], pos = [], luz = [], arcos = [], nos = [], tags = []
  const gCasa = junta([[cx(0.07, 0.06, 0.09, 0, 0.03, 0), '#c9b79c'], [(() => { const c = new T.ConeGeometry(0.075, 0.05, 4); c.rotateY(0.785); c.translate(0, 0.085, 0); return c })(), '#93392a']], 1)
  const mCasa = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#5a3512', emissiveIntensity: 0.6 })
  const mArco = () => new T.MeshBasicMaterial({ color: '#ffd99a', toneMapped: false, transparent: true })
  const mNo = new T.MeshBasicMaterial({ color: '#fff3d6', toneMapped: false })
  const liberaRede = () => {
    rede.traverse(o => { if (o.isMesh && o.geometry !== gCasa) o.geometry.dispose(); if (o.isMesh && o.material !== mCasa && o.material !== mNo) o.material.dispose() })
    rede.clear(); rotulos.replaceChildren()
  }
  // ligações: árvore geradora mínima (tudo conectado) + o vizinho mais próximo de cada cidade
  const ligacoes = () => {
    const n = pos.length, d = (a, b) => pos[a].distanceTo(pos[b]), pares = new Map()
    const add = (a, b) => { const k = a < b ? `${a}-${b}` : `${b}-${a}`; if (!pares.has(k)) pares.set(k, [a, b]) }
    const dentro = new Set([0]), best = pos.map((_, i) => [i ? d(0, i) : Infinity, 0])
    while (dentro.size < n) {
      let j = -1
      for (let i = 0; i < n; i++) if (!dentro.has(i) && (j < 0 || best[i][0] < best[j][0])) j = i
      add(j, best[j][1]); dentro.add(j)
      for (let i = 0; i < n; i++) if (!dentro.has(i) && d(i, j) < best[i][0]) best[i] = [d(i, j), j]
    }
    for (let a = 0; a < n; a++) {
      const viz = pos.map((_, b) => b).filter(b => b !== a).sort((x, y) => d(a, x) - d(a, y))
      if (viz[1] !== undefined && d(a, viz[1]) < 4) add(a, viz[1])
    }
    // desenha a partir da maior cidade, para a rede "crescer" a partir dela
    return [...pares.values()].sort((p, q) => Math.min(d(0, p[0]), d(0, p[1])) - Math.min(d(0, q[0]), d(0, q[1])))
  }
  function montaRede(lista) {
    liberaRede()
    CID = [...lista].sort((a, b) => b[3] - a[3])
    const nc = CID.length
    pos = CID.map(c => P(c[1], c[2])); luz = CID.map(() => 0)
    uB.cid.value = pos.map((p, i) => new T.Vector4(p.x, p.z, CID[i][3], 0))
    mapa.material.dispose(); mapa.material = materialMapa(nc)
    arcos = ligacoes().map(([a, b]) => {
      const p = pos[a], q = pos[b], d = p.distanceTo(q), m = p.clone().add(q).multiplyScalar(0.5); m.y = 0.55 + d * 0.42
      const g = new T.TubeGeometry(new T.QuadraticBezierCurve3(p, m, q), 36, 0.032, 5)
      const o = new T.Mesh(g, mArco()); o.userData.n = g.index.count; rede.add(o); return o
    })
    nos = pos.map((p, i) => { const o = new T.Mesh(new T.SphereGeometry(0.085 + 0.04 * CID[i][3], 14, 10), mNo); o.position.copy(p); rede.add(o); return o })
    const porCidade = CID.map(c => Math.round(6 + 7 * c[3])), tot = porCidade.reduce((a, b) => a + b, 0)
    const m = new T.InstancedMesh(gCasa, mCasa, tot), M = new T.Object3D(); let k = 0
    CID.forEach((c, i) => {
      for (let j = 0; j < porCidade[i]; j++) {
        const a = rnd() * 6.3, r = 0.14 + rnd() * 0.42 * c[3]
        M.position.set(pos[i].x + Math.cos(a) * r, 0.5, pos[i].z + Math.sin(a) * r); M.rotation.y = rnd() * 3; M.scale.set(1, i ? 1 : 1 + rnd() * 0.7, 1); M.updateMatrix(); m.setMatrixAt(k++, M.matrix)
      }
    })
    rede.add(m)
    tags = CID.map(c => { if (!c[4]) return null; const s = document.createElement('span'); s.textContent = c[0]; rotulos.append(s); return s })
  }
  montaRede(CIDADES_REFERENCIA)

  // estrada e caminhão
  const rota = new T.CatmullRomCurve3([P(-52.27, -27.63, 0.505), P(-52.2, -27.95, 0.505), P(-52.4, -28.26, 0.505), P(-52.7, -28.6, 0.505), P(-52.45, -28.95, 0.505), P(-52.6, -29.35, 0.505), P(-52.43, -29.72, 0.505), P(-52.0, -29.72, 0.505), P(-51.65, -29.95, 0.505), P(-51.25, -30.0, 0.505)])
  {
    const n = 260
    const faixa = (l, h, cor, trac) => {
      const p = [], ix = []
      for (let i = 0; i <= n; i++) {
        const u = i / n, q = rota.getPointAt(u), t = rota.getTangentAt(u)
        p.push(q.x - t.z * l, h, q.z + t.x * l, q.x + t.z * l, h, q.z - t.x * l)
        if (i < n && (!trac || i % 2)) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3) }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix)
      B.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide, toneMapped: false })))
    }
    faixa(0.088, 0.504, '#c9c0a8'); faixa(0.078, 0.508, '#2b3331'); faixa(0.005, 0.512, '#f3d98b', 1)
    const L = []
    for (let i = 0; i < (cel ? 150 : 300); i++) {
      const u = rnd(), q = rota.getPointAt(u), t = rota.getTangentAt(u), s = (rnd() < 0.5 ? -1 : 1) * (0.24 + rnd() * 1.5)
      L.push([q.x - t.z * s, q.z + t.x * s, (0.014 + rnd() * 0.014) * (Math.abs(s) < 0.5 ? 0.7 : 1)])
    }
    const m = new T.InstancedMesh(arauc(1), new T.MeshLambertMaterial({ vertexColors: true }), L.length), M = new T.Object3D()
    L.forEach(([x, z, s], i) => { M.position.set(x, 0.5, z); M.rotation.y = i; M.scale.setScalar(s); M.updateMatrix(); m.setMatrixAt(i, M.matrix) })
    B.add(m)
  }
  const caminhao = new T.Group()
  {
    const F = new T.Color(3, 2.6, 1.7)
    const rodas = [-0.15, -0.06, 0.14].flatMap(z => [-0.06, 0.06].map(x => { const c = new T.CylinderGeometry(0.032, 0.032, 0.028, 14); c.rotateZ(Math.PI / 2); c.translate(x, 0.032, z); return [c, '#0c0f0e'] }))
    const g = junta([[cx(0.13, 0.15, 0.3, 0, 0.125, -0.07), '#f4f1e6'], [cx(0.132, 0.035, 0.302, 0, 0.10, -0.07), '#0a9445'], [cx(0.12, 0.12, 0.1, 0, 0.10, 0.145), '#d9101b'], [cx(0.105, 0.045, 0.012, 0, 0.128, 0.192), '#14252c'], [cx(0.122, 0.045, 0.04, 0, 0.13, 0.15), '#14252c'], [cx(0.13, 0.02, 0.42, 0, 0.035, -0.01), '#1b1f1e'], [cx(0.12, 0.02, 0.02, 0, 0.045, 0.2), '#cfd2cc'], [cx(0.025, 0.02, 0.01, -0.04, 0.068, 0.198), F], [cx(0.025, 0.02, 0.01, 0.04, 0.068, 0.198), F], ...rodas], 1)
    caminhao.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })))
    const fm = new T.MeshBasicMaterial({ color: '#fff2c8', toneMapped: false })
    for (const x of [-0.04, 0.04]) { const o = new T.Mesh(new T.SphereGeometry(0.012, 8, 6), fm); o.position.set(x, 0.068, 0.203); caminhao.add(o) }
    caminhao.scale.setScalar(1.15); B.add(caminhao)
  }

  /* ---------- cena 5: mesa ---------- */
  const C = new T.Scene(); C.background = new T.Color('#1c0f08')
  {
    const tex = (w, h, f, rx, ry) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h)
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t
    }
    const mad = tex(1024, 1024, (c, w, h) => {
      for (let i = 0; i < 5; i++) {
        const y = i * h / 5
        c.fillStyle = ['#8a5330', '#7b4727', '#935b36', '#80492a', '#885033'][i]; c.fillRect(0, y, w, h / 5)
        for (let k = 0; k < 70; k++) {
          c.strokeStyle = `rgba(${rnd() < 0.5 ? '40,18,6' : '205,145,95'},${0.06 + rnd() * 0.15})`; c.lineWidth = 1 + rnd() * 2
          const y0 = y + rnd() * h / 5, a = rnd() * 7
          c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, cl(y0 + Math.sin(x / w * 6.283 + a) * a, y, y + h / 5)); c.stroke()
        }
        c.fillStyle = '#2a1409'; c.fillRect(0, y, w, 4)
      }
    }, 4, 4)
    const me = (g, m, x, y, z, o = {}) => {
      const k = new T.Mesh(g, m.isMaterial ? m : new T.MeshStandardMaterial({ color: new T.Color(m).convertSRGBToLinear(), roughness: o.r ?? 0.6, metalness: o.m || 0, vertexColors: !!o.vc, side: o.d ? T.DoubleSide : T.FrontSide }))
      k.position.set(x, y, z)
      if (o.s) k.scale.set(...[].concat(o.s, o.s, o.s).slice(0, 3))
      if (o.R) k.rotation.set(...o.R)
      k.castShadow = k.receiveShadow = true; C.add(k); return k
    }
    const chao = me(new T.PlaneGeometry(48, 48), new T.MeshStandardMaterial({ map: mad, roughness: 0.62 }), 0, 0, 0); chao.rotation.x = -Math.PI / 2; chao.castShadow = false
    const xad = tex(256, 256, (c, w) => { c.fillStyle = '#f6efe2'; c.fillRect(0, 0, w, w); c.fillStyle = '#c8202899'; c.fillRect(0, 0, w / 2, w); c.fillRect(0, 0, w, w / 2) }, 11, 6)
    { // toalha xadrez
      const g = new T.PlaneGeometry(7.4, 4, 60, 34), p = g.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 + 0.022 * Math.sin(p.getX(i) * 2.3 + p.getY(i) * 1.4) + 0.012 * Math.sin(p.getY(i) * 5))
      g.computeVertexNormals(); me(g, new T.MeshStandardMaterial({ map: xad, roughness: 0.95, side: T.DoubleSide }), 0, 0, 0.15, { R: [-Math.PI / 2, 0, 0.1] })
    }
    const deforma = (g, f) => { const p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z) } g.computeVertexNormals(); return g }
    const lat = (pts, s = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s)
    const abob = (x, z, s, cor, ry) => {
      const g = deforma(new T.SphereGeometry(1, 96, 40), v => { const a = Math.atan2(v.z, v.x), h = v.y, r = 1 - 0.13 * Math.pow(Math.abs(Math.cos(a * 5.5)), 5) * Math.sqrt(Math.max(0, 1 - h * h * 0.6)); v.x *= r; v.z *= r; v.y = h * 0.66 - (h > 0 ? 0.3 : 0.16) * Math.exp(-(v.x * v.x + v.z * v.z) * 9) })
      me(g, cor, x, 0.6 * s, z, { s, r: 0.5, R: [0, ry || 0, 0] })
      me(new T.CylinderGeometry(0.07, 0.14, 0.42, 8), '#6d6a36', x + 0.03 * s, 0.6 * s + 0.52 * s, z, { s, R: [0.2, 0, -0.25], r: 0.9 })
    }
    abob(-1.75, -1.05, 1.05, '#e0701a'); abob(2.45, -1.25, 0.82, '#5d7d49', 0.5)
    const folha = (x, y, z, s, r) => me(deforma(new T.SphereGeometry(1, 14, 8), v => { v.y = v.y * 0.05 + 0.25 * v.x * v.x; v.z *= 0.42 * (1 - 0.3 * v.x) }), '#3c7a2a', x, y, z, { s, R: [0, r, 0.1] })
    const bola = (x, z, s, cor, y) => me(deforma(new T.SphereGeometry(1, 32, 22), v => { v.y = v.y * 0.92 - 0.14 * Math.exp(-(v.x * v.x + v.z * v.z) * 14) * Math.sign(v.y) }), cor, x, (y || 0) + s * 0.9 + 0.04, z, { s, r: 0.42 })
    ;[[0.55, 0.95, 0.3], [1.12, 1.18, 0.28], [0.98, 0.62, 0.29], [0.8, 0.88, 0.27, 0.44]].forEach(o => bola(o[0], o[1], o[2], '#f08a12', o[3])); folha(0.84, 1.03, 0.86, 0.2, 0.6)
    ;[[-2.35, 0.72, 0.29], [-1.8, 0.98, 0.31], [-1.9, 0.42, 0.27], [-2.02, 0.72, 0.27, 0.45]].forEach(o => { bola(o[0], o[1], o[2], '#c81f16', o[3]); me(new T.ConeGeometry(0.12, 0.05, 5), '#3c7a2a', o[0], (o[3] || 0) + o[2] * 1.72 + 0.05, o[1]) })
    { // pão
      const g = deforma(new T.SphereGeometry(1, 80, 40), v => { const c = Math.sin(v.x * 11 + v.z * 3); v.y *= 0.58; if (v.y > 0.1) v.y -= 0.07 * Math.pow(Math.max(0, c), 6); v.x *= 1.55 })
      const p = g.attributes.position, c = [], a = new T.Color('#b06a2a').convertSRGBToLinear(), b = new T.Color('#f0cf98').convertSRGBToLinear(), k = new T.Color()
      for (let i = 0; i < p.count; i++) { const s = Math.pow(Math.max(0, Math.sin(p.getX(i) / 1.55 * 11 + p.getZ(i) * 3)), 5) * (p.getY(i) > 0.1 ? 1 : 0); k.copy(a).lerp(b, s * 0.9); c.push(k.r, k.g, k.b) }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
      me(cx(2.5, 0.1, 1.5), '#c08a55', -0.35, 0.09, 0.2, { R: [0, 0.18, 0] }); me(g, '#ffffff', -0.35, 0.5, 0.2, { s: 0.66, vc: 1, r: 0.8, R: [0, 0.18, 0] })
    }
    { // leite
      me(lat([[0, 0], [0.36, 0], [0.4, 0.06], [0.4, 0.85], [0.34, 1.05], [0.2, 1.25], [0.19, 1.4], [0.23, 1.44], [0.23, 1.5], [0, 1.5]]), '#fbf8ef', 1.25, 0.03, -1.0, { s: 1.15, r: 0.18 })
      me(new T.CylinderGeometry(0.25, 0.25, 0.13, 24), '#d9101b', 1.25, 1.76, -1.0, { s: 1.1 })
      me(new T.CylinderGeometry(0.405, 0.405, 0.42, 48, 1, true), '#00853a', 1.25, 0.58, -1.0, { s: 1.16, r: 0.8 })
    }
    { // queijo
      me(new T.CylinderGeometry(0.72, 0.72, 0.5, 56, 1, false, 0.5, 5.2), '#efc45a', 0.1, 0.29, -1.55, { r: 0.55, d: 1 })
      const f = new T.PlaneGeometry(0.72, 0.5)
      for (const a of [0.5, 5.7]) { const m = me(f, '#fbe6a0', 0.1 + Math.sin(a) * 0.36, 0.29, -1.55 + Math.cos(a) * 0.36, { d: 1, r: 0.7 }); m.rotation.y = a - Math.PI / 2 }
    }
    const milho = (x, z, r, y) => {
      const g = deforma(new T.CylinderGeometry(0.2, 0.2, 1.5, 72, 90, false), v => { const a = Math.atan2(v.z, v.x), u = (v.y + 0.75) / 1.5, k = (1 - 0.55 * Math.pow(u, 3)) * (1 + 0.10 * Math.abs(Math.sin(a * 7)) * Math.abs(Math.sin(u * 46))); v.x *= k; v.z *= k })
      me(g, '#f4bf2a', x, 0.23 + (y || 0), z, { R: [Math.PI / 2, 0, r], r: 0.45 })
      for (let i = 0; i < 3; i++) me(deforma(new T.SphereGeometry(1, 14, 8), v => { v.y = v.y * 0.05 + 0.3 * v.z * v.z; v.z *= 0.35 }), '#8aa845', x + Math.sin(r) * 0.62, 0.14 + (y || 0) + i * 0.05, z - Math.cos(r) * 0.62, { s: 0.62, R: [0, Math.PI / 2 - r + (i - 1) * 0.35, 0], d: 1 })
    }
    milho(1.95, 0.55, 0.5); milho(2.42, 0.42, 0.25)
    { // cuia de chimarrão
      const x = 3.0, z = 1.0, s = 0.62
      me(new T.TorusGeometry(0.42, 0.09, 10, 30), '#3a2116', x, 0.1, z, { s, R: [Math.PI / 2, 0, 0] })
      me(lat([[0, 0], [0.3, 0.03], [0.5, 0.25], [0.56, 0.55], [0.46, 0.85], [0.4, 1.05], [0.5, 1.3], [0.52, 1.36], [0.45, 1.36], [0.4, 1.2]]), '#5b3018', x, 0.08, z, { s, r: 0.32, d: 1 })
      me(new T.CylinderGeometry(0.485, 0.4, 0.03, 30), '#d0d3d0', x, 0.08 + 0.85, z, { s, m: 0.9, r: 0.25 })
      me(new T.SphereGeometry(0.44, 24, 12, 0, 6.3, 0, 1.5), '#7f9a35', x, 0.08 + 0.80, z, { s: [s, s * 0.5, s], r: 1 })
      const q = new T.CatmullRomCurve3([V(0, 0, 0), V(0.12, 0.6, 0.05), V(0.2, 0.95, 0.08), V(0.42, 1.15, 0.15)])
      me(new T.TubeGeometry(q, 24, 0.028, 8), '#dfe2df', x + 0.02, 0.7, z, { m: 0.95, r: 0.2, s: 0.75 })
    }
    { // uva
      const g = new T.SphereGeometry(0.115, 16, 12)
      for (let i = 0; i < 46; i++) { const u = i / 46, a = i * 2.4, r = 0.42 * (1 - u * 0.8) * Math.sqrt(rnd()); me(g, i % 3 ? '#3c1745' : '#54205a', -3.0 + u * 0.95 + Math.cos(a) * r * 0.5, 0.15 + Math.abs(Math.sin(a)) * r * 0.65, -0.1 + Math.sin(a) * r + u * 0.35, { r: 0.3 }) }
      folha(-3.15, 0.35, -0.15, 0.42, 0.4)
    }
    { // alface
      const n = cel ? 16 : 24
      for (let i = 0; i < n; i++) {
        const u = i / n, g = deforma(new T.SphereGeometry(1, 22, 14, 0, 6.3, 0, 1.25), v => { const a = Math.atan2(v.z, v.x), e = Math.max(0, 1 - v.y); v.y = v.y * 0.35 - 0.35 + e * (0.10 * Math.sin(a * 9 + i) + 0.35) })
        const c = new T.Color('#4d8f2a').lerp(new T.Color('#c4db78'), u)
        me(g, c, -3.25 + Math.cos(i * 2.4) * 0.42 * (1 - u), 0.28 + u * 0.32, -1.45 + Math.sin(i * 2.4) * 0.42 * (1 - u), { s: 0.52 - 0.2 * u, R: [Math.sin(i * 2.4) * 0.85 * (1 - u), i, -Math.cos(i * 2.4) * 0.85 * (1 - u)], d: 1, r: 0.75 })
      }
    }
    C.add(new T.HemisphereLight('#ffe9cf', '#5a3018', 0.62 * LUZ))
    const l = new T.DirectionalLight('#ffd9a0', 2.5 * LUZ); l.position.set(-5, 6.5, -3.2); l.castShadow = true
    l.shadow.mapSize.set(cel ? 1024 : 2048, cel ? 1024 : 2048)
    Object.assign(l.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 })
    l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; l.shadow.radius = 4; C.add(l)
    const l2 = new T.DirectionalLight('#ffc890', 0.55 * LUZ); l2.position.set(4, 4, 6); C.add(l2)
    C.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix() })
  }
  let sombraFeita = false

  /* ---------- direção de câmera ---------- */
  // durante a troca de página a câmera fica parada até a cortina fechar
  let congeladoAte = 0
  let w = 0, h = 0, ret = false
  const mede = () => {
    const r = palco.getBoundingClientRect(); w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height)); ret = w / h < 0.95
    R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h
  }
  mede()
  const ro = new ResizeObserver(mede); ro.observe(palco)
  const alvo = V(0, 0, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0)
  const desloca = k => {
    if (!k) { cam.clearViewOffset(); return }
    if (!filme) { cam.clearViewOffset(); return }
    const x = ret ? 0 : -(k > 1 ? 0.235 : 0.17) * w, y = ret ? 0.15 * h : 0
    cam.setViewOffset(w, h, x, y, w, h)
  }
  const larguras = new WeakMap()
  function quadro(p, t) {
    let cena
    R.toneMappingExposure = 1
    if (p < 2) {
      cena = A; uA.t.value = t
      const e = mix(-0.035, 0.15, ss(0, 1.35, p)); uA.dia.value = ss(0.1, 1.5, p)
      const ax = ret ? 0.05 : 0.24; uA.sol.value.set(ax, e, -1).normalize()
      const z = mix(44, 14, p < 1 ? ss(0, 1, p) * 0.8 : 0.8 + 0.2 * (p - 1)) - ss(1, 2, p) * 16, b = alt(0, z)
      let y = b + mix(3.1, 1.15, ss(0.35, 1.15, p)); const sobe = ss(1.62, 2, p); y += sobe * 26
      cam.fov = ret ? 64 : 48; cam.position.set(0, y, z)
      alvo.set(ax * 20 * (1 - sobe * 0.5), y + mix(ret ? 1.2 : 2.2, ret ? -1.5 : -0.6, ss(0.4, 1.2, p)) - sobe * 26, z - 50); desloca(0)
    } else if (p < 4) {
      cena = B; const q = p - 2, nc = CID.length
      for (let i = 0; i < nc; i++) {
        const atraso = (i / Math.max(1, nc - 1)) * 0.45
        luz[i] = ss(0.12 + atraso, 0.3 + atraso, q); uB.cid.value[i].w = luz[i]
        nos[i].scale.setScalar(Math.max(0.001, luz[i] * (1 + 0.12 * Math.sin(t * 2 + i)) * (1 - ss(1.05, 1.3, q) * 0.8)))
      }
      arcos.forEach((o, i) => {
        const atraso = (i / Math.max(1, arcos.length - 1)) * 0.4, k = ss(0.28 + atraso, 0.48 + atraso, q)
        o.geometry.setDrawRange(0, Math.floor(o.userData.n * k / 30) * 30); o.material.opacity = 1 - ss(1.02, 1.28, q); o.visible = k > 0 && q < 1.28
      })
      const v = ss(1, 1.38, q), u = cl(0.05 + ss(0.95, 2.05, q) * 0.9)
      rota.getPointAt(u, t1); rota.getTangentAt(u, t2)
      caminhao.position.copy(t1); caminhao.rotation.y = Math.atan2(t2.x, t2.z); caminhao.visible = q > 0.95
      uB.cam_.value.set(t1.x + t2.x * 0.2, t1.z + t2.z * 0.2, 0, ss(0.98, 1.15, q)); uB.dir.value.set(t2.x, t2.z).normalize(); uB.perto.value = v
      const g = ss(0, 0.95, q), D = ret ? 1.58 : 1
      cam.fov = mix(ret ? 52 : 42, ret ? 46 : 38, v)
      cam.position.set(mix(mix(-3, 0.6, g), t1.x - 1.05, v), mix(mix(27, 16.5, g) * D, t1.y + 0.95, v), mix(mix(9, 15.5, g) * D, t1.z + 1.75, v))
      alvo.set(mix(0, t1.x, v), mix(0, t1.y + 0.05, v), mix(mix(0, 0.5, g), t1.z - 0.05, v)); desloca(1)
    } else {
      cena = C; const q = p - 4, g = ss(-0.1, 0.8, q)
      cam.fov = ret ? 50 : 40; const D = ret ? 1.62 : 1
      cam.position.set(mix(1.8, 0.2, g) + Math.sin(t * 0.15) * 0.08, mix(7.6, 4.9, g) * D, mix(3, 6.6, g) * D)
      alvo.set(0, 0.2, mix(-0.2, -0.15, g)); desloca(2); R.toneMappingExposure = 1.02
      if (!sombraFeita) { R.shadowMap.needsUpdate = true; sombraFeita = true }
    }
    cam.near = p >= 2 && p < 4 ? 0.05 : 0.1
    cam.lookAt(alvo); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.render(cena, cam)
    // véu entre cenários
    const f1 = 1 - ss(0, 0.14, Math.abs(p - 2)), f2 = 1 - ss(0, 0.12, Math.abs(p - 4))
    veu.style.opacity = String(Math.max(f1, f2)); veu.style.background = f1 > f2 ? '#f3c48a' : '#1c0f08'
    // nomes das cidades, sem sobrepor
    // nomes só no filme da Home; nas outras páginas ficariam por cima dos títulos
    const vis = filme && p > 2 && p < 3.2 ? 1 - ss(2.95, 3.15, p) : 0, ocupado = []
    let mostrados = 0
    tags.forEach((s, i) => {
      if (!s) return
      const o = mostrados < (ret ? 5 : 9) ? vis * luz[i] : 0
      if (o <= 0) { s.style.opacity = '0'; return }
      t1.copy(pos[i]).project(cam)
      let lw = larguras.get(s); if (!lw) { lw = s.offsetWidth; if (lw) larguras.set(s, lw) }
      const x = Math.min((t1.x * 0.5 + 0.5) * w + 11, w - lw - 6), y = (-t1.y * 0.5 + 0.5) * h - 24
      if (ocupado.some(r => x < r[0] + r[2] + 6 && x + lw + 6 > r[0] && Math.abs(y - r[1]) < 18)) { s.style.opacity = '0'; return }
      ocupado.push([x, y, lw]); mostrados++
      s.style.opacity = String(o); s.style.transform = `translate(${x}px,${y}px)`
    })
    const trocando = performance.now() < congeladoAte
    cenas.forEach((c, i) => {
      const e = i ? ss(i + 0.16, i + 0.32, p) : 1, s = i < 4 ? 1 - ss(i + 0.80, i + 0.94, p) : 1, o = trocando ? 0 : Math.min(e, s)
      c.style.opacity = String(o); c.style.visibility = o > 0.01 ? 'visible' : 'hidden'
    })
    const atualCap = Math.min(4, Math.floor(p))
    capitulos.forEach((b, i) => {
      b.style.setProperty('--f', String(cl(p - i))); b.classList.toggle('on', atualCap === i)
      if (atualCap === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current')
    })
  }

  /* ---------- rolagem, troca de página, capítulos e botão Assistir ---------- */
  const curso = () => Math.max(1, filme.offsetHeight - innerHeight)
  const topoF = () => filme.getBoundingClientRect().top + scrollY
  let toca = false, ult = 0, atual = 0, posAuto = 0, raf = 0, lentos = 0, tCorte = 0
  let pAnterior = -1, paradoDesde = 0, pulo = 0
  const para = () => { toca = false; if (play) play.textContent = 'Assistir' }
  const offs = [], offsFilme = []
  const on = (lista, alvoEv, ev, fn, opt) => { alvoEv.addEventListener(ev, fn, opt); lista.push(() => alvoEv.removeEventListener(ev, fn, opt)) }
  for (const e of ['wheel', 'touchstart', 'keydown']) on(offs, window, e, x => { if (toca && !(play && play.contains(x.target))) para() }, { passive: true })
  const alvoP = () => {
    if (filme) {
      let p = cl((scrollY - topoF()) / curso()) * N
      if (calmo) p = p >= 4.99 ? 4.6 : Math.floor(p) + 0.55
      return Math.min(p, 4.999)
    }
    const [a, b] = faixa
    if (calmo) return mix(a, b, 0.5)
    const total = document.documentElement.scrollHeight - innerHeight
    return mix(a, b, total > 1 ? cl(scrollY / total) : 0)
  }
  function laco(ms) {
    raf = requestAnimationFrame(laco)
    const dt = Math.min(0.1, (ms - ult) / 1000); ult = ms
    if (toca && filme) { posAuto += curso() / 36 * dt; scrollTo({ top: posAuto, behavior: 'instant' }); if (posAuto >= topoF() + curso() * 0.995) para() }
    if (document.hidden || window.__filmeParado) return
    if (ms >= congeladoAte) { const a = alvoP(); atual = calmo ? a : atual + (a - atual) * (1 - Math.exp(-dt * 7)) }
    // parado (sem rolar): só o vento e as nuvens se mexem, então 30 quadros por segundo bastam
    if (Math.abs(atual - pAnterior) > 1e-4 || toca) { pAnterior = atual; paradoDesde = ms }
    if (ms - paradoDesde > 1500 && (++pulo & 1)) return
    quadro(atual, calmo ? 0 : ms / 1000)
    // aparelho lento: baixa a resolução em vez de travar
    if (dt > 0.034 && dt < 0.1) lentos++; else lentos = Math.max(0, lentos - 0.5)
    if (lentos > 40 && dpr > 0.7) { dpr *= 0.8; lentos = 0; mede() }
  }
  window.__filmeQuadro = quadro
  atual = alvoP(); quadro(atual, 0); raf = requestAnimationFrame(laco)

  return {
    /** Liga a seção do filme da Home (ou desliga, com null). */
    definirFilme(f) {
      offsFilme.splice(0).forEach(fn => fn()); para()
      // ao sair da Home, segura a câmera até a troca de página assumir
      if (!f && filme) congeladoAte = performance.now() + 500
      // os textos da Home somem do quadro quando o filme é desligado
      cenas.forEach(c => { c.style.opacity = '0'; c.style.visibility = 'hidden' })
      filme = f ? f.filme : null; cenas = f ? f.cenas : []; capitulos = f ? f.capitulos : []; play = f ? f.play : null
      if (!f) return
      capitulos.forEach((b, i) => on(offsFilme, b, 'click', () => { para(); scrollTo({ top: topoF() + curso() * (i + (i ? 0.5 : 0)) / N, behavior: calmo ? 'auto' : 'smooth' }) }))
      on(offsFilme, play, 'click', () => {
        if (toca) return para()
        toca = true; play.textContent = 'Pausar'; posAuto = scrollY
        if (posAuto > topoF() + curso() * 0.97) { posAuto = topoF(); scrollTo({ top: posAuto, behavior: 'instant' }) }
      })
      play.hidden = calmo
    },
    /** Faixa do filme percorrida pela rolagem da página atual. Com corte, a cena troca por trás de uma cortina preta. */
    definirFaixa(f, comCorte) {
      clearTimeout(tCorte)
      if (!comCorte || calmo) { faixa = f; congeladoAte = 0; atual = alvoP(); return }
      corte.classList.add('on'); congeladoAte = Infinity
      tCorte = setTimeout(() => { faixa = f; congeladoAte = 0; atual = alvoP(); quadro(atual, ult / 1000); corte.classList.remove('on') }, 420)
    },
    /** Troca as luzes do mapa. Lista no formato de CIDADES_REFERENCIA. */
    definirCidades(lista) { if (lista && lista.length >= 3) { montaRede(lista); quadro(atual, 0) } },
    destruir() {
      cancelAnimationFrame(raf); clearTimeout(tCorte); ro.disconnect(); offs.forEach(f => f()); offsFilme.forEach(f => f()); liberaRede(); gCasa.dispose(); mCasa.dispose(); mNo.dispose()
      for (const s of [A, B, C]) s.traverse(o => {
        if (o.geometry) o.geometry.dispose()
        const ms = o.material ? [].concat(o.material) : []
        ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose() })
      })
      R.dispose()
      delete window.__filmeQuadro
    },
  }
}

/** Agrupa cooperativas por cidade e devolve a lista de luzes do mapa. */
export function cidadesDasCooperativas(coops) {
  const mapa = new Map()
  for (const c of coops || []) {
    const lat = Number(c?.city?.latitude), lng = Number(c?.city?.longitude)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
    if (lat > -27 || lat < -34 || lng < -58 || lng > -49.5) continue // fora do RS
    const nome = c.city.name || ''
    const k = nome || `${lat.toFixed(2)},${lng.toFixed(2)}`
    const g = mapa.get(k) || { nome, lat, lng, n: 0 }
    g.n++; mapa.set(k, g)
  }
  return [...mapa.values()].map(g => [g.nome, g.lng, g.lat, Math.min(1.5, 0.5 + 0.3 * Math.sqrt(g.n)), g.nome ? 1 : 0])
}
