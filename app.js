const KEY='rutina-gym-v1';
const uid=()=>Math.random().toString(36).slice(2,9);
let state=load(),armed=null,editing=null,dir='';
let pend=null,drag=null,scrollTimer=null,lastY=0,dragActive=false,noClick=0;

function load(){
  try{const s=localStorage.getItem(KEY);if(s){const o=JSON.parse(s);if(o&&o.days&&o.days.length){if(!(o.active>=0&&o.active<o.days.length))o.active=0;return o;}}}catch(e){}
  return {active:0,days:[
    {id:uid(),name:'Día 1',sections:[
      {id:uid(),name:'Calentamiento',items:[{id:uid(),text:'5 min cinta',note:'',done:false}]},
      {id:uid(),name:'Pecho',items:[{id:uid(),text:'Press banca 4x10',note:'Pecho, hombros, tríceps',done:false},{id:uid(),text:'Aperturas 3x12',note:'',done:false}]}
    ]},
    {id:uid(),name:'Día 2',sections:[{id:uid(),name:'Piernas',items:[{id:uid(),text:'Sentadilla 4x8',note:'Cuádriceps, glúteos',done:false}]}]}
  ]};
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
window.addEventListener('pagehide',save);

const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e};
const cur=()=>state.days[state.active];

function goDay(i,d){
  if(i<0||i>=state.days.length)return;
  dir=d||(i>state.active?'l':'r');state.active=i;armed=null;editing=null;save();render();
}
function arm(key){armed=key;render();setTimeout(()=>{if(armed===key){armed=null;render();}},3000);}
function delBtn(key,fn){
  const on=armed===key;
  const b=el('button','ghost'+(on?' warn':''),on?'¿Seguro?':'✕');
  b.title='Borrar';b.onclick=e=>{e.stopPropagation();if(on){armed=null;fn();}else arm(key);};
  return b;
}
function editBtn(id){
  const b=el('button','ghost',editing===id?'✓':'✎');b.title='Editar';
  b.onclick=e=>{e.stopPropagation();editing=editing===id?null:id;render();};
  return b;
}
function label(id,text,cls,set,ph){
  if(editing===id){
    const i=el('input','name');i.value=text;i.placeholder=ph||'';i.dataset.focus='1';
    i.oninput=()=>{set(i.value);save();};
    i.onclick=e=>e.stopPropagation();
    i.onkeydown=e=>{if(e.key==='Enter'){editing=null;render();}};
    return i;
  }
  return el('span','lbl '+cls,text||'(sin nombre)');
}
function updateTabs(){
  const t=document.getElementById('tabs');t.innerHTML='';
  state.days.forEach((d,i)=>{
    const b=el('button','tab'+(i===state.active?' on':''),d.name||'Sin nombre');
    b.onclick=()=>goDay(i);t.appendChild(b);
  });
  const a=el('button','tab add','+ Día');
  a.onclick=()=>{state.days.push({id:uid(),name:'Día '+(state.days.length+1),sections:[{id:uid(),name:'Sección 1',items:[]}]});goDay(state.days.length-1,'l');};
  t.appendChild(a);
  const on=t.querySelector('.on');if(on){const o=on.getBoundingClientRect().left-t.getBoundingClientRect().left+t.scrollLeft;t.scrollLeft=o-(t.clientWidth-on.offsetWidth)/2;}
}
function weekly(){
  let n=0,k=0;state.days.forEach(d=>d.sections.forEach(s=>s.items.forEach(i=>{n++;if(i.done)k++;})));
  const p=n?Math.round(k/n*100):0;
  document.getElementById('wkb').style.width=p+'%';
  document.getElementById('wkp').textContent=p+'%';
  document.getElementById('wkl').textContent=n?`Progreso semanal · ${k} de ${n} ejercicios`:'Progreso semanal';
}
function progress(){weekly();
  const d=cur();let n=0,k=0;d.sections.forEach(s=>s.items.forEach(i=>{n++;if(i.done)k++;}));
  document.getElementById('pbar').style.width=(n?k/n*100:0)+'%';
  document.getElementById('ptxt').textContent=n?`${k} de ${n} completados`+(k===n?' 🎉':''):'Todavía no hay ejercicios';
}
function renderReset(){updateImp();
  const b=document.getElementById('reset'),on=armed==='reset';
  b.className='btn'+(on?' warn':'');b.textContent=on?'¿Desmarcar todo?':'↺ Reiniciar rutina';
  b.onclick=()=>{if(on){state.days.forEach(d=>d.sections.forEach(s=>s.items.forEach(i=>i.done=false)));armed=null;save();render();}else arm('reset');};
}
function render(){
  if(drag)return;
  const keepY=window.scrollY;
  renderReset();updateTabs();
  const d=cur(),root=document.getElementById('day');root.innerHTML='';
  root.className=dir;dir='';
  const head=el('div','dayhead');
  head.append(label('d'+d.id,d.name,'dayname',v=>{d.name=v;updateTabs();},'Nombre del día'),editBtn('d'+d.id),
    delBtn('day'+d.id,()=>{if(state.days.length>1){state.days.splice(state.active,1);state.active=Math.max(0,state.active-1);}else{d.sections=[];d.name='Día 1';}save();render();}));
  root.appendChild(head);
  const bar=el('div','bar'),bi=el('i');bi.id='pbar';bar.appendChild(bi);root.appendChild(bar);
  const pt=el('div','prog');pt.id='ptxt';root.appendChild(pt);

  d.sections.forEach(s=>{
    const box=el('div','sec'),sh=el('div','sechead');
    box.dataset.sid=s.id;
    sh.append(label('s'+s.id,s.name,'secname',v=>s.name=v,'Nombre de la sección'),editBtn('s'+s.id),
      delBtn('sec'+s.id,()=>{d.sections=d.sections.filter(x=>x!==s);save();render();}));
    box.appendChild(sh);
    s.items.forEach(it=>{
      const ed=editing==='i'+it.id;
      const r=el('div','item'+(it.done?' done':'')+(ed?' ed':''));
      r.dataset.iid=it.id;
      const txt=el('div','txt');
      txt.appendChild(label('i'+it.id,it.text,'',v=>it.text=v,'Ejercicio'));
      if(ed){
        const n=el('input','name');n.value=it.note||'';n.placeholder='Músculos que trabaja (ej: pecho, tríceps)';
        n.oninput=()=>{it.note=n.value;save();};
        n.onclick=e=>e.stopPropagation();
        n.onkeydown=e=>{if(e.key==='Enter'){editing=null;render();}};
        txt.appendChild(n);
      }else if(it.note){
        txt.appendChild(el('div','dsc',it.note));
      }
      r.append(el('span','box','✓'),txt,editBtn('i'+it.id),
        delBtn('it'+it.id,()=>{s.items=s.items.filter(q=>q!==it);save();render();}));
      r.onclick=()=>{if(Date.now()<noClick||editing==='i'+it.id)return;it.done=!it.done;r.classList.toggle('done',it.done);save();progress();};
      box.appendChild(r);
    });
    const ar=el('div','addrow'),inp=el('input');inp.placeholder='+ Agregar ejercicio';inp.enterKeyHint='done';
    const add=()=>{
      const lines=inp.value.split('\n').map(l=>l.trim()).filter(Boolean);
      if(!lines.length)return;
      lines.forEach(t=>s.items.push({id:uid(),text:t,note:'',done:false}));
      save();render();
      const bx=document.querySelectorAll('.addrow input'),k=d.sections.indexOf(s);if(bx[k])bx[k].focus();
    };
    inp.onkeydown=e=>{if(e.key==='Enter')add();};
    inp.onpaste=e=>{const t=(e.clipboardData||window.clipboardData).getData('text');if(t.includes('\n')){e.preventDefault();inp.value=t;add();}};
    const ab=el('button','btn','Agregar');ab.onclick=add;
    ar.append(inp,ab);box.appendChild(ar);root.appendChild(box);
  });
  const ns=el('button','btn main','+ Nueva subdivisión');ns.id='newsec';
  ns.onclick=()=>{const id=uid();d.sections.push({id,name:'Nueva sección',items:[]});editing='s'+id;save();render();};
  const cp=el('button','btn','📋 Copiar ejercicios del día');cp.id='copyday';
  cp.onclick=async()=>{
    const txt=['# '+d.name].concat(d.sections.flatMap(s=>['## '+s.name,...s.items.map(i=>'- '+i.text)])).join('\n');
    let ok=false;
    try{await navigator.clipboard.writeText(txt);ok=true;}
    catch(e){
      const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);ta.select();
      try{ok=document.execCommand('copy');}catch(_){}
      ta.remove();
    }
    cp.textContent=ok?'✓ Copiado':'No se pudo copiar';
    setTimeout(()=>{cp.textContent='📋 Copiar ejercicios del día';},2000);
  };
  const endrow=el('div','endrow');endrow.id='endrow';
  endrow.append(ns,cp);
  root.appendChild(endrow);
  progress();
  window.scrollTo(0,keepY);
  const f=root.querySelector('input[data-focus]');if(f){f.focus();f.select();}
}

// deslizar tipo carta
let sx=0,sy=0,tracking=false,locked=null,busy=false;
const dayEl=document.getElementById('day');
const W=()=>dayEl.clientWidth||window.innerWidth;
dayEl.addEventListener('touchstart',e=>{
  if(busy||e.touches.length!==1||e.target.closest('input')){tracking=false;return;}
  tracking=true;locked=null;sx=e.touches[0].clientX;sy=e.touches[0].clientY;
  dayEl.className='';dayEl.style.transition='none';
},{passive:true});
dayEl.addEventListener('touchmove',e=>{
  if(!tracking||dragActive)return;
  const t=e.touches[0];let dx=t.clientX-sx;const dy=t.clientY-sy;
  if(locked===null){
    if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
    locked=Math.abs(dx)>Math.abs(dy)?'h':'v';
  }
  if(locked!=='h')return;
  e.preventDefault();
  const edge=(dx<0&&state.active>=state.days.length-1)||(dx>0&&state.active<=0);
  if(edge)dx*=.25;
  dayEl.style.transform=`translateX(${dx}px) rotate(${dx/W()*6}deg)`;
  dayEl.style.opacity=String(1-Math.min(Math.abs(dx)/W(),.6)*.8);
},{passive:false});
function endSwipe(e){
  if(!tracking)return;tracking=false;
  if(locked!=='h'){dayEl.style.transition='';dayEl.style.transform='';dayEl.style.opacity='';return;}
  const dx=e.changedTouches[0].clientX-sx;
  const next=dx<0?state.active+1:state.active-1;
  const ok=Math.abs(dx)>Math.min(90,W()*.25)&&next>=0&&next<state.days.length;
  dayEl.style.transition='transform .2s ease-out,opacity .2s ease-out';
  if(!ok){dayEl.style.transform='';dayEl.style.opacity='';return;}
  busy=true;
  const out=dx<0?-1:1;
  dayEl.style.transform=`translateX(${out*W()}px) rotate(${out*8}deg)`;dayEl.style.opacity='0';
  setTimeout(()=>{
    state.active=next;armed=null;editing=null;save();
    dayEl.style.transition='none';
    render();
    dayEl.style.transform=`translateX(${-out*W()*.5}px)`;dayEl.style.opacity='0';
    void dayEl.offsetWidth;
    dayEl.style.transition='transform .22s ease-out,opacity .22s ease-out';
    dayEl.style.transform='';dayEl.style.opacity='';
    setTimeout(()=>{dayEl.style.transition='';busy=false;},240);
  },190);
}
dayEl.addEventListener('touchend',endSwipe);
dayEl.addEventListener('touchcancel',endSwipe);

// mantener apretado para mover ejercicios y subdivisiones
const LONG=380;
dayEl.addEventListener('contextmenu',e=>{if(e.target.closest('.item,.sechead'))e.preventDefault();});
dayEl.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  if(e.target.closest('button,input,textarea'))return;
  const it=e.target.closest('.item:not(.ed)');
  const hd=e.target.closest('.sechead');
  const node=it||(hd&&hd.parentElement);
  if(!node)return;
  pend={node,kind:it?'item':'sec',x:e.clientX,y:e.clientY};
  pend.t=setTimeout(beginDrag,LONG);
});
document.addEventListener('touchmove',e=>{if(dragActive)e.preventDefault();},{passive:false});
function beginDrag(){
  if(!pend)return;
  const {node,kind,x,y}=pend;pend=null;
  const rect=node.getBoundingClientRect();
  const ph=document.createElement('div');ph.className='ph';
  ph.style.height=rect.height+'px';
  ph.style.marginBottom=getComputedStyle(node).marginBottom;
  node.before(ph);
  node.classList.add('drag');
  node.style.width=rect.width+'px';
  node.style.left=(rect.left-dayEl.getBoundingClientRect().left)+'px';
  document.body.classList.add('dragging');
  drag={node,kind,ph,grab:y-rect.top};
  dragActive=true;lastY=y;
  placeDrag(y);movePH(y);
  if(navigator.vibrate)navigator.vibrate(25);
  scrollTimer=setInterval(()=>{
    if(lastY<90)window.scrollBy(0,-12);
    else if(lastY>window.innerHeight-90)window.scrollBy(0,12);
    else return;
    placeDrag(lastY);movePH(lastY);
  },16);
}
function placeDrag(y){
  drag.node.style.top=(y-drag.grab-dayEl.getBoundingClientRect().top)+'px';
}
function movePH(y){
  const {node,kind,ph}=drag;
  if(kind==='sec'){
    const secs=[...dayEl.querySelectorAll('.sec')].filter(s=>s!==node);
    const after=secs.find(s=>{const r=s.getBoundingClientRect();return y<r.top+r.height/2;});
    const ref=after||document.getElementById('endrow');
    if(ph.parentNode!==dayEl||ph.nextSibling!==ref)dayEl.insertBefore(ph,ref);
  }else{
    const secs=[...dayEl.querySelectorAll('.sec')].filter(s=>s!==node);
    let best=null,bd=1e9;
    secs.forEach(s=>{const r=s.getBoundingClientRect();const dist=y<r.top?r.top-y:(y>r.bottom?y-r.bottom:0);if(dist<bd){bd=dist;best=s;}});
    const own=node.closest('.sec');
    if(!best)best=own;
    const items=[...best.querySelectorAll('.item')].filter(i=>i!==node);
    const after=items.find(i=>{const r=i.getBoundingClientRect();return y<r.top+r.height/2;});
    const ref=after||best.querySelector('.addrow');
    if(ph.parentNode!==best||ph.nextSibling!==ref)best.insertBefore(ph,ref);
  }
}
document.addEventListener('pointermove',e=>{
  if(pend){if(Math.hypot(e.clientX-pend.x,e.clientY-pend.y)>8){clearTimeout(pend.t);pend=null;}return;}
  if(!drag)return;
  lastY=e.clientY;placeDrag(lastY);movePH(lastY);
});
function endDrag(cancel){
  if(pend){clearTimeout(pend.t);pend=null;}
  if(!drag)return;
  clearInterval(scrollTimer);
  const {node,kind,ph}=drag,d=cur();
  if(!cancel){
    if(kind==='sec'){
      const ids=[];
      [...dayEl.children].forEach(c=>{
        if(c===ph)ids.push(node.dataset.sid);
        else if(c.classList.contains('sec')&&c!==node)ids.push(c.dataset.sid);
      });
      d.sections=ids.map(id=>d.sections.find(s=>s.id===id)).filter(Boolean);
    }else{
      const toSec=ph.closest('.sec');
      let item=null;
      d.sections.forEach(s=>{const k=s.items.findIndex(i=>i.id===node.dataset.iid);if(k>-1)item=s.items.splice(k,1)[0];});
      const target=d.sections.find(s=>s.id===toSec.dataset.sid);
      const idx=[...toSec.children].filter(c=>c===ph||(c.classList.contains('item')&&c!==node)).indexOf(ph);
      if(item&&target)target.items.splice(idx,0,item);
    }
    save();
  }
  drag=null;dragActive=false;
  document.body.classList.remove('dragging');
  noClick=Date.now()+450;
  render();
}
document.addEventListener('pointerup',()=>endDrag(false));
document.addEventListener('pointercancel',()=>endDrag(true));

// importar rutina
const $=id=>document.getElementById(id);
const PROMPT=`Actuá como un formateador de texto y asistente de entrenamiento. Te voy a pasar mi rutina de gimnasio. Tu tarea tiene dos partes:

PARTE 1 - ESTRUCTURA: reorganizá la rutina en el formato indicado SIN cambiar, resumir ni quitar nada. Mantené exactamente mis palabras, nombres de ejercicios, series, repeticiones, pesos, notas y el orden original.

PARTE 2 - MÚSCULOS: a cada ejercicio agregale al final, después de una barra " | ", los músculos que trabaja. Esta es la ÚNICA cosa que podés agregar.

Reglas de formato:
- Cada día de entrenamiento va en una línea que empieza con “# ” seguido del nombre del día tal como lo escribí (ej: # Lunes - Pecho y tríceps).
- Cada subdivisión dentro de un día (bloques como Calentamiento, Pecho, Core, Estiramiento, o el título de cada grupo muscular o circuito) va en una línea que empieza con “## ”.
- Cada ejercicio va en una línea que empieza con “- ”, con su texto completo (series, repeticiones, peso, descanso, notas) tal como lo escribí, seguido de “ | ” y la información de músculos.
- Si un día no tiene subdivisiones, poné igualmente los ejercicios directamente debajo del día con “- ”.
- Si algo no es día, subdivisión ni ejercicio (aclaraciones generales), ponelo como ejercicio con “- ” en el lugar donde aparece, sin modificarlo y sin información de músculos.
- No uses negritas, tablas, numeración, emojis ni otro formato. No uses el símbolo “|” para nada más que separar el ejercicio de sus músculos.
- No escribas introducciones ni comentarios: devolvé solo el texto estructurado, dentro de un único bloque de código para que pueda copiarlo.

Reglas para los músculos (sé exacto y específico, nunca genérico):
- Formato: Principal: <grupo> (<músculo específico>); Secundarios: <grupo> (<músculo específico>), <grupo> (<músculo específico>)
- Cada músculo va SIEMPRE con el grupo muscular general y, entre paréntesis, el músculo específico. Nunca pongas solo “Pecho” o solo “Brazos”: escribí por ejemplo “Pecho (pectoral mayor, porción clavicular)” o “Brazos (tríceps braquial, cabeza larga)”.
- En el paréntesis usá el nombre anatómico del músculo y, cuando corresponda, la porción o cabeza que más trabaja el ejercicio (clavicular o esternal, cabeza larga o lateral, deltoides anterior, medio o posterior, etc.).
- “Principal” es el músculo que más trabaja el ejercicio. “Secundarios” son los que ayudan o estabilizan de forma importante. Si no hay secundarios relevantes, escribí “Secundarios: ninguno relevante”.
- Si el ejercicio es de cardio, movilidad o estiramiento, usá el mismo formato con lo que corresponda (por ejemplo: Principal: Piernas (cuádriceps, isquiotibiales); Secundarios: Pantorrillas (gastrocnemio)).
- Si el nombre del ejercicio puede significar variantes distintas, elegí la interpretación más común, sin modificar el texto del ejercicio.

Ejemplo de salida:
# Día 1
## Calentamiento
- 5 min cinta | Principal: Piernas (cuádriceps, isquiotibiales); Secundarios: Pantorrillas (gastrocnemio), Glúteos (glúteo mayor)
## Pecho
- Press banca 4x10 | Principal: Pecho (pectoral mayor, porción esternal); Secundarios: Hombros (deltoides anterior), Brazos (tríceps braquial)
- Aperturas con mancuernas 3x12 | Principal: Pecho (pectoral mayor, porción esternal y clavicular); Secundarios: Hombros (deltoides anterior)
# Día 2
## Piernas
- Sentadilla 4x8 | Principal: Piernas (cuádriceps); Secundarios: Glúteos (glúteo mayor), Piernas (isquiotibiales), Core (erectores espinales)

Esta es mi rutina:
[PEGÁ ACÁ TU RUTINA]`;
$('promptText').value=PROMPT;

function parseRoutine(text){
  const days=[];let d=null,s=null;
  const newDay=n=>{d={id:uid(),name:n||'Día '+(days.length+1),sections:[]};days.push(d);s=null;};
  const newSec=n=>{if(!d)newDay();s={id:uid(),name:n||'General',items:[]};d.sections.push(s);};
  text.split(/\r?\n/).forEach(raw=>{
    const l=raw.trim();
    if(!l||l.startsWith('```'))return;
    let m;
    if((m=l.match(/^#{2,}\s*(.*)$/)))newSec(m[1].trim());
    else if((m=l.match(/^#\s*(.*)$/)))newDay(m[1].trim());
    else{
      const t=l.replace(/^([-*•]|\d+[.)])\s+/,'').trim();
      if(!t)return;
      let text=t,note='';
      const p=t.match(/^(.*?)\s*\|\s*(.*)$/);
      if(p){text=p[1].trim();note=p[2].trim();}
      if(!text)return;
      if(!s)newSec();
      s.items.push({id:uid(),text,note,done:false});
    }
  });
  return days;
}
function updateImp(){
  const b=$('impGo');if(!b)return;
  const rep=document.querySelector('input[name=impMode]:checked').value==='replace';
  const on=rep&&armed==='imp';
  b.className='btn '+(on?'warn':'main');b.textContent=on?'¿Reemplazar todo?':'Cargar rutina';
}
document.querySelectorAll('input[name=impMode]').forEach(r=>r.onchange=()=>{armed=null;updateImp();});
$('impBtn').onclick=()=>{const p=$('imp');p.hidden=!p.hidden;if(!p.hidden){$('impText').focus();p.scrollIntoView({block:'nearest'});}};
$('impClose').onclick=()=>{$('imp').hidden=true;};
$('impGo').onclick=()=>{
  const msg=$('impMsg'),days=parseRoutine($('impText').value);
  if(!days.length){msg.style.color='#d33';msg.textContent='No encontré nada para cargar. Pegá tu rutina primero.';return;}
  const rep=document.querySelector('input[name=impMode]:checked').value==='replace';
  if(rep&&armed!=='imp'){arm('imp');return;}
  armed=null;editing=null;
  if(rep){state.days=days;state.active=0;}
  else{state.active=state.days.length;state.days.push(...days);}
  const ns=days.reduce((a,x)=>a+x.sections.length,0),ne=days.reduce((a,x)=>a+x.sections.reduce((b,y)=>b+y.items.length,0),0);
  save();$('impText').value='';dir='l';render();
  msg.style.color='var(--ok)';msg.textContent=`✓ Cargados ${days.length} día(s), ${ns} subdivisión(es) y ${ne} ejercicio(s).`;
};
$('impCopy').onclick=async()=>{
  const msg=$('impMsg');
  try{await navigator.clipboard.writeText(PROMPT);msg.style.color='var(--ok)';msg.textContent='✓ Prompt copiado. Pegalo en tu IA y agregá tu rutina al final.';}
  catch(e){
    $('impDet').open=true;const t=$('promptText');t.focus();t.select();
    let ok=false;try{ok=document.execCommand('copy');}catch(_){}
    msg.style.color='var(--ok)';msg.textContent=ok?'✓ Prompt copiado.':'Seleccioné el prompt abajo: copialo manualmente.';
  }
};
render();
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){navigator.serviceWorker.register('sw.js').catch(()=>{});}