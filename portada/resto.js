import {STEPS,recomendar,resumen,validar,fmt} from './componentes/diagnostico-datos.js';
import {montarNoria} from './componentes/noria.js';
import {montarHoras} from './horas.js';
import './toque.js';
const $=s=>document.querySelector(s),quieto=document.documentElement.classList.contains('quieto');
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');

/* Autodiagnóstico: todo ocurre en el navegador; no se envía nada hasta que la persona lo manda */
const caja=$('#caja');let i=0,a={personas:2,horas:5,coste:20};
function lee(){
 const s=STEPS[i];
 if(s.fields)for(const [k] of s.fields){const v=caja.querySelector(`[name=${k}]`).value;a[k]=v===''?'':Number(v)}
 else{const m=[...caja.querySelectorAll(':checked')].map(x=>x.value);a[s.id]=s.multi?m:m[0]}
}
function pregunta(foco){
 const s=STEPS[i],marcada=v=>s.multi?(a[s.id]||[]).includes(v):a[s.id]===v;
 caja.innerHTML=`<p class="cuenta">Pregunta ${i+1} de ${STEPS.length}</p><div class="barra"><i style="width:${(i+1)/STEPS.length*100}%"></i></div>
 <form novalidate><fieldset class="${foco?'entra':''}"><legend><h3 tabindex="-1">${esc(s.q)}</h3></legend>${s.help?`<p>${esc(s.help)}</p>`:''}${s.fields
  ?s.fields.map(([k,n,u,mi,ma,st])=>`<label class="campo">${esc(n)}<input type="number" inputmode="decimal" name="${k}" min="${mi}" max="${ma}" step="${st}" value="${a[k]??''}"><span>${esc(u)}</span></label>`).join('')
  :s.opts.map(([v,t])=>`<label class="opc"><input type="${s.multi?'checkbox':'radio'}" name="o" value="${v}" ${marcada(v)?'checked':''}>${esc(t)}</label>`).join('')}</fieldset>
 <p class="error" role="alert"></p><div class="botones">${i?'<button class="b b2" type="button" data-atras>Atrás</button>':''}<button class="b b1" type="submit">${i<STEPS.length-1?'Siguiente pregunta':'Ver el resultado'}</button></div></form>`;
 caja.querySelector('form').onsubmit=e=>{e.preventDefault();lee();const m=validar(i,a);if(m){caja.querySelector('.error').textContent=m;return}i++;i<STEPS.length?pregunta(1):resultado()};
 const at=caja.querySelector('[data-atras]');if(at)at.onclick=()=>{lee();i--;pregunta(1)};
 if(foco)enfoca();
}
function enfoca(){caja.querySelector('h3').focus({preventScroll:true});if(caja.getBoundingClientRect().top<0)caja.scrollIntoView({block:'start',behavior:quieto?'auto':'smooth'})}
function resultado(){
 const r=recomendar(a),t=resumen(a,r).replace('Autodiagnóstico de proceso — MPAI-Technologies','Hola, Marco. He hecho el autodiagnóstico de tu web:');
 caja.innerHTML=`<div class="res entra"><p class="cuenta">Tu resultado</p><h3 tabindex="-1">${esc(r.titulo)}</h3><p>${esc(r.texto)}</p>
 <p class="cifra">${fmt(r.n.anual)} horas al año</p><p>Unos ${fmt(r.n.coste)} € en tiempo, con tus propios números. Es lo que se va ahora, no un ahorro garantizado.</p>
 ${r.flags.length?`<ul>${r.flags.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}
 <div class="botones"><a class="b b1" target="_blank" rel="noopener" href="https://wa.me/34931525368?text=${encodeURIComponent(t)}">Mandar por WhatsApp</a><a class="b b2" href="mailto:info@mpaitechnologies.es?subject=${encodeURIComponent('Autodiagnóstico desde la web')}&body=${encodeURIComponent(t)}">Mandar por correo</a><button class="b b2" type="button" data-otra>Empezar otra vez</button></div>
 <p class="nota">No se envía nada hasta que tú lo mandas. El resultado es orientativo.</p></div>`;
 caja.querySelector('[data-otra]').onclick=()=>{i=0;a={personas:2,horas:5,coste:20};pregunta(1)};enfoca();
}
pregunta();

/* Mi automatización de redes: los mismos pasos que el flujo real, resumidos en cinco */
const P=[['19:15','Se pone en marcha'],['Comprueba','¿Ha salido la pieza de hoy?'],['Decide','Compara el registro con el calendario'],['Rescata','Lanza la publicación y espera'],['Avisa','Vuelve a mirar y manda un correo']];
const flujo=$('.flujo'),fin=$('.fin');let turno=0,visto=false;
flujo.innerHTML=P.map(([b,t])=>`<li><b>${b}</b>${t}</li>`).join('');
async function caso(c){
 const v=++turno,hasta=c?3:5;document.querySelectorAll('.casos button').forEach((b,k)=>b.setAttribute('aria-pressed',k==c));
 [...flujo.children].forEach(l=>l.classList.remove('va'));fin.textContent='';
 for(let k=0;k<hasta;k++){if(!quieto)await new Promise(r=>setTimeout(r,k?850:250));if(v!=turno)return;flujo.children[k].classList.add('va')}
 fin.textContent=c?'La pieza ya estaba publicada. El sistema no toca nada y no me molesta.':'Pieza publicada y correo enviado. Me entero de que hubo un retraso cuando ya está resuelto.';
}
$('.casos').onclick=e=>{const b=e.target.closest('button');if(b)caso(+b.dataset.c)};
document.querySelector('.casos button').setAttribute('aria-pressed',true);
new IntersectionObserver(([x])=>{if(x.isIntersecting&&!visto){visto=true;caso(0)}},{threshold:.4}).observe(flujo);

/* Trabajos por género: un grupo a la vista cada vez */
const gen=[...document.querySelectorAll('.generos button')];
function abreGenero(k,foco,anima){gen.forEach((b,j)=>{b.setAttribute('aria-selected',j==k);b.tabIndex=j==k?0:-1;const o=$('#'+b.getAttribute('aria-controls'));o.hidden=j!=k;o.classList.toggle('entra',j==k&&!!anima)});if(foco)gen[k].focus()}
gen.forEach((b,k)=>{b.onclick=()=>abreGenero(k,0,1);b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();abreGenero((k+d+gen.length)%gen.length,1,1)}}});
const porEnlace=()=>{if(location.hash=='#webs')abreGenero(2)};abreGenero(0);porEnlace();addEventListener('hashchange',porEnlace);

montarNoria($('#herramientas'));
montarHoras($('#horas'),quieto);
