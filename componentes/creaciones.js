// Sección «Creaciones»: tarjetas generadas desde datos/proyectos.js.
import { PROYECTOS } from '../datos/proyectos.js';

const RAIZ = new URL('../', import.meta.url).href; // raíz del sitio, funcione desde / o desde /proyectos/
const url = (r) => new URL(r, RAIZ).href;
const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sinHover = () => matchMedia('(hover: none)').matches;

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

// Empresas con las que se ha hecho un proyecto. Un proyecto las cita con «colaboracion: 'id'».
const COLABORADORES = {
  iabusiness: { nombre: 'IABusiness', web: 'https://iabusiness.es/' }
};

function claseEstado(estado) {
  // Azul: en uso o entregado. Azul claro: lo que no es un sistema en producción (en construcción, demostración).
  const AZUL = ['En uso', 'Cliente', 'Caso propio', 'Herramienta propia'];
  const ORO = ['En construcción', 'Demostración'];
  return 'cr-estado ' + (AZUL.includes(estado) ? 'cr-uso' : ORO.includes(estado) ? 'cr-obra' : 'cr-pronto');
}

function tarjeta(p) {
  const li = el('li', 'cr-item');
  const a = el('a', 'cr-tarjeta');
  a.href = url(p.pagina);

  const visual = el('span', 'cr-visual');
  visual.setAttribute('aria-hidden', 'true');
  if (p.abanico && p.abanico.length) {
    const ab = el('span', 'cr-abanico');
    p.abanico.slice(0, 3).forEach((src, i) => {
      const im = el('img', 'cr-pantalla cr-p' + i);
      im.src = url(src); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      ab.appendChild(im);
    });
    visual.appendChild(ab);
  }
  let video = null;
  if (p.video) {
    const movil = el('span', 'cr-movil');
    video = document.createElement('video');
    video.muted = true; video.defaultMuted = true; video.loop = true; video.playsInline = true;
    video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    video.preload = 'none'; video.poster = url(p.video.poster);
    // Clip ligero de vista previa; el reel completo solo se usa en la página del proyecto
    const clip = p.vistaPrevia || null;
    video.tabIndex = -1;
    const s = document.createElement('source');
    if (clip) { s.src = url(clip); s.type = 'video/mp4'; video.appendChild(s); }
    movil.appendChild(video);
    visual.appendChild(movil);
  } else if (!(p.abanico && p.abanico.length)) {
    const im = el('img', 'cr-solo'); im.src = url(p.portada); im.alt = ''; im.loading = 'lazy';
    visual.appendChild(im);
  }
  visual.appendChild(el('span', 'cr-brillo'));
  a.appendChild(visual);

  const cuerpo = el('span', 'cr-cuerpo');
  const col = COLABORADORES[p.colaboracion];
  if (col) {
    const fila = el('span', 'cr-fila-estado');
    fila.appendChild(el('span', claseEstado(p.estado), p.estado));
    fila.appendChild(el('span', 'cr-colab-sello', 'Con ' + col.nombre));
    cuerpo.appendChild(fila);
  } else {
    cuerpo.appendChild(el('span', claseEstado(p.estado), p.estado));
  }
  cuerpo.appendChild(el('h3', 'cr-titulo', p.titulo));
  cuerpo.appendChild(el('span', 'cr-sub', p.subtitulo));
  const tags = el('span', 'cr-tags');
  (p.etiquetas || []).forEach((t) => tags.appendChild(el('span', 'cr-tag', t)));
  cuerpo.appendChild(tags);
  const ver = el('span', 'cr-ver', 'Ver proyecto ');
  ver.appendChild(el('span', null, '→')).setAttribute('aria-hidden', 'true');
  cuerpo.appendChild(ver);
  a.appendChild(cuerpo);
  li.appendChild(a);

  // Inclinación 3D y brillo que sigue al puntero
  if (!reducido()) {
    a.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const r = a.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      a.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
      a.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
      a.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      a.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    a.addEventListener('pointerleave', () => {
      a.style.removeProperty('--rx'); a.style.removeProperty('--ry');
    });
  }

  // Reproducción del reel: al pasar el ratón (o al entrar en pantalla en táctil)
  const ahorro = () => !!(navigator.connection && navigator.connection.saveData);
  if (video && p.vistaPrevia && !reducido() && !ahorro()) {
    const jugar = () => { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); };
    const parar = () => { video.pause(); };
    a.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'touch') jugar(); });
    a.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') parar(); });
    a.addEventListener('focus', jugar); a.addEventListener('blur', parar);
    if (sinHover() && 'IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => (en.isIntersecting && en.intersectionRatio > 0.6 ? jugar() : parar()), { threshold: [0, 0.6, 1] }).observe(a);
    }
  }
  return li;
}

// Bloque fijo bajo las tarjetas: explica la colaboración con IABusiness.
function bloqueColaboracion() {
  const col = COLABORADORES.iabusiness;
  const caja = el('aside', 'cr-colab');
  caja.setAttribute('aria-labelledby', 'cr-colab-t');
  const txt = el('div', 'cr-colab-texto');
  txt.appendChild(el('p', 'cr-colab-ante', 'En colaboración'));
  const h = el('h3', 'cr-colab-titulo', 'Trabajo con ' + col.nombre);
  h.id = 'cr-colab-t';
  txt.appendChild(h);
  txt.appendChild(el('p', 'cr-colab-desc', 'IABusiness es una empresa española de trabajadores digitales con IA: agentes de voz que atienden el teléfono, el CRM CiRaM, la bandeja de mensajería Textia y el control horario Fichaje. Colaboro con ellos en proyectos conjuntos e implanto y comercializo sus herramientas. Las creaciones con el sello «Con IABusiness» son proyectos conjuntos o herramientas suyas que implanto.'));
  caja.appendChild(txt);
  const a = el('a', 'btn btn-fantasma cr-colab-btn', 'Conocer IABusiness ');
  a.href = col.web; a.target = '_blank'; a.rel = 'noopener';
  a.appendChild(el('span', null, '↗')).setAttribute('aria-hidden', 'true');
  caja.appendChild(a);
  return caja;
}

export function montarCreaciones(contenedor) {
  const tipo = contenedor.dataset.tipo === 'web' ? 'web' : 'herramienta';
  const esWeb = tipo === 'web';
  contenedor.textContent = '';
  const c = el('div', 'contenedor');
  c.appendChild(el('p', 'antetitulo', esWeb ? 'Webs y landings' : 'Creaciones'));
  c.appendChild(el('h2', 'titulo-seccion', esWeb ? 'Webs que he hecho' : 'Lo que estoy construyendo'));
  c.appendChild(el('p', 'subtitulo', esWeb
    ? 'Páginas de presentación, cartas y reservas para negocios reales. Cada una tiene su página, con lo que incluye y un enlace a la demo en vivo.'
    : 'Herramientas propias y sistemas a medida. Cada uno tiene su página, con lo que ya funciona y lo que todavía no.'));

  const lista = el('ul', 'cr-lista');
  const ordenados = PROYECTOS.filter((p) => (p.tipo === 'web') === esWeb).sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || String(b.fecha).localeCompare(String(a.fecha)));
  ordenados.forEach((p) => lista.appendChild(tarjeta(p)));

  if (!esWeb) {
    const prox = el('li', 'cr-item');
    const caja = el('div', 'cr-tarjeta cr-pronto-caja');
    caja.appendChild(el('span', 'cr-estado cr-pronto', 'Próximamente'));
    caja.appendChild(el('h3', 'cr-titulo', 'Lo siguiente, en camino'));
    caja.appendChild(el('span', 'cr-sub', 'Aquí irá lo próximo que construya. Sin fechas inventadas: cuando esté, tendrá su página.'));
    prox.appendChild(caja);
    lista.appendChild(prox);
  }
  c.appendChild(lista);
  if (!esWeb) c.appendChild(bloqueColaboracion());
  contenedor.appendChild(c);

  // Aparición suave (propia: no depende de app.js)
  if (!reducido() && 'IntersectionObserver' in window) {
    const items = [...lista.children];
    items.forEach((i, n) => { i.classList.add('cr-pre'); i.style.setProperty('--d', n * 0.1 + 's'); });
    const io = new IntersectionObserver((l) => l.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.remove('cr-pre'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    items.forEach((i) => io.observe(i));
  }
}
