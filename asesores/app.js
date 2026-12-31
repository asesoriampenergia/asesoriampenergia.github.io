'use strict';
const $=i=>document.getElementById(i), enc=new TextEncoder(), dec=new TextDecoder();
const un=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const GR=['Bares y restaurantes','Panaderías y heladerías','Alimentación y supermercados','Hoteles y alojamientos','Gimnasios y piscinas','Peluquería y estética','Lavanderías','Talleres y automoción','Gasolineras','Industria y fábricas','Naves, almacenes y mayoristas','Agro y bodegas','Clínicas y farmacias','Residencias y hospitales','Colegios y academias','Ocio y eventos','Tiendas y comercio'];
const CO=['','Bajo','Medio','Alto','Muy alto'], COL=['','#6b7f8e','#2b7bbb','#d97706','#b91c3c'];
const ES=['Sin visitar','Visitado','Volver','Interesado','Cliente','Descartado'];
const KEY='mp-asesores';
let me,user,D,F=[],notes={},map,layer,sc,canvas,here=null,hereDot,sel=null;
const gs=new Set(), cs=new Set();

/* ---------- Acceso: la contraseña descifra las claves de las provincias; no hay nada legible sin ella ---------- */
async function idOf(u){const h=await crypto.subtle.digest('SHA-256',enc.encode('mp-asesores:'+u));return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24)}
async function table(){const r=await fetch('acceso.json',{cache:'no-store'});if(!r.ok)throw Error('red');return (await r.json()).u}
async function login(u,p){
  const id=await idOf(u), e=(await table())[id];
  const salt=e?un(e.s):new Uint8Array(16);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['decrypt']);
  if(!e)return null;
  try{return {id,u,t:e.i,...JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(e.i),additionalData:enc.encode(id)},k,un(e.c))))}}catch{return null}
}
$('f').addEventListener('submit',async ev=>{
  ev.preventDefault();$('err').textContent='';$('go').disabled=true;$('go').textContent='Entrando…';
  try{
    const s=await login($('u').value.trim().toLowerCase(),$('p').value.trim());
    if(!s)$('err').textContent='El usuario o la contraseña no son correctos.';
    else{($('rec').checked?localStorage:sessionStorage).setItem(KEY,JSON.stringify(s));$('p').value='';start(s)}
  }catch{$('err').textContent='No se ha podido conectar. Revisa tu conexión y vuelve a intentarlo.'}
  $('go').disabled=false;$('go').textContent='Entrar';
});
function out(){localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);location.reload()}
$('out').onclick=out;
(async()=>{
  let s;try{s=JSON.parse(localStorage.getItem(KEY)||sessionStorage.getItem(KEY))}catch{}
  if(!s)return;
  try{const e=(await table())[s.id];if(!e||e.i!==s.t)return out()}catch{} // baja o contraseña cambiada: fuera
  start(s);
})();

/* ---------- Mapa ---------- */
function start(s){
  me=s;user='mp-notas:'+s.u;try{notes=JSON.parse(localStorage.getItem(user))||{}}catch{}
  $('login').hidden=true;$('app').hidden=false;$('who').textContent=s.n;
  map=L.map('map',{zoomControl:false,preferCanvas:true,maxZoom:19}).setView([40,-4],6);
  L.control.zoom({position:'bottomleft'}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Negocios: <a href="https://overturemaps.org">Overture Maps</a>'}).addTo(map);
  canvas=L.canvas({padding:.3,tolerance:8});layer=L.layerGroup().addTo(map);
  map.on('moveend',draw);
  const ps=Object.keys(s.p).sort((a,b)=>a.localeCompare(b,'es'));
  fill($('prov'),ps.map(p=>[p,p]));
  const last=localStorage.getItem(user+':prov');$('prov').value=ps.includes(last)?last:ps.includes('Badajoz')?'Badajoz':ps[0];
  fill($('est'),[['','Todos'],...ES.map((e,i)=>[i,e])]);
  CO.forEach((c,i)=>i&&chip($('cons'),c,cs,i,COL[i]));
  GR.forEach((g,i)=>chip($('grp'),g,gs,i));
  loadProv();
}
function fill(el,o){el.replaceChildren(...o.map(([v,t])=>new Option(t,v)))}
function chip(box,t,set,v,col){
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');
  if(col)b.append(dot(col));b.append(t);
  b.onclick=()=>{set.has(v)?set.delete(v):set.add(v);b.setAttribute('aria-pressed',set.has(v));apply()};box.append(b);
}
function dot(c){const d=document.createElement('i');d.className='dot';d.style.background=c;return d}
$('all').onclick=()=>{gs.clear();document.querySelectorAll('#grp button').forEach(b=>b.setAttribute('aria-pressed','false'));apply()};
let turn=0;
async function loadProv(){
  const n=$('prov').value,p=me.p[n],my=++turn;closeCard();$('load').hidden=false;$('load').textContent='Cargando negocios…';
  try{
    const r=await fetch('datos/'+p.f+'.bin');if(!r.ok)throw Error();
    const b=new Uint8Array(await r.arrayBuffer());
    const k=await crypto.subtle.importKey('raw',un(p.k),'AES-GCM',false,['decrypt']);
    const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc.encode(p.f)},k,b.slice(12));
    const c=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    if(my!==turn)return;
    D=c[0].map((id,i)=>({id,n:c[1][i],g:c[2][i],t:c[3][i],c:c[4][i],x:c[5][i],y:c[6][i],a:c[7][i],m:c[8][i],cp:c[9][i],tel:c[10][i],w:c[11][i],cad:c[12][i]}));
    for(const d of D)d.s=norm(d.n+' '+d.t+' '+GR[d.g]+' '+d.a);
    const mc={};D.forEach(d=>mc[d.m]=(mc[d.m]||0)+1);
    fill($('muni'),[['','Todos'],...Object.keys(mc).sort((a,b)=>a.localeCompare(b,'es')).map(m=>[m,m])]);
    localStorage.setItem(user+':prov',n);
    map.fitBounds([[p.b[0],p.b[1]],[p.b[2],p.b[3]]]);apply();$('load').hidden=true;
  }catch{if(my===turn)$('load').textContent='No se han podido cargar los negocios. Recarga la página.'}
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const st=d=>notes[d.id]?.e||0;
function apply(){
  if(!D)return;
  const m=$('muni').value,q=norm($('q').value).split(/\s+/).filter(Boolean),e=$('est').value,t=$('tel').checked,cad=$('cad').checked;
  F=D.filter(d=>(!m||d.m===m)&&(!gs.size||gs.has(d.g))&&(!cs.size||cs.has(d.c))&&(!t||d.tel)&&(cad||!d.cad)&&(e===''?st(d)!==5:st(d)===+e)&&q.every(w=>d.s.includes(w)));
  sc=new Supercluster({radius:64,maxZoom:15,minPoints:4}).load(F.map((d,i)=>({type:'Feature',properties:{i},geometry:{type:'Point',coordinates:[d.x,d.y]}})));
  draw();
}
function draw(){
  if(!sc)return;layer.clearLayers();
  const b=map.getBounds().pad(.1),z=Math.round(map.getZoom());
  for(const f of sc.getClusters([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],z)){
    const [x,y]=f.geometry.coordinates,p=f.properties;
    if(p.cluster){const n=p.point_count,s=n<50?34:n<500?42:n<5000?50:58;
      L.marker([y,x],{icon:L.divIcon({className:'cl',html:n<1000?''+n:(n/1000).toFixed(n<1e4?1:0).replace('.',',')+' mil',iconSize:[s,s]}),title:n+' negocios',keyboard:false}).on('click',()=>map.setView([y,x],Math.min(18,sc.getClusterExpansionZoom(p.cluster_id)))).addTo(layer);
    }else{const d=F[p.i],e=st(d);
      L.circleMarker([y,x],{renderer:canvas,radius:sel===d?11:8,weight:sel===d||e?3.5:2,color:sel===d?'#0A273E':e?'#84B334':'#fff',fillColor:COL[d.c],fillOpacity:1}).bindTooltip(document.createTextNode(d.n).textContent.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))).on('click',()=>open(d)).addTo(layer);}
  }
  list();
}
const nf=n=>n.toLocaleString('es-ES',{useGrouping:'always'});
function list(){
  const b=map.getBounds(),c=here||map.getCenter(),kx=Math.cos(c.lat*Math.PI/180),v=[];
  for(const d of F)if(b.contains([d.y,d.x])){d.d=Math.hypot((d.x-c.lng)*kx,d.y-c.lat)*111.2;v.push(d)}
  v.sort(here?(a,b)=>a.d-b.d:(a,b)=>b.c-a.c||a.d-b.d);
  $('count').textContent=v.length?`${nf(v.length)} negocios en esta vista`+(v.length>100?'. Se listan 100, acerca el mapa para ver más.':''):'No hay negocios con estos filtros en esta vista. Aleja el mapa o quita algún filtro.';
  $('list').replaceChildren(...v.slice(0,100).map(d=>{
    const li=document.createElement('li'),bt=document.createElement('button'),n=document.createElement('b'),s=document.createElement('small');
    n.textContent=d.n;s.textContent=[d.t||GR[d.g],d.m,here&&(d.d<1?Math.round(d.d*1000)+' m':d.d.toFixed(1).replace('.',',')+' km'),st(d)&&ES[st(d)]].filter(Boolean).join(' · ');
    bt.append(dot(COL[d.c]),n,s);bt.onclick=()=>{view('map');map.setView([d.y,d.x],Math.max(17,map.getZoom()));open(d)};li.append(bt);return li}));
}
/* ---------- Ficha ---------- */
function el(t,p,...k){const e=Object.assign(document.createElement(t),p);e.append(...k);return e}
function open(d){
  sel=d;const c=$('card'),q=encodeURIComponent(`${d.n} ${d.a} ${d.m}`),nt=notes[d.id]||{};
  const ext={target:'_blank',rel:'noopener noreferrer'},act=el('div',{className:'act'});
  if(d.tel)act.append(el('a',{className:'m',href:'tel:+34'+d.tel},'Llamar'));
  act.append(el('a',{href:`https://www.google.com/maps/dir/?api=1&destination=${d.y},${d.x}`,...ext},'Cómo llegar'),el('a',{href:'https://www.google.com/maps/search/?api=1&query='+q,...ext},'Ver en Google'));
  const se=el('select',{id:'ce'});fill(se,ES.map((e,i)=>[i,e]));se.value=nt.e||0;
  const ta=el('textarea',{id:'cn',placeholder:'Persona de contacto, cuándo volver…',value:nt.t||''});
  const wa=el('a',{className:'wa',...ext},'Pasar a Mario por WhatsApp');
  const up=()=>{
    if(+se.value||ta.value.trim())notes[d.id]={e:+se.value,t:ta.value.trim()};else delete notes[d.id];
    localStorage.setItem(user,JSON.stringify(notes));
    wa.href='https://wa.me/34611829661?text='+encodeURIComponent(`Hola Mario, soy ${me.n}.\n${d.n} (${d.t||GR[d.g]})\n${[d.a,d.m].filter(Boolean).join(', ')}${d.tel?'\nTel. '+d.tel:''}\nEstado: ${ES[+se.value]}${ta.value.trim()?'\nNota: '+ta.value.trim():''}`)};
  up();se.onchange=()=>{up();apply()};ta.oninput=up;
  c.replaceChildren(el('button',{className:'x',ariaLabel:'Cerrar',onclick:closeCard},'×'),el('h2',{},d.n),el('p',{},d.t||GR[d.g]),
    el('p',{},[d.a,d.cp,d.m].filter(Boolean).join(', ')),el('p',{className:'c'},dot(COL[d.c]),'Consumo esperado: '+CO[d.c].toLowerCase()),
    ...(d.tel?[el('p',{},'Tel. '+String(d.tel).replace(/(\d{3})(?=\d)/g,'$1 '))]:[]),
    ...(d.w?[el('p',{},el('a',{href:'https://'+d.w,...ext},d.w))]:[]),act,
    ...(d.tel?[el('p',{className:'mini'},'La ley prohíbe llamar en frío para vender luz a personas físicas. Si es autónomo o no lo sabes, ve en persona.')]:[]),
    el('label',{htmlFor:'ce'},'Mi seguimiento'),se,el('label',{htmlFor:'cn'},'Notas (se guardan solo en este dispositivo)'),ta,wa);
  c.hidden=false;c.scrollTop=0;draw();
}
function closeCard(){sel=null;$('card').hidden=true;draw()}
/* ---------- Controles ---------- */
$('prov').onchange=()=>{here=null;hereDot&&hereDot.remove();loadProv()};
$('muni').onchange=()=>{apply();if(F.length&&$('muni').value)map.fitBounds(F.map(d=>[d.y,d.x]),{maxZoom:16,padding:[20,20]});else if(!$('muni').value){const b=me.p[$('prov').value].b;map.fitBounds([[b[0],b[1]],[b[2],b[3]]])}};
let tq;$('q').oninput=()=>{clearTimeout(tq);tq=setTimeout(apply,250)};
['est','tel','cad'].forEach(i=>$(i).onchange=apply);
$('near').onclick=()=>{
  if(here){here=null;hereDot.remove();$('near').textContent='Cerca de mí';return draw()}
  $('near').textContent='Buscando…';
  navigator.geolocation?.getCurrentPosition(p=>{here=L.latLng(p.coords.latitude,p.coords.longitude);hereDot=L.circleMarker(here,{radius:9,weight:4,color:'#fff',fillColor:'#1a73e8',fillOpacity:1}).bindTooltip('Estás aquí').addTo(map);$('near').textContent='Quitar mi posición';map.setView(here,16)},
  ()=>{$('near').textContent='Activa la ubicación y prueba otra vez'},{enableHighAccuracy:true,timeout:12000});
};
function view(v){$('app').dataset.v=v;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));if(v==='map')map.invalidateSize()}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>view(b.dataset.v));
