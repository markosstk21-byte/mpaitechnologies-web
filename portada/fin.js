/* Temática de fin de año. Va encima de la base y se quita sola el 1 de enero de 2027 a las 20:00 (Madrid). */
(() => {
  if (!document.documentElement.classList.contains('nochevieja')) return;
  const $ = (s, d = document) => d.querySelector(s), UVAS = Date.UTC(2026, 11, 31, 23), CADA = 3000;
  const ORD = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena', 'Décima', 'Undécima', 'Duodécima'];
  const quieto = () => document.documentElement.classList.contains('quieto'), dos = (n) => String(n).padStart(2, '0');
  // Puntos sacados de la escena 3D, en tanto por uno de cada imagen
  const ESFERA = [[0.39795, 0.60094], [0.67402, 0.61575], [0.68249, 0.84603], [0.39271, 0.84301]], UVA = [[40.071, 20.598, 19.929], [54.643, 23.505, 20.143], [64.143, 31.811, 22.929], [67.929, 45.1, 22.929], [67.286, 60.05, 23.071], [56.714, 68.522, 23.143], [38.857, 70.93, 22.357], [20.143, 68.522, 23.214], [9.714, 59.967, 23.071], [9.214, 44.934, 19.0], [12.929, 32.558, 20.929], [25.857, 23.339, 19.786]]; // esquina y ancho de cada uva dentro de la foto del plato

  /* Portada: la torre ocupa el sitio del mecanismo */
  $('.inicio .pieza').innerHTML = `<div class="lienzo torre"><video muted loop playsinline preload="auto" poster="portada/img/torre.webp" aria-hidden="true"><source src="portada/img/torre.mp4" type="video/mp4"><source src="portada/img/torre.webm" type="video/webm"></video><div class="esfera" aria-hidden="true"><img src="portada/img/aguja-hora.webp" alt=""><img src="portada/img/aguja-minuto.webp" alt=""></div></div>`;
  $('.texto p').append(' En Nochevieja, hasta las campanadas.');
  const flip = (t) => `<p><b class="pl">${'<span></span>'.repeat(4)}</b>${t}</p>`;
  $('.texto .acc').insertAdjacentHTML('beforebegin', `<div class="cuenta"><h2>Faltan para las uvas</h2><div class="placas" aria-hidden="true">${['días', 'horas', 'minutos', 'segundos'].map(flip).join('')}</div><p class="oculto"></p></div>`);
  $('.texto .acc .b2').outerHTML = '<button class="b b2" type="button" id="ensayo">Ensayar las campanadas</button>';

  const agujas = $('.esfera').children;
  function coloca(lienzo) { // lleva un cuadrado de 440 px a las cuatro esquinas de la esfera
    const esfera = $('.esfera', lienzo), w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w) return;
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = ESFERA.map(([x, y]) => [x * w, y * h]);
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / D, k = (dx1 * sy - sx * dy1) / D, S = 440;
    esfera.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / S, (y1 - y0 + g * y1) / S, 0, g / S, (x3 - x0 + k * x3) / S, (y3 - y0 + k * y3) / S, 0, k / S, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
  }
  const mide = new ResizeObserver((l) => l.forEach((e) => coloca(e.target))); mide.observe($('.torre'));
  const reloj = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function hora() {
    const [h, m] = reloj.format(Date.now()).split(':').map(Number);
    agujas[0].style.transform = `rotate(${(h % 12) * 30 + m / 2}deg)`; agujas[1].style.transform = `rotate(${m * 6}deg)`;
  }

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
  let hecho = false, minuto = -1;
  function tic() {
    const s = Math.ceil((UVAS - Date.now()) / 1000);
    if (s <= 0) {
      if (!hecho) { hecho = true; $('.cuenta').innerHTML = '<h2 class="feliz">Feliz 2027.</h2>'; $('#ensayo').textContent = 'Repetir las campanadas'; }
      if (s > -30 && !caja.open) abre(UVAS);
    } else {
      [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((n, i) => placa(i, dos(Math.floor(n))));
      if (s <= 20 && !document.hidden && !caja.open) abre(UVAS);
      const d = Math.floor(s / 86400), h = Math.floor(s / 3600 % 24), m = Math.floor(s / 60 % 60);
      if (m !== minuto) { minuto = m; $('.cuenta .oculto').textContent = `${d} días, ${h} horas y ${m} minutos.`; }
    }
    if (new Date().getSeconds() % 10 === 0) hora();
    setTimeout(tic, 1000 - Date.now() % 1000 + 5);
  }

  /* Campanadas */
  const caja = document.createElement('dialog'); caja.className = 'uvas'; caja.setAttribute('aria-labelledby', 'uv-t');
  caja.innerHTML = `<div class="uv-torre"><div class="lienzo torre"><video muted loop playsinline preload="none" poster="portada/img/torre.webp" data-mov="portada/img/repique-mov.webp" aria-hidden="true"><source src="portada/img/repique.mp4" type="video/mp4"><source src="portada/img/repique.webm" type="video/webm"></video><div class="esfera" aria-hidden="true"><img src="portada/img/aguja-hora.webp" alt=""><img src="portada/img/aguja-minuto.webp" alt=""></div></div></div>
  <div class="uv-texto"><canvas aria-hidden="true"></canvas><p class="uv-n" aria-hidden="true"></p><h2 id="uv-t" aria-live="polite" tabindex="-1"></h2><div class="uv-pasos" aria-hidden="true">${'<i></i>'.repeat(12)}</div><p class="uv-p"></p><div class="acc"><button class="b" type="button" data-son></button><button class="b uv-x" type="button">Volver a la portada</button></div></div>
  <div class="uv-plato"><div class="lienzo plato" role="img" aria-label="Doce uvas en un plato de acero, alrededor de una copa de cava"></div></div>`;
  document.body.append(caja); mide.observe($('.torre', caja));
  const vid = $('video', caja), num = $('.uv-n', caja), tit = $('h2', caja), txt = $('.uv-p', caja), pasos = [...caja.querySelectorAll('.uv-pasos i')], bSon = $('[data-son]', caja), lona = $('canvas', caja);
  let audio, sonido = true, turno = 0, espera = [], uvas;
  function pintaSon() { const oye = sonido && audio?.state === 'running'; bSon.textContent = oye ? 'Quitar sonido' : 'Activar sonido'; bSon.setAttribute('aria-pressed', oye); }
  function despierta() { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.onstatechange = pintaSon; audio.resume(); } catch (e) {} pintaSon(); }
  function toque(f, vol, dur) { // campana: parciales reales de bronce, con la caída más larga en los graves
    if (!sonido || audio?.state !== 'running') return; const t = audio.currentTime;
    [[.5, .5, 1.3], [1, 1, 1], [1.19, .55, .8], [1.5, .4, .65], [2, .5, .5], [2.74, .25, .35], [4.1, .12, .2]].forEach(([k, v, d]) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v * .22, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur * d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur * d + .05); });
  }
  function dice(t, p, n = '') { num.textContent = n; tit.textContent = t; txt.textContent = p; }
  function quedan(n) { uvas.forEach((u, i) => u.classList.toggle('fuera', i < 12 - n)); pasos.forEach((e, i) => e.classList.toggle('si', i < 12 - n)); }
  const en = (t, f) => { const d = t - Date.now(); if (d > -400) espera.push(setTimeout(f, Math.max(0, d))); };

  function abre(t0) {
    const real = t0 === UVAS, v = ++turno; espera.forEach(clearTimeout); espera = [];
    if (!uvas) { // el plato vacío y, encima, cada uva por separado
      $('.plato', caja).innerHTML = '<img src="portada/img/uvas-0.webp" alt="">' + UVA.map((_, i) => { const k = (i + 1) % 12, [x, y, a] = UVA[k]; return `<img class="uva" src="portada/img/uva-${k}.webp" alt="" style="left:${x}%;top:${y}%;width:${a}%">`; }).join('');
      uvas = [...caja.querySelectorAll('.uva')];
    }
    pintaSon(); if (!caja.open) { caja.showModal(); tit.focus(); }
    caja.classList.remove('final'); para(vid); quedan(12); burbujas(false);
    dice(real ? 'Coge las uvas.' : 'Prepara las uvas.', 'Primero suenan los cuartos. Todavía no se come ninguna.');
    for (let i = 0; i < 4; i++) { const t = t0 - 7600 + i * 1550; en(t, () => { if (!i) dice('Los cuartos.', 'Todavía no. Espera a la primera campanada.'); toque(620, .5, 1.3); }); en(t + 420, () => toque(495, .5, 1.5)); }
    for (let i = 1; i <= 12; i++) en(t0 + (i - 1) * CADA, () => {
      if (v !== turno) return; if (!vid.quiere) { if (!quieto()) anda(vid); }
      toque(262, 1, 3.6); dice(`${ORD[i - 1]} campanada.`, i < 12 ? 'Una uva menos.' : 'La última. Ya puedes brindar.', i); quedan(12 - i);
      if (!quieto()) num.animate([{ transform: 'scale(1.22)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.75,.2,1)' });
    });
    en(t0 + 12 * CADA + 400, () => { para(vid); caja.classList.add('final'); burbujas(true);
      if (Date.now() >= UVAS) dice('Feliz 2027.', 'Que este año lo repetitivo se haga solo.'); else dice('Ensayo superado.', 'Las de verdad suenan aquí mismo el 31 de diciembre a medianoche.'); });
  }
  function cierra() { turno++; espera.forEach(clearTimeout); espera = []; para(vid); burbujas(false); audio?.suspend(); }
  $('#ensayo').onclick = () => { sonido = true; despierta(); abre(Date.now() + 9600); };
  bSon.onclick = () => { if (sonido && audio?.state === 'running') { sonido = false; pintaSon(); } else { sonido = true; despierta(); } };
  $('.uv-x', caja).onclick = () => caja.close();
  caja.addEventListener('close', cierra);

  /* Burbujas de cava para el brindis */
  let raf = 0;
  function burbujas(si) {
    cancelAnimationFrame(raf); const x = lona.getContext('2d'), e = Math.min(2, devicePixelRatio), w = lona.width = lona.clientWidth * e, h = lona.height = lona.clientHeight * e;
    if (!si || quieto()) return;
    const B = Array.from({ length: 70 }, () => ({ x: Math.random() * w, y: h + Math.random() * h, r: (1 + Math.random() * 3.4) * e, f: Math.random() * 6 })); let a = performance.now();
    (function p(t) { const d = Math.min(.05, (t - a) / 1000) || 0; a = t; x.clearRect(0, 0, w, h);
      for (const b of B) { b.y -= (26 + b.r * 13) * d * e; b.f += d * 2; if (b.y < -9) { b.y = h + 9; b.x = Math.random() * w; } const X = b.x + Math.sin(b.f) * 4 * e; x.globalAlpha = Math.min(1, b.y / h * 1.5) * .8; x.strokeStyle = '#F2CF6B'; x.lineWidth = e; x.beginPath(); x.arc(X, b.y, b.r, 0, 7); x.stroke(); x.fillStyle = '#FFF3C4'; x.beginPath(); x.arc(X - b.r * .35, b.y - b.r * .35, b.r * .22, 0, 7); x.fill(); }
      raf = requestAnimationFrame(p); })(a);
  }
  addEventListener('load', () => { hora(); tic(); });
})();
