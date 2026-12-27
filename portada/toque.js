/* Una palabra pequeña al tocar. Es decorativa: los lectores de pantalla no la leen. */
let previa;
function palabra(texto, r) {
  previa?.remove();
  const e = previa = document.createElement('span');
  e.className = 'toque'; e.textContent = texto; e.setAttribute('aria-hidden', 'true');
  document.body.append(e);
  const a = e.offsetWidth, h = e.offsetHeight, cabe = r.right + 12 + a < document.documentElement.clientWidth - 8;
  // Al lado si cabe; si no, encima de la esquina
  e.style.left = scrollX + (cabe ? r.right + 12 : r.right - a - 8) + 'px';
  e.style.top = scrollY + (cabe ? r.top + (r.height - h) / 2 : r.top - h - 4) + 'px';
  setTimeout(() => e.remove(), 1000);
}
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('.b,.opc,.generos button,.casos button,.tareas button,.deseos button,.pausa,.nr-pausa,summary,#ligero');
  if (!e || (e.matches('.opc') && ev.target.tagName !== 'INPUT')) return; // la etiqueta reenvía el clic a su casilla
  const u = e.getAttribute('href') || '';
  if (u.startsWith('#')) return;
  palabra(/wa\.me|mailto/.test(u) ? 'listo' : 'clic', e.getBoundingClientRect());
}, true);
document.addEventListener('encaja', (ev) => {
  const r = ev.target.getBoundingClientRect(), x = r.left + r.width / 2;
  palabra('clac', { right: x + 4, top: r.top + 18, height: 28 });
});
