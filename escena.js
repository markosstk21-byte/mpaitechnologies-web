// escena.js — Portada 3D de MPAI-Technologies.
// Módulo ES con three.js r187 (local, vendor/). Contrato en GUION-3D.md (especificación v3).
// Protagonista: el logotipo de MPAI en 3D. Fondo: un universo de código digital.
// Todo el estado visible depende de t (0..9) mediante fotogramas clave interpolados,
// para que cualquier punto intermedio sea coherente hacia delante y hacia atrás.

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

export const N = 10;

// ───────────────────────── utilidades ─────────────────────────
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, f) => a + (b - a) * f;
const suave = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const sstep = (a, b, x) => suave((x - a) / (b - a));
const DEG = Math.PI / 180;

// Interpola una tabla de N valores (uno por escena) en t.
function kf(tabla, t) {
  const i = clamp(Math.floor(t), 0, tabla.length - 2);
  return lerp(tabla[i], tabla[i + 1], suave(t - i));
}
// Igual, para tablas de vectores [x,y,z].
function kfv(tabla, t, out) {
  const i = clamp(Math.floor(t), 0, tabla.length - 2);
  const f = suave(t - i), a = tabla[i], b = tabla[i + 1];
  return out.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
}
// Peso de la escena i (1 en i, 0 a una escena de distancia).
const peso = (t, i) => suave(1 - Math.abs(t - i));

function aleatorio(semilla) { // generador determinista (mulberry32)
  let s = semilla >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// ───────────────────────── paleta ─────────────────────────
const C = {
  fondo: new THREE.Color('#060f1f'), fondo2: new THREE.Color('#0a1930'),
  fondoClaro: new THREE.Color('#e8f0fa'), fondoClaro2: new THREE.Color('#dbe8f7'),
  marino: new THREE.Color('#14539b'), marinoTexto: new THREE.Color('#0d2440'), oroClaro: new THREE.Color('#1a63b5'),
  azul: new THREE.Color('#4fa8ff'), brillo: new THREE.Color('#7cc6ff'), claro: new THREE.Color('#9fd6ff'),
  oro: new THREE.Color('#8fd0ff'), ambar: new THREE.Color('#8fd0ff'), turquesa: new THREE.Color('#7cc6ff'),
  acero: new THREE.Color('#7fa9d6'), blanco: new THREE.Color('#eef6ff'), iazul: new THREE.Color('#6cc4ff'),
};

// ───────────────────────── tabla de ambiente por escena (R2) ─────────────────────────
//            0      1      2      3      4      5      6      7      8      9
const AMB = {
  // tema: 0 = oscuro, 1 = claro («universo de día»). Escenas 2, 4, 6 y 8 en claro (v4, P2).
  tema:     [0,     0,     1,     0,     1,     0,     1,     0,     1,     0   ],
  niebla:   [0.010, 0.012, 0.011, 0.011, 0.010, 0.012, 0.011, 0.011, 0.010, 0.009], // nitidez: menos neblina
  bloom:    [0.42,  0.36,  0.03,  0.40,  0.04,  0.38,  0.04,  0.38,  0.03,  0.48], // nitidez: halo contenido
  expo:     [1.05,  0.95,  1.00,  1.00,  1.00,  1.00,  1.00,  1.00,  1.02,  1.08],
  lluvia:   [1.00,  0.75,  0.60,  0.60,  0.55,  0.60,  0.60,  0.60,  0.65,  1.00],
  vel:      [1.00,  1.40,  0.70,  0.90,  0.90,  0.80,  0.90,  0.85,  0.90,  1.00],
  ambar:    [0.00,  1.00,  0.25,  0.00,  0.00,  0.00,  0.00,  0.00,  0.00,  0.00],
  nebTono:  [0.00,  0.35,  0.20,  0.00,  0.10,  0.15,  0.05,  0.00,  0.00,  0.10],
  velo:     [0.55,  0.62,  0.62,  0.60,  0.60,  0.62,  0.62,  0.62,  0.60,  0.55],
};
// Colores de acento del texto por escena: acc (resalte), em1/em2 (degradado).
const ACENTO = [
  // oscuro: acento #4fa8ff, degradado #4fa8ff→#9fd6ff · claro: #14539b, degradado #14539b→#1f6fc4 (v4, P1-P2)
  ['#4fa8ff', '#4fa8ff', '#9fd6ff'], ['#4fa8ff', '#4fa8ff', '#9fd6ff'], ['#14539b', '#14539b', '#1f6fc4'],
  ['#4fa8ff', '#4fa8ff', '#9fd6ff'], ['#14539b', '#14539b', '#1f6fc4'], ['#4fa8ff', '#4fa8ff', '#9fd6ff'],
  ['#14539b', '#14539b', '#1f6fc4'], ['#4fa8ff', '#4fa8ff', '#9fd6ff'], ['#14539b', '#14539b', '#1f6fc4'],
  ['#4fa8ff', '#4fa8ff', '#9fd6ff'],
].map((f) => f.map((h) => new THREE.Color(h)));

// ───────────────────────── cámara por fotogramas clave (R3) ─────────────────────────
// [objetivoX, objetivoY, objetivoZ, distancia, giro°, inclinación°, fov, descentrado]
// Descentrado: en escritorio desplaza en X (objeto a la derecha); en móvil, en Y
// (positivo = arriba, negativo = abajo).
const CAM_ESCRITORIO = [
  // descentrado: positivo = objeto a la derecha. Claras (2,4,6,8) a la izquierda: zigzag con el texto.
  [0.0, 0.15, 0, 21.5, -12, 4, 34, 0.50],
  [0.0, 0.10, 0, 18.5, 10, 4, 38, 0.50],
  [0.0, 0.00, 0, 16.5, -6, 3, 38, -0.50],
  [0.0, 0.00, 0, 20.5, 20, 9, 38, 0.50],
  [0.0, 1.00, 0, 21.0, 13, 10, 38, -0.50],
  [0.2, 0.20, 0, 15.0, -16, 6, 38, 0.50],
  [0.0, -0.40, 0, 16.0, 10, 5, 38, -0.50],
  [0.0, 0.00, 0, 14.5, -10, 6, 38, 0.50],
  [0.0, 0.10, 0, 17.0, 22, 12, 38, -0.50],
  [0.0, 0.40, 0, 27.0, 0, 6, 36, 0.48],
];
// Desplazamiento vertical en escritorio (positivo = arriba): claras arriba, oscuras abajo.
const DESC_Y_ESCRITORIO = [-0.20, -0.20, 0.22, -0.20, 0.22, -0.20, 0.00, -0.20, 0.22, -0.20]; // 6: más baja, para que la tarjeta de arriba no se corte bajo la cabecera
const CAM_MOVIL = [
  // descentrado vertical (positivo = arriba): oscuras con el objeto abajo y el texto arriba;
  // claras (2,4,6,8) con el objeto arriba y el texto abajo
  [0.0, 0.30, 0, 32.0, -10, 4, 46, -0.46],
  [0.0, 0.10, 0, 25.0, 8, 4, 48, -0.42],
  [0.0, 0.00, 0, 23.0, -5, 3, 48, 0.40],
  [0.0, 0.00, 0, 28.0, 14, 8, 48, -0.42],
  [0.0, 0.90, 0, 27.0, 10, 9, 48, 0.40],
  [0.0, 0.20, 0, 21.0, -12, 5, 48, -0.42],
  [-0.1, -0.30, 0, 24.0, 8, 4, 48, 0.40],
  [0.0, 0.00, 0, 22.0, -8, 5, 48, -0.25], // paneles: más arriba, para no tocar la flecha
  [0.0, 0.20, 0, 26.0, 18, 10, 48, 0.40],
  [0.0, 0.40, 0, 38.0, 0, 5, 46, -0.44],
];

// ───────────────────────── niveles de calidad (R7) ─────────────────────────
const NIVELES = [
  // Nitidez: al bajar de nivel se pierde antes el bloom y el MSAA que la resolución.
  { dpr: 1.0, msaa: 0, bloom: false },
  { dpr: 1.5, msaa: 0, bloom: true },
  { dpr: 2.0, msaa: 2, bloom: true },
  { dpr: 2.0, msaa: 4, bloom: true },
];

// ───────────────────────── fragmentos GLSL compartidos ─────────────────────────
const GLSL_RUIDO = /* glsl */`
float hash11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float hash31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float ruido3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*ruido3(p); p*=2.03; a*=.5; } return s; }
`;

// ───────────────────────── texturas dibujadas en canvas ─────────────────────────
// Nitidez: todas las texturas se dibujan al doble de resolución (el código de dibujo sigue en unidades lógicas).
const ESC_TEX = 2;
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w * ESC_TEX; c.height = h * ESC_TEX; const ctx = c.getContext('2d'); ctx.scale(ESC_TEX, ESC_TEX); return [c, ctx]; }
function texDe(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

function rectRed(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Atlas de glifos de código: 8×8 celdas.
const GLIFOS = ['0', '1', '{', '}', '(', ')', '<', '>', '/', ';', '=', '#', '$', 'λ', '[', ']', '*', '+', '-', '%', '&', '|', '!', '?',
  ':', 'A', 'B', 'C', 'D', 'E', 'F', '2', '3', '4', '5', '6', '7', '8', '9', 'x', 'f', 'n', 'i', '=>', 'if', 'fn', '&&', '++',
  '//', '0x', '::', '</>', '{}', '()', 'ai', 'id', 'λx', '[]', '~', '^', '@', '\\', 'io', '01'];
function crearAtlas(desenfoque) {
  const celda = 64, [c, ctx] = lienzo(celda * 8, celda * 8);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (desenfoque) ctx.filter = `blur(${desenfoque * ESC_TEX}px)`; // el filtro no se escala con ctx.scale
  GLIFOS.forEach((g, i) => {
    const cx = (i % 8) * celda + celda / 2, cy = Math.floor(i / 8) * celda + celda / 2;
    const tam = g.length === 1 ? 44 : g.length === 2 ? 30 : 22;
    ctx.font = `600 ${tam}px ui-monospace, "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace`;
    ctx.fillText(g, cx, cy + 2);
  });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}

function texResplandor() { // halo gaussiano
  const [c, ctx] = lienzo(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

function texFilo(w, h, radio) { // contorno de luz de un rectángulo redondeado (margen 12 %)
  const px = 512, py = Math.round(512 * h / w), [c, ctx] = lienzo(px, py);
  const m = 0.12 * Math.min(px, py) * 0.5, r = radio * px / w;
  ctx.strokeStyle = '#fff';
  ctx.filter = `blur(${6 * ESC_TEX}px)`; ctx.lineWidth = 8; rectRed(ctx, m, m, px - 2 * m, py - 2 * m, r); ctx.stroke();
  ctx.filter = 'none'; ctx.lineWidth = 4; rectRed(ctx, m, m, px - 2 * m, py - 2 * m, r); ctx.stroke();
  return new THREE.CanvasTexture(c);
}
function texReflejo() { // brillo especular diagonal para la cara de las tarjetas
  const [c, ctx] = lienzo(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.35, 'rgba(255,255,255,.08)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

// Iconos de las tarjetas (luz propia, siempre legibles).
const TINTA = '#d6ecff', ACENTO_ICO = '#4fa8ff', SUAVE = 'rgba(159,214,255,.5)';
function lineasTexto(ctx, x, y, w, n, paso, ancho) {
  ctx.fillStyle = SUAVE;
  for (let i = 0; i < n; i++) { const l = w * (i % 3 === 2 ? 0.6 : 0.92); rectRed(ctx, x, y + i * paso, l, ancho, ancho / 2); ctx.fill(); }
}
function texIcono(tipo) {
  const W = 512, H = 352, [c, ctx] = lienzo(W, H);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // cabecera de tarjeta: tres puntos y una barra (sin texto)
  ctx.fillStyle = 'rgba(159,214,255,.45)';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(40 + i * 22, 38, 6, 0, 7); ctx.fill(); }
  rectRed(ctx, 120, 32, 150, 12, 6); ctx.fill();
  const x0 = 60, y0 = 84; // zona del icono
  ctx.strokeStyle = TINTA; ctx.lineWidth = 15; ctx.fillStyle = TINTA;
  switch (tipo) {
    case 'correo':
      rectRed(ctx, x0, y0 + 20, 190, 136, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + 8, y0 + 30); ctx.lineTo(x0 + 95, y0 + 100); ctx.lineTo(x0 + 182, y0 + 30); ctx.stroke();
      ctx.fillStyle = ACENTO_ICO; ctx.beginPath(); ctx.arc(x0 + 190, y0 + 22, 20, 0, 7); ctx.fill();
      break;
    case 'hoja': {
      ctx.lineWidth = 10; rectRed(ctx, x0, y0, 200, 180, 12); ctx.stroke();
      ctx.fillStyle = 'rgba(79,168,255,.55)'; ctx.fillRect(x0 + 3, y0 + 3, 194, 38);
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(214,236,255,.8)';
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x0, y0 + i * 36 + 6); ctx.lineTo(x0 + 200, y0 + i * 36 + 6); ctx.stroke(); }
      for (let j = 1; j < 3; j++) { ctx.beginPath(); ctx.moveTo(x0 + j * 66, y0); ctx.lineTo(x0 + j * 66, y0 + 180); ctx.stroke(); }
      break; }
    case 'chat':
      rectRed(ctx, x0, y0 + 10, 170, 100, 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + 34, y0 + 110); ctx.lineTo(x0 + 22, y0 + 142); ctx.lineTo(x0 + 66, y0 + 110); ctx.stroke();
      ctx.fillStyle = ACENTO_ICO; rectRed(ctx, x0 + 80, y0 + 100, 150, 80, 22); ctx.fill();
      ctx.fillStyle = '#06101f'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x0 + 120 + i * 34, y0 + 140, 8, 0, 7); ctx.fill(); }
      break;
    case 'factura':
      ctx.beginPath(); ctx.moveTo(x0 + 20, y0); ctx.lineTo(x0 + 180, y0); ctx.lineTo(x0 + 180, y0 + 180);
      for (let i = 0; i < 6; i++) ctx.lineTo(x0 + 180 - (i + 0.5) * 26.6, y0 + (i % 2 ? 180 : 164));
      ctx.lineTo(x0 + 20, y0 + 180); ctx.closePath(); ctx.stroke();
      ctx.font = 'bold 64px system-ui, sans-serif'; ctx.fillStyle = ACENTO_ICO; ctx.textAlign = 'center'; ctx.fillText('€', x0 + 100, y0 + 82);
      lineasTexto(ctx, x0 + 45, y0 + 110, 110, 3, 18, 8);
      break;
    case 'crm':
      for (let i = 0; i < 3; i++) {
        const y = y0 + i * 62;
        ctx.fillStyle = i === 0 ? ACENTO_ICO : TINTA; ctx.beginPath(); ctx.arc(x0 + 24, y + 26, 20, 0, 7); ctx.fill();
        ctx.fillStyle = SUAVE; rectRed(ctx, x0 + 60, y + 12, 170, 12, 6); ctx.fill(); rectRed(ctx, x0 + 60, y + 32, 110, 10, 5); ctx.fill();
      }
      break;
    case 'calendario':
      ctx.lineWidth = 12; rectRed(ctx, x0, y0 + 20, 210, 165, 16); ctx.stroke();
      ctx.fillStyle = ACENTO_ICO; ctx.fillRect(x0 + 4, y0 + 24, 202, 34);
      ctx.fillStyle = TINTA; ctx.fillRect(x0 + 45, y0, 12, 40); ctx.fillRect(x0 + 153, y0, 12, 40);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) {
        ctx.fillStyle = (r === 1 && k === 3) ? ACENTO_ICO : 'rgba(214,236,255,.55)';
        ctx.fillRect(x0 + 18 + k * 38, y0 + 74 + r * 36, 24, 22);
      }
      break;
    case 'carpeta':
      ctx.beginPath(); ctx.moveTo(x0, y0 + 30); ctx.lineTo(x0 + 70, y0 + 30); ctx.lineTo(x0 + 90, y0 + 52); ctx.lineTo(x0 + 220, y0 + 52);
      ctx.lineTo(x0 + 220, y0 + 180); ctx.lineTo(x0, y0 + 180); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = 'rgba(79,168,255,.35)'; ctx.fill();
      lineasTexto(ctx, x0 + 30, y0 + 90, 160, 3, 26, 10);
      break;
    case 'persona':
      ctx.fillStyle = '#cfeaff'; ctx.beginPath(); ctx.arc(x0 + 110, y0 + 52, 40, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x0 + 30, y0 + 190); ctx.quadraticCurveTo(x0 + 30, y0 + 100, x0 + 110, y0 + 100);
      ctx.quadraticCurveTo(x0 + 190, y0 + 100, x0 + 190, y0 + 190); ctx.closePath(); ctx.fill();
      break;
  }
  // líneas de texto a la derecha del icono
  if (tipo !== 'persona') lineasTexto(ctx, 310, 100, 160, 5, 34, 17);
  else lineasTexto(ctx, 310, 120, 150, 3, 38, 17);
  return texDe(c);
}
function texDocumento() {
  const [c, ctx] = lienzo(384, 512);
  ctx.fillStyle = 'rgba(159,214,255,.6)'; rectRed(ctx, 36, 40, 200, 22, 8); ctx.fill();
  ctx.fillStyle = SUAVE;
  for (let i = 0; i < 13; i++) { const w = i % 4 === 3 ? 180 : 300; rectRed(ctx, 36, 96 + i * 30, w, 12, 6); ctx.fill(); }
  return texDe(c);
}
function texCheck() {
  const [c, ctx] = lienzo(128, 128);
  ctx.fillStyle = '#4fa8ff'; ctx.beginPath(); ctx.arc(64, 64, 56, 0, 7); ctx.fill();
  ctx.strokeStyle = '#04131c'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(36, 66); ctx.lineTo(56, 86); ctx.lineTo(94, 44); ctx.stroke();
  return texDe(c);
}
function texCifra(tipo) { // mosaicos abstractos del panel: formas, no datos
  const [c, ctx] = lienzo(256, 192);
  ctx.fillStyle = 'rgba(159,214,255,.5)'; rectRed(ctx, 20, 20, 90, 12, 6); ctx.fill();
  if (tipo === 0) {
    ctx.fillStyle = '#d6ecff'; rectRed(ctx, 20, 70, 120, 56, 12); ctx.fill();
    ctx.fillStyle = '#7cc6ff'; ctx.beginPath(); ctx.moveTo(180, 120); ctx.lineTo(206, 76); ctx.lineTo(232, 120); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#d6ecff'; rectRed(ctx, 20, 70, 90, 56, 12); ctx.fill();
    ctx.fillStyle = SUAVE; rectRed(ctx, 20, 146, 200, 12, 6); ctx.fill();
  }
  return texDe(c);
}

// ───────────────────────── hilos de luz (R5) ─────────────────────────
// Tubo cuya curva Bézier cuadrática se evalúa en el vertex shader; los pulsos viajan en
// el fragment shader. Mover los extremos = cambiar 3 uniforms.
function crearGeoHilo(seg, rad) {
  const n = (seg + 1) * (rad + 1), u = new Float32Array(n), a = new Float32Array(n), idx = [];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; u[k] = i / seg; a[k] = j / rad * Math.PI * 2; }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const A = i * (rad + 1) + j, B = A + rad + 1; idx.push(A, B, A + 1, B, B + 1, A + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aU', new THREE.BufferAttribute(u, 1)); g.setAttribute('aAng', new THREE.BufferAttribute(a, 1));
  g.setIndex(idx); return g;
}
const VS_HILO = /* glsl */`
uniform vec3 p0; uniform vec3 p1; uniform vec3 p2; uniform float uRadio;
attribute float aU; attribute float aAng;
varying float vU; varying float vBorde; varying float vNiebla;
uniform float uDens;
void main(){
  float u = aU, v = 1.0-u;
  vec3 P = v*v*p0 + 2.0*v*u*p1 + u*u*p2;
  vec3 T = normalize(2.0*v*(p1-p0) + 2.0*u*(p2-p1) + 1e-5);
  vec3 ref = abs(T.y) < 0.95 ? vec3(0,1,0) : vec3(1,0,0);
  vec3 Nn = normalize(cross(T, ref)); vec3 Bn = cross(T, Nn);
  vec3 nrm = cos(aAng)*Nn + sin(aAng)*Bn;
  vec4 mv = modelViewMatrix * vec4(P + uRadio*nrm, 1.0);
  vec3 nv = normalize(normalMatrix * nrm);
  vBorde = abs(nv.z);
  vU = u;
  float d = -mv.z; vNiebla = exp(-uDens*uDens*d*d);
  gl_Position = projectionMatrix * mv;
}`;
const FS_HILO = /* glsl */`
uniform vec3 uColor; uniform vec3 uColorPulso; uniform float uTiempo; uniform float uNum; uniform float uVel;
uniform float uBase; uniform float uPulso; uniform float uOpacidad; uniform float uProgreso;
uniform float uTema; uniform vec3 uClaro; uniform vec3 uClaroPulso;
varying float vU; varying float vBorde; varying float vNiebla;
void main(){
  if (vU > uProgreso) discard;
  float x = fract(vU*uNum - uTiempo*uVel);
  float p = pow(x, 10.0) * 1.0 + pow(x, 60.0) * 2.0;
  float cabeza = smoothstep(uProgreso-0.04, uProgreso, vU) * step(uProgreso, 0.999);
  float nucleo = 0.35 + 0.65*vBorde;
  vec3 col = uColor*uBase*nucleo + uColorPulso*(p*uPulso + cabeza*2.0)*nucleo;
  // tema claro: hilo azul marino opaco con pulsos azul eléctrico (mezcla premultiplicada)
  float k = clamp(p*uPulso*0.6 + cabeza, 0.0, 1.0);
  float aC = clamp(0.55 + 0.45*vBorde + k, 0.0, 1.0);
  vec3 cC = mix(uClaro, uClaroPulso, k) * aC;
  float f = uOpacidad * vNiebla;
  gl_FragColor = mix(vec4(col, 0.0), vec4(cC, aC), uTema) * f;
}`;

// Mezcla premultiplicada: con alfa 0 suma (brillo en oscuro); con alfa 1 tapa (tinta en claro).
const PREMULT = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

// ───────────────────────── la escena ─────────────────────────
export function crearEscena(canvas, { movil = false, reducido = false, calidad = null } = {}) {
  const params = new URLSearchParams(location.search);
  let destruida = false;

  // Renderer. Si WebGL falla, el constructor lanza y la página usa la versión sin 3D.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(C.fondo, 1);

  let nivel = calidad != null ? clamp(calidad | 0, 0, 3) : (movil ? 1 : 2);
  const nivelForzado = calidad != null;

  const escena = new THREE.Scene();
  escena.background = C.fondo.clone();
  escena.fog = new THREE.FogExp2(C.fondo.clone(), 0.018);

  const camara = new THREE.PerspectiveCamera(36, 1, 0.1, 900);
  escena.add(camara);

  // Entorno de estudio para los materiales físicos (R4)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;
  escena.environmentIntensity = 0.9;
  pmrem.dispose();

  const luzClave = new THREE.DirectionalLight('#cfe6ff', 1.6); luzClave.position.set(4, 6, 8); escena.add(luzClave);
  const luzAzul = new THREE.PointLight('#4fa8ff', 18, 30, 1.6); luzAzul.position.set(-4, 2, 4); escena.add(luzAzul);

  // Uniforms compartidos (un solo objeto {value} referenciado por muchos materiales)
  const U = {
    uTiempo: { value: 0 }, uFase: { value: 0 }, uDens: { value: 0.018 },
    uEscalaPx: { value: 500 }, uAtlas: { value: crearAtlas(0) }, uAtlasBorroso: { value: crearAtlas(1.5) },
    uOnda: { value: new THREE.Vector2(-100, 0) }, uAmbar: { value: 0 }, uLluvia: { value: 1 }, uTema: { value: 0 },
  };

  const geoHilo = crearGeoHilo(64, 8);
  function crearHilo(p0, p1, p2, o = {}) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        p0: { value: p0.clone() }, p1: { value: p1.clone() }, p2: { value: p2.clone() },
        uRadio: { value: o.radio ?? 0.03 }, uColor: { value: new THREE.Color(o.color ?? '#4fa8ff') },
        uColorPulso: { value: new THREE.Color(o.pulso ?? '#bfe4ff') }, uTiempo: U.uTiempo, uDens: U.uDens,
        uNum: { value: o.num ?? 2 }, uVel: { value: o.vel ?? 0.5 }, uBase: { value: o.base ?? 0.45 },
        uPulso: { value: o.intensidad ?? 1.6 }, uOpacidad: { value: 1 }, uProgreso: { value: 1 },
        uTema: U.uTema, uClaro: { value: new THREE.Color(o.claro ?? '#14539b') }, uClaroPulso: { value: new THREE.Color(o.claroPulso ?? '#4fa8ff') },
      },
      vertexShader: VS_HILO, fragmentShader: FS_HILO, transparent: true, depthWrite: false, ...PREMULT,
    });
    const m = new THREE.Mesh(geoHilo, mat); m.frustumCulled = false; m.renderOrder = 2; return m;
  }
  const fijarHilo = (h, a, b, c) => { const u = h.material.uniforms; u.p0.value.copy(a); u.p1.value.copy(b); u.p2.value.copy(c); };

  // Gestión de opacidades: cada grupo registra sus materiales y su opacidad base.
  function registrar(obj) {
    const mats = [];
    obj.traverse((o) => {
      if (!o.material) return;
      for (const m of [].concat(o.material)) {
        if (m.userData.base === undefined) m.userData.base = m.uniforms?.uOpacidad ? m.uniforms.uOpacidad.value : m.opacity;
        mats.push(m);
      }
    });
    obj.userData.mats = mats; return obj;
  }
  function opacidad(obj, a) {
    obj.visible = a > 0.003;
    for (const m of obj.userData.mats) {
      if (m.uniforms?.uOpacidad) m.uniforms.uOpacidad.value = m.userData.base * a;
      else m.opacity = m.userData.base * a;
    }
  }

  const texHalo = texResplandor();

  // ── Tema claro/oscuro (v4, P2) para materiales estándar ──
  // Aditivos (halos, filos, aristas, pulsos): en oscuro suman luz; en claro pasan a tinta
  // azul marino con mezcla premultiplicada. Sin recompilar: todo va por el uniform uTema.
  function parcheTema(m) {
    const halo = m.map === texHalo;
    const claro = new THREE.Color(m.userData.claroColor ?? (halo ? '#14539b' : '#14539b'));
    const fuerza = { value: m.userData.claroFuerza ?? (halo ? 0.10 : 0.9) };
    const modo = m.vertexColors ? 1 : 0;
    m.userData.colClaro = claro; m.userData.fuerzaClaro = fuerza;
    Object.assign(m, PREMULT); m.transparent = true; m.depthWrite = false; m.fog = false;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTema = U.uTema; sh.uniforms.uColClaro = { value: claro }; sh.uniforms.uFuerzaClaro = fuerza;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTema; uniform vec3 uColClaro; uniform float uFuerzaClaro;')
        .replace('#include <opaque_fragment>', `float aT = diffuseColor.a;
          vec3 cT = ${modo ? 'outgoingLight*0.75' : 'uColClaro'};
          float aC = clamp(aT*uFuerzaClaro, 0.0, 1.0);
          gl_FragColor = mix(vec4(outgoingLight*aT, 0.0), vec4(cT*aC, aC), uTema);`);
    };
    m.customProgramCacheKey = () => 'tema' + modo;
    m.needsUpdate = true;
  }
  // Caras de las tarjetas: en claro, el contenido pasa a azul marino (y el dorado a dorado oscuro).
  function parcheCara(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTema = U.uTema;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTema;')
        .replace('#include <opaque_fragment>', `float L = dot(outgoingLight, vec3(0.3, 0.5, 0.2));
          vec3 cl = mix(vec3(0.007,0.087,0.333), vec3(0.004,0.0176,0.0513), smoothstep(0.45, 0.75, L));
          if (outgoingLight.r > outgoingLight.b) cl = vec3(0.03,0.22,0.55);
          gl_FragColor = vec4(mix(outgoingLight, cl, uTema), clamp(diffuseColor.a * mix(1.5, 2.4, uTema), 0.0, opacity));`);
    };
    m.customProgramCacheKey = () => 'cara';
    m.needsUpdate = true;
  }
  const fisicosTema = [];
  function prepararTemas() {
    escena.traverse((o) => {
      if (!o.material) return;
      for (const m of [].concat(o.material)) {
        if (m.isShaderMaterial || m.userData.temaHecho) continue;
        m.userData.temaHecho = true;
        if (m.blending === THREE.AdditiveBlending) parcheTema(m);
        else if (m.userData.cara) parcheCara(m);
        if (m.isMeshPhysicalMaterial && m.userData.claro) {
          m.userData.osc = { color: m.color.clone(), emissive: m.emissive.clone(), ei: m.emissiveIntensity, metal: m.metalness, rough: m.roughness };
          fisicosTema.push(m);
        }
      }
    });
  }
  let temaAplicado = -1;
  function aplicarTemaFisicos(tema) {
    if (Math.abs(tema - temaAplicado) < 0.002) return; temaAplicado = tema;
    for (const m of fisicosTema) {
      const o = m.userData.osc, c = m.userData.claro;
      if (o.irid === undefined) o.irid = m.iridescence;
      m.iridescence = lerp(o.irid, 0, tema);
      m.color.copy(o.color).lerp(c.color, tema); m.emissive.copy(o.emissive).lerp(c.emissive, tema);
      m.emissiveIntensity = lerp(o.ei, c.ei, tema); m.metalness = lerp(o.metal, c.metal, tema); m.roughness = lerp(o.rough, c.rough, tema);
    }
  }

  // ═════════════════ FONDO: universo de código (L2) ═════════════════
  // Nebulosa: esfera lejana con fbm, solo en azules (paleta MPAI); de día, velo blanco azulado.
  const nebulosa = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uTiempo: U.uTiempo, uTono: { value: 0 }, uFondo: { value: C.fondo.clone() }, uTema: U.uTema,
      uClaro1: { value: C.fondoClaro.clone() }, uClaro2: { value: C.fondoClaro2.clone() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.9999; }`,
    fragmentShader: GLSL_RUIDO + `
      varying vec3 vDir; uniform float uTiempo; uniform float uTono; uniform vec3 uFondo; uniform float uTema; uniform vec3 uClaro1; uniform vec3 uClaro2;
      void main(){
        vec3 d = normalize(vDir);
        float n = fbm3(d*2.4 + vec3(0., uTiempo*0.004, 0.));
        float n2 = fbm3(d*5.0 - vec3(uTiempo*0.003));
        float banda = exp(-pow(d.y*2.2 - 0.25 + (n-0.5)*0.9, 2.0)*2.0);
        // solo azules (paleta MPAI): azul profundo y azul eléctrico muy desaturado
        vec3 azul = vec3(0.007,0.026,0.080), desat = vec3(0.030,0.045,0.080);
        vec3 c = uFondo + azul*banda*smoothstep(0.35,0.85,n)*1.2 + desat*smoothstep(0.55,0.9,n2)*0.6*banda;
        c += azul*0.6*smoothstep(0.5,0.9,n2)*banda*uTono;
        c += vec3(0.004,0.012,0.035) * (1.0 - abs(d.y));
        // estrellas
        vec3 q = d*240.0; float s = hash31(floor(q)); float e = smoothstep(0.996, 1.0, s) * smoothstep(0.5, 0.0, length(fract(q)-0.5));
        c += vec3(0.5,0.7,1.0)*e*(0.5+0.4*sin(uTiempo*2.0+s*90.));
        // universo de día: velo blanco azulado con jirones suaves
        vec3 dia = mix(uClaro2, uClaro1, smoothstep(-0.4, 0.5, d.y));
        dia = mix(dia, vec3(1.0), smoothstep(0.45,0.85,n)*banda*0.35);
        dia = mix(dia, uClaro2*0.92, smoothstep(0.6,0.9,n2)*banda*0.25);
        c = mix(c, dia, uTema);
        gl_FragColor = vec4(c,1.);
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  }));
  nebulosa.renderOrder = -10;
  escena.add(nebulosa);

  // Lluvia de código en 3D: columnas a distintas profundidades. Movimiento en el vertex shader.
  const filas = movil ? 26 : 36;
  const columnas = movil ? Math.round(3000 / 26) : Math.round(9000 / 36);
  const lluvia = (() => {
    const n = filas * columnas, pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sem = new Float32Array(n);
    const rnd = aleatorio(7);
    let k = 0;
    for (let c = 0; c < columnas; c++) {
      // anillo alrededor del centro, sin columnas pegadas a la cámara
      let x, z, r;
      do { const ang = rnd() * Math.PI * 2; r = 9 + Math.pow(rnd(), 0.8) * 90; x = Math.cos(ang) * r; z = Math.sin(ang) * r - 10; } while ((z > 14 && Math.abs(x) < 16) || (z > -7 && Math.abs(x) < 7.5));
      const s = clamp(r / 22, 0.55, 3.2), paso = 0.62 * s, y0 = -filas * paso * 0.5 + (rnd() - 0.5) * 14 * s;
      const vel = (2.2 + rnd() * 4.5) * s, fase = rnd() * 200, largo = (6 + rnd() * 12) * paso, tinte = rnd();
      for (let f = 0; f < filas; f++) {
        pos[k * 3] = x; pos[k * 3 + 1] = y0 + (filas - f) * paso; pos[k * 3 + 2] = z;
        col[k * 4] = vel; col[k * 4 + 1] = fase; col[k * 4 + 2] = largo; col[k * 4 + 3] = tinte + Math.floor(s * 100);
        sem[k] = rnd(); k++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 4));
    g.setAttribute('aSem', new THREE.BufferAttribute(sem, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uFase: U.uFase, uTiempo: U.uTiempo, uAtlas: U.uAtlas, uEscalaPx: U.uEscalaPx, uDens: U.uDens, uOnda: U.uOnda, uAmbar: U.uAmbar, uOpacidad: U.uLluvia, uTema: U.uTema },
      vertexShader: GLSL_RUIDO + `
        attribute vec4 aCol; attribute float aSem;
        uniform float uFase; uniform float uTiempo; uniform float uEscalaPx; uniform float uDens; uniform vec2 uOnda; uniform float uAmbar;
        varying vec3 vColor; varying float vAlfa; varying float vGlifo; varying vec4 vClaro;
        void main(){
          float s = floor(aCol.w)/100.0; float tinte = fract(aCol.w);
          float alto = 26.0*s*1.4;
          float cab = 30.0*s - mod(uFase*aCol.x + aCol.y, alto*1.6 + aCol.z);
          float d = position.y - cab; // >0: estela por encima de la cabeza
          float estela = d < 0.0 ? 0.0 : exp(-d / aCol.z * 3.2);
          float cabeza = smoothstep(0.9*s, 0.0, abs(d));
          vec3 p = position;
          // onda expansiva: empuja las corrientes hacia fuera
          vec2 dir = normalize(p.xz + vec2(0.0001));
          float r = length(p.xz);
          float frente = exp(-pow((r - uOnda.x)/6.0, 2.0));
          p.xz += dir * frente * uOnda.y * 7.0;
          // cambio de carácter de vez en cuando (parpadeo de datos)
          float ritmo = 0.6 + aSem*2.5;
          vGlifo = floor(hash11(aSem*91.7 + floor(uFase*ritmo + aSem*10.0)) * 64.0);
          vec3 c1 = vec3(0.18,0.45,0.95), c2 = vec3(0.30,0.70,1.00), c3 = vec3(0.45,0.55,0.95);
          vec3 tono = tinte < 0.55 ? c1 : (tinte < 0.85 ? c2 : c3);
          float error = step(1.0 - uAmbar*0.10, hash11(aSem*13.3 + floor(uFase*0.5)));
          // «errores» de la escena 1: dorado de marca parpadeando
          float parp = 0.55 + 0.45*step(0.5, fract(uTiempo*1.7 + aSem*5.0));
          tono = mix(tono, vec3(0.36,0.64,0.95)*1.6*parp, error);
          vColor = mix(tono, vec3(0.85,0.95,1.0), cabeza*(1.0-error)) * (0.07 + estela*0.9 + cabeza*2.2 + error*0.6) + frente*uOnda.y*vec3(0.6,0.8,1.0)*2.0;
          // tema claro: tinta azul marino / acero, opacidad baja
          vec3 marino = vec3(0.007,0.087,0.333), acero = vec3(0.047,0.093,0.171);
          vec3 tC = mix(tinte < 0.6 ? marino : acero, vec3(0.03,0.22,0.55), error);
          vClaro = vec4(tC, clamp(0.22 + estela*0.6 + cabeza*0.65 + error*0.45, 0.0, 0.85));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = -mv.z;
          vAlfa = exp(-uDens*uDens*dist*dist*0.35) * smoothstep(0.5, 4.0, dist);
          gl_PointSize = min(64.0, 0.62 * s * uEscalaPx / dist);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D uAtlas; uniform float uOpacidad; uniform float uTema;
        varying vec3 vColor; varying float vAlfa; varying float vGlifo; varying vec4 vClaro;
        void main(){
          vec2 celda = vec2(mod(vGlifo, 8.0), floor(vGlifo/8.0));
          vec2 uv = vec2((celda.x + gl_PointCoord.x)/8.0, 1.0 - (celda.y + gl_PointCoord.y)/8.0);
          float a = texture2D(uAtlas, uv).a;
          if (a < 0.02) discard;
          float f = a * vAlfa * uOpacidad;
          float aC = vClaro.a * f;
          gl_FragColor = mix(vec4(vColor * f, 0.0), vec4(vClaro.rgb * aC, aC), uTema);
        }`,
      transparent: true, depthWrite: false, ...PREMULT,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  })();
  escena.add(lluvia);

  // Capa lejana: polvo de puntos azul oscuro, casi estático.
  const polvo = (() => {
    const n = movil ? 600 : 1500, pos = new Float32Array(n * 3), rnd = aleatorio(11);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 110 + rnd() * 160, q = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * q * r; pos[i * 3 + 1] = u * r * 0.6; pos[i * 3 + 2] = Math.sin(a) * q * r;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTiempo: U.uTiempo, uEscalaPx: U.uEscalaPx, uTema: U.uTema },
      vertexShader: `uniform float uTiempo; uniform float uEscalaPx; varying float vB;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); float h = fract(sin(dot(position.xy, vec2(12.9,78.2)))*43758.5);
          vB = 0.35 + 0.65*(0.5+0.5*sin(uTiempo*(0.5+h*2.)+h*40.)); gl_PointSize = max(1.0, 0.9*uEscalaPx/(-mv.z)*(0.6+h));
          gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTema; varying float vB; void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard;
          gl_FragColor = vec4(vec3(0.25,0.45,0.85)*vB*smoothstep(0.5,0.0,d)*(1.0-uTema), 1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  })();
  escena.add(polvo);

  // Capa cercana: glifos grandes desenfocados que cruzan delante de la cámara (hijos de la cámara).
  const cercanos = (() => {
    const n = movil ? 14 : 34, pos = new Float32Array(n * 3), sem = new Float32Array(n), rnd = aleatorio(23);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(); pos[i * 3 + 1] = rnd(); pos[i * 3 + 2] = -(2.5 + rnd() * 5); sem[i] = rnd(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSem', new THREE.BufferAttribute(sem, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uFase: U.uFase, uAtlas: U.uAtlasBorroso, uEscalaPx: U.uEscalaPx, uOpacidad: { value: 1 }, uTema: U.uTema },
      vertexShader: `attribute float aSem; uniform float uFase; uniform float uEscalaPx; varying float vGlifo; varying float vA;
        void main(){
          float z = position.z; float ancho = -z*0.9, alto = -z*0.6;
          float x = (fract(position.x + uFase*0.004*(0.5+aSem)) - 0.5)*2.0*ancho;
          float y = (fract(position.y - uFase*0.012*(0.4+aSem)) - 0.5)*2.0*alto;
          vGlifo = floor(aSem*64.0);
          vA = 0.06 * smoothstep(1.0, 0.6, abs(x/ancho)) * smoothstep(1.0, 0.6, abs(y/alto));
          vec4 mv = vec4(x, y, z, 1.0);
          gl_PointSize = min(220.0, 0.9*uEscalaPx/(-z));
          gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uAtlas; uniform float uOpacidad; uniform float uTema; varying float vGlifo; varying float vA;
        void main(){ vec2 celda = vec2(mod(vGlifo,8.), floor(vGlifo/8.));
          vec2 uv = vec2((celda.x+gl_PointCoord.x)/8., 1.-(celda.y+gl_PointCoord.y)/8.);
          float a = texture2D(uAtlas, uv).a*vA*uOpacidad; float aC = a*0.55;
          gl_FragColor = mix(vec4(vec3(0.45,0.7,1.0)*a, 0.0), vec4(vec3(0.007,0.087,0.333)*aC, aC), uTema); }`,
      transparent: true, depthWrite: false, ...PREMULT,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  })();
  camara.add(cercanos);

  // Anillo de la onda expansiva (entrada)
  const anilloOnda = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 128, 1), new THREE.MeshBasicMaterial({
    color: '#9fd6ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  }));
  const anilloOnda2 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
    map: texHalo, color: '#4fa8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  escena.add(anilloOnda, anilloOnda2);

  // ═════════════════ piezas comunes: nodo de cristal ═════════════════
  const geoEsfera = new THREE.SphereGeometry(1, 40, 24);
  const geoNucleo = new THREE.SphereGeometry(1, 16, 12);
  const geoAnillo = new THREE.TorusGeometry(1, 0.035, 8, 64);
  const geoPlano = new THREE.PlaneGeometry(1, 1);
  function crearNodo(r, color = C.claro) {
    const g = new THREE.Group();
    const cristal = new THREE.Mesh(geoEsfera, new THREE.MeshPhysicalMaterial({
      color, metalness: 0.0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.35,
      transparent: true, opacity: 0.55, envMapIntensity: 1.6, emissive: color, emissiveIntensity: 0.12, depthWrite: false,
    }));
    cristal.scale.setScalar(r);
    const nucleo = new THREE.Mesh(geoNucleo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6f4ff').multiplyScalar(1.6), transparent: true, opacity: 1, blending: THREE.AdditiveBlending }));
    nucleo.scale.setScalar(r * 0.42);
    const anillo = new THREE.Mesh(geoAnillo, new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.4), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    anillo.scale.setScalar(r * 1.5);
    const halo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(r * 6);
    g.add(halo, cristal, nucleo, anillo);
    g.userData = { r, cristal, nucleo, anillo, halo };
    return g;
  }

  // ═════════════════ EL LOGOTIPO EN 3D (L1) ═════════════════
  const logo = new THREE.Group(); escena.add(logo);
  const uTiempoLogo = { value: 0 };
  // Giro del logo bajo el cursor: muelle amortiguado (con leve rebote) + impulso por velocidad del ratón.
  const giroHover = { x: 0, y: 0, vx: 0, vy: 0 };
  let hoverLogo = 0, hoverForzado = null, sobreLogoAhora = false;
  const punteroFino = !movil && !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  const logoInterior = new THREE.Group(); logo.add(logoInterior);
  // Coordenadas sacadas del logotipo (img/logo.png): base de «AI» en y = 0.
  const ARBOL = [
    new THREE.Vector3(-0.1, 5.15, 0.2),  // raíz
    new THREE.Vector3(-1.3, 4.15, 0.2),  // hijos interiores
    new THREE.Vector3(1.1, 4.15, 0.2),
    new THREE.Vector3(-3.7, 3.85, 0.2),  // hijos exteriores
    new THREE.Vector3(3.5, 3.85, 0.2),
  ];
  const nodosLogo = ARBOL.map((p, i) => { const n = crearNodo(i === 0 ? 0.36 : 0.24); n.position.copy(p); logoInterior.add(n); return n; });
  const hilosLogo = ARBOL.slice(1).map((p) => {
    const a = ARBOL[0], m = a.clone().lerp(p, 0.5); m.y += 0.12; m.z += 0.15;
    const h = crearHilo(a, m, p, { radio: 0.04, num: 1.0, vel: 0.55, base: 0.7, color: '#7cc6ff', intensidad: 2.4 });
    h.material.uniforms.uTiempo = uTiempoLogo; // reloj propio: los pulsos aceleran al pasar el cursor sin saltos de fase
    logoInterior.add(h); return h;
  });
  // marco redondeado del logo, apenas visible
  const marco = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texFilo(10.6, 9.6, 0.9), color: '#4fa8ff', transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
  marco.scale.set(10.6, 9.6, 1); marco.position.set(-0.1, 2.25, -1.4); logoInterior.add(marco);
  const resplandorLogo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: '#1d5fb0', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
  resplandorLogo.scale.set(22, 18, 1); resplandorLogo.position.set(0, 2.2, -2.2); logoInterior.add(resplandorLogo);
  logoInterior.position.y = -2.2;

  // Letras: se crean al cargar la fuente. Material físico + filo de Fresnel + disolución.
  const uDisolver = { value: 0 };
  const letras = new THREE.Group(); logoInterior.add(letras);
  let letrasListas = false;
  function materialLetra(color, metal, rugos) {
    const m = new THREE.MeshPhysicalMaterial({
      color, metalness: metal, roughness: rugos, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.0,
      emissive: color, emissiveIntensity: 0.02, iridescence: 0.15,
    });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDisolver = uDisolver;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosObj;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosObj = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosObj;\nuniform float uDisolver;\n' + GLSL_RUIDO)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float nd = ruido3(vPosObj*2.2)*0.75 + ruido3(vPosObj*7.0)*0.25;
          if (nd < uDisolver*1.05) discard;
          float frente = 1.0 - smoothstep(0.0, 0.07, nd - uDisolver*1.05);
          totalEmissiveRadiance += vec3(0.45,0.8,1.6) * frente * 1.6 * step(0.001, uDisolver); // borde de disolución sin deslumbrar`);
    };
    return m;
  }
  const matFilo = (color) => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uDisolver, uOpacidad: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vPosObj;
      void main(){ vPosObj = position; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: GLSL_RUIDO + `uniform vec3 uColor; uniform float uDisolver; uniform float uOpacidad; varying vec3 vN; varying vec3 vV; varying vec3 vPosObj;
      void main(){ float nd = ruido3(vPosObj*2.2)*0.75 + ruido3(vPosObj*7.0)*0.25; if (nd < uDisolver*1.05) discard;
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
        gl_FragColor = vec4(uColor * f * 0.9 * uOpacidad, 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, depthFunc: THREE.LessEqualDepth,
  });

  function construirLetras(fuente) {
    const hacer = (txt, altoObjetivo, prof) => {
      const g = new TextGeometry(txt, { font: fuente, size: 1, depth: 0.3, curveSegments: movil ? 5 : 8, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.028, bevelSegments: 4 });
      g.computeBoundingBox();
      const b = g.boundingBox, s = altoObjetivo / (b.max.y - b.min.y);
      g.translate(-b.min.x, -b.min.y, -(b.max.z + b.min.z) / 2);
      g.scale(s, s, prof / (b.max.z - b.min.z) * 1);
      g.computeBoundingBox(); g.computeVertexNormals();
      return g;
    };
    const gMP = hacer('MP', 1.45, 0.55), gA = hacer('A', 2.75, 0.9), gI = hacer('I', 2.75, 0.9);
    const ancho = (g) => g.boundingBox.max.x - g.boundingBox.min.x;
    const piezas = [
      [gMP, C.acero, 0.65, 0.22, -4.15, -0.62, '#7fa9d6'],
      [gA, new THREE.Color('#d9e6f5'), 0.55, 0.24, -0.55, 0, '#6f9fd0'],
      [gI, C.iazul, 0.45, 0.14, -0.55 + ancho(gA) + 0.22, 0, '#6cc4ff'],
    ];
    for (const [g, col, met, rug, x, y, filo] of piezas) {
      const m = new THREE.Mesh(g, materialLetra(col, met, rug)); m.position.set(x, y, 0);
      if (g === gA) { m.material.emissiveIntensity = 0; m.material.envMapIntensity = 0.75; m.material.iridescence = 0.25; }
      const f = new THREE.Mesh(g, matFilo(filo)); f.position.copy(m.position); f.renderOrder = 3;
      letras.add(m, f);
    }
    registrar(letras);
    letrasListas = true;
  }

  // ═════════════════ el enjambre: glifos que ensamblan el logo (L3) ═════════════════
  const nEnjambre = movil ? 2600 : 7000;
  const enjambre = (() => {
    const g = new THREE.BufferGeometry();
    const obj = new Float32Array(nEnjambre * 3), sem = new Float32Array(nEnjambre * 4), rnd = aleatorio(5);
    for (let i = 0; i < nEnjambre; i++) { sem[i * 4] = rnd(); sem[i * 4 + 1] = rnd(); sem[i * 4 + 2] = rnd(); sem[i * 4 + 3] = rnd(); }
    g.setAttribute('position', new THREE.BufferAttribute(obj, 3));
    g.setAttribute('aSem', new THREE.BufferAttribute(sem, 4));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uMatLogo: { value: new THREE.Matrix4() }, uMezcla: { value: 0 }, uSolido: { value: 0 }, uFase: U.uFase, uTiempo: U.uTiempo,
        uAtlas: U.uAtlas, uEscalaPx: U.uEscalaPx, uDens: U.uDens, uOpacidad: { value: 1 },
      },
      vertexShader: GLSL_RUIDO + `
        attribute vec4 aSem; uniform mat4 uMatLogo; uniform float uMezcla; uniform float uSolido; uniform float uFase; uniform float uTiempo;
        uniform float uEscalaPx; uniform float uDens;
        varying vec3 vColor; varying float vGlifo; varying float vAlfa;
        void main(){
          // punto de partida: dentro de las corrientes de código
          float ang = aSem.x*6.2831, r = 7.0 + aSem.y*38.0;
          vec3 ini = vec3(cos(ang)*r, 0.0, sin(ang)*r - 8.0);
          ini.y = 22.0 - mod(uFase*(2.5 + aSem.z*4.0) + aSem.w*44.0, 44.0);
          vec3 fin = (uMatLogo * vec4(position, 1.0)).xyz;
          vec3 centro = (uMatLogo * vec4(0.0, 2.2, 0.0, 1.0)).xyz;
          float p = clamp((uMezcla - aSem.w*0.38)/0.62, 0.0, 1.0);
          float e = p < 0.5 ? 4.0*p*p*p : 1.0 - pow(-2.0*p + 2.0, 3.0)/2.0;
          vec3 q = mix(ini, fin, e);
          // espiral alrededor del eje vertical del logo
          float giro = (1.0 - e)*(1.0 - e)*(5.0 + aSem.x*3.0);
          vec3 rel = q - centro; float c = cos(giro), s = sin(giro);
          rel.xz = mat2(c, -s, s, c) * rel.xz;
          rel *= 1.0 + sin(e*3.14159)*0.35;
          q = centro + rel;
          float llegada = smoothstep(0.85, 1.0, e);
          vGlifo = floor(hash11(aSem.z*77.0 + floor(uFase*(1.0+aSem.y*3.0)))*64.0);
          vColor = mix(vec3(0.3,0.65,1.0), vec3(0.75,0.9,1.0), llegada) * (0.55 + llegada*0.35 + sin(e*3.14159)*0.6); // al llegar, sin quemar a blanco
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          float dist = -mv.z;
          vAlfa = (1.0 - uSolido) * mix(0.0, 1.0, smoothstep(0.0, 0.08, uMezcla)) * exp(-uDens*uDens*dist*dist*0.3) * (1.0 - 0.45*llegada);
          gl_PointSize = min(48.0, mix(0.55, 0.24, llegada) * uEscalaPx / dist);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform sampler2D uAtlas; uniform float uOpacidad; varying vec3 vColor; varying float vGlifo; varying float vAlfa;
        void main(){ vec2 celda = vec2(mod(vGlifo,8.), floor(vGlifo/8.));
          vec2 uv = vec2((celda.x+gl_PointCoord.x)/8., 1.-(celda.y+gl_PointCoord.y)/8.);
          float a = texture2D(uAtlas, uv).a; if (a < 0.02) discard;
          gl_FragColor = vec4(vColor*a*vAlfa*uOpacidad, 1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  })();
  escena.add(enjambre);

  // Muestreo por área de la superficie del logo (letras + nodos + aristas) en coords del grupo logo.
  function muestrearLogo() {
    const out = enjambre.geometry.attributes.position.array, rnd = aleatorio(99);
    logo.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(logo.matrixWorld).invert();
    const tris = [], areas = []; let total = 0;
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), tmp = new THREE.Vector3();
    if (letrasListas) letras.children.forEach((m, idx) => {
      if (idx % 2) return; // solo la malla física, no el filo
      const mat = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        va.fromBufferAttribute(pos, i).applyMatrix4(mat); vb.fromBufferAttribute(pos, i + 1).applyMatrix4(mat); vc.fromBufferAttribute(pos, i + 2).applyMatrix4(mat);
        const a = tmp.subVectors(vb, va).cross(vc.clone().sub(va)).length() * 0.5;
        if (a <= 0) continue; total += a; tris.push(va.clone(), vb.clone(), vc.clone()); areas.push(total);
      }
    });
    const nLetras = letrasListas ? Math.floor(nEnjambre * 0.72) : 0;
    for (let i = 0; i < nEnjambre; i++) {
      const p = new THREE.Vector3();
      if (i < nLetras) {
        const x = rnd() * total; let lo = 0, hi = areas.length - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < x) lo = mid + 1; else hi = mid; }
        let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const A = tris[lo * 3], B = tris[lo * 3 + 1], Cc = tris[lo * 3 + 2];
        p.copy(A).addScaledVector(tmp.subVectors(B, A), u).addScaledVector(vb.subVectors(Cc, A), v);
      } else if (i % 3) { // nodos
        const k = Math.floor(rnd() * 5), n = nodosLogo[k], r = n.userData.r * (0.6 + rnd() * 0.5);
        const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - z * z);
        p.set(Math.cos(a) * q * r, Math.sin(a) * q * r, z * r).add(n.position).add(logoInterior.position);
      } else { // aristas
        const k = 1 + Math.floor(rnd() * 4), f = rnd();
        p.copy(ARBOL[0]).lerp(ARBOL[k], f).add(logoInterior.position);
      }
      out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z;
    }
    enjambre.geometry.attributes.position.needsUpdate = true;
  }

  // ═════════════════ red completa alrededor del logo (escena 9) ═════════════════
  const red = (() => {
    const g = new THREE.Group(), n = movil ? 26 : 42, nodos = [], rnd = aleatorio(3);
    for (let i = 0; i < n; i++) { // espiral de Fibonacci sobre un elipsoide, detrás del logo
      const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
      const p = new THREE.Vector3(Math.cos(th) * rr * 13, y * 8.5, Math.sin(th) * rr * 6 - 5);
      const nd = crearNodo(0.16 + rnd() * 0.12); nd.position.copy(p); g.add(nd); nodos.push(nd);
    }
    const pares = [];
    nodos.forEach((a, i) => {
      const d = nodos.map((b, j) => [a.position.distanceTo(b.position), j]).filter(([, j]) => j > i).sort((x, y) => x[0] - y[0]);
      d.slice(0, 2).forEach(([, j]) => pares.push([i, j]));
    });
    // del logo a la red: cuatro hilos largos desde los nodos del árbol
    const hilos = pares.map(([i, j]) => {
      const a = nodos[i].position, b = nodos[j].position, m = a.clone().lerp(b, 0.5).multiplyScalar(1.04);
      const h = crearHilo(a, m, b, { radio: 0.022, num: 1, vel: 0.35, base: 0.5, color: '#4fa8ff' });
      h.userData.par = [i, j]; g.add(h); return h;
    });
    g.userData.nodos = nodos; g.userData.hilos = hilos;
    return registrar(g);
  })();
  escena.add(red);

  // ═════════════════ tarjetas de cristal (escenas 1-7) ═════════════════
  const geoCaja = new RoundedBoxGeometry(2.2, 1.5, 0.1, 3, 0.12);
  const texFiloTarjeta = texFilo(2.5, 1.8, 0.14);
  const texBrillo = texReflejo();
  function crearTarjeta(tipo, color = C.azul) {
    const g = new THREE.Group();
    const caja = new THREE.Mesh(geoCaja, new THREE.MeshPhysicalMaterial({
      color: '#0e2747', metalness: 0.2, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.3,
      transparent: true, opacity: 0.97, depthWrite: false, envMapIntensity: 1.1, emissive: '#0a1f3d', emissiveIntensity: 0.4,
    }));
    caja.material.userData.claro = { color: new THREE.Color('#ffffff'), emissive: new THREE.Color('#e8f0fa'), ei: 0.55, metal: 0.0, rough: 0.32 };
    const cara = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texIcono(tipo), transparent: true, depthWrite: false }));
    cara.material.userData.cara = true;
    cara.scale.set(2.06, 1.41, 1); cara.position.z = 0.072;
    const brillo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texBrillo, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
    brillo.scale.set(2.1, 1.44, 1); brillo.position.z = 0.075;
    const filo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texFiloTarjeta, color: color.clone(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    filo.material.userData.claroFuerza = 0.75;
    filo.scale.set(2.5, 1.8, 1); filo.position.z = 0.078;
    const halo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: color.clone(), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(5.2, 4.2, 1); halo.position.z = -0.3;
    // sombra de contacto: invisible en oscuro (aditivo negro), azul suave en claro
    const sombra = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: '#000000', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    sombra.material.userData.claroColor = '#14539b'; sombra.material.userData.claroFuerza = 0.42;
    sombra.scale.set(3.0, 0.75, 1); sombra.position.set(0.08, -0.92, -0.12);
    // orden fijo de pintado: halo y sombra → caja → cara → reflejo → filo (la cara nunca queda bajo la caja)
    halo.renderOrder = 0; sombra.renderOrder = 0; caja.renderOrder = 1; cara.renderOrder = 2; brillo.renderOrder = 3; filo.renderOrder = 4;
    g.add(halo, sombra, caja, cara, brillo, filo);
    g.userData = { caja, cara, filo, halo };
    return registrar(g);
  }
  const BORDE_CLARO = new THREE.Color('#8fb2dc'); // borde #bfd4ec reforzado para que marque sobre fondo claro
  const colorFilo = (tj, col, intens = 1, colClaro = BORDE_CLARO) => {
    tj.userData.filo.material.color.copy(col).multiplyScalar(intens); tj.userData.halo.material.color.copy(col);
    tj.userData.filo.material.userData.colClaro?.copy(colClaro);
  };

  // Escenas 1-4: correo, hoja, chat, factura (+2 duplicados para el desorden)
  const TIPOS1 = ['correo', 'hoja', 'chat', 'factura', 'correo', 'hoja'];
  const tarjetas = TIPOS1.map((t) => { const tj = crearTarjeta(t); escena.add(tj); return tj; });
  // posiciones por escena [x,y,z] y giros [rx,ry,rz]
  const V = (x, y, z) => [x, y, z];
  const DESORDEN = [V(-2.4, 1.25, 0.5), V(2.0, 1.45, -0.8), V(-1.5, -1.35, -0.3), V(2.2, -1.1, 0.8), V(0.2, 0.15, -2.6), V(-3.9, -0.1, -2.2)];
  const GIRO_DES = [V(0.15, 0.4, -0.14), V(-0.1, -0.45, 0.2), V(0.22, 0.28, 0.12), V(-0.18, -0.32, -0.22), V(0.3, 0.55, 0.3), V(-0.2, 0.6, -0.28)];
  const REJILLA = [V(-2.55, 0.95, 0), V(0, 0.95, 0), V(2.55, 0.95, 0), V(-2.55, -0.95, 0), V(0, -0.95, 0), V(2.55, -0.95, 0)];
  const FILA_X = [-4.2, 1.4, -1.4, 4.2]; // correo, hoja, chat, factura → orden del flujo: correo, chat, hoja, factura
  const tablaTarjeta = tarjetas.map((_, i) => {
    const lejos = V(DESORDEN[i][0] * 3, DESORDEN[i][1] * 3 + 2, -26);
    const fila = i < 4 ? V(FILA_X[i], 0, 0) : V(DESORDEN[i][0] * 2.2, -4, -8);
    const caida = i < 4 ? V(FILA_X[i] * 1.2, -6, -3) : fila;
    return {
      pos: [lejos, DESORDEN[i], REJILLA[i], fila, fila, caida, caida, caida, caida, lejos],
      giro: [GIRO_DES[i], GIRO_DES[i], V(0, -0.04 * (i % 3 - 1), 0), V(0, 0, 0), V(0, 0, 0), V(-0.8, 0, 0), V(-0.8, 0, 0), V(-0.8, 0, 0), V(-0.8, 0, 0), V(0, 0, 0)],
      esc: i < 4 ? [0.6, 1, 1, 0.85, 0.85, 0.7, 0.7, 0.7, 0.7, 0.6] : [0.5, 0.8, 1, 0.7, 0.7, 0.6, 0.6, 0.6, 0.6, 0.5],
      op: i < 4 ? [0, 1, 1, 1, 1, 0, 0, 0, 0, 0] : [0, 1, 1, 0, 0, 0, 0, 0, 0, 0],
    };
  });

  // Escena 2: haz de escaneo
  const escaner = (() => {
    const g = new THREE.Group();
    const m = new THREE.ShaderMaterial({
      uniforms: { uOpacidad: { value: 1 }, uTema: U.uTema },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; uniform float uOpacidad; uniform float uTema;
        void main(){ float lado = smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x);
          float linea = exp(-pow((vUv.y-0.86)*90.0,2.0));
          float estela = smoothstep(0.0,0.86,vUv.y)*step(vUv.y,0.86)*0.22;
          vec3 c = vec3(0.35,0.75,1.0)*(linea*2.4 + estela*vUv.y);
          float nucleoC = exp(-pow((vUv.y-0.86)*60.0,2.0)), brilloC = exp(-pow((vUv.y-0.86)*16.0,2.0));
          float aC = clamp(nucleoC + brilloC*0.45 + estela*vUv.y*1.2, 0.0, 1.0)*lado*uOpacidad;
          vec3 cC = mix(vec3(0.078,0.38,1.0), vec3(0.007,0.087,0.333), nucleoC);
          gl_FragColor = mix(vec4(c*lado*uOpacidad, 0.0), vec4(cC*aC, aC), uTema); }`,
      transparent: true, depthWrite: false, ...PREMULT, side: THREE.DoubleSide,
    });
    const plano = new THREE.Mesh(geoPlano, m); plano.scale.set(9.5, 1.6, 1); plano.position.y = -0.8 * 0.72; g.add(plano);
    return registrar(g);
  })();
  escena.add(escaner);

  // Escenas 3-4: flujo (hilos entre tarjetas) y bifurcación hacia el modelo de IA
  const ORDEN_FLUJO = [0, 2, 1, 3]; // índices de tarjeta en orden del flujo
  const ANCHO_FILA = 2.2 * 0.85 / 2;
  const hilosFlujo = [];
  for (let k = 0; k < 3; k++) {
    const xa = FILA_X[ORDEN_FLUJO[k]] + ANCHO_FILA, xb = FILA_X[ORDEN_FLUJO[k + 1]] - ANCHO_FILA;
    const a = new THREE.Vector3(xa, 0, 0), b = new THREE.Vector3(xb, 0, 0), m = a.clone().lerp(b, 0.5); m.z = 0.25;
    const h = crearHilo(a, m, b, { radio: 0.05, num: 1.2, vel: 0.8, base: 0.8, color: '#4fa8ff', intensidad: 2.2 });
    escena.add(h); hilosFlujo.push(h);
  }
  const POS_IA4 = new THREE.Vector3(0, 2.55, 0);
  const ramaA = crearHilo(new THREE.Vector3(-1.4 + ANCHO_FILA, 0.25, 0), new THREE.Vector3(-0.35, 2.3, 0.1), POS_IA4.clone().add(new THREE.Vector3(-0.5, 0, 0)), { radio: 0.035, num: 1, vel: 0, base: 0.55, color: '#7cc6ff', intensidad: 0 });
  const ramaB = crearHilo(POS_IA4.clone().add(new THREE.Vector3(0.5, 0, 0)), new THREE.Vector3(0.35, 2.3, 0.1), new THREE.Vector3(1.4 - ANCHO_FILA, 0.25, 0), { radio: 0.035, num: 1, vel: 0, base: 0.55, color: '#7cc6ff', intensidad: 0 });
  escena.add(ramaA, ramaB);

  // Pulsos discretos de la escena 4 (cuentan para el contador M7)
  const nPulsos = 40;
  const pulsos = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({
    map: texHalo, size: 0.75, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false,
  }));
  pulsos.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nPulsos * 3), 3));
  pulsos.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nPulsos * 3), 3));
  pulsos.frustumCulled = false; escena.add(pulsos);

  // El modelo de IA: poliedro facetado (escenas 4-6)
  const nodoIA = (() => {
    const g = new THREE.Group();
    const geo = new THREE.IcosahedronGeometry(0.62, 0);
    const solido = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      color: '#1c4f92', metalness: 0.35, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, flatShading: true,
      emissive: '#1a4a8a', emissiveIntensity: 0.6, envMapIntensity: 1.6, transparent: true, opacity: 1, iridescence: 0.4,
    }));
    const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#9fd6ff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    aristas.scale.setScalar(1.005);
    const nucleo = new THREE.Mesh(geoNucleo, new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.9 }));
    nucleo.scale.setScalar(0.22);
    const anillo = new THREE.Mesh(geoAnillo, new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    anillo.scale.setScalar(0.95); anillo.rotation.x = Math.PI / 2.4;
    const halo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: '#4fa8ff', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(4.5);
    g.add(halo, solido, aristas, nucleo, anillo);
    g.userData = { solido, aristas, nucleo, anillo, halo };
    return registrar(g);
  })();
  escena.add(nodoIA);
  const TABLA_IA = {
    pos: [V(0, 2.55, -6), V(0, 2.55, -6), V(0, 2.55, -4), V(0, 2.55, -2), V(0, 2.55, 0), V(-1.9, -0.2, 1.0), V(-2.4, 0.4, 0), V(-2.4, 0.4, -2), V(0, 0, -6), V(0, 0, -6)],
    esc: [0, 0, 0, 0.3, 1, 1.45, 1.2, 0.5, 0, 0],
    op: [0, 0, 0, 0, 1, 1, 1, 0, 0, 0],
  };

  // Escena 5: pila de documentos y fragmento que viaja al nodo
  const docs = (() => {
    const g = new THREE.Group(), tex = texDocumento(), hojas = [];
    const geoHoja = new RoundedBoxGeometry(1.5, 2.0, 0.035, 2, 0.06);
    for (let i = 0; i < 7; i++) {
      const h = new THREE.Group();
      const caja = new THREE.Mesh(geoHoja, new THREE.MeshPhysicalMaterial({ color: '#12305a', metalness: 0.1, roughness: 0.3, clearcoat: 1, transparent: true, opacity: 0.9, emissive: '#0b2244', emissiveIntensity: 0.5 }));
      const cara = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 1 - i * 0.08 }));
      cara.scale.set(1.42, 1.9, 1); cara.position.z = 0.02;
      h.add(caja, cara); g.add(h); hojas.push(h);
    }
    const franja = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ color: new THREE.Color('#7cc6ff').multiplyScalar(2.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    franja.scale.set(1.22, 0.16, 1); franja.position.set(0, 0.12, 0.03); hojas[0].add(franja);
    const filo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texFilo(1.8, 2.3, 0.12), color: '#7cc6ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    filo.scale.set(1.8, 2.3, 1); filo.position.z = 0.03; hojas[0].add(filo);
    g.userData = { hojas, franja };
    return registrar(g);
  })();
  escena.add(docs);
  const fragmento = registrar(new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: new THREE.Color('#bfe4ff').multiplyScalar(2), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })));
  escena.add(fragmento);
  const hiloDoc = crearHilo(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), { radio: 0.025, num: 2, vel: 0.9, base: 0.4, color: '#4fa8ff' });
  escena.add(hiloDoc);

  // Escena 6: acciones hacia CRM, calendario, carpeta; barrera y persona
  const TIPOS6 = ['crm', 'calendario', 'carpeta'];
  const POS6 = [V(1.9, 2.0, -0.2), V(2.5, 0.15, 0.3), V(1.9, -1.75, -0.2)];
  const tarjetas6 = TIPOS6.map((t) => { const tj = crearTarjeta(t); escena.add(tj); return tj; });
  const texChk = texCheck();
  const checks = tarjetas6.map((tj) => {
    const c = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texChk, transparent: true, depthWrite: false }));
    c.scale.setScalar(0.62); c.position.set(1.05, 0.68, 0.12); tj.add(c); registrar(tj); return c;
  });
  const hilos6 = POS6.map(() => { const h = crearHilo(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), { radio: 0.035, num: 1.5, vel: 0.7, base: 0.6, color: '#4fa8ff', pulso: '#cfeaff', intensidad: 2.2 }); escena.add(h); return h; });
  const POS_BARRERA = new THREE.Vector3(-0.2, -1.9, 0.6), POS_PERSONA = new THREE.Vector3(-2.7, -3.0, 0.4);
  const barrera = (() => {
    const g = new THREE.Group();
    const disco = new THREE.Mesh(new THREE.CircleGeometry(0.62, 6), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fd0ff').multiplyScalar(1.6), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    const aro2 = new THREE.Mesh(geoAnillo, new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    aro2.scale.setScalar(0.8);
    for (const o of [disco, aro, aro2]) { o.material.userData.claroColor = '#1a63b5'; o.material.userData.claroFuerza = o === disco ? 0.25 : 1; }
    g.add(disco, aro, aro2); g.userData = { disco, aro };
    return registrar(g);
  })();
  escena.add(barrera);
  const persona = crearTarjeta('persona', C.oro); persona.scale.setScalar(0.62); escena.add(persona);
  const hiloBarrera = crearHilo(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), { radio: 0.035, num: 1.5, vel: 0.7, base: 0.6, color: '#8fd0ff', pulso: '#e6f5ff', intensidad: 2, claro: '#1a63b5' });
  const hiloPersona = crearHilo(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), { radio: 0.03, num: 1.5, vel: 0.7, base: 0.5, color: '#8fd0ff', pulso: '#e6f5ff', intensidad: 2, claro: '#1a63b5' });
  escena.add(hiloBarrera, hiloPersona);

  // Escena 7: panel
  const panel = (() => {
    const g = new THREE.Group();
    const marcoP = new THREE.Mesh(new RoundedBoxGeometry(6.4, 4.0, 0.12, 3, 0.18), new THREE.MeshPhysicalMaterial({
      color: '#0c2140', metalness: 0.25, roughness: 0.22, clearcoat: 1, transparent: true, opacity: 0.93, emissive: '#081a34', emissiveIntensity: 0.5, iridescence: 0.25,
    }));
    const filo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texFilo(7.0, 4.6, 0.22), color: '#4fa8ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    filo.scale.set(7.0, 4.6, 1); filo.position.z = 0.07;
    const halo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: '#2a6fd0', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(13, 9, 1); halo.position.z = -0.4;
    g.add(halo, marcoP, filo);
    // cabecera: puntos y barra
    const cab = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: (() => { const [c, ctx] = lienzo(512, 40); ctx.fillStyle = 'rgba(159,214,255,.55)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(14 + i * 22, 20, 7, 0, 7); ctx.fill(); } rectRed(ctx, 90, 13, 160, 14, 7); ctx.fill(); return texDe(c); })(), transparent: true, depthWrite: false }));
    cab.scale.set(5.8, 0.45, 1); cab.position.set(0, 1.62, 0.08); g.add(cab);
    // barras 3D
    const alturas = [0.55, 0.9, 0.7, 1.25, 1.05, 1.6, 1.95];
    const geoBarra = new THREE.BoxGeometry(0.34, 1, 0.3); geoBarra.translate(0, 0.5, 0);
    const barras = alturas.map((h, i) => {
      const col = new THREE.Color('#2a5d9e').lerp(C.brillo, i / 6);
      const b = new THREE.Mesh(geoBarra, new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.2, roughness: 0.25, clearcoat: 1, emissive: col, emissiveIntensity: 0.55 + i * 0.08, transparent: true, opacity: 1 }));
      b.position.set(-2.7 + i * 0.42, -1.55, 0.25); b.userData.h = h; g.add(b); return b;
    });
    // línea que se dibuja
    const pts = [[0.35, 0.2], [0.8, 0.5], [1.2, 0.38], [1.65, 0.85], [2.05, 0.72], [2.6, 1.25]].map(([x, y]) => new THREE.Vector3(x, y, 0.12));
    const curva = new THREE.CatmullRomCurve3(pts);
    const geoLinea = new THREE.TubeGeometry(curva, 80, 0.035, 6, false);
    const linea = new THREE.Mesh(geoLinea, new THREE.MeshBasicMaterial({ color: new THREE.Color('#7cc6ff').multiplyScalar(2), transparent: true, opacity: 1 }));
    g.add(linea);
    const puntoLinea = new THREE.Mesh(geoNucleo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff2ff').multiplyScalar(2.5), transparent: true, opacity: 1 }));
    puntoLinea.scale.setScalar(0.08); g.add(puntoLinea);
    // área bajo la línea (rejilla suave)
    const rejilla = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: (() => { const [c, ctx] = lienzo(256, 128); ctx.strokeStyle = 'rgba(159,214,255,.18)'; ctx.lineWidth = 2; for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, i * 31 + 2); ctx.lineTo(256, i * 31 + 2); ctx.stroke(); } return texDe(c); })(), transparent: true, depthWrite: false }));
    rejilla.scale.set(2.6, 1.3, 1); rejilla.position.set(1.48, 0.72, 0.07); g.add(rejilla);
    // mosaicos de cifras (formas, no números) y un anillo de progreso
    const mos = [0, 1].map((k) => {
      const m = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texCifra(k), transparent: true, depthWrite: false }));
      m.scale.set(1.25, 0.94, 1); m.position.set(0.55 + k * 1.35, -1.0, 0.08); g.add(m); return m;
    });
    const anillo = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 64, 1, Math.PI / 2, Math.PI * 2), new THREE.ShaderMaterial({
      uniforms: { uProg: { value: 1 }, uOpacidad: { value: 1 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vP; uniform float uProg; uniform float uOpacidad;
        void main(){ float a = mod(atan(vP.x, vP.y) + 6.2831853, 6.2831853)/6.2831853;
          vec3 c = a < uProg ? vec3(0.31,0.84,0.77)*1.6 : vec3(0.15,0.3,0.5)*0.6; gl_FragColor = vec4(c*uOpacidad,1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    anillo.position.set(2.2, -0.88, 0.1); g.add(anillo);
    g.userData = { barras, linea, geoLinea, curva, puntoLinea, anillo };
    return registrar(g);
  })();
  escena.add(panel);
  // partículas que se acumulan en el panel
  const nAcum = movil ? 160 : 320;
  const acumulacion = (() => {
    const g = new THREE.BufferGeometry(), rnd = aleatorio(41);
    const ini = new Float32Array(nAcum * 3), fin = new Float32Array(nAcum * 3), pos = new Float32Array(nAcum * 3), sem = new Float32Array(nAcum);
    for (let i = 0; i < nAcum; i++) {
      const a = rnd() * Math.PI * 2, r = 4 + rnd() * 6, y = (rnd() - 0.5) * 7;
      ini[i * 3] = Math.cos(a) * r; ini[i * 3 + 1] = y; ini[i * 3 + 2] = Math.sin(a) * r * 0.6;
      fin[i * 3] = (rnd() - 0.5) * 5.8; fin[i * 3 + 1] = (rnd() - 0.5) * 3.4; fin[i * 3 + 2] = 0.1; sem[i] = rnd();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texHalo, color: new THREE.Color('#9fd6ff').multiplyScalar(1.5), size: 0.22, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    p.userData = { ini, fin, sem }; p.frustumCulled = false; return registrar(p);
  })();
  escena.add(acumulacion);

  // Escena 8: la escalera de seis peldaños
  const escalera = (() => {
    const g = new THREE.Group(), geo = new RoundedBoxGeometry(1.9, 0.3, 1.4, 2, 0.06), peld = [];
    const aristasGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.9, 0.3, 1.4));
    for (let i = 0; i < 6; i++) {
      const col = new THREE.Color('#284a78').lerp(C.azul, i / 5);
      const pg = new THREE.Group();
      const losa = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.3, roughness: 0.2, clearcoat: 1, emissive: col, emissiveIntensity: 0.35 + i * 0.1, transparent: true, opacity: 1, iridescence: 0.3 }));
      const colC = new THREE.Color('#ffffff').lerp(new THREE.Color('#1f6fc4'), i / 5);
      losa.material.userData.claro = { color: colC, emissive: colC.clone(), ei: 0.18 + (i === 0 ? 0.1 : 0), metal: 0.05, rough: 0.3 };
      const ar = new THREE.LineSegments(aristasGeo, new THREE.LineBasicMaterial({ color: i === 0 ? new THREE.Color('#cfeaff').multiplyScalar(1.8) : col.clone().multiplyScalar(1.6), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      if (i === 0) { ar.material.userData.claroColor = '#1a63b5'; ar.material.userData.claroFuerza = 1; }
      const halo = new THREE.Mesh(geoPlano, new THREE.MeshBasicMaterial({ map: texHalo, color: i === 0 ? '#b5e2ff' : '#4fa8ff', transparent: true, opacity: i === 0 ? 0.75 : 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      if (i === 0) { halo.material.userData.claroColor = '#2f7fd6'; halo.material.userData.claroFuerza = 0.55; }
      halo.scale.set(4.2, 2.6, 1); halo.position.z = -0.2;
      const nodo = crearNodo(0.13 + i * 0.01, i === 0 ? new THREE.Color('#cfeaff') : C.claro); nodo.position.set(0, 0.42, 0);
      pg.add(halo, losa, ar, nodo);
      pg.userData.base = new THREE.Vector3(-3.0 + i * 1.2, -1.85 + i * 0.74, 0);
      g.add(pg); peld.push(pg);
    }
    const hilo = crearHilo(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), { radio: 0.025, num: 2, vel: 0.4, base: 0.4, color: '#4fa8ff' });
    g.add(hilo);
    g.userData = { peld, hilo };
    return registrar(g);
  })();
  escena.add(escalera);

  // ═════════════════ postproceso (R1) ═════════════════
  let composer, bloom, acabado, ancho = 1, alto = 1;
  const PASE_ACABADO = {
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTiempo: { value: 0 }, uGrano: { value: 0.012 }, uAberr: { value: 0.0006 }, uVineta: { value: 0.55 }, uDestello: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTiempo; uniform float uGrano; uniform float uAberr; uniform float uVineta; uniform float uDestello;
      varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 c = vUv - 0.5; float r = length(c*vec2(uRes.x/uRes.y, 1.0)) / length(vec2(uRes.x/uRes.y,1.0)) * 2.0;
        vec2 off = c * uAberr * r * r;
        vec3 col = vec3(texture2D(tDiffuse, vUv - off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + off).b);
        col *= mix(1.0, smoothstep(1.35, 0.35, r), uVineta);
        col += (h(vUv*uRes + fract(uTiempo)*97.0) - 0.5) * uGrano;
        col += uDestello * vec3(0.75, 0.88, 1.0) * (1.0 - r*0.35);
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }`,
  };
  function montarComposer() {
    const nv = NIVELES[nivel];
    const dpr = Math.min(window.devicePixelRatio || 1, nv.dpr, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(ancho, alto, false);
    if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); bloom?.dispose?.(); }
    const rt = new THREE.WebGLRenderTarget(ancho * dpr, alto * dpr, { type: THREE.HalfFloatType, samples: nv.msaa });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(dpr); composer.setSize(ancho, alto);
    composer.addPass(new RenderPass(escena, camara));
    bloom = new UnrealBloomPass(new THREE.Vector2(ancho * dpr / 2, alto * dpr / 2), 0.9, 0.28, 0.62);
    bloom.enabled = nv.bloom;
    composer.addPass(bloom);
    acabado = new ShaderPass(PASE_ACABADO);
    acabado.uniforms.uRes.value.set(ancho * dpr, alto * dpr);
    if (reducido) acabado.uniforms.uGrano.value = 0;
    composer.addPass(acabado);
    composer.addPass(new OutputPass());
    U.uEscalaPx.value = alto * dpr / (2 * Math.tan(camara.fov * DEG / 2));
  }

  let rafTamano = 0;
  function aplicarTamano(forzar) {
    const w = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
    if (!forzar && w === ancho && h === alto) return; // nada que reconstruir
    ancho = w; alto = h;
    camara.aspect = ancho / alto;
    montarComposer();
  }
  function redimensionar() {
    if (rafTamano || destruida) return;
    rafTamano = requestAnimationFrame(() => { rafTamano = 0; aplicarTamano(false); });
  }

  // ═════════════════ estado y bucle ═════════════════
  let tObjetivo = 0, tActual = 0, puntero = new THREE.Vector2(), punteroS = new THREE.Vector2();
  let pausado = false, raf = 0, ultimo = performance.now(), reloj = 0, fase = 0;
  let cbAmbiente = null, cbContador = null, cbLento = null, cbContacto = null, ultimoAmb = '';
  const contador = { sinIA: 0, conIA: 0 }; let ultimoPulso = -1, ultimoCont = '';
  let fotogramas = 0;

  // Entrada (L3): reloj propio que arranca cuando la fuente está lista.
  const DUR_INTRO = 3.6;
  let introT = reducido ? DUR_INTRO + 1 : 0, introActiva = !reducido, introArrancada = reducido;

  const fuenteURL = new URL('./vendor/fuentes/helvetiker_bold.typeface.json', import.meta.url).href;
  let fuenteResuelta = false;
  const alResolverFuente = () => {
    if (fuenteResuelta || destruida) return; fuenteResuelta = true;
    prepararTemas();
    muestrearLogo();
    if (!introArrancada) { introArrancada = true; introT = 0; }
    compilar();
  };
  new FontLoader().load(fuenteURL, (f) => { if (destruida) return; try { construirLetras(f); } catch (e) { console.error(e); } alResolverFuente(); }, undefined, () => alResolverFuente());
  const temporizadorFuente = setTimeout(alResolverFuente, 2500); // si la fuente tarda, el árbol sale solo

  // Cámara
  // Caja del logo en sus coordenadas (marco redondeado + letras); sirve para encajarlo en móvil.
  const CAJA_LOGO_MOVIL = [-5.4, 5.2, -4.75, 4.85, -1.4, 0.5];
  const esquinaLogo = new THREE.Vector3();
  let bandasLogo = null; // { 0: [arribaPx, abajoPx], 9: [...] } medidos por la página
  function alturaLogoNDC() {
    let y0 = Infinity, y1 = -Infinity;
    for (let n = 0; n < 8; n++) {
      esquinaLogo.set(CAJA_LOGO_MOVIL[n & 1], CAJA_LOGO_MOVIL[2 + ((n >> 1) & 1)], CAJA_LOGO_MOVIL[4 + ((n >> 2) & 1)]).applyMatrix4(logo.matrixWorld).project(camara);
      y0 = Math.min(y0, esquinaLogo.y); y1 = Math.max(y1, esquinaLogo.y);
    }
    return [y0, y1];
  }
  const camVec = new Array(8).fill(0), objetivo = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpV3 = new THREE.Vector3();
  function camaraEn(t, tiempo) {
    const tabla = movil ? CAM_MOVIL : CAM_ESCRITORIO;
    for (let k = 0; k < 8; k++) camVec[k] = kf(tabla.map((f) => f[k]), t);
    let [tx, ty, tz, dist, giro, incl, fov, desc] = camVec;
    // Corrección por relación de aspecto: más lejos si la pantalla es más estrecha que la de referencia
    const ref = movil ? 390 / 844 : 1.6;
    if (camara.aspect < ref) dist *= Math.pow(ref / camara.aspect, movil ? 0.85 : 1.1);
    // escritorio estrecho: el objeto se aparta más hacia su lado para dejar sitio al texto
    const apartar = !movil && camara.aspect < ref ? 1 + (ref / camara.aspect - 1) * 0.9 : 1;
    // móvil bajo (p. ej. 375×667): algo más lejos, para que el objeto quepa encima del texto
    if (movil && camara.aspect > ref) dist *= Math.pow(camara.aspect / ref, 0.75);
    // y en las oscuras (texto arriba) el objeto baja un poco más, para no tocar los botones
    if (movil && camara.aspect > ref && desc < 0) desc *= 1 + Math.min(0.35, (camara.aspect / ref - 1) * 1.4);
    if (!movil && camara.aspect > 2.1) dist *= 0.95;
    // intro: la cámara empieza algo más lejos y se acerca
    const ti = clamp(introT / DUR_INTRO, 0, 1);
    const fIntro = 1 + (1 - suave(ti)) * 0.35 * (1 - clamp(t, 0, 1));
    // respiración ambiental y paralaje con el puntero
    if (!reducido) { giro += Math.sin(tiempo * 0.21) * 1.5; incl += Math.sin(tiempo * 0.17 + 1) * 1.0; }
    giro += punteroS.x * 2.8; incl += punteroS.y * 2.0;
    objetivo.set(tx, ty, tz);
    const g = giro * DEG, i = incl * DEG;
    const colocar = (d) => {
      camara.position.set(tx + Math.sin(g) * Math.cos(i) * d, ty + Math.sin(i) * d, tz + Math.cos(g) * Math.cos(i) * d);
      camara.up.set(0, 1, 0); camara.lookAt(objetivo); camara.updateMatrixWorld();
    };
    if (Math.abs(camara.fov - fov) > 0.01) { camara.fov = fov; U.uEscalaPx.value = alto * renderer.getPixelRatio() / (2 * Math.tan(fov * DEG / 2)); }
    camara.updateProjectionMatrix();
    // móvil: el logo (portada y cierre) se encaja en el hueco libre que mide la página,
    // entre los botones y el aviso de deslizar o la flecha, sin pisar nada
    if (movil && bandasLogo) {
      for (const k of [0, 9]) {
        const b = bandasLogo[k], wk = peso(t, k);
        if (!b || wk <= 0.001) continue;
        const bt = 1 - 2 * b[0] / alto, bb = 1 - 2 * b[1] / alto, banda = Math.max(0.05, bt - bb);
        let d = dist, c = 0;
        for (let it = 0; it < 3; it++) {
          colocar(d);
          const [y0, y1] = alturaLogoNDC();
          c = (y0 + y1) / 2;
          const f = (y1 - y0) / banda;
          if (f <= 1.001) break;
          d *= f;
        }
        dist = lerp(dist, d, wk);
        desc = lerp(desc, (bt + bb) / 2 - c, wk);
      }
    }
    dist *= fIntro;
    colocar(dist);
    // descentrado óptico en la matriz de proyección
    if (movil) camara.projectionMatrix.elements[9] -= desc;
    else { camara.projectionMatrix.elements[8] -= desc * apartar; camara.projectionMatrix.elements[9] -= kf(DESC_Y_ESCRITORIO, t) * apartar; }
    camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
  }

  // Ambiente
  const tmpCol = new THREE.Color(), colNiebla = new THREE.Color(), colAcc = new THREE.Color(), colE1 = new THREE.Color(), colE2 = new THREE.Color();
  function aplicarAmbiente(t) {
    const dens = kf(AMB.niebla, t);
    // El cambio claro/oscuro se concentra en el centro del paso: menos fotogramas grises a medio fundido
    const temaLineal = kf(AMB.tema, t), tema = suave(temaLineal);
    U.uTema.value = tema;
    aplicarTemaFisicos(tema);
    acabado.uniforms.uVineta.value = 0.55 * (1 - 0.8 * tema);
    acabado.uniforms.uAberr.value = 0.0035 * (1 - 0.85 * tema);
    U.uDens.value = dens; escena.fog.density = dens;
    colNiebla.copy(C.fondo).lerp(C.fondo2, 0.25 * (1 - peso(t, 0))).lerp(C.fondoClaro, tema);
    escena.fog.color.copy(colNiebla); escena.background.copy(colNiebla);
    renderer.toneMappingExposure = kf(AMB.expo, t);
    U.uLluvia.value = kf(AMB.lluvia, t);
    U.uAmbar.value = kf(AMB.ambar, t);
    nebulosa.material.uniforms.uTono.value = kf(AMB.nebTono, t);
    nebulosa.material.uniforms.uFondo.value.copy(colNiebla);
    const i = clamp(Math.floor(t), 0, 8), f = suave(t - i);
    colAcc.copy(ACENTO[i][0]).lerp(ACENTO[i + 1][0], f); colE1.copy(ACENTO[i][1]).lerp(ACENTO[i + 1][1], f); colE2.copy(ACENTO[i][2]).lerp(ACENTO[i + 1][2], f);
    const rgb = (c) => `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
    const amb = { acc: rgb(colAcc), em1: rgb(colE1), em2: rgb(colE2), velo: +kf(AMB.velo, t).toFixed(3), tema: +tema.toFixed(3) };
    const clave = amb.acc + amb.em1 + amb.em2 + amb.velo + amb.tema;
    if (clave !== ultimoAmb) { ultimoAmb = clave; cbAmbiente?.(amb); }
  }

  // Ruta de los pulsos de la escena 4: posición en s ∈ [0,1] (recto o por la rama de IA)
  const P_INI = -4.2 - ANCHO_FILA, P_FIN = 4.2 + ANCHO_FILA;
  function bez(a, b, c, u, out) { const v = 1 - u; return out.set(v * v * a.x + 2 * v * u * b.x + u * u * c.x, v * v * a.y + 2 * v * u * b.y + u * u * c.y, v * v * a.z + 2 * v * u * b.z + u * u * c.z); }
  function rutaPulso(s, rama, out) {
    const x = lerp(P_INI, P_FIN, s);
    const xa = -1.4 + ANCHO_FILA, xb = 1.4 - ANCHO_FILA;
    if (!rama || x < xa || x > xb) return out.set(x, 0, 0.14);
    const f = (x - xa) / (xb - xa);
    const ua = ramaA.material.uniforms, ub = ramaB.material.uniforms;
    if (f < 0.42) return bez(ua.p0.value, ua.p1.value, ua.p2.value, f / 0.42, out);
    if (f < 0.58) return out.copy(ua.p2.value).lerp(ub.p0.value, (f - 0.42) / 0.16);
    return bez(ub.p0.value, ub.p1.value, ub.p2.value, (f - 0.58) / 0.42, out);
  }
  const RITMO = 2.6, VIAJE = 3.6, CADA = 13; // pulsos por segundo, segundos de recorrido, 1 de cada CADA va a la IA
  const esRama = (k) => (k % CADA) === 6;

  function actualizar(t, tiempo, dt) {
    const w = (i) => peso(t, i);
    aplicarAmbiente(t);

    // ── entrada y logotipo ──
    const ti = introT;
    const mezIntro = sstep(0.55, 2.55, ti);
    const solIntro = sstep(2.5, 2.85, ti);
    const ensam = t < 4.5 ? 1 - sstep(0.12, 0.8, t) : sstep(8.15, 8.8, t);
    const solT = t < 4.5 ? 1 - sstep(0.0, 0.32, t) : sstep(8.62, 8.95, t);
    const mezcla = Math.min(mezIntro, ensam);
    const solido = Math.min(solIntro, solT);
    // posición del logo: se aleja al descomponerse
    const lejos = t < 4.5 ? sstep(0.0, 0.9, t) : 1 - sstep(8.2, 9, t);
    logo.position.set(0, lerp(0, 0.6, lejos), lerp(0, -5, lejos));
    logo.scale.setScalar(lerp(1, 0.85, lejos) * (t > 4.5 ? 1.0 : 1));
    const oscil = reducido ? 0 : Math.sin(tiempo * 0.25) * 0.22;
    logo.rotation.y = oscil + punteroS.x * 0.08 * (w(0) + w(9)) + giroHover.y;
    logo.rotation.x = -punteroS.y * 0.05 * (w(0) + w(9)) + giroHover.x;
    logo.updateMatrixWorld(true);
    uDisolver.value = 1 - solido;
    const visLogo = solido > 0.002;
    letras.visible = visLogo && letrasListas;
    nodosLogo.forEach((n, i) => {
      n.visible = visLogo;
      const s = 0.25 + 0.75 * sstep(0, 0.8, solido);
      const hov = n.userData.hover || 0;
      n.scale.setScalar(s * (1 + hov * 0.45));
      n.userData.nucleo.material.color.setRGB(1.5, 1.7, 1.9).multiplyScalar(1 + hov * 0.8 + hoverLogo * 0.6 + (w(9) > 0.5 && !reducido ? 0.35 * Math.max(0, Math.sin(tiempo * 2.4)) : 0));
      n.userData.halo.material.opacity = n.userData.halo.material.userData.base ?? 0.55;
      if (hoverLogo > 0.01) n.userData.halo.material.opacity *= 1 + hoverLogo * 0.7;
      // al disolverse el logo, los nodos se apagan con él (antes sus halos se sumaban en una nube blanca)
      const luz = sstep(0.05, 0.7, solido);
      n.userData.halo.material.opacity *= luz;
      n.userData.nucleo.material.opacity = luz;
      n.userData.anillo.material.opacity = 0.9 * luz;
      n.userData.cristal.material.opacity = 0.55 * luz;
    });
    hilosLogo.forEach((h, i) => {
      h.visible = visLogo;
      h.material.uniforms.uOpacidad.value = solido * (1 + (nodosLogo[i + 1].userData.hover || 0) + (nodosLogo[0].userData.hover || 0) + hoverLogo * 0.5);
      h.material.uniforms.uProgreso.value = sstep(0.1, 1, solido);
    });
    marco.visible = resplandorLogo.visible = visLogo;
    marco.material.opacity = 0.22 * solido; resplandorLogo.material.opacity = 0.2 * solido;
    const em = enjambre.material.uniforms;
    em.uMatLogo.value.copy(logo.matrixWorld); em.uMezcla.value = mezcla; em.uSolido.value = solido; em.uOpacidad.value = 1 - U.uTema.value;
    enjambre.visible = fuenteResuelta && mezcla > 0.003 && solido < 0.999;

    // destello y onda expansiva (solo en la entrada)
    const dIntro = ti - 2.6;
    const destello = dIntro > 0 ? Math.exp(-dIntro * 5) * (dIntro < 0.05 ? dIntro / 0.05 : 1) : 0;
    acabado.uniforms.uDestello.value = destello * 0.18 * (introArrancada ? 1 : 0); // destello de entrada suave
    const radioOnda = dIntro > 0 ? dIntro * 34 : -100;
    U.uOnda.value.set(radioOnda, dIntro > 0 ? Math.exp(-dIntro * 1.1) : 0);
    const fuerzaAnillo = dIntro > 0 ? Math.exp(-dIntro * 1.4) : 0;
    anilloOnda.visible = anilloOnda2.visible = fuerzaAnillo > 0.01;
    if (anilloOnda.visible) {
      const r = 0.5 + dIntro * 16;
      anilloOnda.position.copy(logo.position); anilloOnda.position.y += 0.4; anilloOnda.quaternion.copy(camara.quaternion);
      anilloOnda.scale.setScalar(r); anilloOnda.material.opacity = fuerzaAnillo * 0.5;
      anilloOnda.material.color.setRGB(0.6, 0.85, 1.0).multiplyScalar(1.6);
      anilloOnda2.position.copy(anilloOnda.position); anilloOnda2.quaternion.copy(camara.quaternion);
      anilloOnda2.scale.setScalar(r * 1.25); anilloOnda2.material.opacity = fuerzaAnillo * 0.18;
    }
    bloom.strength = kf(AMB.bloom, t) + destello * 0.7;
    bloom.threshold = 0.86 - destello * 0.2;

    // ── red alrededor (escena 9) ──
    const aRed = sstep(8.3, 9, t);
    opacidad(red, aRed);
    if (red.visible) {
      const lat = reducido ? 0 : Math.max(0, Math.sin(tiempo * 2.4));
      red.userData.nodos.forEach((n, i) => {
        const hov = n.userData.hover || 0;
        const ent = sstep(8.3 + (i % 7) * 0.05, 8.75 + (i % 7) * 0.05, t);
        n.scale.setScalar(ent * (1 + hov * 0.6 + lat * 0.12));
        n.userData.nucleo.material.color.setRGB(1.4, 1.6, 1.9).multiplyScalar(1 + lat * 0.6 + hov);
      });
      red.userData.hilos.forEach((h) => {
        const [i, j] = h.userData.par, hv = (red.userData.nodos[i].userData.hover || 0) + (red.userData.nodos[j].userData.hover || 0);
        h.material.uniforms.uOpacidad.value = aRed * (0.7 + lat * 0.4 + hv * 1.5);
        h.material.uniforms.uProgreso.value = sstep(8.35, 8.9, t);
      });
      red.rotation.y = reducido ? 0 : Math.sin(tiempo * 0.1) * 0.08;
    }

    // ── tarjetas 1-4 ──
    tarjetas.forEach((tj, i) => {
      const tb = tablaTarjeta[i];
      const a = kf(tb.op, t);
      opacidad(tj, a);
      if (!tj.visible) return;
      kfv(tb.pos, t, tj.position); kfv(tb.giro, t, tmpV); tj.rotation.set(tmpV.x, tmpV.y, tmpV.z);
      tj.scale.setScalar(kf(tb.esc, t));
      // escena 1: tareas atascadas (ámbar, temblor y parpadeo)
      const atascada = (i === 1 || i === 4) ? w(1) : 0;
      const resaltada = i === 1 ? w(2) : 0;
      const flujo = Math.max(w(3), w(4)) * (i < 4 ? 1 : 0);
      if (atascada > 0.01 && !reducido) {
        tj.position.x += Math.sin(tiempo * 37 + i) * 0.025 * atascada;
        tj.rotation.z += Math.sin(tiempo * 29 + i * 3) * 0.02 * atascada;
      }
      const parpadeo = reducido ? 1 : 0.55 + 0.45 * (Math.sin(tiempo * 7 + i) > 0 ? 1 : 0.35);
      const contorno = w(2); // escena 2: todas marcadas
      const col = tmpV3; // reutilizamos un vector como color temporal
      const c = colNiebla.clone().set('#4fa8ff');
      if (atascada > 0.01) c.lerp(C.ambar, atascada);
      if (resaltada > 0.01) c.lerp(C.oro, resaltada);
      const intens = lerp(0.55, 1.4, Math.max(contorno, flujo)) * (atascada > 0.01 ? lerp(1, parpadeo * 1.8, atascada) : 1) * (1 + resaltada * 0.8);
      colorFilo(tj, c, intens, tmpCol.copy(BORDE_CLARO).lerp(C.oroClaro, Math.max(atascada, resaltada)));
      tj.userData.halo.material.opacity = tj.userData.halo.material.userData.base * a * (1 + resaltada * 2.5 + atascada * 1.2 * parpadeo);
      const mh = tj.userData.halo.material.userData;
      if (mh.colClaro) { mh.colClaro.copy(C.marino).lerp(C.oroClaro, resaltada); mh.fuerzaClaro.value = 0.08 + resaltada * 0.55; }
    });
    // escáner
    opacidad(escaner, w(2));
    if (escaner.visible) {
      const ciclo = reducido ? 0.42 : (tiempo * 0.32) % 1;
      escaner.position.set(0, lerp(2.3, -2.1, ciclo), 0.3);
    }
    // flujo
    const aFlujo = Math.max(sstep(2.3, 3, t) * (1 - sstep(4.3, 4.9, t)), 0);
    hilosFlujo.forEach((h, k) => {
      h.visible = aFlujo > 0.003;
      h.material.uniforms.uOpacidad.value = aFlujo;
      h.material.uniforms.uProgreso.value = sstep(2.3 + k * 0.15, 2.75 + k * 0.15, t);
      h.material.uniforms.uPulso.value = 2.2 * (1 - w(4) * 0.85); // en la escena 4 mandan los pulsos discretos
    });
    const aRama = sstep(3.4, 4, t) * (1 - sstep(4.3, 4.8, t));
    [ramaA, ramaB].forEach((h) => { h.visible = aRama > 0.003; h.material.uniforms.uOpacidad.value = aRama; h.material.uniforms.uProgreso.value = sstep(3.4, 3.95, t); });

    // modelo de IA
    const aIA = kf(TABLA_IA.op, t);
    opacidad(nodoIA, aIA);
    let flashIA = 0;
    // pulsos discretos de la escena 4 y contador
    const aPulsos = w(4);
    const reloj4 = reducido ? 6 / RITMO + 1.7 : tiempo;
    const pp = pulsos.geometry.attributes.position.array, pc = pulsos.geometry.attributes.color.array;
    let n = 0;
    if (aPulsos > 0.01) {
      const kMax = Math.floor(reloj4 * RITMO), kMin = Math.ceil((reloj4 - VIAJE) * RITMO);
      for (let k = Math.max(0, kMin); k <= kMax && n < nPulsos; k++) {
        const s = (reloj4 - k / RITMO) / VIAJE; if (s < 0 || s > 1) continue;
        const rama = esRama(k);
        rutaPulso(s, rama, tmpV);
        pp[n * 3] = tmpV.x; pp[n * 3 + 1] = tmpV.y; pp[n * 3 + 2] = tmpV.z;
        const borde = sstep(0, 0.04, s) * (1 - sstep(0.96, 1, s));
        const cc = rama ? C.oro : C.brillo, f = aPulsos * borde * (rama ? 2.4 : 1.4);
        pc[n * 3] = cc.r * f; pc[n * 3 + 1] = cc.g * f; pc[n * 3 + 2] = cc.b * f;
        if (rama) flashIA = Math.max(flashIA, Math.exp(-tmpV.distanceTo(POS_IA4) * 1.6));
        n++;
      }
      // contador M7: pulsos que han completado el recorrido mientras la escena 4 está a la vista
      if (!reducido && aPulsos > 0.5) {
        const completados = Math.floor((tiempo - VIAJE) * RITMO);
        if (ultimoPulso < 0) ultimoPulso = completados;
        for (let k = ultimoPulso + 1; k <= completados; k++) { if (k < 0) continue; if (esRama(k)) contador.conIA++; else contador.sinIA++; }
        ultimoPulso = Math.max(ultimoPulso, completados);
      } else if (!reducido) ultimoPulso = Math.floor((tiempo - VIAJE) * RITMO);
    }
    for (let k = n; k < nPulsos; k++) { pc[k * 3] = pc[k * 3 + 1] = pc[k * 3 + 2] = 0; }
    pulsos.geometry.attributes.position.needsUpdate = true; pulsos.geometry.attributes.color.needsUpdate = true;
    pulsos.visible = aPulsos > 0.01;
    pulsos.geometry.setDrawRange(0, nPulsos);
    const clave = contador.sinIA + '/' + contador.conIA;
    if (clave !== ultimoCont) { ultimoCont = clave; cbContador?.({ ...contador }); }

    if (nodoIA.visible) {
      kfv(TABLA_IA.pos, t, nodoIA.position);
      nodoIA.scale.setScalar(Math.max(0.001, kf(TABLA_IA.esc, t)));
      if (!reducido) { nodoIA.userData.solido.rotation.y = nodoIA.userData.aristas.rotation.y = tiempo * 0.35; nodoIA.userData.solido.rotation.x = nodoIA.userData.aristas.rotation.x = tiempo * 0.21; nodoIA.userData.anillo.rotation.z = tiempo * 0.6; }
      const fl = flashIA * aPulsos + w(5) * (reducido ? 0.3 : 0.3 + 0.3 * Math.sin(tiempo * 3)) * 0;
      nodoIA.userData.solido.material.emissiveIntensity = 0.6 + fl * 3.5;
      nodoIA.userData.aristas.material.color.set('#9fd6ff').lerp(C.blanco, fl).multiplyScalar(1 + fl * 2.5);
      nodoIA.userData.halo.material.opacity = nodoIA.userData.halo.material.userData.base * aIA * (1 + fl * 2.5);
      nodoIA.userData.nucleo.scale.setScalar(0.22 * (1 + fl * 0.8));
    }

    // documentos (escena 5)
    const aDocs = w(5);
    opacidad(docs, aDocs);
    if (docs.visible) {
      docs.position.set(1.7, 0.3 - (1 - aDocs) * 1.5, -1.3 - (1 - aDocs) * 3);
      docs.rotation.y = -0.38;
      const sep = sstep(4.45, 4.95, t) * (1 - sstep(5.6, 5.95, t));
      docs.userData.hojas.forEach((h, i) => {
        if (i === 0) { h.position.set(lerp(0, -1.0, sep), lerp(0, 0.25, sep), lerp(0, 1.1, sep)); h.rotation.set(0, lerp(0, 0.3, sep), lerp(0, 0.05, sep)); }
        else { h.position.set(i * 0.13, i * 0.05, -i * 0.3); h.rotation.set(0, 0, 0); }
      });
      docs.updateMatrixWorld(true);
      const franjaBrillo = 0.6 + (reducido ? 0.4 : 0.4 * Math.sin(tiempo * 4));
      docs.userData.franja.material.opacity = docs.userData.franja.material.userData.base * aDocs * sep * franjaBrillo;
      // el fragmento viaja de la franja al nodo
      docs.userData.franja.getWorldPosition(tmpV);
      tmpV2.copy(nodoIA.position);
      const ciclo = reducido ? 0.55 : (tiempo * 0.42) % 1;
      const mid = tmpV.clone().lerp(tmpV2, 0.5); mid.y += 1.0; mid.z += 0.6;
      bez(tmpV, mid, tmpV2, suave(ciclo), fragmento.position);
      fragmento.quaternion.copy(camara.quaternion);
      fragmento.scale.set(lerp(1.4, 0.5, ciclo), lerp(0.5, 0.5, ciclo), 1);
      opacidad(fragmento, aDocs * sep * Math.sin(Math.PI * clamp(ciclo * 1.1, 0, 1)));
      fijarHilo(hiloDoc, tmpV, mid, tmpV2);
      hiloDoc.visible = aDocs * sep > 0.01; hiloDoc.material.uniforms.uOpacidad.value = aDocs * sep * 0.8;
    } else { fragmento.visible = false; hiloDoc.visible = false; }

    // acciones (escena 6)
    const a6 = w(6);
    tarjetas6.forEach((tj, i) => {
      const ent = sstep(5.25 + i * 0.1, 5.85 + i * 0.1, t) * (1 - sstep(6.35, 6.85, t));
      opacidad(tj, ent);
      if (!tj.visible) { hilos6[i].visible = false; return; }
      tj.position.set(POS6[i][0] + (1 - ent) * 3, POS6[i][1], POS6[i][2] - (1 - ent) * 4);
      tj.rotation.set(0, -0.22, 0); tj.scale.setScalar(0.8);
      const chk = sstep(5.55 + i * 0.12, 5.8 + i * 0.12, t);
      checks[i].material.opacity = chk * ent; checks[i].scale.setScalar(0.62 * (0.6 + 0.4 * chk));
      colorFilo(tj, tmpCol.set('#4fa8ff').lerp(C.claro, chk), 1 + chk * 0.4);
      const a = nodoIA.position, b = tmpV.set(tj.position.x - 0.95, tj.position.y, tj.position.z);
      const m = a.clone().lerp(b, 0.5); m.y += 0.3; m.z += 0.4;
      fijarHilo(hilos6[i], a, m, b);
      hilos6[i].visible = true; hilos6[i].material.uniforms.uOpacidad.value = ent;
      hilos6[i].material.uniforms.uProgreso.value = sstep(5.3 + i * 0.1, 5.65 + i * 0.1, t);
    });
    const aBar = sstep(5.4, 5.9, t) * (1 - sstep(6.35, 6.85, t));
    opacidad(barrera, aBar); opacidad(persona, aBar);
    hiloBarrera.visible = hiloPersona.visible = aBar > 0.003;
    if (barrera.visible) {
      barrera.position.copy(POS_BARRERA);
      barrera.lookAt(nodoIA.position);
      persona.position.copy(POS_PERSONA); persona.rotation.set(0, 0.1, 0);
      const a = nodoIA.position, b = tmpV.copy(POS_BARRERA).lerp(a, 0.08);
      fijarHilo(hiloBarrera, a, a.clone().lerp(b, 0.5).add(tmpV2.set(0.2, 0, 0.3)), b);
      const c0 = tmpV.copy(POS_BARRERA).lerp(a, 0.08), c2 = tmpV2.copy(POS_PERSONA).add(tmpV3.set(0.75, 0.1, 0));
      fijarHilo(hiloPersona, c0, c0.clone().lerp(c2, 0.5).add(new THREE.Vector3(0.2, -0.7, 0.2)), c2);
      hiloBarrera.material.uniforms.uOpacidad.value = aBar; hiloPersona.material.uniforms.uOpacidad.value = aBar;
      hiloBarrera.material.uniforms.uProgreso.value = sstep(5.4, 5.7, t);
      hiloPersona.material.uniforms.uProgreso.value = sstep(5.65, 5.95, t);
      const golpe = reducido ? 0.5 : Math.pow(Math.max(0, Math.sin(tiempo * 0.7 * Math.PI * 2 * 0.5)), 8);
      barrera.userData.aro.material.color.set('#8fd0ff').multiplyScalar(1.4 + golpe * 2.5);
      barrera.userData.disco.material.opacity = barrera.userData.disco.material.userData.base * aBar * (1 + golpe * 2);
    }

    // panel (escena 7)
    const a7 = sstep(6.3, 6.9, t) * (1 - sstep(7.35, 7.85, t));
    opacidad(panel, a7);
    if (panel.visible) {
      panel.position.set(0, 0, -(1 - a7) * 4); panel.rotation.set(0, -0.12, 0);
      panel.userData.barras.forEach((b, i) => { const cre = sstep(6.45 + i * 0.06, 6.95 + i * 0.06, t); b.scale.set(1, Math.max(0.001, b.userData.h * cre * (reducido ? 1 : 1 + 0.04 * Math.sin(tiempo * 1.5 + i))), 1); });
      const prog = sstep(6.55, 7.0, t);
      const geo = panel.userData.geoLinea; geo.setDrawRange(0, Math.floor(80 * prog) * 6 * 6);
      panel.userData.curva.getPointAt(Math.max(0.001, prog), panel.userData.puntoLinea.position);
      panel.userData.anillo.material.uniforms.uProg.value = sstep(6.6, 7.05, t) * 0.72;
    }
    const aAcum = sstep(6.0, 6.6, t) * (1 - sstep(7.3, 7.7, t));
    opacidad(acumulacion, aAcum);
    if (acumulacion.visible) {
      const { ini, fin, sem } = acumulacion.userData, arr = acumulacion.geometry.attributes.position.array;
      panel.updateMatrixWorld(true);
      for (let i = 0; i < nAcum; i++) {
        let e = reducido ? 1 : ((tiempo * 0.35 + sem[i]) % 1);
        e = suave(e);
        tmpV.set(fin[i * 3], fin[i * 3 + 1], fin[i * 3 + 2]).applyMatrix4(panel.matrixWorld);
        arr[i * 3] = lerp(ini[i * 3], tmpV.x, e); arr[i * 3 + 1] = lerp(ini[i * 3 + 1], tmpV.y, e); arr[i * 3 + 2] = lerp(ini[i * 3 + 2], tmpV.z, e);
      }
      acumulacion.geometry.attributes.position.needsUpdate = true;
    }

    // escalera (escena 8)
    const a8 = sstep(7.3, 7.9, t) * (1 - sstep(8.3, 8.75, t));
    opacidad(escalera, a8);
    if (escalera.visible) {
      escalera.position.set(0, 0, 0); escalera.rotation.set(0, -0.3, 0);
      const { peld, hilo } = escalera.userData;
      peld.forEach((p, i) => {
        const ap = sstep(7.35 + i * 0.09, 7.7 + i * 0.09, t) * (1 - sstep(8.3, 8.75, t));
        p.visible = ap > 0.003;
        p.position.copy(p.userData.base); p.position.y -= (1 - ap) * 2.2;
        p.scale.setScalar(0.4 + 0.6 * ap);
        p.children.forEach((o) => { if (o.material && o.material.userData.base !== undefined) o.material.opacity = o.material.userData.base * a8 * ap; });
      });
      const ini = peld[0].userData.base.clone().add(tmpV.set(0, 0.42, 0)), fin = peld[5].userData.base.clone().add(tmpV.set(0, 0.42, 0));
      fijarHilo(hilo, ini, ini.clone().lerp(fin, 0.5).add(tmpV.set(-0.3, 0.5, 0)), fin);
      hilo.material.uniforms.uProgreso.value = sstep(7.6, 8.0, t);
    }
  }

  // Interacción: nodos que reaccionan al puntero (escenas 0 y 9), giro del logo bajo el cursor y clic en la red final
  const rayo = new THREE.Raycaster(), esferaTmp = new THREE.Sphere();
  // Caja que envuelve marco + letras + árbol, en coordenadas del grupo logo (sin giro de hover).
  const CAJA_LOGO = new THREE.Box3(new THREE.Vector3(-5.4, -4.75, -0.6), new THREE.Vector3(5.2, 4.85, 0.6));
  const matBase = new THREE.Matrix4(), qBase = new THREE.Quaternion(), eBase = new THREE.Euler(), esquina = new THREE.Vector3();
  const punteroPrev = new THREE.Vector2(); let punteroVel = new THREE.Vector2();
  let sobreLogo = false;
  // Rectángulo en pantalla (NDC) de la caja del logo, sin el giro de hover (así no hay realimentación).
  function rectLogo() {
    eBase.set(logo.rotation.x - giroHover.x, logo.rotation.y - giroHover.y, 0); qBase.setFromEuler(eBase);
    matBase.compose(logo.position, qBase, logo.scale);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      esquina.set(i & 1 ? CAJA_LOGO.max.x : CAJA_LOGO.min.x, i & 2 ? CAJA_LOGO.max.y : CAJA_LOGO.min.y, i & 4 ? CAJA_LOGO.max.z : CAJA_LOGO.min.z)
        .applyMatrix4(matBase).project(camara);
      x0 = Math.min(x0, esquina.x); x1 = Math.max(x1, esquina.x); y0 = Math.min(y0, esquina.y); y1 = Math.max(y1, esquina.y);
    }
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 };
  }
  function muelleLogo(t, dt) {
    const activa = (peso(t, 0) > 0.5 || peso(t, 9) > 0.5) && logo.visible && uDisolver.value < 0.5;
    let hx = 0, hy = 0, dentro = false;
    if (hoverForzado) { dentro = true; hx = hoverForzado[0]; hy = hoverForzado[1]; }
    else if (activa && punteroFino) {
      const r = rectLogo();
      hx = (puntero.x - r.cx) / r.hw; hy = (puntero.y - r.cy) / r.hh;
      dentro = Math.abs(hx) <= 1 && Math.abs(hy) <= 1;
    }
    if (!activa && !hoverForzado) dentro = false;
    sobreLogoAhora = dentro;
    const lim = reducido ? 0.5 : 1;
    const objY = dentro ? clamp(hx, -1, 1) * 27 * DEG * lim : 0;
    const objX = dentro ? -clamp(hy, -1, 1) * 13 * DEG * lim : 0;
    // impulso: la velocidad del ratón empuja un poco más y se disipa con el amortiguamiento
    if (dentro && !reducido && !hoverForzado) { giroHover.vy += punteroVel.x * 0.9 * dt * 6; giroHover.vx -= punteroVel.y * 0.5 * dt * 6; }
    // muelle subamortiguado: ω ≈ 7,7 rad/s, ζ ≈ 0,55 → vuelve en ~1 s con un leve rebote
    const k = 60, c = 2 * Math.sqrt(k) * 0.55, h = Math.min(dt, 1 / 30);
    for (let pasos = Math.max(1, Math.ceil(dt / h)), i = 0; i < pasos; i++) {
      const ddt = dt / pasos;
      giroHover.vy += (k * (objY - giroHover.y) - c * giroHover.vy) * ddt; giroHover.y += giroHover.vy * ddt;
      giroHover.vx += (k * (objX - giroHover.x) - c * giroHover.vx) * ddt; giroHover.x += giroHover.vx * ddt;
    }
    hoverLogo = lerp(hoverLogo, dentro ? 1 : 0, 1 - Math.exp(-dt * 8));
    uTiempoLogo.value += dt * (1 + hoverLogo * 1.6) * (reducido ? 0 : 1);
  }
  const hoverDePrueba = (x, y) => {
    if (x == null) { hoverForzado = null; return; }
    hoverForzado = [clamp(+x, -1, 1), clamp(+y, -1, 1)];
    // en pruebas sin ratón, se coloca directamente en la posición de destino
    const lim = reducido ? 0.5 : 1;
    giroHover.y = hoverForzado[0] * 27 * DEG * lim; giroHover.x = -hoverForzado[1] * 13 * DEG * lim; giroHover.vx = giroHover.vy = 0; hoverLogo = 1;
  };
  function interaccion(t, dt) {
    if (dt > 0) { punteroVel.set((puntero.x - punteroPrev.x) / dt, (puntero.y - punteroPrev.y) / dt); punteroVel.clampLength(0, 8); }
    punteroPrev.copy(puntero);
    muelleLogo(t, dt);
    const activa = peso(t, 0) > 0.5 || peso(t, 9) > 0.5;
    const nodos = [...nodosLogo, ...(red.visible ? red.userData.nodos : [])];
    if (!activa || !punteroFino) {
      nodos.forEach((n) => (n.userData.hover = Math.max(0, (n.userData.hover || 0) - 0.1)));
      sobreLogo = !!hoverForzado && peso(t, 9) > 0.6;
      canvas.style.cursor = '';
      return;
    }
    rayo.setFromCamera(puntero, camara);
    let mejor = null, mejorD = Infinity;
    for (const n of nodos) {
      if (!n.visible) continue;
      n.getWorldPosition(esferaTmp.center); esferaTmp.radius = n.userData.r * 2.2 * n.scale.x * logo.scale.x;
      const p = rayo.ray.intersectSphere(esferaTmp, tmpV);
      if (p) { const d = p.distanceTo(camara.position); if (d < mejorD) { mejorD = d; mejor = n; } }
    }
    nodos.forEach((n) => { const obj = n === mejor ? 1 : 0; n.userData.hover = lerp(n.userData.hover || 0, obj, 0.18); });
    sobreLogo = sobreLogoAhora && peso(t, 9) > 0.6;
    // en la 9 el clic lleva a contacto (pointer); en la 0 se puede «agarrar» el logo (grab)
    canvas.style.cursor = sobreLogoAhora ? (peso(t, 9) > 0.6 ? 'pointer' : 'grab') : '';
  }
  const alClic = (ev) => {
    if (!cbContacto || destruida) return;
    if (ev.target && ev.target.closest && ev.target.closest('a,button,input,textarea,select,label')) return;
    // solo en la escena 9, con el logo entero a la vista y el cursor encima en este mismo clic
    if (peso(tActual, 9) <= 0.6 || !logo.visible || uDisolver.value > 0.1) return;
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const x = (ev.clientX - b.left) / b.width * 2 - 1, y = -((ev.clientY - b.top) / b.height * 2 - 1);
    const r = rectLogo();
    if (Math.abs((x - r.cx) / r.hw) <= 1 && Math.abs((y - r.cy) / r.hh) <= 1) cbContacto();
  };
  window.addEventListener('click', alClic);

  // Compilación previa con todo visible (R8)
  function compilar() {
    const ocultos = [];
    escena.traverse((o) => { if (!o.visible) { ocultos.push(o); o.visible = true; } });
    try { renderer.compile(escena, camara); } catch (e) { /* no bloquea */ }
    ocultos.forEach((o) => (o.visible = false));
  }

  // Medición de fps y calidad adaptativa (R7)
  let medIni = 0, medN = 0, medicion = false, fpsMedido = 0, avisadoLento = false, lentas = 0, esperaHasta = 0;
  function medir(ahora) {
    if (nivelForzado || pausado) return;
    if (!medicion) { if (reloj > 1.5 && ahora > esperaHasta) { medicion = true; medIni = ahora; medN = 0; } return; }
    medN++;
    const dur = (ahora - medIni) / 1000;
    if (dur >= 2) {
      const fps = medN / dur; fpsMedido = Math.round(fps);
      // Tras bajar de nivel se vuelve a esperar antes de medir (rehacer el composer da un tirón).
      // Al modo sin 3D solo se pasa con tres mediciones lentas seguidas en el nivel mínimo:
      // un tirón suelto al arrancar (compilar sombreadores) no basta.
      if (fps < 40 && nivel > 0) { nivel--; montarComposer(); medicion = false; esperaHasta = ahora + 600; lentas = 0; return; }
      lentas = fps < 18 && nivel === 0 ? lentas + 1 : 0;
      if (lentas >= 3 && !avisadoLento) { avisadoLento = true; cbLento?.(); } // se avisa una sola vez
      medIni = ahora; medN = 0;
    }
  }

  function fotograma(ahora) {
    raf = requestAnimationFrame(fotograma);
    let dt = Math.min(0.1, (ahora - ultimo) / 1000); ultimo = ahora;
    if (!reducido) reloj += dt;
    // t amortiguado
    if (reducido || fotogramas === 0) tActual = tObjetivo;
    else { tActual += (tObjetivo - tActual) * (1 - Math.exp(-dt * 9)); /* el paso entre escenas ya llega suavizado desde app.js */ if (Math.abs(tObjetivo - tActual) < 1e-4) tActual = tObjetivo; }
    // entrada: avanza con su reloj; si el usuario se desplaza, se adelanta al final
    if (introActiva && introArrancada) {
      introT += dt * (tObjetivo > 0.05 ? 4 : 1);
      if (introT >= DUR_INTRO + 2) introActiva = false;
    }
    const vel = kf(AMB.vel, tActual) * (introT < 2.6 && introT > 0.5 ? 1 + sstep(0.5, 1.5, introT) * 0.6 : 1);
    if (!reducido) fase += dt * vel;
    U.uTiempo.value = reloj; U.uFase.value = fase;
    acabado.uniforms.uTiempo.value = reloj;
    punteroS.lerp(puntero, 1 - Math.exp(-dt * 3));
    camaraEn(tActual, reloj);
    actualizar(tActual, reloj, dt);
    interaccion(tActual, dt);
    composer.render(dt);
    fotogramas++;
    if (fotogramas === 1) window.__escena = true;
    medir(ahora);
  }

  aplicarTamano(true);
  prepararTemas();
  // valores iniciales en reducido / intro fija: estado final directo
  if (reducido) { introT = DUR_INTRO + 1; }
  aplicarAmbiente(0);
  compilar();
  raf = requestAnimationFrame((a) => { ultimo = a; fotograma(a); });


  function destruir() {
    if (destruida) return; destruida = true;
    cancelAnimationFrame(raf); cancelAnimationFrame(rafTamano); clearTimeout(temporizadorFuente);
    pausado = true;
    window.removeEventListener('click', alClic);
    cbAmbiente = cbContador = cbLento = cbContacto = null;
    const texturas = new Set(), materiales = new Set(), geometrias = new Set();
    const recoger = (m) => {
      materiales.add(m);
      for (const v of Object.values(m)) if (v && v.isTexture) texturas.add(v);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) texturas.add(u.value);
    };
    escena.traverse((o) => {
      if (o.geometry) geometrias.add(o.geometry);
      if (o.material) [].concat(o.material).forEach(recoger);
    });
    geometrias.forEach((g) => g.dispose()); materiales.forEach((m) => m.dispose()); texturas.forEach((t) => t.dispose());
    entorno.dispose();
    composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); bloom.dispose?.();
    composer.passes.forEach((ps) => ps.dispose?.());
    renderer.dispose(); renderer.forceContextLoss();
    canvas.style.cursor = '';
    for (const k of ['__fps', '__nivel', '__hoverLogo', '__depurar']) { try { delete window[k]; } catch (e) { /* nada */ } }
  }

  return {
    destruir,
    fijarT(t) { tObjetivo = clamp(+t || 0, 0, N - 1); },
    fijarPuntero(x, y) { puntero.set(clamp(+x || 0, -1, 1), clamp(+y || 0, -1, 1)); },
    redimensionar,
    fijarBandasLogo(b) { bandasLogo = b || null; },
    pausar(p) {
      if (destruida) return;
      if (p && !pausado) { pausado = true; cancelAnimationFrame(raf); }
      else if (!p && pausado) { pausado = false; ultimo = performance.now(); medicion = false; raf = requestAnimationFrame(fotograma); }
    },
    onAmbiente(cb) { cbAmbiente = cb; ultimoAmb = ''; },
    onContador(cb) { cbContador = cb; cb({ ...contador }); },
    onLento(cb) { cbLento = cb; },
    alClicContacto(cb) { cbContacto = cb; },
  };
}
