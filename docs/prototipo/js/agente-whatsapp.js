/* Agente de WhatsApp: menú + conversación de demostración.
   CFG = {marca, asis, titulo, tel, urg, ops, nodos, kw, vista}. Con tel vacío, wa.me abre WhatsApp con el mensaje escrito y se elige el chat. */
function agenteWA(C){
  var G='<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.07-.12-.27-.2-.57-.34M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z"/></svg>';
  var P={cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',tag:'M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01',pin:'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',chat:'M4 5h16v11H9l-5 4z',doc:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',pulse:'M3 12h4l2.5-7 5 14 2.5-7h4',check:'M4 12.5l5 5L20 6.5',tool:'M14.5 6.5a4 4 0 0 1 5-1l-3 3 1.5 1.5 3-3a4 4 0 0 1-5.5 5L8 19.500a2 2 0 0 1-3-3L12.500 9a4 4 0 0 1 2-2.500z',user:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',bed:'M3 18v-8M3 14h18v4M21 14a4 4 0 0 0-4-4h-6v4M7 12.500h.01',boat:'M4 16h16l-2 4H6zM11 3v13M11 4l7 9h-7',home:'M4 11l8-7 8 7v9H4z',star:'M12 3l2.200 6.800H21l-5.500 4.200 2 7L12 17l-5.500 4 2-7L3 9.800h6.800z',cut:'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.500 7.500L20 19M8.500 16.500L20 5',spark:'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 16v4M17 18h4',tel:'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',x:'M6 6l12 12M18 6L6 18',back:'M15 5l-7 7 7 7',go:'M9 5l7 7-7 7',send:'M4 12l16-8-6 16-3-6z'};
  function ic(k,c){return '<svg class="l'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+P[k]+'"/></svg>'}
  function wl(m){return 'https://wa.me/'+(C.tel||'')+'?text='+encodeURIComponent(m)}
  var r=document.createElement('div'); r.className='wa'; r.id='wa';
  r.innerHTML='<button class="wa-fab" type="button" aria-label="Abrir WhatsApp de '+C.marca+'" aria-expanded="false" aria-controls="waP">'+G+ic('x')+'</button>'+
  '<div class="wa-p" id="waP" role="dialog" aria-label="Atención por WhatsApp de '+C.marca+'">'+
   '<div class="wa-h"><button class="wa-ib wa-back" type="button" aria-label="Volver a las opciones">'+ic('back')+'</button><p><b>'+C.marca+'</b><br>'+C.asis+'</p><button class="wa-ib wa-x" type="button" aria-label="Cerrar">'+ic('x')+'</button></div>'+
   '<div class="wa-m"><div class="wa-s"><h2>'+C.titulo+'</h2>'+(C.urg?'<button class="wa-u" type="button" data-k="'+C.urg[0]+'">'+ic('pulse')+C.urg[1]+'</button>':'')+
    C.ops.map(function(o){return '<button class="wa-o" type="button" data-k="'+o[0]+'">'+ic(o[1])+'<span>'+o[2]+'</span>'+(o[3]?'<small>'+o[3]+'</small>':'')+ic('go','c')+'</button>'}).join('')+
    '<button class="wa-o" type="button" data-k="libre">'+ic('spark')+'<span>Pregúntale al asistente</span>'+ic('go','c')+'</button></div>'+
    '<div class="wa-f"><a target="_blank" rel="noopener" href="'+wl('Hola, '+C.marca+'. Quisiera más información.')+'">'+G+'Escribir directo</a><button type="button" data-k="llamar">'+ic('tel')+'Llamar</button></div></div>'+
   '<div class="wa-c"><div class="wa-log" role="log" aria-live="polite"></div><div class="wa-q"></div><form class="wa-in"><input type="text" aria-label="Escribe tu mensaje" placeholder="Escribe tu mensaje" autocomplete="off" maxlength="200"><button type="submit" aria-label="Enviar">'+ic('send')+'</button></form></div></div>';
  document.body.appendChild(r);
  var q=function(s){return r.querySelector(s)}, fab=q('.wa-fab'), log=q('.wa-log'), qs=q('.wa-q'), inp=q('.wa-in input'), ctx={}, tk=0;
  var N=Object.assign({
    libre:{t:'Hola, soy el asistente de '+C.marca+'. Cuéntame qué necesitas y te respondo al momento.',o:C.ops.slice(0,3).map(function(o){return [o[2],o[0]]})},
    persona:{t:'Claro, te paso con una persona del equipo. En horario de atención suele responder en pocos minutos.',w:'Hola, quiero hablar con una persona del equipo.'},
    llamar:{t:'En la versión final este botón marca directo al número del local desde el celular. Mientras tanto puedes escribirnos.',w:'Hola, ¿me pueden llamar por favor?'},
    nose:{t:'Eso prefiero confirmarlo con el equipo para no darte un dato equivocado. ¿Te paso con una persona?',o:[['Sí, por favor','persona'],['Ver opciones','menu']]}
  },C.nodos);
  function bub(t,c){var d=document.createElement('div');d.className='wa-b '+c;d.textContent=t;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
  function val(v){return typeof v==='function'?v(ctx):v}
  function ir(k){
    if(k==='menu'){menu();return}
    var n=N[k]||N.nose, my=++tk; qs.innerHTML=''; r.classList.add('chat');
    if(n.do) n.do(ctx);
    var d=document.createElement('div');d.className='wa-b i t';d.innerHTML='<i></i><i></i><i></i>';log.appendChild(d);log.scrollTop=log.scrollHeight;
    setTimeout(function(){ d.remove(); if(my!==tk)return; bub(val(n.t),'i');
      (val(n.o)||[]).forEach(function(o){var b=document.createElement('button');b.type='button';b.textContent=o[0];b.onclick=function(){bub(o[0],'o'); if(o[2])ctx[o[2]]=o[0]; ir(o[1])};qs.appendChild(b)});
      if(n.w){var a=document.createElement('a');a.target='_blank';a.rel='noopener';a.href=wl(val(n.w));a.innerHTML=G+'Seguir en WhatsApp';qs.appendChild(a)}
      if(!n.o){var m=document.createElement('button');m.type='button';m.textContent='Ver opciones';m.onclick=menu;qs.appendChild(m)}
      log.scrollTop=log.scrollHeight; },700);
  }
  function menu(){tk++;r.classList.remove('chat');log.innerHTML='';qs.innerHTML='';for(var k in ctx)delete ctx[k]}
  function abre(k,dicho){r.classList.add('open');fab.setAttribute('aria-expanded','true');fab.setAttribute('aria-label','Cerrar WhatsApp'); if(k){menu(); if(dicho)bub(dicho,'o'); ir(k)} setTimeout(function(){q(k?'.wa-back':'.wa-x').focus({preventScroll:true})},60)}
  function cierra(){r.classList.remove('open');fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-label','Abrir WhatsApp de '+C.marca);fab.focus({preventScroll:true})}
  fab.onclick=function(){r.classList.contains('open')?cierra():abre()}; q('.wa-x').onclick=cierra; q('.wa-back').onclick=menu;
  r.addEventListener('keydown',function(e){if(e.key==='Escape')cierra()});
  r.addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b)return;var k=b.dataset.k;if(k!=='libre'&&k!=='llamar'){var s=b.querySelector('span');bub(s?s.textContent:b.textContent,'o')}ir(k)});
  q('.wa-in').addEventListener('submit',function(e){e.preventDefault();var t=inp.value.trim();if(!t)return;inp.value='';bub(t,'o');
    var s=t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),k='nose';
    C.kw.concat([[/persona|humano|asesor|alguien/,'persona'],[/llam|telefono/,'llamar'],[/^(hola|buen)/,'libre']]).some(function(p){if(p[0].test(s)){k=p[1];return true}});ir(k)});
  if(C.oculta){var h=document.querySelector(C.oculta);if(h){var f=function(){r.hidden=h.offsetParent!==null};new MutationObserver(f).observe(h,{attributes:true});new MutationObserver(f).observe(document.body,{attributes:true});f()}}
  return {abrir:abre,cerrar:cierra,nota:function(t){bub(t,'i')}};
}
window.WA=agenteWA({marca:'Brasa',asis:'Restaurante',titulo:'¿Te guardamos una mesa?',oculta:'#v-app',urg:null,
ops:[['mesa','cal','Reservar mesa'],['carta','doc','La carta'],['alergia','check','Alergias y dietas'],['grupo','user','Grupos y eventos'],['ubica','pin','Horario y ubicación']],
nodos:{
mesa:{t:'Con gusto. ¿Cuántas personas serán?',o:[['2','hora','n'],['4','hora','n'],['6 o más','grupo','n']]},
hora:{t:'¿A qué hora los esperamos esta noche?',o:[['19:30','zona','h'],['20:00','zona','h'],['21:30','zona','h']]},
zona:{t:'¿Dónde prefieres sentarte?',o:[['Salón','ok','z'],['Terraza','ok','z'],['Barra','ok','z']]},
ok:{t:function(c){return 'Mesa para '+c.n+' a las '+c.h+' en '+c.z.toLowerCase()+'. La guardamos 15 minutos después de la hora.'},w:function(c){return 'Hola Brasa, confirmo mesa para '+c.n+' a las '+c.h+' en '+c.z.toLowerCase()+'.'}},
carta:{t:'Lomo a la brasa, $24\nCeviche de corvina, $16\nChocolate de Vinces, $11\n\nEl menú completo sale en $38 por persona.',o:[['Reservar mesa','mesa'],['Tengo una alergia','alergia']]},
alergia:{t:'Avísanos antes y la cocina lo marca en tu comanda. Por seguridad, la confirmación la da siempre el chef, no yo.',w:'Hola Brasa, tengo una alergia y quiero consultar la carta.'},
grupo:{t:'Para grupos de 6 o más armamos menú y mesa larga. Cuéntanos fecha y número de personas.',w:'Hola Brasa, quiero reservar para un grupo.'},
ubica:{t:'Estamos en Quito. Abrimos de martes a domingo desde las 12:30, y la cocina cierra a las 22:30.',w:'Hola Brasa, ¿me comparten la ubicación?'}},
kw:[[/alerg|celia|vegan|vegeta|gluten|mani/,'alergia'],[/grupo|event|cumple/,'grupo'],[/carta|menu|plato|preci|cuesta/,'carta'],[/hora|direc|donde|ubica|abren/,'ubica'],[/mesa|reserv/,'mesa']]});
