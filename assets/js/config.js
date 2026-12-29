/**
 * ARCHIRIDION — Configuração global
 * ------------------------------------------------------------
 * A Publishable key do Supabase é PÚBLICA por natureza e pode ficar no
 * repositório: a segurança vem das políticas RLS de `supabase/schema.sql`.
 * (A SECRET key NUNCA entra aqui — ela fica só no arquivo .env.)
 */
export const CONFIG = {
  versao: '0.1.0',

  supabase: {
    url: 'https://ujhucofazdruqrkvjfwo.supabase.co',
    anonKey: 'sb_publishable_SICcnyLJKXNXlIAivibW_g_11hbrC3R',
    sdk: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm',
  },

  // O que está ligado no site.
  //   contas: login, cadastro, moedas por jogador, compras, mesa online.
  //   (desligado até a etapa final — o site funciona como visitante)
  recursos: {
    contas: false,
  },

  // Bucket público do Supabase Storage com os assets (pasta assets-supabase/ do projeto).
  // Enviar/atualizar: python tools/enviar-assets.py
  assets: {
    url: 'https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets',
  },

  moeda: {
    nome: 'Moedas',
    sigla: 'M',
  },

  mesa: {
    id: 'principal',                 // canal da mesa compartilhada
    cena: 'Capítulo 1 — Origins',    // texto exibido no topo da mesa
  },

  // O Cofre de Edgar: a senha e a resposta ficam SÓ no servidor (função abrir_cofre).
  cofre: {
    digitos: 4,
    maxTentativas: 5,      // erros seguidos antes de travar (no navegador)
    bloqueioSegundos: 30,
  },

  musica: {
    menu: 'assets/audio/menu.mp3', // trilha do MAIN MENU (toca depois do primeiro clique/tecla)
  },

  // FAÇA PARTE: para onde vão as respostas (Google Apps Script → planilha do formulário antigo)
  inscricao: {
    url: 'https://script.google.com/macros/s/AKfycbyxF4suDCuvXnEiDYfSNh-EECb28yllYZLA-oicQuE2-d8fo0h19c91Wh2tUZl4tjixMw/exec',
  },

  links: {
    youtube: 'https://www.youtube.com/@ARCHIRIDION',
    discord: 'https://discord.gg/VJeNq2aDKq',
    // Widget do Discord no painel "CANAL" da tela inicial. Para ligar:
    // Discord → Configurações do Servidor → Widget → "Ativar widget do servidor" e mude para true.
    discordServidor: '963280082221269062',
    discordWidget: false,
    // Link EXATO do projeto "ARCHIRIDION O RPG" (data/exibicao/cenas.js), cor #270000.
    // Chat do Discord (StreamKit) que aparece DENTRO da TV (canto inferior direito da tela inicial).
    // Ele só abre pela PONTE local: rode tools/INICIAR-CHAT.bat (Discord aberto no PC) e abra o site
    // por localhost / 127.0.0.1 (Live Server). Vazio ou Discord fechado = tela SEM SINAL.
    chat: 'https://streamkit.discord.com/overlay/chat/963280082221269062/1347718360263295036?icon=true&online=true&logo=white&text_color=%23ffffff&text_size=14&text_outline_color=%23000000&text_outline_size=0&text_shadow_color=%23000000&text_shadow_size=0&bg_color=%23270000&bg_opacity=0.95&bg_shadow_color=%23000000&bg_shadow_size=0&invite_code=VJeNq2aDKq&limit_speaking=false&small_avatars=false&hide_names=false&fade_chat=0&streamer_avatar_first=false',
  },
};
