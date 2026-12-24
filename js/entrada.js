(function(){
  /* Entrada: ingredientes a la sartén, llamarada y plato. Dura unos 4 segundos. */
  var d=document.documentElement,b=document.getElementById('bri'),v=document.getElementById('briV'),fin=false,vivo=false;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||location.hash.length>1){b.remove();return}
  var f='img/fuego'+(innerWidth<innerHeight?'-v':'');b.hidden=false;d.classList.add('br-in');v.poster=f+'.jpg';
  ['mp4','webm'].forEach(function(x){var s=document.createElement('source');s.src=f+'.'+x;s.type='video/'+x;v.appendChild(s)});
  function sale(){if(fin)return;fin=true;d.classList.remove('br-in');b.classList.add('fuera');setTimeout(function(){v.pause();b.remove()},800)}
  v.addEventListener('playing',function(){if(!vivo){vivo=true;b.classList.add('va')}});
  v.addEventListener('timeupdate',function(){if(v.duration&&v.currentTime>v.duration-.42)sale()});
  v.addEventListener('ended',sale);v.lastChild.addEventListener('error',sale);
  document.getElementById('briX').onclick=sale;b.addEventListener('keydown',function(e){if(e.key==='Escape')sale()});
  var p=v.play();if(p&&p.catch)p.catch(function(){setTimeout(function(){if(!vivo)sale()},400)});
  setTimeout(function(){if(!vivo)sale()},3500);setTimeout(sale,9000);
})()
