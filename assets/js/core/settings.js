/** Configurações do jogador (salvas no navegador). */
import { store } from './dom.js';
import { emit } from './events.js';

const KEY = 'archiridion.settings.v1';

export const DEFAULTS = Object.freeze({
  volumeGeral: 0.8,
  volumeMusica: 0.5,   // música do Lobby
  volumeLoja: 0.5,     // música do Relicário (a loja da mesa)
  volumeEfeitos: 0.7,
  efeitosCRT: true,
  reduzirMovimento: false,
  velocidadeTexto: 'normal', // lenta | normal | rapida | instantanea
});

let atual = { ...DEFAULTS, ...store.get(KEY, {}) };

export const getSettings = () => atual;

export function setSetting(chave, valor) {
  atual = { ...atual, [chave]: valor };
  store.set(KEY, atual);
  applySettings();
  emit('settings', atual);
}

export function resetSettings() {
  atual = { ...DEFAULTS };
  store.set(KEY, atual);
  applySettings();
  emit('settings', atual);
}

export function applySettings() {
  const b = document.body;
  b.classList.toggle('fx-crt', atual.efeitosCRT);
  b.classList.toggle('reduce-motion', atual.reduzirMovimento);
}

export function reduzMovimento() {
  return atual.reduzirMovimento || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** ms por caractere no efeito de máquina de escrever */
export function msPorCaractere() {
  return { lenta: 45, normal: 22, rapida: 8, instantanea: 0 }[atual.velocidadeTexto] ?? 22;
}
