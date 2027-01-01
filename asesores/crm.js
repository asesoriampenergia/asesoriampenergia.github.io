'use strict';
/* CRM: cada cambio se guarda solo en la hoja central. Sin conexión queda en cola en el dispositivo y se envía después. */
const CRM=(()=>{
  const $=i=>document.getElementById(i);
  let me,K,Q={},R=new Map(),O=new Set(),L={},tm,busy=false,last='',filtro=0,sinAcceso=false,sec='resumen',fid=null;
  const leer=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
  const guardar=()=>localStorage.setItem(K+':cola',JSON.stringify(Q));
  const on=()=>!!me.h;
  async function api(o){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);
    try{const r=await fetch(me.h,{method:'POST',body:JSON.stringify({t:me.k,...o}),signal:c.signal});return await r.json()}finally{clearTimeout(t)}
  }
  const CA=['id','e','t','w','f','m','n','tp','mu','p','a','tel','f1','pe','em','px','co'];
  const fila=a=>Object.fromEntries(CA.map((c,i)=>[c,a[i]]));
  function start(s){
    me=s;K='mp-notas:'+s.u;Q=leer(K+':cola');L=leer(K);
    const c=leer(K+':copia');(c.r||[]).forEach(a=>R.set(a[0],fila(a)));O=new Set(c.o||[]);
    $('crmt').textContent=s.a?'CRM de todos los asesores':'Mi CRM';
    document.querySelectorAll('#modo [data-v=crm]').forEach(b=>b.textContent=s.a?'CRM':'Mi CRM');
    if(s.s){$('hoja').href=s.s;$('hoja').hidden=false}
    if(!on())return;
    sync();setInterval(()=>document.visibilityState==='visible'&&sync(),120000);
    addEventListener('online',sync);document.addEventListener('visibilitychange',()=>document.visibilityState==='hidden'?flush():sync());
  }
  const base=(d,p)=>({n:d.n,tp:d.t||GR[d.g],mu:d.m,p,a:d.a,tel:d.tel?String(d.tel):''});
  const nuevo=(id,b)=>({id,e:0,t:'',w:me.n,m:1,f1:Date.now(),pe:'',em:'',px:'',co:'',...b});
  /* Notas antiguas, guardadas solo en este dispositivo: pasan al CRM al abrir su provincia */
  function adopt(D,p){
    if(!on()||!Object.keys(L).length)return;
    for(const d of D){const v=L[d.id];if(v&&(v.e||v.t)&&!R.has(d.id)&&!O.has(d.id)&&!Q[d.id])Q[d.id]={...nuevo(d.id,base(d,p)),e:v.e||1,t:v.t||'',f:Date.now()};if(v)delete L[d.id]}
    localStorage.setItem(K,JSON.stringify(L));guardar();flush();
  }
  const get=id=>Q[id]||R.get(id)||(L[id]&&{id,...L[id],m:1});
  const estado=id=>O.has(id)&&!Q[id]?6:get(id)?.e||0;
  /* c = campos cambiados. b = datos del negocio, para un contacto que aún no existe */
  function set(id,c,espera,b){
    if(!on()){L[id]={...L[id],...c};if(!L[id].e&&!L[id].t)delete L[id];localStorage.setItem(K,JSON.stringify(L));return pinta()}
    Q[id]={...(get(id)||nuevo(id,b)),...c,f:Date.now()};guardar();last='';pinta();clearTimeout(tm);tm=setTimeout(flush,espera);
  }
  async function flush(){
    clearTimeout(tm);if(!on()||busy)return;busy=true;let mal=false,algo=false;
    for(const id of Object.keys(Q)){
      const q=Q[id];pinta('Guardando…');
      try{
        const r=await api({a:'guarda',id,e:q.e,n:q.t,p:q.p,i:{n:q.n,t:q.tp,m:q.mu,a:q.a},d:{pe:q.pe,tel:q.tel,em:q.em,px:q.px,co:q.co}});
        if(r.ok){R.set(id,fila(r.r));last='Guardado a las '+hora();sinAcceso=false;algo=true}
        else if(r.x==='otro'){O.add(id);last='Este negocio ya lo lleva otro asesor. Tu cambio no se ha guardado.'}
        else{sinAcceso=r.x==='acceso'||r.x==='provincia';mal=true;break} // se conserva en la cola
        if(Q[id]===q)delete Q[id]; // si se ha seguido escribiendo, queda la versión nueva
        guardar();copia();
        if(r.x==='otro'){if(D)apply();if(sel&&sel.id===id)open(sel)}
      }catch{mal=true;break}
    }
    busy=false;pinta();
    if(mal)tm=setTimeout(flush,30000);else if(Object.keys(Q).length)tm=setTimeout(flush,800);
    if(!$('crm').hidden)pintaCRM();
    if(algo&&fid)historial(fid);
  }
  const hora=()=>new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  let bruto='';
  async function sync(){
    if(!on())return;if(Object.keys(Q).length)await flush();
    try{
      const r=await api({a:'lista'});
      if(!r.ok){sinAcceso=r.x==='acceso';$('sync').textContent=sinAcceso?'Tu acceso al CRM no está activo. Díselo a Mario.':'El CRM no responde. Se ve la última copia.';return pinta()}
      sinAcceso=false;const t=JSON.stringify([r.r,r.o]);
      if(t!==bruto){bruto=t;R=new Map(r.r.map(a=>[a[0],fila(a)]));O=new Set(r.o);copia();if(D)apply();if(!$('crm').hidden)pintaCRM()}
      $('sync').textContent='Actualizado a las '+hora();
    }catch{$('sync').textContent='Sin conexión. Se ve la última copia.'}
  }
  function copia(){try{localStorage.setItem(K+':copia',JSON.stringify({r:[...R.values()].map(x=>CA.map(c=>x[c])),o:[...O]}))}catch{}}
  function pinta(t){
    for(const [n,id] of [['cs',sel&&sel.id],['fs',fid]]){const c=$(n);if(!c)continue;
      c.textContent=!on()?'Se guarda solo en este dispositivo.':sinAcceso?'Tu acceso al CRM no está activo. Díselo a Mario. El cambio queda en este dispositivo.':t||(Q[id]?(navigator.onLine?'Guardando…':'Sin conexión. Se guardará solo cuando vuelva.'):last||'Los cambios se guardan solos.')}
  }

  /* ---------- Datos para las vistas ---------- */
  const todos=()=>{const m=new Map(R);for(const id in Q)m.set(id,{...Q[id],pend:1});return [...m.values()].filter(r=>r.e||r.t).sort((a,b)=>b.f-a.f)};
  function visibles(){
    const q=norm($('crmq').value).split(/\s+/).filter(Boolean),w=$('crma').value;
    return todos().filter(r=>(!w||r.w===w)&&q.every(x=>norm([r.n,r.tp,r.mu,r.p,r.t,r.tel,r.w,r.pe,r.em,r.co].join(' ')).includes(x)));
  }
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const hoy=()=>iso(new Date()),mas=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
  const vivo=r=>r.e>=1&&r.e<=3;
  const fecha=f=>f?new Date(f).toLocaleDateString('es-ES',{day:'numeric',month:'short',...(new Date(f).getFullYear()!==new Date().getFullYear()&&{year:'numeric'})}):'';
  const cita=px=>!px?'':px===hoy()?'Hoy':px===mas(1)?'Mañana':px===mas(-1)?'Ayer':fecha(px+'T12:00');
  const tf=t=>!/^\d{9}$/.test(t)?String(t):String(t).replace(/(\d{3})(?=\d)/g,'$1 ');
  const marca=e=>{const i=el('i',{className:'mk'},EI[e]||'');i.style.background=EC[e]||'#a5b4c0';return i};
  const ini=n=>n.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  const av=n=>el('span',{className:'av',title:n},ini(n));
  const citaEl=r=>r.px?el('span',{className:'px'+(vivo(r)&&r.px<hoy()?' tarde':r.px===hoy()?' hoy':'')},cita(r.px)):'';
  const vacio=(t,s)=>el('div',{className:'vacio'},el('b',{},t),el('p',{},s));

  /* ---------- Pantallas ---------- */
  function pintaCRM(){
    const T=todos();
    if(me.a){const s=$('crma'),v=s.value,n=[...new Set(T.map(r=>r.w))].sort((a,b)=>a.localeCompare(b,'es'));fill(s,[['','Todos los asesores'],...n.map(x=>[x,x])]);s.value=n.includes(v)?v:'';s.hidden=false}
    document.querySelectorAll('#crmv button').forEach(b=>{b.classList.toggle('on',b.dataset.c===sec);b.setAttribute('aria-pressed',b.dataset.c===sec)});
    const v=visibles(),b=$('crmb');
    if(!T.length){b.replaceChildren(vacio(on()?'Todavía no hay contactos':'El CRM todavía no está conectado',on()?'Abre un negocio en el mapa, cambia su seguimiento o deja una nota y aparecerá aquí.':'Mientras tanto, el seguimiento se guarda en este dispositivo.'));return}
    const sc=$('crm').scrollTop,tb=b.querySelector('.tab')?.scrollLeft;
    b.replaceChildren(...({resumen,contactos,tablero,agenda}[sec])(v,T));$('crm').scrollTop=sc;if(tb)b.querySelector('.tab')&&(b.querySelector('.tab').scrollLeft=tb);
  }
  function embudo(v,alPulsar){
    return el('div',{className:'emb'},...[1,2,3,4,5].map(e=>{
      const b=el('button',{type:'button',onclick:()=>alPulsar(e)},marca(e),el('b',{},nf(v.filter(r=>r.e===e).length)),el('span',{},ES[e]));
      if(sec==='contactos')b.setAttribute('aria-pressed',filtro===e);return b}));
  }
  function resumen(v,T){
    const pend=v.filter(r=>vivo(r)&&r.px&&r.px<=hoy()).sort((a,b)=>a.px<b.px?-1:1),prox=v.filter(r=>vivo(r)&&r.px>hoy()).sort((a,b)=>a.px<b.px?-1:1);
    const lista=pend.concat(prox).slice(0,7);
    const o=[
      embudo(v,e=>{filtro=e;ir('contactos')}),
      el('div',{className:'dos'},
        el('section',{className:'pan'},el('h3',{},'Próximas acciones',...(pend.length?[el('span',{},nf(pend.length)+' para hoy o atrasadas')]:[])),lista.length?el('ul',{className:'lis'},...lista.map(r=>linea(r,citaEl(r)))):el('p',{className:'nada'},'No hay citas pendientes. Pon una fecha en «Próxima acción» y saldrá aquí.')),
        el('section',{className:'pan'},el('h3',{},'Última actividad'),el('ul',{className:'lis'},...v.slice(0,7).map(r=>linea(r,el('span',{className:'px'},fecha(r.f)))))))];
    if(me.a&&!$('crma').value){
      const n=[...new Set(T.map(r=>r.w))].map(w=>{const x=v.filter(r=>r.w===w);return [w,x.length,x.filter(r=>r.e===3).length,x.filter(r=>r.e===4).length,x.filter(r=>vivo(r)&&r.px&&r.px<hoy()).length,Math.max(0,...x.map(r=>r.f))]}).filter(x=>x[1]).sort((a,b)=>b[3]-a[3]||b[1]-a[1]);
      o.push(el('section',{className:'pan'},el('h3',{},'Equipo'),el('div',{className:'rol'},el('table',{},el('thead',{},el('tr',{},...['Asesor','Contactos','Interesados','Clientes','Atrasadas','Último movimiento'].map(t=>el('th',{scope:'col'},t)))),
        el('tbody',{},...n.map(x=>el('tr',{},el('td',{},el('button',{type:'button',className:'eq',onclick:()=>{$('crma').value=x[0];pintaCRM()}},av(x[0]),x[0])),...x.slice(1,5).map(c=>el('td',{},nf(c))),el('td',{},fecha(x[5])))))))));
    }
    return o;
  }
  const linea=(r,der)=>el('li',{},el('button',{type:'button',onclick:()=>ficha(r.id)},marca(r.e),el('span',{className:'q'},el('b',{},r.n),el('small',{},[r.mu,r.pe||ES[r.e],me.a&&r.w].filter(Boolean).join(' · '))),der));
  function contactos(v){
    const x=v.filter(r=>!filtro||r.e===filtro),cab=['Negocio','Seguimiento','Próxima acción','Persona y teléfono','Nota',...(me.a?['Asesor']:[])];
    const o=[embudo(v,e=>{filtro=filtro===e?0:e;pintaCRM()})];
    o.push(x.length?el('section',{className:'pan tb'},el('table',{},el('thead',{},el('tr',{},...cab.map(t=>el('th',{scope:'col'},t)))),
      el('tbody',{},...x.slice(0,300).map(r=>el('tr',{onclick:ev=>{if(!ev.target.closest('a,button'))ficha(r.id)}},
        el('td',{},el('button',{type:'button',className:'nom',onclick:()=>ficha(r.id)},r.n),el('small',{},[r.tp,r.mu].filter(Boolean).join(' · '))),
        el('td',{},el('span',{className:'et'},marca(r.e),ES[r.e]),...(r.pend?[el('small',{},'Sin enviar')]:[])),
        el('td',{},citaEl(r)),
        el('td',{},...(r.pe?[el('div',{},r.pe)]:[]),...(r.tel?[el('a',{href:'tel:'+(/^\d{9}$/.test(r.tel)?'+34':'')+r.tel},tf(r.tel))]:[])),
        el('td',{className:'nt'},...(r.t?[el('p',{},r.t)]:[])),...(me.a?[el('td',{className:'as'},el('span',{className:'et'},av(r.w),r.w))]:[])))))):vacio('Ningún contacto coincide','Cambia la búsqueda o quita el filtro de seguimiento.'));
    if(x.length>300)o.push(el('p',{className:'nada'},`Se muestran los 300 más recientes de ${nf(x.length)}.`));
    return o;
  }
  function tablero(v){
    return [el('div',{className:'tab'},...[1,2,3,4,5].map(e=>{
      const x=v.filter(r=>r.e===e),c=el('section',{},el('h3',{},marca(e),ES[e],el('span',{},nf(x.length))),
        ...x.slice(0,60).map(r=>{const b=el('button',{type:'button',className:'tj',draggable:true,onclick:()=>ficha(r.id)},el('b',{},r.n),el('small',{},[r.tp,r.mu].filter(Boolean).join(' · ')),...(r.t?[el('p',{},r.t)]:[]),el('span',{className:'pt'},citaEl(r),...(me.a?[av(r.w)]:[])));
          b.ondragstart=ev=>{ev.dataTransfer.setData('text/plain',r.id);ev.dataTransfer.effectAllowed='move'};return b}),
        ...(x.length>60?[el('p',{className:'nada'},`Y ${nf(x.length-60)} más en Contactos.`)]:[]));
      c.ondragover=ev=>{ev.preventDefault();c.classList.add('sobre')};c.ondragleave=ev=>{if(!c.contains(ev.relatedTarget))c.classList.remove('sobre')};
      c.ondrop=ev=>{ev.preventDefault();c.classList.remove('sobre');const id=ev.dataTransfer.getData('text/plain'),r=get(id);if(r&&r.e!==e){set(id,{e},0);if(D)apply();pintaCRM()}};
      return c}))];
  }
  function agenda(v){
    const a=v.filter(vivo),h=hoy(),s=mas(7),o=(x,y)=>x.px<y.px?-1:1;
    const g=[['Atrasadas',a.filter(r=>r.px&&r.px<h).sort(o)],['Hoy',a.filter(r=>r.px===h)],['Próximos 7 días',a.filter(r=>r.px>h&&r.px<=s).sort(o)],['Más adelante',a.filter(r=>r.px>s).sort(o)],['Interesados o por volver a contactar, sin fecha',a.filter(r=>!r.px&&r.e>1)]].filter(x=>x[1].length);
    return g.length?g.map(([t,x])=>el('section',{className:'pan'},el('h3',{},t,el('span',{},nf(x.length))),el('ul',{className:'lis'},...x.slice(0,100).map(r=>linea(r,r.px?citaEl(r):el('span',{className:'px'},'Poner fecha')))))):[vacio('La agenda está vacía','Pon una fecha en «Próxima acción» de cualquier contacto y saldrá aquí.')];
  }
  const ir=c=>{sec=c;$('crm').scrollTop=0;pintaCRM()};

  /* ---------- Ficha del contacto ---------- */
  let antes;
  function ficha(id){
    const r=get(id);if(!r||!on())return;if(!fid)antes=document.activeElement;fid=id;
    const f=$('ficha'),c=(t,k,o={})=>{const i=el(o.ta?'textarea':'input',{id:'f-'+k,value:r[k]||'',maxLength:1000,...(o.ta?{}:{type:o.type||'text'}),...o.p});
      i[o.type==='date'?'onchange':'oninput']=()=>set(id,{[k]:i.value.trim()},o.type==='date'?0:1200);i.onblur=()=>flush();return el('div',{className:o.an?'an':''},el('label',{htmlFor:'f-'+k},t),i)};
    const et=el('div',{className:'ets',role:'group',ariaLabel:'Seguimiento'},...[1,2,3,4,5].map(e=>{const b=el('button',{type:'button',onclick:()=>{set(id,{e},0);et.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(D)apply()}},marca(e),ES[e]);b.setAttribute('aria-pressed',r.e===e);return b}));
    const ext={target:'_blank',rel:'noopener noreferrer'},tel=String(r.tel||'').replace(/\D/g,''),act=el('div',{className:'act'});
    if(tel)act.append(el('a',{className:'m',href:'tel:'+(tel.length===9?'+34':'+')+tel},'Llamar'));
    if(/^[67]\d{8}$/.test(tel)&&r.e>=2&&r.e<=4)act.append(el('a',{href:'https://wa.me/34'+tel,...ext},'WhatsApp'));
    if(/^\S+@\S+\.\S+$/.test(r.em||''))act.append(el('a',{href:'mailto:'+encodeURIComponent(r.em).replace('%40','@')},'Correo'));
    if(me.p[r.p])act.append(el('a',{href:'#',onclick:ev=>{ev.preventDefault();cerrar();irA(id,r.p)}},'Ver en el mapa'));
    f.replaceChildren(el('div',{className:'fh'},el('div',{},el('h2',{id:'fn'},r.n),el('p',{},[r.tp,r.a,r.mu,r.p!==r.mu&&r.p].filter(Boolean).join(' · '))),el('button',{type:'button',className:'x',ariaLabel:'Cerrar',onclick:cerrar},'×')),
      el('div',{className:'fb'},et,act,
        el('div',{className:'cam'},c('Próxima acción','px',{type:'date'}),c('Compañía de luz actual','co',{p:{maxLength:60}}),c('Persona de contacto','pe',{p:{maxLength:80,autocomplete:'off'}}),c('Teléfono','tel',{type:'tel',p:{maxLength:20,autocomplete:'off'}}),c('Correo','em',{type:'email',an:1,p:{maxLength:120,autocomplete:'off'}}),c('Notas','t',{ta:1,an:1})),
        el('p',{id:'fs',className:'mini',role:'status'}),
        el('p',{className:'mini'},[me.a&&'Lo lleva '+r.w,r.f1&&'Primer contacto: '+fecha(r.f1)].filter(Boolean).join('. ')),
        el('h3',{},'Historial'),el('ol',{id:'fhi'},el('li',{},'Cargando…'))));
    f.hidden=$('velo').hidden=false;f.querySelector('.x').focus();pinta();historial(id);
  }
  async function historial(id){
    let r;try{r=await api({a:'historial',id})}catch{}
    const o=$('fhi');if(!o||fid!==id)return;
    if(!r||!r.ok||!r.r.length)return o.replaceChildren(el('li',{},r&&r.ok||Q[id]?'Aún no hay movimientos guardados.':'No se ha podido cargar el historial.'));
    o.replaceChildren(...r.r.map(h=>el('li',{},marca(h[2]),el('div',{},el('b',{},ES[h[2]]),el('small',{},new Date(h[0]).toLocaleString('es-ES',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+h[1]),...(h[3]?[el('p',{},h[3])]:[])))));
  }
  function cerrar(){if(!fid)return;flush();fid=null;$('ficha').hidden=$('velo').hidden=true;if(!$('crm').hidden)pintaCRM();else if(sel)open(sel);antes&&antes.isConnected&&antes.focus()}
  $('velo').onclick=cerrar;
  document.addEventListener('keydown',ev=>{if(!fid)return;if(ev.key==='Escape')return cerrar();
    if(ev.key==='Tab'){const x=[...$('ficha').querySelectorAll('button,a,input,textarea')],a=document.activeElement;if(ev.shiftKey&&a===x[0]){ev.preventDefault();x.at(-1).focus()}else if(!ev.shiftKey&&a===x.at(-1)){ev.preventDefault();x[0].focus()}}});

  function csv(){
    const c=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
    const v=visibles().filter(r=>sec!=='contactos'||!filtro||r.e===filtro);
    const t=[['Última actualización','Negocio','Tipo','Seguimiento','Próxima acción','Nota','Persona','Teléfono','Correo','Compañía actual','Asesor','Municipio','Provincia','Dirección'],...v.map(r=>[new Date(r.f).toLocaleDateString('es-ES'),r.n,r.tp,ES[r.e],r.px?r.px.split('-').reverse().join('/'):'',r.t,r.pe,r.tel,r.em,r.co,r.w,r.mu,r.p,r.a])];
    const u=URL.createObjectURL(new Blob(['\ufeff'+t.map(f=>f.map(c).join(';')).join('\r\n')],{type:'text/csv'}));
    el('a',{href:u,download:'crm-mp-energia.csv'}).click();setTimeout(()=>URL.revokeObjectURL(u),5000);
  }
  $('crmq').oninput=pintaCRM;$('crma').onchange=pintaCRM;$('csv').onclick=csv;
  document.querySelectorAll('#crmv button').forEach(b=>b.onclick=()=>ir(b.dataset.c));
  return {start,adopt,base,get,estado,set,flush,sync,pinta,pintaCRM,ficha,pendientes:()=>on()&&Object.keys(Q).length};
})();
window.CRM=CRM;
