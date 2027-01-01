'use strict';
const $=i=>document.getElementById(i), enc=new TextEncoder(), dec=new TextDecoder();
const un=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const GR=['Bares y restaurantes','Panaderías y heladerías','Alimentación y supermercados','Hoteles y alojamientos','Gimnasios y piscinas','Peluquería y estética','Lavanderías','Talleres y automoción','Gasolineras','Industria y fábricas','Naves, almacenes y mayoristas','Agro y bodegas','Clínicas y farmacias','Residencias y hospitales','Colegios y academias','Ocio y eventos','Tiendas y comercio'];
// El color indica el seguimiento. El consumo se ve en el tamaño y en lo oscuro del punto, siempre en gris azulado.
const CO=['','Bajo','Medio','Alto','Muy alto'], COL=['','#a5b4c0','#7389a0','#44607a','#0A273E'], RA=[0,5.5,7,8.5,10];
const ES=['Sin contactar','Contactado','Volver a contactar','Interesado','Cliente','Descartado','Lo lleva otro asesor'];
const EC=['','#1668c7','#f0a000','#8b3fd9','#15803d','#c81e3a','#5b5148'], EI=['','✓','↻','★','€','×','•'];
const KEY='mp-asesores';
let me,user,D,F=[],map,layer,sc,canvas,here=null,hereDot,sel=null;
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
function out(){if(window.CRM&&CRM.pendientes()&&!confirm('Hay cambios sin guardar en el CRM porque no hay conexión. Se enviarán cuando vuelvas a entrar en este dispositivo. ¿Salir?'))return;localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);location.reload()}
$('out').onclick=out;
(async()=>{
  let s;try{s=JSON.parse(localStorage.getItem(KEY)||sessionStorage.getItem(KEY))}catch{}
  if(!s)return;
  try{const e=(await table())[s.id];if(!e||e.i!==s.t)return out()}catch{} // baja o contraseña cambiada: fuera
  start(s);
})();

/* ---------- Mapa ---------- */
function start(s){
  me=s;user='mp-notas:'+s.u;CRM.start(s)
  $('login').hidden=true;$('app').hidden=false;$('who').textContent=s.n;
  map=L.map('map',{zoomControl:false,preferCanvas:true,maxZoom:19}).setView([40,-4],6);
  L.control.zoom({position:'bottomleft'}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Negocios: <a href="https://overturemaps.org">Overture Maps</a>'}).addTo(map);
  canvas=L.canvas({padding:.3,tolerance:8});layer=L.layerGroup().addTo(map);
  map.on('moveend',draw);
  const ps=Object.keys(s.p).sort((a,b)=>a.localeCompare(b,'es'));
  fill($('prov'),ps.map(p=>[p,p]));
  const last=localStorage.getItem(user+':prov');$('prov').value=ps.includes(last)?last:ps.includes('Badajoz')?'Badajoz':ps[0];
  fill($('est'),[['','Todos'],['c','Ya contactados'],...ES.map((e,i)=>[i,e])]);if(innerWidth<821)$('ley').open=false;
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
/* Desde el CRM: abre la provincia si hace falta y enseña la ficha */
async function irA(id,prov){
  if(!me.p[prov])return;view('map');
  if($('prov').value!==prov||!D){$('prov').value=prov;await loadProv()}
  ['q','muni','est'].forEach(i=>$(i).value='');gs.clear();cs.clear();document.querySelectorAll('.chips button[aria-pressed=true]').forEach(b=>b.closest('#filters')&&b.setAttribute('aria-pressed','false'));$('tel').checked=false;$('cad').checked=true;apply();
  const d=D.find(x=>x.id===id);if(d){map.setView([d.y,d.x],17);open(d)}
}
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
    CRM.adopt(D,n);map.fitBounds([[p.b[0],p.b[1]],[p.b[2],p.b[3]]]);apply();$('load').hidden=true;
  }catch{if(my===turn)$('load').textContent='No se han podido cargar los negocios. Recarga la página.'}
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const st=d=>CRM.estado(d.id);
function apply(){
  if(!D)return;
  const m=$('muni').value,q=norm($('q').value).split(/\s+/).filter(Boolean),e=$('est').value,t=$('tel').checked,cad=$('cad').checked;
  F=D.filter(d=>(!m||d.m===m)&&(!gs.size||gs.has(d.g))&&(!cs.size||cs.has(d.c))&&(!t||d.tel)&&(cad||!d.cad)&&(e===''||(e==='c'?st(d)>0:st(d)===+e))&&q.every(w=>d.s.includes(w)));
  sc=new Supercluster({radius:64,maxZoom:15,minPoints:4}).load(F.flatMap((d,i)=>st(d)?[]:[{type:'Feature',properties:{i},geometry:{type:'Point',coordinates:[d.x,d.y]}}]));
  legend();draw();
}
function draw(){
  if(!sc)return;layer.clearLayers();
  const b=map.getBounds().pad(.1),z=Math.round(map.getZoom());
  for(const f of sc.getClusters([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],z)){
    const [x,y]=f.geometry.coordinates,p=f.properties;
    if(p.cluster){const n=p.point_count,s=n<50?34:n<500?42:n<5000?50:58;
      L.marker([y,x],{icon:L.divIcon({className:'cl',html:n<1000?''+n:(n/1000).toFixed(n<1e4?1:0).replace('.',',')+' mil',iconSize:[s,s]}),title:n+' negocios',keyboard:false}).on('click',()=>map.setView([y,x],Math.min(18,sc.getClusterExpansionZoom(p.cluster_id)))).addTo(layer);
    }else{const d=F[p.i];
      L.circleMarker([y,x],{renderer:canvas,radius:RA[d.c]+(sel===d?3:0),weight:sel===d?3.5:2,color:sel===d?'#84B334':'#fff',fillColor:COL[d.c],fillOpacity:1}).bindTooltip(esc(d.n)).on('click',()=>open(d)).addTo(layer);}
  }
  // Los ya contactados nunca se agrupan: se ven siempre, con el color de su seguimiento
  for(const d of F){const e=st(d);if(e&&b.contains([d.y,d.x]))
    L.marker([d.y,d.x],{icon:L.divIcon({className:'pin'+(sel===d?' sel':''),html:`<i style="background:${EC[e]}">${EI[e]}</i>`,iconSize:[28,28]}),zIndexOffset:1000,alt:d.n+', '+ES[e]}).bindTooltip(esc(d.n)+' · '+ES[e]).on('click',()=>open(d)).addTo(layer)}
  list();
}
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const nf=n=>n.toLocaleString('es-ES',{useGrouping:'always'});
function list(){
  const b=map.getBounds(),c=here||map.getCenter(),kx=Math.cos(c.lat*Math.PI/180),v=[];
  for(const d of F)if(b.contains([d.y,d.x])){d.d=Math.hypot((d.x-c.lng)*kx,d.y-c.lat)*111.2;v.push(d)}
  v.sort(here?(a,b)=>a.d-b.d:(a,b)=>b.c-a.c||a.d-b.d);
  $('count').textContent=v.length?`${nf(v.length)} negocios en esta vista`+(v.length>100?'. Se listan 100, acerca el mapa para ver más.':''):'No hay negocios con estos filtros en esta vista. Aleja el mapa o quita algún filtro.';
  $('list').replaceChildren(...v.slice(0,100).map(d=>{
    const li=document.createElement('li'),bt=document.createElement('button'),n=document.createElement('b'),s=document.createElement('small');
    n.textContent=d.n;s.textContent=[d.t||GR[d.g],d.m,here&&(d.d<1?Math.round(d.d*1000)+' m':d.d.toFixed(1).replace('.',',')+' km'),st(d)&&ES[st(d)]].filter(Boolean).join(' · ');
    bt.append(dot(st(d)?EC[st(d)]:COL[d.c]),n,s);bt.onclick=()=>{view('map');map.setView([d.y,d.x],Math.max(17,map.getZoom()));open(d)};li.append(bt);return li}));
}
function legend(){
  const n=Array(ES.length).fill(0);for(const d of D)n[st(d)]++;
  const row=(m,t,c)=>el('p',{},m,el('span',{},t),...(c==null?[]:[el('b',{},nf(c))]));
  const pt=c=>{const i=dot(COL[c]);i.style.width=i.style.height=RA[c]*2+'px';return el('span',{className:'lp'},i)};
  const pin=e=>{const i=el('i',{},EI[e]);i.style.background=EC[e];return el('span',{className:'pin lp'},i)};
  $('leyc').replaceChildren(el('h3',{},'Seguimiento'),...ES.slice(1,me.a?6:7).map((t,i)=>row(pin(i+1),t,n[i+1])),el('h3',{},'Sin contactar, por consumo'),...[4,3,2,1].map(c=>row(pt(c),CO[c])));
}
/* ---------- Ficha ---------- */
function el(t,p,...k){const e=Object.assign(document.createElement(t),p);e.append(...k);return e}
function open(d){
  if(sel&&sel!==d)CRM.flush();
  sel=d;const c=$('card'),q=encodeURIComponent(`${d.n} ${d.a} ${d.m}`),nt=CRM.get(d.id)||{},otro=st(d)===6;
  const ext={target:'_blank',rel:'noopener noreferrer'},act=el('div',{className:'act'});
  if(d.tel)act.append(el('a',{className:'m',href:'tel:+34'+d.tel},'Llamar'));
  act.append(el('a',{href:`https://www.google.com/maps/dir/?api=1&destination=${d.y},${d.x}`,...ext},'Cómo llegar'),el('a',{href:'https://www.google.com/maps/search/?api=1&query='+q,...ext},'Ver en Google'));
  const pie=[];
  if(otro)pie.push(el('p',{className:'c'},dot(EC[6]),'Ya lo lleva otro asesor'),el('p',{className:'mini'},'Para no pisaros, este negocio no se puede editar. Si crees que es un error, díselo a Mario.'));
  else{
    const se=el('select',{id:'ce'});fill(se,ES.slice(0,6).map((e,i)=>[i,e]));se.value=nt.e||0;
    const ta=el('textarea',{id:'cn',maxLength:1000,placeholder:'Qué te han dicho, cuándo volver…',value:nt.t||''});
    const px=el('input',{id:'cp',type:'date',value:nt.px||''});
    const wa=el('a',{className:'wa',...ext},'Avisar a Mario por WhatsApp');
    const wh=()=>{wa.href='https://wa.me/34611829661?text='+encodeURIComponent(`Hola Mario, soy ${me.n}.\n${d.n} (${d.t||GR[d.g]})\n${[d.a,d.m].filter(Boolean).join(', ')}${d.tel?'\nTel. '+d.tel:''}\nSeguimiento: ${ES[+se.value]}${ta.value.trim()?'\nNota: '+ta.value.trim():''}`)};
    const mas=el('button',{type:'button',className:'mas',hidden:!CRM.get(d.id),onclick:()=>CRM.ficha(d.id)},'Abrir la ficha en el CRM');
    const up=(c,espera)=>{const antes=st(d);if(!+se.value&&(ta.value.trim()||px.value))se.value=1; // una nota o una cita ya cuentan como contacto
      CRM.set(d.id,{e:+se.value,...c},espera,CRM.base(d,$('prov').value));mas.hidden=false;wh();if(st(d)!==antes)apply()};
    wh();
    se.onchange=()=>up({},0);ta.oninput=()=>up({t:ta.value.trim()},1500);px.onchange=()=>up({px:px.value},0);ta.onblur=()=>CRM.flush();
    pie.push(el('label',{htmlFor:'ce'},'Seguimiento'),se,el('label',{htmlFor:'cp'},'Próxima acción'),px,el('label',{htmlFor:'cn'},'Notas'),ta,el('p',{id:'cs',className:'mini',role:'status'}),mas);
    if(me.a&&nt.w&&!nt.m)pie.push(el('p',{className:'mini'},'Lo lleva '+nt.w));
    if(!me.a)pie.push(wa);
  }
  c.replaceChildren(el('button',{className:'x',ariaLabel:'Cerrar',onclick:closeCard},'×'),el('h2',{},d.n),el('p',{},d.t||GR[d.g]),
    el('p',{},[d.a,d.cp,d.m].filter(Boolean).join(', ')),el('p',{className:'c'},dot(COL[d.c]),'Consumo esperado: '+CO[d.c].toLowerCase()),
    ...(d.tel?[el('p',{},'Tel. '+String(d.tel).replace(/(\d{3})(?=\d)/g,'$1 '))]:[]),
    ...(d.w?[el('p',{},el('a',{href:'https://'+d.w,...ext},d.w))]:[]),act,
    ...(d.tel?[el('p',{className:'mini'},'La ley prohíbe llamar en frío para vender luz a personas físicas. Si es autónomo o no lo sabes, ve en persona.')]:[]),...pie);
  c.hidden=false;c.scrollTop=0;CRM.pinta();draw();
}
function closeCard(){CRM.flush();sel=null;$('card').hidden=true;draw()}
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
function view(v){$('app').dataset.v=v;$('crm').hidden=v!=='crm';if(v==='crm'){closeCard();CRM.pintaCRM();CRM.sync()}document.querySelectorAll('#modo button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='crm')===(v==='crm')));document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));if(v==='map')map.invalidateSize()}
document.querySelectorAll('#tabs button,#modo button').forEach(b=>b.onclick=()=>view(b.dataset.v));
