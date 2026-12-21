/* Vídeo explicativo de Brotes en español o inglés.
   Añade una tarjeta en "Hoy" y en "Perfil" y abre el vídeo en una ventana a pantalla completa. */
(function(){
var SRC={es:'brotes-es.mp4',en:'brotes-en.mp4'},POS={es:'brotes-es.jpg',en:'brotes-en.jpg'};
function L(){return (typeof lang=='string'&&lang=='es')?'es':(typeof lang=='string'&&lang!='en'?'es':'en')}
var TX={
  es:{t:'🎬 Cómo funciona Brotes',d:'Un vídeo de 4 minutos que te enseña toda la app. Con subtítulos.',es:'▶ En español',en:'▶ In English',close:'Cerrar',lang:'Idioma del vídeo'},
  en:{t:'🎬 How Brotes works',d:'A 4-minute video showing the whole app. With subtitles.',es:'▶ En español',en:'▶ In English',close:'Close',lang:'Video language'}
};
function card(){
  var x=TX[L()];
  return '<div class="ing lux" id="bv-card"><h3>'+x.t+'</h3><p class="note">'+x.d+'</p>'+
    '<p><button data-bvid="es"'+(L()=='es'?' class="on"':'')+'>'+x.es+'</button> '+
    '<button data-bvid="en"'+(L()=='en'?' class="on"':'')+'>'+x.en+'</button></p></div>';
}
function place(){
  if(typeof tab=='undefined'||(tab!='today'&&tab!='prof'))return;
  var main=document.getElementById('main');if(!main||document.getElementById('bv-card'))return;
  var w=document.createElement('div');w.innerHTML=card();
  var first=main.querySelector('.ing');
  if(tab=='today'&&first&&first.parentNode)first.parentNode.insertBefore(w.firstChild,first);
  else main.appendChild(w.firstChild);
}
var show0=show;
show=function(){var r=show0.apply(this,arguments);try{place()}catch(e){}return r};

var ov=null;
function open(lg){
  var x=TX[L()];
  if(!ov){
    ov=document.createElement('div');ov.id='bv-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(18,36,28,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;gap:10px';
    document.body.appendChild(ov);
  }
  ov.innerHTML='<video id="bv-v" controls playsinline autoplay preload="metadata" poster="'+POS[lg]+'" style="max-width:100%;max-height:calc(100vh - 90px);border-radius:18px;background:#000"><source src="'+SRC[lg]+'" type="video/mp4"></video>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center" aria-label="'+x.lang+'">'+
    '<button data-bvid="es"'+(lg=='es'?' class="on"':'')+'>'+x.es+'</button>'+
    '<button data-bvid="en"'+(lg=='en'?' class="on"':'')+'>'+x.en+'</button>'+
    '<button data-bvclose="1">✕ '+x.close+'</button></div>';
  ov.style.display='flex';document.documentElement.style.overflow='hidden';
  var v=document.getElementById('bv-v');if(v&&v.play){var p=v.play();if(p&&p.catch)p.catch(function(){})}
}
function close(){if(!ov)return;var v=document.getElementById('bv-v');if(v)v.pause();ov.innerHTML='';ov.style.display='none';document.documentElement.style.overflow=''}
document.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('[data-bvid],[data-bvclose]');if(!c)return;
  e.preventDefault();e.stopPropagation();
  if(c.hasAttribute('data-bvclose'))close();else open(c.getAttribute('data-bvid'));
},true);
document.addEventListener('keydown',function(e){if(e.key=='Escape'&&ov&&ov.style.display!='none')close()});
try{place()}catch(e){}
})();
