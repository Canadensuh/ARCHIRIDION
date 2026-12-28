/**
 * SALA DE CONTROLE (botão da câmera nas OPTIONS): as 12 câmeras da mansão, vigiadas por Chloe Lukers.
 * Câmera com imagem = AO VIVO (preto e branco, girando devagar de um lado para o outro); sem imagem = SEM SINAL.
 * Clicar numa câmera abre em tela cheia: ← → (ou A/D) trocam de câmera; ESC ou clicar na imagem volta para a grade.
 * Visual: css/screens/opcoes.css → "SALA DE CONTROLE".
 */
import { ASSET } from '../core/assets.js';
import { esc } from '../core/dom.js';
import { sfx } from '../core/audio.js';

// imagens ainda no Cloudinary: a miniatura vem reduzida e a tela cheia, maior
const nuvem = (arquivo, largura) => `https://res.cloudinary.com/ddzhvrcai/image/upload/w_${largura},q_auto,f_auto/${arquivo}`;
const ICONE_CAMERA = nuvem('v1782683951/Camera_Icon_cr8szr.png', 64);

const CAMERAS = [
  { nome: 'Jardim', imagem: 'v1782694392/JARDIM_hktwes.png' },
  { nome: 'Piscina', imagem: 'v1782694082/PISCINA_bildq0.png' },
  { nome: 'Laboratório' },
  { nome: 'Salão Principal', imagem: 'v1782691467/Salao_Principal_jkkjkq.png' },
  { nome: 'Cozinha' },
  { nome: 'Dispensa' },
  { nome: 'Sala de Controle', imagem: 'v1783208068/saladecontrole_itqfpa.png' },
  { nome: 'Sala do Grimmord' },
  { nome: 'Corredor: 14', imagem: 'v1782692404/CORREDOR_u0ouw4.png' },
  { nome: 'Sótão' },
  { nome: 'Biblioteca' },
  { nome: 'Salão Superior', imagem: 'v1782692884/SALAO_SUPERIOR_fndbym.png' },
];

const SEM_SINAL = `
  <span class="mm-sem-sinal"><i class="mm-chuvisco"></i><i class="mm-faixa"></i>
    <svg viewBox="0 0 90 64" aria-hidden="true"><g fill="none" stroke="#777" stroke-width="3"><rect x="5" y="7" width="80" height="50"/><circle cx="45" cy="32" r="18"/><circle cx="45" cy="32" r="10"/></g><path d="M2 62 88 2" stroke="#fc3a3a" stroke-width="4"/></svg>
    <span>SEM SINAL</span></span>`;

const imagem = (cam, i, largura) => `<img class="sc-img" style="--ciclo:${14 + (i % 3)}s;--atraso:${-(i * 3.7) % 14}s" src="${nuvem(cam.imagem, largura)}" alt="" draggable="false">`;
// na tela cheia vão duas: a miniatura (já baixada) aparece na hora e a grande entra por cima quando chegar
const tela = (cam, i, ...larguras) => `<span class="sc-tela">${SEM_SINAL}${cam.imagem ? larguras.map((l) => imagem(cam, i, l)).join('') : ''}<span class="sc-vidro"></span></span>`;
const situacao = '<span class="sc-status"><i></i><b class="viva">AO VIVO</b><b class="morta">SEM SINAL</b></span>';
const nomeDe = (cam) => `<span class="sc-nome"><img src="${ICONE_CAMERA}" alt="" draggable="false">${esc(cam.nome)}</span>`;

export const htmlSala = () => `
  <header class="sc-topo">
    <span class="sc-operador"><img src="${ICONE_CAMERA}" alt="" draggable="false">Chloe Lukers</span>
    <span class="sc-relogio" data-hora></span>
    <span class="sc-total">${CAMERAS.length} câmeras</span>
    <button type="button" class="sc-sair" data-config-op="retornar" data-hover data-sfx="tap" aria-label="Voltar"><img src="${ASSET.voltar}" alt="" draggable="false"></button>
  </header>
  <div class="sc-grade">
    ${CAMERAS.map((cam, i) => `
      <button type="button" class="sc-cam ${cam.imagem ? 'is-viva' : ''}" data-cam="${i}" data-hover data-sfx="none" aria-label="Câmera ${i + 1}: ${esc(cam.nome)}">
        ${tela(cam, i, 640)}${situacao}${nomeDe(cam)}<span class="sc-hora" data-hora></span>
      </button>`).join('')}
  </div>`;

/** Camada da tela cheia: fica por cima do painel inteiro. */
export const htmlCheia = () => '<div class="sc-cheia" data-config-painel aria-live="polite"></div>';

/** Liga a sala. @param {HTMLElement} config o painel das OPTIONS (.mm-config) */
export function ligarSala(config) {
  const grade = config.querySelector('.sc-grade');
  const cheia = config.querySelector('.sc-cheia');
  const tocando = new Set();
  let timers = [];
  let atual = -1;
  let tSair = 0;

  const som = (nome) => {
    const a = sfx(nome);
    if (a) { tocando.add(a); a.addEventListener('ended', () => tocando.delete(a)); }
  };
  const relogio = () => {
    const agora = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    config.querySelectorAll('[data-hora]').forEach((el) => { el.textContent = agora; });
  };
  // imagem que não carregou: a câmera fica SEM SINAL
  config.addEventListener('error', (e) => {
    if (!e.target.matches?.('.sc-img')) return;
    const camera = e.target.closest('.is-viva');
    e.target.remove();
    if (!camera?.querySelector('.sc-img')) camera?.classList.remove('is-viva');
  }, true);

  const ampliar = (i) => {
    clearTimeout(tSair);
    const trocando = atual >= 0;
    atual = (i + CAMERAS.length) % CAMERAS.length;
    const cam = CAMERAS[atual];
    const viva = grade.children[atual].classList.contains('is-viva');
    som('cameraAbre');
    if (Math.random() < 0.3) setTimeout(() => { if (atual >= 0) som('cameraClique'); }, 200);
    cheia.innerHTML = `
      <div class="sc-monitor ${viva ? 'is-viva' : ''}">
        ${tela(viva ? cam : { nome: cam.nome }, atual, 640, 1600)}
        <div class="sc-canto sc-canto-1"><span class="sc-res">1080p · 30 fps</span>${nomeDe(cam)}</div>
        <div class="sc-canto sc-canto-2">${situacao}<span class="sc-total">Câmera ${atual + 1} / ${CAMERAS.length}</span></div>
        <span class="sc-canto sc-canto-3" data-hora></span>
      </div>`;
    relogio();
    if (trocando) cheia.classList.add('is-troca');
    else { cheia.classList.remove('is-troca'); void cheia.offsetWidth; }
    cheia.classList.add('ver');
  };
  const recolher = (mudo) => {
    if (atual < 0) return;
    grade.children[atual].focus({ preventScroll: true });
    atual = -1;
    if (!mudo) som('cameraFecha');
    cheia.classList.remove('ver', 'is-troca');
    tSair = setTimeout(() => cheia.replaceChildren(), 500);
  };

  grade.addEventListener('click', (e) => { const c = e.target.closest('[data-cam]'); if (c) ampliar(Number(c.dataset.cam)); });
  grade.querySelectorAll('[data-cam]').forEach((c) => c.addEventListener('mouseenter', () => som('tvLiga')));
  cheia.addEventListener('click', () => recolher());

  return {
    abrir() {
      this.fechar();
      relogio();
      timers = [
        setInterval(relogio, 1000),
        setInterval(() => som('suspense'), 60000),
        setInterval(() => { if (Math.random() < 0.3) som('cameraClique'); }, 15000 + Math.random() * 10000),
      ];
    },
    fechar() {
      timers.forEach(clearInterval);
      timers = [];
      recolher(true);
      tocando.forEach((a) => a.pause());
      tocando.clear();
    },
    /** Teclas da tela cheia. Devolve true se usou a tecla. */
    tecla(e) {
      if (atual < 0) return false;
      if (e.key === 'Escape') recolher();
      else if (['ArrowRight', 'd', 'D'].includes(e.key)) ampliar(atual + 1);
      else if (['ArrowLeft', 'a', 'A'].includes(e.key)) ampliar(atual - 1);
      else return false;
      e.preventDefault();
      return true;
    },
  };
}
