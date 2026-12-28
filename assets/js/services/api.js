/**
 * Operações de jogo. Todas funcionam em modo offline com fallback local
 * quando faz sentido, e passam pelo Supabase quando há conexão + login.
 * Regras sensíveis (saldo, dados, senha do cofre) rodam no servidor via RPC.
 */
import { getClient, traduzErro } from './supabase.js';
import { loadJSON } from './data.js';
import { state } from '../core/state.js';
import { refreshProfile } from './auth.js';
import { CONFIG } from '../config.js';
import { randInt } from '../core/dom.js';

/* ============ MERCADO NEGRO ============ */

export async function listarItens() {
  const sb = await getClient();
  if (sb) {
    const { data, error } = await sb.from('itens_loja').select('*').order('ordem').order('preco');
    if (!error && data?.length) return { itens: data, fonte: 'servidor' };
    if (error) console.warn('[loja]', error);
  }
  const json = await loadJSON('mercado');
  return { itens: json.itens, fonte: 'local' };
}

export async function comprarItem(itemId, quantidade = 1) {
  const sb = await getClient();
  if (!sb) throw new Error('O Mercado Negro está fechado (modo offline).');
  if (!state.session) throw new Error('Faça login para negociar.');
  const { data, error } = await sb.rpc('comprar_item', { p_item_id: itemId, p_quantidade: quantidade });
  if (error) throw traduzErro(error);
  await refreshProfile();
  return data; // novo saldo
}

export async function meuInventario() {
  const sb = await getClient();
  if (!sb || !state.session) return [];
  const { data, error } = await sb
    .from('inventario')
    .select('quantidade, item:itens_loja(id, nome, categoria, raridade)')
    .eq('user_id', state.session.user.id);
  if (error) throw traduzErro(error);
  return data || [];
}

/* ============ MESA / DADOS ============ */

export const mesaOnline = () => Boolean(state.online && state.session);

export async function rolarDados({ quantidade, lados, modificador = 0, personagem = null, rotulo = null }) {
  const sb = await getClient();
  if (sb && state.session) {
    const { data, error } = await sb.rpc('rolar_dados', {
      p_mesa: CONFIG.mesa.id,
      p_quantidade: quantidade,
      p_lados: lados,
      p_modificador: modificador,
      p_personagem: personagem,
      p_rotulo: rotulo,
    });
    if (error) throw traduzErro(error);
    return data;
  }
  const resultados = Array.from({ length: quantidade }, () => 1 + randInt(lados));
  return {
    id: `local-${Date.now()}-${randInt(1e6)}`,
    autor: state.profile?.username || 'Você',
    personagem_slug: personagem,
    rotulo,
    quantidade,
    lados,
    modificador,
    resultados,
    total: resultados.reduce((a, b) => a + b, 0) + modificador,
    criado_em: new Date().toISOString(),
  };
}

export async function ultimasRolagens(limite = 30) {
  const sb = await getClient();
  if (!sb || !state.session) return [];
  const { data, error } = await sb
    .from('rolagens')
    .select('*')
    .eq('mesa', CONFIG.mesa.id)
    .order('criado_em', { ascending: false })
    .limit(limite);
  if (error) {
    console.warn('[mesa]', error);
    return [];
  }
  return data.reverse();
}

/** Escuta novas rolagens em tempo real. Retorna função para parar. */
export async function ouvirRolagens(callback) {
  const sb = await getClient();
  if (!sb || !state.session) return () => {};
  const canal = sb
    .channel(`mesa-${CONFIG.mesa.id}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'rolagens', filter: `mesa=eq.${CONFIG.mesa.id}` },
      (payload) => callback(payload.new),
    )
    .subscribe();
  return () => sb.removeChannel(canal);
}

/* ============ FAÇA PARTE ============ */

export async function enviarInscricao(dados) {
  const sb = await getClient();
  if (!sb) throw new Error('Inscrições indisponíveis no momento (servidor offline).');
  const { error } = await sb.from('inscricoes').insert(dados);
  if (error) throw traduzErro(error);
}

/* ============ O COFRE DE EDGAR ============ */

/**
 * A senha é conferida SÓ no servidor (RPC abrir_cofre) — o site nunca a conhece.
 * @returns {Promise<{ok:boolean, aberto?:boolean, mensagem?:string, conteudo?:string}>}
 *   ok=false → senha errada · ok=true & aberto=false → senha certa, mas o cofre não abre
 */
export async function tentarCofre(senha) {
  const sb = await getClient();
  if (!sb) throw new Error('O cofre está sem sinal (servidor offline).');
  const { data, error } = await sb.rpc('abrir_cofre', { p_senha: senha });
  if (error) throw traduzErro(error);
  return data;
}
