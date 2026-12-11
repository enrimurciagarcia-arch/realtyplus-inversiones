/* Los activos salen del panel del equipo (mapa de hoteles). Si no responde, la web usa la copia de datos.js.
   La clave es la pública de ese mapa: solo deja leer lo que está publicado. */
(async()=>{
const URL_='https://vugcfuhzspexscfsomdb.supabase.co/rest/v1/activos',CLAVE='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ1Z2NmdWh6c3BleHNjZnNvbWRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0MDMzNjcsImV4cCI6MjEwOTk3OTM2N30.4gk46bsFFgJtTjgzKYONPR9Tl83FibxPDZ1ACPe-PH0';
const CAMPOS='referencia,ciudad,pais,lat,lng,tipo,tipo_clave,habitaciones,precio,moneda,estado,traduccion';
/* cómo se escribe aquí cada tipo y cada tamaño del panel */
const TIPO={"hotel_semiconstruido":"Hotel a medio construir","hotel_operativo":"Hotel en funcionamiento","proyecto_hotelero":"Proyecto hotelero","aparthotel":"Aparthotel","hotel_para_reforma":"Hotel para reformar","suelo_hotelero":"Suelo hotelero","hotel_plaza_comercial":"Hotel con plaza comercial","hotel_restaurante":"Hotel con restaurante","plaza_comercial":"Plaza comercial","hotel_resort":"Resort","terreno_turistico":"Terreno turístico","terreno_ecoturistico":"Terreno ecoturístico","terreno_playa":"Terreno de playa","terreno_golf":"Terreno para golf","hotel_boutique":"Hotel boutique","villa_turistica":"Villa turística","macro_desarrollo":"Macrodesarrollo","resort_todo_incluido":"Resort todo incluido","hotel_frente_mar":"Hotel frente al mar","edificio_convertible":"Edificio convertible en hotel","hotel_cerrado":"Hotel cerrado","complejo_cabanas":"Complejo de cabañas","terreno":"Terreno","terreno_vinedo":"Terreno con viñedo","otro":"Otro activo"};
const GRUPO={"hotel_semiconstruido":1,"hotel_operativo":0,"proyecto_hotelero":2,"aparthotel":0,"hotel_para_reforma":1,"suelo_hotelero":2,"hotel_plaza_comercial":0,"hotel_restaurante":0,"plaza_comercial":0,"hotel_resort":0,"terreno_turistico":2,"terreno_ecoturistico":2,"terreno_playa":2,"terreno_golf":2,"hotel_boutique":0,"villa_turistica":0,"macro_desarrollo":2,"resort_todo_incluido":0,"hotel_frente_mar":0,"edificio_convertible":1,"hotel_cerrado":1,"complejo_cabanas":0,"terreno":2,"terreno_vinedo":2,"otro":2};
const TAM={"45 hab. (+5 espacios)":"45 habitaciones y 5 espacios más","26 hab. + 12 apartamentos":"26 habitaciones y 12 apartamentos","Locales comerciales":"Locales comerciales","900+":"Más de 900 habitaciones","Terreno de 8.049.435 m²":"Terreno de 8.049.435 m²","Terreno de 1.200.000 m²":"Terreno de 1.200.000 m²","Terreno de 174.593 m²":"Terreno de 174.593 m²","Terreno de 1.800.000 m²":"Terreno de 1.800.000 m²","12 apartamentos (+10 en desarrollo)":"12 apartamentos y 10 más en desarrollo","400+":"Más de 400 habitaciones","400 (+400 en desarrollo)":"400 habitaciones y 400 más en desarrollo","Terreno de 1.067.557 m²":"Terreno de 1.067.557 m²","600+ (hab. y bungalows)":"Más de 600 habitaciones y bungalows","250+ (hab. y apartamentos)":"Más de 250 habitaciones y apartamentos","Entre 20 y 30":"Entre 20 y 30 habitaciones","40 - 55":"Entre 40 y 55 habitaciones","20 - 25":"Entre 20 y 25 habitaciones","35 - 40":"Entre 35 y 40 habitaciones","28 hab. + 8 bungalows":"28 habitaciones y 8 bungalows","Entre 50 y 70":"Entre 50 y 70 habitaciones","Entre 30 y 40":"Entre 30 y 40 habitaciones","15-30 hab. + 8-10 bungalows":"Entre 15 y 30 habitaciones y entre 8 y 10 bungalows","Entre 10 y 20":"Entre 10 y 20 habitaciones","5 cabañas y una casa":"5 cabañas y una casa","4 cabañas":"4 cabañas","8 hab. en varias unidades":"8 habitaciones en varias unidades","27 (potenciales)":"27 habitaciones potenciales","Terreno de 354 ha":"Terreno de 354 ha","8 cabañas equipadas":"8 cabañas equipadas","Terreno de 952 m²":"Terreno de 952 m²","Entre 200 y 300":"Entre 200 y 300 habitaciones"};
const nom=new Intl.DisplayNames('es',{type:'region'}),lim=s=>String(s??'').replace(/[<>"&]/g,'').trim();
function convierte(l){
 const ok=l.filter(x=>x.estado!=='cerrado'&&/^[A-Z]{2}$/.test(x.pais)&&x.referencia&&x.tipo&&x.lat!=null&&x.lng!=null&&isFinite(x.lat)&&isFinite(x.lng)),cn={},us={};
 for(const x of ok){cn[x.pais]=RP.cn[x.pais]||nom.of(x.pais);const r=/^(.*\S)\s+(\d+)$/.exec(lim(x.referencia));x.n=r?+r[2]:0;x.bien=r&&(r[1]===cn[x.pais]||(r[1]==='USA'&&x.pais==='US'));if(x.bien)(us[x.pais]=us[x.pais]||new Set()).add(x.n)}
 return {cn,act:ok.map(x=>{
  if(!x.bien){const s=us[x.pais]=us[x.pais]||new Set();x.n=1;while(s.has(x.n))x.n++;s.add(x.n)}
  const raw=lim(x.habitaciones),p=+x.precio;let h=TAM[raw];
  if(h===undefined){h=/^[\d\s–-]+$|^Entre \d+ y \d+$/.test(raw)&&raw?raw+' habitaciones':raw;const en=x.traduccion&&x.traduccion.en&&lim(x.traduccion.en.habitaciones);if(en&&h===raw)T.mas(h,en)}
  const t=TIPO[x.tipo]||lim(x.tipo).replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
  /* un precio por debajo de 50.000 es casi seguro un error al escribirlo: sale como «a consultar» */
  return [cn[x.pais]+' '+x.n,lim(x.ciudad).replace('V Región (Valparaíso)','Región de Valparaíso').replace('Mendoza Capital','Ciudad de Mendoza'),x.pais,+x.lat,+x.lng,GRUPO[x.tipo]??(x.tipo_clave==='hotel'?0:/^(obra|reforma)$/.test(x.tipo_clave)?1:2),t,h,!p||p<50000?0:p<5e6?1:p<=30e6?2:3,x.moneda==='EUR'?'EUR':'USD']})}}
try{
 const c=new AbortController(),t=setTimeout(()=>c.abort(),3500);
 const r=await fetch(URL_+'?select='+CAMPOS+'&publicado=eq.true&order=orden.asc,referencia.asc',{headers:{apikey:CLAVE},signal:c.signal});
 if(!r.ok)throw Error(r.status);const d=convierte(await r.json());clearTimeout(t);
 if(d.act.length){RP.act=d.act;RP.cn=d.cn;RP.vivo=true}
}catch(e){}
const ps=new Set(RP.act.map(a=>a[2])),N=['','un','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince'];
RP.labels.forEach(l=>l[4]=Object.values(RP.cn).includes(l[0])?1:0);RP.labels.sort((a,b)=>b[4]-a[4]||a[3]-b[3]);
document.querySelector('#inicio h1').textContent='Oportunidades de inversión en '+(N[ps.size]||ps.size)+(ps.size===1?' país':' países');
/* el resto de la web arranca cuando ya están los activos */
document.querySelectorAll('script[type="rp/luego"]').forEach(s=>{const n=document.createElement('script');if(s.dataset.src){n.src=s.dataset.src;n.async=false}else n.textContent=s.textContent;document.body.append(n)});
})();
