document.documentElement.classList.add('js'); // marca que el JS corre: sin ella, la CSS deja todo visible
// MPAI-Technologies · recorrido 3D por scroll. La escena (escena.js) es opcional:
// si falta o falla, la página funciona igual con el fondo estático.
const N = 10;
const raiz = document.documentElement;
const recorrido = document.getElementById('recorrido');
const canvas = document.getElementById('gl');
const escenas = [...document.querySelectorAll('.escena')];
const contador = document.getElementById('contador');
const barra = document.querySelector('.barra i');
const pista = document.querySelector('.pista');
const nodoPuntos = document.querySelector('.puntos');
const intermitente = document.querySelector('.intermitente');
let intermitenteListo = false; // aparece cuando termina la entrada de la portada
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mqMovil = matchMedia('(max-width: 820px)');
const params = new URLSearchParams(location.search);
const calidad = null; // calidad automática según el rendimiento del equipo

let escena = null;
let temaEscena = null; // tema que dicta la escena 3D; sin ella, la página lo deduce de t
const ESCENAS_CLARAS = [2, 4, 6, 8];
let tmPuesto = -1;
function temaDesdeT(x) {
  let m = 0;
  for (const i of ESCENAS_CLARAS) {
    const d = Math.abs(x - i);
    const v = reducido ? (d < 0.5 ? 1 : 0) : clamp(1 - (d - 0.25) / 0.4);
    m = Math.max(m, v * v * (3 - 2 * v));
  }
  return m;
}
function aplicarTema() {
  const tm = escena && temaEscena !== null ? temaEscena : temaDesdeT(t);
  if (Math.abs(tm - tmPuesto) < 0.002) return;
  tmPuesto = tm;
  raiz.style.setProperty('--tm', tm.toFixed(3));
}
let top0 = 0, rango = 1, vh = innerHeight;
let t = 0;
let introInicio = performance.now();
let introActiva = !reducido; // los textos de la portada entran con retraso mientras la escena ensambla el logotipo
let introRaf = 0;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const instantaneo = () => (reducido ? 'auto' : 'smooth');

/* ---------- medidas ---------- */
function medir() {
  vh = innerHeight;
  top0 = recorrido.getBoundingClientRect().top + scrollY;
  rango = Math.max(1, recorrido.offsetHeight - vh);
}
function tDesdeScroll() {
  return clamp((scrollY - top0) / rango) * (N - 1);
}
const scrollDeT = (x) => top0 + (clamp(x, 0, N - 1) / (N - 1)) * rango;

/* ---------- paso de diapositiva en diapositiva ----------
   Dentro del recorrido, cada gesto (rueda, deslizar, teclado, puntos) lleva a la escena
   siguiente o anterior con una transición completa; nunca se queda a medias. */
let animando = false, animRaf = 0, finAnim = 0, ultimaRueda = 0;
const curva = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function irA(valorT) {
  medir();
  const destino = scrollDeT(valorT);
  cancelAnimationFrame(animRaf);
  const desde = scrollY, dist = destino - desde;
  if (reducido || Math.abs(dist) < 2) { scrollTo({ top: destino, behavior: 'instant' }); animando = false; finAnim = performance.now(); return; }
  const pasos = Math.abs(dist) / (rango / (N - 1));
  const dur = Math.min(1700, (mqMovil.matches ? 820 : 950) + Math.max(0, pasos - 1) * 160);
  const t0 = performance.now();
  animando = true;
  const paso = (ahora) => {
    const k = clamp((ahora - t0) / dur);
    scrollTo({ top: desde + dist * curva(k), behavior: 'instant' });
    if (k < 1) animRaf = requestAnimationFrame(paso);
    else { animando = false; finAnim = performance.now(); }
  };
  animRaf = requestAnimationFrame(paso);
}
// Escena a la que lleva un gesto: desde una escena exacta, la contigua; desde medio camino, la más cercana en esa dirección
function destinoDesde(dir) {
  const f = t - Math.floor(t);
  if (dir > 0) return f > 0.15 && f < 0.85 ? Math.ceil(t) : Math.round(t) + 1;
  return f > 0.15 && f < 0.85 ? Math.floor(t) : Math.round(t) - 1;
}
// ¿El gesto se queda dentro del recorrido? Si no, se deja el scroll normal (entrar o salir del contenido)
function gestionaGesto(dir) {
  medir();
  const y = scrollY;
  if (y < top0 - 2 || y > top0 + rango + 2) return false;
  if (dir > 0 && t >= N - 1 - 0.02) return false;
  if (dir < 0 && t <= 0.02) return false;
  return true;
}
addEventListener('wheel', (ev) => {
  if (ev.ctrlKey || Math.abs(ev.deltaY) < Math.abs(ev.deltaX)) return; // zoom o gesto horizontal
  const dir = Math.sign(ev.deltaY);
  if (!dir || !gestionaGesto(dir)) return;
  ev.preventDefault();
  const ahora = performance.now(), hueco = ahora - ultimaRueda;
  ultimaRueda = ahora;
  if (animando) return;
  // la inercia del panel táctil sigue mandando eventos tras el gesto: solo cuenta un gesto nuevo
  if (ahora - finAnim < 260 || (hueco < 140 && ahora - finAnim < 1400)) return;
  const d = destinoDesde(dir);
  if (d >= 0 && d <= N - 1) irA(d);
}, { passive: false });
let toqueY = null, toqueX = 0, toqueGestiona = false;
addEventListener('touchstart', (ev) => {
  if (ev.touches.length !== 1) { toqueY = null; return; }
  toqueY = ev.touches[0].clientY; toqueX = ev.touches[0].clientX; toqueGestiona = false;
}, { passive: true });
addEventListener('touchmove', (ev) => {
  if (toqueY === null) return;
  const dy = toqueY - ev.touches[0].clientY, dx = toqueX - ev.touches[0].clientX;
  if (!toqueGestiona) {
    if (Math.abs(dy) < 6 || Math.abs(dy) < Math.abs(dx)) return;
    if (!gestionaGesto(Math.sign(dy))) { toqueY = null; return; } // sale del recorrido: scroll normal
    toqueGestiona = true;
  }
  if (ev.cancelable) ev.preventDefault();
}, { passive: false });
addEventListener('touchend', (ev) => {
  if (toqueY === null || !toqueGestiona) { toqueY = null; return; }
  const dy = toqueY - ev.changedTouches[0].clientY;
  toqueY = null;
  if (animando || Math.abs(dy) < 30) return;
  const d = destinoDesde(Math.sign(dy));
  if (d >= 0 && d <= N - 1) irA(d);
}, { passive: true });
// Si se llega a medio camino por otra vía (barra de desplazamiento, enlace), se completa la transición
let reposo = 0;
function completarSiHaceFalta() {
  if (animando) return;
  medir();
  if (scrollY <= top0 + 2 || scrollY >= top0 + rango - 2) return;
  const f = t - Math.round(t);
  if (Math.abs(f) > 0.01) irA(Math.round(t));
}
addEventListener('scroll', () => { clearTimeout(reposo); reposo = setTimeout(completarSiHaceFalta, 160); }, { passive: true });

/* ---------- puntos ---------- */
const botones = escenas.map((sec, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', `Ir a la escena ${i + 1} de ${N}`);
  b.addEventListener('click', () => irA(i));
  nodoPuntos.appendChild(b);
  return b;
});

/* ---------- textos ---------- */
const hijos = escenas.map((s) => [...s.querySelectorAll('.e')]);
const activas = new Array(N).fill(null);

// Enlaces y botones de las escenas inactivas fuera del tabulador (están invisibles)
const enfocables = escenas.map((s) => [...s.querySelectorAll('a[href],button')]);
function fijarFoco(i, activa) {
  enfocables[i].forEach((el) => { if (activa) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1'); });
}
escenas.forEach((_, i) => fijarFoco(i, false));

function pintarElemento(el, e, x, dir) {
  // e: entrada 0..1, x: salida 0..1, dir: signo de la distancia (entra desde abajo, sale hacia arriba)
  const op = e * (1 - x);
  if (op <= 0.003) { el.style.opacity = '0'; return; }
  const dy = (1 - e) * 30 - x * 22;
  const bl = (1 - e) * 3 + x * 2; // nitidez: desenfoque de transición corto
  el.style.opacity = op.toFixed(3);
  el.style.transform = dy === 0 ? '' : `translate3d(0,${dy.toFixed(1)}px,0)`;
  el.style.filter = bl < 0.6 ? '' : `blur(${bl.toFixed(1)}px)`;
}

function pintarTextos() {
  const ahora = performance.now() - introInicio;
  let indice = Math.round(t);
  for (let i = 0; i < N; i++) {
    const u = t - i;
    const sec = escenas[i];
    const visible = u > -0.6 && u < 0.55;
    if (activas[i] !== visible) {
      activas[i] = visible;
      sec.classList.toggle('activa', visible);
      fijarFoco(i, visible);
    }
    if (!visible) continue;
    const els = hijos[i];
    for (let k = 0; k < els.length; k++) {
      let e, x;
      if (reducido) {
        e = 1; x = 0;
        els[k].style.opacity = Math.abs(u) < 0.5 ? '1' : '0';
        els[k].style.transform = ''; els[k].style.filter = '';
        continue;
      }
      e = clamp((u + 0.58 - k * 0.07) / 0.3);
      x = clamp((u - 0.12) / 0.32);
      if (i === 0 && introActiva) e = Math.min(e, clamp((ahora - 2200 - k * 170) / 650));
      pintarElemento(els[k], e, x);
    }
  }
  aplicarTema();
  // barra, puntos, pista, clases
  barra.style.transform = `scaleX(${(t / (N - 1)).toFixed(4)})`;
  botones.forEach((b, i) => b.setAttribute('aria-current', i === indice ? 'true' : 'false'));
  pista.classList.toggle('oculta', t > 0.12);
  // la flecha se ve con la escena quieta y se aparta mientras hay transición; en la portada no sale (ya está la pista)
  intermitente.classList.toggle('visible', intermitenteListo && indice > 0 && t > 0.12 && Math.abs(t - indice) < 0.06);
  intermitente.classList.toggle('sobre-pista', t <= 0.12);
  document.body.classList.toggle('en-0', t < 0.35);
  document.body.classList.toggle('v-abajo', indice === 0 || indice === N - 1);
  if (contador) {
    const mostrar = Math.abs(t - 4) < 0.45 && !!escena && contadorVisto;
    if (contador.hidden === mostrar) contador.hidden = !mostrar;
  }
}

function ciclo() {
  introRaf = 0;
  pintarTextos();
  if (introActiva && performance.now() - introInicio < 4200) {
    introRaf = requestAnimationFrame(ciclo);
  } else if (introActiva) {
    introActiva = false; pintarTextos();
  }
}

let pendiente = false;
function alScroll() {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => {
    pendiente = false;
    t = tDesdeScroll();
    if (introActiva && t > 0.08) introActiva = false; // quien ya se desplaza no espera a la entrada
    pintarTextos();
    escena?.fijarT?.(t);
  });
}

/* ---------- escena 3D ---------- */
let contadorVisto = false;

// ?diag muestra en pantalla por qué no se ve el 3D (para comprobarlo desde un móvil)
function diagnostico(texto) {
  if (!/[?&]diag\b/.test(location.search)) return;
  let d = document.getElementById('diag');
  if (!d) { d = document.createElement('p'); d.id = 'diag'; d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;margin:0;padding:10px 12px;border-radius:10px;background:#050a14;color:#9fd6ff;font:12px/1.4 monospace;border:1px solid #4fa8ff'; document.body.appendChild(d); }
  d.textContent = texto;
}
function pasarASin3D(motivo = 'lento') {
  raiz.classList.add('sin-3d');
  raiz.dataset.sin3d = String(motivo).slice(0, 200);
  diagnostico('Sin 3D: ' + raiz.dataset.sin3d);
  // la escena sigue viva si se declara lenta: se libera antes de olvidarla
  escena?.destruir?.() ?? escena?.pausar?.(true);
  escena = null;
  introActiva = false;
  contador && (contador.hidden = true);
  pintarTextos();
}

function hayWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // libera el contexto de prueba
    return true;
  } catch { return false; }
}

async function iniciarEscena() {
  if (!hayWebGL2()) { pasarASin3D('este navegador no ofrece WebGL2'); return; }
  try {
    const m = await import('./escena.js');
    escena = m.crearEscena(canvas, { movil: mqMovil.matches, reducido, calidad });
    escena.onAmbiente?.((a) => {
      if (!a) return;
      if (a.acc) raiz.style.setProperty('--acc', a.acc);
      if (a.velo !== undefined) raiz.style.setProperty('--velo', String(a.velo));
      if (typeof a.tema === 'number') { temaEscena = a.tema; aplicarTema(); }
    });
    if (contador) escena.onContador?.((c) => {
      if (!c) return;
      contadorVisto = true;
      contador.querySelector('[data-c="sinIA"]').textContent = String(c.sinIA);
      contador.querySelector('[data-c="conIA"]').textContent = String(c.conIA);
    });
    escena.onLento?.(() => pasarASin3D('va lento en este dispositivo'));
    diagnostico('3D activo · pantalla ' + innerWidth + '×' + innerHeight + ' · dpr ' + devicePixelRatio);
    escena.alClicContacto?.(() => {
      document.getElementById('contacto').scrollIntoView({ behavior: instantaneo() });
    });
    escena.fijarT?.(t);
    medirBandasLogo();
    document.fonts?.ready.then(medirBandasLogo);
  } catch (e) {
    pasarASin3D('error al arrancar el 3D: ' + (e?.message || e));
  }
}

/* ---------- móvil: hueco libre para el logo 3D ----------
   Portada: entre los botones y el aviso de deslizar. Cierre: entre «Ver precios» y la flecha.
   La escena encaja el logo en ese hueco, así no se monta con nada en ningún teléfono. */
function medirBandasLogo() {
  if (!escena?.fijarBandasLogo) return;
  if (!mqMovil.matches) { escena.fijarBandasLogo(null); return; }
  const base = canvas.getBoundingClientRect().top;
  const bajoDe = (el) => el.offsetParent.getBoundingClientRect().top - base + el.offsetTop + el.offsetHeight;
  const sobreDe = (el) => el.offsetParent.getBoundingClientRect().top - base + el.offsetTop;
  const margen = 16;
  const b0 = escenas[0]?.querySelector('.botones'), b9 = escenas[N - 1]?.querySelector('.botones');
  // la flecha cambia de altura en la portada (clase sobre-pista): se mide una copia en su sitio normal
  const copia = intermitente.cloneNode(false);
  copia.className = 'intermitente'; copia.style.visibility = 'hidden'; copia.removeAttribute('aria-label');
  intermitente.parentNode.appendChild(copia);
  const topeFlecha = sobreDe(copia);
  copia.remove();
  escena.fijarBandasLogo({
    0: b0 ? [bajoDe(b0) + margen, sobreDe(pista) - margen] : null,
    9: b9 ? [bajoDe(b9) + margen, topeFlecha - margen] : null,
  });
}

/* ---------- eventos ---------- */
function dentroDelRecorrido() {
  const r = recorrido.getBoundingClientRect();
  return r.top <= 1 && r.bottom >= vh - 1;
}

addEventListener('scroll', alScroll, { passive: true });
let resizePend = false, ultW = canvas.clientWidth, ultH = canvas.clientHeight;
addEventListener('resize', () => {
  if (resizePend) return;
  resizePend = true;
  requestAnimationFrame(() => {
    resizePend = false;
    medir(); alScroll(); medirBandasLogo();
    // solo si el canvas cambia de verdad (la barra del navegador móvil no lo cambia)
    if (canvas.clientWidth !== ultW || canvas.clientHeight !== ultH) {
      ultW = canvas.clientWidth; ultH = canvas.clientHeight;
      escena?.redimensionar?.();
    }
  });
});

addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  if (!dentroDelRecorrido()) return;
  const etq = (ev.target.tagName || '').toLowerCase();
  if (etq === 'input' || etq === 'textarea' || etq === 'select') return;
  const i = Math.round(t);
  let destino = null;
  switch (ev.key) {
    case 'ArrowDown': case 'PageDown': if (i < N - 1) destino = i + 1; break;
    case 'ArrowUp': case 'PageUp': if (i > 0) destino = i - 1; break;
    case 'Home': if (i > 0) destino = 0; break;
    case 'End': if (i < N - 1) destino = N - 1; break;
    case ' ': if (etq !== 'a' && etq !== 'button' && i < N - 1) destino = i + 1; break;
  }
  if (destino === null) return;
  ev.preventDefault();
  irA(destino);
});

intermitente.addEventListener('click', () => {
  const i = Math.round(t);
  if (i < N - 1) irA(i + 1);
  else recorrido.nextElementSibling?.scrollIntoView({ behavior: instantaneo() });
});
setTimeout(() => { intermitenteListo = true; pintarTextos(); }, reducido ? 0 : 2900);
document.querySelectorAll('[data-ir]').forEach((a) => {
  a.addEventListener('click', (ev) => { ev.preventDefault(); irA(Number(a.dataset.ir)); });
});

if (!mqMovil.matches) {
  addEventListener('pointermove', (ev) => {
    escena?.fijarPuntero?.((ev.clientX / innerWidth) * 2 - 1, -((ev.clientY / innerHeight) * 2 - 1));
  }, { passive: true });
}

// Pausa cuando el recorrido sale de pantalla o la pestaña se oculta
let recorridoVisible = true;
new IntersectionObserver(([en]) => {
  recorridoVisible = en.isIntersecting;
  escena?.pausar?.(!recorridoVisible || document.hidden);
}).observe(recorrido);
document.addEventListener('visibilitychange', () => {
  escena?.pausar?.(document.hidden || !recorridoVisible);
});

// Aparición al entrar en pantalla + brillo que sigue al puntero en las tarjetas
const rev = [...document.querySelectorAll('.rev')];
if (reducido || !('IntersectionObserver' in window)) {
  rev.forEach((el) => el.classList.add('ve'));
} else {
  const io = new IntersectionObserver((lista) => {
    lista.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('ve'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  rev.forEach((el, i) => {
    el.style.setProperty('--r', `${(i % 4) * 0.08}s`);
    io.observe(el);
  });
}
document.querySelectorAll('.tarjeta,.diff,.obj,.peldano').forEach((c) => {
  c.addEventListener('pointermove', (ev) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${ev.clientX - r.left}px`);
    c.style.setProperty('--my', `${ev.clientY - r.top}px`);
  });
});

/* ---------- arranque ---------- */
async function arrancar() {
  medir();
  t = tDesdeScroll();
  if (t > 0.08) introActiva = false;
  pintarTextos();
  introRaf = requestAnimationFrame(ciclo);
  iniciarEscena();

  // Componentes opcionales: si faltan o fallan, la página sigue igual
  for (const [ruta, montar, id] of [['./componentes/creaciones.js', 'montarCreaciones', '#creaciones'], ['./componentes/noria.js', 'montarNoria', '#herramientas'], ['./componentes/creaciones.js', 'montarCreaciones', '#webs'], ['./componentes/demos.js', 'montarDemos', '#circuito']]) {
    const nodo = document.querySelector(id);
    try { const m = await import(ruta); m[montar](nodo); } catch (e) {}
    nodo?.setAttribute('data-listo', ''); // acabó el intento: se quita la reserva de altura si quedó vacío
  }
  // las secciones se montan tarde: el navegador ya había ido al ancla, así que se repite
  if (location.hash.length > 1) {
    const irAlAncla = () => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' }); } catch (e) {} };
    irAlAncla();
    // al terminar de cargar imágenes y fuentes la altura cambia: se corrige una vez más
    if (document.readyState !== 'complete') addEventListener('load', irAlAncla, { once: true });
  }
}
arrancar();
