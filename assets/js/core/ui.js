/** Modais, toasts e sons globais de interface. */
import { esc } from './dom.js';
import { sfx } from './audio.js';

/* ---------------- Modais ---------------- */
const stack = [];

/**
 * Abre um modal.
 * @param {object} o
 * @param {string} o.title
 * @param {string} o.body       HTML já escapado
 * @param {Array}  [o.actions]  [{ label, primary, danger, onClick(api) → false mantém aberto }]
 * @param {Function} [o.onMount] (api) → chamado após inserir no DOM
 */
export function openModal({ title, body, className = '', actions = [], onMount, onClose, dismissible = true }) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = `modal-backdrop ${className}`;
  wrap.innerHTML = `
    <div class="modal panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="modal-head">
        <h2><span class="glyph">◈</span> ${esc(title)}</h2>
        ${dismissible ? '<button class="modal-x" data-close aria-label="Fechar">✕</button>' : ''}
      </header>
      <div class="modal-body">${body}</div>
      ${actions.length ? `<footer class="modal-foot">${actions
        .map((a, i) => `<button class="btn ${a.primary ? 'btn-primary' : ''} ${a.danger ? 'btn-danger' : ''}" data-action="${i}">${esc(a.label)}</button>`)
        .join('')}</footer>` : ''}
    </div>`;

  const anterior = document.activeElement;
  const api = {
    el: wrap,
    dismissible,
    close() {
      if (!wrap.isConnected) return;
      const i = stack.indexOf(api);
      if (i >= 0) stack.splice(i, 1);
      wrap.classList.remove('is-open');
      setTimeout(() => wrap.remove(), 200);
      onClose?.();
      anterior?.focus?.({ preventScroll: true });
    },
  };

  wrap.addEventListener('click', (e) => {
    if ((e.target === wrap && dismissible) || e.target.closest('[data-close]')) {
      sfx('back');
      api.close();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (btn) {
      const r = actions[Number(btn.dataset.action)]?.onClick?.(api);
      if (r !== false) api.close();
    }
  });

  root.appendChild(wrap);
  stack.push(api);
  requestAnimationFrame(() => wrap.classList.add('is-open'));
  onMount?.(api);
  window.BarraUpDown?.ligar(wrap.querySelector('.modal'), { fora: 10 });   // barra de SOBE e DESCE, se não couber na tela
  (wrap.querySelector('[autofocus]') || wrap.querySelector('input, select, textarea, .modal-foot .btn'))?.focus({ preventScroll: true });
  sfx('open');
  return api;
}

export const hasModal = () => stack.length > 0;

export function closeTopModal() {
  const m = stack.at(-1);
  if (m?.dismissible) {
    sfx('back');
    m.close();
  }
}

/* ---------------- Toasts ---------------- */
export function toast(msg, tipo = 'info', ms = 3400) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${tipo}`;
  el.innerHTML = `<span class="glyph">◈</span><span>${esc(msg)}</span>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
  setTimeout(() => {
    el.classList.remove('is-in');
    setTimeout(() => el.remove(), 300);
  }, ms);
  if (tipo === 'erro') sfx('error');
}

/* ---------------- Sons globais ---------------- */
const INTERATIVOS = '.btn, .menu-item, .icon-btn, [data-hover]';

export function bindGlobalUI() {
  let ultimoHover = null;
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest(INTERATIVOS);
    if (el === ultimoHover) return;
    ultimoHover = el;
    if (el && !el.disabled && el.dataset.sfx !== 'none') sfx('hover');
  });

  document.addEventListener('click', (e) => {
    const el = e.target.closest(INTERATIVOS);
    if (!el || el.disabled || el.dataset.sfx === 'none') return;
    (el.dataset.sfx || 'click').split(' ').forEach((nome) => sfx(nome));   // data-sfx aceita mais de um som
  });
}
