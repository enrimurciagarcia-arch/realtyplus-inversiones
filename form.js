/* Apartado «Invertir o vender»: territorio, contacto rápido y solicitud por pasos. Al enviar se abre el correo de la persona con los datos ya escritos. */
{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
$('#logo').src=RP.logo;$$('.logob').forEach(x=>x.src=RP.logoB);
let pais='',cur=0,max=0,modo='c';
const f=$('#f'),todos=[...f.querySelectorAll('.step')],nav=$('#stepper'),CN=RP.cn,ORD0=['VE','DO','US','MX','CO','AR','CL','PY','ES','GR'];
let ORD=ORD0;const ve=()=>pais==='VE',steps=()=>todos.filter(x=>ve()||!x.dataset.title.startsWith('Verif'));
const SH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>';
$('#lof').innerHTML=[['Lista SDN de la OFAC','Solicitante, empresa y beneficiarios finales, incluidos los programas de sanciones sobre Venezuela.'],['Listas de la UE, la ONU y el Reino Unido','Listas consolidadas de sanciones internacionales.'],['Personas expuestas políticamente','Cargos públicos, familiares directos y socios cercanos.'],['Origen de los fondos','Justificación documental del capital propio.']].map(x=>'<li>'+SH+'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div></li>').join('');
function ver(vuela=true){
 const esp=!!CN[pais];$('#vnota').hidden=$('#obar').hidden=$('#ofac').hidden=!ve();
 $('#pleg').textContent=ve()?'Las operaciones relacionadas con Venezuela se realizan de acuerdo con la normativa de sanciones aplicable, incluidas las licencias de la OFAC cuando sean necesarias. La OFAC no revisa ni avala solicitudes particulares.':'Las operaciones se realizan de acuerdo con la normativa aplicable en cada país.';
 $('#ubicacion').placeholder=ve()?'Estado y ciudad, p. ej. Nueva Esparta, Porlamar':esp?'Región y ciudad':'País y ciudad';
 const sc=f.querySelector('[name=sector]:checked');if(ve()?!['hotel','oil'].includes(sc.value):sc.value==='oil')$('#s-hotel').checked=true;
 actualiza();
 cur=Math.min(cur,steps().length-1);max=Math.min(max,steps().length-1);paint();
 if(vuela)globo.lugar(esp?pais:'');
}
function setPais(c,vuela){pais=c;ver(vuela)}
const inicioForm=()=>{$('#fin').hidden=true;cur=max=0;setModo(modo)};
/* ---------- elegir tipo y país: no crece aunque crezca la cartera ---------- */
let selT=[],q='comprar',R=[],RS=[];
const plano=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(), ESC=x=>String(x).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const CONT={};'ES GR PT IT FR DE GB IE NL BE CH AT PL RO BG HR HU CZ SE NO DK FI CY MT AD MC LU ME AL RS'.split(' ').forEach(c=>CONT[c]='Europa');'AE SA QA OM BH KW'.split(' ').forEach(c=>CONT[c]='Oriente Medio');const cuenta=(n)=>n+(n===1?' activo':' activos');
const pT={busca:'Buscar un tipo',corto:'Tipo de activo',todo:'Cualquier tipo de activo',multi:true,todos:n=>'Ver los '+n+' tipos',tit:()=>q==='comprar'?'¿Qué tipo de activo le interesa?':q==='vender'?'¿Qué quiere vender?':'¿Qué quiere financiar?',
 items:()=>{const l=tipos().map(x=>({v:x.n,t:x.n,d:cuenta(x.c),top:1}));return [...l,{v:'Otro',t:'Otro tipo de activo',fijo:1}]},
 sel:()=>selT,set:v=>{selT=!v?[]:selT.includes(v)?selT.filter(x=>x!==v):[...selT,v];actualiza()}};
const pP={busca:'Buscar un país',corto:'País',todo:'Cualquier país',todos:n=>'Ver los '+n+' países',tit:()=>'¿En qué país?',
 items:()=>{const l=ORD.map(c=>({v:c,t:CN[c],n:RP.act.filter(a=>a[2]===c).length,g:CONT[c]||'América',top:1})).sort((a,b)=>b.n-a.n);l.forEach(x=>x.d=cuenta(x.n));
  return [...l,{v:'otro',t:'Otro país',fijo:1}]},
 sel:()=>pais?[pais]:[],set:v=>setPais(v===pais?'':v)};
const nombre=(p,v)=>(p.items().find(x=>x.v===v)||{t:v}).t;
const texto=p=>{const l=p.sel();return !l.length?p.todo:l.length<3?l.map(v=>nombre(p,v)).join(' y '):nombre(p,l[0])+' y '+(l.length-1)+' más'};
const FL='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',LU='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>';
function nodo(c,h=''){const d=document.createElement('div');d.className=c;d.innerHTML=h;return d}
function caja(p,al){const d=nodo('cj',(p.busca?'<div class="bq">'+LU+'<input type="search" placeholder="'+p.busca+'" aria-label="'+p.busca+'" autocomplete="off"></div>':'')+'<div class="ls"></div>'),i=d.querySelector('input'),ls=d.querySelector('.ls');
 const b=x=>'<button type="button" data-v="'+ESC(x.v)+'" aria-pressed="'+(x.v?p.sel().includes(x.v):!p.sel().length)+'"><span>'+ESC(x.t)+'</span>'+(x.d?'<b>'+x.d+'</b>':'')+'</button>';
 d.pon=()=>{const t=plano(i?i.value.trim():''),y=ls.scrollTop,foc=ls.contains(document.activeElement)?document.activeElement.dataset.v:null,all=p.items(),l=all.filter(x=>!x.fijo&&plano(x.t+' '+window.T(x.t)).includes(t)),fi=all.filter(x=>x.fijo);let h=t||!p.todo?'':b({v:'',t:p.todo});
  const gs=all.length>14?[...new Set(l.map(x=>x.g).filter(Boolean))]:[];
  if(gs.length&&!t)gs.sort((a,b)=>l.filter(x=>x.g===b&&x.n).length-l.filter(x=>x.g===a&&x.n).length).forEach(g=>h+='<h4>'+g+'</h4>'+l.filter(x=>x.g===g).map(b).join(''));else h+=l.map(b).join('');
  if(!l.length)h+='<p>No está en la lista, pero podemos estudiarlo.</p>';ls.innerHTML=h+fi.map(b).join('');ls.scrollTop=y;if(foc!=null){const k=[...ls.querySelectorAll('button')].find(x=>x.dataset.v===foc);k&&k.focus({preventScroll:true})}};
 ls.onclick=e=>{const k=e.target.closest('[data-v]');if(k){p.set(k.dataset.v);al&&al()}};
 if(i){i.oninput=()=>{ls.scrollTop=0;d.pon()};i.onkeydown=e=>{const k=[...ls.querySelectorAll('button')];if(e.key==='Enter'){e.preventDefault();if(i.value&&k[0])k[0].click()}else if(e.key==='ArrowDown'&&k[0]){e.preventDefault();k[0].focus()}}}
 ls.onkeydown=e=>{if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();const k=[...ls.querySelectorAll('button')],n=k.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);if(n<0)i&&i.focus();else k[n]&&k[n].focus()};
 d.abre=()=>{if(i)i.value='';d.pon();ls.scrollTop=0;if(i&&matchMedia('(hover:hover)').matches)i.focus({preventScroll:true})};return d}
const cierra=()=>$$('.pop').forEach(x=>x.hidden||x.cerrar());
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.bs'))cierra()});
/* un campo con buscador dentro: país en «Presentar una operación» */
function buscador(p,reg){const d=nodo('bs','<p class="tt"></p><button type="button" class="campo" aria-expanded="false"><span></span>'+FL+'</button>'),k=d.querySelector('.campo'),c=caja(p,()=>p.multi||c.cerrar(true));c.classList.add('pop');c.hidden=true;d.append(c);
 c.cerrar=f=>{c.hidden=true;k.setAttribute('aria-expanded',false);f&&k.focus()};k.onclick=()=>{if(!c.hidden)return c.cerrar();cierra();c.hidden=false;k.setAttribute('aria-expanded',true);c.abre()};
 d.addEventListener('keydown',e=>{if(e.key==='Escape'&&!c.hidden){e.stopPropagation();c.cerrar(true)}});
 reg.push(()=>{const t=p.tit();d.querySelector('.tt').textContent=t;k.setAttribute('aria-label',t+' '+texto(p));k.firstElementChild.textContent=texto(p);k.classList.toggle('si',!!p.sel().length);if(!c.hidden)c.pon()});return d}
/* los seis principales a la vista y el resto en una ventana */
function principales(p,reg){const d=nodo('g','<p class="tt"></p><div class="chips"></div>'),ch=d.querySelector('.chips');
 ch.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('mas'))ventana(p);else{p.set(b.dataset.v);const n=[...ch.children].find(x=>x.dataset.v===b.dataset.v);n&&n.focus()}};
 reg.push(()=>{const all=p.items().filter(x=>!x.fijo),vis=all.slice(0,6);if(all.length<=6)vis.push(...p.items().filter(x=>x.fijo).map(x=>({...x,t:'Otro'})));p.sel().forEach(v=>vis.some(x=>x.v===v)||vis.push({v,t:nombre(p,v)}));d.querySelector('.tt').textContent=p.tit();
  ch.innerHTML=vis.map(x=>'<button type="button" class="chip-b" data-v="'+ESC(x.v)+'" aria-pressed="'+p.sel().includes(x.v)+'">'+ESC(x.t)+'</button>').join('')+(all.length>6?'<button type="button" class="chip-b mas" aria-haspopup="dialog">'+p.todos(all.length)+'</button>':'')});return d}
function ventana(p){const D=$('#dlg');D.innerHTML='<div class="dh"><h3 id="dlg-t">'+p.tit()+'</h3><button type="button" class="x" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
 const c=caja(p),pie=nodo('dp','<span aria-live="polite"></span><button type="button" class="btn btn-red">Listo</button>'),f=()=>{c.pon();pie.firstChild.textContent=texto(p)};D.append(c,pie);R.push(f);pie.lastChild.onclick=D.querySelector('.x').onclick=()=>D.close();D.onclick=e=>{if(e.target===D)D.close()};D.onclose=()=>{R=R.filter(x=>x!==f)};D.showModal();c.abre();f()}
function actualiza(){[...R,...RS].forEach(f=>f())}
function monta(){R=[];$('#eleg').replaceChildren(principales(pT,R),principales(pP,R));actualiza()}
function catalogos(){const h=[...new Set(RP.act.map(a=>a[2]))];ORD=[...ORD0.filter(c=>h.includes(c)),...h.filter(c=>!ORD0.includes(c))];actualiza()}
addEventListener('catalogo',catalogos);
function ponQ(v){q=v;$('#fr [value='+v+']').checked=true}
$('#fr').addEventListener('change',e=>{if(e.target.name==='q'){ponQ(e.target.value);actualiza()}});
const val=n=>n==='terr'?(ve()?'ve':'mundo'):(f.querySelector('[name="'+n+'"]:checked')||{}).value;
function cond(){f.querySelectorAll('[data-if]').forEach(el=>{const [n,v]=el.dataset.if.split('=');el.hidden=!v.split('|').includes(val(n))});
 const nose=val('objetivo')==='nose';f.querySelectorAll('[data-tag-nose]').forEach(t=>{t.dataset.d=t.dataset.d||t.textContent;t.textContent=nose?t.dataset.tagNose:t.dataset.d})}
function paint(){cond();const l=steps();todos.forEach(x=>x.hidden=x!==l[cur]);
 nav.innerHTML=l.map((x,i)=>'<button type="button" data-i="'+i+'" class="'+(i===cur?'on':i<cur?'done':'')+'" aria-label="Paso '+(i+1)+': '+x.dataset.title+'"'+(i===cur?' aria-current="step"':'')+'><span class="d">'+(i+1)+'</span><span class="t">'+x.dataset.title+'</span></button>').join('');
 $('#back').style.visibility=cur?'visible':'hidden';$('#count').textContent='Paso '+(cur+1)+' de '+l.length;$('#next').textContent=cur===l.length-1?'Enviar solicitud':'Continuar'}
nav.onclick=e=>{const b=e.target.closest('[data-i]');if(b&&+b.dataset.i<=max){cur=+b.dataset.i;paint()}};
function ok(sc){for(const el of sc.querySelectorAll('[required]')){if(el.closest('[hidden]'))continue;if(!el.checkValidity()){el.reportValidity();el.focus();return false}}return true}
const top=()=>$('#tarj').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
$('#next').onclick=()=>{if(!ok(steps()[cur]))return;if(cur<steps().length-1){cur++;max=Math.max(max,cur);paint();top()}else fin('s')};
$('#back').onclick=()=>{cur--;paint();top()};
f.addEventListener('submit',e=>{e.preventDefault();$('#next').click()});
f.addEventListener('change',e=>{cond();if(e.target.type==='file')e.target.closest('.drop').querySelector('.fname').textContent=e.target.files[0]?e.target.files[0].name:''});
f.querySelectorAll('.money input[inputmode]').forEach(i=>i.oninput=()=>{const d=i.value.replace(/\D/g,'');i.value=d?Number(d).toLocaleString('de-DE'):''});
$('#fr').addEventListener('submit',e=>{e.preventDefault();if(ok(e.target))fin('c')});
function setModo(m){modo=m;$('#fin').hidden=true;$('.modo').hidden=false;cierra();$('#rap').hidden=m!=='c';$('#comp').hidden=m!=='s';$('#tab-c').setAttribute('aria-selected',m==='c');$('#tab-s').setAttribute('aria-selected',m==='s')}
$('#tab-c').onclick=()=>setModo('c');$('#tab-s').onclick=()=>setModo('s');
const DESTINO=['alberto.murcia','realty-plus.es'].join('@');
function cuerpo(m){const v=i=>{const e=document.getElementById(i);return e&&!e.disabled&&!e.closest('[data-if][hidden]')?e.value.trim():''},op=n=>{const e=(m==='c'?$('#fr'):f).querySelector('[name="'+n+'"]:checked');if(!e)return '';const l=e.closest('label');return (l.querySelector('b')||l.querySelector('span:not(:empty)')).textContent.trim()};
 const l=m==='c'?[['Activo',activo],...(activo?[]:[['Qué quiere hacer',op('q')],['Tipo de activo',texto(pT)],['País',texto(pP)]]),['Nombre',v('r-n')],['Empresa',v('r-e')],['Correo',v('r-m')],['Teléfono',v('r-t')],['Mensaje',v('r-x')]]:[['Objetivo',op('objetivo')],['Sector',op('sector')],['País',texto(pP)],['Ubicación',v('ubicacion')],['Valor actual',v('valor')],['Financiación que necesita',v('importe')],['Precio deseado',v('precio')],['Inversión que necesita',v('inversion')],['Nombre',v('nombre')],['Empresa',v('empresa')],['Cliente',v('cliente')],['Correo',v('email')],['Teléfono',v('tel')],['País de residencia',v('residencia')],['Descripción',v('desc')],['Cargo público',op('pep')],['Negocios con el Estado o empresas públicas',op(ve()?'estado-vz':'estado-mu')],['Vínculo con listas de sanciones',op('sanc')]];
 return l.filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\r\n')}
function mandar(m){const u='mailto:'+DESTINO+'?subject='+encodeURIComponent('Web de inversiones: '+(m==='s'?'operación'+(ve()?' en Venezuela':''):activo?'interés en '+activo:'contacto'))+'&body='+encodeURIComponent(cuerpo(m));$('#correo').href=u;$('#correo').click()}
function fin(m){$('#rap').hidden=$('#comp').hidden=true;$('.modo').hidden=true;$('#aviso').hidden=true;const x=$('#fin');x.hidden=false;x.querySelector('h2').textContent='Gracias por su interés';x.querySelector('p').textContent='Se abre su correo con los datos ya escritos. Pulse enviar para que nos lleguen. Si no se abre, llámenos al +34 911 107 727.';mandar(m);x.querySelector('ol').innerHTML=(m==='s'?ve()?['Contrastamos los datos con la lista SDN de la OFAC, las listas de la UE y la ONU, y las de personas expuestas políticamente.','Si la supera, un analista le pide la documentación del activo.','Con el análisis completo, recibe una propuesta.']:['Un analista revisa los datos de la operación.','Le pide la documentación del activo.','Con el análisis completo, recibe una propuesta.']:['Le contactamos por correo o teléfono.',...(ve()?['Antes de ver fichas o precios, hacemos la verificación OFAC.']:[]),'Le presentamos los activos que encajan con lo que busca.']).map(t=>'<li>'+t+'</li>').join('');top();x.querySelector('h2').focus({preventScroll:true})}
$('#otra').onclick=()=>{quita();cur=0;paint();setModo(modo)};
/* interés en un activo concreto: solo se pide el contacto */
let activo=null;function quita(){if(!activo)return;activo=null;document.body.classList.remove('interes');$('#aviso').hidden=true;selT=[];inicioForm();setPais('')}
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#invertir"]');if(a&&a.id!=='f-int')quita()});
$('#aviso .x').onclick=()=>quita();
window.interes=(a,pais)=>{activo=a.ref+', '+a.ciudad;document.body.classList.add('interes');const v=$('#aviso');v.hidden=false;v.firstElementChild.innerHTML=globo.ban(a.pais)+'<p><span>Le interesa</span><b>'+ESC(a.ref)+'</b><span>'+ESC(a.ciudad)+'</span></p>';$('#ubicacion').value=pais+', '+a.ciudad;ponQ('comprar');selT=[a.cat];inicioForm();setModo('c');setPais(a.pais)};

$('#huecoS').append(buscador(pP,RS));catalogos();monta();setModo('c');ver(false);
}
