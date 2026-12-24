/* portada v2: filas de la tarjeta que se cambian con un toque */
(function(){
  [].slice.call(document.querySelectorAll('.cv-row[data-opts]')).forEach(function(b){
    var o=b.getAttribute('data-opts').split('|'),i=0,v=b.querySelector('.v'),p=b.getAttribute('data-prices');
    p=p?p.split('|'):null;
    b.addEventListener('click',function(){
      i=(i+1)%o.length;v.textContent=o[i];
      if(p){var el=b.closest('.cv-card').querySelector('.cv-pr b');if(el)el.textContent='$'+p[i];}
    });
  });
})();
