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

const MENU = [
  // sem `go` = DESLIGADO (preto e branco, não clica): a tela ainda não foi feita
  { label: 'Jogar', destaque: true },
  { label: 'Contrato', go: '/contratos' },
  { label: 'Extração' },
  { label: 'Teatro' },
  { label: 'Faça Parte' },
];

// Botões da OptionsTable (canto superior direito): nas cores originais, mas AINDA SEM FUNÇÃO.
const ICONES = [
  { icone: 'monitor', dica: 'Sala de Controle' },
  { icone: 'vault', dica: 'Cofre de Edgar' },
  { icone: 'megafone', dica: 'Anúncios' },
  { icone: 'envelope', dica: 'Mensagens' },
  { icone: 'box', dica: 'Inventário' },
  { icone: 'config', dica: 'Configurações', acao: 'config' },   // abre o painel ConfigurationTable
];

// Personagem logado (por enquanto fixo: as contas ainda estão desligadas)
// Opções do painel de CONFIGURAÇÕES (Áudio abre os volumes; Retornar recolhe o painel; as outras ainda não têm tela)
const OPCOES_CONFIG = [
  { id: 'audio', icone: 'audio', label: 'Áudio' },
  { id: 'atalhos', icone: 'teclado', label: 'Atalhos do Teclado' },
  { id: 'resgate', icone: 'ticket', label: 'Código de Resgate' },
  { id: 'retornar', icone: 'seta', label: 'Retornar' },
];

// ícones PREENCHIDOS (pretos) das opções de configurações
const ICONE_CHEIO = {
  config: 'M14 2.6a1.6 1.6 0 0 0-1.6-1.6h-.8A1.6 1.6 0 0 0 10 2.6v.5a1.6 1.6 0 0 1-1 1.5 1.6 1.6 0 0 1-1.8-.3l-.4-.4a1.6 1.6 0 0 0-2.2 0l-.6.6a1.6 1.6 0 0 0 0 2.2l.4.4a1.6 1.6 0 0 1 .3 1.8A1.6 1.6 0 0 1 3.1 10h-.5A1.6 1.6 0 0 0 1 11.6v.8A1.6 1.6 0 0 0 2.6 14h.5a1.6 1.6 0 0 1 1.5 1 1.6 1.6 0 0 1-.3 1.8l-.4.4a1.6 1.6 0 0 0 0 2.2l.6.6a1.6 1.6 0 0 0 2.2 0l.4-.4a1.6 1.6 0 0 1 1.8-.3 1.6 1.6 0 0 1 1 1.5v.5A1.6 1.6 0 0 0 11.6 23h.8a1.6 1.6 0 0 0 1.6-1.6v-.5a1.6 1.6 0 0 1 1-1.5 1.6 1.6 0 0 1 1.8.3l.4.4a1.6 1.6 0 0 0 2.2 0l.6-.6a1.6 1.6 0 0 0 0-2.2l-.4-.4a1.6 1.6 0 0 1-.3-1.8 1.6 1.6 0 0 1 1.5-1h.5a1.6 1.6 0 0 0 1.6-1.6v-.8a1.6 1.6 0 0 0-1.6-1.6h-.5a1.6 1.6 0 0 1-1.5-1 1.6 1.6 0 0 1 .3-1.8l.4-.4a1.6 1.6 0 0 0 0-2.2l-.6-.6a1.6 1.6 0 0 0-2.2 0l-.4.4a1.6 1.6 0 0 1-1.8.3 1.6 1.6 0 0 1-1-1.5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',
  teclado: 'M3.5 5h17A1.5 1.5 0 0 1 22 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 17.5v-11A1.5 1.5 0 0 1 3.5 5zM5 8v2h2V8zm3.7 0v2h2V8zm3.6 0v2h2V8zm3.7 0v2h2V8zM5 11.5v2h2v-2zm3.7 0v2h2v-2zm3.6 0v2h2v-2zm3.7 0v2h2v-2zM7 15v1.6h10V15z',
  ticket: 'M4 5.5h16a1 1 0 0 1 1 1V10a2 2 0 0 0 0 4v3.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V14a2 2 0 0 0 0-4V6.5a1 1 0 0 1 1-1zM13.9 7v2.2h1.4V7zm0 3.9v2.2h1.4v-2.2zm0 3.9V17h1.4v-2.2z',
  seta: 'M10.5 4.5 2.5 12l8 7.5V15H21.5V9H10.5z',
  audio: 'M2.5 8.5h4.2L12 4v16l-5.3-4.5H2.5zM15 8.3a5 5 0 0 1 0 7.4l-1.4-1.4a3 3 0 0 0 0-4.6zM17.8 5.4a9 9 0 0 1 0 13.2l-1.4-1.4a7 7 0 0 0 0-10.4z',
};

// volumes da opção ÁUDIO (salvos no navegador; a música do Lobby muda na hora)
const VOLUMES = [
  { chave: 'volumeGeral', label: 'Volume Geral' },
  { chave: 'volumeMusica', label: 'Música do Lobby' },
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
const ehContrato = (path = currentPath()) => path === '/contratos';
let trocarAndar = null;   // ligado no mount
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
   Sem nenhum dos dois a TV fica apagada — nunca a página de erro do navegador. */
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

/** Liga o chat na TV (se der); senão a tela continua apagada.
 *  O painel CANAL inteiro (chat + moldura TV Overlay + Microfone, nessa ordem de baixo para cima)
 *  passa para uma camada PRÓPRIA por cima do efeito de TV antiga (.fx-overlay, z 90) — o efeito
 *  continua igual no resto da tela. A camada segue posição/escala/opacidade do painel a cada quadro.
 *  Devolve a função que desliga. */
function ligarChat(tela) {
  let vivo = true;
  let camada = null;
  let raf = 0;
  let canal = null;
  (async () => {
    if (!tela) return;
    const url = await enderecoDoChat(CONFIG.links.chat);
    if (!vivo || !url || !tela.isConnected) return;
    canal = tela.closest('.mm-canal');
    camada = document.createElement('div');
    camada.className = 'mm-chat-camada';
    camada.innerHTML = `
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
    camada.querySelector('.mm-canal-tela').appendChild(f);
    const espelho = camada.querySelector('.mm-canal-espelho');
    (document.getElementById('app') || document.body).appendChild(camada);
    canal.classList.add('is-flutuando');   // o painel original fica invisível (só guarda o lugar)
    let ultimo = '';
    const seguir = () => {
      if (!vivo) return;
      const r = canal.getBoundingClientRect();
      const w = canal.offsetWidth, hh = canal.offsetHeight;
      const s = w ? r.width / w : 1;   // escala do palco
      const op = hasModal() ? 0 : getComputedStyle(canal).opacity;
      const chave = [r.left, r.top, s, w, hh, op].map((v) => Math.round(v * 1000)).join(',');
      if (chave !== ultimo) {
        ultimo = chave;
        Object.assign(camada.style, { left: r.left + 'px', top: r.top + 'px', opacity: op });
        Object.assign(espelho.style, { width: w + 'px', height: hh + 'px', transform: `scale(${s})` });
      }
      raf = requestAnimationFrame(seguir);
    };
    seguir();
  })();
  return () => {
    vivo = false;
    cancelAnimationFrame(raf);
    camada?.remove();
    canal?.classList.remove('is-flutuando');
  };
}

export default {
  id: 'home',
  title: () => (ehContrato() ? 'Contrato' : ''),
  /* /home ↔ /contratos: só desce/sobe o andar (o router chama isto em vez de recarregar a tela) */
  navegar(path) {
    trocarAndar?.(ehContrato(path));
    document.title = ehContrato(path) ? 'Contrato · ARCHIRIDION' : 'ARCHIRIDION';
  },
  // ESC no andar de baixo sobe de volta para o Lobby
  onEscape() {
    if (configAbertaFn()) return true;   // o próprio painel trata o ESC
    if (ehContrato()) { sfx('tap'); go('/home'); return true; }
    return false;
  },

  async render() {
    precarregar(Object.values(ASSET).flatMap((v) => (typeof v === 'string' ? v : Object.values(v))));
    try {
      noticias = (await loadJSON('news')).itens || [];
    } catch (err) {
      console.warn(err);
      noticias = [];
    }

    return `
      <div class="mm ${ehContrato() ? 'no-contrato' : ''}" data-mm>
        <div class="mm-fundo" aria-hidden="true"></div>
        <div class="mm-fundo-contrato" aria-hidden="true"></div>
        <div class="mm-nevoa" aria-hidden="true"><i></i><i></i></div>
        <div class="mm-esquerda" aria-hidden="true"></div>
        <div class="mm-vinheta" aria-hidden="true"></div>

        <div class="mm-stage" data-stage style="--btn-img:url('${ASSET.botaoMenu}')">
          <!-- CONTRATO: o andar de BAIXO (sobe quando o botão CONTRATO é apertado) -->
          <section class="mm-contrato" aria-label="Contrato">
            <div class="mm-select">
              <img class="mm-select-painel" src="${ASSET.selectPanel}" alt="" draggable="false">
              <div class="mm-contrato-titulo">ESCOLHA SEU PERSONAGEM</div>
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
              <button class="mm-btn ${m.destaque ? 'is-destaque' : ''} ${m.go ? '' : 'is-bloqueado'}" ${m.go ? `data-go="${m.go}" data-hover data-sfx="${m.go === '/contratos' ? 'none' : 'tap'}"` : 'aria-disabled="true" data-hover data-sfx="tap bloqueado"'} style="--i:${i};${estiloQueda()}">
                <span class="mm-rot">${esc(m.label)}</span>
              </button>`).join('')}
          </nav>

          <!-- PERFIL: Red Profile Table pendurada por 2 ganchos; foto do personagem + OnlineButton + sinal -->
          <div class="mm-perfil" data-perfil>${perfil()}</div>

          <!-- 4 InviteButton embaixo do perfil -->
          <div class="mm-convites" aria-hidden="true">
            ${[0, 1, 2, 3].map(() => `<img class="mm-convite" src="${ASSET.perfil.convite}" alt="" draggable="false">`).join('')}
          </div>

          <!-- OptionsTable segurada por uma Garra que vem da direita; os 4 botões em cima (ainda sem função) -->
          <div class="mm-opcoes">
            <span class="mm-opcoes-garra" aria-hidden="true"><img src="${ASSET.garra}" alt="" draggable="false"></span>
            <img class="mm-opcoes-placa" src="${ASSET.perfil.opcoes}" alt="" aria-hidden="true" draggable="false">
            <div class="mm-icones" aria-label="Atalhos">
              ${ICONES.map((b) => `<button class="mm-ico" ${b.acao ? `data-acao="${b.acao}" data-hover data-sfx="tap"` : 'aria-disabled="true" data-hover data-sfx="tap bloqueado"'} aria-label="${esc(b.dica)}"><img src="${ASSET.icones[b.icone]}" alt="" draggable="false"></button>`).join('')}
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
            <div class="mm-pontos" data-pontos>${noticias.map((_, i) => `<i data-ponto="${i}"></i>`).join('')}</div>
            <div class="mm-news-ctrl">
              <button class="mm-seta" data-passo="-1" data-hover aria-label="Anúncio anterior"><img src="${ASSET.newsEsquerda}" alt="" draggable="false"></button>
              <button class="mm-seta" data-passo="1" data-hover aria-label="Próximo anúncio"><img src="${ASSET.newsDireita}" alt="" draggable="false"></button>
            </div>
          </section>

          <section class="mm-canal" aria-label="Canal">
            <div class="mm-canal-tela" data-chat></div>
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

          <!-- CONFIGURAÇÕES: o ConfigurationTable cai no centro, preso em 2 correntes (as mesmas das HABILIDADES).
               Clicar fora dele recolhe. (Ainda sem opções.) -->
          <div class="mm-config" data-config aria-hidden="true">
            <div class="mm-config-queda">
              <img class="mm-config-corrente mm-config-corrente-esq" src="${ASSET.correnteVertical}" alt="" draggable="false">
              <img class="mm-config-corrente mm-config-corrente-dir" src="${ASSET.correnteVertical}" alt="" draggable="false">
              <img class="mm-config-painel" data-config-painel src="${ASSET.configTable}" alt="" draggable="false">
              <img class="mm-config-garra" src="${ASSET.garra}" alt="" draggable="false">
              <div class="mm-config-opcoes" data-config-painel>
                ${OPCOES_CONFIG.map((o) => `<button class="mm-config-op" data-config-op="${o.id}" ${o.id === 'retornar' || o.id === 'audio' ? 'data-hover data-sfx="tap"' : 'aria-disabled="true" data-hover data-sfx="tap bloqueado"'}>${iconeCheio(o.icone)}<span>${esc(o.label)}</span></button>`).join('')}
              </div>
              <div class="mm-config-audio" data-config-painel hidden>
                ${VOLUMES.map((v) => `
                  <label class="mm-config-vol">
                    <span>${esc(v.label)}</span>
                    <input type="range" min="0" max="100" step="1" data-volume="${v.chave}" aria-label="${esc(v.label)}">
                    <b data-volume-valor="${v.chave}"></b>
                  </label>`).join('')}
                <button class="mm-config-op" data-config-voltar data-hover data-sfx="tap">${iconeCheio('seta')}<span>Retornar</span></button>
              </div>
              <div class="mm-config-titulo" data-config-painel><img src="${ASSET.optionsTitle}" alt="" draggable="false"><span data-config-titulo>Configurações</span></div>
            </div>
          </div>

        </div>
      </div>`;
  },

  mount(root) {
    const desligarChat = ligarChat(root.querySelector('[data-chat]'));
    /* ---- andares: LOBBY (em cima) ↔ CONTRATO (embaixo) ---- */
    const mmEl = root.querySelector('[data-mm]');
    let tAndando = 0;
    trocarAndar = (descer) => {
      if (mmEl.classList.contains('no-contrato') === descer) return;
      mmEl.classList.toggle('no-contrato', descer);
      // desfoque nos fundos enquanto a câmera passa de um andar para o outro (esconde a emenda das imagens)
      mmEl.classList.add('is-andando');
      clearTimeout(tAndando);
      tAndando = setTimeout(() => mmEl.classList.remove('is-andando'), 550);
      if (descer) sfx('start');   // Start SFX: descendo para o CONTRATO
    };
    // crachá: clicar já ACENDE (colorido + Card_Brilho) e puxa para a MESA do personagem
    let indoPraMesa = false;
    root.querySelector('.mm-cartas').addEventListener('click', (e) => {
      const carta = e.target.closest('[data-ficha]');
      if (!carta || indoPraMesa) return;
      indoPraMesa = true;
      carta.classList.add('is-confirmada');
      setTimeout(() => { location.href = `mesa/${carta.dataset.ficha}.html`; }, reduzMovimento() ? 0 : 450);
    });
    // voltou da mesa pelo "voltar" do navegador: os crachás voltam a ficar apagados
    const aoVoltar = (e) => {
      if (!e.persisted) return;
      indoPraMesa = false;
      mmEl.querySelectorAll('.mm-carta.is-confirmada').forEach((c) => c.classList.remove('is-confirmada'));
    };
    addEventListener('pageshow', aoVoltar);
    // abertura: o som "dossie-entrada" toca UMA vez para a queda inteira (quando a corrente começa a cair)
    if (!suportesJaCairam && !ehContrato()) setTimeout(() => sfx('suporte'), reduzMovimento() ? 0 : QUEDA.atraso * 1000);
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
      stage.style.setProperty('--alt', retrato ? '100vh' : `${h / s}px`);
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
    const moverConfig = (abrir) => {
      if (configAndando || abrir === configAberta()) return;
      configAndando = true;
      setTimeout(() => { configAndando = false; }, abrir ? DURACAO_QUEDA : 560);
      config.classList.toggle('aberto', abrir);
      config.setAttribute('aria-hidden', String(!abrir));
      sfx(abrir ? 'painelDesce' : 'painelSobe');
    };
    // o título da placa (OptionsTitle) é o nome do que está aberto: Configurações → Áudio
    const tituloConfig = config.querySelector('[data-config-titulo]');
    const listaConfig = config.querySelector('.mm-config-opcoes');
    const audioConfig = config.querySelector('.mm-config-audio');
    const mostrarVista = (vista) => {
      listaConfig.hidden = vista !== 'lista';
      audioConfig.hidden = vista !== 'audio';
      tituloConfig.textContent = vista === 'audio' ? 'Áudio' : 'Configurações';
    };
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
    root.querySelector('[data-acao="config"]').addEventListener('click', () => {
      mostrarVista('lista');
      moverConfig(true);
    });
    config.addEventListener('click', (e) => {
      if (e.target.closest('[data-config-op="retornar"]')) { moverConfig(false); return; }
      if (e.target.closest('[data-config-op="audio"]')) { pintarVolumes(); mostrarVista('audio'); return; }
      if (e.target.closest('[data-config-voltar]')) { mostrarVista('lista'); return; }
      // clicar FORA do painel (em qualquer lugar da tela) recolhe
      if (!e.target.closest('[data-config-painel]')) moverConfig(false);
    });

    const onKey = (e) => {
      if (configAberta()) { if (e.key === 'Escape') moverConfig(false); return; }
      if (mmEl.classList.contains('no-contrato')) return;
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
      if (!pausado && !reduzMovimento() && slides.length > 1) timer = setTimeout(() => mostrar(atual + 1, 1), (Number(noticias[atual]?.segundos) || SEG_SLIDE / 1000) * 1000);
    };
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

    return () => {
      desligarChat();
      removeEventListener('pageshow', aoVoltar);
      trocarAndar = null;
      configAbertaFn = () => false;
      removeEventListener('online', sinal);
      removeEventListener('offline', sinal);
      navigator.connection?.removeEventListener?.('change', sinal);
      removeEventListener('resize', ajustar);
      document.removeEventListener('keydown', onKey);
      clearTimeout(timer);
      offState();
    };
  },
};
