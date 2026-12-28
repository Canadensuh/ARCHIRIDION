/** HUD do jogador: nome + moedas. Atualiza sozinho quando o estado muda. */
import { state } from '../core/state.js';
import { on } from '../core/events.js';
import { esc, fmtNum } from '../core/dom.js';
import { CONFIG } from '../config.js';
import { icon } from './icons.js';
import { abrirLogin, abrirConta } from './login.js';

function conteudo() {
  if (!state.online) {
    return `<button class="hud-user" data-hud-login title="Servidor não configurado">${icon('user')}<span>Offline</span></button>`;
  }
  if (!state.session) {
    const rot = CONFIG.recursos?.contas === false ? 'Visitante' : 'Entrar';
    return `<button class="hud-user" data-hud-login>${icon('user')}<span>${rot}</span></button>`;
  }
  const p = state.profile;
  return `
    <button class="hud-user" data-hud-conta title="Minha conta">${icon('user')}<span>${esc(p?.username || 'Jogador')}</span></button>
    <span class="hud-coins" title="${esc(CONFIG.moeda.nome)}">${icon('coin')}<b>${fmtNum(p?.moedas ?? 0)}</b></span>`;
}

export const hudChip = () => `<div class="hud-chip" data-hud>${conteudo()}</div>`;

export function bindHud() {
  on('state', () => {
    document.querySelectorAll('[data-hud]').forEach((el) => { el.innerHTML = conteudo(); });
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-hud-login]')) abrirLogin();
    else if (e.target.closest('[data-hud-conta]')) abrirConta();
  });
}
