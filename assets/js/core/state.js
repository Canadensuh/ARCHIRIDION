/**
 * Estado global do jogo.
 *  - online:  Supabase configurado e acessível
 *  - session: sessão de login do Supabase (ou null)
 *  - profile: linha de `profiles` do jogador logado (username, moedas, papel, personagem_slug)
 */
import { emit } from './events.js';

export const state = {
  online: false,
  session: null,
  profile: null,
};

export function setState(patch) {
  Object.assign(state, patch);
  emit('state', state);
}

export const isLogado = () => Boolean(state.session);
export const isMestre = () => ['mestre', 'admin'].includes(state.profile?.papel);
