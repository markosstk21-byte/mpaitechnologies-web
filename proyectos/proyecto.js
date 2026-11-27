// Galería con visor <dialog> de las páginas de proyecto.
// Otras páginas de proyecto pasan su lista en <script type="application/json" id="pantallas">.
const DATOS = document.getElementById('pantallas');
const CONF = DATOS ? JSON.parse(DATOS.textContent) : null;
const BASE = CONF ? '' : '../img/proyectos/crm-interno/';
const PANTALLAS = CONF ? CONF.pantallas : [
  ['01-entrar', 'Entrar: sin contraseñas, con un enlace al correo'],
  ['02-hoy', 'Hoy: seguimientos y oportunidades paradas'],
  ['03-calendario', 'Calendario de la semana'],
  ['04-empresas', 'Empresas: listado con filtros'],
  ['05-ficha', 'Ficha de empresa: resumen y actividad'],
  ['05b-recorrido', 'Recorrido del cliente', 'Próximamente'],
  ['06-embudo', 'Embudo por etapas'],
  ['06b-conversion', 'De contacto a cliente: conversión', 'Diseño'],
  ['07-diagnostico', 'Diagnóstico por procesos, con escalones de 0 a 5'],
  ['07b-ahorro', 'Lo que gana el cliente', 'Retorno: próximamente'],
  ['08-presentacion', 'Modo presentación'],
  ['09-resultados', 'Resultados, en tema oscuro'],
  ['10-sectores', 'Sectores: plantillas de proceso'],
  ['11-proximamente', 'Proyectos y horas', 'Próximamente'],
  ['12-hoy-oscuro-menu', 'Hoy en tema oscuro, con el selector de tema'],
  ['13-ventas', 'Ventas por sector', 'Diseño']
];

const lista = document.getElementById('galeria-lista');
const visor = document.getElementById('visor');
const img = document.getElementById('visor-img');
const nombre = document.getElementById('visor-nombre');
const cuenta = document.getElementById('visor-cuenta');
let actual = 0, origen = null;

PANTALLAS.forEach(([id, titulo, nota], i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', 'Ver a pantalla completa: ' + titulo + (nota ? ' (' + nota + ')' : ''));
  const im = document.createElement('img');
  im.src = BASE + id + '-mini.webp'; im.alt = ''; im.width = 640; im.height = CONF ? 380 : 400; im.loading = 'lazy'; im.decoding = 'async';
  const t = document.createElement('span'); t.className = 'g-nombre'; t.textContent = titulo;
  if (nota) { const e = document.createElement('em'); e.textContent = nota; t.appendChild(e); }
  b.append(im, t);
  b.addEventListener('click', () => abrir(i, b));
  li.appendChild(b); lista.appendChild(li);
});

function mostrar(i) {
  actual = (i + PANTALLAS.length) % PANTALLAS.length;
  const [id, titulo, nota] = PANTALLAS[actual];
  img.src = BASE + id + '.webp';
  img.alt = CONF ? CONF.alt + titulo : 'Pantalla del CRM: ' + titulo + '. Datos de ejemplo.';
  nombre.textContent = titulo + (nota ? ' · ' + nota : '');
  cuenta.textContent = (actual + 1) + ' / ' + PANTALLAS.length;
  [1, -1].forEach((d) => { new Image().src = BASE + PANTALLAS[(actual + d + PANTALLAS.length) % PANTALLAS.length][0] + '.webp'; });
}
function abrir(i, boton) {
  origen = boton; mostrar(i);
  if (soportaDialog) visor.showModal(); else visor.setAttribute('open', '');
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  visor.querySelector('.visor-cerrar').focus();
}
// Sin <dialog> (Safari < 15.4): estado propio con el atributo open
const soportaDialog = typeof visor.showModal === 'function' && typeof visor.close === 'function';
function alCerrar() {
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
  if (origen) origen.focus({ preventScroll: true });
}
function cerrar() {
  if (!visor.hasAttribute('open')) return;
  if (soportaDialog) visor.close(); else { visor.removeAttribute('open'); alCerrar(); }
}
visor.addEventListener('close', alCerrar);
if (!soportaDialog) document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrar(); });
visor.querySelector('.visor-cerrar').addEventListener('click', cerrar);
visor.querySelector('.visor-prev').addEventListener('click', () => mostrar(actual - 1));
visor.querySelector('.visor-next').addEventListener('click', () => mostrar(actual + 1));
visor.addEventListener('keydown', (ev) => {
  if (ev.key === 'ArrowLeft') { ev.preventDefault(); mostrar(actual - 1); }
  else if (ev.key === 'ArrowRight') { ev.preventDefault(); mostrar(actual + 1); }
});
// Clic fuera de la imagen y de los botones cierra
visor.addEventListener('click', (ev) => { if (ev.target === visor || ev.target.classList.contains('visor-caja')) cerrar(); });
// Deslizar en móvil
let x0 = null, y0 = 0;
visor.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'touch') { x0 = ev.clientX; y0 = ev.clientY; } });
visor.addEventListener('pointerup', (ev) => {
  if (x0 == null) return;
  const dx = ev.clientX - x0, dy = ev.clientY - y0; x0 = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) mostrar(actual + (dx < 0 ? 1 : -1));
});
visor.addEventListener('pointercancel', () => { x0 = null; });
