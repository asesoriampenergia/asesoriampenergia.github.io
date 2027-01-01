'use strict';
/* CRM: cada cambio se guarda solo en la hoja central. Sin conexión queda en cola en el dispositivo y se envía después. */
const CRM=(()=>{
  const $=i=>document.getElementById(i);
  let me,K,Q={},R=new Map(),O=new Set(),L={},tm,busy=false,last='',filtro=0,sinAcceso=false;
  const leer=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
  const guardar=()=>localStorage.setItem(K+':cola',JSON.stringify(Q));
  const on=()=>!!me.h;
  async function api(o){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);
    try{const r=await fetch(me.h,{method:'POST',body:JSON.stringify({t:me.k,...o}),signal:c.signal});return await r.json()}finally{clearTimeout(t)}
  }
  const fila=a=>({id:a[0],e:a[1],t:a[2],w:a[3],f:a[4],m:a[5],n:a[6],tp:a[7],mu:a[8],p:a[9],a:a[10],tel:a[11],f1:a[12]});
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
  /* Notas antiguas, guardadas solo en este dispositivo: pasan al CRM al abrir su provincia */
  function adopt(D,p){
    if(!on()||!Object.keys(L).length)return;
    for(const d of D){const v=L[d.id];if(v&&(v.e||v.t)&&!R.has(d.id)&&!O.has(d.id)&&!Q[d.id])Q[d.id]=item(d,v.e||1,v.t||'',p);if(v)delete L[d.id]}
    localStorage.setItem(K,JSON.stringify(L));guardar();flush();
  }
  const item=(d,e,n,p)=>({e,n,p,v:Date.now(),i:{n:d.n,t:d.t||GR[d.g],m:d.m,a:d.a,tel:d.tel?String(d.tel):''}});
  const get=id=>{const q=Q[id],r=R.get(id);if(q)return {e:q.e,t:q.n,w:r?r.w:me.n,m:r?r.m:1};return r||(L[id]&&{e:L[id].e,t:L[id].t,m:1})};
  const estado=id=>O.has(id)&&!Q[id]?6:get(id)?.e||0;
  function set(d,e,n,espera){
    if(!on()){if(e||n)L[d.id]={e,t:n};else delete L[d.id];localStorage.setItem(K,JSON.stringify(L));return pinta()}
    Q[d.id]=item(d,e,n,$('prov').value);guardar();last='';pinta();clearTimeout(tm);tm=setTimeout(flush,espera);
  }
  async function flush(){
    clearTimeout(tm);if(!on()||busy)return;busy=true;let mal=false;
    for(const id of Object.keys(Q)){
      const q=Q[id];pinta('Guardando…');
      try{
        const r=await api({a:'guarda',id,e:q.e,n:q.n,p:q.p,i:q.i});
        if(r.ok){R.set(id,fila(r.r));last='Guardado en el CRM a las '+hora();sinAcceso=false}
        else if(r.x==='otro'){O.add(id);last='Este negocio ya lo lleva otro asesor. Tu cambio no se ha guardado.'}
        else{sinAcceso=r.x==='acceso'||r.x==='provincia';mal=true;break} // se conserva en la cola
        if(Q[id]===q){delete Q[id]} // si se ha seguido escribiendo, queda la versión nueva
        guardar();copia();
        if(r.x==='otro'){apply();if(sel&&sel.id===id)open(sel)}
      }catch{mal=true;break}
    }
    busy=false;pinta();
    if(mal)tm=setTimeout(flush,30000);else if(Object.keys(Q).length)tm=setTimeout(flush,800);
    if(!$('crm').hidden)lista();
  }
  const hora=()=>new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  let bruto='';
  async function sync(){
    if(!on())return;if(Object.keys(Q).length)await flush();
    try{
      const r=await api({a:'lista'});
      if(!r.ok){sinAcceso=r.x==='acceso';return pinta()}
      sinAcceso=false;const t=JSON.stringify([r.r,r.o]);
      if(t!==bruto){bruto=t;R=new Map(r.r.map(a=>[a[0],fila(a)]));O=new Set(r.o);copia();if(D)apply();if(!$('crm').hidden)lista()}
      $('sync').textContent='Actualizado a las '+hora();
    }catch{$('sync').textContent='Sin conexión con el CRM. Se ve la última copia.'}
  }
  function copia(){const a=x=>[x.id,x.e,x.t,x.w,x.f,x.m,x.n,x.tp,x.mu,x.p,x.a,x.tel,x.f1];try{localStorage.setItem(K+':copia',JSON.stringify({r:[...R.values()].map(a),o:[...O]}))}catch{}}
  function pinta(t){
    const c=$('cs');if(!c)return;const p=sel&&Q[sel.id];
    c.textContent=!on()?'Se guarda solo en este dispositivo.':sinAcceso?'Tu acceso al CRM no está activo. Díselo a Mario. El cambio queda en este dispositivo.':t||(p?(navigator.onLine?'Guardando…':'Sin conexión. Se guardará solo cuando vuelva.'):last||'Se guarda solo en el CRM.');
  }
  /* ---------- Vista CRM ---------- */
  function filas(){
    const m=new Map(R);for(const id in Q){const q=Q[id],r=R.get(id);m.set(id,{id,e:q.e,t:q.n,w:r?r.w:me.n,f:q.v,n:q.i.n,tp:q.i.t,mu:q.i.m,p:q.p,a:q.i.a,tel:q.i.tel,f1:r?r.f1:q.v,pend:1})}
    return [...m.values()].filter(r=>r.e||r.t).sort((a,b)=>b.f-a.f);
  }
  const fecha=f=>f?new Date(f).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}):'';
  function vistas(){
    const q=norm($('crmq').value).split(/\s+/).filter(Boolean),w=$('crma').value;
    return filas().filter(r=>(!w||r.w===w)&&q.every(x=>norm([r.n,r.tp,r.mu,r.p,r.t,r.tel,r.w].join(' ')).includes(x)));
  }
  function lista(){
    const todo=filas();
    if(me.a){const s=$('crma'),v=s.value,n=[...new Set(todo.map(r=>r.w))].sort((a,b)=>a.localeCompare(b,'es'));fill(s,[['','Todos los asesores'],...n.map(x=>[x,x])]);s.value=n.includes(v)?v:'';s.hidden=false}
    const base=vistas(),v=base.filter(r=>!filtro||r.e===filtro);
    $('crme').replaceChildren(...[0,1,2,3,4,5].map(e=>{
      const b=el('button',{type:'button',onclick:()=>{filtro=e;lista()}},...(e?[dot(EC[e])]:[]),(e?ES[e]:'Todos')+' ',el('b',{},String(e?base.filter(r=>r.e===e).length:base.length)));
      b.setAttribute('aria-pressed',filtro===e);return b}));
    $('crmn').textContent=!on()?'El CRM todavía no está conectado.':todo.length?v.length?v.length>300?`${nf(v.length)} contactos. Se muestran los 300 más recientes.`:'':'Ningún contacto coincide con esta búsqueda.':'Todavía no hay contactos. Abre un negocio en el mapa, cambia su seguimiento y aparecerá aquí.';
    $('crml').replaceChildren(...v.slice(0,300).map(r=>el('li',{},
      el('button',{type:'button',className:'cr',onclick:()=>irA(r.id,r.p)},el('b',{},r.n),el('small',{},[r.tp,r.mu,r.p!==r.mu&&r.p].filter(Boolean).join(' · '))),
      el('span',{className:'ce'},dot(EC[r.e]||'#a5b4c0'),ES[r.e]),
      el('p',{className:'cn'},r.t||''),
      el('span',{className:'cm'},[me.a&&r.w,fecha(r.f),r.pend&&'sin enviar'].filter(Boolean).join(' · ')),
      r.tel?el('a',{href:'tel:+34'+r.tel},String(r.tel).replace(/(\d{3})(?=\d)/g,'$1 ')):el('span',{}))));
  }
  function csv(){
    const c=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
    const t=[['Última actualización','Negocio','Tipo','Seguimiento','Nota','Asesor','Municipio','Provincia','Dirección','Teléfono'],...vistas().filter(r=>!filtro||r.e===filtro).map(r=>[fecha(r.f),r.n,r.tp,ES[r.e],r.t,r.w,r.mu,r.p,r.a,r.tel])];
    const u=URL.createObjectURL(new Blob(['\ufeff'+t.map(f=>f.map(c).join(';')).join('\r\n')],{type:'text/csv'}));
    el('a',{href:u,download:'crm-mp-energia.csv'}).click();setTimeout(()=>URL.revokeObjectURL(u),5000);
  }
  $('crmq').oninput=lista;$('crma').onchange=lista;$('csv').onclick=csv;
  return {start,adopt,get,estado,set,flush,sync,pinta,lista,pendientes:()=>on()&&Object.keys(Q).length};
})();
window.CRM=CRM;
