/* Menú del móvil y apartado «Quiénes somos» */
{
const $=s=>document.querySelector(s),nav=$('#nav'),m=$('#menu'),abre=v=>{nav.classList.toggle('ab',v);m.setAttribute('aria-expanded',v)};
m.onclick=()=>abre(!nav.classList.contains('ab'));nav.addEventListener('click',()=>abre(false));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))abre(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('ab')){abre(false);m.focus()}});
const prod=()=>$('#pdirecto').innerHTML=RP.act.length?window.tipos().map(x=>'<li><button type="button" data-tp="'+x.n+'"><b>'+x.c+'</b><span>'+x.n+'</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></li>').join(''):'';
$('#pdirecto').onclick=e=>{const b=e.target.closest('[data-tp]');if(b)globo.filtra(b.dataset.tp)};
addEventListener('catalogo',prod);prod();
}
