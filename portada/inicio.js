{
// Modo ligero: a mano desde el pie, o solo si el equipo tiene poca memoria o ahorro de datos
let guardado=null;try{guardado=localStorage.getItem('ligero')}catch(e){}
if(guardado==null&&/^ligero=[01]$/.test(window.name))guardado=window.name.slice(-1); // por si el navegador no deja guardar
const LIGERO=guardado?guardado=='1':(navigator.connection?.saveData||navigator.deviceMemory<=2)===true;
window.LIGERO=LIGERO;
const $=s=>document.querySelector(s),fuera='target="_blank" rel="noopener"';
$('#menu').innerHTML=[['Autodiagnóstico','#diagnostico','solo'],['Sectores','#asesorias',''],['Trabajos','#trabajos',''],['Tus horas','#horas',''],['Quién soy','#quien',''],['Correo','mailto:info@mpaitechnologies.es','ancho'],['WhatsApp','https://wa.me/34931525368','wa']]
 .map(([t,u,c])=>`<a class="${c}" href="${u}" ${'m#'.includes(u[0])?'':fuera}>${t}</a>`).join('');
$('.rutas').innerHTML=[
 ['Saber qué puedo automatizar','Respondes unas preguntas y ves por dónde empezar.','#diagnostico','amarillo'],
 ['Ver trabajos reales','Aplicaciones, webs y automatizaciones ya hechas.','#trabajos','lila'],
 ['Resolver tus dudas','Cuánto tarda, quién lo mantiene y qué pasa con tus datos.','#preguntas','lima'],
 ['Hablar con Marco','Por WhatsApp o por correo, como prefieras.','#contacto','piedra']
].map(([b,s,u,c])=>`<a style="background:var(--${c})" href="${u}" ${u[0]=='#'?'':fuera}><b>${b}</b><span>${s}</span></a>`).join('');
const abre=$('.abre'),menu=$('#menu');
abre.onclick=()=>{const s=menu.classList.toggle('si');abre.setAttribute('aria-expanded',s);abre.textContent=s?'Cerrar':'Menú'};
menu.addEventListener('click',e=>{if(e.target.closest('a')&&menu.classList.contains('si'))abre.click()});

// Cada ejemplo: lo que llega y lo que queda hecho
const EJ=[['WhatsApp',['Llega un WhatsApp','¿Tenéis hueco el martes?'],['Queda en la agenda','Martes, 10:30, por confirmar']],
 ['Correo',['Llega un correo','Pide presupuesto para una web'],['Queda en clientes','Contacto nuevo, con su petición']],
 ['Factura',['Llega una factura','Suministros, 184,20 €'],['Queda en las cuentas','Gastos de diciembre, por revisar']]];
// Lo que elige la persona manda; si no ha elegido, manda el ajuste de su móvil u ordenador
const quieto=guardado?LIGERO:LIGERO||matchMedia('(prefers-reduced-motion:reduce)').matches;
const cambiaMovimiento=()=>{const v=quieto?'0':'1';window.name='ligero='+v;try{localStorage.setItem('ligero',v)}catch(e){}location.reload()};
// Algunos móviles bloquean los vídeos (por ejemplo, en bajo consumo). Entonces la pieza se mueve como imagen animada
function suple(v){
 if(v.suplente)return;const i=v.suplente=new Image();i.alt='';i.decoding='async';i.className='suplente';v.after(i);
 i.onerror=()=>{i.onerror=null;i.src=v.poster};v.pause();if(v.quiere)anda(v);
}
function anda(v){
 v.quiere=true;
 if(v.suplente){const u=v.dataset.mov?new URL(v.dataset.mov,document.baseURI).href:v.poster.replace('.webp','-mov.webp');if(v.suplente.src!=u)v.suplente.src=u;return}
 v.play()?.catch(e=>{if(e.name!='AbortError')suple(v)});
 const t0=v.currentTime;clearTimeout(v.guardia);
 v.guardia=setTimeout(()=>{if(v.quiere&&!document.hidden&&v.currentTime===t0)suple(v)},3500);
}
function para(v){v.quiere=false;clearTimeout(v.guardia);if(v.suplente)v.suplente.src=v.poster;else v.pause()}
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const vueltas=new WeakMap;
async function pinta(caja,[a,b]){
 const v=(vueltas.get(caja)||0)+1;vueltas.set(caja,v);
 const c=quieto?'':'no';
 caja.innerHTML=`<div class="${c}"><b>${a[0]}</b>${a[1]}</div><i class="${c}"></i><div class="${c}"><b>${b[0]}</b>${b[1]}</div>`;
 if(quieto)return;
 for(const [e,ms] of [[caja.children[0],60],[caja.children[1],650],[caja.children[2],500]]){await espera(ms);if(vueltas.get(caja)!=v)return;e.classList.remove('no')}
}
let n=0,reloj,pausado=quieto,aLaVista=true;
const caja=$('#paso-inicio'),mec=$('.inicio video');
$('.tareas').innerHTML=EJ.map((e,i)=>`<button type="button" data-i="${i}">${e[0]}</button>`).join('');
function elige(i,solo){
 n=i;document.querySelectorAll('.tareas button').forEach((b,j)=>b.setAttribute('aria-pressed',i==j));
 caja.setAttribute('aria-live',solo?'off':'polite');pinta(caja,EJ[i].slice(1));
 clearTimeout(reloj);if(!pausado&&aLaVista)reloj=setTimeout(()=>elige((n+1)%EJ.length,true),solo?6500:12000);
}
$('.tareas').onclick=e=>{const b=e.target.closest('button');if(b)elige(+b.dataset.i)};
const pausa=$('.pausa');
const marcha=()=>{if(pausado||!aLaVista){para(mec);clearTimeout(reloj)}else{anda(mec);clearTimeout(reloj);reloj=setTimeout(()=>elige((n+1)%EJ.length,true),5000)}};
pausa.hidden=false;if(quieto)pausa.textContent='Activar animaciones';pausa.onclick=()=>{if(quieto)return cambiaMovimiento();pausado=!pausado;pausa.textContent=pausado?'Reanudar':'Pausar';marcha()};
new IntersectionObserver(([x])=>{aLaVista=x.isIntersecting;marcha()},{threshold:.1}).observe($('.inicio'));
document.addEventListener('visibilitychange',()=>{aLaVista=!document.hidden;marcha()});
elige(0,true);

// Sectores: la pieza se mueve al llegar a su bloque. Asesorías y restauración se ordenan una vez; clínicas y clubes van en bucle
const SEC={asesorias:[['Factura recibida','Por correo, 184,20 €'],['Clasificada','Gastos de diciembre']],
 clinicas:[['Aviso enviado','Tu cita es mañana a las 10:30'],['Cita confirmada','El paciente responde que sí']],
 restauracion:[['Reserva desde la web','Sábado, 21:00, 4 personas'],['Mesa guardada','Confirmación enviada']],
 clubes:[['Cuota pendiente','Vence el viernes'],['Aviso enviado','La familia recibe el recordatorio']]};
const BUCLE=['clinicas','clubes'];
for(const [id,ej] of Object.entries(SEC)){
 const sec=$('#'+id),vid=sec.querySelector('video'),paso=sec.querySelector('.paso'),bucle=BUCLE.includes(id);
 pinta(paso,ej);
 if(quieto){vid.poster=`portada/img/${id}-fin.webp`;continue}
 vid.loop=bucle;let dentro=false;
 new IntersectionObserver(([x])=>{
  if(x.intersectionRatio>.45&&!dentro){dentro=true;if(!bucle)vid.currentTime=0;if(!pausado)anda(vid);pinta(paso,ej)}
  else if(!x.isIntersecting&&dentro){dentro=false;para(vid);if(!bucle)vid.currentTime=0}
 },{threshold:[0,.45,.7]}).observe(vid);
}
const lig=$('#ligero');lig.textContent=quieto?'Activar animaciones':'Quitar animaciones';
lig.onclick=cambiaMovimiento;
if(quieto)document.documentElement.classList.add('quieto');
}
