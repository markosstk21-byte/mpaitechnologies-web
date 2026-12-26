import { SEMANAS } from './componentes/diagnostico-datos.js';
const TAREAS = [['Correos y mensajes', 6, '#FFE23D'], ['Facturas', 4, '#C9B6FF'], ['Citas y avisos', 5, '#93E4D6']];
const MAX = 20, L = 2 * Math.PI * 74, n = (x) => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });

/* Todo sale de las horas que pone la persona; no hay ningún dato inventado. */
export function montarHoras(sec, quieto) {
  const $ = (s) => sec.querySelector(s), meta = TAREAS.map((t) => t[1]), v = [0, 0, 0];
  let techo = 800, raf = 0, antes = 0, visto = false, aviso;
  $('.mandos').innerHTML = TAREAS.map(([t, h], i) => `<label><span><b>${t}</b><output></output></span><input type="range" min="0" max="${MAX}" step="1" value="${h}" data-i="${i}"></label>`).join('');
  $('.graf').innerHTML = '<div class="linea"></div>'.repeat(4) + [...'EFMAMJJASOND'].map((m) => `<div class="mes" data-m="${m}">${TAREAS.map((t) => `<i style="--c:${t[2]}"></i>`).reverse().join('')}</div>`).join('');
  $('.aro').innerHTML = '<circle cx="100" cy="100" r="74" fill="none" stroke="#ffffff1c" stroke-width="30"/>' + TAREAS.map((t) => `<circle class="t" cx="100" cy="100" r="74" fill="none" stroke="${t[2]}" stroke-width="30" transform="rotate(-90 100 100)"/>`).join('') + '<text x="100" y="100"></text><text x="100" y="122">a la semana</text>';
  $('.reparto ul').innerHTML = TAREAS.map((t) => `<li style="--c:${t[2]}"><i></i>${t[0]}<b></b></li>`).join('');
  const mandos = [...sec.querySelectorAll('input')], barras = [...sec.querySelectorAll('.mes')].map((m) => [...m.children].reverse()),
    lineas = [...sec.querySelectorAll('.linea')], arcos = [...sec.querySelectorAll('.t')], totales = [...sec.querySelectorAll('.reparto li b')], graf = $('.graf');
  const paso = (t) => [50, 100, 200, 500, 1000].find((p) => t / p <= 4) || 1000;
  const techoMeta = () => Math.max(200, meta.reduce((a, b) => a + b) * SEMANAS * 1.08);

  function pinta() {
    const sem = v[0] + v[1] + v[2], alto = graf.clientHeight - 26;
    barras.forEach((b, m) => b.forEach((e, i) => { const q = v[i] * SEMANAS * (m + 1) / 12 / techo * alto; e.style.height = Math.max(0, q - 2).toFixed(1) + 'px'; }));
    const p = paso(techoMeta());
    lineas.forEach((e, k) => { const y = (k + 1) * p / techo * alto; e.hidden = y > alto - 22; e.style.bottom = 26 + y + 'px'; e.textContent = n((k + 1) * p) + ' h'; });
    let a = 0;
    arcos.forEach((e, i) => { const f = sem > .01 ? v[i] / sem : 0, solo = f > .999; e.setAttribute('stroke-dasharray', `${Math.max(0, L * f - (solo ? 0 : 5))} ${L}`); e.setAttribute('stroke-dashoffset', -L * a); a += f; });
    totales.forEach((e, i) => { e.textContent = n(v[i] * SEMANAS) + ' h'; });
    $('.anual').textContent = n(sem * SEMANAS) + ' h'; $('.jorn').textContent = n(sem * SEMANAS / 8); $('.aro text').textContent = n(sem) + ' h';
  }
  function anima(t) {
    const dt = Math.min(.05, (t - (antes || t)) / 1000) || .016, k = quieto ? 1 : 1 - Math.exp(-dt * 6.5); antes = t;
    let falta = Math.abs(techoMeta() - techo) / 40;
    techo += (techoMeta() - techo) * k;
    v.forEach((x, i) => { v[i] = x + (meta[i] - x) * k; falta += Math.abs(meta[i] - v[i]); });
    raf = 0;
    if (falta < .01) { v.splice(0, 3, ...meta); techo = techoMeta(); antes = 0; } else raf = requestAnimationFrame(anima);
    pinta();
  }
  const pide = () => { if (!raf && visto) { antes = 0; raf = requestAnimationFrame(anima); } };
  function lee(m) {
    const i = +m.dataset.i, h = meta[i] = +m.value, d = h + (h === 1 ? ' hora' : ' horas') + ' a la semana';
    m.style.setProperty('--v', `calc(16px + (100% - 32px)*${h / MAX})`); m.setAttribute('aria-valuetext', d);
    m.previousElementSibling.lastElementChild.textContent = h + ' h a la semana';
  }
  mandos.forEach((m) => { lee(m); m.oninput = () => {
    lee(m); pide(); clearTimeout(aviso);
    aviso = setTimeout(() => { const s = meta.reduce((a, b) => a + b); $('[role=status]').textContent = `${n(s)} horas a la semana son ${n(s * SEMANAS)} horas al año, ${n(s * SEMANAS / 8)} jornadas de 8 horas.`; }, 700);
  }; });
  techo = techoMeta(); pinta();
  new IntersectionObserver(([x], o) => { if (x.isIntersecting) { visto = true; o.disconnect(); pide(); } }, { threshold: .3 }).observe(graf);
  new ResizeObserver(() => { if (!raf) pinta(); }).observe(graf);
}
