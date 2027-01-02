// MPAI-Technologies · tema de temporada (Navidad y Reyes). Se enciende y se apaga solo por fecha.
// Navidad: del 1 al 31 de diciembre · Reyes: del 1 al 6 de enero · el resto del año no hace nada.
// Para probar: ?temporada=navidad · ?temporada=reyes · ?temporada=no
(() => {
  const q = new URLSearchParams(location.search).get('temporada');
  const hoy = new Date(), mes = hoy.getMonth() + 1, dia = hoy.getDate();
  const fase = q || (mes === 12 ? 'navidad' : mes === 1 && dia <= 6 ? 'reyes' : 'no');
  if (fase !== 'navidad' && fase !== 'reyes') return;

  const reyes = fase === 'reyes';
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guardar = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  const leer = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const raiz = document.documentElement;
  raiz.classList.add('temporada', 't-' + fase);

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('temporada.css?v=2', document.currentScript.src).href;
  // las posiciones se miden cuando ya se han aplicado los estilos
  css.onload = () => dispatchEvent(new Event('resize'));
  document.head.appendChild(css);

  const crear = (etq, clase, html) => {
    const n = document.createElement(etq);
    n.className = clase;
    if (html) n.innerHTML = html;
    return n;
  };
  const capa = crear('div', 'tp');
  document.body.appendChild(capa);

  /* ---------- guirnalda de nodos bajo la cabecera ---------- */
  const guirnalda = crear('div', 'tp-guirnalda');
  guirnalda.setAttribute('aria-hidden', 'true');
  capa.appendChild(guirnalda);
  const pintarGuirnalda = () => {
    const ancho = innerWidth, paso = ancho < 600 ? 56 : 90, n = Math.ceil(ancho / paso);
    let hilo = 'M0 2', nodos = '';
    for (let i = 0; i < n; i++) {
      const x = i * paso;
      hilo += ` Q${x + paso / 2} 26 ${x + paso} 2`;
      nodos += `<circle cx="${x + paso / 2}" cy="15" r="4.5" style="animation-delay:${(i % 5) * 0.35}s"/>`;
    }
    guirnalda.innerHTML = `<svg width="${ancho}" height="30"><path d="${hilo}"/>${nodos}</svg>`;
  };
  pintarGuirnalda();
  addEventListener('resize', pintarGuirnalda);

  /* ---------- nieve (Navidad) o polvo de estrellas (Reyes), con código ---------- */
  const lienzo = crear('canvas', 'tp-cielo');
  lienzo.setAttribute('aria-hidden', 'true');
  capa.appendChild(lienzo);
  const g = lienzo.getContext('2d');
  let copos = [], raf = 0, antes = 0;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = innerWidth * d; lienzo.height = innerHeight * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    copos = Array.from({ length: innerWidth < 600 ? 34 : 80 }, (_, i) => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: 1 + Math.random() * 2.2, v: 14 + Math.random() * 34, f: Math.random() * 6.3,
      c: i % 9 === 0 ? ['0', '1', '{ }', ';', '=>'][i % 5] : ''
    }));
  };
  const nevar = (ms) => {
    const dt = Math.min((ms - antes) / 1000 || 0, 0.05); antes = ms;
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.font = '12px "IBM Plex Mono", monospace';
    for (const c of copos) {
      c.y += c.v * dt * (reyes ? 0.35 : 1); c.f += dt;
      c.x += Math.sin(c.f) * 0.3;
      if (c.y > innerHeight + 10) { c.y = -10; c.x = Math.random() * innerWidth; }
      // azul medio: se ve tanto en las secciones oscuras como en las claras
      g.fillStyle = `rgba(110,185,255,${reyes ? 0.35 + 0.45 * Math.abs(Math.sin(c.f * 1.7)) : 0.75})`;
      if (c.c) { g.fillText(c.c, c.x, c.y); continue; }
      g.beginPath(); g.arc(c.x, c.y, c.r, 0, 6.3); g.fill();
    }
    raf = requestAnimationFrame(nevar);
  };

  /* ---------- viajero que avanza según se baja por la página ---------- */
  const trineo = `<svg viewBox="0 0 150 46" width="150" height="46">
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <path d="M6 30h34q8 0 8-8V14M6 30q-4-4-2-14h12q2 8 12 8h20M10 30v6M36 30v6M2 38h46q6 0 6-6"/>
      <path d="M48 22L72 20M72 20L98 16M98 16L126 12" stroke-dasharray="2 4"/>
    </g>
    <g fill="currentColor"><circle cx="72" cy="20" r="4"/><circle cx="98" cy="16" r="4"/><circle cx="126" cy="12" r="4"/>
      <path d="M74 17l4-9 1 6 4-3-4 8zM100 13l4-9 1 6 4-3-4 8zM128 9l4-8 1 6 4-3-4 7z"/>
      <circle cx="136" cy="14" r="2.5" fill="#fff"/></g></svg>`;
  const camello = (x) => `<g transform="translate(${x} 0)">
      <path d="M2 34q4-12 14-10q4-10 11-1q8-4 11 3l5-14q1-5 7-4l4 4-6 1-3 17q-3 6-8 6l1 13h-3l-4-12H16l-3 12h-3l1-13q-5 0-9-2z"/>
      <circle cx="24" cy="12" r="4"/><path d="M19 8l1-7 3 4 1-5 2 5 3-4v7zM19 24q0-9 5-9t6 8z"/></g>`;
  const caravana = `<svg viewBox="0 0 190 50" width="190" height="50"><g fill="currentColor">${camello(0)}${camello(62)}${camello(124)}</g></svg>`;
  const viajero = crear('div', 'tp-viajero', reyes ? caravana : trineo);
  viajero.setAttribute('aria-hidden', 'true');
  capa.appendChild(viajero);
  const estrella = crear('div', 'tp-estrella', '<svg viewBox="0 0 40 40" width="30" height="30"><path fill="currentColor" d="M20 0l4 16 16 4-16 4-4 16-4-16-16-4 16-4z"/></svg>');
  estrella.setAttribute('aria-hidden', 'true');
  if (reyes) capa.appendChild(estrella);
  // el viajero camina por la franja inferior, entre los botones (izquierda) y la estrella (derecha)
  const avanzar = () => {
    const total = raiz.scrollHeight - innerHeight;
    const p = total > 0 ? Math.min(1, scrollY / total) : 0;
    const ini = (marcador.isConnected ? marcador : quieto).getBoundingClientRect().right + 10;
    const fin = raiz.clientWidth - viajero.offsetWidth - 48;
    viajero.style.transform = `translateX(${ini + p * Math.max(0, fin - ini)}px)`;
  };
  addEventListener('scroll', avanzar, { passive: true });
  addEventListener('resize', avanzar);

  /* ---------- juego: cinco regalos (o cartas) escondidos por la portada ---------- */
  const icono = reyes
    ? '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h26v17H3zM3 8l13 10L29 8"/></g></svg>'
    : '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 13h22v15H5zM3 8h26v5H3zM16 8v20M16 8q-9-1-7-5q4-2 7 5q3-7 7-5q2 4-7 5"/></g></svg>';
  const nombre = reyes ? 'carta' : 'regalo';
  const sitios = document.getElementById('inicio')
    ? ['#como', '#redes', '#trabajos', '#horas', '#quien'].map((s) => document.querySelector(s)).filter(Boolean)
    : [];
  sitios.forEach((s) => s.classList.add('tp-escondite'));
  const encontrados = new Set(JSON.parse(leer('tp-' + fase) || '[]'));

  const aviso = crear('div', 'tp-aviso');
  aviso.setAttribute('role', 'status');
  capa.appendChild(aviso);
  let reloj = 0;
  const decir = (titulo, texto, ms = 7000) => {
    aviso.innerHTML = `<button type="button" aria-label="Cerrar aviso">×</button><strong>${titulo}</strong><span>${texto}</span>`;
    aviso.classList.add('visible');
    aviso.querySelector('button').onclick = () => aviso.classList.remove('visible');
    clearTimeout(reloj);
    reloj = setTimeout(() => aviso.classList.remove('visible'), ms);
  };

  const marcador = crear('button', 'tp-marcador');
  marcador.type = 'button';
  const pintarMarcador = () => {
    marcador.innerHTML = `${icono}<b>${encontrados.size}/${sitios.length}</b>`;
    marcador.setAttribute('aria-label', `Has encontrado ${encontrados.size} de ${sitios.length}. Ver cómo se juega`);
  };
  if (sitios.length) {
    capa.appendChild(marcador);
    pintarMarcador();
    marcador.onclick = () => decir(reyes ? 'Ayuda a los Reyes Magos' : 'Se han caído cinco regalos',
      `Hay ${sitios.length} ${nombre}s escondid${reyes ? 'a' : 'o'}s por la página. Baja y tócal${reyes ? 'a' : 'o'}s.`);
  }
  const chistes = [
    'Este no lo ha clasificado nadie. Típico.',
    'Encontrado sin usar IA. Así de sencillo.',
    'Alguien lo tenía apuntado en un Excel.',
    'Estaba en un grupo de WhatsApp.',
    'Solo lo sabía una persona, y está de vacaciones.'
  ];
  sitios.forEach((sitio, i) => {
    if (encontrados.has(i)) return;
    const b = crear('button', 'tp-regalo', icono);
    b.type = 'button';
    b.setAttribute('aria-label', `Coger ${nombre} escondid${reyes ? 'a' : 'o'}`);
    b.onclick = () => {
      encontrados.add(i); guardar('tp-' + fase, JSON.stringify([...encontrados]));
      b.classList.add('cogido'); setTimeout(() => b.remove(), 450);
      pintarMarcador();
      if (encontrados.size === sitios.length) {
        decir(reyes ? '¡Cartas entregadas!' : '¡Los cinco!',
          reyes ? 'Los Reyes ya las tienen. Los camellos piden que las revise una persona.' : 'Feliz Navidad. Puedes automatizar casi todo; al cuñado, todavía no.', 12000);
      } else decir(`${encontrados.size} de ${sitios.length}`, chistes[i]);
    };
    sitio.appendChild(b);
  });

  /* ---------- saludo y botón para apagar el movimiento ---------- */
  const quieto = crear('button', 'tp-quieto');
  quieto.type = 'button';
  let parado = reducido || leer('tp-quieto') === '1';
  const aplicar = () => {
    cancelAnimationFrame(raf); antes = 0;
    raiz.classList.toggle('tp-parado', parado);
    if (parado) g.clearRect(0, 0, innerWidth, innerHeight);
    else if (!document.hidden) raf = requestAnimationFrame(nevar);
    quieto.textContent = (reyes ? '✦' : '❄') + (parado ? ' Activar' : ' Parar');
    quieto.setAttribute('aria-label', parado ? 'Activar la animación navideña' : 'Parar la animación navideña');
  };
  quieto.onclick = () => { parado = !parado; guardar('tp-quieto', parado ? '1' : '0'); aplicar(); };
  capa.appendChild(quieto);
  document.addEventListener('visibilitychange', aplicar);
  addEventListener('resize', () => { medir(); });
  medir(); aplicar(); avanzar();

  if (sitios.length && !leer('tp-saludo-' + fase)) {
    setTimeout(() => {
      guardar('tp-saludo-' + fase, '1');
      decir(reyes ? 'Vienen los Reyes Magos' : '¡Feliz Navidad!',
        `Hay ${sitios.length} ${nombre}s escondid${reyes ? 'a' : 'o'}s por la página. ¿L${reyes ? 'a' : 'o'}s encuentras?`, 8000);
    }, 3600);
  }
})();
