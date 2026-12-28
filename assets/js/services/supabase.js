/** Cliente Supabase carregado sob demanda (só se estiver configurado). */
import { CONFIG } from '../config.js';

let clientPromise = null;

export function isConfigured() {
  const { url, anonKey } = CONFIG.supabase;
  return Boolean(url && anonKey);
}

/** @returns {Promise<import('@supabase/supabase-js').SupabaseClient|null>} */
export function getClient() {
  if (!isConfigured()) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import(CONFIG.supabase.sdk)
      .then(({ createClient }) =>
        createClient(CONFIG.supabase.url, CONFIG.supabase.anonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        }))
      .catch((err) => {
        console.warn('[supabase] falha ao carregar o SDK — modo offline.', err);
        clientPromise = null;
        return null;
      });
  }
  return clientPromise;
}

/** Converte erros do Supabase/Postgres em mensagens para o jogador. */
export function traduzErro(err) {
  const msg = err?.message || String(err || 'Erro desconhecido');
  const mapa = [
    [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
    [/user already registered/i, 'Este e-mail já possui uma conta.'],
    [/email not confirmed/i, 'Confirme seu e-mail antes de entrar (verifique a caixa de entrada).'],
    [/password should be at least/i, 'A senha precisa ter pelo menos 6 caracteres.'],
    [/rate limit|too many requests/i, 'Muitas tentativas. Aguarde um pouco e tente novamente.'],
    [/failed to fetch|network/i, 'Sem conexão com o servidor.'],
    [/duplicate key.*username|profiles_username/i, 'Esse nome de jogador já está em uso.'],
  ];
  for (const [re, texto] of mapa) if (re.test(msg)) return new Error(texto);
  return new Error(msg);
}
