/** Cabeçalho padrão das telas internas (Voltar + título + HUD). */
import { esc } from '../core/dom.js';
import { icon } from './icons.js';
import { hudChip } from './hud.js';

export function screenHeader({ titulo, sub = '', back = '/home', extra = '', hud = true }) {
  return `
    <header class="screen-header">
      <button class="btn-back" data-go="${esc(back)}" data-sfx="back" aria-label="Voltar">
        ${icon('back')}<span>Voltar</span><kbd>ESC</kbd>
      </button>
      <div class="screen-heading">
        ${sub ? `<p class="kicker">${esc(sub)}</p>` : ''}
        <h1 class="screen-title"><span class="glyph">◈</span> ${esc(titulo)}</h1>
      </div>
      <div class="spacer"></div>
      ${extra}
      ${hud ? hudChip() : ''}
    </header>`;
}
