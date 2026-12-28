/** CONTRATOS — a mesa dos jogadores, com um dossiê para cada contrato. */
import { getPersonagens } from '../services/data.js';
import { esc } from '../core/dom.js';
import { screenHeader } from '../components/header.js';
import { retrato } from '../components/ficha.js';

// Pequenas rotações "jogadas na mesa", determinísticas por posição
const ROT = [-3, 2, -1.5, 3, -2.5, 1.5, -2, 2.5, -1, 3];

export default {
  id: 'contratos',
  title: 'Contratos',
  back: '/home',

  async render() {
    const { personagens } = await getPersonagens();
    return `
      <div class="screen screen-wide">
        ${screenHeader({ titulo: 'Contratos', sub: 'A mesa dos jogadores' })}
        <section class="desk" aria-label="Dossiês dos personagens">
          <div class="desk-lamp" aria-hidden="true"></div>
          <div class="dossies">
            ${personagens.map((p, i) => `
              <a class="dossie" href="#/contratos/${esc(p.slug)}" data-hover style="--rot:${ROT[i % ROT.length]}deg; --cor:${esc(p.cor)}; --i:${i}">
                <span class="dossie-tab">Nº ${String(p.numero).padStart(3, '0')}</span>
                <div class="dossie-body">
                  ${retrato(p, { size: 'md' })}
                  <div class="dossie-txt">
                    <h2>${esc(p.nome)}</h2>
                    <p>${esc(p.titulo)}</p>
                  </div>
                  <span class="stamp">${esc(p.status || 'Ativo')}</span>
                </div>
                <span class="dossie-clip" aria-hidden="true"></span>
              </a>`).join('')}
          </div>
        </section>
      </div>`;
  },
};
