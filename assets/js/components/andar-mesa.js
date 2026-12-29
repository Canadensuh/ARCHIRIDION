/**
 * ANDAR DA MESA — o 3º andar: LOBBY (em cima) → CONTRATO → MESA do personagem (embaixo).
 *
 * A ficha (mesa/<slug>.html) é uma página inteira; aqui ela carrega num quadro (iframe) embaixo da
 * tela e a câmera DESCE até ela. Voltar = a câmera SOBE e o quadro é descartado.
 * A ficha continua funcionando sozinha, aberta direto pelo endereço dela.
 * PERFIL, convites, OPTIONS e o painel de Configurações NÃO descem: passam para uma camada por cima da
 * mesa (.mm-topo) e ficam parados no lugar; na volta retornam para o Lobby.
 * Visual e velocidade: home.css → "ANDAR DA MESA" (mesma --andar dos outros andares).
 */
import { sfx, pausarMusica } from '../core/audio.js';
import { reduzMovimento } from '../core/settings.js';

const DURACAO = 1000;         // igual à --andar (home.css)
const ESPERA_IMAGENS = 700;   // ficha montada: tempo extra para as imagens chegarem
const ESPERA_MAXIMA = 3000;   // internet lenta: desce assim mesmo (só o fundo; a ficha surge quando estiver pronta)

/** @param {HTMLElement} mm a tela inicial (sobe inteira)
 *  @param {(naMesa: boolean) => void} aoMudar avisa o Lobby para pausar/retomar */
export function criarAndarMesa(mm, aoMudar) {
  let camada = null;
  let quadro = null;
  let slugAtual = '';
  let pronta = null;
  let vigia = 0;
  let tFim = 0;
  let vez = 0;   // cada abrir/fechar cancela o anterior

  /* ---- peças fixas (Perfil, convites, OPTIONS, Configurações) ---- */
  const pecas = ['.mm-perfil', '.mm-convites', '.mm-opcoes', '.mm-config'].map((s) => mm.querySelector(s));
  const lugares = pecas.map(() => document.createComment('peça na mesa'));   // guardam o lugar no Lobby
  const topo = document.createElement('div');
  topo.className = 'mm-topo';
  topo.innerHTML = '<div class="mm-stage"></div>';
  const palcoTopo = topo.firstChild;
  const fixar = () => {
    if (topo.isConnected) return;
    pecas.forEach((p, i) => { p.replaceWith(lugares[i]); palcoTopo.appendChild(p); });
    mm.classList.add('ja-entrou');   // na volta, as peças não repetem a animação de entrada
    (document.getElementById('app') || document.body).appendChild(topo);
  };
  const soltar = () => {
    if (!topo.isConnected) return;
    pecas.forEach((p, i) => lugares[i].replaceWith(p));
    topo.remove();
  };
  let medidas = ['', ''];
  let copia = null;   // palco da cópia que fica dentro da ficha (ver "FOCO")
  const medir = (el) => { [el.style.width, el.style.height] = medidas; };
  /** Mesmo palco do Lobby; em tela estreita, o 1920×1080 inteiro e centralizado (igual à ficha). */
  const ajustar = (w, h, retrato) => {
    const s = Math.min(w / 1920, h / 1080);
    palcoTopo.style.setProperty('--s', s);
    medidas = retrato ? ['', ''] : [`${w / s}px`, `${h / s}px`];
    medir(palcoTopo);
    if (copia) medir(copia);
  };
  const focar = () => { if (camada?.classList.contains('is-aberta')) quadro.contentWindow?.focus(); };
  // clicar nas OPTIONS não pode tirar o teclado da ficha (só enquanto as Configurações estão abertas)
  topo.addEventListener('click', () => setTimeout(() => { if (!topo.querySelector('.mm-config.aberto')) focar(); }));

  /* ---- LUNACY: na mesa, a do Perfil mostra o saldo do personagem (a da ficha fica escondida embaixo) ---- */
  let olheiro = null;
  let lunacyDoLobby = null;
  const espelharLunacy = () => {
    olheiro?.disconnect();
    const saldo = quadro?.contentDocument?.getElementById('lunacyValueDisplay');
    if (!saldo) return;
    const copiar = () => {
      const alvo = pecas[0].querySelector('.mm-lunacy b');
      if (!alvo || !topo.isConnected) return;
      lunacyDoLobby ??= alvo.textContent;
      if (alvo.textContent !== saldo.textContent) alvo.textContent = saldo.textContent;
    };
    olheiro = new MutationObserver(copiar);
    olheiro.observe(saldo, { childList: true, characterData: true, subtree: true });
    olheiro.observe(pecas[0], { childList: true });   // o perfil foi redesenhado
    copiar();
  };
  /* ---- FOCO: TESTES, INVENTÁRIO ou Anotações abertos → passam NA FRENTE do Perfil e das OPTIONS ----
     As peças fixas ficam por cima da ficha inteira. Enquanto algo está aberto, elas somem e aparece uma CÓPIA
     delas dentro da ficha, entre a mesa e a barra (.perfil-fundo, ficha.css), que escurece junto com a mesa. */
  const VOLTA_FOCO = 950;   // a barra terminou de subir e a mesa clareou (igual à .cena, ficha.css)
  const VARIAVEIS = ['--font-title', '--ambar', '--laranja', '--cobre', '--cobre-esc', '--ease'];
  let vigiaFoco = null;
  let vigiaPecas = null;
  let tFoco = 0;
  const criarCopia = (doc) => {
    const cena = doc.getElementById('cena');
    if (!cena) return null;
    const base = doc.createElement('div');
    base.className = 'perfil-fundo';
    base.setAttribute('aria-hidden', 'true');
    // shadow DOM: usa o CSS do site sem misturar com o da ficha
    const sombra = base.attachShadow({ mode: 'open' });
    const estilo = getComputedStyle(topo.isConnected ? topo : mm);
    const raiz = getComputedStyle(document.documentElement);
    const caixa = doc.createElement('div');
    caixa.className = 'mm-topo';
    Object.assign(caixa.style, { position: 'absolute', filter: 'none', overflow: 'visible', color: estilo.color, fontSize: estilo.fontSize, fontWeight: estilo.fontWeight, lineHeight: estilo.lineHeight });
    VARIAVEIS.forEach((v) => caixa.style.setProperty(v, raiz.getPropertyValue(v)));
    const palco = doc.createElement('div');
    palco.className = 'mm-stage';
    caixa.appendChild(palco);
    const folhas = [...document.querySelectorAll('link[rel="stylesheet"]')].filter((l) => /\/(base|home)\.css/.test(l.href)).map((l) => {
      const f = doc.createElement('link');
      f.rel = 'stylesheet';
      f.href = l.href;
      return f;
    });
    const estado = { base, palco, pronta: false };
    Promise.all(folhas.map((f) => new Promise((ok, erro) => { f.onload = ok; f.onerror = erro; })))
      .then(() => { estado.pronta = true; }, () => {});
    sombra.append(...folhas, caixa);
    cena.after(base);
    return estado;
  };
  const copiarPecas = (palco) => {
    const novas = pecas.slice(0, 3).map((p) => p.cloneNode(true));   // sem o painel de Configurações
    novas.forEach((n) => n.querySelectorAll('img').forEach((i) => { i.decoding = 'sync'; }));   // troca sem piscar
    palco.replaceChildren(...novas);
  };
  const seguirFoco = () => {
    vigiaFoco?.disconnect();
    const raiz = quadro?.contentDocument?.documentElement;
    if (!raiz) return;
    const c = criarCopia(quadro.contentDocument);
    if (c) {
      copia = c.palco;
      medir(copia);
      copiarPecas(copia);
      vigiaPecas = new MutationObserver(() => copiarPecas(c.palco));   // saldo, sinal ou nome mudou
      vigiaPecas.observe(pecas[0], { childList: true, characterData: true, attributes: true, subtree: true });
    }
    const pintar = () => {
      // data-aba: ficha.js, atualizarEscopo. Na LOJA o Perfil e as OPTIONS continuam na frente, no lugar deles
      const aberto = Boolean(raiz.dataset.aba) && !['ficha', 'loja'].includes(raiz.dataset.aba);
      clearTimeout(tFoco);
      if (!c?.pronta) { topo.classList.toggle('is-escuro', aberto); return; }   // cópia ainda carregando: só escurece
      const trocar = (atras) => {
        c.base.classList.toggle('ver', atras);
        topo.classList.toggle('is-atras', atras);
        topo.classList.remove('is-escuro');
      };
      if (aberto) trocar(true);
      else tFoco = setTimeout(() => trocar(false), reduzMovimento() ? 0 : VOLTA_FOCO);
    };
    vigiaFoco = new MutationObserver(pintar);
    vigiaFoco.observe(raiz, { attributes: true, attributeFilter: ['data-aba'] });
    pintar();
  };
  const devolverLunacy = () => {
    olheiro?.disconnect();
    olheiro = null;
    const alvo = pecas[0].querySelector('.mm-lunacy b');
    if (alvo && lunacyDoLobby !== null) alvo.textContent = lunacyDoLobby;
    lunacyDoLobby = null;
  };

  const remover = () => {
    clearInterval(vigia);
    clearTimeout(tFim);
    vigiaFoco?.disconnect();
    vigiaPecas?.disconnect();
    clearTimeout(tFoco);
    copia = null;
    topo.classList.remove('is-escuro', 'is-atras');
    devolverLunacy();
    soltar();
    camada?.remove();
    camada = quadro = pronta = null;
    slugAtual = '';
  };

  /** Começa a carregar a ficha, ainda escondida embaixo da tela. */
  const preparar = (slug) => {
    if (camada && slugAtual === slug) return pronta;
    remover();
    slugAtual = slug;
    camada = document.createElement('div');
    camada.className = 'mm-mesa';
    quadro = document.createElement('iframe');
    quadro.className = 'mm-mesa-quadro';
    quadro.dataset.mesa = slug;   // a ficha reconhece por aqui que está dentro do andar (ficha.js)
    quadro.title = 'Mesa do personagem';
    quadro.allow = 'autoplay; fullscreen';
    quadro.src = `mesa/${slug}.html`;
    camada.appendChild(quadro);
    (document.getElementById('app') || document.body).appendChild(camada);

    const q = quadro;
    const inicio = performance.now();
    let montadaEm = 0;
    pronta = new Promise((ok) => {
      vigia = setInterval(() => {
        const agora = performance.now();
        const doc = q.contentDocument;
        const montada = doc && doc.URL !== 'about:blank' && doc.readyState !== 'loading';
        if (montada && !montadaEm) montadaEm = agora;
        if (montada && (doc.readyState === 'complete' || agora - montadaEm > ESPERA_IMAGENS)) {
          clearInterval(vigia);
          doc.documentElement.classList.add('no-andar');   // esconde a Lunacy da ficha (ficha.css)
          q.classList.add('is-pronto');
          seguirFoco();
          if (topo.isConnected) espelharLunacy();
          ok();
        } else if (agora - inicio > ESPERA_MAXIMA) ok();
      }, 50);
    });
    return pronta;
  };

  const abrir = async (slug, { animar = true } = {}) => {
    const meu = ++vez;
    clearTimeout(tFim);
    const carregou = preparar(slug);
    const anda = animar && !reduzMovimento();
    if (anda) await carregou;
    if (meu !== vez) return;
    pausarMusica(true);
    fixar();
    espelharLunacy();
    camada.classList.toggle('is-andando', anda);
    camada.classList.toggle('is-parado', !anda);
    mm.classList.toggle('is-parado', !anda);
    camada.getBoundingClientRect();   // fixa a posição de partida antes de animar
    topo.getBoundingClientRect();
    camada.classList.add('is-aberta');
    topo.classList.add('is-aceso');
    mm.classList.add('na-mesa');
    if (animar) sfx('start');
    tFim = setTimeout(() => {
      camada.classList.remove('is-andando');
      mm.classList.add('is-longe');   // o Lobby e o Contrato param de ser desenhados
      aoMudar(true);
      focar();   // o teclado passa a ser da ficha
    }, anda ? DURACAO : 0);
  };

  const fechar = () => {
    vez++;
    if (!camada) return;
    clearTimeout(tFim);
    const estava = camada.classList.contains('is-aberta');
    const anda = estava && !reduzMovimento();
    mm.classList.remove('is-longe');
    mm.classList.toggle('is-parado', !anda);
    camada.classList.toggle('is-parado', !anda);
    camada.classList.toggle('is-andando', anda);
    camada.getBoundingClientRect();
    camada.classList.remove('is-aberta');
    topo.classList.remove('is-aceso');
    mm.classList.remove('na-mesa');
    if (estava) {
      try { quadro?.contentWindow?.fecharLoja?.(); } catch { /* ficha ainda carregando */ }
      sfx('tap');
      pausarMusica(false);
      aoMudar(false);
      window.focus();
    }
    tFim = setTimeout(remover, anda ? DURACAO : 0);
  };

  /** Desce a barra da ficha já no INVENTÁRIO. false = não está na mesa (ou a ficha está ocupada). */
  const loja = () => Boolean(camada?.classList.contains('is-aberta') && quadro.contentWindow?.abrirLoja?.());

  return { preparar, abrir, fechar, ajustar, focar, loja, destruir() { vez++; remover(); pausarMusica(false); } };
}
