/**
 * Gerenciador de cenas (telas) do jogo.
 * Usa rotas por hash (#/contratos/edgar-vane) — funciona no GitHub Pages
 * sem configuração de servidor.
 *
 * Cada tela é um módulo em assets/js/screens/ que exporta por padrão:
 *   {
 *     id:      'nome-da-tela'            // vira a classe .screen-<id> no palco
 *     title:   'Título' | (params) => '' // título da aba
 *     back:    '/home' | (params) => ''  // destino do ESC / botão Voltar
 *     render:  async (params) => html    // HTML da tela
 *     mount:   (root, params) => cleanup // liga eventos; retorna função de limpeza
 *     onEscape: () => boolean            // opcional: true se tratou o ESC
 *   }
 */
import { sfx } from './audio.js';
import { hasModal, closeTopModal, toast } from './ui.js';
import { wait } from './dom.js';
import { reduzMovimento } from './settings.js';

const ROUTES = [
  ['/home', () => import('../screens/home.js')],
  ['/contratos', () => import('../screens/contratos.js')],
  ['/contratos/:slug', () => import('../screens/contrato.js')],
  ['/configuracoes', () => import('../screens/configuracoes.js')],
  ['/sala-de-controle', () => import('../screens/sala-de-controle.js')],
  ['/cofre', () => import('../screens/cofre.js')],
];

/* Rotas que saem do site para outra página (a MESA do RPG fica em mesa/).
   CONTRATOS → a tela das cartas dos personagens; cada carta abre a ficha dele.
   location.replace: o "voltar" do navegador na tela das cartas volta para a tela inicial. */
const SAIDAS = {
  '/contratos': 'mesa/index.html',
};

let atual = null; // { screen, params, cleanup }
let token = 0;

function match(path) {
  const segs = path.split('/').filter(Boolean);
  for (const [pattern, load] of ROUTES) {
    const p = pattern.split('/').filter(Boolean);
    if (p.length !== segs.length) continue;
    const params = {};
    const ok = p.every((s, i) => {
      if (s.startsWith(':')) {
        params[s.slice(1)] = decodeURIComponent(segs[i]);
        return true;
      }
      return s === segs[i];
    });
    if (ok) return { load, params };
  }
  return null;
}

export const currentPath = () => location.hash.replace(/^#/, '') || '/home';

export function go(path) {
  if (currentPath() === path) return;
  location.hash = path;
}

export function back() {
  const b = atual?.screen?.back;
  if (!b) return;
  go(typeof b === 'function' ? b(atual.params) : b);
}

async function render() {
  const meu = ++token;
  const path = currentPath();
  if (SAIDAS[path]) {
    document.body.classList.add('is-transitioning');
    await wait(reduzMovimento() ? 0 : 260);
    if (meu === token) location.replace(SAIDAS[path]);
    return;
  }
  const found = match(path);

  if (!found) {
    location.replace('#/home');
    return;
  }

  const stage = document.getElementById('stage');
  if (atual) {
    document.body.classList.add('is-transitioning');
    await wait(reduzMovimento() ? 0 : 260);
  }
  if (meu !== token) return;

  let mod;
  let html;
  try {
    mod = (await found.load()).default;
    html = await mod.render(found.params);
  } catch (err) {
    console.error('[router]', err);
    document.body.classList.remove('is-transitioning');
    toast('Falha ao carregar esta tela.', 'erro');
    return;
  }
  if (meu !== token) return;

  try { atual?.cleanup?.(); } catch (err) { console.error(err); }

  stage.className = `stage screen-${mod.id}`;
  stage.innerHTML = html;
  if (!reduzMovimento()) {
    const chiado = document.createElement('div');
    chiado.className = 'chiado';
    document.body.appendChild(chiado);
    setTimeout(() => chiado.remove(), 800);
  }
  const titulo = typeof mod.title === 'function' ? mod.title(found.params) : mod.title;
  document.title = titulo ? `${titulo} · ARCHIRIDION` : 'ARCHIRIDION';
  window.scrollTo(0, 0);

  atual = { screen: mod, params: found.params, cleanup: null };
  try {
    const cleanup = await mod.mount?.(stage, found.params);
    if (meu !== token) cleanup?.();
    else atual.cleanup = cleanup;
  } catch (err) {
    console.error('[router] mount', err);
  }

  requestAnimationFrame(() => document.body.classList.remove('is-transitioning'));
}

export function initRouter() {
  window.addEventListener('hashchange', render);

  // Navegação declarativa: <button data-go="/contratos">
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-go]');
    if (!el || el.disabled) return;
    e.preventDefault();
    go(el.dataset.go);
  });

  // ESC = voltar (ou fechar modal)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (hasModal()) {
      closeTopModal();
      return;
    }
    if (atual?.screen?.onEscape?.()) return;
    if (atual?.screen?.back) {
      sfx('back');
      back();
    }
  });

  render();
}
