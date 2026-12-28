/**
 * Áudio do jogo.
 * Efeitos sonoros: SÓ arquivos enviados pelo dono do projeto (tabela SONS abaixo).
 * Os bipes sintetizados antigos foram removidos — nome sem arquivo = silêncio.
 * Música: CONFIG.musica.menu (assets/audio/menu.mp3).
 */
import { getSettings } from './settings.js';
import { on } from './events.js';
import { asset } from './assets.js';

/* nome do efeito → URL do arquivo (ex.: ASSET de audios/efeitos/...).
   Nomes usados pelo site: hover, click, back, open, error, success, coin,
   beep, key, static, heavy, unlock, dice, tape. Vazio = sem som. */
const SONS = {
  suporte: asset('audios/efeitos/dossie/dossie-entrada.wav'),   // tela inicial: suportes caindo
  painelDesce: asset('audios/efeitos/dossie/dossie-entrada.wav'),   // painel caindo (igual às HABILIDADES dos Contratos)
  painelSobe: asset('audios/efeitos/dossie/dossie-fechar.wav'),     // painel recolhendo
  start: asset('audios/efeitos/interface/start.mp3'),            // Start SFX: descer para o CONTRATO
  tap: asset('audios/efeitos/tabuleiro/tap-click.wav'),          // clique dos botões
  bloqueado: asset('audios/efeitos/clash-coin/coin-fail.wav'),   // botão BLOQUEADO (ainda sem função) — arquivo coin-fail
};
const cacheSom = {};   // um <audio> pré-carregado por som; cada toque usa uma cópia
for (const [nome, url] of Object.entries(SONS)) cacheSom[nome] = Object.assign(new Audio(url), { preload: 'auto' });

const volEfeitos = () => {
  const s = getSettings();
  return s.volumeGeral * s.volumeEfeitos;
};

export function sfx(nome) {
  const url = SONS[nome];
  if (!url || volEfeitos() <= 0) return;
  try {
    const base = cacheSom[nome] || (cacheSom[nome] = Object.assign(new Audio(url), { preload: 'auto' }));
    const a = base.cloneNode();
    a.volume = Math.min(1, volEfeitos());
    a.play().catch(() => {});
  } catch { /* áudio indisponível */ }
}

/** Chamado no primeiro gesto do usuário (política de autoplay dos navegadores). */
export function unlockAudio() {
  if (music && music.paused) music.play().catch(() => {});
}

/* ---------------- Música ---------------- */
let music = null;

function volMusica() {
  const s = getSettings();
  return s.volumeGeral * s.volumeMusica;
}

export function playMusic(src) {
  if (!src) return;
  if (music && music.dataset.src === src) {
    if (music.paused) music.play().catch(() => {});
    return;
  }
  stopMusic();
  music = new Audio(src);
  music.loop = true;
  music.dataset.src = src;
  music.volume = volMusica();
  music.addEventListener('error', () => { music = null; });
  music.play().catch(() => {});
}

export function stopMusic() {
  if (music) {
    music.pause();
    music = null;
  }
}

on('settings', () => {
  if (music) music.volume = volMusica();
});
