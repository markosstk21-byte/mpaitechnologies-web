// MPAI-Technologies — demos recuperadas de la web publicada: circuito de respaldo
// de Instagram, agente de asesoría (guionizado, datos de ejemplo) y calculadora.
// Sin dependencias. El HTML ya trae el estado inicial: sin JS se lee igual.

const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esperar = (ms) => new Promise((r) => setTimeout(r, reducido ? Math.min(ms, 150) : ms));

function circuito() {
  const flujo = document.getElementById('flujo');
  const leyenda = document.getElementById('circuito-leyenda');
  const estado = document.getElementById('circuito-estado');
  const boton = document.getElementById('ver-circuito');
  if (!flujo || !leyenda) return;
  const nodos = [...flujo.querySelectorAll('.flujo-nodo')];
  const finalOk = document.querySelector('.final.ok');
  const datos = (n) => ({ t: n.querySelector('strong').textContent, d: n.querySelector('.flujo-desc').textContent });
  const pintar = (titulo, desc) => {
    leyenda.textContent = '';
    const b = document.createElement('strong'); b.textContent = titulo + ' ';
    leyenda.append(b, desc);
  };
  const ponerEstado = (clase, txt) => { if (!estado) return; estado.className = 'circuito-estado ' + clase; estado.textContent = txt; };

  let animando = false;
  async function recorrer() {
    if (animando) return;
    animando = true;
    if (boton) boton.disabled = true;
    nodos.forEach((n) => n.classList.remove('activo', 'hecho'));
    finalOk?.classList.remove('encendido');
    ponerEstado('en-marcha', 'en marcha');
    for (let k = 0; k < nodos.length; k++) {
      if (k > 0) { nodos[k - 1].classList.remove('activo'); nodos[k - 1].classList.add('hecho'); }
      nodos[k].classList.add('activo');
      const { t, d } = datos(nodos[k]);
      pintar(`${k + 1}/9 · ${t}.`, d);
      await esperar(1100);
    }
    const ultimo = nodos[nodos.length - 1];
    ultimo.classList.remove('activo'); ultimo.classList.add('hecho');
    finalOk?.classList.add('encendido');
    ponerEstado('completado', 'completado');
    pintar('Recorrido completo.', 'Publicación rescatada y comprobada antes de avisar. Es el flujo real que respalda mis publicaciones diarias.');
    if (boton) { boton.disabled = false; boton.textContent = '↻ Ver otra vez'; }
    animando = false;
  }
  boton?.addEventListener('click', recorrer);

  nodos.forEach((n) => {
    n.querySelector('.flujo-boton').addEventListener('click', () => {
      if (animando) return;
      nodos.forEach((o) => o.classList.remove('activo'));
      n.classList.add('activo');
      const { t, d } = datos(n);
      pintar(`${Number(n.dataset.paso) + 1}/9 · ${t}.`, d);
    });
  });

  // arranca solo la primera vez que se ve, salvo que se pida reducir movimiento
  if (!reducido && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((lista) => {
      lista.forEach((e) => { if (e.isIntersecting) { recorrer(); io.disconnect(); } });
    }, { threshold: 0.35 });
    io.observe(flujo);
  }
}

function chatAgente() {
  const hilo = document.getElementById('chat-hilo');
  const opciones = document.getElementById('chat-opciones');
  const estadoChat = document.getElementById('chat-estado');
  const tarjetas = document.querySelectorAll('.agente-pasos li');
  if (!hilo || !opciones) return;

  const guiones = {
    papeles: {
      pregunta: '¿Qué papeles me faltan para hacer la renta?',
      pasos: [
        { tipo: 'paso', texto: 'Mirando tu expediente…' },
        { tipo: 'agente', texto: 'Te falta el certificado de retenciones del segundo pagador y el recibo del plan de pensiones. El resto ya lo tenemos.' },
        { tipo: 'paso', texto: 'Consultando la agenda del despacho…' },
        { tipo: 'agente', texto: 'Cuando los tengas, ¿te viene bien el jueves a las 10:00 con María? Te reservo el hueco.' },
      ],
    },
    plazo: {
      pregunta: '¿Cuándo vence el modelo 303 de este trimestre?',
      pasos: [
        { tipo: 'paso', texto: 'Consultando el calendario fiscal…' },
        { tipo: 'agente', texto: 'El plazo general termina el 20 de octubre. Si domicilias el pago, el límite es el 15 de octubre.' },
        { tipo: 'agente', texto: '¿Quieres que te lo confirme por escrito un asesor, por si tu caso tiene alguna particularidad?' },
      ],
    },
    dificil: {
      pregunta: 'Me han abierto una inspección, ¿qué hago?',
      pasos: [
        { tipo: 'paso', texto: 'Detectando que el caso necesita criterio profesional…' },
        { tipo: 'humano', texto: 'Esto lo lleva directamente un asesor: te transfiero a Marta ahora mismo y le paso todo tu expediente para que no repitas nada.' },
      ],
    },
  };
  const tarjetaPorTipo = { paso: 0, agente: 1, humano: 2 };
  const marcar = (i) => tarjetas.forEach((li, k) => li.classList.toggle('activo', k === i));

  const bajar = () => { hilo.scrollTop = hilo.scrollHeight; };
  function burbuja(tipo, texto) {
    const div = document.createElement('div');
    div.className = 'burbuja b-' + tipo;
    div.textContent = texto;
    hilo.appendChild(div); bajar();
  }
  async function escribiendo(ms) {
    const div = document.createElement('div');
    div.className = 'burbuja escribiendo';
    div.setAttribute('aria-hidden', 'true');
    for (let k = 0; k < 3; k++) div.appendChild(document.createElement('span'));
    hilo.appendChild(div); bajar();
    if (estadoChat) estadoChat.textContent = 'escribiendo…';
    await esperar(ms);
    div.remove();
    if (estadoChat) estadoChat.textContent = 'en línea';
  }

  let ocupado = false;
  async function ejecutar(clave) {
    const guion = guiones[clave];
    if (!guion || ocupado) return;
    ocupado = true;
    const botones = opciones.querySelectorAll('button');
    botones.forEach((b) => { b.disabled = true; });
    hilo.textContent = '';
    burbuja('cliente', guion.pregunta);
    await esperar(500);
    for (const paso of guion.pasos) {
      marcar(tarjetaPorTipo[paso.tipo]);
      if (paso.tipo === 'paso') { await esperar(400); burbuja('paso', paso.texto); await esperar(700); }
      else { await escribiendo(1000); burbuja(paso.tipo, paso.texto); await esperar(500); }
    }
    botones.forEach((b) => { b.disabled = false; });
    ocupado = false;
  }
  opciones.querySelectorAll('[data-chat]').forEach((b) => b.addEventListener('click', () => ejecutar(b.dataset.chat)));
}

function calculadora() {
  const personas = document.getElementById('calc-personas');
  const horas = document.getElementById('calc-horas');
  const coste = document.getElementById('calc-coste');
  const salida = document.getElementById('calc-resultado');
  const sub = document.getElementById('calc-resultado-sub');
  const escalonEl = document.getElementById('calc-escalon');
  if (!personas || !horas || !coste || !salida) return;
  const num = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });

  function escalon(h) {
    if (h <= 3) return ['Nivel 1 — Automatización sin IA', 'Reglas claras, sin modelo de por medio: el escalón más barato.'];
    if (h <= 8) return ['Nivel 2 o 3 — Clasificar, extraer o responder con tus documentos', 'Ya compensa leer texto libre o consultar tu documentación.'];
    return ['Nivel 4 — Agente con acciones', 'El volumen justifica que el sistema también escriba en tus programas.'];
  }
  function actualizar() {
    const p = Number(personas.value), h = Number(horas.value), c = Number(coste.value);
    const horasAno = p * h * 47; // semanas laborables aprox., fuera de vacaciones
    document.getElementById('calc-personas-v').textContent = p;
    document.getElementById('calc-horas-v').textContent = h + ' h/semana';
    document.getElementById('calc-coste-v').textContent = c + ' €/h';
    salida.textContent = num(horasAno) + ' h/año';
    sub.textContent = '≈ ' + num(Math.round(horasAno * c)) + ' € al año en tiempo, con tus propios números';
    const [titulo, texto] = escalon(h);
    escalonEl.textContent = '';
    const b = document.createElement('strong'); b.textContent = titulo + '.';
    escalonEl.append(b, ' ' + texto);
  }
  [personas, horas, coste].forEach((el) => el.addEventListener('input', actualizar));
  actualizar();
}

function preguntas() {
  const botones = [...document.querySelectorAll('.faq-boton')];
  const cerrar = (b) => {
    b.setAttribute('aria-expanded', 'false');
    b.querySelector('.faq-boton-texto').textContent = 'Descubre';
    document.getElementById(b.getAttribute('aria-controls')).hidden = true;
    b.closest('.faq-tarjeta').classList.remove('abierta');
  };
  botones.forEach((b) => b.addEventListener('click', () => {
    const abierta = b.getAttribute('aria-expanded') === 'true';
    botones.forEach(cerrar);
    if (abierta) return;
    b.setAttribute('aria-expanded', 'true');
    b.querySelector('.faq-boton-texto').textContent = 'Ocultar';
    document.getElementById(b.getAttribute('aria-controls')).hidden = false;
    b.closest('.faq-tarjeta').classList.add('abierta');
  }));
}

// El botón de WhatsApp no se muestra encima de la portada 3D (taparía textos y botones)
function botonWhatsApp() {
  const boton = document.querySelector('.wa-flotante');
  const portada = document.querySelector('.recorrido');
  if (!boton || !portada || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([e]) => boton.classList.toggle('wa-escondido', e.isIntersecting), { rootMargin: '0px 0px -85% 0px' });
  io.observe(portada);
}

export function montarDemos() {
  circuito();
  chatAgente();
  calculadora();
  preguntas();
  botonWhatsApp();
}
