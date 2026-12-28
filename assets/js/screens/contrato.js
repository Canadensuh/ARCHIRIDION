/** CONTRATO INDIVIDUAL — a "mesa" de cada personagem, com abas interativas. */
import { getPersonagem, loadJSON } from '../services/data.js';
import { esc } from '../core/dom.js';
import { sfx } from '../core/audio.js';
import { hasModal } from '../core/ui.js';
import { go } from '../core/router.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/header.js';
import { retrato, statBar, atributos, carimboProvisorio } from '../components/ficha.js';

// personagens que já têm ficha na mesa (mesa/<slug>.html)
const FICHAS = ['kaio-thauan', 'edward-elias', 'chiharu-doragon', 'edgar-vane', 'kallias-kristallos'];

let ctx = null;

const ABAS = [
  { id: 'perfil', nome: 'Perfil' },
  { id: 'atributos', nome: 'Atributos' },
  { id: 'inventario', nome: 'Inventário' },
  { id: 'arquivo', nome: 'Arquivo' },
];

function aba(id) {
  const { p, sistema, fitas } = ctx;
  switch (id) {
    case 'perfil':
      return `
        <dl class="dl dl-grid">
          <dt>Título</dt><dd>${esc(p.titulo)}</dd>
          <dt>Origem</dt><dd>${esc(p.origem)}</dd>
          <dt>Facção</dt><dd>${esc(p.faccao)}</dd>
          <dt>Status</dt><dd>${esc(p.status)}</dd>
          <dt>Jogador</dt><dd>${esc(p.jogador)}</dd>
        </dl>
        <p class="ct-desc">${esc(p.descricao)}</p>`;
    case 'atributos':
      return `
        ${statBar({ id: 'vida', label: 'Vida', atual: p.vida, max: p.vida, cor: '#d8404f' })}
        ${statBar({ id: 'sanidade', label: 'Sanidade', atual: p.sanidade, max: p.sanidade, cor: '#8ec5de' })}
        ${atributos(sistema, p)}`;
    case 'inventario':
      return p.inventario?.length
        ? `<ul class="inv-grid">${p.inventario.map((it) => `<li class="inv-slot">${icon('box')}<span>${esc(it)}</span></li>`).join('')}</ul>`
        : `<div class="vazio">${icon('box')}<p>Inventário vazio ou ainda não registrado.</p></div>`;
    case 'arquivo': {
      const minhas = fitas.filter((f) => p.fitas?.includes(f.id));
      return minhas.length
        ? `<ul class="arq-lista">${minhas.map((f) => `
            <li><span class="arq-fita" style="--cor:${esc(f.cor)}">${icon('tape')}<span><b>${esc(f.numero)}</b> ${esc(f.titulo)}</span></span></li>`).join('')}</ul>`
        : `<div class="vazio">${icon('tape')}<p>Nenhuma fita relacionada a este contrato.</p></div>`;
    }
    default:
      return '';
  }
}

export default {
  id: 'contrato',
  title: () => ctx?.p?.nome || 'Contrato',
  back: '/contratos',

  async render({ slug }) {
    const found = await getPersonagem(slug);
    if (!found) {
      ctx = null;
      return `<div class="screen">${screenHeader({ titulo: 'Contrato', back: '/contratos' })}<p class="banner">Contrato não encontrado.</p></div>`;
    }
    let fitas = [];
    try { fitas = (await loadJSON('fitas')).fitas; } catch { /* opcional */ }
    const total = found.personagens.length;
    ctx = {
      p: found.personagem,
      sistema: found,
      fitas,
      prev: found.personagens[(found.indice - 1 + total) % total].slug,
      next: found.personagens[(found.indice + 1) % total].slug,
    };
    const { p } = ctx;

    return `
      <div class="screen screen-wide">
        ${screenHeader({ titulo: p.nome, sub: `Contrato Nº ${String(p.numero).padStart(3, '0')}`, back: '/contratos' })}

        <section class="ct" style="--cor:${esc(p.cor)}">
          <button class="sel-nav" data-go="/contratos/${esc(ctx.prev)}" aria-label="Contrato anterior">${icon('back')}</button>

          <div class="ct-card panel">
            <div class="ct-left">
              ${retrato(p, { size: 'xl' })}
              <div class="ct-seal" aria-hidden="true">◈</div>
              ${carimboProvisorio(p)}
            </div>

            <div class="ct-right">
              <div class="tabs" role="tablist">
                ${ABAS.map((a, i) => `<button class="tab ${i === 0 ? 'is-active' : ''}" data-aba="${a.id}" role="tab" data-sfx="beep">${a.nome}</button>`).join('')}
              </div>
              <div class="ct-pane" data-pane role="tabpanel">${aba('perfil')}</div>
              <div class="ct-actions">
                ${FICHAS.includes(p.slug)
                  ? `<a class="btn btn-primary" href="mesa/${esc(p.slug)}.html">${icon('table')} Abrir ficha</a>`
                  : `<button class="btn btn-primary" disabled>${icon('table')} Sem ficha</button>`}
              </div>
            </div>
          </div>

          <button class="sel-nav" data-go="/contratos/${esc(ctx.next)}" aria-label="Próximo contrato">${icon('next')}</button>
        </section>
        <p class="hint"><kbd>←</kbd><kbd>→</kbd> outros contratos · <kbd>1</kbd>–<kbd>4</kbd> abas</p>
      </div>`;
  },

  mount(root) {
    if (!ctx) return undefined;
    const pane = root.querySelector('[data-pane]');
    const tabs = [...root.querySelectorAll('[data-aba]')];

    const abrir = (id) => {
      tabs.forEach((t) => t.classList.toggle('is-active', t.dataset.aba === id));
      pane.innerHTML = aba(id);
      pane.classList.remove('is-swap');
      void pane.offsetWidth;
      pane.classList.add('is-swap');
    };

    root.querySelector('.tabs').addEventListener('click', (e) => {
      const t = e.target.closest('[data-aba]');
      if (t) abrir(t.dataset.aba);
    });

    const onKey = (e) => {
      if (hasModal() || e.target.matches('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') { sfx('hover'); go(`/contratos/${ctx.prev}`); }
      if (e.key === 'ArrowRight') { sfx('hover'); go(`/contratos/${ctx.next}`); }
      const n = Number(e.key);
      if (n >= 1 && n <= ABAS.length) { sfx('beep'); abrir(ABAS[n - 1].id); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  },
};
