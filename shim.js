/* Puente mínimo: ofrece a Brotes la base de datos, la cuenta y las descargas
   fuera de Claude. Usa la API REST de Supabase, sin librerías. Sin IA. */
(function(){
var C=window.BROTES_CFG||{},LS='sbsess',A={tok:'',rt:'',exp:0,uid:'',email:''};
function lsg(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lss(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
function jwt(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch(e){return {}}}
function setS(o){A.tok=o.access_token||'';A.rt=o.refresh_token||'';var p=jwt(A.tok);A.uid=p.sub||'';A.email=p.email||'';A.exp=(p.exp||0)*1000;lss(LS,A.tok?JSON.stringify({t:A.tok,r:A.rt}):null)}
function conf(){return !!(C.url&&C.key)}
(function boot(){var h=location.hash||'';if(h.indexOf('access_token=')>-1){var q={};h.slice(1).split('&').forEach(function(x){var i=x.indexOf('=');q[x.slice(0,i)]=decodeURIComponent(x.slice(i+1))});if(q.access_token){setS(q);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}return}}
var s=lsg(LS);if(s){try{var o=JSON.parse(s);setS({access_token:o.t,refresh_token:o.r})}catch(e){}}})();
async function refresh(){if(!A.rt)return false;try{var r=await fetch(C.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:A.rt})});if(!r.ok){setS({});return false}setS(await r.json());return true}catch(e){return false}}
async function ok(){if(!conf()||!A.tok)return false;if(Date.now()>A.exp-60000)return await refresh();return true}
async function rest(path,o){o=o||{};if(!(await ok()))throw new Error('auth');var h={apikey:C.key,Authorization:'Bearer '+A.tok,'Content-Type':'application/json'};if(o.prefer)h.Prefer=o.prefer;var r=await fetch(C.url+'/rest/v1/'+path,{method:o.method||'GET',headers:h,body:o.body?JSON.stringify(o.body):undefined});if(r.status==401){if(await refresh())return rest(path,o)}if(!r.ok)throw new Error('http '+r.status);var t=await r.text();return t?JSON.parse(t):null}
function split(p){var i=p.lastIndexOf('/');return {col:p.slice(0,i),id:p.slice(i+1)}}
function snap(row){return {id:row.id,exists:true,data:function(){return row.data},metadata:{fromCache:false}}}
function rid(){var a=new Uint8Array(12);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(v){return ('0'+v.toString(16)).slice(-2)}).join('')}
function docRef(p){var s=split(p),enc=encodeURIComponent(p);return {id:s.id,
get:async function(){var r=await rest('docs?path=eq.'+enc+'&select=id,data');return r&&r[0]?snap(r[0]):{id:s.id,exists:false,data:function(){return undefined},metadata:{fromCache:false}}},
set:async function(d){await rest('docs?on_conflict=path',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:{path:p,col:s.col,id:s.id,data:d,updated_at:new Date().toISOString()}})},
update:async function(d){var g=await this.get(),b=g.exists?g.data():{};await rest('docs?path=eq.'+enc,{method:'PATCH',prefer:'return=minimal',body:{data:Object.assign({},b,d),updated_at:new Date().toISOString()}})},
delete:async function(){await rest('docs?path=eq.'+enc,{method:'DELETE',prefer:'return=minimal'})}}}
function query(col,ord,lim){return {
orderBy:function(f,d){return query(col,{f:f,d:d||'asc'},lim)},
limit:function(n){return query(col,ord,n)},
get:async function(){var u='docs?col=eq.'+encodeURIComponent(col)+'&select=id,data'+(ord?'&order=data->'+ord.f+'.'+ord.d:'')+'&limit='+(lim||1000);var r=await rest(u)||[];return {docs:r.map(snap),metadata:{fromCache:false}}},
add:async function(d){var id=rid();await docRef(col+'/'+id).set(d);return {id:id}},
onSnapshot:function(cb,err){var q=this,alive=true,busy=false;async function t(){if(!alive||busy||document.visibilityState=='hidden')return;busy=true;try{cb(await q.get())}catch(e){if(err)err(e)}busy=false}t();var iv=setInterval(t,8000);document.addEventListener('visibilitychange',t);return function(){alive=false;clearInterval(iv);document.removeEventListener('visibilitychange',t)}}}}
var DB={collection:function(p){return query(p)},doc:docRef};
var ME=null;
async function me(){if(ME&&ME.id==A.uid)return ME;var r=await rest('profiles?id=eq.'+A.uid+'&select=id,name,is_admin');ME=r&&r[0]||{id:A.uid,name:'',is_admin:false};return ME}
var US={id:async function(){return A.uid},canEdit:async function(){return !!(await me()).is_admin},can:async function(){return true},
profiles:async function(ids){var r=await rest('profiles?id=in.('+ids.map(encodeURIComponent).join(',')+')&select=id,name')||[],o={};r.forEach(function(x){o[x.id]={name:x.name||''}});return o}};
var DL={save:async function(o){var b=new Blob([o.data],{type:'text/plain;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=o.filename||'brotes.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}};
window.claude={use:async function(n){if(n=='downloads')return DL;if(n=='db')return (conf()&&A.tok)?DB:null;if(n=='user')return (conf()&&A.tok)?US:null;return null}};
window.BrotesAcc={conf:conf,get:function(){return {on:!!A.tok,uid:A.uid,email:A.email}},
mail:async function(email){var r=await fetch(C.url+'/auth/v1/otp',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({email:email,create_user:false,options:{emailRedirectTo:location.origin+location.pathname}})});if(!r.ok)throw new Error('otp')},
out:function(){setS({});ME=null},
name:async function(n){await rest('profiles?id=eq.'+A.uid,{method:'PATCH',prefer:'return=minimal',body:{name:n}});ME=null},
myName:async function(){return (await me()).name||''}};
})();
