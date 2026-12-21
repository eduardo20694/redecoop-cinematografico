// Filme da página inicial: três cenários 3D conduzidos pela rolagem.
{
const $=s=>document.querySelector(s),T=window.THREE;
const topo=$('#topo'),mb=$('#mb');
mb.onclick=()=>{const a=topo.classList.toggle('ab');mb.setAttribute('aria-expanded',a);mb.textContent=a?'Fechar':'Menu'};
$('#menu').onclick=()=>{topo.classList.remove('ab');mb.setAttribute('aria-expanded',false);mb.textContent='Menu'};
const filme=$('#filme'),cenas=[...document.querySelectorAll('.cena')],veu=$('#veu');
const NOMES=['Amanhecer','Lavoura','Rede','Estrada','Mesa'],N=5;
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let R=null;
try{R=new T.WebGLRenderer({canvas:$('#gl'),antialias:true,powerPreference:'high-performance'})}catch(e){}
const solido=()=>topo.classList.toggle('solid',filme.getBoundingClientRect().bottom<80||!R);
addEventListener('scroll',solido,{passive:true});solido();
if(!R)document.documentElement.classList.add('plano');else iniciar();

function iniciar(){
const cel=matchMedia('(max-width:760px),(pointer:coarse)').matches;
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
let dpr=Math.min(devicePixelRatio||1,cel?1.6:1.75);
const cam=new T.PerspectiveCamera(50,1,.05,900),V=(x,y,z)=>new T.Vector3(x,y,z);
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const junta=(gs,lin)=>{ // une geometrias simples numa só, com cor por vértice
 const p=[],n=[],c=[];for(const[g0,cor]of gs){const g=g0.index?g0.toNonIndexed():g0,k=new T.Color(cor);if(lin)k.convertSRGBToLinear();p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(k.r,k.g,k.b)}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.setAttribute('normal',new T.Float32BufferAttribute(n,3));o.setAttribute('color',new T.Float32BufferAttribute(c,3));return o};
const RUIDO=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* ---------- 1 e 2: amanhecer e lavoura ---------- */
const A=new T.Scene(),uA={t:{value:0},sol:{value:V(0,0,-1)},dia:{value:0}};
const CEU=RUIDO+`uniform vec3 sol;uniform float dia,t;
vec3 ceu(vec3 d){float h=max(d.y,0.),s=max(dot(d,sol),0.);
vec3 z=mix(vec3(.025,.06,.11),vec3(.17,.40,.56),dia),m=mix(vec3(.10,.10,.17),vec3(.72,.66,.58),dia),b=mix(vec3(.42,.17,.12),vec3(1.,.74,.42),dia);
vec3 c=mix(b,m,smoothstep(0.,.20,h));c=mix(c,z,smoothstep(.12,.62,h));
c+=vec3(1.,.48,.16)*pow(s,7.)*mix(.30,.38,dia)+vec3(1.,.78,.45)*pow(s,70.)*.5*smoothstep(-.03,.06,sol.y);return c;}`;
const alt=(x,z)=>{const l=Math.abs(x),plano=ss(10,46,l),f=ss(30,170,-z);
 return Math.sin(x*.035+1.2)*Math.cos(z*.03)*3.2*plano+Math.sin(x*.075+z*.05)*1.1*plano+Math.sin(z*.05)*.35
 +f*(7+9*Math.sin(x*.021+z*.013+.7)+5*Math.sin(x*.043-z*.02)+2*Math.sin(x*.11+2))-ss(0,60,-z)*(1-f)*1.6};
{const g=new T.PlaneGeometry(560,360,cel?150:230,cel?110:170);g.rotateX(-Math.PI/2);g.translate(0,0,-125);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,alt(p.getX(i),p.getZ(i)));g.computeVertexNormals();
A.add(new T.Mesh(g,new T.ShaderMaterial({uniforms:uA,vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
fragmentShader:CEU+`varying vec3 w,n;void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;
vec2 q=vec2(w.x*.86+w.z*.5,w.z*.86-w.x*.5)/34.;q+=ns(w.xz*.02)*.5;vec2 id=floor(q);float r=h2(id+3.),prin=1.-smoothstep(13.,13.6,abs(w.x))*1.;prin*=step(-62.,w.z);
vec3 a=mix(vec3(.13,.30,.10),vec3(.34,.42,.13),r);a=mix(a,vec3(.60,.46,.19),step(.72,r));a=mix(a,vec3(.24,.15,.09),step(.9,r));
float ang=h2(id)*3.14,l=sin((w.x*cos(ang)+w.z*sin(ang))*3.2);a*=1.+.22*l*exp(-d*.012);
vec2 bq=abs(fract(q)-.5);a=mix(a,vec3(.06,.13,.05),smoothstep(.465,.49,max(bq.x,bq.y)));
float ln=.5+.5*cos(w.x*6.2832/1.4);vec3 terra=vec3(.21,.115,.065)*(.75+.5*fbm(w.xz*5.));vec3 pf=mix(terra,vec3(.15,.33,.09),smoothstep(.55,.9,ln)*smoothstep(8.,40.,d)*.95);a=mix(a,pf,prin);
vec3 nn=normalize(n);float df=max(dot(nn,normalize(sol+vec3(0,.12,0))),0.);
vec3 c=a*(mix(vec3(.16,.21,.30),vec3(.50,.55,.55),dia)+vec3(1.9,1.05,.5)*df*smoothstep(-.04,.1,sol.y)*1.5);
vec3 fd=normalize(vec3(v.x,.015,v.z));float neb=1.-exp(-d*.0062-smoothstep(4.,-3.,w.y)*smoothstep(14.,90.,d)*.55*(.6+.8*ns(w.xz*.03+t*.03)));
gl_FragColor=vec4(mix(c,ceu(fd),neb),1.);}`})))}
A.add(new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({uniforms:uA,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
fragmentShader:CEU+`varying vec3 w;void main(){vec3 d=normalize(w);vec3 c=ceu(d);float s=dot(d,sol);
float disco=smoothstep(.99925,.9995,s);vec2 p=d.xz/(max(d.y,0.)+.09);float n=fbm(p*vec2(.55,1.5)+vec2(t*.008,0.));float nu=smoothstep(.48,.78,n)*smoothstep(.015,.14,d.y);
vec3 cn=mix(mix(vec3(.22,.13,.18),vec3(.98,.76,.62),dia),vec3(1.,.60,.30),pow(max(s,0.),5.));c=mix(c,cn,nu*.75);
c=mix(c,max(c,vec3(1.,.95,.78)),disco*(1.-nu*.5));vec2 e=floor(d.xy*260.);c+=step(.9975,h2(e))*smoothstep(.15,.5,d.y)*(1.-smoothstep(0.,.35,dia))*.6;
gl_FragColor=vec4(c,1.);}`})));
const plantado=(vento,extra)=>new T.ShaderMaterial({uniforms:uA,vertexColors:true,side:T.DoubleSide,vertexShader:`uniform float t;varying vec3 w,c;varying float y;void main(){vec4 q=instanceMatrix*vec4(position,1.);y=position.y;
q.x+=sin(t*1.6+q.x*.6+q.z*.35)*${vento}*position.y*position.y;w=q.xyz;c=color;gl_Position=projectionMatrix*viewMatrix*q;}`,
fragmentShader:CEU+`varying vec3 w,c;varying float y;void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;float s=max(dot(v,sol),0.),lz=smoothstep(-.04,.1,sol.y);
vec3 k=c*(mix(vec3(.15,.2,.28),vec3(.62,.68,.62),dia)+vec3(1.,.62,.3)*lz*.35)*(.8+.4*h2(floor(w.xz*1.1)))${extra};
vec3 fd=normalize(vec3(v.x,.015,v.z));gl_FragColor=vec4(mix(k,ceu(fd),1.-exp(-d*.0062)),1.);}`});
{ // mudas da lavoura
const p=[],c=[],ix=[];for(let f=0;f<11;f++){const a=f*2.4,L=.42+.05*(f%3)+f*.012,in_=f/11,b=p.length/3;for(let s=0;s<=4;s++){const u=s/4,r=L*u*(1.05-.72*in_),y=.05+L*(1.25*u*(.45+in_)-.62*u*u*(1-in_*.6)),wd=.15*Math.sin(Math.PI*(.12+.86*u))*(1-.3*in_);
for(const k of[-1,0,1]){p.push(Math.cos(a)*r-Math.sin(a)*wd*k,y+(k?.045:0),Math.sin(a)*r+Math.cos(a)*wd*k);const g=k?1:1.35,e=.35+.65*u;c.push(.17*e*g+.05*in_,.40*e*g+.10*in_,.08*e*g)}}
for(let s=0;s<4;s++)for(let k=0;k<2;k++){const i=b+s*3+k;ix.push(i,i+1,i+3,i+1,i+4,i+3)}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
const lin=cel?6:9,co=cel?95:135,m=new T.InstancedMesh(g,plantado('.10','+vec3(.46,.40,.06)*pow(s,5.)*lz*smoothstep(.1,.6,y)'),(lin*2)*co),M=new T.Object3D();let i=0;
for(let l=-lin;l<lin;l++)for(let k=0;k<co;k++){const x=(l+(l>=0?1:0))*1.4+(rnd()-.5)*.12,z=46-k*.72+(rnd()-.5)*.2;M.position.set(x,alt(x,z),z);M.rotation.set((rnd()-.5)*.2,rnd()*6.3,(rnd()-.5)*.2);M.scale.setScalar(.85+rnd()*.5);M.updateMatrix();m.setMatrixAt(i++,M.matrix)}
m.frustumCulled=false;A.add(m)}
const cil=(a,b,h,s,x,y,z)=>{const g=new T.CylinderGeometry(a,b,h,s);g.translate(x||0,y||0,z||0);return g},cx=(a,b,c,x,y,z)=>{const g=new T.BoxGeometry(a,b,c);g.translate(x||0,y||0,z||0);return g};
const arauc=lin=>{const gs=[[cil(.13,.24,8,7,0,4),'#3a281d']];[[5.6,2.0],[6.4,2.7],[7.2,3.1],[8,2.5]].forEach(([y,r],k)=>{for(let i=0;i<9;i++){const a=i*.698+k*.4,b=cil(.05,.09,r,5,0,r/2);b.rotateZ(-1.15);b.rotateY(a);b.translate(0,y-.4,0);gs.push([b,'#2b2a1a']);const s=new T.SphereGeometry(.62,7,5);s.scale(1.15,.5,1.15);s.translate(Math.cos(a)*r*.94,y+r*.33,-Math.sin(a)*r*.94);gs.push([s,lin?'#3d7038':'#1d3b1c'])}});return junta(gs,lin)};
{const L=[[-30,-34,1.25],[-37,-42,1.05],[-24,-52,.95],[33,-40,1.2],[41,-52,1],[27,-66,.9],[-52,-60,1.1]];for(let i=0;i<34;i++){const x=(rnd()-.5)*300,z=-75-rnd()*130;if(Math.abs(x)>13)L.push([x,z,.8+rnd()*.7])}
const m=new T.InstancedMesh(arauc(),plantado('0.0004',''),L.length),M=new T.Object3D();L.forEach(([x,z,s],i)=>{M.position.set(x,alt(x,z)-.2,z);M.rotation.y=i;M.scale.setScalar(s);M.updateMatrix();m.setMatrixAt(i,M.matrix)});m.frustumCulled=false;A.add(m)}
const um=(g,x,z,s,r)=>{const m=new T.InstancedMesh(g,plantado('0.','+c*c*step(1.5,c.r)*.5'),1),M=new T.Object3D();M.position.set(x,alt(x,z)-.05,z);M.rotation.y=r||0;M.scale.setScalar(s);M.updateMatrix();m.setMatrixAt(0,M.matrix);m.frustumCulled=false;A.add(m)};
{const tl=new T.CylinderGeometry(3.6,3.6,8.6,3,1);tl.rotateX(-Math.PI/2);const t2=tl.clone();t2.scale(1,.5,1);t2.translate(0,4.2,0);const jan=new T.Color(2.2,1.35,.5);
const g=junta([[cx(5.2,3.4,8,0,1.7,0),'#8c3b2a'],[t2,'#4a2b22'],[cx(1.2,2.2,.1,0,1.1,4.05),'#3a2018'],[cx(.9,.9,.12,-1.6,2,4.05),jan],[cx(.9,.9,.12,1.6,2,4.05),jan],[cx(.12,.9,.9,2.62,2,1.5),jan],[cil(1.3,1.3,6,14,5,3,-1),'#b9b3a6'],[new T.ConeGeometry(1.45,1.2,14).translate(5,6.6,-1),'#80796d']]);um(g,19,-36,1.05,-.5)}
const gente=(cam_,cal,h)=>{const gs=[];const s=(g,c)=>gs.push([g,c]);s(cil(.09,.08,.85,7,-.1,.42),cal);s(cil(.09,.08,.85,7,.1,.42),cal);s(cil(.2,.17,.62,9,0,1.12),cam_);const b1=cil(.055,.05,.62,6,0,-.28);b1.rotateZ(-.18);b1.translate(-.24,1.38,0);s(b1,cam_);const b2=cil(.055,.05,.62,6,0,-.28);b2.rotateZ(.32);b2.translate(.24,1.38,0);s(b2,cam_);s(new T.SphereGeometry(.13,10,8).translate(0,1.6,0),'#7a4a33');if(h){s(cil(.32,.32,.025,16,0,1.68),'#c79a55');s(cil(.13,.16,.15,12,0,1.75),'#c79a55')}else s(new T.SphereGeometry(.145,10,8).translate(0,1.64,-.02),'#2a1a14');return junta(gs)};
um(gente('#a83228','#2c3a52',1),3.5,-2,1.12,.2);um(gente('#d9c9a8','#4a3a30',1),4.9,-2.6,1.05,-.3);um(gente('#2f7a4c','#3a4560',0),4.25,-1.8,.72,.1);

/* ---------- 3 e 4: rede e estrada ---------- */
const RS=[[0.58,-8.0],[0.53,-8.0],[0.28,-7.85],[0.25,-7.79],[0.32,-7.22],[0.26,-6.66],[0.28,-6.51],[0.36,-6.35],[0.74,-6.03],[0.85,-5.82],[1.16,-5.48],[0.96,-5.26],[0.82,-5.18],[0.52,-5.1],[0.21,-4.8],[0.05,-4.58],[0.04,-4.37],[-0.02,-4.21],[-0.19,-3.94],[-0.46,-3.64],[-0.55,-3.57],[-0.87,-3.4],[-1.06,-3.43],[-1.31,-3.23],[-1.52,-3.01],[-1.68,-2.91],[-1.7,-2.68],[-1.96,-2.4],[-2.4,-2.33],[-2.52,-2.27],[-2.75,-2.05],[-2.99,-2.07],[-3.28,-1.88],[-3.53,-1.39],[-3.68,-1.19],[-4.01,-0.91],[-4.11,-0.92],[-4.2,-1.16],[-4.54,-1.46],[-4.9,-1.47],[-4.89,-1.09],[-4.83,-0.92],[-4.88,-0.79],[-5.37,-0.22],[-5.69,0.02],[-5.98,0.3],[-6.21,0.58],[-6.57,0.87],[-6.82,0.89],[-7.11,0.86],[-7.26,0.68],[-7.27,0.55],[-7.41,0.42],[-7.55,0.42],[-7.63,0.48],[-8.05,0.47],[-8.14,0.53],[-8.16,0.65],[-8.23,0.68],[-8.11,0.71],[-7.97,0.81],[-7.64,1.17],[-7.62,1.42],[-7.54,1.59],[-7.43,1.65],[-7.26,1.66],[-7.18,1.69],[-7.05,1.82],[-6.33,2.69],[-6.24,2.88],[-6.22,3.02],[-6.11,3.17],[-5.95,3.28],[-5.77,3.34],[-5.51,3.9],[-5.49,3.98],[-5.45,4.03],[-5.23,4.14],[-5.02,4.38],[-4.9,4.54],[-4.84,4.71],[-4.66,4.99],[-4.53,5.03],[-4.32,5.0],[-4.25,4.9],[-4.19,5.07],[-4.22,5.15],[-4.4,5.25],[-4.4,5.3],[-4.36,5.35],[-4.21,5.4],[-4.1,5.53],[-3.73,5.65],[-3.59,5.79],[-3.58,5.92],[-3.47,6.04],[-3.17,6.19],[-2.84,6.24],[-2.61,6.49],[-2.59,6.63],[-2.41,6.94],[-2.37,6.95],[-2.36,6.9],[-2.32,6.87],[-2.15,6.9],[-1.82,7.05],[-1.46,7.12],[-1.3,7.2],[-1.02,7.51],[-0.96,7.51],[-0.87,7.56],[-0.73,7.74],[-0.42,7.84],[-0.38,7.79],[-0.38,7.79],[0.08,7.74],[0.52,7.89],[0.59,8.0],[0.77,7.92],[0.75,7.8],[1.16,7.8],[1.38,7.67],[1.72,7.72],[1.98,7.57],[2.32,7.62],[2.53,7.6],[2.9,7.62],[3.2,7.5],[3.53,7.31],[3.67,6.99],[3.88,6.96],[3.89,7.02],[4.13,7.07],[4.87,6.6],[5.05,6.39],[5.15,6.4],[5.36,6.27],[5.76,5.8],[5.98,5.51],[6.04,5.31],[6.33,4.95],[6.49,4.88],[7.38,4.74],[7.66,4.79],[8.11,4.75],[8.23,4.44],[7.95,4.23],[7.78,4.17],[7.68,3.92],[7.71,3.63],[7.66,3.42],[7.59,3.25],[7.43,3.22],[7.26,3.0],[7.26,2.81],[7.5,2.65],[7.53,2.68],[7.5,2.81],[7.5,2.94],[7.7,3.05],[7.91,2.96],[8.0,2.84],[8.16,2.73],[8.22,2.73],[8.22,2.73],[8.03,2.5],[7.51,1.56],[6.95,0.02],[6.11,-1.38],[5.39,-2.27],[4.52,-3.06],[3.71,-3.55],[3.3,-4.13],[3.27,-4.07],[3.36,-3.86],[3.4,-3.57],[3.25,-3.34],[3.26,-3.28],[3.38,-3.26],[3.52,-3.32],[3.59,-3.39],[3.73,-3.4],[4.07,-3.21],[4.18,-3.12],[4.56,-2.62],[4.66,-2.53],[4.72,-2.56],[4.86,-2.53],[5.0,-2.42],[5.12,-2.25],[5.17,-2.05],[5.19,-1.93],[5.16,-1.65],[5.19,-1.47],[5.4,-1.46],[5.5,-1.5],[5.53,-1.61],[5.58,-1.57],[5.54,-1.39],[5.61,-1.11],[5.67,-1.04],[6.04,-0.82],[6.14,-0.68],[6.2,-0.31],[6.17,-0.01],[6.25,0.08],[6.31,-0.03],[6.36,-0.03],[6.42,0.03],[6.48,0.44],[6.47,0.5],[6.34,0.66],[6.25,0.66],[6.22,0.57],[6.24,0.52],[6.22,0.44],[6.18,0.42],[5.97,0.42],[5.71,0.36],[5.66,0.15],[5.59,0.14],[5.48,0.2],[5.5,0.43],[5.39,0.55],[5.25,0.5],[5.17,0.57],[5.07,0.74],[5.02,0.93],[5.03,1.01],[4.95,1.1],[4.87,0.74],[4.93,0.44],[5.09,0.16],[5.02,0.05],[4.92,-0.29],[4.97,-0.7],[4.94,-0.8],[4.88,-0.75],[4.91,-0.72],[4.91,-0.62],[4.85,-0.45],[4.79,-0.4],[4.72,-0.49],[4.71,-0.67],[4.53,-1.11],[4.52,-1.36],[4.55,-1.43],[4.45,-1.52],[4.24,-1.61],[4.16,-1.82],[3.61,-2.03],[3.52,-2.1],[3.44,-2.31],[3.43,-2.61],[3.3,-2.91],[2.99,-3.09],[2.97,-3.32],[3.04,-3.43],[3.07,-3.57],[2.94,-3.64],[2.91,-3.84],[2.97,-3.92],[3.06,-3.9],[3.23,-3.99],[3.25,-4.11],[2.97,-4.33],[2.66,-4.93],[2.4,-5.85],[2.13,-6.45],[1.91,-6.78],[0.87,-7.79]];
const B=new T.Scene();B.background=new T.Color('#04110d');
const geo=(lo,la)=>[(lo+53.665)*W_/7.95,(la+30.415)*16/6.67],W_=16.460,P=(lo,la,h=.52)=>{const[x,y]=geo(lo,la);return V(x,h,-y)};
const CID=[['Porto Alegre',-51.2,-30.0,1.5,1],['Caxias do Sul',-51.18,-29.17,1.1,1],['Passo Fundo',-52.4,-28.26,1,1],['Erechim',-52.27,-27.63,.9,1],['Santa Rosa',-54.48,-27.87,.9,1],['Santa Maria',-53.8,-29.68,1,1],['Pelotas',-52.4,-31.72,1.1,1],['Santa Cruz do Sul',-52.43,-29.72,.9,1],['Vacaria',-50.93,-28.51,.7,0],['Ijuí',-53.91,-28.39,.8,0],['Cruz Alta',-53.6,-28.64,.7,0],['Frederico Westphalen',-53.39,-27.36,.7,0],['Sarandi',-52.92,-27.94,.6,0],['Carazinho',-52.79,-28.28,.6,0],['Ibirubá',-53.09,-28.63,.5,0],['Bagé',-54.1,-31.33,.7,0]];
const nc=CID.length,luz=CID.map(()=>0),pos=CID.map(c=>P(c[1],c[2]));
const uB={cid:{value:pos.map((p,i)=>new T.Vector4(p.x,p.z,CID[i][3],0))},cam_:{value:new T.Vector4(0,0,0,0)},dir:{value:new T.Vector2(0,1)},perto:{value:0}};
{const sh=new T.Shape(RS.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false});g.rotateX(-Math.PI/2);
B.add(new T.Mesh(g,new T.ShaderMaterial({uniforms:uB,vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
fragmentShader:RUIDO+`uniform vec4 cid[${nc}];uniform vec4 cam_;uniform vec2 dir;uniform float perto;varying vec3 w,n;void main(){
vec2 q=w.xz*2.1+ns(w.xz*1.3)*.9;vec2 id=floor(q);float r=h2(id),a=h2(id+9.)*3.14;vec3 c=mix(vec3(.07,.27,.14),vec3(.16,.40,.15),r);c=mix(c,vec3(.36,.36,.13),step(.8,r));
float dc=length(w-cameraPosition);c*=1.+.35*sin((w.x*cos(a)+w.z*sin(a))*46.)*smoothstep(9.,3.,dc);c*=.75+.6*fbm(w.xz*.7);
float so=.82+.5*(fbm(w.xz*1.1+.12)-fbm(w.xz*1.1));c*=so;
float g=0.;for(int i=0;i<${nc};i++){float d=length(w.xz-cid[i].xy);g+=cid[i].w*cid[i].z*(.026/(d*d+.03)+.34*exp(-d*1.9));}
g*=1.-.88*perto;vec3 k=c*(1.+g*1.6)+vec3(1.,.60,.22)*g*.42;
vec2 e=w.xz-cam_.xy;float l=length(e),f=max(dot(e/max(l,.001),dir),0.);k+=(vec3(1.,.85,.55)*pow(f,14.)*exp(-l*1.7)*.7+vec3(.35,.22,.1)*exp(-l*4.))*cam_.w*(.5+c*4.);
if(n.y<.5)k=mix(vec3(.02,.07,.05),vec3(.16,.33,.20),smoothstep(.0,.5,w.y));
k=mix(k,vec3(.016,.067,.051),smoothstep(6.,15.,dc)*perto*.9);gl_FragColor=vec4(k,1.);}`})));
const mar=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length(u*vec2(1.,.95));gl_FragColor=vec4(mix(vec3(.03,.15,.13),vec3(.016,.067,.051),smoothstep(3.,17.,d)),1.);}'}));mar.rotation.x=-Math.PI/2;mar.position.y=-.02;B.add(mar)}
B.add(new T.HemisphereLight('#a9c8d8','#23412f',1.1));{const l=new T.DirectionalLight('#ffe2b8',1.3);l.position.set(-4,7,6);B.add(l)}
// ligações
const LIG=[[3,2],[2,13],[13,12],[12,11],[11,4],[4,9],[9,10],[10,14],[14,13],[2,8],[8,1],[1,0],[10,5],[5,7],[7,0],[0,6],[6,15],[15,5],[2,7],[4,5],[3,1],[7,1]],arcos=[];
for(const[a,b]of LIG){const p=pos[a],q=pos[b],d=p.distanceTo(q),m=p.clone().add(q).multiplyScalar(.5);m.y=.55+d*.42;const g=new T.TubeGeometry(new T.QuadraticBezierCurve3(p,m,q),36,.032,5);const o=new T.Mesh(g,new T.MeshBasicMaterial({color:'#ffd99a',toneMapped:false,transparent:true}));o.userData.n=g.index.count;B.add(o);arcos.push(o)}
const nos=pos.map((p,i)=>{const o=new T.Mesh(new T.SphereGeometry(.085+.04*CID[i][3],14,10),new T.MeshBasicMaterial({color:'#fff3d6',toneMapped:false}));o.position.copy(p);B.add(o);return o});
// casinhas
{const g=junta([[cx(.07,.06,.09,0,.03,0),'#c9b79c'],[(()=>{const c=new T.ConeGeometry(.075,.05,4);c.rotateY(.785);c.translate(0,.085,0);return c})(),'#93392a']],1),tot=nc*16,m=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,emissive:'#5a3512',emissiveIntensity:.6}),tot),M=new T.Object3D();let k=0;
CID.forEach((c,i)=>{for(let j=0;j<16;j++){const a=rnd()*6.3,r=.14+rnd()*.42*c[3];M.position.set(pos[i].x+Math.cos(a)*r,.5,pos[i].z+Math.sin(a)*r);M.rotation.y=rnd()*3;M.scale.set(1,i?1:1+rnd()*.7,1);M.updateMatrix();m.setMatrixAt(k++,M.matrix)}});B.add(m)}
// estrada e caminhão
const rota=new T.CatmullRomCurve3([P(-52.27,-27.63,.505),P(-52.2,-27.95,.505),P(-52.4,-28.26,.505),P(-52.7,-28.6,.505),P(-52.45,-28.95,.505),P(-52.6,-29.35,.505),P(-52.43,-29.72,.505),P(-52.0,-29.72,.505),P(-51.65,-29.95,.505),P(-51.25,-30.0,.505)]);
{const n=260,faixa=(l,h,cor,trac)=>{const p=[],ix=[];for(let i=0;i<=n;i++){const u=i/n,q=rota.getPointAt(u),t=rota.getTangentAt(u);p.push(q.x-t.z*l,h,q.z+t.x*l,q.x+t.z*l,h,q.z-t.x*l);if(i<n&&(!trac||i%2)){const b=i*2;ix.push(b,b+2,b+1,b+1,b+2,b+3)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);B.add(new T.Mesh(g,new T.MeshBasicMaterial({color:cor,side:T.DoubleSide,toneMapped:false})))};faixa(.088,.504,'#c9c0a8');faixa(.078,.508,'#2b3331');faixa(.005,.512,'#f3d98b',1);
const gA=arauc(1),L=[];for(let i=0;i<(cel?150:300);i++){const u=rnd(),q=rota.getPointAt(u),t=rota.getTangentAt(u),s=(rnd()<.5?-1:1)*(.24+rnd()*1.5);L.push([q.x-t.z*s,q.z+t.x*s,(.014+rnd()*.014)*(Math.abs(s)<.5?.7:1)])}
const m=new T.InstancedMesh(gA,new T.MeshLambertMaterial({vertexColors:true}),L.length),M=new T.Object3D();L.forEach(([x,z,s],i)=>{M.position.set(x,.5,z);M.rotation.y=i;M.scale.setScalar(s);M.updateMatrix();m.setMatrixAt(i,M.matrix)});B.add(m)}
const cam3=new T.Group();{const F=new T.Color(3,2.6,1.7),g=junta([[cx(.13,.15,.3,0,.125,-.07),'#f4f1e6'],[cx(.132,.035,.302,0,.10,-.07),'#0a9445'],[cx(.12,.12,.1,0,.10,.145),'#d9101b'],[cx(.105,.045,.012,0,.128,.192),'#14252c'],[cx(.122,.045,.04,0,.13,.15),'#14252c'],[cx(.13,.02,.42,0,.035,-.01),'#1b1f1e'],[cx(.12,.02,.02,0,.045,.2),'#cfd2cc'],[cx(.025,.02,.01,-.04,.068,.198),F],[cx(.025,.02,.01,.04,.068,.198),F],...[-.15,-.06,.14].flatMap(z=>[-.06,.06].map(x=>{const c=new T.CylinderGeometry(.032,.032,.028,14);c.rotateZ(Math.PI/2);c.translate(x,.032,z);return[c,'#0c0f0e']}))],1);
cam3.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,emissive:'#fff',emissiveIntensity:0})));const fm=new T.MeshBasicMaterial({color:'#fff2c8',toneMapped:false});for(const x of[-.04,.04]){const o=new T.Mesh(new T.SphereGeometry(.012,8,6),fm);o.position.set(x,.068,.203);cam3.add(o)}cam3.scale.setScalar(1.15);B.add(cam3)}
const rot=$('#cid');const tags=CID.map(c=>{const s=document.createElement('span');s.textContent=c[0];if(c[4])rot.append(s);return s});

/* ---------- 5: mesa ---------- */
const C=new T.Scene();C.background=new T.Color('#1c0f08');
{const tex=(w,h,f,rx,ry)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t};
const mad=tex(1024,1024,(c,w,h)=>{for(let i=0;i<5;i++){const y=i*h/5;c.fillStyle=['#8a5330','#7b4727','#935b36','#80492a','#885033'][i];c.fillRect(0,y,w,h/5);for(let k=0;k<70;k++){c.strokeStyle=`rgba(${rnd()<.5?'40,18,6':'205,145,95'},${.06+rnd()*.15})`;c.lineWidth=1+rnd()*2;const y0=y+rnd()*h/5,a=rnd()*7;c.beginPath();for(let x=0;x<=w;x+=32)c.lineTo(x,cl(y0+Math.sin(x/w*6.283+a)*a,y,y+h/5));c.stroke()}c.fillStyle='#2a1409';c.fillRect(0,y,w,4)}},4,4);
const me=(g,m,x,y,z,o={})=>{const k=new T.Mesh(g,m.isMaterial?m:new T.MeshStandardMaterial({color:new T.Color(m).convertSRGBToLinear(),roughness:o.r??.6,metalness:o.m||0,vertexColors:!!o.vc,side:o.d?T.DoubleSide:T.FrontSide}));k.position.set(x,y,z);if(o.s)k.scale.set(...[].concat(o.s,o.s,o.s).slice(0,3));if(o.R)k.rotation.set(...o.R);k.castShadow=k.receiveShadow=true;C.add(k);return k};
const chao=me(new T.PlaneGeometry(48,48),new T.MeshStandardMaterial({map:mad,roughness:.62}),0,0,0);chao.rotation.x=-Math.PI/2;chao.castShadow=false;
const xad=tex(256,256,(c,w)=>{c.fillStyle='#f6efe2';c.fillRect(0,0,w,w);c.fillStyle='#c8202899';c.fillRect(0,0,w/2,w);c.fillRect(0,0,w,w/2)},11,6);{const g=new T.PlaneGeometry(7.4,4,60,34),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.045+.022*Math.sin(p.getX(i)*2.3+p.getY(i)*1.4)+.012*Math.sin(p.getY(i)*5));g.computeVertexNormals();me(g,new T.MeshStandardMaterial({map:xad,roughness:.95,side:T.DoubleSide}),0,0,.15,{R:[-Math.PI/2,0,.1]})}
const deforma=(g,f)=>{const p=g.attributes.position,v=V(0,0,0);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
const lat=(pts,s=48)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),s);
const abob=(x,z,s,cor,ry)=>{const g=deforma(new T.SphereGeometry(1,96,40),v=>{const a=Math.atan2(v.z,v.x),h=v.y,r=1-.13*Math.pow(Math.abs(Math.cos(a*5.5)),5)*Math.sqrt(Math.max(0,1-h*h*.6));v.x*=r;v.z*=r;v.y=h*.66-(h>0?.3:.16)*Math.exp(-(v.x*v.x+v.z*v.z)*9)});me(g,cor,x,.6*s,z,{s,r:.5,R:[0,ry||0,0]});me(new T.CylinderGeometry(.07,.14,.42,8),'#6d6a36',x+.03*s,.6*s+.52*s,z,{s,R:[.2,0,-.25],r:.9})};
abob(-1.75,-1.05,1.05,'#e0701a');abob(2.45,-1.25,.82,'#5d7d49',.5);
const folha=(x,y,z,s,r)=>me(deforma(new T.SphereGeometry(1,14,8),v=>{v.y=v.y*.05+.25*v.x*v.x;v.z*=.42*(1-.3*v.x)}),'#3c7a2a',x,y,z,{s,R:[0,r,.1]});
const bola=(x,z,s,cor,y)=>{me(deforma(new T.SphereGeometry(1,32,22),v=>{v.y=v.y*.92-.14*Math.exp(-(v.x*v.x+v.z*v.z)*14)*Math.sign(v.y)}),cor,x,(y||0)+s*.9+.04,z,{s,r:.42})};
[[.55,.95,.3],[1.12,1.18,.28],[.98,.62,.29],[.8,.88,.27,.44]].forEach(o=>{bola(o[0],o[1],o[2],'#f08a12',o[3]);});folha(.84,1.03,.86,.2,.6);
[[-2.35,.72,.29],[-1.8,.98,.31],[-1.9,.42,.27],[-2.02,.72,.27,.45]].forEach(o=>{bola(o[0],o[1],o[2],'#c81f16',o[3]);const s=me(new T.ConeGeometry(.12,.05,5),'#3c7a2a',o[0],(o[3]||0)+o[2]*1.72+.05,o[1])});
// pão
{const g=deforma(new T.SphereGeometry(1,80,40),v=>{const c=Math.sin(v.x*11+v.z*3);v.y*=.58;if(v.y>.1)v.y-=.07*Math.pow(Math.max(0,c),6);v.x*=1.55}),p=g.attributes.position,c=[],a=new T.Color('#b06a2a').convertSRGBToLinear(),b=new T.Color('#f0cf98').convertSRGBToLinear(),k=new T.Color();for(let i=0;i<p.count;i++){const s=Math.pow(Math.max(0,Math.sin(p.getX(i)/1.55*11+p.getZ(i)*3)),5)*(p.getY(i)>.1?1:0);k.copy(a).lerp(b,s*.9);c.push(k.r,k.g,k.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));me(cx(2.5,.1,1.5),'#c08a55',-.35,.09,.55-.35,{R:[0,.18,0]});me(g,'#ffffff',-.35,.5,.2,{s:.66,vc:1,r:.8,R:[0,.18,0]})}
// leite
{me(lat([[0,0],[.36,0],[.4,.06],[.4,.85],[.34,1.05],[.2,1.25],[.19,1.4],[.23,1.44],[.23,1.5],[0,1.5]]),'#fbf8ef',1.25,.03,-1.0,{s:1.15,r:.18});me(new T.CylinderGeometry(.25,.25,.13,24),'#d9101b',1.25,1.76,-1.0,{s:1.1});me(new T.CylinderGeometry(.405,.405,.42,48,1,true),'#00853a',1.25,.58,-1.0,{s:1.16,r:.8})}
// queijo
{const g=new T.CylinderGeometry(.72,.72,.5,56,1,false,.5,5.2);me(g,'#efc45a',.1,.29,-1.55,{r:.55,d:1});const f=new T.PlaneGeometry(.72,.5);for(const a of[.5,5.7]){const m=me(f,'#fbe6a0',.1+Math.sin(a)*.36,.29,-1.55+Math.cos(a)*.36,{d:1,r:.7});m.rotation.y=a-Math.PI/2}}
// milho
const milho=(x,z,r,y)=>{const g=deforma(new T.CylinderGeometry(.2,.2,1.5,72,90,false),v=>{const a=Math.atan2(v.z,v.x),u=(v.y+.75)/1.5,k=(1-.55*Math.pow(u,3))*(1+.10*Math.abs(Math.sin(a*7))*Math.abs(Math.sin(u*46)));v.x*=k;v.z*=k});me(g,'#f4bf2a',x,.23+(y||0),z,{R:[Math.PI/2,0,r],r:.45});for(let i=0;i<3;i++)me(deforma(new T.SphereGeometry(1,14,8),v=>{v.y=v.y*.05+.3*v.z*v.z;v.z*=.35}),'#8aa845',x+Math.sin(r)*.62,.14+(y||0)+i*.05,z-Math.cos(r)*.62,{s:.62,R:[0,Math.PI/2-r+(i-1)*.35,0],d:1})};milho(1.95,.55,.5);milho(2.42,.42,.25);
// cuia de chimarrão
{const x=3.0,z=1.0,s=.62;me(new T.TorusGeometry(.42,.09,10,30),'#3a2116',x,.1,z,{s,R:[Math.PI/2,0,0]});me(lat([[0,0],[.3,.03],[.5,.25],[.56,.55],[.46,.85],[.4,1.05],[.5,1.3],[.52,1.36],[.45,1.36],[.4,1.2]]),'#5b3018',x,.08,z,{s,r:.32,d:1});me(new T.CylinderGeometry(.485,.4,.03,30),'#d0d3d0',x,.08+.85,z,{s,m:.9,r:.25});me(new T.SphereGeometry(.44,24,12,0,6.3,0,1.5),'#7f9a35',x,.08+.80,z,{s:[s,s*.5,s],r:1});const q=new T.CatmullRomCurve3([V(0,0,0),V(.12,.6,.05),V(.2,.95,.08),V(.42,1.15,.15)]);me(new T.TubeGeometry(q,24,.028,8),'#dfe2df',x+.02,.7,z,{m:.95,r:.2,s:.75})}
// uva
for(let i=0;i<46;i++){const u=i/46,a=i*2.4,r=.42*(1-u*.8)*Math.sqrt(rnd());me(new T.SphereGeometry(.115,16,12),i%3?'#3c1745':'#54205a',-3.0+u*.95+Math.cos(a)*r*.5,.15+Math.abs(Math.sin(a))*r*.65,-.1+Math.sin(a)*r+u*.35,{r:.3})}folha(-3.15,.35,-.15,.42,.4);
// alface
{const n=cel?16:24;for(let i=0;i<n;i++){const u=i/n,g=deforma(new T.SphereGeometry(1,22,14,0,6.3,0,1.25),v=>{const a=Math.atan2(v.z,v.x),e=Math.max(0,1-v.y);v.y=v.y*.35-.35+e*(.10*Math.sin(a*9+i)+.35)});const c=new T.Color('#4d8f2a').lerp(new T.Color('#c4db78'),u);me(g,c,-3.25+Math.cos(i*2.4)*.42*(1-u),.28+u*.32,-1.45+Math.sin(i*2.4)*.42*(1-u),{s:.52-.2*u,R:[Math.sin(i*2.4)*.85*(1-u),i,-Math.cos(i*2.4)*.85*(1-u)],d:1,r:.75})}}
C.add(new T.HemisphereLight('#ffe9cf','#5a3018',.62));const l=new T.DirectionalLight('#ffd9a0',2.5);l.position.set(-5,6.5,-3.2);l.castShadow=true;l.shadow.mapSize.set(cel?1024:2048,cel?1024:2048);Object.assign(l.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:20});l.shadow.bias=-.0006;l.shadow.normalBias=.02;l.shadow.radius=4;C.add(l);const l2=new T.DirectionalLight('#ffc890',.55);l2.position.set(4,4,6);C.add(l2);
C.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()})}
R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;

/* ---------- direção ---------- */
let w=0,h=0,ret=false;const mede=()=>{const r=$('#palco').getBoundingClientRect();w=Math.round(r.width);h=Math.round(r.height);ret=w/h<.95;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h};
mede();new ResizeObserver(mede).observe($('#palco'));
const alvo=V(0,0,0),t1=V(0,0,0),t2=V(0,0,0);
const desloca=k=>{if(!k){cam.clearViewOffset();return}const x=ret?0:-(k>1?.235:.17)*w,y=ret?.15*h:0;cam.setViewOffset(w,h,x,y,w,h)};
function quadro(p,t){
 let cena;R.toneMappingExposure=1;
 if(p<2){cena=A;uA.t.value=t;const e=mix(-.035,.15,ss(0,1.35,p));uA.dia.value=ss(.1,1.5,p);const ax=ret?.05:.24;uA.sol.value.set(ax,e,-1).normalize();
  const z=mix(44,14,p<1?ss(0,1,p)*.8:.8+.2*(p-1)*1)-ss(1,2,p)*16,x=mix(0,-.0,p),b=alt(0,z);let y=b+mix(3.1,1.15,ss(.35,1.15,p));const sobe=ss(1.62,2,p);y+=sobe*26;
  cam.fov=ret?64:48;cam.position.set(x,y,z);alvo.set(ax*20*(1-sobe*.5),y+mix(ret?1.2:2.2,ret?-1.5:-.6,ss(.4,1.2,p))-sobe*26,z-50);desloca(0)}
 else if(p<4){cena=B;const q=p-2;for(let i=0;i<nc;i++){luz[i]=ss(.12+i*.028,.3+i*.028,q);uB.cid.value[i].w=luz[i];nos[i].scale.setScalar(Math.max(.001,luz[i]*(1+.12*Math.sin(t*2+i))*(1-ss(1.05,1.3,q)*.8)))}
  arcos.forEach((o,i)=>{const k=ss(.28+i*.018,.48+i*.018,q);o.geometry.setDrawRange(0,Math.floor(o.userData.n*k/30)*30);o.material.opacity=1-ss(1.02,1.28,q);o.visible=k>0&&q<1.28});
  const v=ss(1,1.38,q),u=cl(.05+ss(.95,2.05,q)*.9);rota.getPointAt(u,t1);rota.getTangentAt(u,t2);cam3.position.copy(t1);cam3.rotation.y=Math.atan2(t2.x,t2.z);cam3.visible=q>.95;
  uB.cam_.value.set(t1.x+t2.x*.2,t1.z+t2.z*.2,0,ss(.98,1.15,q));uB.dir.value.set(t2.x,t2.z).normalize();uB.perto.value=v;
  const g=ss(0,.95,q),D=ret?1.58:1;cam.fov=mix(ret?52:42,ret?46:38,v);
  cam.position.set(mix(mix(-3,.6,g),t1.x-1.05,v),mix(mix(27,16.5,g)*D,t1.y+.95,v),mix(mix(9,15.5,g)*D,t1.z+1.75,v));
  alvo.set(mix(0,t1.x,v),mix(0,t1.y+.05,v),mix(mix(0,.5,g),t1.z-.05,v));desloca(1)}
 else{cena=C;const q=p-4,g=ss(-.1,.8,q);cam.fov=ret?50:40;const D=ret?1.62:1;cam.position.set(mix(1.8,.2,g)+Math.sin(t*.15)*.08,mix(7.6,4.9,g)*D,mix(3,6.6,g)*D);alvo.set(0,.2,mix(-.2,-.15,g));desloca(2);R.toneMappingExposure=1.02}
 cam.near=p>=2&&p<4?.05:.1;cam.lookAt(alvo);cam.updateProjectionMatrix();cam.updateMatrixWorld();R.render(cena,cam);
 // véu entre cenários
 const f1=1-ss(0,.14,Math.abs(p-2)),f2=1-ss(0,.12,Math.abs(p-4));veu.style.opacity=Math.max(f1,f2);veu.style.background=f1>f2?'#f3c48a':'#1c0f08';
 // nomes das cidades
 const vis=p>2&&p<3.2?1-ss(2.95,3.15,p):0;tags.forEach((s,i)=>{if(!CID[i][4]||(ret&&(i===5||i===7)))return;const o=vis*luz[i];s.style.opacity=o;if(o>0){t1.copy(pos[i]).project(cam);const x=(t1.x*.5+.5)*w,y=(-t1.y*.5+.5)*h;s.style.transform=`translate(${Math.min(x+11,w-s.offsetWidth-6)}px,${y-24}px)`}});
 cenas.forEach((c,i)=>{const e=i?ss(i+.16,i+.32,p):1,s=i<4?1-ss(i+.80,i+.94,p):1,o=Math.min(e,s);c.style.opacity=o;c.style.visibility=o>.01?'visible':'hidden'});
 caps.forEach((b,i)=>{b.firstElementChild.nextElementSibling.style.setProperty('--f',cl(p-i));b.classList.toggle('on',Math.min(4,Math.floor(p))===i);b.toggleAttribute('aria-current',Math.min(4,Math.floor(p))===i)});
}
const tr=$('#trilho');tr.innerHTML=NOMES.map(n=>`<button class="c" aria-label="Ir para ${n}"><span>${n}</span><i></i></button>`).join('')+'<button id="play">Assistir</button>';
const caps=[...tr.querySelectorAll('.c')],bp=$('#play');
const curso=()=>filme.offsetHeight-innerHeight,topoF=()=>filme.getBoundingClientRect().top+scrollY;
let toca=false,ult=0,atual=0,pos_=0;
const para=()=>{toca=false;bp.textContent='Assistir'};
caps.forEach((b,i)=>b.onclick=()=>{para();scrollTo({top:topoF()+curso()*(i+(i?.5:0))/N,behavior:calmo?'auto':'smooth'})});
bp.onclick=()=>{if(toca)return para();toca=true;bp.textContent='Pausar';pos_=scrollY;if(pos_>topoF()+curso()*.97){pos_=topoF();scrollTo(0,pos_)}};
if(calmo)bp.hidden=true;
for(const e of['wheel','touchstart','keydown'])addEventListener(e,x=>{if(toca&&!bp.contains(x.target))para()},{passive:true});
const alvoP=()=>{let p=cl((scrollY-topoF())/curso())*N;if(calmo)p=p>=4.99?4.6:Math.floor(p)+.55;return Math.min(p,4.999)};
let lentos=0;
function laco(ms){requestAnimationFrame(laco);const dt=Math.min(.1,(ms-ult)/1000);ult=ms;
 if(toca){pos_+=curso()/36*dt;scrollTo(0,pos_);if(pos_>=topoF()+curso()*.995)para()}
 const r=filme.getBoundingClientRect();if(r.bottom<0||document.hidden||window.__parado)return;
 const a=alvoP();atual=calmo?a:atual+(a-atual)*(1-Math.exp(-dt*7));quadro(atual,calmo?0:ms/1000);
 // celular lento: baixa a resolução em vez de travar
 if(dt>.034&&dt<.1)lentos++;else lentos=Math.max(0,lentos-.5);if(lentos>40&&dpr>.8){dpr*=.8;lentos=0;mede()}}
window.__quadro=quadro;atual=alvoP();quadro(atual,0);requestAnimationFrame(laco);
}
}
