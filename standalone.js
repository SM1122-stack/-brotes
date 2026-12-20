/* Ajustes de la versión independiente (sin IA): cuenta, menús y PWA */
(function(){
var AC={msg:'',busy:false,name:'',email:''};
if(GR&&GR[3])GR[3][1]=['diary','fit','nut'];
if(tab=='coach'){tab='today';try{localStorage.setItem('btab','today')}catch(e){}}
var impV1=impV;impV=function(){var h=impV1();return h.replace(/<label class="fl">Enlace de una receta[\s\S]*?data-ilink[\s\S]*?<\/button><\/p>/,'').replace(/<label class="fl">[^<]*<input id="im-photo"[^>]*><\/label>/,'')};
function accCard(){var B=window.BrotesAcc,h='<div class="ing lux"><h3>👤 Cuenta (foro y copia en la nube)</h3>';
if(!B.conf())return h+'<p class="note">Esta copia funciona solo en local. El administrador puede activar la cuenta rellenando config.js con los datos de Supabase.</p></div>';
var s=B.get();
if(s.on){if(!AC.name&&!AC.nl){AC.nl=1;B.myName().then(function(n){AC.name=n;show()}).catch(function(){})}
h+='<p>Sesión iniciada como <strong>'+esc(s.email||'tu cuenta')+'</strong>.</p><label class="fl">Nombre visible en el foro<input id="ac-name" maxlength="30" value="'+esc(AC.name||'')+'"></label><p><button data-acn="1">Guardar nombre</button> <button data-aco="1">Cerrar sesión</button></p>'}
else h+='<p class="note">Entra con tu correo. Te enviamos un enlace de un solo uso, sin contraseña. Tu diario, entrenamientos y ajustes siguen en tu móvil salvo que actives la copia en la nube.</p><label class="fl">Correo<input id="ac-mail" type="email" autocomplete="email" value="'+esc(AC.email)+'"></label><p><button data-acm="1" class="on"'+(AC.busy?' disabled':'')+'>Enviarme el enlace</button></p>';
return h+'<p class="meta" role="status">'+esc(AC.msg)+'</p></div>'}
var setV2=setV;setV=function(){return accCard()+setV2()};
document.addEventListener('input',function(e){var t=e.target;if(t.id=='ac-mail')AC.email=t.value;if(t.id=='ac-name')AC.name=t.value});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-acm],[data-aco],[data-acn]');if(!b)return;var B=window.BrotesAcc;
if(b.dataset.aco){B.out();AC={msg:'Sesión cerrada.',busy:false,name:'',email:''};location.reload();return}
if(b.dataset.acn){B.name(String(AC.name||'').trim().slice(0,30)).then(function(){AC.msg='Nombre guardado.';show()}).catch(function(){AC.msg='No se pudo guardar.';show()});return}
var m=String(AC.email||'').trim();if(!/^\S+@\S+\.\S+$/.test(m)){AC.msg='Escribe un correo válido.';show();return}AC.busy=true;AC.msg='Enviando…';show();
B.mail(m).then(function(){AC.busy=false;AC.msg='Listo. Abre el enlace que te hemos enviado, desde este mismo móvil.';show()}).catch(function(){AC.busy=false;AC.msg='No se pudo enviar. Inténtalo más tarde.';show()})});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')==0)window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
if(BrotesAcc.get().on&&typeof CS!='undefined'&&CS.on)setTimeout(function(){try{csPull()}catch(e){}},900);
show();
})();
