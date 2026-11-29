// Noria de herramientas: DOM + transforms CSS. Sin dependencias.
const HERRAMIENTAS = [
  ['n8n', 'n8n', 'Los flujos de automatización que conectan tus programas.'],
  ['HubSpot', 'Hs', 'El CRM comercial: contactos, correos y seguimiento.'],
  ['Meta', 'Me', 'Instagram, Facebook y WhatsApp: publicaciones y mensajes conectados a los flujos.'],
  ['Google Ads', 'GA', 'Campañas de anuncios en Google para captar clientes.'],
  ['GoHighLevel', 'GHL', 'CRM y embudos de captación: formularios, citas y seguimiento.'],
  ['Claude', 'Cla', 'El modelo de IA para leer, clasificar y redactar; y para programar.'],
  ['Codex', 'Cx', 'Un segundo modelo que revisa el código antes de entregarlo.'],
  ['Supabase', 'Sb', 'Base de datos PostgreSQL con permisos por fila.'],
  ['PostgreSQL', 'Pg', 'La base de datos que guarda los datos de verdad.'],
  ['Next.js', 'Nx', 'Las aplicaciones web y los paneles.'],
  ['Vercel', 'Vc', 'Donde se publican las aplicaciones, en servidores europeos.'],
  ['Docker', 'Dk', 'Cada servicio en su contenedor, fácil de mover y de copiar.'],
  ['Ubuntu', 'Ub', 'El sistema donde corren los servicios.'],
  ['GitHub', 'Gh', 'Todo el código versionado: se puede auditar y deshacer.'],
  ['Playwright', 'Pw', 'Pruebas automáticas que usan la app como una persona.'],
  ['Python', 'Py', 'Scripts de datos, informes y vídeo.']
];

const NS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180;
const norm = (a) => ((a % 360) + 540) % 360 - 180; // (-180,180]

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}
function svg(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

export function montarNoria(contenedor) {
  const N = HERRAMIENTAS.length, PASO = 360 / N;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let reducido = mq.matches;
  mq.addEventListener && mq.addEventListener('change', () => { reducido = mq.matches; });

  contenedor.textContent = '';
  const c = el('div', 'contenedor');
  c.appendChild(el('p', 'antetitulo', 'Herramientas'));
  c.appendChild(el('h2', 'titulo-seccion', 'Con qué trabajo'));
  c.appendChild(el('p', 'subtitulo', 'Las que uso de verdad en mis proyectos. Gira la noria: arrastra, usa las flechas o la rueda con Mayús.'));

  const escenario = el('div', 'nr');
  escenario.tabIndex = 0;
  escenario.setAttribute('role', 'group');
  escenario.setAttribute('aria-label', 'Noria de herramientas. Usa las flechas izquierda y derecha para girarla.');
  const lienzo = svg('svg', { class: 'nr-svg', 'aria-hidden': 'true', focusable: 'false' });
  const defs = svg('defs', {});
  const grad = svg('radialGradient', { id: 'nr-cristal', cx: '35%', cy: '30%', r: '75%' });
  grad.appendChild(svg('stop', { offset: '0', 'stop-color': '#ffffff' }));
  grad.appendChild(svg('stop', { offset: '1', 'stop-color': '#9fd6ff' }));
  defs.appendChild(grad); lienzo.appendChild(defs);
  const rueda = svg('g', { class: 'nr-rueda' });
  const aro1 = svg('circle', { class: 'nr-aro' });
  const aro2 = svg('circle', { class: 'nr-aro2' });
  rueda.appendChild(aro1); rueda.appendChild(aro2);
  const radios = [], nodos = [], nodos2 = [];
  for (let i = 0; i < N; i++) {
    const r = svg('line', { class: 'nr-radio' }); radios.push(r); rueda.appendChild(r);
  }
  for (let i = 0; i < N; i++) {
    const n2 = svg('circle', { class: 'nr-nodo2', r: 3.5 }); nodos2.push(n2); rueda.appendChild(n2);
    const n = svg('circle', { class: 'nr-nodo', r: 6.5, fill: 'url(#nr-cristal)' }); nodos.push(n); rueda.appendChild(n);
  }
  lienzo.appendChild(rueda);
  const marca = svg('path', { class: 'nr-marca' });
  lienzo.appendChild(marca);
  escenario.appendChild(lienzo);

  const lista = el('ul', 'nr-lista');
  const cabinas = HERRAMIENTAS.map(([nombre, mono, desc]) => {
    const li = el('li', 'nr-cabina');
    li.appendChild(el('span', 'nr-cuerda'));
    const placa = el('span', 'nr-placa');
    placa.appendChild(el('span', 'nr-mono', mono)).setAttribute('aria-hidden', 'true');
    li.appendChild(placa);
    li.appendChild(el('span', 'nr-nombre', nombre));
    li.appendChild(el('span', 'nr-sr', '. ' + desc));
    lista.appendChild(li);
    return li;
  });
  escenario.appendChild(lista);
  c.appendChild(escenario);

  const desc = el('p', 'nr-desc');
  desc.setAttribute('aria-live', 'off'); desc.setAttribute('aria-atomic', 'true'); // se activa solo tras una acción del usuario
  const dNombre = el('strong', 'nr-d-nombre'); const dTexto = el('span', 'nr-d-texto');
  desc.append(dNombre, document.createTextNode(' '), dTexto);
  c.appendChild(desc);

  const ctrl = el('div', 'nr-ctrl');
  const bPrev = el('button', 'nr-btn', '‹'); bPrev.type = 'button'; bPrev.setAttribute('aria-label', 'Herramienta anterior');
  const bPausa = el('button', 'nr-btn nr-pausa', 'Pausar giro'); bPausa.type = 'button'; bPausa.setAttribute('aria-pressed', 'false');
  const bNext = el('button', 'nr-btn', '›'); bNext.type = 'button'; bNext.setAttribute('aria-label', 'Herramienta siguiente');
  ctrl.append(bPrev, bPausa, bNext);
  c.appendChild(ctrl);
  contenedor.appendChild(c);

  // ---- Estado ----
  let W = 800, R = 400, rimTop = 56, thMax = 60 * RAD, cw = 112;
  let ang = 0, vel = 0, snap = null, arrastrando = false, lastInter = -1e9, wheelT = 0, wheelPend = false;
  let sw = 0, swv = 0, prevAng = 0, visible = false, pausaUsuario = false, topIdx = -1, raf = 0, tPrev = 0;
  const VEL_AUTO = -2.4; // grados por segundo
  let anuncia = false;
  function anunciar(si) {
    if (anuncia === si) return;
    anuncia = si; desc.setAttribute('aria-live', si ? 'polite' : 'off');
  }
  const idxAng = (i) => -i * PASO;

  function medir() {
    W = escenario.clientWidth || 600;
    const movil = W < 640;
    cw = movil ? 96 : 112;
    R = movil ? Math.max(260, N * 20) : Math.min(W * 0.4, 520);
    thMax = Math.min(62 * RAD, Math.asin(Math.min(0.98, (W / 2 + cw / 2 + 8) / R)));
    const alto = rimTop + R * (1 - Math.cos(thMax)) + 150;
    escenario.style.height = Math.round(alto) + 'px';
    lienzo.setAttribute('width', W); lienzo.setAttribute('height', Math.round(alto));
    const cx = W / 2, cy = rimTop + R;
    aro1.setAttribute('cx', cx); aro1.setAttribute('cy', cy); aro1.setAttribute('r', R);
    aro2.setAttribute('cx', cx); aro2.setAttribute('cy', cy); aro2.setAttribute('r', R * 0.8);
    for (let i = 0; i < N; i++) {
      const a = i * PASO * RAD, sx = Math.sin(a), sy = -Math.cos(a);
      radios[i].setAttribute('x1', cx); radios[i].setAttribute('y1', cy);
      radios[i].setAttribute('x2', cx + R * sx); radios[i].setAttribute('y2', cy + R * sy);
      nodos[i].setAttribute('cx', cx + R * sx); nodos[i].setAttribute('cy', cy + R * sy);
      nodos2[i].setAttribute('cx', cx + R * 0.8 * sx); nodos2[i].setAttribute('cy', cy + R * 0.8 * sy);
    }
    // puntero sobre el nodo superior
    const px = cx, py = rimTop - 14;
    marca.setAttribute('d', `M${px - 6} ${py - 8} L${px + 6} ${py - 8} L${px} ${py} Z`);
    cabinas.forEach((l) => { l.style.width = cw + 'px'; });
    pintar(0);
  }

  function pintar(dt) {
    const cx = W / 2;
    rueda.setAttribute('transform', `rotate(${ang.toFixed(3)} ${cx} ${rimTop + R})`);
    let mejor = 0, mejorA = 999;
    for (let i = 0; i < N; i++) {
      const a = norm(i * PASO + ang), ar = a * RAD;
      const x = cx + R * Math.sin(ar) - cw / 2, y = rimTop + R * (1 - Math.cos(ar));
      const abs = Math.abs(a);
      if (abs < mejorA) { mejorA = abs; mejor = i; }
      const foco = Math.max(0, 1 - abs / (PASO * 0.9));
      const esc = 1 + 0.2 * foco * foco * (3 - 2 * foco);
      const fuera = Math.min(1, Math.max(0, (thMax / RAD + 6 - abs) / 10));
      const l = cabinas[i];
      l.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${sw.toFixed(2)}deg) scale(${esc.toFixed(3)})`;
      l.style.opacity = fuera.toFixed(2);
      // Sin visibility:hidden: todas las herramientas siguen en el árbol accesible (solo se ocultan a la vista)
      l.style.zIndex = Math.round(foco * 10);
      l.style.setProperty('--f', foco.toFixed(2));
      l.classList.toggle('nr-top', i === mejor && abs < PASO * 0.5);
    }
    if (mejor !== topIdx) { topIdx = mejor; describir(mejor); }
  }

  let tDesc = 0;
  function describir(i) {
    const poner = () => { dNombre.textContent = HERRAMIENTAS[i][0] + ' —'; dTexto.textContent = HERRAMIENTAS[i][2]; desc.classList.remove('nr-oculta'); };
    clearTimeout(tDesc);
    if (reducido || !dNombre.textContent) { poner(); return; }
    desc.classList.add('nr-oculta');
    tDesc = setTimeout(poner, 170);
  }

  function irA(k) { // k = índice de herramienta (se llega por el camino más corto)
    const objetivo = idxAng(k);
    snap = ang + norm(objetivo - ang);
    vel = 0; lastInter = performance.now();
    if (reducido) { ang = snap; snap = null; pintar(0); }
  }
  const cercano = () => Math.round(-ang / PASO);
  const mover = (d) => irA(cercano() + d);

  function paso(t) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, (t - (tPrev || t)) / 1000) || 0.016;
    tPrev = t;
    if (!arrastrando) {
      if (wheelPend && t - wheelT > 160) { wheelPend = false; irA(cercano()); }
      if (snap != null) {
        ang += (snap - ang) * Math.min(1, dt * (reducido ? 40 : 7));
        if (Math.abs(snap - ang) < 0.02) { ang = snap; snap = null; }
      } else if (Math.abs(vel) > 6) {
        ang += vel * dt; vel *= Math.exp(-dt * 2.6);
        if (Math.abs(vel) <= 6) { vel = 0; irA(cercano()); }
      } else if (!reducido && !pausaUsuario && !wheelPend && t - lastInter > 4000 && !hayFoco()) {
        anunciar(false); // girando sola: sin anuncios
        ang += VEL_AUTO * dt;
      }
    }
    // balanceo amortiguado
    const movio = ang !== prevAng;
    const omega = (ang - prevAng) / dt; prevAng = ang;
    if (reducido) { sw = 0; swv = 0; }
    else {
      const objetivo = Math.max(-11, Math.min(11, -omega * 0.06));
      swv += (45 * (objetivo - sw) - 5.5 * swv) * dt; sw += swv * dt;
    }
    pintar(dt);
    // Se detiene el ciclo si no hay nada que animar; lo reanuda cualquier interacción
    const autoPosible = !reducido && !pausaUsuario && !hayFoco();
    const quieto = !arrastrando && snap == null && !wheelPend && Math.abs(vel) <= 6
      && !movio && Math.abs(sw) < 0.01 && Math.abs(swv) < 0.01;
    if (quieto && !autoPosible) { sw = 0; swv = 0; return; }
    pedir();
  }
  const hayFoco = () => escenario.contains(document.activeElement) || ctrl.contains(document.activeElement);
  function pedir() { if (!raf && visible) { tPrev = 0; raf = requestAnimationFrame(paso); } }

  // ---- Entrada ----
  let xPrev = 0, tPrevPtr = 0, id = null, movido = 0;
  escenario.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    id = ev.pointerId; xPrev = ev.clientX; tPrevPtr = ev.timeStamp; movido = 0; vel = 0; snap = null;
    anunciar(true); pedir();
  });
  escenario.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== id) return;
    const dx = ev.clientX - xPrev;
    movido += Math.abs(dx);
    if (!arrastrando && movido > 5) {
      arrastrando = true; escenario.classList.add('nr-arrastra');
      try { escenario.setPointerCapture(id); } catch (e) {}
    }
    if (arrastrando) {
      const d = (dx / R) / RAD;
      ang += d;
      const dts = Math.max(1, ev.timeStamp - tPrevPtr);
      vel = 0.7 * vel + 0.3 * (d / dts * 1000);
      xPrev = ev.clientX; tPrevPtr = ev.timeStamp; lastInter = performance.now();
      pedir();
    }
  });
  const soltar = (ev) => {
    if (ev.pointerId !== id) return;
    id = null;
    if (arrastrando) {
      arrastrando = false; escenario.classList.remove('nr-arrastra'); lastInter = performance.now();
      if (reducido || Math.abs(vel) < 20) irA(cercano());
      vel = Math.max(-600, Math.min(600, vel));
    }
    pedir();
  };
  escenario.addEventListener('pointerup', soltar);
  escenario.addEventListener('pointercancel', soltar);
  escenario.addEventListener('lostpointercapture', soltar);

  escenario.addEventListener('wheel', (ev) => {
    const d = ev.shiftKey && !ev.deltaX ? ev.deltaY : ev.deltaX;
    if (!d || (!ev.shiftKey && Math.abs(ev.deltaX) <= Math.abs(ev.deltaY))) return; // vertical: desplazamiento normal de la página
    ev.preventDefault();
    snap = null; vel = 0; anunciar(true);
    ang -= (d / R) / RAD * 0.9;
    wheelT = performance.now(); wheelPend = true; lastInter = wheelT;
    pedir();
  }, { passive: false });

  escenario.addEventListener('keydown', (ev) => {
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(ev.key)) anunciar(true);
    if (ev.key === 'ArrowRight') { ev.preventDefault(); mover(1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); mover(-1); }
    else if (ev.key === 'Home') { ev.preventDefault(); irA(0); }
    else if (ev.key === 'End') { ev.preventDefault(); irA(N - 1); }
    pedir();
  });
  bPrev.addEventListener('click', () => { anunciar(true); mover(-1); pedir(); });
  bNext.addEventListener('click', () => { anunciar(true); mover(1); pedir(); });
  bPausa.addEventListener('click', () => {
    pausaUsuario = !pausaUsuario;
    bPausa.setAttribute('aria-pressed', String(pausaUsuario));
    bPausa.textContent = pausaUsuario ? 'Reanudar giro' : 'Pausar giro';
    pedir();
  });
  // El foco detiene (o devuelve) el giro automático
  [escenario, ctrl].forEach((n) => { n.addEventListener('focusin', pedir); n.addEventListener('focusout', pedir); });
  mq.addEventListener && mq.addEventListener('change', pedir);
  if (reducido) { bPausa.hidden = true; }

  // ---- Ciclo de vida ----
  if ('ResizeObserver' in window) new ResizeObserver(medir).observe(escenario.parentNode);
  else addEventListener('resize', medir);
  medir();
  ang = idxAng(0); prevAng = ang; pintar(0);
  const alt = () => { visible = !document.hidden && enPantalla; if (visible) { tPrev = 0; pedir(); } };
  let enPantalla = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { enPantalla = en.isIntersecting; alt(); }, { rootMargin: '80px' }).observe(escenario);
  }
  document.addEventListener('visibilitychange', alt);
  alt();
}
