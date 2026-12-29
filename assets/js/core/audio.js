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
/* SALA DE CONTROLE e COFRE: ainda no Cloudinary; só baixam quando tocam pela primeira vez */
const nuvem = (arquivo) => `https://res.cloudinary.com/ddzhvrcai/video/upload/${arquivo}`;
const SONS_SOB_DEMANDA = {
  tvLiga: nuvem('v1772411884/UI_TV_On_fgywg1.wav'),              // mouse em cima de uma câmera
  cameraAbre: nuvem('v1772411650/Theater_o6jmti.mp3'),           // câmera em tela cheia
  cameraFecha: nuvem('v1782684596/Cam_Exit_rqyqku.ogg'),         // volta para a grade
  cameraClique: nuvem('v1782684889/Camera_Som_fmu8s7.ogg'),      // de vez em quando
  suspense: nuvem('v1782684831/Supense_kenl1h.mp3'),             // a cada minuto com a sala aberta
  cadeado: nuvem('v1772411531/004_BattleUI_ClickMenuButton_a_v1_h3ined.wav'),   // cadeado do Cofre
};
const cacheSom = {};   // um <audio> pré-carregado por som; cada toque usa uma cópia
for (const [nome, url] of Object.entries(SONS)) cacheSom[nome] = Object.assign(new Audio(url), { preload: 'auto' });

const volEfeitos = () => {
  const s = getSettings();
  return s.volumeGeral * s.volumeEfeitos;
};

/** Toca um efeito. Devolve o <audio> (para poder parar) ou null. */
export function sfx(nome) {
  const url = SONS[nome] || SONS_SOB_DEMANDA[nome];
  if (!url || volEfeitos() <= 0) return null;
  try {
    const base = cacheSom[nome] || (cacheSom[nome] = Object.assign(new Audio(url), { preload: 'auto' }));
    const a = base.cloneNode();
    a.volume = Math.min(1, volEfeitos());
    a.play().catch(() => {});
    return a;
  } catch { return null; /* áudio indisponível */ }
}

/** Chamado no primeiro gesto do usuário (política de autoplay dos navegadores). */
export function unlockAudio() {
  if (music && music.paused && !naMesa) music.play().catch(() => {});
}

/* ---------------- Música ---------------- */
let music = null;
/* TRAVA DA MESA: enquanto a mesa está aberta a música do Lobby NÃO toca de jeito nenhum
   (nem pelo primeiro clique, nem por playMusic, nem por mexer no volume). */
let naMesa = false;
let fade = null;   // { timer } do fade em andamento

function volMusica() {
  const s = getSettings();
  return s.volumeGeral * s.volumeMusica;
}

/** Leva o volume da música até alvo() em ms; no fim chama fim(). alvo é função: segue o slider durante o fade. */
function fadeMusica(alvo, ms, fim) {
  clearInterval(fade?.timer);
  const a = music;
  if (!a) return;
  const passo = 30;
  const inicio = a.volume;
  const t0 = performance.now();
  fade = {
    timer: setInterval(() => {
      if (a !== music) { clearInterval(fade.timer); fade = null; return; }
      const p = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, inicio + (alvo() - inicio) * p));
      if (p >= 1) { clearInterval(fade.timer); fade = null; fim?.(); }
    }, passo),
  };
}

export function playMusic(src) {
  if (!src) return;
  if (music && music.dataset.src === src) {
    if (music.paused && !naMesa) music.play().catch(() => {});
    return;
  }
  stopMusic();
  music = new Audio(src);
  music.loop = true;
  music.dataset.src = src;
  music.volume = volMusica();
  music.addEventListener('error', () => { music = null; });
  if (!naMesa) music.play().catch(() => {});   // na mesa: fica pronta, mas só toca quando voltar ao Lobby
}

export function stopMusic() {
  clearInterval(fade?.timer);
  fade = null;
  if (music) {
    music.pause();
    music = null;
  }
}

/** A MESA tem o próprio som: ao descer, a música do Lobby some num FADE OUT e pausa (e fica travada);
    ao subir, volta de onde parou subindo o volume aos poucos. */
export function pausarMusica(pausar, ms = 1000) {
  naMesa = pausar;
  if (!music) return;
  if (pausar) {
    if (music.paused) return;
    fadeMusica(() => 0, ms, () => { if (naMesa) music?.pause(); });
  } else {
    if (music.paused) music.volume = 0;
    music.play().catch(() => {});
    fadeMusica(volMusica, 800);
  }
}

on('settings', () => {
  if (music && !fade && !naMesa) music.volume = volMusica();   // durante um fade, o próprio fade segue o slider
});
