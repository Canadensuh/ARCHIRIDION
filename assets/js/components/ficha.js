/** Peças visuais reutilizadas nas telas de personagem (Contratos, Jogar, Mesa). */
import { esc } from '../core/dom.js';

const iniciais = (nome) => nome.split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase();

/** Retrato do personagem. Sem imagem, mostra um monograma estilizado. */
export function retrato(p, { size = 'md', cls = '' } = {}) {
  return `
    <div class="retrato retrato-${size} ${cls}" style="--cor:${esc(p.cor || '#c9a45c')}">
      ${p.imagem
        ? `<img src="${esc(p.imagem)}" alt="${esc(p.nome)}" loading="lazy">`
        : `<span class="retrato-ini" aria-hidden="true">${esc(iniciais(p.nome))}</span>`}
      <span class="retrato-frame" aria-hidden="true"></span>
    </div>`;
}

/** Barra de status (Vida, Sanidade…). Com `controles`, mostra − / +. */
export function statBar({ id, label, atual, max, cor, controles = false }) {
  const pct = max > 0 ? Math.round((atual / max) * 100) : 0;
  return `
    <div class="stat" data-stat="${esc(id)}" style="--cor:${esc(cor)}">
      <div class="stat-top">
        <span class="stat-label">${esc(label)}</span>
        <span class="stat-val"><b data-stat-atual>${atual}</b> / ${max}</span>
      </div>
      <div class="stat-row">
        ${controles ? `<button class="icon-btn icon-btn-sm" data-stat-delta="-1" aria-label="Diminuir ${esc(label)}">−</button>` : ''}
        <div class="stat-bar"><i style="width:${pct}%"></i></div>
        ${controles ? `<button class="icon-btn icon-btn-sm" data-stat-delta="1" aria-label="Aumentar ${esc(label)}">+</button>` : ''}
      </div>
    </div>`;
}

/** Lista de atributos com barras. Com `rolavel`, cada atributo vira um botão de teste. */
export function atributos(sistema, p, { rolavel = false } = {}) {
  const max = sistema.maxAtributo || 5;
  return `
    <ul class="attrs">
      ${sistema.atributos.map((a) => {
        const v = p.atributos?.[a.id] ?? 0;
        const tag = rolavel ? 'button' : 'div';
        return `
          <li>
            <${tag} class="attr ${rolavel ? 'attr-rolavel' : ''}" ${rolavel ? `data-teste="${esc(a.id)}" data-hover title="Rolar teste de ${esc(a.nome)}"` : ''}>
              <span class="attr-sigla">${esc(a.sigla)}</span>
              <span class="attr-nome">${esc(a.nome)}</span>
              <span class="attr-pips" aria-label="${v} de ${max}">
                ${Array.from({ length: max }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}
              </span>
              <b class="attr-val">${v}</b>
            </${tag}>
          </li>`;
      }).join('')}
    </ul>`;
}

export function carimboProvisorio(p) {
  return p.provisorio ? '<span class="stamp stamp-sm">Ficha provisória</span>' : '';
}
