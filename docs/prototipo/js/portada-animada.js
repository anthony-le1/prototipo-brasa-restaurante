/* Lienzo que se pega a la foto de portada y sigue su encuadre. Coordenadas en píxeles de la foto (W×H). */
function escena(W,H,dibuja,opc){
  opc=opc||{};var hero=document.querySelector('.hero'),med=hero&&hero.querySelector('.hero-media'),im=med&&med.querySelector('.hero-img');if(!im)return null;
  var cv=document.createElement('canvas'),c=cv.getContext('2d');cv.className='esc';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';im.insertAdjacentElement('afterend',cv);
  var RM=matchMedia('(prefers-reduced-motion:reduce)').matches,M={},t=0,ult=0,raf=0,vis=true;
  function mide(){var w=med.clientWidth,h=med.clientHeight,d=Math.min(devicePixelRatio||1,1.5),cw=Math.round(w*d),ch=Math.round(h*d);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
    var k=Math.max(w/W,h/H),op=getComputedStyle(im).objectPosition.split(' '),px=parseFloat(op[0])/100,py=parseFloat(op[1]===undefined?'50':op[1])/100;if(isNaN(px))px=.5;if(isNaN(py))py=.5;
    M={k:k,x:(w-W*k)*px,y:(h-H*k)*py,d:d,x0:-(w-W*k)*px/k,x1:(w-(w-W*k)*px)/k,movil:w<860}}
  function cuadro(dt){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(M.k*M.d,0,0,M.k*M.d,M.x*M.d,M.y*M.d);dibuja(c,t,dt,M)}
  function bucle(ms){raf=0;if(!vis)return;var n=ms/1000,dt=Math.min(.05,n-ult||.016);ult=n;t+=dt;cv.style.transform=im.style.transform;cv.style.transformOrigin=im.style.transformOrigin;cuadro(dt);raf=requestAnimationFrame(bucle)}
  mide();new ResizeObserver(function(){mide();if(RM)cuadro(0)}).observe(med);
  if(RM){setTimeout(function(){cuadro(0)},400);im.addEventListener('load',function(){cuadro(0)});return {quieto:true}}
  new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(bucle)}).observe(hero);
  function pos(e){var r=med.getBoundingClientRect();return {x:(e.clientX-r.left-M.x)/M.k,y:(e.clientY-r.top-M.y)/M.k}}
  if(opc.toca)hero.addEventListener('click',function(e){if(!e.target.closest('button,a,input'))opc.toca(pos(e))});
  return {hasta:function(s,p){/* prueba */vis=false;for(var i=0;i<s*60;i++){t+=1/60;cuadro(1/60)}}};
}
function capas(o){var r={};Object.keys(o).forEach(function(k){r[k]=new Image();r[k].src='img/'+o[k]+'.webp'});return r}
function lista(L){return Object.keys(L).every(function(k){return L[k].complete&&L[k].naturalWidth})}
/* Portada de Brasa: la salsa cae de la cuchara, corre por el plato y sube vapor. Coordenadas en píxeles de img/hero.webp (900×600). */
(function(){
  var W=900,H=600,TAU=6.2832,X0=437,Y0=306.5,Y1=334.5,CICLO=13,VIERTE=9.2,ini=0,masa=0,gotas=[],sal=[],vap=[],ultV=0,ultG=0;
  var LS=capas({s:'salsa'}),GX=360,GY=326,GW=200,GH=116,lz=document.createElement('canvas'),lc=lz.getContext('2d');lz.width=600;lz.height=348;
  function sua(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
  var nube=document.createElement('canvas');nube.width=nube.height=64;(function(){var n=nube.getContext('2d'),g=n.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,246,235,.5)');g.addColorStop(.5,'rgba(255,246,235,.16)');g.addColorStop(1,'rgba(255,246,235,0)');n.fillStyle=g;n.fillRect(0,0,64,64)})();

  function chorro(c,t,f,cola){
    /* f = caudal 0..1 ; cola = desde dónde queda hilo cuando se corta */
    var n=26,y0=Y0+(Y1-Y0)*cola,I=[],D=[],i;if(y0>Y1-2)return;
    for(i=0;i<=n;i++){var q=i/n,y=y0+(Y1-y0)*q,h=(y-Y0)/(Y1-Y0),cae=t*7-h*5.2;
      var w=(1.15+1.05*f)+4.3*Math.exp(-h*7)*(1-cola)+.55*Math.sin(cae*2.1)*h+.4*Math.sin(cae*3.7+1)*h+1.5*Math.exp(-Math.pow((1-h)*5,2));
      if(cola>.02)w*=sua(0,.35,q);
      var x=X0+Math.sin(t*1.7+h*2.2)*.75*h+Math.sin(t*4.3-h*5)*.28*h;I.push([x-w,y]);D.push([x+w,y])}
    c.beginPath();c.moveTo(I[0][0],I[0][1]);I.forEach(function(p){c.lineTo(p[0],p[1])});for(i=n;i>=0;i--)c.lineTo(D[i][0],D[i][1]);c.closePath();
    var g=c.createLinearGradient(X0-4,0,X0+4,0);g.addColorStop(0,'#4a2507');g.addColorStop(.32,'#a9641a');g.addColorStop(.5,'#e3a13c');g.addColorStop(.64,'#9a5312');g.addColorStop(1,'#3a1b05');c.fillStyle=g;c.fill();
    /* brillos que bajan por el hilo */
    c.lineCap='round';for(i=0;i<3;i++){var b=((t*1.55+i/3)%1),yb=y0+(Y1-y0)*b*b,lb=2.5+6*b;c.strokeStyle='rgba(255,232,180,'+(.85*Math.sin(b*3.14)).toFixed(3)+')';c.lineWidth=.95;c.beginPath();c.moveTo(X0-.7+Math.sin(t*1.7+b*2.2)*.7*b,yb);c.lineTo(X0-.7+Math.sin(t*1.7+b*2.2)*.7*b,Math.min(Y1,yb+lb));c.stroke()}
  }
  /* capa brillante sobre la comida: baja en lenguas desde el punto donde cae el hilo */
  function glas(c,t,m,alfa){
    if(!lista(LS)||alfa<.01)return;var w=600,h=348,cx=(X0-GX)*3,i,n=60;
    lc.globalCompositeOperation='source-over';lc.globalAlpha=1;lc.clearRect(0,0,w,h);lc.drawImage(LS.s,0,0,w,h);
    lc.globalCompositeOperation='source-atop';for(i=0;i<2;i++){var b=((t*.16+i/2)%1)*1.5-.25,g=lc.createLinearGradient(0,(b-.12)*h,w*.12,(b+.12)*h);g.addColorStop(0,'rgba(255,214,140,0)');g.addColorStop(.5,'rgba(255,214,140,.30)');g.addColorStop(1,'rgba(255,214,140,0)');lc.fillStyle=g;lc.fillRect(0,0,w,h)}
    lc.globalCompositeOperation='destination-in';lc.fillStyle='#000';lc.beginPath();lc.moveTo(0,0);
    for(i=0;i<=n;i++){var x=i/n*w,d=Math.abs(x-cx)/w,q=Math.max(0,m-.35-d*4.6),v=46+30*Math.sin(x*.045+1)+16*Math.sin(x*.11+2.2);lc.lineTo(x,q<=0?0:8+q*v+5*Math.sin(t*2+x*.05))}
    lc.lineTo(w,0);lc.closePath();lc.fill();
    c.globalAlpha=alfa;c.drawImage(lz,GX,GY,GW,GH);c.globalAlpha=1}
  function vapor(c,t,dt){
    if(t-ultV>.16&&vap.length<26){ultV=t;vap.push({x:400+Math.random()*96,y:372+Math.random()*26,t:0,d:3.2+Math.random()*2,f:Math.random()*6,v:15+Math.random()*13})}
    c.globalCompositeOperation='screen';for(var i=vap.length;i--;){var p=vap[i];p.t+=dt;var q=p.t/p.d;if(q>=1){vap.splice(i,1);continue}var r=15+q*46;c.globalAlpha=.27*Math.sin(q*3.14);c.save();c.translate(p.x+Math.sin(p.t*1.1+p.f)*(5+q*15),p.y-p.t*p.v);c.scale(.62,1.25);c.drawImage(nube,-r,-r,r*2,r*2);c.restore()}
    c.globalAlpha=1;c.globalCompositeOperation='source-over'}

  function dibuja(c,t,dt){
    if(document.documentElement.classList.contains('br-in')){ini=t;return}
    var e=t-ini,m=e%CICLO,vier=m<VIERTE,f=sua(0,.8,m)*(1-sua(VIERTE-1.6,VIERTE,m)),cola=vier?0:sua(0,.45,m-VIERTE);
    var alfa=1;if(m>CICLO-1.8)alfa=1-sua(CICLO-1.8,CICLO-.15,m);
    glas(c,t,m,alfa);
    /* charquito donde cae */
    if(cola<.9){var g=c.createRadialGradient(X0-1,Y1-1,0,X0,Y1,9);g.addColorStop(0,'rgba(246,196,104,.95)');g.addColorStop(.45,'rgba(150,84,20,.85)');g.addColorStop(1,'rgba(70,32,6,0)');c.fillStyle=g;c.beginPath();c.ellipse(X0,Y1+1,(7.5+Math.sin(t*6)*.7)*(1-cola),(3.6+Math.sin(t*6+1)*.35)*(1-cola),0,0,TAU);c.fill()}
    if(cola<1)chorro(c,t,f,cola);
    /* últimas gotas */
    if(!vier&&m<CICLO-1.2&&t-ultG>.62){ultG=t;gotas.push({y:Y0,v:0,r:1.9+Math.random()*.6,c:0})}
    for(var i=gotas.length;i--;){var p=gotas[i];p.c+=dt;if(p.c<.34){var k=p.c/.34;c.fillStyle='#8a4a12';c.beginPath();c.ellipse(X0,Y0+k*2.2,p.r*(.7+.3*k),p.r*k*1.5+.4,0,0,TAU);c.fill();continue}
      p.v+=150*dt;p.y+=p.v*dt;if(p.y>Y1){for(var s=0;s<4;s++)sal.push({x:X0,y:Y1,vx:(Math.random()-.5)*46,vy:-16-Math.random()*26,t:0});gotas.splice(i,1);continue}
      c.fillStyle='#a05b18';c.beginPath();c.ellipse(X0,p.y+2,p.r*.85,p.r*1.35,0,0,TAU);c.fill();c.fillStyle='rgba(255,230,176,.9)';c.beginPath();c.arc(X0-.6,p.y+1.2,.6,0,TAU);c.fill()}
    /* chispitas de salsa al golpear */
    if(vier&&f>.6&&Math.random()<dt*5)sal.push({x:X0,y:Y1,vx:(Math.random()-.5)*44,vy:-18-Math.random()*22,t:0});
    for(i=sal.length;i--;){p=sal[i];p.t+=dt;if(p.t>.42){sal.splice(i,1);continue}p.vy+=170*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.fillStyle='rgba(196,122,38,'+(1-p.t/.42).toFixed(2)+')';c.beginPath();c.arc(p.x,p.y,.85,0,TAU);c.fill()}
    vapor(c,t,dt)}
  /* la cámara abre desde la cuchara */
  var med=document.querySelector('.cov .hero-media');
  function origen(){var w=med.clientWidth,h=med.clientHeight,k=Math.max(w/W,h/H);med.style.transformOrigin=((w-W*k)/2+440*k).toFixed(0)+'px '+((h-H*k)/2+352*k).toFixed(0)+'px'}
  origen();addEventListener('resize',origen);
  window.SALSA=escena(W,H,dibuja,{});
})();
