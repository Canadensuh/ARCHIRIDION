/**
 * JOGAR — a sala à DIREITA do Lobby: 4 portas, uma por modo de jogo (INTERVALLO, CHRONICLES, MEMORIES, FRACTURES).
 *   #/jogar          as portas
 *   #/jogar/<modo>   os episódios atrás da porta
 * Conteúdo: data/modos.json · Visual e câmera: css/screens/lobby-areas.css · Quem liga: screens/home.js
 */
import { ASSET, assetNovo } from '../core/assets.js';
import { loadJSON } from '../services/data.js';
import { esc } from '../core/dom.js';
import { toast } from '../core/ui.js';
import { sfx } from '../core/audio.js';

let modos = [];
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const cadeado = () => `<img class="jg-cadeado" src="${ASSET.cadeado}" alt="" draggable="false">`;

export async function carregarModos() {
  try { modos = (await loadJSON('modos')).modos || []; } catch (err) { console.warn(err); modos = []; }
}

/** Modo aberto num endereço: 'intervallo', '' (as portas) ou null (não existe / porta trancada). */
export function modoDoCaminho(path) {
  const id = path.match(/^\/jogar(?:\/([^/]+))?\/?$/)?.[1];
  if (!id) return '';
  return modos.some((m) => m.id === id && !m.bloqueado) ? id : null;
}
export const nomeDoModo = (id) => modos.find((m) => m.id === id)?.nome || '';

const liberados = (m) => (m.bloqueado ? 0 : m.episodios.filter((e) => !e.bloqueado).length);

const porta = (m) => `
  <button type="button" class="jg-porta ${m.bloqueado ? 'is-trancada' : ''}" ${m.bloqueado ? 'aria-disabled="true" data-sfx="bloqueado"' : `data-go="/jogar/${esc(m.id)}" data-sfx="tap"`} data-hover aria-label="${esc(m.nome)}${m.bloqueado ? ' (trancado)' : ''}">
    <span class="jg-placa"><img src="${ASSET.optionsTitle}" alt="" draggable="false"><b>${esc(m.nome)}</b></span>
    <span class="jg-vao">
      <img class="jg-folha" src="${assetNovo(m.imagem)}" alt="" draggable="false">
      <span class="jg-conta">${liberados(m)} / ${m.total}</span>
      ${m.bloqueado ? cadeado() : ''}
    </span>
  </button>`;

function episodio(m, i) {
  const e = m.episodios[i] || { bloqueado: true };
  const n = i + 1;
  const titulo = e.titulo || (m.tituloPadrao ? `${m.tituloPadrao} ${ROMANOS[n] || n}` : `Episódio ${n}`);
  return `
  <button type="button" class="jg-ep ${e.bloqueado ? 'is-trancada' : ''}" data-ep="${i}" ${e.bloqueado ? 'aria-disabled="true"' : ''} data-hover data-sfx="${e.bloqueado ? 'bloqueado' : 'tap'}">
    <span class="jg-ep-titulo">${esc(titulo)}</span>
    <span class="jg-vao">
      <img class="jg-folha" src="${assetNovo(e.imagem || 'jogar/episodios/fechado.webp')}" alt="" draggable="false">
      <span class="jg-conta">Episódio ${n}</span>
      ${e.bloqueado ? cadeado() : ''}
    </span>
    <span class="jg-data">${esc(e.data || '??/??/???? ??:??')}${e.estado ? ` <em>${esc(e.estado)}</em>` : ''}</span>
  </button>`;
}

export const htmlJogar = () => `
  <section class="mm-jogar" aria-label="Jogar" data-jogar inert>
    <div class="jg-sala" aria-hidden="true"></div>
    <div class="jg-vista jg-portas" data-jg-portas>
      <h2 class="jg-cabeca">Selecione uma porta</h2>
      <div class="jg-fila">${modos.map(porta).join('') || '<p class="jg-vazio">As portas não abriram. Recarregue a página.</p>'}</div>
    </div>
    <div class="jg-vista jg-episodios" data-jg-episodios inert>
      <header class="jg-topo"><small>Modo de jogo</small><h2 data-jg-nome></h2></header>
      <div class="jg-trilho" data-jg-trilho></div>
    </div>
  </section>`;

/** @returns {{ mostrar: (aberta: boolean, modo: string) => void }} */
export function ligarJogar(raiz) {
  const el = raiz.querySelector('[data-jogar]');
  const portas = el.querySelector('[data-jg-portas]');
  const eps = el.querySelector('[data-jg-episodios]');
  const trilho = el.querySelector('[data-jg-trilho]');
  let atual = '';

  const tremer = (b) => {
    b.classList.remove('is-tremendo');
    void b.offsetWidth;
    b.classList.add('is-tremendo');
  };
  el.addEventListener('animationend', (e) => { if (e.animationName === 'jg-treme') e.target.classList.remove('is-tremendo'); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.jg-porta, .jg-ep');
    if (!b) return;
    if (b.classList.contains('is-trancada')) { tremer(b); return; }
    // a câmera entra pela porta clicada
    if (b.matches('.jg-porta')) {
      const r = b.getBoundingClientRect(), p = portas.getBoundingClientRect();
      portas.style.transformOrigin = `${((r.left + r.width / 2 - p.left) / p.width) * 100}% 60%`;
      return;
    }
    const ep = modos.find((m) => m.id === atual)?.episodios[Number(b.dataset.ep)];
    if (ep?.link) window.open(ep.link, '_blank', 'noopener');
    else toast(ep?.aviso || 'Este episódio ainda não abriu.');
  });
  // a roda do mouse anda para os lados
  trilho.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || trilho.scrollWidth <= trilho.clientWidth) return;
    e.preventDefault();
    trilho.scrollLeft += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
  }, { passive: false });

  return {
    mostrar(aberta, modo) {
      el.inert = !aberta;
      if (!aberta) return;   // saindo: mantém o que está na tela enquanto a câmera anda
      const m = modos.find((x) => x.id === modo);
      if (m && modo !== atual) {
        el.querySelector('[data-jg-nome]').textContent = m.nome;
        trilho.innerHTML = Array.from({ length: Math.max(m.total, m.episodios.length) }, (_, i) => episodio(m, i)).join('');
        trilho.scrollLeft = 0;
        if (el.classList.contains('tem-modo') === false) sfx('start');
      }
      atual = m ? modo : '';
      el.classList.toggle('tem-modo', Boolean(m));
      portas.inert = Boolean(m);
      eps.inert = !m;
    },
  };
}
