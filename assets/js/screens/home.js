/**
 * TELA INICIAL — adaptação do MAIN MENU da Tela de Exibição do ARCHIRIDION.
 *
 * Palco de 1920×1080 escalado para caber na janela (igual à Exibição).
 * Em celular na vertical, as peças se empilham (classe .is-retrato).
 * Posições/tamanhos copiados da cena MAIN MENU do OBS (data/exibicao/cenas.js).
 * Imagens: bucket `assets` do Supabase (core/assets.js → ASSET).
 *
 *  ┌ versão                      LOGO                       PERFIL (conta + moedas) ┐
 *  │ SUPORTE MAC                                            [sala][cofre][…][⚙]    │
 *  │ ├─ JOGAR            (o MAC segura o 1º botão)           NEWS (quadro + ganchos) │
 *  │ ├─ CONTRATOS        ┐                                                           │
 *  │ ├─ MERCADO NEGRO    │ 4 × SUPORTE FEM, um segurando o outro                     │
 *  │ ├─ TEATRO           │                                                           │
 *  │ └─ FAÇA PARTE       ┘                                                           │
 *  └ MapleProjectSeries (gancho)                               CANAL (Discord/YouTube)┘
 */
import { ASSET, asset, precarregar } from '../core/assets.js';
import { loadJSON } from '../services/data.js';
import { esc, fmtNum } from '../core/dom.js';
import { state } from '../core/state.js';
import { on } from '../core/events.js';
import { hasModal } from '../core/ui.js';
import { sfx } from '../core/audio.js';
import { getSettings, setSetting, reduzMovimento } from '../core/settings.js';
import { CONFIG } from '../config.js';
import { currentPath, go } from '../core/router.js';
import { criarAndarMesa } from '../components/andar-mesa.js';
import { carregarRecados } from '../components/recados.js';
import { htmlSala, htmlCheia, ligarSala } from '../components/sala-controle.js';
import { htmlCofre, ligarCofre } from '../components/cofre-edgar.js';
import { carregarModos, modoDoCaminho, nomeDoModo, htmlJogar, ligarJogar } from '../components/area-jogar.js';
import { htmlFacaParte, ligarFacaParte } from '../components/faca-parte.js';

const MENU = [
  // sem `go` = DESLIGADO (preto e branco, não clica): a tela ainda não foi feita
  { label: 'Jogar', destaque: true, go: '/jogar' },
  { label: 'Contrato', go: '/contratos' },
  { label: 'Extração' },
  { label: 'Teatro' },
  { label: 'Faça Parte', go: '/faca-parte' },
];

// Botões da OptionsTable (canto superior direito). 'acao' = a vista que desce no painel (a Loja abre dentro da ficha, na mesa).
const ICONES = [
  { icone: 'monitor', dica: 'Sala de Controle', acao: 'sala' },
  { icone: 'vault', dica: 'Cofre de Edgar', acao: 'cofre' },
  { icone: 'megafone', dica: 'Anúncios', acao: 'anuncios' },
  { icone: 'envelope', dica: 'Mensagens', acao: 'mensagens' },
  { icone: 'box', dica: 'Loja', acao: 'loja' },
  { icone: 'config', dica: 'Configurações', acao: 'lista' },   // Configurações
];

// Personagem logado (por enquanto fixo: as contas ainda estão desligadas)
// Opções do painel de CONFIGURAÇÕES (Áudio abre os volumes; Retornar recolhe o painel)
const OPCOES_CONFIG = [
  { id: 'audio', icone: 'audio', label: 'Áudio' },
  { id: 'atalhos', icone: 'teclado', label: 'Atalhos do Teclado' },
  { id: 'resgate', icone: 'ticket', label: 'Código de Resgate' },
  { id: 'retornar', icone: 'seta', label: 'Retornar' },
  { id: 'lobby', icone: 'casa', label: 'Voltar para o Lobby' },   // só aparece na MESA
];

// ícones PREENCHIDOS (pretos) das opções de configurações
const ICONE_CHEIO = {
  config: 'M14 2.6a1.6 1.6 0 0 0-1.6-1.6h-.8A1.6 1.6 0 0 0 10 2.6v.5a1.6 1.6 0 0 1-1 1.5 1.6 1.6 0 0 1-1.8-.3l-.4-.4a1.6 1.6 0 0 0-2.2 0l-.6.6a1.6 1.6 0 0 0 0 2.2l.4.4a1.6 1.6 0 0 1 .3 1.8A1.6 1.6 0 0 1 3.1 10h-.5A1.6 1.6 0 0 0 1 11.6v.8A1.6 1.6 0 0 0 2.6 14h.5a1.6 1.6 0 0 1 1.5 1 1.6 1.6 0 0 1-.3 1.8l-.4.4a1.6 1.6 0 0 0 0 2.2l.6.6a1.6 1.6 0 0 0 2.2 0l.4-.4a1.6 1.6 0 0 1 1.8-.3 1.6 1.6 0 0 1 1 1.5v.5A1.6 1.6 0 0 0 11.6 23h.8a1.6 1.6 0 0 0 1.6-1.6v-.5a1.6 1.6 0 0 1 1-1.5 1.6 1.6 0 0 1 1.8.3l.4.4a1.6 1.6 0 0 0 2.2 0l.6-.6a1.6 1.6 0 0 0 0-2.2l-.4-.4a1.6 1.6 0 0 1-.3-1.8 1.6 1.6 0 0 1 1.5-1h.5a1.6 1.6 0 0 0 1.6-1.6v-.8a1.6 1.6 0 0 0-1.6-1.6h-.5a1.6 1.6 0 0 1-1.5-1 1.6 1.6 0 0 1 .3-1.8l.4-.4a1.6 1.6 0 0 0 0-2.2l-.6-.6a1.6 1.6 0 0 0-2.2 0l-.4.4a1.6 1.6 0 0 1-1.8.3 1.6 1.6 0 0 1-1-1.5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',
  teclado: 'M3.5 5h17A1.5 1.5 0 0 1 22 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 17.5v-11A1.5 1.5 0 0 1 3.5 5zM5 8v2h2V8zm3.7 0v2h2V8zm3.6 0v2h2V8zm3.7 0v2h2V8zM5 11.5v2h2v-2zm3.7 0v2h2v-2zm3.6 0v2h2v-2zm3.7 0v2h2v-2zM7 15v1.6h10V15z',
  ticket: 'M4 5.5h16a1 1 0 0 1 1 1V10a2 2 0 0 0 0 4v3.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V14a2 2 0 0 0 0-4V6.5a1 1 0 0 1 1-1zM13.9 7v2.2h1.4V7zm0 3.9v2.2h1.4v-2.2zm0 3.9V17h1.4v-2.2z',
  seta: 'M10.5 4.5 2.5 12l8 7.5V15H21.5V9H10.5z',
  casa: 'M12 3 2.5 11.5H5V21h5.5v-6h3v6H19v-9.5h2.5z',
  audio: 'M2.5 8.5h4.2L12 4v16l-5.3-4.5H2.5zM15 8.3a5 5 0 0 1 0 7.4l-1.4-1.4a3 3 0 0 0 0-4.6zM17.8 5.4a9 9 0 0 1 0 13.2l-1.4-1.4a7 7 0 0 0 0-10.4z',
};

// o nome que aparece na placa (OptionsTitle) em cada vista do painel
const TITULO_CONFIG = {
  lista: 'Configurações', audio: 'Áudio', atalhos: 'Atalhos', resgate: 'Resgate',
  mensagens: 'Mensagens', anuncios: 'Anúncios', sala: 'Sala de Controle', cofre: 'O Cofre de Edgar',
};

// ATALHOS: um item por atalho (ícone + como se faz + o que faz). Para criar outro, é só somar uma linha aqui.
const ICONE_SCROLL = `<svg class="mm-atalho-ico" viewBox="0 0 48 72" aria-hidden="true">
  <rect x="9" y="3" width="30" height="46" rx="15" fill="none" stroke="currentColor" stroke-width="5"/>
  <rect class="roda" x="21" y="12" width="6" height="13" rx="3" fill="currentColor"/>
  <path d="M13 56h22L24 69z" fill="currentColor"/></svg>`;
const ICONE_ESC = `<svg class="mm-atalho-ico" viewBox="0 0 48 48" aria-hidden="true">
  <rect x="3" y="3" width="42" height="42" rx="7" fill="none" stroke="currentColor" stroke-width="4"/>
  <text x="24" y="31" text-anchor="middle" font-size="20" letter-spacing="1" fill="currentColor">ESC</text></svg>`;
const ICONE_ENTER = `<svg class="mm-atalho-ico" viewBox="0 0 48 48" aria-hidden="true">
  <rect x="3" y="3" width="42" height="42" rx="7" fill="none" stroke="currentColor" stroke-width="4"/>
  <path d="M34 14v12H17v-7L7 28.500l10 9.500v-7h22V14z" fill="currentColor"/></svg>`;
const ATALHOS = [
  { icone: ICONE_SCROLL, tecla: 'Scroll do mouse para baixo', faz: 'Na mesa, mostra as Habilidades e os Testes' },
  { icone: ICONE_ESC, tecla: 'Tecla ESC', faz: 'Na mesa, abre as Configurações' },
  { icone: ICONE_ENTER, tecla: 'Tecla ENTER', faz: 'Confirma. Depois do ESC, volta ao Lobby' },
];

// CÓDIGO DE RESGATE: 6 números. Ainda não existe nenhum código, então todos dão "não reconhecido".
const TAM_CODIGO = 6;
const resgatarCodigo = (codigo) => false;   // true = código aceito

// volumes da opção ÁUDIO (salvos no navegador; a música do Lobby muda na hora)
const VOLUMES = [
  { chave: 'volumeGeral', label: 'Volume Geral' },
  { chave: 'volumeMusica', label: 'Música do Lobby' },
  { chave: 'volumeLoja', label: 'Música do Relicário' },
  { chave: 'volumeEfeitos', label: 'Efeitos Sonoros' },
];
const iconeCheio = (nome) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${ICONE_CHEIO[nome]}"/></svg>`;

// CONTRATO (andar de baixo): os 10 crachás em cima do SelectCharacterPanel (5 em cima, 5 embaixo),
// no modelo antigo (Select.html): silhueta escura; clicar ACENDE o crachá e abre a mesa; bloqueado = cadeado.
const CARTA_NOVA = (n) => asset(`tela-inicial/contrato/cartas/${n}.webp`);
const CARTAS = [
  { id: 'kaio', ficha: 'kaio-thauan', nome: 'KAIO', sobrenome: 'THAUAN', numero: '#68', carta: 'mesa/imagens/cartas/kaio.webp' },
  { id: 'edward', ficha: 'edward-elias', nome: 'EDWARD', sobrenome: 'ELIAS', numero: '#29', carta: 'mesa/imagens/cartas/edward.webp' },
  { id: 'chiharu', ficha: 'chiharu-doragon', nome: 'CHIHARU', sobrenome: 'DORAGON', numero: '#70', carta: 'mesa/imagens/cartas/chiharu.webp' },
  { id: 'edgar', ficha: 'edgar-vane', nome: 'EDGAR', sobrenome: 'VANE', numero: '#30', carta: 'mesa/imagens/cartas/edgar.webp' },
  { id: 'kallias', ficha: 'kallias-kristallos', nome: 'KALLIAS', sobrenome: 'KRISTALLOS', numero: '#05', carta: 'mesa/imagens/cartas/kallias.webp' },
  { id: 'phillipe', nome: 'PHILLIPE', sobrenome: 'MOSBY', numero: '#43', carta: CARTA_NOVA('phillipe'), bloqueado: true },
  { id: 'draken', nome: 'DRAKEN', sobrenome: 'KRYPH', numero: '#38', carta: CARTA_NOVA('draken'), bloqueado: true },
  { id: 'joey', nome: 'JOEY', sobrenome: 'LOPES', numero: '#44', carta: CARTA_NOVA('joey'), bloqueado: true },
  { id: 'jennie', nome: 'JENNIE', sobrenome: 'ASHVEIL', numero: '#57', carta: CARTA_NOVA('jennie'), bloqueado: true },
  { id: 'hyunjin', nome: 'HYUNJIN', sobrenome: 'HYEON', numero: '#24', carta: CARTA_NOVA('hyunjin'), bloqueado: true },
];
/* /mesa/<ficha> → a carta do personagem (o andar embaixo do CONTRATO) */
const cartaDaMesa = (path = currentPath()) => {
  const slug = path.match(/^\/mesa\/([^/]+)\/?$/)?.[1];
  return slug ? CARTAS.find((c) => c.ficha === slug) || null : null;
};
const ehMesa = (path = currentPath()) => path.startsWith('/mesa/');
const ehContrato = (path = currentPath()) => path === '/contratos' || ehMesa(path);   // na MESA, o CONTRATO é o andar logo acima
const ehJogar = (path = currentPath()) => /^\/jogar(\/|$)/.test(path);
const ehFaca = (path = currentPath()) => path === '/faca-parte';
/* classe da .mm para cada lugar: a câmera (CSS) vai até ele */
const lugares = (path = currentPath()) => ({ 'no-contrato': ehContrato(path), 'no-jogar': ehJogar(path), 'no-faca': ehFaca(path) });
const tituloDe = (path = currentPath()) => {
  const c = cartaDaMesa(path);
  if (c) return `${c.nome} ${c.sobrenome}`;
  if (ehJogar(path)) return nomeDoModo(modoDoCaminho(path)) || 'Jogar';
  if (ehFaca(path)) return 'Faça Parte';
  return ehContrato(path) ? 'Contrato' : '';
};
let trocarAndar = null;   // ligados no mount
let trocarMesa = null;
let configAbertaFn = () => false;

const LOGADO = { nome: 'Sr. Shiranui', foto: () => ASSET.perfil.srShiranui, lunacy: 100 };

/* SINAL (5 barrinhas): todas verdes com conexão boa; menos barras conforme a internet piora. */
function barrasDeSinal() {
  if (!navigator.onLine) return 0;
  const rtt = navigator.connection?.rtt;
  if (rtt == null || rtt === 0) return 5;
  if (rtt <= 150) return 5;
  if (rtt <= 300) return 4;
  if (rtt <= 600) return 3;
  if (rtt <= 1200) return 2;
  return 1;
}
function pintarSinal(el) {
  if (!el) return;
  const n = barrasDeSinal();
  el.querySelectorAll('i').forEach((b, k) => b.classList.toggle('on', k < n));
}

const SEG_SLIDE = 8000;

// Corrente de suportes: 4 SUPORTE FEM (de baixo para cima) + SUPORTE MAC por cima de todos.
// Valores da cena do OBS: FEM em x=186.6, y=266.91 + 130.32·n.
const FEMS = [3, 2, 1, 0].map((n) => 266.91 + 130.32 * n);

let noticias = [];
let recados = { mensagens: '', anuncios: '' };   // HTML das vistas Mensagens e Anúncios
let suportesJaCairam = false;   // a queda dos suportes só acontece quando o jogo abre

/* QUEDA da corrente de suportes (abertura): o SUPORTE MAC, os 4 SUPORTES FEM e os 5 botões
   descem TODOS JUNTOS, grudados, como uma peça só (mesma duração e atraso para todos). */
const QUEDA = { dur: 0.75, atraso: 0.1 };
const estiloQueda = () => `--dur:${QUEDA.dur}s;--atraso:${QUEDA.atraso}s`;

const midia = (n) => {
  if (n.imagem) return `<img src="${esc(n.imagem)}" alt="" loading="lazy">`;
  // vídeo (arquivo no Supabase): a miniatura do YouTube fica por baixo e o vídeo roda mudo, em loop, enquanto o slide está na tela
  if (n.video) return `${n.youtube ? `<img src="https://i.ytimg.com/vi/${esc(n.youtube)}/hqdefault.jpg" alt="" loading="lazy">` : ''}<video class="mm-video" data-video="${esc(asset(n.video))}" data-inicio="${Number(n.inicio) || 0}" muted loop playsinline preload="none" aria-hidden="true"></video>`;
  if (n.youtube) return `<img src="https://i.ytimg.com/vi/${esc(n.youtube)}/hqdefault.jpg" alt="" loading="lazy">`;
  return '<div class="mm-slide-vazio" aria-hidden="true">◈</div>';
};

function perfil() {
  const p = state.session ? state.profile : null;
  const nome = p?.username || LOGADO.nome;
  const lunacy = fmtNum(p ? (p.moedas ?? 0) : LOGADO.lunacy);
  return `
    <img class="mm-perfil-gancho mm-perfil-gancho-1" src="${ASSET.gancho}" alt="" aria-hidden="true" draggable="false">
    <img class="mm-perfil-gancho mm-perfil-gancho-2" src="${ASSET.gancho}" alt="" aria-hidden="true" draggable="false">
    <img class="mm-perfil-placa" src="${ASSET.perfil.placa}" alt="" aria-hidden="true" draggable="false">
    <img class="mm-perfil-foto" src="${LOGADO.foto()}" alt="${esc(nome)}" draggable="false">
    <img class="mm-perfil-online" src="${ASSET.perfil.online}" alt="" aria-hidden="true" draggable="false">
    <span class="mm-perfil-dados"><span class="mm-nome">${esc(nome)}</span></span>
    <span class="mm-sinal" data-sinal aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    <span class="mm-lunacy"><img src="${ASSET.perfil.lunacy}" alt="Lunacy" draggable="false"><b>${esc(lunacy)}</b></span>`;
}

/* Clicar num anúncio do NEWS vai DIRETO para o link (sem janela). 'link' no news.json, ou o vídeo no YouTube.
   Sem link (ex.: Intervallo II) = clicar não faz nada. */
const linkDe = (n) => n.link || (n.youtube ? `https://www.youtube.com/watch?v=${n.youtube}` : '');
function abrirLink(id) {
  const url = linkDe(noticias.find((x) => x.id === id) || {});
  if (!url) return;
  sfx('tap');
  window.open(url, '_blank', 'noopener');
}

/* CHAT (StreamKit) por baixo da moldura da TV. O StreamKit não abre dentro de outro site
   e conversa com o Discord aberto no PC. Dois jeitos de liberar (os mesmos do projeto
   "ARCHIRIDION O RPG"):
     1. EXTENSÃO (tools/extensao-chrome): tira a trava do StreamKit → abre o endereço original.
        Ela marca a página com data-chat-liberado (funciona no Live Server e no site publicado).
     2. PONTE (tools/INICIAR-CHAT.bat → porta 8772): com o site no localhost/127.0.0.1,
        o StreamKit passa por http://<mesmo host>:8772/... .
   Sem nenhum dos dois (ou com o Discord fechado) a TV mostra SEM SINAL — nunca a página de erro do navegador. */
const PONTE_CHAT = 8772;
const ALLOW_CHAT = 'autoplay; local-network-access; local-network; loopback-network';

async function enderecoDoChat(url) {
  if (!url) return '';
  let u;
  try { u = new URL(url); } catch { return ''; }
  if (u.hostname !== 'streamkit.discord.com') return url;               // outro chat (que aceite iframe)
  if (document.documentElement.hasAttribute('data-chat-liberado')) return url;   // extensão instalada
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {           // ponte ligada?
    const ponte = `http://${location.hostname}:${PONTE_CHAT}`;
    try {
      await fetch(ponte + '/', { mode: 'no-cors', cache: 'no-store' });
      return ponte + u.pathname + u.search + u.hash;
    } catch { /* ponte desligada */ }
  }
  return '';
}

/* DISCORD ABERTO? O aplicativo do Discord abre uma porta local (a primeira livre de 6463 a 6472) e é com
   ela que o StreamKit conversa. Porta que responde = Discord aberto; nenhuma = SEM SINAL. */
const PORTAS_DISCORD = Array.from({ length: 10 }, (_, k) => 6463 + k);
let portaDiscord = 0;   // a última que respondeu
const portaResponde = async (porta) => {
  await fetch(`http://127.0.0.1:${porta}/`, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(4000) });
  return porta;
};
async function discordAberto() {
  try {
    portaDiscord = await Promise.any((portaDiscord ? [portaDiscord] : PORTAS_DISCORD).map(portaResponde));
    return true;
  } catch {
    portaDiscord = 0;
    return false;
  }
}

/** Endereço do chat se ele PODE funcionar agora (internet + extensão/ponte + Discord aberto); senão ''. */
async function chatDisponivel() {
  if (!navigator.onLine) return '';
  const url = await enderecoDoChat(CONFIG.links.chat);
  if (!url) return '';
  const usaDiscord = new URL(CONFIG.links.chat).hostname === 'streamkit.discord.com';
  return !usaDiscord || await discordAberto() ? url : '';
}

/** Chat na TV: confere de tempos em tempos se o Discord está aberto.
 *  Aberto = chat; fechado (ou computador sem Discord) = a tela SEM SINAL que já está no painel. Troca sozinho.
 *  O painel CANAL inteiro (chat + moldura TV Overlay + Microfone, nessa ordem de baixo para cima)
 *  passa para uma camada PRÓPRIA por cima do efeito de TV antiga (.fx-overlay, z 90) — o efeito
 *  continua igual no resto da tela. A camada segue posição/escala/opacidade do painel a cada quadro.
 *  Devolve a função que desliga. */
const CONFERIR_CHAT = 10000;
function ligarChat(tela) {
  if (!tela) return () => {};
  const canal = tela.closest('.mm-canal');
  let vivo = true;
  let camada = null;
  let raf = 0;
  let timer = 0;
  let falhas = 0;

  const desligar = () => {
    cancelAnimationFrame(raf);
    camada?.remove();
    camada = null;
    canal.classList.remove('is-flutuando');
  };

  const ligar = (url) => {
    const minha = document.createElement('div');
    camada = minha;
    minha.className = 'mm-chat-camada';
    minha.style.visibility = 'hidden';   // só aparece quando o chat carregar (até lá fica o SEM SINAL)
    minha.innerHTML = `
      <div class="mm-canal-espelho">
        <div class="mm-canal-tela"></div>
        <img class="mm-canal-tv" src="${ASSET.tvOverlay}" alt="" aria-hidden="true" draggable="false">
        <img class="mm-canal-mic" src="${ASSET.microfone}" alt="" aria-hidden="true" draggable="false">
      </div>`;
    const f = document.createElement('iframe');
    f.className = 'mm-canal-chat';
    f.title = 'Chat';
    f.src = url;
    f.setAttribute('allowtransparency', 'true');
    f.allow = ALLOW_CHAT;
    f.addEventListener('load', () => {
      if (camada !== minha) return;
      minha.style.visibility = '';
      canal.classList.add('is-flutuando');   // o painel original fica invisível (só guarda o lugar)
    });
    const espelho = minha.querySelector('.mm-canal-espelho');
    minha.querySelector('.mm-canal-tela').appendChild(f);
    (document.getElementById('app') || document.body).appendChild(minha);
    let ultimo = '';
    const seguir = () => {
      if (camada !== minha) return;
      const r = canal.getBoundingClientRect();
      const w = canal.offsetWidth, hh = canal.offsetHeight;
      const s = w ? r.width / w : 1;   // escala do palco
      const op = hasModal() || document.querySelector('.mm-config.aberto.is-grande, .mm.no-faca') ? 0 : getComputedStyle(canal).opacity;
      const chave = [r.left, r.top, s, w, hh, op].map((v) => Math.round(v * 1000)).join(',');
      if (chave !== ultimo) {
        ultimo = chave;
        Object.assign(minha.style, { left: r.left + 'px', top: r.top + 'px', opacity: op });
        Object.assign(espelho.style, { width: w + 'px', height: hh + 'px', transform: `scale(${s})` });
      }
      raf = requestAnimationFrame(seguir);
    };
    seguir();
  };

  const conferir = async () => {
    // aba escondida ou na MESA: ninguém está vendo a TV, não precisa conferir
    if (!document.hidden && !canal.closest('.is-longe')) {
      const url = await chatDisponivel();
      if (!vivo) return;
      if (url) {
        falhas = 0;
        if (!camada) ligar(url);
      } else if (camada && ++falhas >= 2) desligar();   // 2 falhas seguidas: não pisca por um tropeço só
    }
    timer = setTimeout(conferir, CONFERIR_CHAT);
  };
  conferir();

  return () => {
    vivo = false;
    clearTimeout(timer);
    desligar();
  };
}

export default {
  id: 'home',
  title: () => tituloDe(),
  /* /home ↔ /contratos ↔ /mesa/<ficha>: só desce/sobe o andar (o router chama isto em vez de recarregar a tela) */
  navegar(path) {
    trocarAndar?.(path);
    trocarMesa?.(path);
    const titulo = tituloDe(path);
    document.title = titulo ? `${titulo} · ARCHIRIDION` : 'ARCHIRIDION';
  },
  // ESC no andar de baixo sobe de volta para o Lobby
  onEscape() {
    if (configAbertaFn()) return true;   // o próprio painel trata o ESC
    if (ehMesa()) return true;           // na MESA o ESC é da ficha
    if (modoDoCaminho(currentPath()) && ehJogar()) { sfx('tap'); go('/jogar'); return true; }   // dos episódios volta para as portas
    if (ehContrato() || ehJogar() || ehFaca()) { sfx('tap'); go('/home'); return true; }
    return false;
  },

  async render() {
    precarregar(Object.values(ASSET).flatMap((v) => (typeof v === 'string' ? v : Object.values(v))));
    [recados] = await Promise.all([carregarRecados(), carregarModos()]);
    try {
      noticias = (await loadJSON('news')).itens || [];
    } catch (err) {
      console.warn(err);
      noticias = [];
    }

    return `
      <div class="mm ${Object.entries(lugares()).filter(([, sim]) => sim).map(([c]) => c).join(' ')}" data-mm>
        <div class="mm-fundo" aria-hidden="true"></div>
        <div class="mm-fundo-contrato" aria-hidden="true"></div>
        <div class="mm-nevoa" aria-hidden="true"><i></i><i></i></div>
        <div class="mm-esquerda" aria-hidden="true"></div>
        <div class="mm-vinheta" aria-hidden="true"></div>

        <div class="mm-stage" data-stage style="--btn-img:url('${ASSET.botaoMenu}')">
          <!-- JOGAR: a sala à DIREITA (a câmera vai até ela quando o botão JOGAR é apertado) -->
          ${htmlJogar()}

          <!-- CONTRATO: o andar de BAIXO (sobe quando o botão CONTRATO é apertado) -->
          <section class="mm-contrato" aria-label="Contrato">
            <div class="mm-select">
              <img class="mm-select-painel" src="${ASSET.selectPanel}" alt="" draggable="false">
              <div class="mm-contrato-titulo">SELECIONE O TRAIDOR</div>
              <div class="mm-cartas">
                ${CARTAS.map((c) => `
                  <button type="button" class="mm-carta ${c.bloqueado ? 'is-bloqueada' : ''}" data-carta="${c.id}" ${c.bloqueado ? 'aria-disabled="true" data-hover data-sfx="tap bloqueado"' : `data-hover data-sfx="tap" data-ficha="${c.ficha}"`} aria-label="${esc(`${c.nome} ${c.sobrenome}`)}">
                    <span class="mm-carta-brilho" aria-hidden="true"></span>
                    <img class="mm-carta-img" src="${esc(c.carta)}" alt="" draggable="false">
                    <span class="mm-carta-sombra" aria-hidden="true"></span>
                    <span class="mm-carta-info" aria-hidden="true">
                      <span class="mm-carta-nome"><b>${esc(c.numero)} ${esc(c.nome)}</b><i>${esc(c.sobrenome)}</i></span>
                    </span>
                    ${c.bloqueado ? '<span class="mm-carta-cadeado" aria-hidden="true"></span>' : ''}
                  </button>`).join('')}
              </div>
            </div>
          </section>

          <span class="mm-versao">BETA · ${esc(CONFIG.versao)}</span>
          <!-- VOLTAR: só aparece no andar do Contrato; volta para o módulo anterior (a página inicial) -->
          <button type="button" class="mm-voltar" data-go="/home" data-hover data-sfx="tap" aria-label="Voltar"><img src="${ASSET.voltar}" alt="" draggable="false"></button>

          <div class="mm-suportes ${suportesJaCairam ? '' : 'is-caindo'}" aria-hidden="true">
            ${FEMS.map((y) => `<img class="mm-fem" src="${ASSET.suporteFem}" alt="" style="top:${y}px;${estiloQueda()}" draggable="false">`).join('')}
            <img class="mm-mac" src="${ASSET.suporteMac}" alt="" style="${estiloQueda()}" draggable="false">
          </div>

          <h1 class="mm-logo">
            
            <img src="${ASSET.logo}" alt="ARCHIRIDION" width="1600" height="571" draggable="false">
          </h1>

          <nav class="mm-menu ${suportesJaCairam ? '' : 'is-caindo'}" aria-label="Menu principal">
            ${MENU.map((m, i) => `
              <button class="mm-btn ${m.destaque ? 'is-destaque' : ''} ${m.go ? '' : 'is-bloqueado'}" ${m.go ? `data-go="${m.go}" data-hover data-sfx="${['/contratos', '/jogar'].includes(m.go) ? 'none' : 'tap'}"` : 'aria-disabled="true" data-hover data-sfx="tap bloqueado"'} style="--i:${i};${estiloQueda()}">
                <span class="mm-rot">${esc(m.label)}</span>
              </button>`).join('')}
          </nav>

          <!-- PERFIL: Red Profile Table pendurada por 2 ganchos; foto do personagem + OnlineButton + sinal -->
          <div class="mm-perfil" data-perfil>${perfil()}</div>

          <!-- 4 InviteButton embaixo do perfil -->
          <div class="mm-convites" aria-hidden="true">
            ${[0, 1, 2, 3].map(() => `<img class="mm-convite" src="${ASSET.perfil.convite}" alt="" draggable="false">`).join('')}
          </div>

          <!-- OptionsTable segurada por uma Garra que vem da direita; os 6 botões em cima -->
          <div class="mm-opcoes">
            <span class="mm-opcoes-garra" aria-hidden="true"><img src="${ASSET.garra}" alt="" draggable="false"></span>
            <img class="mm-opcoes-placa" src="${ASSET.perfil.opcoes}" alt="" aria-hidden="true" draggable="false">
            <div class="mm-icones" aria-label="Atalhos">
              ${ICONES.map((b) => `<button class="mm-ico" ${b.acao ? `data-acao="${b.acao}" data-hover data-sfx="tap"` : 'aria-disabled="true" data-hover data-sfx="tap bloqueado"'} aria-label="${esc(b.dica)}"><img src="${ASSET.icones[b.icone]}" alt="" draggable="false">${b.acao === 'anuncios' && recados.temNovo ? `<img class="mm-ico-novo" src="${ASSET.newsNovo}" alt="(novo)" draggable="false">` : ''}</button>`).join('')}
            </div>
          </div>

          <section class="mm-news" aria-label="News" aria-roledescription="carrossel">
            <img class="mm-gancho" src="${ASSET.ganchoRight}" alt="" aria-hidden="true" draggable="false">
            <div class="mm-quadro">
              <img class="mm-borda" src="${ASSET.newsBorda}" alt="" aria-hidden="true" draggable="false">
              <div class="mm-janela" data-janela>
                ${noticias.length ? noticias.map((n, i) => `
                  <article class="mm-slide" data-slide="${i}" ${linkDe(n) ? `data-news="${esc(n.id)}" role="link" data-link` : ''} tabindex="-1" aria-label="${esc(n.titulo)}">
                    ${midia(n)}
                    <div class="mm-slide-txt">
                      <h3>${esc(n.titulo)}</h3>
                    </div>
                  </article>`).join('') : '<p class="mm-sem-news">Nenhuma transmissão.</p>'}
              </div>
            </div>
            <div class="mm-news-display"><img src="${ASSET.newsDisplay}" alt="" aria-hidden="true" draggable="false"><h2 class="mm-news-titulo">News</h2></div>
            <img class="mm-novo" data-novo src="${ASSET.newsNovo}" alt="NEW!" draggable="false">
            <img class="mm-newscam" src="${ASSET.newsCam}" alt="" aria-hidden="true" draggable="false">
            <div class="mm-pontos" data-pontos>${noticias.map((_, i) => `<i data-ponto="${i}"></i>`).join('')}</div>
            <div class="mm-news-ctrl">
              <button class="mm-seta" data-passo="-1" data-hover aria-label="Anúncio anterior"><img src="${ASSET.newsEsquerda}" alt="" draggable="false"></button>
              <button class="mm-seta" data-passo="1" data-hover aria-label="Próximo anúncio"><img src="${ASSET.newsDireita}" alt="" draggable="false"></button>
            </div>
          </section>

          <section class="mm-canal" aria-label="Canal">
            <div class="mm-canal-tela" data-chat>
              <div class="mm-sem-sinal" role="img" aria-label="Sem sinal"><i class="mm-chuvisco"></i><i class="mm-faixa"></i><span>SEM SINAL</span></div>
            </div>
            <img class="mm-canal-tv" src="${ASSET.tvOverlay}" alt="" aria-hidden="true" draggable="false">
            <img class="mm-canal-mic" src="${ASSET.microfone}" alt="" aria-hidden="true" draggable="false">
          </section>

          <div class="mm-maple ${suportesJaCairam ? '' : 'is-subindo'}" style="${estiloQueda()}">
            <img class="mm-maple-garra" src="${ASSET.garra}" alt="" aria-hidden="true" draggable="false">
            <div class="mm-maple-caixa">
              <img class="mm-maple-borda" src="${ASSET.securitySquare}" alt="" aria-hidden="true" draggable="false">
              <img class="mm-maple-logo" src="${ASSET.maple}" alt="MapleProjectSeries" width="1024" height="1024" draggable="false">
            </div>
          </div>

          <!-- FAÇA PARTE: o formulário surge no centro, por cima do Lobby -->
          ${htmlFacaParte()}

          <!-- CONFIGURAÇÕES: o ConfigurationTable cai no centro, preso em 2 correntes (as mesmas das HABILIDADES).
               Clicar fora dele recolhe. Todas as OPTIONS usam este painel: cada data-vista é uma tela dele. -->
          <div class="mm-config" data-config tabindex="-1" aria-hidden="true">
            <div class="mm-config-queda">
              <img class="mm-config-corrente mm-config-corrente-esq" src="${ASSET.correnteVertical}" alt="" draggable="false">
              <img class="mm-config-corrente mm-config-corrente-dir" src="${ASSET.correnteVertical}" alt="" draggable="false">
              <img class="mm-config-painel" data-config-painel src="${ASSET.configTable}" alt="" draggable="false">
              <img class="mm-config-garra" src="${ASSET.garra}" alt="" draggable="false">
              <div class="mm-config-opcoes" data-vista="lista" data-config-painel>
                ${OPCOES_CONFIG.map((o) => `<button class="mm-config-op" data-config-op="${o.id}" data-hover data-sfx="tap">${iconeCheio(o.icone)}<span>${esc(o.label)}</span></button>`).join('')}
              </div>
              <div class="mm-config-audio" data-vista="audio" data-config-painel hidden>
                ${VOLUMES.map((v) => `
                  <label class="mm-config-vol">
                    <span>${esc(v.label)}</span>
                    <input type="range" min="0" max="100" step="1" data-volume="${v.chave}" aria-label="${esc(v.label)}">
                    <b data-volume-valor="${v.chave}"></b>
                  </label>`).join('')}
                <button class="mm-config-op" data-config-voltar data-hover data-sfx="tap">${iconeCheio('seta')}<span>Retornar</span></button>
              </div>
              <div class="mm-config-vista mm-config-atalhos" data-vista="atalhos" data-config-painel hidden>
                ${ATALHOS.map((a) => `
                  <div class="mm-atalho">
                    ${a.icone}
                    <p><b>${esc(a.tecla)}</b><span>${esc(a.faz)}</span></p>
                  </div>`).join('')}
                <button class="mm-config-op" data-config-voltar data-hover data-sfx="tap">${iconeCheio('seta')}<span>Retornar</span></button>
              </div>
              <form class="mm-config-vista mm-config-resgate" data-vista="resgate" data-config-painel hidden novalidate autocomplete="off">
                <p class="mm-resgate-dica">Digite os ${TAM_CODIGO} números do código</p>
                <!-- um campo só (invisível) por cima das casas: digitar, apagar e colar funcionam normalmente -->
                <div class="mm-resgate-codigo">
                  ${'<i></i>'.repeat(TAM_CODIGO)}
                  <input type="text" inputmode="numeric" name="codigo" autocomplete="off" aria-label="Código de resgate: ${TAM_CODIGO} números">
                </div>
                <p class="mm-resgate-aviso" role="status"></p>
                <div class="mm-resgate-botoes">
                  <button type="button" class="mm-config-op" data-config-voltar data-hover data-sfx="tap">Cancelar</button>
                  <button type="submit" class="mm-config-op" data-hover data-sfx="tap">Resgatar</button>
                </div>
              </form>
              ${['mensagens', 'anuncios'].map((v) => `
                <div class="op-vista op-lista" data-vista="${v}" data-config-painel hidden>
                  <div class="op-rola" tabindex="0" aria-label="${TITULO_CONFIG[v]}">${recados[v]}</div>
                  <button type="button" class="mm-config-op" data-config-op="retornar" data-hover data-sfx="tap">${iconeCheio('seta')}<span>Retornar</span></button>
                </div>`).join('')}
              <div class="op-vista sc-sala" data-vista="sala" data-config-painel hidden>${htmlSala()}</div>
              <div class="op-vista cf-cofre" data-vista="cofre" data-config-painel hidden>${htmlCofre()}</div>
              <div class="mm-config-titulo" data-config-painel><img src="${ASSET.optionsTitle}" alt="" draggable="false"><span data-config-titulo>Configurações</span></div>
            </div>
            ${htmlCheia()}
          </div>

        </div>
      </div>`;
  },

  mount(root) {
    const desligarChat = ligarChat(root.querySelector('[data-chat]'));
    /* ---- lugares: LOBBY ↔ CONTRATO (embaixo) · JOGAR (à direita) · FAÇA PARTE (no centro) ---- */
    const mmEl = root.querySelector('[data-mm]');
    const jogar = ligarJogar(root);
    const faca = ligarFacaParte(root);
    const longeDoNews = () => ehJogar() || ehFaca();
    let tAndando = 0;
    const mostrarLugar = (path) => {
      const modo = ehJogar(path) ? modoDoCaminho(path) : '';
      if (modo === null) { location.replace('#/jogar'); return; }   // porta trancada ou que não existe
      jogar.mostrar(ehJogar(path), modo);
      faca.mostrar(ehFaca(path));
      root.querySelectorAll('.mm-menu, .mm-news').forEach((x) => { x.inert = ehJogar(path) || ehFaca(path); });   // fora da vista: o Tab não entra
      root.querySelector('.mm-voltar').dataset.go = modo ? '/jogar' : '/home';
    };
    trocarAndar = (path) => {
      const antes = mmEl.className;
      const paradoAntes = /no-(jogar|faca)/.test(antes);
      const novos = lugares(path);
      const anda = ['no-contrato', 'no-jogar'].some((c) => mmEl.classList.contains(c) !== novos[c]);
      Object.entries(novos).forEach(([c, sim]) => mmEl.classList.toggle(c, sim));
      mostrarLugar(path);
      if (paradoAntes !== longeDoNews()) pausarNews(!paradoAntes);
      if (!anda) return;
      // desfoque nos fundos enquanto a câmera passa de um lugar para o outro (esconde a emenda das imagens)
      mmEl.classList.add('is-andando');
      clearTimeout(tAndando);
      tAndando = setTimeout(() => mmEl.classList.remove('is-andando'), 550);
      if (novos['no-contrato'] || novos['no-jogar']) sfx('start');   // Start SFX: saindo do Lobby
    };
    mostrarLugar(currentPath());
    /* ---- andar da MESA (embaixo do CONTRATO): a ficha do personagem ---- */
    let naMesa = false;
    let indoPraMesa = false;
    const mesa = criarAndarMesa(mmEl, (chegou) => { naMesa = chegou; pausarNews(chegou); });
    trocarMesa = (path, opts) => {
      if (ehMesa(path)) {
        const carta = cartaDaMesa(path);
        if (carta) mesa.abrir(carta.ficha, opts);
        else location.replace('#/contratos');   // personagem sem ficha
        return;
      }
      mesa.fechar();
      indoPraMesa = false;
      mmEl.querySelectorAll('.mm-carta.is-confirmada').forEach((c) => c.classList.remove('is-confirmada'));
    };
    // crachá: clicar já ACENDE (colorido + Card_Brilho) e a câmera desce para a MESA do personagem
    root.querySelector('.mm-cartas').addEventListener('click', (e) => {
      const carta = e.target.closest('[data-ficha]');
      if (!carta || indoPraMesa) return;
      indoPraMesa = true;
      carta.classList.add('is-confirmada');
      mesa.preparar(carta.dataset.ficha);   // já vai carregando a ficha enquanto o crachá acende
      setTimeout(() => {
        if (currentPath() === '/contratos') go(`/mesa/${carta.dataset.ficha}`);
        else trocarMesa?.(currentPath());   // saiu do CONTRATO antes de descer: descarta a ficha
      }, reduzMovimento() ? 0 : 450);
    });
    // abertura: o som "dossie-entrada" toca UMA vez para a queda inteira (quando a corrente começa a cair)
    if (!suportesJaCairam && !ehContrato() && !ehJogar()) setTimeout(() => sfx('suporte'), reduzMovimento() ? 0 : QUEDA.atraso * 1000);
    suportesJaCairam = true;
    const mm = root.querySelector('[data-mm]');
    const stage = root.querySelector('[data-stage]');
    const botoes = [...root.querySelectorAll('.mm-btn:not(.is-bloqueado)')];
    const perfilEl = root.querySelector('[data-perfil]');
    const slides = [...root.querySelectorAll('[data-slide]')];
    const pontos = [...root.querySelectorAll('[data-ponto]')];
    const novo = root.querySelector('[data-novo]');
    const news = root.querySelector('.mm-news');

    /* ---- palco escalado: o 1920×1080 CABE inteiro e o palco se estica até as bordas da janela ----
       (fora de 16:9 — sem F11, janela menor — a sobra vira palco: o que é ancorado à direita/embaixo
        continua grudado na borda da tela, e o que é do centro fica centralizado) */
    const ajustar = () => {
      const w = innerWidth;
      const h = innerHeight;
      const retrato = w < 900 || w / h < 1.2;
      mm.classList.toggle('is-retrato', retrato);
      const s = Math.min(w / 1920, h / 1080);
      stage.style.setProperty('--s', retrato ? 1 : s);
      stage.style.width = retrato ? '' : `${w / s}px`;
      stage.style.height = retrato ? '' : `${h / s}px`;
      stage.style.setProperty('--larg', retrato ? '100vw' : `${w / s}px`);
      stage.style.setProperty('--alt', retrato ? '100vh' : `${h / s}px`);
      mesa.ajustar(w, h, retrato);
      news.style.setProperty('--sn', retrato ? Math.min(1, (stage.clientWidth - 32) / 570) : 1);
    };
    ajustar();
    addEventListener('resize', ajustar);

    /* ---- teclado no menu ---- */
    /* ---- CONFIGURAÇÕES: painel que cai preso nas correntes ---- */
    const config = root.querySelector('[data-config]');
    const DURACAO_QUEDA = 950;
    let configAndando = false;
    const configAberta = () => config.classList.contains('aberto');
    configAbertaFn = configAberta;
    let tConfig = 0;
    const moverConfig = (abrir, jaVai) => {   // jaVai: não espera o painel terminar de descer
      if ((configAndando && !jaVai) || abrir === configAberta()) return;
      configAndando = true;
      clearTimeout(tConfig);
      tConfig = setTimeout(() => { configAndando = false; }, abrir ? DURACAO_QUEDA : 560);
      config.classList.toggle('aberto', abrir);
      config.setAttribute('aria-hidden', String(!abrir));
      sfx(abrir ? 'painelDesce' : 'painelSobe');
      if (abrir) { config.focus({ preventScroll: true }); marcarLobby(); return; }   // o teclado (ESC, setas) passa a ser do painel
      sala.fechar();
      mesa.focar();   // na MESA, o teclado volta para a ficha
      setTimeout(() => { if (!configAberta()) vistas.forEach((v) => { v.hidden = true; }); }, 560);   // recolhido: nada fica rodando escondido
    };
    // o título da placa (OptionsTitle) é o nome do que está aberto: Configurações → Áudio
    const tituloConfig = config.querySelector('[data-config-titulo]');
    const vistas = [...config.querySelectorAll('[data-vista]')];
    const sala = ligarSala(config);
    const cofre = ligarCofre(config.querySelector('.cf-cofre'));
    const audioConfig = config.querySelector('.mm-config-audio');
    // na MESA, a lista já abre com o VOLTAR PARA O LOBBY marcado: ESC e ENTER saem da mesa
    const opLobby = config.querySelector('[data-config-op="lobby"]');
    const marcarLobby = () => { if (ehMesa() && !opLobby.closest('[data-vista]').hidden) opLobby.focus({ preventScroll: true }); };
    // barras de SOBE e DESCE (asset UpDown) em tudo que rola: Anúncios, Mensagens, Faça Parte...
    root.querySelectorAll('.op-rola, .fp-rola, .sc-grade').forEach((r) => window.BarraUpDown?.ligar(r));
    const mostrarVista = (vista) => {
      vistas.forEach((v) => { v.hidden = v.dataset.vista !== vista; });
      tituloConfig.textContent = TITULO_CONFIG[vista];
      tituloConfig.parentElement.classList.toggle('is-longo', TITULO_CONFIG[vista].length > 13);
      config.classList.toggle('is-grande', vista === 'sala');
      config.classList.toggle('is-mesa', ehMesa());   // mostra o Voltar para o Lobby
      config.classList.toggle('is-caixa', ['mensagens', 'anuncios', 'sala', 'cofre'].includes(vista));
      config.querySelectorAll('.op-rola').forEach((r) => { r.scrollTop = 0; });
      if (configAberta()) marcarLobby();   // voltou do Áudio, Atalhos...
      if (vista === 'sala') sala.abrir();
      if (vista === 'cofre') cofre.abrir();
      if (vista === 'resgate') { limparCodigo(); avisar(''); campoCodigo.focus(); }
    };
    // CÓDIGO DE RESGATE: o campo guarda os números; as 6 casas só mostram
    const resgateConfig = config.querySelector('.mm-config-resgate');
    const campoCodigo = resgateConfig.querySelector('input');
    const casas = [...resgateConfig.querySelectorAll('.mm-resgate-codigo i')];
    const avisoCodigo = resgateConfig.querySelector('.mm-resgate-aviso');
    const pintarCodigo = () => {
      const v = campoCodigo.value;
      casas.forEach((c, k) => {
        c.textContent = v[k] || '';
        c.classList.toggle('is-vez', k === Math.min(v.length, TAM_CODIGO - 1));
      });
    };
    const limparCodigo = () => { campoCodigo.value = ''; pintarCodigo(); };
    const avisar = (texto) => {
      avisoCodigo.textContent = texto;
      resgateConfig.classList.remove('is-errado');
      if (!texto) return;
      void resgateConfig.offsetWidth;   // reinicia o tremor
      resgateConfig.classList.add('is-errado');
      sfx('bloqueado');
    };
    campoCodigo.addEventListener('input', () => {
      campoCodigo.value = campoCodigo.value.replace(/\D/g, '').slice(0, TAM_CODIGO);
      pintarCodigo();
      if (campoCodigo.value) avisar('');
    });
    // o cursor fica sempre no fim (as casas são preenchidas da esquerda para a direita)
    campoCodigo.addEventListener('select', () => campoCodigo.setSelectionRange(TAM_CODIGO, TAM_CODIGO));
    campoCodigo.addEventListener('click', () => campoCodigo.setSelectionRange(TAM_CODIGO, TAM_CODIGO));
    campoCodigo.addEventListener('keydown', (e) => { if (['ArrowLeft', 'ArrowUp', 'Home'].includes(e.key)) e.preventDefault(); });
    resgateConfig.addEventListener('submit', (e) => {
      e.preventDefault();
      const codigo = campoCodigo.value;
      if (codigo.length < TAM_CODIGO) avisar(`Digite os ${TAM_CODIGO} números`);
      else if (!resgatarCodigo(codigo)) { limparCodigo(); avisar(`Código ${codigo} não reconhecido`); }
      campoCodigo.focus();
    });
    // volumes: lê o que está salvo e grava ao arrastar
    const pintarVolumes = () => {
      const s = getSettings();
      audioConfig.querySelectorAll('[data-volume]').forEach((r) => {
        const v = Math.round((s[r.dataset.volume] ?? 0) * 100);
        r.value = v;
        r.style.setProperty('--v', `${v}%`);
        audioConfig.querySelector(`[data-volume-valor="${r.dataset.volume}"]`).textContent = `${v}%`;
      });
    };
    audioConfig.addEventListener('input', (e) => {
      const r = e.target.closest('[data-volume]');
      if (!r) return;
      setSetting(r.dataset.volume, Number(r.value) / 100);
      pintarVolumes();
    });
    audioConfig.addEventListener('change', (e) => { if (e.target.closest('[data-volume]')) sfx('tap'); });   // soltou: ouve o volume
    root.querySelector('.mm-icones').addEventListener('click', (e) => {
      const acao = e.target.closest('[data-acao]')?.dataset.acao;
      if (!acao) return;
      // LOJA: a da ficha (ficha.js, abrirLoja). Só existe na MESA (fora dela não há personagem)
      if (acao === 'loja') { if (!mesa.loja()) sfx('bloqueado'); return; }
      abrirVista(acao);
    });
    const abrirVista = (vista) => {
      if (configAndando || configAberta()) return;
      mostrarVista(vista);
      moverConfig(true);
    };
    // ESC na MESA sem nada aberto: a ficha avisa (ficha.js) e as Configurações descem
    const escDaMesa = () => { if (naMesa) abrirVista('lista'); };
    document.addEventListener('mesa:esc', escDaMesa);
    config.addEventListener('click', (e) => {
      if (e.target.closest('[data-config-op="retornar"]')) { moverConfig(false); return; }
      // o painel sobe e, em seguida, a câmera sobe os dois andares até o Lobby
      if (e.target.closest('[data-config-op="lobby"]')) { if (configAberta()) { moverConfig(false, true); setTimeout(() => go('/home'), reduzMovimento() ? 0 : 450); } return; }
      if (e.target.closest('[data-config-op="audio"]')) { pintarVolumes(); mostrarVista('audio'); return; }
      const op = e.target.closest('[data-config-op]')?.dataset.configOp;
      if (op === 'atalhos' || op === 'resgate') { mostrarVista(op); return; }
      if (e.target.closest('[data-config-voltar]')) { mostrarVista('lista'); return; }
      // clicar FORA do painel (em qualquer lugar da tela) recolhe
      if (!e.target.closest('[data-config-painel]')) moverConfig(false);
    });

    const onKey = (e) => {
      if (configAberta()) { if (!sala.tecla(e) && e.key === 'Escape') moverConfig(false); return; }
      if (e.key === 'Escape' && ehMesa()) { if (document.querySelector('.mm-topo.is-atras')) mesa.focar(); else if (!e.repeat) escDaMesa(); return; }
      if (ehContrato() || ehJogar() || ehFaca()) return;
      if (hasModal()) return;
      if (e.target.matches('input, textarea, select')) return;
      const i = botoes.indexOf(document.activeElement);
      let prox = null;
      if (['ArrowDown', 's', 'S'].includes(e.key)) prox = i < 0 ? 0 : (i + 1) % botoes.length;
      if (['ArrowUp', 'w', 'W'].includes(e.key)) prox = i < 0 ? botoes.length - 1 : (i - 1 + botoes.length) % botoes.length;
      if (prox !== null) {
        e.preventDefault();
        botoes[prox].focus();
        sfx('hover');
      }
    };
    document.addEventListener('keydown', onKey);

    /* ---- perfil ---- */
    const offState = on('state', () => { perfilEl.innerHTML = perfil(); pintarSinal(perfilEl.querySelector('[data-sinal]')); });
    const sinal = () => pintarSinal(perfilEl.querySelector('[data-sinal]'));
    sinal();
    addEventListener('online', sinal);
    addEventListener('offline', sinal);
    navigator.connection?.addEventListener?.('change', sinal);


    /* ---- NEWS: carrossel ---- */
    let atual = -1;
    let timer = null;
    let pausado = false;
    const mostrar = (i, passo = 1) => {
      if (!slides.length) return;
      atual = (i + slides.length) % slides.length;
      slides.forEach((s, k) => {
        s.style.setProperty('--de', `${passo < 0 ? -40 : 40}px`);
        s.classList.toggle('ver', k === atual);
        s.tabIndex = k === atual ? 0 : -1;
        tocarVideo(s, k === atual);
      });
      pontos.forEach((p, k) => p.classList.toggle('on', k === atual));
      novo.classList.toggle('ver', Boolean(noticias[atual]?.novo));
      agendar();
    };
    // OPENING / ENDING: o vídeo roda dentro do NEWS só enquanto o slide está na tela (sai = pausa onde parou)
    function tocarVideo(slide, ligar) {
      const v = slide.querySelector('video[data-video]');
      if (!v) return;
      if (!ligar) { setTimeout(() => { if (!slide.classList.contains('ver')) v.pause(); }, 650); return; }
      if (!v.src) {
        v.muted = true;
        v.loop = true;   // acabou → volta do começo, sempre
        v.addEventListener('ended', () => { v.currentTime = 0; v.play().catch(() => {}); });
        v.addEventListener('loadedmetadata', () => { const ini = Number(v.dataset.inicio) || 0; if (ini && v.duration > ini) v.currentTime = ini; }, { once: true });
        v.addEventListener('playing', () => v.classList.add('pronto'), { once: true });
        v.src = v.dataset.video;
      }
      v.play().catch(() => {});
    }
    const agendar = () => {
      clearTimeout(timer);
      if (!pausado && !naMesa && !longeDoNews() && !reduzMovimento() && slides.length > 1) timer = setTimeout(() => mostrar(atual + 1, 1), (Number(noticias[atual]?.segundos) || SEG_SLIDE / 1000) * 1000);
    };
    // na MESA, no JOGAR e no FAÇA PARTE o NEWS para (carrossel e vídeo); ao voltar, continua no mesmo anúncio
    function pausarNews(parar) {
      if (!parar) { pausado = false; mostrar(atual); return; }
      clearTimeout(timer);
      slides.forEach((s) => s.querySelector('video')?.pause());
    }
    news.addEventListener('mouseenter', () => { pausado = true; clearTimeout(timer); });
    news.addEventListener('mouseleave', () => { pausado = false; agendar(); });
    news.addEventListener('focusin', () => { pausado = true; clearTimeout(timer); });
    news.addEventListener('focusout', () => { pausado = false; agendar(); });
    news.addEventListener('click', (e) => {
      const seta = e.target.closest('[data-passo]');
      if (seta) { mostrar(atual + Number(seta.dataset.passo), Number(seta.dataset.passo)); return; }
      const ponto = e.target.closest('[data-ponto]');
      if (ponto) { mostrar(Number(ponto.dataset.ponto), Number(ponto.dataset.ponto) - atual); sfx('beep'); return; }
      const s = e.target.closest('[data-news]');
      if (s) abrirLink(s.dataset.news);
    });
    news.addEventListener('keydown', (e) => {
      const s = e.target.closest('[data-news]');
      if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrirLink(s.dataset.news); }
    });
    mostrar(0);
    if (longeDoNews()) pausarNews(true);
    if (ehMesa()) trocarMesa(currentPath(), { animar: false });   // abriu/recarregou direto na MESA: sem descida

    return () => {
      desligarChat();
      sala.fechar();
      mesa.destruir();
      trocarAndar = null;
      trocarMesa = null;
      configAbertaFn = () => false;
      removeEventListener('online', sinal);
      removeEventListener('offline', sinal);
      navigator.connection?.removeEventListener?.('change', sinal);
      removeEventListener('resize', ajustar);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mesa:esc', escDaMesa);
      clearTimeout(timer);
      offState();
    };
  },
};
