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
import { reduzMovimento } from '../core/settings.js';
import { CONFIG } from '../config.js';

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
  title: '',

  async render() {
    precarregar(Object.values(ASSET).flatMap((v) => (typeof v === 'string' ? v : Object.values(v))));
    try {
      noticias = (await loadJSON('news')).itens || [];
    } catch (err) {
      console.warn(err);
      noticias = [];
    }

    return `
      <div class="mm" data-mm>
        <div class="mm-fundo" aria-hidden="true"></div>
        <div class="mm-nevoa" aria-hidden="true"><i></i><i></i></div>
        <div class="mm-esquerda" aria-hidden="true"></div>
        <div class="mm-vinheta" aria-hidden="true"></div>

        <div class="mm-stage" data-stage style="--btn-img:url('${ASSET.botaoMenu}')">
          <span class="mm-versao">BETA · ${esc(CONFIG.versao)}</span>

          <div class="mm-suportes ${suportesJaCairam ? '' : 'is-caindo'}" aria-hidden="true">
            ${FEMS.map((y) => `<img class="mm-fem" src="${ASSET.suporteFem}" alt="" style="top:${y}px;${estiloQueda()}" draggable="false">`).join('')}
            <img class="mm-mac" src="${ASSET.suporteMac}" alt="" style="${estiloQueda()}" draggable="false">
          </div>

          <h1 class="mm-logo">
            
            <img src="${ASSET.logo}" alt="ARCHIRIDION" width="1600" height="571" draggable="false">
          </h1>

          <nav class="mm-menu ${suportesJaCairam ? '' : 'is-caindo'}" aria-label="Menu principal">
            ${MENU.map((m, i) => `
              <button class="mm-btn ${m.destaque ? 'is-destaque' : ''} ${m.go ? '' : 'is-bloqueado'}" ${m.go ? `data-go="${m.go}" data-hover data-sfx="tap"` : 'aria-disabled="true" data-hover data-sfx="tap bloqueado"'} style="--i:${i};${estiloQueda()}">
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
              <div class="mm-config-titulo" data-config-painel><img src="${ASSET.optionsTitle}" alt="" draggable="false"><span data-config-titulo>Configurações</span></div>
            </div>
          </div>

        </div>
      </div>`;
  },

  mount(root) {
    const desligarChat = ligarChat(root.querySelector('[data-chat]'));
    // abertura: o som "dossie-entrada" toca UMA vez para a queda inteira (quando a corrente começa a cair)
    if (!suportesJaCairam) setTimeout(() => sfx('suporte'), reduzMovimento() ? 0 : QUEDA.atraso * 1000);
    suportesJaCairam = true;
    const mm = root.querySelector('[data-mm]');
    const stage = root.querySelector('[data-stage]');
    const botoes = [...root.querySelectorAll('.mm-btn:not(.is-bloqueado)')];
    const perfilEl = root.querySelector('[data-perfil]');
    const slides = [...root.querySelectorAll('[data-slide]')];
    const pontos = [...root.querySelectorAll('[data-ponto]')];
    const novo = root.querySelector('[data-novo]');
    const news = root.querySelector('.mm-news');

    /* ---- palco 1920×1080 escalado ---- */
    const ajustar = () => {
      const w = innerWidth;
      const h = innerHeight;
      const retrato = w < 900 || w / h < 1.2;
      mm.classList.toggle('is-retrato', retrato);
      stage.style.setProperty('--s', retrato ? 1 : Math.min(w / 1920, h / 1080));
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
    const moverConfig = (abrir) => {
      if (configAndando || abrir === configAberta()) return;
      configAndando = true;
      setTimeout(() => { configAndando = false; }, abrir ? DURACAO_QUEDA : 560);
      config.classList.toggle('aberto', abrir);
      config.setAttribute('aria-hidden', String(!abrir));
      sfx(abrir ? 'painelDesce' : 'painelSobe');
    };
    // o título da placa (OptionsTitle) é o nome do botão apertado
    root.querySelector('[data-acao="config"]').addEventListener('click', (e) => {
      config.querySelector('[data-config-titulo]').textContent = e.currentTarget.getAttribute('aria-label');
      moverConfig(true);
    });
    // clicar FORA do painel (em qualquer lugar da tela) recolhe
    config.addEventListener('click', (e) => { if (!e.target.closest('[data-config-painel]')) moverConfig(false); });

    const onKey = (e) => {
      if (configAberta()) { if (e.key === 'Escape') moverConfig(false); return; }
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
