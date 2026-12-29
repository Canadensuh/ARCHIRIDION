/**
 * ARCHIRIDION — ponto de entrada.
 * Ordem: aplica configurações → liga UI/HUD → abre conexão (sem bloquear) → inicia o roteador.
 */
import { applySettings } from './core/settings.js';
import { bindGlobalUI } from './core/ui.js';
import { initRouter } from './core/router.js';
import { unlockAudio, playMusic } from './core/audio.js';
import { CONFIG } from './config.js';
import { bindHud } from './components/hud.js';
import { initAuth } from './services/auth.js';

applySettings();
bindGlobalUI();
window.BarraUpDown?.ligarPagina();   // barra de SOBE e DESCE da pagina inteira
bindHud();

// Primeiro gesto do usuário libera o áudio (política de autoplay) e começa a trilha do menu.
const primeiroGesto = () => {
  window.removeEventListener('pointerdown', primeiroGesto);
  window.removeEventListener('keydown', primeiroGesto);
  unlockAudio();
  playMusic(CONFIG.musica.menu);
};
window.addEventListener('pointerdown', primeiroGesto);
window.addEventListener('keydown', primeiroGesto);

// É um JOGO: sem arrastar imagens/links (fantasma do navegador) — o CSS já bloqueia a seleção de texto.
document.addEventListener('dragstart', (e) => {
  if (e.target instanceof Element && e.target.closest('img, a') && !e.target.closest('[draggable="true"]')) e.preventDefault();
});

initAuth().catch((err) => console.warn('[auth]', err));
initRouter();
