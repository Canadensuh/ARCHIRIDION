/** Login, cadastro e perfil do jogador. */
import { getClient, isConfigured, traduzErro } from './supabase.js';
import { state, setState, isMestre } from '../core/state.js';
import { CONFIG } from '../config.js';

/** Contas (login/cadastro/moedas por jogador) ligadas em CONFIG.recursos.contas. */
export const contasAtivas = () => CONFIG.recursos?.contas !== false;

export async function initAuth() {
  if (!isConfigured()) {
    setState({ online: false });
    return;
  }
  const sb = await getClient();
  if (!sb) {
    setState({ online: false });
    return;
  }
  setState({ online: true });
  if (!contasAtivas()) return; // servidor ligado, mas sem login por enquanto

  const { data } = await sb.auth.getSession();
  await aplicarSessao(data.session);

  sb.auth.onAuthStateChange((evento, session) => {
    if (evento === 'INITIAL_SESSION') return;
    // setTimeout evita deadlock ao chamar o Supabase dentro do callback
    setTimeout(() => aplicarSessao(session), 0);
  });
}

async function aplicarSessao(session) {
  setState({ session: session || null });
  if (session) await refreshProfile();
  else setState({ profile: null });
}

export async function refreshProfile() {
  const sb = await getClient();
  const uid = state.session?.user?.id;
  if (!sb || !uid) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
  if (error) console.warn('[auth] perfil', error);
  setState({ profile: data || null });
  return data;
}

export async function entrar(email, senha) {
  const sb = await getClient();
  if (!sb) throw new Error('Servidor indisponível (modo offline).');
  const { error } = await sb.auth.signInWithPassword({ email, password: senha });
  if (error) throw traduzErro(error);
}

/** @returns {Promise<boolean>} true se precisa confirmar o e-mail */
export async function cadastrar(email, senha, username) {
  const sb = await getClient();
  if (!sb) throw new Error('Servidor indisponível (modo offline).');
  const { data, error } = await sb.auth.signUp({
    email,
    password: senha,
    options: {
      data: { username },
      emailRedirectTo: location.origin + location.pathname,
    },
  });
  if (error) throw traduzErro(error);
  return !data.session;
}

export async function sair() {
  const sb = await getClient();
  await sb?.auth.signOut();
  setState({ session: null, profile: null });
}

export async function atualizarUsername(username) {
  const sb = await getClient();
  const uid = state.session?.user?.id;
  if (!sb || !uid) throw new Error('Faça login.');
  const { error } = await sb.from('profiles').update({ username }).eq('id', uid);
  if (error) throw traduzErro(error);
  await refreshProfile();
}

/**
 * Regras de acesso à mesa:
 *  - Mestre/Admin: joga com qualquer personagem
 *  - Jogador com contrato vinculado: só com o seu personagem
 *  - Visitante ou jogador sem contrato: modo demonstração
 */
export function acessoPersonagem(slug) {
  if (isMestre()) return { livre: true, modo: 'mestre' };
  const meu = state.profile?.personagem_slug;
  if (meu) return meu === slug ? { livre: true, modo: 'contrato' } : { livre: false, modo: 'ocupado' };
  return { livre: true, modo: 'demo' };
}
