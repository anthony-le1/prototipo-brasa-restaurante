(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── datos ficticios ───────── */
var MESAS=[
 {id:'M1', z:'Salón',  x:96,  y:110, r:30, pax:2, st:'ocupada',   t:38},
 {id:'M2', z:'Salón',  x:200, y:96,  r:30, pax:2, st:'libre',     t:0},
 {id:'M3', z:'Salón',  x:320, y:110, r:34, pax:4, st:'ocupada',   t:52},
 {id:'M4', z:'Salón',  x:96,  y:238, r:30, pax:2, st:'cuenta',    t:74},
 {id:'M5', z:'Salón',  x:214, y:234, r:38, pax:6, st:'reservada', t:0},
 {id:'M6', z:'Salón',  x:356, y:240, r:30, pax:4, st:'libre',     t:0},
 {id:'M7', z:'Barra',  x:540, y:150, r:26, pax:2, st:'ocupada',   t:19},
 {id:'M8', z:'Barra',  x:612, y:150, r:26, pax:2, st:'ocupada',   t:11},
 {id:'M9', z:'Barra',  x:684, y:150, r:26, pax:2, st:'reservada', t:0},
 {id:'M10',z:'Terraza',x:150, y:432, r:34, pax:4, st:'libre',     t:0},
 {id:'M11',z:'Terraza',x:380, y:432, r:38, pax:6, st:'ocupada',   t:26},
 {id:'M12',z:'Terraza',x:610, y:432, r:34, pax:4, st:'libre',     t:0}
];
var CICLO=['libre','reservada','ocupada','cuenta'];
var GL={libre:'○',reservada:'◐',ocupada:'●',cuenta:'◼'};
var NB={libre:'Libre',reservada:'Reservada',ocupada:'Ocupada',cuenta:'Cuenta pedida'};

var RES=[
 {h:'19:00',n:'Familia Jaramillo', pax:4, m:'M3',  st:'Sentada',      nota:'Mesa junto a la ventana'},
 {h:'19:30',n:'Luis Cedeño',       pax:2, m:'M1',  st:'Sentada',      nota:'—'},
 {h:'20:00',n:'Andrea Pérez',      pax:6, m:'M5',  st:'Confirmada',   nota:'Cumpleaños, postre con vela'},
 {h:'20:15',n:'Jorge Chiriboga',   pax:2, m:'M9',  st:'Confirmada',   nota:'Alergia a frutos secos'},
 {h:'20:45',n:'Verónica Loor',     pax:4, m:'M6',  st:'Sin confirmar',nota:'—'},
 {h:'21:30',n:'Diego Salazar',     pax:6, m:'M11', st:'Sin confirmar',nota:'Turno siguiente'}
];

var CARTA=[
 {g:'Entradas',items:[
   {n:'Ceviche de corvina',        d:'Pesca del día, leche de tigre de ají', p:16, c:4.6, on:false},
   {n:'Tartar de res, yema curada',d:'Res madurada, alcaparras, pan de masa madre', p:14, c:3.9, on:true},
   {n:'Burrata y tomate de árbol', d:'Tomate asado, albahaca, aceite de oliva', p:13, c:4.1, on:true}]},
 {g:'Principales',items:[
   {n:'Lomo a la brasa, humo de laurel', d:'Puré de papa chaucha, jugo reducido', p:24, c:7.8, on:true},
   {n:'Pulpo al carbón',                 d:'Papas al romero, alioli de ajo negro', p:22, c:7.1, on:true},
   {n:'Risotto de hongos andinos',       d:'Parmesano de dieciocho meses', p:18, c:4.4, on:true}]},
 {g:'Postres',items:[
   {n:'Chocolate de Vinces, sal de río', d:'Cacao nacional 70%, crema agria', p:11, c:2.6, on:true},
   {n:'Higos con queso de hoja',         d:'Miel de panela y nueces', p:9, c:2.1, on:true}]}
];

var INV=[
 {n:'Corvina fresca',      pv:'Pesquera del Pacífico', s:2,  m:18, c:16, u:'kg'},
 {n:'Lomo de res madurado',pv:'Carnes del Valle',      s:14, m:24, c:19, u:'kg'},
 {n:'Pulpo',               pv:'Pesquera del Pacífico', s:9,  m:14, c:10, u:'kg'},
 {n:'Hongos andinos',      pv:'Finca San Juan',        s:5,  m:12, c:8,  u:'kg'},
 {n:'Cacao 70% Vinces',    pv:'Cacao Nacional',        s:11, m:14, c:4,  u:'kg'},
 {n:'Papa chaucha',        pv:'Finca San Juan',        s:38, m:50, c:31, u:'kg'}
];

var PARTIDAS=['Frío','Parrilla','Caliente','Pastelería'];
var TKT=[
 {id:'C-108', m:'M7',  min:19, items:[{q:2,n:'Pulpo al carbón',ok:false},{q:1,n:'Burrata y tomate',ok:true}]},
 {id:'C-109', m:'M3',  min:12, items:[{q:2,n:'Lomo a la brasa',ok:false},{q:2,n:'Risotto de hongos',ok:false},{q:1,n:'Tartar de res',ok:true}]},
 {id:'C-110', m:'M11', min:6,  items:[{q:4,n:'Ceviche de corvina',ok:false},{q:2,n:'Higos con queso',ok:false}]},
 {id:'C-111', m:'M1',  min:3,  items:[{q:2,n:'Chocolate de Vinces',ok:false}]}
];
var OBJ=15; /* minutos objetivo de salida */

var S={bk:{step:1,pax:null,h:null,z:null},tkt:TKT.slice()};

/* ───────── utilidades ───────── */
function money(n){return '$'+(Math.round(n*100)/100).toLocaleString('es-EC',{minimumFractionDigits:2,maximumFractionDigits:2});}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ini(n){return n.split(' ').map(function(w){return w[0];}).slice(0,2).join('');}
function mesa(id){for(var i=0;i<MESAS.length;i++)if(MESAS[i].id===id)return MESAS[i];return null;}
function note(m){
  var e=document.createElement('div');e.className='note';e.textContent=m;$('#notes').appendChild(e);
  setTimeout(function(){e.style.transition='opacity .4s';e.style.opacity='0';setTimeout(function(){e.remove();},420);},3400);
}

/* ───────── nav ───────── */
window.addEventListener('scroll',function(){ $('#nav').classList.toggle('stuck', window.scrollY>24 || $('#v-app').classList.contains('active')); },{passive:true});
function view(v){
  var site=v==='site';
  $('#v-site').classList.toggle('active',site);
  $('#v-app').classList.toggle('active',!site);
  $('#t-site').setAttribute('aria-selected',site?'true':'false');
  $('#t-app').setAttribute('aria-selected',site?'false':'true');
  $('#navl').style.display=site?'':'none';
  $('#nav').classList.toggle('stuck',!site);
  window.scrollTo(0,0);
}
$('#t-site').addEventListener('click',function(){view('site');});
$('#t-app').addEventListener('click',function(){view('app');});
function mod(m){
  $$('.mod').forEach(function(x){x.classList.toggle('active',x.id==='m-'+m);});
  $$('.mi').forEach(function(b){ if(b.getAttribute('data-m')===m) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
}
$$('.mi').forEach(function(b){b.addEventListener('click',function(){mod(b.getAttribute('data-m'));});});
$$('[data-goto]').forEach(function(b){b.addEventListener('click',function(){mod(b.getAttribute('data-goto'));});});
$$('[data-go]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();view('app');mod(b.getAttribute('data-go'));});});
$$('[data-note]').forEach(function(b){b.addEventListener('click',function(){note(b.getAttribute('data-note'));});});

if('IntersectionObserver' in window && !RM){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
  $$('.rv').forEach(function(el){io.observe(el);});
}else{$$('.rv').forEach(function(el){el.classList.add('in');});}

/* ───────── salón axonométrico ───────── */
(function(){
  var box=$('#room'), sc=$('#roomScene'); if(!box||!sc) return;
  var rx=62,rz=-38,drag=false,px=0,py=0;
  function apply(){sc.style.transform='rotateX('+rx+'deg) rotateZ('+rz+'deg)';}
  box.addEventListener('pointerdown',function(e){drag=true;px=e.clientX;py=e.clientY;box.setPointerCapture(e.pointerId);});
  box.addEventListener('pointermove',function(e){
    if(!drag)return;
    rz+=(e.clientX-px)*.4; rx+=(py-e.clientY)*.25;
    rx=Math.max(44,Math.min(80,rx)); rz=Math.max(-72,Math.min(-8,rz));
    px=e.clientX;py=e.clientY;apply();
  });
  ['pointerup','pointercancel','pointerleave'].forEach(function(t){box.addEventListener(t,function(){drag=false;});});
  box.addEventListener('keydown',function(e){
    var k=e.key;
    if(k==='ArrowLeft')rz=Math.max(-72,rz-6); else if(k==='ArrowRight')rz=Math.min(-8,rz+6);
    else if(k==='ArrowUp')rx=Math.min(80,rx+4); else if(k==='ArrowDown')rx=Math.max(44,rx-4); else return;
    e.preventDefault();apply();
  });
})();

/* ───────── reserva (sitio) ───────── */
var ZONAS=[{k:'salon',n:'Salón principal',d:'Mesas amplias, ambiente tranquilo'},
           {k:'barra',n:'Barra',d:'Frente a la parrilla, servicio ágil'},
           {k:'terraza',n:'Terraza',d:'Al aire libre, con braseros'}];
function book(){
  var b=S.bk,h='';
  $$('#bs i').forEach(function(el,i){el.classList.toggle('on',i<b.step);});
  if(b.step===1){
    h+='<p class="xs soft" style="text-transform:uppercase;letter-spacing:.16em;margin-bottom:12px">Paso 1 · ¿Cuántos son?</p><div class="pax">';
    for(var i=1;i<=8;i++) h+='<button data-p="'+i+'" aria-pressed="'+(b.pax===i)+'">'+i+'</button>';
    h+='</div><p class="xs soft" style="margin-top:14px">Para grupos de más de ocho, escríbanos y armamos la mesa.</p>';
  } else if(b.step===2){
    h+='<p class="xs soft" style="text-transform:uppercase;letter-spacing:.16em;margin-bottom:12px">Paso 2 · ¿Dónde?</p>';
    ZONAS.forEach(function(z){
      h+='<button class="opt" data-z="'+z.k+'" aria-pressed="'+(b.z===z.k)+'"><span><span class="t">'+z.n+'</span><span class="d">'+z.d+'</span></span></button>';
    });
    h+='<div style="margin-top:20px"><button class="quiet small" data-b="1">← Atrás</button></div>';
  } else if(b.step===3){
    var taken={'20:00':1,'20:30':1};
    var hrs=['18:30','19:00','19:30','20:00','20:30','21:00','21:30','22:00'];
    h+='<p class="xs soft" style="text-transform:uppercase;letter-spacing:.16em;margin-bottom:12px">Paso 3 · Miércoles 9 de diciembre</p><div class="slots">';
    hrs.forEach(function(x){h+='<button class="slot" data-h="'+x+'" '+(taken[x]?'disabled':'')+' aria-pressed="'+(b.h===x)+'">'+x+'</button>';});
    h+='</div><div class="row between" style="margin-top:24px"><button class="quiet small" data-b="2">← Atrás</button>'+
       '<button class="btn btn-1 btn-s" id="bOk" '+(b.h?'':'disabled style="opacity:.4;pointer-events:none"')+'>Confirmar reserva</button></div>';
  } else {
    var z=null; ZONAS.forEach(function(x){if(x.k===b.z)z=x;});
    h+='<div class="done"><div class="mk"></div><h3>Mesa reservada</h3>'+
       '<p class="small soft" style="margin:12px auto 24px;max-width:36ch">'+b.pax+(b.pax===1?' comensal':' comensales')+' en '+esc(z?z.n:'')+
       ', miércoles 9 de diciembre a las '+esc(b.h)+'. La confirmación sale por WhatsApp.</p>'+
       '<button class="btn btn-2 btn-s" id="bAgain">Reservar otra</button></div>';
  }
  $('#bookBody').innerHTML=h;
  $$('#bookBody [data-p]').forEach(function(e){e.addEventListener('click',function(){S.bk.pax=parseInt(e.getAttribute('data-p'),10);S.bk.step=2;book();});});
  $$('#bookBody [data-z]').forEach(function(e){e.addEventListener('click',function(){S.bk.z=e.getAttribute('data-z');S.bk.step=3;book();});});
  $$('#bookBody [data-h]').forEach(function(e){e.addEventListener('click',function(){S.bk.h=e.getAttribute('data-h');book();});});
  $$('#bookBody [data-b]').forEach(function(e){e.addEventListener('click',function(){S.bk.step=parseInt(e.getAttribute('data-b'),10);book();});});
  var ok=$('#bOk'); if(ok) ok.addEventListener('click',function(){S.bk.step=4;book();note('Reserva confirmada y enviada al plano del salón');});
  var ag=$('#bAgain'); if(ag) ag.addEventListener('click',function(){S.bk={step:1,pax:null,h:null,z:null};book();});
}

/* ───────── drawer ───────── */
function open(t,b,f){
  $('#dwT').textContent=t;$('#dwB').innerHTML=b;$('#dwF').innerHTML=f||'';
  $('#dw').classList.add('on');$('#scrim').classList.add('on');
  $$('#dwF [data-act]').forEach(function(btn){btn.addEventListener('click',function(){close();note(btn.getAttribute('data-act'));});});
  $$('#dwF [data-cyc]').forEach(function(btn){btn.addEventListener('click',function(){
    var m=mesa(btn.getAttribute('data-cyc'));
    m.st=CICLO[(CICLO.indexOf(m.st)+1)%CICLO.length];
    if(m.st==='libre')m.t=0;
    plano();dash();close();note('Mesa '+m.id.slice(1)+': '+NB[m.st].toLowerCase());
  });});
}
function close(){$('#dw').classList.remove('on');$('#scrim').classList.remove('on');}
$('#dwX').addEventListener('click',close);$('#scrim').addEventListener('click',close);
document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});

function newRes(){
  var o=function(a){return a.map(function(x){return '<option>'+x+'</option>';}).join('');};
  open('Nueva reserva',
   '<div class="fld"><label>A nombre de</label><input placeholder="Nombre y apellido"></div>'+
   '<div class="fld"><label>Teléfono</label><input placeholder="09 0000 0000"></div>'+
   '<div class="row" style="gap:16px;align-items:flex-start">'+
     '<div class="fld" style="flex:1"><label>Comensales</label><select>'+o(['1','2','3','4','5','6','7','8'])+'</select></div>'+
     '<div class="fld" style="flex:1"><label>Hora</label><select>'+o(['18:30','19:00','19:30','20:00','20:30','21:00','21:30','22:00'])+'</select></div>'+
   '</div>'+
   '<div class="fld"><label>Zona</label><select>'+o(['Salón principal','Barra','Terraza'])+'</select></div>'+
   '<div class="fld"><label>Nota de servicio</label><textarea rows="3" placeholder="Alergias, celebración, preferencia de mesa"></textarea></div>'+
   '<p class="xs soft">El recordatorio automático sale tres horas antes.</p>',
   '<button class="btn btn-2 btn-s" data-act="Reserva descartada">Cancelar</button>'+
   '<button class="btn btn-1 btn-s" data-act="Reserva creada y mesa bloqueada para ese turno">Reservar</button>');
}
$$('[data-newres]').forEach(function(b){b.addEventListener('click',newRes);});

/* ───────── resumen ───────── */
function dash(){
  var ocupadas=MESAS.filter(function(m){return m.st!=='libre';}).length;
  var pc=Math.round(ocupadas/MESAS.length*100);
  $('#kRes').textContent=RES.length; $('#cRes').textContent=RES.length;
  $('#kOcc').textContent=pc+'%'; $('#kOccBar').style.width=pc+'%';
  $('#cKds').textContent=S.tkt.length;
  var nCarta=0; CARTA.forEach(function(g){nCarta+=g.items.length;});
  $('#cCarta').textContent=nCarta;
  $('#tbMesas').innerHTML=MESAS.filter(function(m){return m.st!=='libre';}).map(function(m){
    var cls=m.st==='cuenta'?'hot':(m.st==='reservada'?'ring':'on');
    return '<tr class="cl" data-m="'+m.id+'"><td class="mono">Mesa '+m.id.slice(1)+'</td><td>'+m.z+'</td>'+
      '<td><span class="tag '+cls+'">'+NB[m.st]+'</span></td>'+
      '<td class="mono">'+m.pax+'</td><td class="mono">'+(m.t?m.t+' min':'—')+'</td></tr>';
  }).join('');
  $$('#tbMesas tr').forEach(function(tr){tr.addEventListener('click',function(){showMesa(tr.getAttribute('data-m'));});});
}

/* ───────── plano ───────── */
function plano(){
  $('#mesas').innerHTML=MESAS.map(function(m){
    var sh = m.r>=34
      ? '<rect class="sh" x="'+(m.x-m.r)+'" y="'+(m.y-m.r*0.72)+'" width="'+(m.r*2)+'" height="'+(m.r*1.44)+'" rx="2"/>'
      : '<circle class="sh" cx="'+m.x+'" cy="'+m.y+'" r="'+m.r+'"/>';
    return '<g class="mesa" data-m="'+m.id+'" data-s="'+m.st+'" role="button" tabindex="0" aria-label="Mesa '+m.id.slice(1)+', '+m.z+', '+NB[m.st]+', '+m.pax+' puestos">'+
      sh+'<text x="'+m.x+'" y="'+m.y+'">'+GL[m.st]+' '+m.id.slice(1)+'</text></g>';
  }).join('');
  $$('#mesas .mesa').forEach(function(g){
    function next(){
      var m=mesa(g.getAttribute('data-m'));
      m.st=CICLO[(CICLO.indexOf(m.st)+1)%CICLO.length];
      if(m.st==='libre')m.t=0; else if(!m.t)m.t=Math.round(5+Math.random()*40);
      plano();dash();
    }
    g.addEventListener('click',next);
    g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();next();}});
  });
  var libres=MESAS.filter(function(m){return m.st==='libre';}).length;
  $('#planoFree').textContent=libres+(libres===1?' mesa libre':' mesas libres');
}
function showMesa(id){
  var m=mesa(id); if(!m)return;
  var r=null; RES.forEach(function(x){if(x.m===id)r=x;});
  open('Mesa '+id.slice(1),
   '<div class="dl"><dt>Zona</dt><dd>'+m.z+'</dd></div>'+
   '<div class="dl"><dt>Estado</dt><dd>'+NB[m.st]+'</dd></div>'+
   '<div class="dl"><dt>Puestos</dt><dd>'+m.pax+'</dd></div>'+
   '<div class="dl"><dt>Tiempo en mesa</dt><dd>'+(m.t?m.t+' minutos':'—')+'</dd></div>'+
   '<div class="dl" style="border-bottom:0"><dt>Reserva</dt><dd>'+(r?esc(r.n)+' · '+r.h:'sin reserva asociada')+'</dd></div>'+
   '<p class="xs soft" style="margin-top:20px">Al liberar la mesa, el sistema avisa al anfitrión y libera el turno siguiente.</p>',
   '<button class="btn btn-2 btn-s" data-act="Cuenta enviada al punto de venta">Pedir cuenta</button>'+
   '<button class="btn btn-1 btn-s" data-cyc="'+id+'">Cambiar estado</button>');
}
$('#bClearPlano').addEventListener('click',function(){
  MESAS.forEach(function(m){m.st='libre';m.t=0;});
  plano();dash();note('Servicio reiniciado: todas las mesas libres');
});

/* ───────── reservas ───────── */
function reservas(f){
  f=(f||'').toLowerCase();
  $('#tbRes').innerHTML=RES.filter(function(r){return !f||r.n.toLowerCase().indexOf(f)>-1;}).map(function(r){
    var cls=r.st==='Sentada'?'on':(r.st==='Confirmada'?'ring':'hot');
    return '<tr class="cl" data-m="'+r.m+'"><td class="mono">'+r.h+'</td>'+
      '<td><span class="who"><span class="ini">'+ini(r.n)+'</span>'+esc(r.n)+'</span></td>'+
      '<td class="mono">'+r.pax+'</td><td class="mono">Mesa '+r.m.slice(1)+'</td>'+
      '<td><span class="tag '+cls+'">'+r.st+'</span></td>'+
      '<td class="soft">'+esc(r.nota)+'</td></tr>';
  }).join('');
  $$('#tbRes tr').forEach(function(tr){tr.addEventListener('click',function(){showMesa(tr.getAttribute('data-m'));});});
}
$('#qRes').addEventListener('input',function(e){reservas(e.target.value);});

/* ───────── comandas ───────── */
function kds(){
  $('#kds').innerHTML=S.tkt.length?S.tkt.map(function(t,i){
    var cls=t.min>=OBJ?'late':(t.min>=OBJ-5?'warn':'');
    var pc=Math.min(100,Math.round(t.min/OBJ*100));
    var listos=t.items.filter(function(x){return x.ok;}).length;
    return '<article class="tkt '+cls+'"><header><span class="m">Mesa '+t.m.slice(1)+'</span>'+
      '<span class="xs soft">'+t.id+'</span><span class="t">'+t.min+' min</span></header>'+
      '<ul>'+t.items.map(function(x,j){
        return '<li class="'+(x.ok?'done':'')+'"><span class="q">'+x.q+'</span>'+
          '<button data-t="'+i+'" data-i="'+j+'" style="text-align:left;flex:1">'+esc(x.n)+'</button></li>';
      }).join('')+'</ul>'+
      '<div class="tbar"><i class="'+(t.min>=OBJ?'late':'')+'" style="width:'+pc+'%"></i></div>'+
      '<footer><span class="xs soft">'+listos+' de '+t.items.length+' listos</span>'+
      '<button class="btn btn-1 btn-s" data-out="'+i+'" style="margin-left:auto">Servir</button></footer></article>';
  }).join(''):'<p class="small soft">No hay comandas en curso. Use «Simular comanda» para ver el flujo.</p>';
  $$('#kds [data-t]').forEach(function(b){b.addEventListener('click',function(){
    var t=S.tkt[parseInt(b.getAttribute('data-t'),10)], it=t.items[parseInt(b.getAttribute('data-i'),10)];
    it.ok=!it.ok; kds();
  });});
  $$('#kds [data-out]').forEach(function(b){b.addEventListener('click',function(){
    var i=parseInt(b.getAttribute('data-out'),10), t=S.tkt[i];
    var pend=t.items.filter(function(x){return !x.ok;}).length;
    if(pend){note('Faltan '+pend+(pend===1?' plato':' platos')+' por marcar listos en '+t.id);return;}
    S.tkt.splice(i,1); kds(); dash(); note(t.id+' servida a la mesa '+t.m.slice(1));
  });});
}
$('#bNewTkt').addEventListener('click',function(){
  var libres=MESAS.filter(function(m){return m.st!=='libre';});
  var m=libres.length?libres[Math.floor(Math.random()*libres.length)]:MESAS[0];
  var pool=[];
  CARTA.forEach(function(g){g.items.forEach(function(x){if(x.on)pool.push(x.n);});});
  var items=[];
  for(var i=0;i<1+Math.floor(Math.random()*3);i++) items.push({q:1+Math.floor(Math.random()*3),n:pool[Math.floor(Math.random()*pool.length)],ok:false});
  S.tkt.push({id:'C-'+(112+S.tkt.length),m:m.id,min:1,items:items});
  kds(); dash(); note('Comanda nueva de la mesa '+m.id.slice(1));
});

/* ───────── carta ───────── */
function carta(){
  var act=0,tot=0;
  $('#cartaPanel').innerHTML=CARTA.map(function(g,gi){
    return '<div class="menu-grp"><h4 style="font-family:var(--sans);font-size:.6875rem;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin-bottom:6px">'+g.g+'</h4>'+
      '<div class="mrow" style="border-bottom:1px solid var(--line-ui);padding-bottom:8px">'+
      '<span class="xs soft">Plato</span><span class="xs soft">Precio</span><span class="xs soft">Costo</span><span class="xs soft">En carta</span></div>'+
      g.items.map(function(it,ii){
        tot++; if(it.on)act++;
        var margen=Math.round((1-it.c/it.p)*100);
        return '<div class="mrow '+(it.on?'':'off')+'">'+
          '<span class="nm"><span>'+esc(it.n)+'</span><span class="d">'+esc(it.d)+'</span></span>'+
          '<span class="mono">'+money(it.p)+'</span>'+
          '<span class="mono soft">'+money(it.c)+' · '+margen+'%</span>'+
          '<span class="tgl" role="switch" tabindex="0" data-g="'+gi+'" data-i="'+ii+'" aria-checked="'+(it.on?'true':'false')+'" aria-label="'+esc(it.n)+' en carta"></span></div>';
      }).join('')+'</div>';
  }).join('');
  $('#cartaOn').textContent=act+' de '+tot+' activos';
  $$('#cartaPanel .tgl').forEach(function(el){
    function t(){
      var it=CARTA[parseInt(el.getAttribute('data-g'),10)].items[parseInt(el.getAttribute('data-i'),10)];
      it.on=!it.on; carta();
      note(it.n+(it.on?' vuelve a la carta':' retirado de la carta y del punto de venta'));
    }
    el.addEventListener('click',t);
    el.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();t();}});
  });
}

/* ───────── insumos ───────── */
function inv(){
  $('#tbInv').innerHTML=INV.map(function(i){
    var pc=Math.round(i.s/i.m*100), low=pc<45;
    return '<tr><td>'+esc(i.n)+'</td><td class="soft">'+esc(i.pv)+'</td>'+
      '<td class="mono">'+i.s+' '+i.u+'</td>'+
      '<td><span class="lvl '+(low?'low':'')+'"><span class="tr"><i style="width:'+pc+'%"></i></span><span class="xs soft mono">'+pc+'%</span></span></td>'+
      '<td class="mono">'+i.c+' '+i.u+'</td>'+
      '<td><span class="tag '+(pc<20?'hot':(low?'on':'sq'))+'">'+(pc<20?'Reponer hoy':(low?'Bajo':'Suficiente'))+'</span></td></tr>';
  }).join('');
}

/* ───────── configuración ───────── */
function cfg(){
  var t=[['--bg','#15100F'],['--surface','#201618'],['--surface-2','#2C1E1F'],['--ink','#F6EDE2'],['--ink-soft','#BCA794'],['--line','#3A2A28'],['--line-ui','#7A6155'],['--accent','#D9A441'],['--accent-2','#C14B3C']];
  $('#tok').innerHTML=t.map(function(x){return '<div><div class="sw2" style="background:'+x[1]+'"></div><div class="m">'+x[0]+'<br>'+x[1]+'</div></div>';}).join('');
  var sw=[['Reserva en línea pública',1],['Confirmación por WhatsApp',1],['Carta digital con código QR',1],['Facturación electrónica (SRI)',1],['Recorrido 3D del salón',0],['Costeo automático por receta',1]];
  $('#sws').innerHTML=sw.map(function(s){
    return '<div class="sw-row"><span>'+s[0]+'</span><span class="tgl" role="switch" tabindex="0" aria-checked="'+(s[1]?'true':'false')+'" aria-label="'+s[0]+'"></span></div>';
  }).join('');
  $$('#sws .tgl').forEach(function(el){
    function t2(){el.setAttribute('aria-checked', el.getAttribute('aria-checked')==='true'?'false':'true');}
    el.addEventListener('click',t2);
    el.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();t2();}});
  });
}

book();plano();dash();reservas('');kds();carta();inv();cfg();

/* ───────── recorrido con scroll: de la mesa vacía a la cuenta ───────── */
(function(){
  var acts=document.getElementById('recorrido');
  if(!acts) return;
  var CX=600, CY=470;
  var COV=[{x:805,y:470,a:0},{x:600,y:582,a:90},{x:395,y:470,a:180},{x:600,y:358,a:270}];
  var FASES=[['Reserva','19:30'],['Se sientan','19:42'],['Comanda enviada','19:51'],['Platos servidos','20:02'],['Cuenta cerrada','21:06']];
  var TOTAL=186.40;

  document.getElementById('scTable').innerHTML=
     '<ellipse cx="'+CX+'" cy="'+(CY+14)+'" rx="312" ry="158" fill="#1B1314" opacity=".7"/>'
    +'<ellipse cx="'+CX+'" cy="'+CY+'" rx="306" ry="152" fill="#2C1E1F" stroke="#7A6155" stroke-width="1.2"/>'
    +'<ellipse cx="'+CX+'" cy="'+CY+'" rx="272" ry="132" fill="none" stroke="#3A2A28"/>'
    +'<g id="candle" opacity="0"><ellipse cx="'+CX+'" cy="'+CY+'" rx="16" ry="8" fill="none" stroke="#D9A441"/>'
      +'<path d="M'+CX+' '+(CY-10)+'c-7-12 7-18 0-30" stroke="#D9A441" stroke-width="1.6"/></g>';

  var chairs='', covers='';
  COV.forEach(function(c,i){
    var dx=(c.x-CX)*0.42, dy=(c.y-CY)*0.52;
    chairs+='<g class="ch" data-i="'+i+'" opacity="0">'
      +'<ellipse cx="'+(c.x+dx)+'" cy="'+(c.y+dy)+'" rx="40" ry="22" fill="#241819" stroke="#7A6155" stroke-width="1"/></g>';
    covers+='<g class="cv" data-i="'+i+'" opacity="0">'
      +'<ellipse cx="'+c.x+'" cy="'+c.y+'" rx="48" ry="24" fill="#1B1314" stroke="#BCA794" stroke-width="1.1"/>'
      +'<ellipse cx="'+c.x+'" cy="'+c.y+'" rx="34" ry="17" fill="none" stroke="#7A6155"/>'
      +'<g class="food" opacity="0">'
        +'<ellipse cx="'+c.x+'" cy="'+c.y+'" rx="22" ry="11" fill="#C14B3C" opacity=".9"/>'
        +'<ellipse cx="'+(c.x-7)+'" cy="'+(c.y-2)+'" rx="7" ry="4" fill="#D9A441"/>'
      +'</g>'
      +'<ellipse cx="'+(c.x-62)+'" cy="'+(c.y-10)+'" rx="10" ry="6" fill="none" stroke="#D9A441" stroke-width="1"/>'
      +'<path d="M'+(c.x+58)+' '+(c.y-8)+'h22M'+(c.x+58)+' '+(c.y+2)+'h22" stroke="#7A6155" stroke-width="1"/>'
      +'</g>';
  });
  document.getElementById('scCovers').innerHTML=chairs+covers;

  var steam='';
  COV.forEach(function(c,i){
    steam+='<g class="st" data-i="'+i+'" opacity="0" stroke="#D9A441" stroke-width="1.3" fill="none">'
      +'<path d="M'+(c.x-14)+' '+(c.y-18)+'c-9-14 9-22 0-36"/>'
      +'<path d="M'+c.x+' '+(c.y-24)+'c-10-16 10-26 0-42" opacity=".8"/>'
      +'<path d="M'+(c.x+14)+' '+(c.y-18)+'c-9-14 9-22 0-36" opacity=".7"/></g>';
  });
  document.getElementById('scSteam').innerHTML=steam;

  var chairsEl=Array.prototype.slice.call(document.querySelectorAll('#scCovers .ch'));
  var coversEl=Array.prototype.slice.call(document.querySelectorAll('#scCovers .cv'));
  var steamEl=Array.prototype.slice.call(document.querySelectorAll('#scSteam .st'));
  var candle=document.getElementById('candle');
  var billEl=document.getElementById('scBill'), progEl=document.getElementById('actProg');
  var dusk=document.getElementById('skyDusk'), far=document.getElementById('bgFar'), near=document.getElementById('bgNear');

  document.getElementById('scFases').innerHTML=FASES.map(function(f,i){
    return '<div class="fase" data-p="'+(i*0.2)+'"><span class="bx"></span><span>'+f[0]+'</span><span class="dd">'+f[1]+'</span></div>';
  }).join('');
  var fases=Array.prototype.slice.call(document.querySelectorAll('#scFases .fase'));

  var lastP=-1;
  function draw(p){
    if(Math.abs(p-lastP)<0.0015) return;
    lastP=p;
    candle.setAttribute('opacity', p>.06 ? '1':'0');
    /* sillas 8-24% · servicio 24-46% · comida 46-70% · vapor 58-80% · retiro 88-100% */
    var sit=Math.max(0,Math.min(1,(p-.08)/.16));
    var set=Math.max(0,Math.min(1,(p-.24)/.22));
    var food=Math.max(0,Math.min(1,(p-.46)/.24));
    var hot=Math.max(0,Math.min(1,(p-.58)/.18))-Math.max(0,Math.min(1,(p-.82)/.1));
    var clear=Math.max(0,Math.min(1,(p-.88)/.12));
    chairsEl.forEach(function(g,i){ g.setAttribute('opacity', sit*4>i ? '1':'0'); });
    coversEl.forEach(function(g,i){
      g.setAttribute('opacity', set*4>i ? String(1-clear) : '0');
      g.querySelector('.food').setAttribute('opacity', food*4>i ? String(1-clear) : '0');
    });
    steamEl.forEach(function(g,i){ g.setAttribute('opacity', (hot>.1 && food*4>i) ? String(hot*.9) : '0'); });
    /* la cuenta sube con los platos y se cierra al final */
    var bill=TOTAL*Math.max(0,Math.min(1,(p-.3)/.5));
    if(p>.9) bill=TOTAL;
    billEl.textContent='$'+bill.toLocaleString('es-EC',{minimumFractionDigits:2,maximumFractionDigits:2});
    fases.forEach(function(f){ f.classList.toggle('on', p>=parseFloat(f.getAttribute('data-p'))+0.04); });
    progEl.style.width=(p*100).toFixed(1)+'%';
  }
  function drawBg(p,after){
    dusk.style.opacity=(Math.min(1,0.25+Math.sin(p*Math.PI)*0.85)*(1-after)).toFixed(3);
    var g=(window.scrollY||0)/600;
    far.style.transform='translate3d('+(-g*32).toFixed(1)+'px,0,0)';
    near.style.transform='translate3d('+(g*60).toFixed(1)+'px,0,0)';
  }
  var ticking=false;
  function onScroll(){
    if(ticking) return; ticking=true;
    window.requestAnimationFrame(function(){
      var r=acts.getBoundingClientRect();
      var total=acts.offsetHeight-window.innerHeight;
      var pr=total>0 ? (-r.top)/total : 0;
      var cl=Math.max(0,Math.min(1,pr));
      var after=Math.max(0,Math.min(1,(-r.top-total)/(window.innerHeight*0.9)));
      draw(cl); drawBg(cl,after);
      ticking=false;
    });
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  draw(0); onScroll();
})();

})();
