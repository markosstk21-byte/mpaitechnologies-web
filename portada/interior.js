// Páginas interiores: menú del móvil y pieza en movimiento de la cabecera.
(() => {
  const raiz = document.documentElement; raiz.classList.add('js');
  const abre = document.querySelector('.abre'), menu = document.getElementById('menu');
  abre.addEventListener('click', () => { const si = menu.classList.toggle('si'); abre.setAttribute('aria-expanded', si); abre.textContent = si ? 'Cerrar' : 'Menú'; });
  const lee = () => { try { return localStorage.getItem('ligero'); } catch { return null; } };
  const guarda = v => { try { localStorage.setItem('ligero', v); } catch { /* sin almacenamiento, solo esta página */ } };
  const boton = document.getElementById('ligero'), video = document.querySelector('.partido .pieza video');
  if (!video) { boton.remove(); return; }
  let quieto = lee() !== null ? lee() === '1' : matchMedia('(prefers-reduced-motion:reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  let visible = false, reloj, suplente = null;
  video.loop = /inicio|clinicas|clubes/.test(video.poster);
  // Algunos iPhone bloquean los vídeos (modo de bajo consumo): entra una imagen animada.
  const suple = () => { if (suplente || quieto) return; suplente = new Image(); suplente.alt = ''; suplente.src = video.dataset.mov; suplente.onload = () => { if (suplente) video.replaceWith(suplente); }; };
  function anda() {
    if (quieto || !visible || suplente) return;
    const p = video.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') suple(); });
    clearTimeout(reloj); reloj = setTimeout(() => { if (visible && !quieto && video.currentTime < .05) suple(); }, 3500);
  }
  function pinta() { boton.textContent = quieto ? 'Activar animaciones' : 'Quitar animaciones'; }
  boton.addEventListener('click', () => { quieto = !quieto; guarda(quieto ? '1' : '0'); pinta(); if (quieto) { video.pause(); if (suplente) { suplente.replaceWith(video); suplente = null; } } else anda(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) anda(); else video.pause(); }, { threshold: .2 }).observe(video.parentElement);
  pinta();
})();
