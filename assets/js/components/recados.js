/**
 * MENSAGENS (envelope) e ANÚNCIOS (megafone): duas vistas do painel das OPTIONS.
 * Conteúdo: data/mensagens.json e data/patch-notes.json. Visual: css/screens/opcoes.css.
 */
import { ASSET } from '../core/assets.js';
import { esc } from '../core/dom.js';
import { loadJSON } from '../services/data.js';

const vazio = (texto) => `<p class="op-vazio">${texto}</p>`;

const mensagem = (m) => `
  <article class="op-msg">
    <img src="${esc(m.foto === 'srShiranui' ? ASSET.perfil.srShiranui : m.foto)}" alt="" draggable="false">
    <div class="op-msg-balao">
      <h3>${esc(m.de)}</h3>
      ${m.texto.map((t) => `<p>${esc(t)}</p>`).join('')}
    </div>
  </article>`;

const patch = (p) => `
  <article class="op-patch">
    <header>
      <b>${esc(p.versao)}</b><h3>${esc(p.titulo)}</h3><time>${esc(p.data)}</time>
      ${p.novo ? `<img class="op-patch-novo" src="${ASSET.newsNovo}" alt="Novo" draggable="false">` : ''}
    </header>
    <ul>${p.mudancas.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  </article>`;

/** As duas listas já montadas em HTML. */
export async function carregarRecados() {
  const [m, p] = await Promise.all(['mensagens', 'patch-notes'].map((n) => loadJSON(n).catch((err) => { console.warn(err); return {}; })));
  return {
    mensagens: m.mensagens?.length ? m.mensagens.map(mensagem).join('') : vazio('Nenhuma mensagem.'),
    temNovo: Boolean(p.patches?.some((x) => x.novo)),   // selo NEW! no botão ANÚNCIOS
    anuncios: p.patches?.length ? p.patches.map(patch).join('') : vazio('Nenhum anúncio.'),
  };
}
