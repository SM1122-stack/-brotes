/* Mapa real de OpenStreetMap para la sección Súper (Leaflet, gratis y sin clave).
   - Busca ciudad, barrio o código postal dentro del país elegido en "Cocino en".
   - Tras encontrar el lugar, busca las tiendas automáticamente.
   - Dibuja un mapa con calles, las bandas de distancia y las tiendas. */
(function(){
var LV='1.9.4',LL=null /* Leaflet se guarda aparte: la app ya usa el nombre L */,M=null,box=null,grp=null,lastKey='';

function iso(){
  try{
    if(typeof country=='string'&&country.length==2)return country.toLowerCase();
    var a=allCodes();for(var i=0;i<a.length;i++)if(rn(a[i])==country)return a[i].toLowerCase();
  }catch(e){}
  return '';
}

function loadL(){
  if(LL)return LL;
  LL=new Promise(function(ok,ko){
    var c=document.createElement('link');c.rel='stylesheet';c.href='https://unpkg.com/leaflet@'+LV+'/dist/leaflet.css';document.head.appendChild(c);
    var s=document.createElement('script');s.src='https://unpkg.com/leaflet@'+LV+'/dist/leaflet.js';
    s.onload=function(){var lf=window.L;ok(lf&&lf.noConflict?lf.noConflict():lf)}; /* devuelve la variable L de la app a su sitio */s.onerror=function(){LL=null;ko(new Error('leaflet'))};
    document.head.appendChild(s);
  });
  return LL;
}

function h(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

function draw(L){
  if(!SHL||!box)return;
  if(!M){
    M=L.map(box,{scrollWheelZoom:false,tap:true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(M);
    grp=L.layerGroup().addTo(M);
  }
  setTimeout(function(){M.invalidateSize()},0);
  var B=shBs(),list=shAll().filter(function(x){return x.la!=null&&x.lo!=null}),
      key=[SHL.lat,SHL.lon,SHR,B.join('|'),list.length,SHX].join(',');
  if(key==lastKey)return;
  var moved=lastKey.split(',').slice(0,3).join(',')!=[SHL.lat,SHL.lon,SHR].join(',');
  lastKey=key;grp.clearLayers();
  for(var i=3;i>=0;i--)L.circle([SHL.lat,SHL.lon],{radius:B[i]*1000,color:BCOL[i],weight:1.5,fillColor:BCOL[i],fillOpacity:.07,interactive:false}).addTo(grp);
  L.circleMarker([SHL.lat,SHL.lon],{radius:8,color:'#fff',weight:2,fillColor:'#6b2d4b',fillOpacity:1}).bindTooltip(h(SHL.label||''),{direction:'top'}).addTo(grp);
  list.forEach(function(x){
    var sel=SHX==x.id,k=(SK[x.k]||SK.supermarket);
    var m=L.circleMarker([x.la,x.lo],{radius:sel?10:7,color:'#fff',weight:2,fillColor:sel?'#6b2d4b':'#2f6b4f',fillOpacity:.95});
    m.bindPopup('<strong>'+h(k[0]+' '+x.n)+'</strong>'+(x.d!=null?'<br>'+x.d.toFixed(1)+' km':'')+(x.ad?'<br>'+h(x.ad):''));
    m.on('click',function(){SHX=x.id;var c=document.getElementById('shc-'+x.id);if(c)c.scrollIntoView({behavior:'smooth',block:'center'})});
    m.addTo(grp);
  });
  if(moved){
    var r=Math.max(SHR||3,B[1]||2)*1000;
    M.fitBounds(L.latLng(SHL.lat,SHL.lon).toBounds(r*2),{padding:[10,10]});
  }
}

function place(){
  var svg=document.querySelector('svg.shmap');
  if(!svg||!SHL)return;
  if(!box){
    box=document.createElement('div');box.id='sh-leaf';
    box.setAttribute('aria-label','Mapa de tu zona con las tiendas cercanas');
    box.style.cssText='width:100%;max-width:420px;height:340px;margin:6px auto 10px;border:1px solid #ead9c8;border-radius:22px;overflow:hidden;z-index:0;position:relative';
  }
  if(box.nextSibling!==svg||box.parentNode!==svg.parentNode)svg.parentNode.insertBefore(box,svg);
  loadL().then(draw).catch(function(){box.innerHTML='<p class="note" style="padding:12px">No se ha podido cargar el mapa. Revisa tu conexión.</p>'});
}

/* Después de cada pintado de la app, coloca el mapa real encima del esquema */
var show0=show;
show=function(){var r=show0.apply(this,arguments);try{place()}catch(e){}return r};

/* Búsqueda de lugar mejorada: país elegido, códigos postales y búsqueda automática de tiendas */
function geo(q,cc,pc){
  var u='https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&accept-language='+encodeURIComponent(lang||'es');
  if(cc)u+='&countrycodes='+cc;
  u+=pc?'&postalcode='+encodeURIComponent(q):'&q='+encodeURIComponent(q);
  return shFetchJ(u);
}
document.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('[data-shgo]');if(!c)return;
  e.stopImmediatePropagation();e.preventDefault();
  var q=((document.getElementById('sh-q')||{}).value||'').trim().slice(0,80);if(!q)return;
  var cc=iso(),pc=/^[0-9A-Za-z][0-9A-Za-z \-]{2,9}$/.test(q)&&/\d/.test(q);
  SH.msg='Buscando…';show();
  (pc?geo(q,cc,true):Promise.resolve([]))
  .then(function(j){return j&&j[0]?j:geo(q,cc,false)})
  .then(function(j){return j&&j[0]?j:geo(q,'',false)})
  .then(function(j){
    if(!j||!j[0]){SH.msg=dt('sgn');show();return}
    var r=j[0],a=r.address||{},
        label=[a.suburb||a.neighbourhood||a.quarter||a.postcode||'',a.city||a.town||a.village||a.municipality||''].filter(Boolean).join(', ')||String(r.display_name||q).split(',').slice(0,2).join(',').trim();
    SH.msg='';
    return shSetLoc(r.lat,r.lon,label).then(function(){
      SHL.city=SHL.city||[a.city||a.town||a.village||'',a.country||''].filter(Boolean).join(', ');
      sv('bsl',SHL);show();shFind();
    });
  })
  .catch(function(){SH.msg=dt('sfail');show()});
},true);

/* Con "Usar mi ubicación", buscar también las tiendas en cuanto se conozca la posición */
document.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('[data-shgeo]');if(!c||!navigator.geolocation)return;
  var before=SHL&&SHL.lat+','+SHL.lon,n=0,t=setInterval(function(){
    n++;var now=SHL&&SHL.lat+','+SHL.lon;
    if(now&&now!=before){clearInterval(t);setTimeout(shFind,400)}
    if(n>40)clearInterval(t);
  },500);
});
})();
