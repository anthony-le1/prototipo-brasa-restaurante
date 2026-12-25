(function(){
  "use strict";
  var RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1 · titulares que suben palabra por palabra detrás de una máscara */
  if(!RM){
    var hs=[].slice.call(document.querySelectorAll('.hero h1.rv, section.band h2.rv'));
    hs.forEach(function(h){
      if(h.children.length) return;                 /* solo titulares de texto plano */
      var words=h.textContent.trim().split(/\s+/);
      if(words.length>26) return;
      h.textContent='';
      words.forEach(function(w,i){
        var s=document.createElement('span'); s.className='w';
        var t=document.createElement('i'); t.textContent=w;
        t.style.transitionDelay=(i*42)+'ms';
        s.appendChild(t); h.appendChild(s);
        if(i<words.length-1) h.appendChild(document.createTextNode(' '));
      });
      h.classList.add('split');
    });
  }

  /* 2 · botón principal con imán: sigue al cursor unos píxeles */
  if(!RM && window.matchMedia('(pointer:fine)').matches){
    [].slice.call(document.querySelectorAll('.hero .btn-1')).forEach(function(b){
      b.classList.add('mag');
      b.addEventListener('pointermove',function(e){
        var r=b.getBoundingClientRect();
        var x=(e.clientX-r.left-r.width/2)*0.22, y=(e.clientY-r.top-r.height/2)*0.38;
        b.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
        b.style.transitionDuration='.12s';
      });
      b.addEventListener('pointerleave',function(){
        b.style.transitionDuration='';
        b.style.transform='';
      });
    });
  }


  /* 4 · movimiento de cámara en el hero: las capas se alejan a distinta velocidad */
  (function(){
    var hero=document.querySelector('.hero'); if(!hero||RM) return;
    var img=hero.querySelector('.hero-img');
    var art=hero.querySelector('svg');
    var copy=hero.querySelector('.wrap');
    var base=art?(parseFloat(getComputedStyle(art).opacity)||1):1;
    if(img){img.style.transformOrigin='50% 56%';img.style.willChange='transform';}
    if(art){art.style.transformOrigin='50% 50%';art.style.willChange='transform,opacity';}
    var tick=false;
    function frame(){
      var h=hero.offsetHeight||1;
      var p=Math.max(0,Math.min(1,(window.scrollY||0)/h));
      if(img) img.style.transform='scale('+(1+p*0.44).toFixed(3)+') translate3d(0,'+(p*-4).toFixed(1)+'%,0)';
      if(art){ art.style.transform='scale('+(1+p*0.95).toFixed(3)+')';
               art.style.opacity=(base*(1-p*0.92)).toFixed(3); }
      if(copy){ copy.style.transform='translate3d(0,'+(p*-72).toFixed(0)+'px,0)';
                copy.style.opacity=Math.max(0,1-p*1.3).toFixed(3); }
      tick=false;
    }
    window.addEventListener('scroll',function(){ if(!tick){tick=true;requestAnimationFrame(frame);} },{passive:true});
    window.addEventListener('resize',frame);
    frame();
  })();

  /* 3 · scroll con inercia (Lenis). Si no carga, el scroll nativo sigue funcionando igual */
  window.addEventListener('load',function(){
    if(RM || !window.Lenis) return;
    try{
      var lenis=new window.Lenis({duration:1.08,smoothWheel:true,
        easing:function(t){return Math.min(1,1.001-Math.pow(2,-10*t));}});
      document.documentElement.classList.add('lenis');
      (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })();
      [].slice.call(document.querySelectorAll('a[href^="#"]')).forEach(function(a){
        var id=a.getAttribute('href');
        if(id.length<2) return;
        a.addEventListener('click',function(e){
          var el=document.querySelector(id);
          if(!el) return;
          e.preventDefault();
          lenis.scrollTo(el,{offset:-76});
        });
      });
    }catch(err){ /* sin inercia, pero la página funciona */ }
  });
})();
