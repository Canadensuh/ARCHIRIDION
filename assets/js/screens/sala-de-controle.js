/**
 * SALA DE CONTROLE (easter egg) — câmeras de segurança de ARCHIRIDION.
 * Cada câmera é um <canvas> com cena procedural + ruído. Clique para ampliar.
 */
import { loadJSON } from '../services/data.js';
import { esc } from '../core/dom.js';
import { sfx } from '../core/audio.js';
import { reduzMovimento } from '../core/settings.js';
import { screenHeader } from '../components/header.js';

const W = 192;
const H = 108;
let cameras = [];

/** PRNG determinístico (mulberry32): cada câmera mostra sempre a mesma cena. */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Desenha uma cena fixa (horizonte, estruturas, chão) num canvas fora da tela. */
function cena(seed) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const r = prng(seed);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#1d1f1d');
  grd.addColorStop(1, '#0b0c0b');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);

  const horizonte = H * (0.45 + r() * 0.2);
  let x = 0;
  while (x < W) {
    const w = 8 + r() * 26;
    const h = 10 + r() * (horizonte * 0.9);
    const tom = 30 + r() * 25;
    g.fillStyle = `rgb(${tom},${tom + 2},${tom})`;
    g.fillRect(x, horizonte - h, w, h);
    for (let i = 0; i < 4; i++) {
      if (r() > 0.6) {
        g.fillStyle = `rgba(200,210,190,${0.15 + r() * 0.3})`;
        g.fillRect(x + r() * (w - 3), horizonte - r() * h, 2, 2);
      }
    }
    x += w + r() * 4;
  }

  g.fillStyle = '#151615';
  g.fillRect(0, horizonte, W, H - horizonte);
  g.strokeStyle = 'rgba(255,255,255,.06)';
  for (let i = -6; i <= 6; i++) {
    g.beginPath();
    g.moveTo(W / 2 + i * 6, horizonte);
    g.lineTo(W / 2 + i * 40, H);
    g.stroke();
  }
  return c;
}

function feed(cam, i) {
  return `
    <button class="cam sinal-${esc(cam.sinal)}" data-cam="${i}" data-sfx="static" aria-label="${esc(cam.nome)}">
      <canvas width="${W}" height="${H}"></canvas>
      ${cam.imagem ? `<img class="cam-img" src="${esc(cam.imagem)}" alt="">` : ''}
      <span class="cam-osd cam-osd-tl">${esc(cam.id.toUpperCase())} · ${esc(cam.nome)}</span>
      <span class="cam-osd cam-osd-tr"><span class="rec-dot"></span> REC</span>
      <span class="cam-osd cam-osd-bl">${esc(cam.setor)}</span>
      <span class="cam-osd cam-osd-br" data-clock>--:--:--</span>
      ${cam.sinal === 'perdido' ? '<span class="cam-lost">SEM SINAL</span>' : ''}
    </button>`;
}

export default {
  id: 'sala-de-controle',
  title: 'Sala de Controle',
  back: '/home',

  onEscape() {
    const grid = document.querySelector('.cams.is-zoom');
    if (!grid) return false;
    grid.classList.remove('is-zoom');
    grid.querySelectorAll('.cam').forEach((c) => c.classList.remove('is-zoom'));
    sfx('back');
    return true;
  },

  async render() {
    cameras = (await loadJSON('cameras')).cameras;
    return `
      <div class="screen screen-wide">
        ${screenHeader({
          titulo: 'Sala de Controle',
          sub: 'Acesso restrito · vigilância',
          hud: false,
          extra: '<span class="net is-on is-red"><i></i>Gravando</span>',
        })}
        <section class="cams" data-cams>${cameras.map(feed).join('')}</section>
        <p class="hint">Clique em uma câmera para ampliar · <kbd>Esc</kbd> volta ao mosaico</p>
      </div>`;
  },

  mount(root) {
    const grid = root.querySelector('[data-cams]');
    const feeds = [...root.querySelectorAll('.cam')].map((el, i) => ({
      cam: cameras[i],
      g: el.querySelector('canvas').getContext('2d'),
      base: cena(cameras[i].seed || i + 1),
      clock: el.querySelector('[data-clock]'),
      vulto: null,
    }));

    // Ruído desenhado num canvas próprio para poder ser composto com transparência
    const ruido = new ImageData(W, H);
    const ruidoCv = document.createElement('canvas');
    ruidoCv.width = W;
    ruidoCv.height = H;
    const rg = ruidoCv.getContext('2d');

    let raf = 0;
    let ultimo = 0;

    const quadro = (t) => {
      const d = ruido.data;
      for (let k = 0; k < d.length; k += 4) {
        const v = (Math.random() * 255) | 0;
        d[k] = v; d[k + 1] = v; d[k + 2] = v; d[k + 3] = 255;
      }
      rg.putImageData(ruido, 0, 0);

      for (const f of feeds) {
        const { g, cam } = f;
        const forca = cam.sinal === 'perdido' ? 1 : cam.sinal === 'fraco' ? 0.5 : 0.22;
        g.globalAlpha = 1;

        if (cam.sinal === 'perdido') {
          g.fillStyle = '#000';
          g.fillRect(0, 0, W, H);
        } else {
          const tremor = cam.sinal === 'fraco' && Math.random() < 0.1 ? (Math.random() - 0.5) * 6 : 0;
          g.drawImage(f.base, tremor, 0);

          // um vulto atravessa a câmera de vez em quando…
          if (!f.vulto && Math.random() < 0.0015) f.vulto = { x: -10, v: 0.5 + Math.random() * 0.8 };
          if (f.vulto) {
            g.fillStyle = 'rgba(0,0,0,.9)';
            g.fillRect(f.vulto.x, H * 0.56, 5, 17);
            g.beginPath();
            g.arc(f.vulto.x + 2.5, H * 0.56 - 3, 3, 0, Math.PI * 2);
            g.fill();
            f.vulto.x += f.vulto.v;
            if (f.vulto.x > W + 10) f.vulto = null;
          }
        }

        // deslocamento aleatório do ruído para câmeras não ficarem idênticas
        g.globalAlpha = forca;
        g.drawImage(ruidoCv, -((Math.random() * 40) | 0), -((Math.random() * 20) | 0), W + 40, H + 20);

        // faixa de interferência rolando
        g.globalAlpha = 0.35;
        g.fillStyle = '#000';
        g.fillRect(0, Math.floor((t / 14 + (cam.seed || 1) * 13) % H), W, 3);
        g.globalAlpha = 1;
      }
    };

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (t - ultimo < 66) return; // ~15 fps: clima de CCTV
      ultimo = t;
      quadro(t);
    };

    if (reduzMovimento()) quadro(1000);
    else raf = requestAnimationFrame(loop);

    const tick = () => {
      const agora = new Date().toLocaleTimeString('pt-BR');
      feeds.forEach((f) => { f.clock.textContent = agora; });
    };
    tick();
    const relogio = setInterval(tick, 1000);

    grid.addEventListener('click', (e) => {
      const c = e.target.closest('.cam');
      if (!c) return;
      const jaAmpliada = c.classList.contains('is-zoom');
      grid.querySelectorAll('.cam').forEach((x) => x.classList.remove('is-zoom'));
      grid.classList.toggle('is-zoom', !jaAmpliada);
      if (!jaAmpliada) c.classList.add('is-zoom');
    });

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(relogio);
    };
  },
};
