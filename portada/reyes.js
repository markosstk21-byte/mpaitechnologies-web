/* Temática de Reyes. Entra sola el 1 de enero de 2027 a las 20:00 y se quita al acabar el día 6 (hora de Madrid). */
(() => {
  if (!document.documentElement.classList.contains('reyes')) return;
  const $ = (s, d = document) => d.querySelector(s), NOCHE = Date.UTC(2027, 0, 5, 23);
  const quieto = () => document.documentElement.classList.contains('quieto') || matchMedia('(prefers-reduced-motion:reduce)').matches, dos = (n) => String(n).padStart(2, '0');

  $('.inicio .pieza').innerHTML = '<div class="lienzo coronas"><video muted loop playsinline preload="auto" poster="portada/img/reyes.webp" aria-hidden="true"><source src="portada/img/reyes.mp4" type="video/mp4"><source src="portada/img/reyes.webm" type="video/webm"></video></div>';
  $('.texto p').append(' En Reyes, escribe también tu carta.');
  const flip = (t) => `<p><b class="pl">${'<span></span>'.repeat(4)}</b>${t}</p>`;
  $('.texto .acc').insertAdjacentHTML('beforebegin', `<div class="cuenta"><h2>Faltan para la noche de Reyes</h2><div class="placas" aria-hidden="true">${['días', 'horas', 'minutos', 'segundos'].map(flip).join('')}</div><p class="oculto"></p></div>`);
  $('.texto .acc .b2').outerHTML = '<a class="b b2" href="#pt">Escribe tu carta</a>';

  /* Cuenta atrás con placas que se voltean */
  const placas = [...document.querySelectorAll('.pl')], antes = [];
  function placa(i, t) {
    if (antes[i] === t) return;
    const [a, z, h1, h2] = placas[i].children, viejo = antes[i] ?? t; antes[i] = t;
    a.textContent = h2.textContent = t; z.textContent = h1.textContent = viejo;
    if (quieto() || viejo === t) { z.textContent = h1.textContent = t; return; }
    h1.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: 230, easing: 'ease-in', fill: 'both' });
    h2.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 300, delay: 230, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'both' }).finished.then(() => { if (antes[i] === t) z.textContent = h1.textContent = t; }, () => {});
  }
  let minuto = -1;
  function tic() {
    const s = Math.ceil((NOCHE - Date.now()) / 1000);
    if (s <= 0) { $('.cuenta').innerHTML = '<h2 class="feliz">Felices Reyes.</h2>'; return; }
    [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((n, i) => placa(i, dos(Math.floor(n))));
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600 % 24), m = Math.floor(s / 60 % 60);
    if (m !== minuto) { minuto = m; $('.cuenta .oculto').textContent = `${d} días, ${h} horas y ${m} minutos.`; }
    setTimeout(tic, 1000 - Date.now() % 1000 + 5);
  }

  /* La carta: se eligen deseos y el texto se escribe solo */
  const DESEOS = [['Contestar los mismos mensajes', 'contestar los mismos mensajes'], ['Pasar facturas', 'pasar facturas a mano'], ['Confirmar citas', 'confirmar citas una a una'], ['Apuntar reservas', 'apuntar reservas a mano'], ['Reclamar cuotas', 'perseguir cuotas pendientes'], ['Publicar en redes', 'publicar en redes a deshoras']];
  const elegidos = new Set([0, 1]);
  $('#pt').textContent = '¿Qué quieres dejar de hacer a mano?';
  $('.prueba').insertAdjacentHTML('beforeend', `<div class="pide"><p>Elige tus deseos y la carta se escribe sola.</p><div class="deseos" role="group" aria-labelledby="pt">${DESEOS.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</div></div>
  <div class="carta"><p><b>Queridos Reyes Magos:</b></p><p class="cuerpo" aria-live="polite" aria-atomic="true"></p><div class="pon"><label class="firma">Firmado<input type="text" maxlength="60" autocomplete="organization" placeholder="Tu nombre o tu negocio"></label><img class="sello" src="portada/img/sello.webp" width="86" height="86" alt=""></div><div class="acc"><a class="b b1" target="_blank" rel="noopener">Enviar por WhatsApp</a><a class="b b2">Enviar por correo</a></div></div>`);
  const cuerpo = $('.cuerpo'), firma = $('.firma input'), [wa, correo] = document.querySelectorAll('.carta .b'), sello = $('.sello');
  const une = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1);
  let palabras = [];
  function texto() {
    const l = [...elegidos].sort().map((i) => 'de ' + DESEOS[i][1]);
    return l.length ? `Este año quiero dejar ${une(l)}. Prometo usar bien el tiempo que me sobre.` : 'Este año quiero que lo repetitivo se haga solo. Prometo usar bien el tiempo que me sobre.';
  }
  function enlaces() {
    const n = firma.value.trim(), t = `Queridos Reyes Magos:\n\n${texto()}${n ? `\n\nFirmado: ${n}` : ''}`;
    wa.href = 'https://wa.me/34931525368?text=' + encodeURIComponent(t);
    correo.href = `mailto:info@mpaitechnologies.es?subject=${encodeURIComponent('Mi carta a los Reyes')}&body=${encodeURIComponent(t)}`;
  }
  function escribe(anima) {
    const nuevas = texto().split(' '); let k = 0; while (k < nuevas.length && nuevas[k] === palabras[k]) k++;
    cuerpo.innerHTML = nuevas.map((p) => `<span>${p} </span>`).join(''); palabras = nuevas; enlaces();
    if (!anima || quieto()) return;
    [...cuerpo.children].slice(k).forEach((e, i) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: i * 55, easing: 'ease-out', fill: 'backwards' }));
    sello.animate([{ transform: 'rotate(-20deg) scale(1.5)', opacity: 0 }, { transform: 'rotate(-7deg) scale(.95)', opacity: 1, offset: .7 }, { transform: 'rotate(-9deg)', opacity: 1 }], { duration: 480, delay: (nuevas.length - k) * 55 + 120, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'backwards' });
  }
  const botones = [...document.querySelectorAll('.deseos button')], marca = () => botones.forEach((b, i) => b.setAttribute('aria-pressed', elegidos.has(i)));
  $('.deseos').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (!elegidos.delete(i)) elegidos.add(i); marca(); escribe(true); };
  firma.oninput = enlaces;
  marca(); escribe(false);
  addEventListener('load', tic);
})();
