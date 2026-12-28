/** CONFIGURAÇÕES — áudio, vídeo, jogo e conta. */
import { getSettings, setSetting, resetSettings } from '../core/settings.js';
import { esc } from '../core/dom.js';
import { state } from '../core/state.js';
import { on } from '../core/events.js';
import { sfx } from '../core/audio.js';
import { toast } from '../core/ui.js';
import { CONFIG } from '../config.js';
import { screenHeader } from '../components/header.js';
import { abrirLogin, abrirConta } from '../components/login.js';
import { sair } from '../services/auth.js';

const ABAS = [['audio', 'Áudio'], ['video', 'Vídeo'], ['jogo', 'Jogo'], ['conta', 'Conta'], ['sobre', 'Sobre']];

const slider = (chave, rotulo) => {
  const v = Math.round(getSettings()[chave] * 100);
  return `
    <label class="opt">
      <span class="opt-label">${rotulo}</span>
      <input type="range" min="0" max="100" step="5" value="${v}" data-range="${chave}">
      <output>${v}%</output>
    </label>`;
};

const toggle = (chave, rotulo, desc = '') => `
  <label class="opt">
    <span class="opt-label">${rotulo}${desc ? `<small>${desc}</small>` : ''}</span>
    <span class="switch"><input type="checkbox" data-toggle="${chave}" ${getSettings()[chave] ? 'checked' : ''}><i></i></span>
  </label>`;

function painel(aba) {
  const s = getSettings();
  switch (aba) {
    case 'audio':
      return `
        ${slider('volumeGeral', 'Volume geral')}
        ${slider('volumeMusica', 'Música')}
        ${slider('volumeEfeitos', 'Efeitos sonoros')}
        <div class="opt"><span class="opt-label">Testar som</span><button class="btn btn-sm" data-testar>Tocar</button></div>`;
    case 'video':
      return `
        ${toggle('efeitosCRT', 'Efeito CRT', 'Linhas de varredura de monitor antigo')}
        ${toggle('reduzirMovimento', 'Reduzir animações', 'Desliga transições e efeitos de movimento')}
        <div class="opt"><span class="opt-label">Tela cheia</span><button class="btn btn-sm" data-fullscreen>${document.fullscreenElement ? 'Sair' : 'Ativar'}</button></div>`;
    case 'jogo':
      return `
        <label class="opt">
          <span class="opt-label">Velocidade do texto<small>Fitas do Teatro</small></span>
          <select data-select="velocidadeTexto">
            ${[['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida'], ['instantanea', 'Instantânea']]
              .map(([v, n]) => `<option value="${v}" ${s.velocidadeTexto === v ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </label>
        <div class="opt"><span class="opt-label">Restaurar padrões</span><button class="btn btn-sm btn-danger" data-reset>Restaurar</button></div>`;
    case 'conta':
      if (!state.online) return '<p class="dim">Servidor não configurado — o jogo está em modo offline.</p>';
      if (CONFIG.recursos?.contas === false) return '<p>Contas de jogador — <b>em breve</b>.</p><p class="dim">Por enquanto você joga como visitante.</p>';
      if (!state.session) return '<p>Você não está conectado.</p><button class="btn btn-primary" data-login>Entrar / Criar conta</button>';
      return `
        <dl class="dl">
          <dt>Jogador</dt><dd>${esc(state.profile?.username || '—')}</dd>
          <dt>E-mail</dt><dd>${esc(state.session.user.email)}</dd>
        </dl>
        <div class="row-gap">
          <button class="btn" data-conta>Ver conta e inventário</button>
          <button class="btn btn-danger" data-sair>Sair</button>
        </div>`;
    case 'sobre':
      return `
        <dl class="dl">
          <dt>Versão</dt><dd>${esc(CONFIG.versao)}</dd>
          <dt>Servidor</dt><dd>${state.online ? 'Conectado' : 'Offline'}</dd>
          <dt>Produção</dt><dd>MPS — MapleProjectSeries</dd>
        </dl>
        <p class="dim">ARCHIRIDION © 2020–${new Date().getFullYear()}. Todos os direitos reservados.</p>`;
    default:
      return '';
  }
}

export default {
  id: 'configuracoes',
  title: 'Configurações',
  back: '/home',

  render() {
    return `
      <div class="screen screen-narrow">
        ${screenHeader({ titulo: 'Configurações', sub: 'Sistema' })}
        <section class="cfg panel">
          <nav class="tabs" role="tablist">
            ${ABAS.map(([id, n], i) => `<button class="tab ${i === 0 ? 'is-active' : ''}" data-aba="${id}" role="tab" data-sfx="beep">${n}</button>`).join('')}
          </nav>
          <div class="cfg-pane" data-pane>${painel('audio')}</div>
        </section>
      </div>`;
  },

  mount(root) {
    const pane = root.querySelector('[data-pane]');
    let aba = 'audio';
    const abrir = (id) => {
      aba = id;
      root.querySelectorAll('[data-aba]').forEach((t) => t.classList.toggle('is-active', t.dataset.aba === id));
      pane.innerHTML = painel(id);
    };

    root.querySelector('.tabs').addEventListener('click', (e) => {
      const t = e.target.closest('[data-aba]');
      if (t) abrir(t.dataset.aba);
    });

    pane.addEventListener('input', (e) => {
      const r = e.target.closest('[data-range]');
      if (r) {
        setSetting(r.dataset.range, Number(r.value) / 100);
        r.nextElementSibling.textContent = `${r.value}%`;
      }
    });
    pane.addEventListener('change', (e) => {
      const r = e.target.closest('[data-range]');
      if (r) sfx('beep');
      const t = e.target.closest('[data-toggle]');
      if (t) { setSetting(t.dataset.toggle, t.checked); sfx('click'); }
      const s = e.target.closest('[data-select]');
      if (s) { setSetting(s.dataset.select, s.value); sfx('click'); }
    });
    pane.addEventListener('click', (e) => {
      if (e.target.closest('[data-testar]')) setTimeout(() => sfx('success'), 80);
      if (e.target.closest('[data-fullscreen]')) {
        const req = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
        Promise.resolve(req).catch(() => toast('Tela cheia indisponível neste navegador.', 'aviso')).finally(() => setTimeout(() => abrir('video'), 150));
      }
      if (e.target.closest('[data-reset]')) { resetSettings(); abrir('jogo'); toast('Configurações restauradas.'); }
      if (e.target.closest('[data-login]')) abrirLogin();
      if (e.target.closest('[data-conta]')) abrirConta();
      if (e.target.closest('[data-sair]')) sair().then(() => toast('Sessão encerrada.'));
    });

    const off = on('state', () => { if (aba === 'conta' || aba === 'sobre') abrir(aba); });
    return off;
  },
};
