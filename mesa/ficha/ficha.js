/* ==================================================================
   ARCHIRIDION — MOTOR DA FICHA DO JOGADOR
   Monta a tela de jogo 1920×1080 a partir de window.FICHA (dados do
   personagem) e window.CATALOGO (dados comuns), e liga cada módulo:
     Apresentação · LifeBar + Relíquias · Dados · Clash Coin · Lunacy
     Habilidades + Inventário · Anotações
   Toda mudança vai para a Mesa da Sessão via window.Mesa (mesa-sync.js).
   ================================================================== */
(function () {
'use strict';

const F = window.FICHA;
const C = window.CATALOGO;
const IMG = C.IMG, SONS = C.SONS;

Mesa.iniciar(F.slug);

/* ==================================================================
   PALCO — a tela 1920×1080 que escala para caber em qualquer monitor
   ================================================================== */
const janela = document.getElementById('janela');
const palco = document.getElementById('palco');

/* TAMANHO DA MESA inteira (Grid, casas, ganchos, corrente, SKIP, papel do TURNO, itens, dados e moeda):
   1 = tamanho original · menor = mesa menor. Ela encolhe em volta do próprio centro. */
const ESCALA_MESA = 0.93;

const Palco = {
    W: 1920, H: 1080, s: 1, ox: 0, oy: 0, aba: null,
    mesa: ESCALA_MESA,
    /** escala de tudo que está DENTRO da mesa (tela real ÷ px da mesa) */
    get sMesa() { return this.s * this.mesa; },
    ajustar() {
        const s = Math.min(window.innerWidth / this.W, window.innerHeight / this.H);
        this.s = s;
        this.ox = (window.innerWidth - this.W * s) / 2;
        this.oy = (window.innerHeight - this.H * s) / 2;
        /* sobra da janela fora do palco 16:9 (em px do palco): a LOJA usa para cobrir a tela inteira */
        palco.style.setProperty('--fora-x', `${this.ox / s}px`);
        palco.style.setProperty('--fora-y', `${this.oy / s}px`);
        palco.style.transform = `translate(${this.ox}px, ${this.oy}px) scale(${s})`;
    },
    /** Converte coordenadas do mouse/toque (tela real) para o palco 1920×1080. */
    ponto(e) { return { x: (e.clientX - this.ox) / this.s, y: (e.clientY - this.oy) / this.s }; },
    digitando() {
        const a = document.activeElement;
        if (!a) return false;
        return a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable;
    }
};
window.Palco = Palco;

/* ==================================================================
   UTILITÁRIOS
   ================================================================== */
function tocar(url, volume) {
    if (!url) return;
    try { const a = new Audio(url); if (volume != null) a.volume = Math.min(volume, 1); a.play().catch(() => {}); } catch (_) {}
}
const somCache = {};
/** Toca reiniciando o mesmo áudio (como os <audio> do original). */
function tocarUnico(url, volume) {
    if (!url) return;
    try {
        let a = somCache[url];
        if (!a) { a = somCache[url] = new Audio(url); a.preload = 'auto'; }
        if (volume != null) a.volume = Math.min(volume, 1);
        a.currentTime = 0;
        a.play().catch(() => {});
    } catch (_) {}
}
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function clamp(v, a, b) { v = Number(v); if (isNaN(v)) v = a; return Math.max(a, Math.min(b, v)); }
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
/* IMAGEM DO ARRASTO (arrastar ícone/item): o navegador desenha o elemento no
   tamanho SEM a escala do palco — com a janela pequena fica enorme. Aqui vai
   uma cópia do tamanho que ele aparece na tela agora, presa no mesmo ponto
   em que o mouse pegou. fundo = valor CSS de background-image. */
function imagemDeArrasto(e, el, fundo) {
    if (!e.dataTransfer || !e.dataTransfer.setDragImage || !fundo) return;
    const r = el.getBoundingClientRect();
    const fantasma = document.createElement('div');
    Object.assign(fantasma.style, {
        position: 'fixed', left: '-10000px', top: '0', width: r.width + 'px', height: r.height + 'px',
        backgroundImage: fundo, backgroundSize: 'contain', backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat', pointerEvents: 'none'
    });
    document.body.appendChild(fantasma);
    e.dataTransfer.setDragImage(fantasma, e.clientX - r.left, e.clientY - r.top);
    setTimeout(() => fantasma.remove(), 0);
}
/* DADOS e MOEDAS na mesa: sem corrente montada, todos jogam livremente;
   com a corrente montada (turno), só quem está na vez. Recusa com som. */
function podeJogarNaMesa() {
    if (!window.Tabuleiro || window.Tabuleiro.podeJogar()) return true;
    recusarNaMesa();
    return false;
}
/* o mesmo vale para ATACAR com a arma e usar RELÍQUIAS (habilidades) */
const podeAgirNaMesa = podeJogarNaMesa;
/* ARMAS: com a corrente feita (turno) ninguém troca de arma — só no ROUND DE
   ESTRATÉGIA (sem corrente). Vale para o Ctrl+clique e para os slots de arma do inventário. */
function podeTrocarArma() {
    if (!window.Tabuleiro || !window.Tabuleiro.emTurno()) return true;
    recusarNaMesa();
    return false;
}
function recusarNaMesa() { tocar(window.CATALOGO.GRID.SONS.naoPodeMarcar, 0.6); }
/* ÍCONE do tipo de uma arma do inventário: o do dano ou, nas ESPECIAIS, o do efeito (CATALOGO.iconeDaArma) */
function tipoDoItem(item) {
    return item ? window.CATALOGO.iconeDaArma(item.catalogId) : null;
}
/* PONTOS de um TESTE agora: os da tabela + os bônus dos itens */
function pontosDe(nome) {
    const s = window.skillFunctions && window.skillFunctions.getSkills().find(x => x.name === nome);
    return s ? s.value + s.bonus : 0;
}
/* soma dos pontos que aumentam o DANO, pelas perícias que estão no card da arma */
const pontosDeDano = (skills) => (skills || []).filter(n => C.INFLUENCIA.DANO.includes(n)).reduce((t, n) => t + pontosDe(n), 0);
const comSinal = (n) => (n < 0 ? '' : '+') + n;
/* A FAIXA DE NÚMEROS do card: [[rótulo, valor, classe, id], …] */
function htmlFaixa(celulas) {
    if (!celulas || !celulas.length) return '';
    return `<div class="card-numeros" style="grid-template-columns:repeat(${celulas.length},1fr)">` + celulas.map(([rotulo, valor, classe, id]) =>
        `<div class="cn-cel ${classe || ''}"><span>${rotulo}</span><b${id ? ` id="${id}"` : ''}>${valor}</b></div>`).join('') + '</div>';
}
/* ARMA: DANO · CRÍTICO · LIMIAR · DODGE · FALHA */
const htmlNumeros = (w) => w ? htmlFaixa([['DANO', w.dano], ['CRÍTICO', '+' + w.critico, 'cn-critico'], ['LIMIAR', w.limiar + '-' + w.dano], ['DODGE', w.dodge + '%'], ['FALHA', w.falha + '%']]) : '';
/* Números de um ITEM do catálogo: arma, ou utilitário que dá dano ('' = não tem) */
function htmlNumerosItem(id) {
    if (C.ARMAS[id]) return htmlNumeros(C.ARMAS[id]);
    const ef = C.EFEITOS[id];
    if (!ef) return '';
    const turnos = (n) => n ? [['TURNOS', n]] : [];
    const dano = ef.dano || ef.porTurno;
    if (dano) return htmlFaixa([['DANO', dano], ['CRÍTICO', '+' + ef.bonusCritico, 'cn-critico'], ['CHANCE', C.CHANCE_CRITICO_ITEM + '%'], ...turnos(ef.turnos)]);
    const v = ef.noCard;
    if (!v) return '';
    return htmlFaixa([...(v.dano ? [['DANO', v.dano]] : []), ...(v.critico ? [['CRÍTICO', '+' + v.critico, 'cn-critico']] : []), ...turnos(v.turnos)]);
}
/* texto comprido no card → letra um pouco menor */
const classeDesc = (texto) => (texto || '').length > 190 ? ' longo' : '';
/* POPUP do botão direito: abre um, fecha os outros */
function abrirPopup(tt) { esconderTooltips(); tt.classList.add('show'); }
/* O CARD (o mesmo da LOJA, sem o preço e o botão): todos os popups do botão direito e o card pendurado na mesa (sessao.js).
   c = { name, icon, desc ou html, level, effect ou efeitoIcone, skill } · faixa = HTML dos números (htmlFaixa)
   pontos = true → mostra os pontos ao lado das perícias que mexem no golpe */
function htmlCard(c, faixa, pontos) {
    const AS = C.ASSETS;
    const efeito = c.efeitoIcone || (c.effect && AS.EFFECT[c.effect]);
    const mexe = [...C.INFLUENCIA.DANO, C.INFLUENCIA.DODGE];
    const skills = (Array.isArray(c.skill) ? c.skill : c.skill ? [c.skill] : []).map(n => {
        const s = C.SKILLS.find(x => x.name === n);
        const p = pontos && mexe.includes(n) ? pontosDe(n) : 0;
        return `<div class="skill-badge"><img class="skill-icon" src="${s ? AS.SIN_TABLE_ICON[s.sin] : ''}" alt=""><span class="skill-name">${esc(n)}${p ? ` <i class="skill-pontos ${p < 0 ? 'menos' : ''}">${comSinal(p)}</i>` : ''}</span></div>`;
    }).join('');
    return `<div class="inv-detail-card">
            ${c.level ? `<div class="inv-detail-card-level"><img src="${AS.LEVEL[c.level] || AS.LEVEL[1]}" alt=""></div>` : ''}
            <div class="inv-detail-card-icon"><img src="${c.icon}" alt=""></div>
            <div class="inv-detail-card-title${(c.name || '').length > 24 ? ' longo' : ''}">${esc(c.name)}</div>
            <div class="inv-detail-card-desc${c.html ? '' : classeDesc(c.desc)}">${c.html || esc(c.desc)}</div>
            ${faixa || ''}
            <div class="inv-detail-card-effect">${efeito ? `<img src="${efeito}" alt="">` : ''}</div>
            <div class="inv-detail-card-skill">${skills}</div>
        </div>`;
}
window.htmlCardItem = (c) => htmlCard(c, c.numeros ? htmlNumeros(c.numeros) : htmlNumerosItem(c.id));      // para o sessao.js
function esconderTooltips() { palco.querySelectorAll('.tooltip-base.show').forEach(t => t.classList.remove('show')); }

/* ==================================================================
   MARCAÇÃO (HTML de cada módulo)
   ================================================================== */
/** Botão pendurado no gancho do teto (mesma peça do Dossiê). */
function htmlGancho(id, icone, titulo, classe) {
    return `
<button class="gancho-btn ${classe || ''}" id="${id}" title="${esc(titulo)}" aria-label="${esc(titulo)}">
    <img class="gancho-img" src="${IMG.GANCHO_DIREITA}" alt="">
    <span class="gancho-tampa"><i class="${icone}"></i></span>
</button>`;
}

/* ---------- TABULEIRO desenhado nas casas do GRID (a tela da mesa) ----------
   O Grid é a superfície da mesa: as casas (2 fileiras) × A·B·C | D·E·F ficam
   alinhadas às linhas da imagem, e o meio da grade é onde dados e moedas caem.
   No Grid.png as casas são 106,4 × 98,6 px (mais largas que altas); a imagem
   é esticada na altura para que cada casa fique EXATAMENTE QUADRADA.
   Medidas em px do palco. */
const GRADE = (function () {
    const IMG_W = 2048, IMG_H = 1020;          // Grid.png
    const LX0 = 68, LDX = (1984 - 68) / 18;    // linhas verticais: primeira e espaçamento
    const LY0 = 86.5, LDY = (875 - 86.5) / 8;  // linhas horizontais
    const W = 1269;                            // largura na tela (igual ao protótipo do OBS)
    const sx = W / IMG_W, cw = LDX * sx, sy = cw / LDY;
    const H = IMG_H * sy;
    return {
        W, H,
        LEFT: 325.5, TOP: 566 - H / 2,         // centro vertical igual ao do protótipo (566)
        x0: LX0 * sx, y0: LY0 * sy,            // primeira linha vertical / horizontal
        cw, ch: cw,                            // casa quadrada
        COLS: 18, LINHAS: 8                    // casas inteiras (fora as meias casas das bordas)
    };
})();
/* Grid de 18 colunas × 8 fileiras.
   UMA fileira só, na parte de BAIXO da mesa, com 5 casas A…E, todas de
   ALIADOS (sem o lado do inimigo). O Gancho_Left segura a casa A e o
   Gancho_Right segura a E. Atrás do gancho esquerdo (um pouco acima) fica o
   GeraCorrente, de onde a CORRENTE é puxada; atrás do direito, o
   FechaCorrente: GeraCorrente → os personagens (a ordem em que a corrente
   passa = ordem do turno) → FechaCorrente = começa o TURNO.
   (A versão de 2 fileiras usava FILEIRAS.top atrás, menor, + 'bottom' na frente
    → efeito 3D; para voltar: LANES_TAB = ['top', 'bottom'].) */
/* AS CASAS seguem os ganchos: a A encaixa na placa do Gancho_Left, a E na do
   Gancho_Right, e B, C, D ficam com o mesmo espaço entre elas. */
const N_CASAS = 5;                                   // A…E
const LADO_DA_CASA = (i) => 'A';                      // todas de aliados
/* TAMANHO dos ganchos e do Gera/FechaCorrente (imagens 279×359 px):
   escala = tamanho dos ganchos · anel.escala = tamanho do Gera/FechaCorrente ·
   encaixe = quanto a casa A/E entra na placa do gancho (px) ·
   escalaBaixo = tamanho dos ganchos de baixo (B, C, D) */
const CORRENTE_PECAS = { escala: 0.65, anel: { escala: 0.52 }, encaixe: 12, escalaBaixo: 0.4 };
const PLACA_GANCHO = 126 / 359;                      // meio da placa do gancho lateral (fração da altura da imagem)
/* POSIÇÃO dos ganchos e do Gera/FechaCorrente, em px da TELA (1920×1080, com ESCALA_MESA = 1),
   medida no canto superior esquerdo de cada imagem:
   x maior → direita · x menor → esquerda · y maior → desce · y menor → sobe */
const POS_CORRENTE = {
    ganchoEsq: { x: 300,  y: 732 },   // Gancho_Left
    ganchoDir: { x: 1435, y: 732 },   // Gancho_Right
    gera:      { x: 328,  y: 612 },   // GeraCorrente
    fecha:     { x: 1440, y: 608 },   // FechaCorrente
    ganchoBaixo: { y: 858 }           // os 3 ganchos de baixo (B, C, D): só o y; o x acompanha as casas
};
/* DECK DE CARTAS dos personagens, embaixo da tela (só a metade de cima aparece).
   Clicar numa carta → ela sai do deck e o ícone entra na primeira casa livre (A → E).
   escala = tamanho da carta (imagem 344×510) · passo = distância entre as cartas (px) ·
   giro = inclinação a cada carta a partir do meio (graus) · arco = quanto as das
   pontas descem (px) · ordem = da esquerda para a direita */
const DECK = { escala: 0.42, passo: 125, giro: 7, arco: 10, ordem: ['chiharu', 'edward', 'kaio', 'edgar', 'kallias'] };
const ANEL = { gera: [189 / 279, 131.5 / 359], fecha: [89 / 279, 131.5 / 359], furo: 84 / 279 };  // centro do furo do anel (fração da imagem)
const FILEIRAS = {
    top:    { r: 4.75, k: 0.84, cls: 'fila-tras' },   // r = fileira do Grid onde começa · k = escala
    bottom: { r: 6,    k: 1,    cls: 'fila-frente' }
};
const MEIO = { c0: 7, cols: 4 };
const LANES_TAB = ['bottom'];
const COLUNAS_NOMES = 'ABCDEFGHIJ'.split('');
function htmlTabuleiro() {
    const G = GRADE, PAD = 4;
    const px = (v) => v.toFixed(1) + 'px';
    const casa = (c, r, w, h) => `left:${px(G.x0 + c * G.cw)};top:${px(G.y0 + r * G.ch)};width:${px(w * G.cw)};height:${px(h * G.ch)}`;
    /* ganchos segurando a A e a E; Gera/FechaCorrente atrás deles, um pouco acima */
    const K = CORRENTE_PECAS.escala, IW = 279 * K, IH = 359 * K;
    const KA = CORRENTE_PECAS.anel.escala, AW = 279 * KA, AH = 359 * KA;
    /* POS_CORRENTE está em px da tela → converte para dentro da mesa */
    const naMesa = (p) => ({ x: p.x - G.LEFT, y: p.y - G.TOP });
    const gEsq = naMesa(POS_CORRENTE.ganchoEsq), gDir = naMesa(POS_CORRENTE.ganchoDir);
    const geraBox = naMesa(POS_CORRENTE.gera), fechaBox = naMesa(POS_CORRENTE.fecha);
    const caixa = (x, y, w = IW, h = IH) => `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}`;
    /* casas: A encaixa na placa do Gancho_Left, E na do Gancho_Right, B…D no meio */
    let slots = '', ganchosBaixo = '';
    const ENC = CORRENTE_PECAS.encaixe;
    const yBaixo = naMesa({ x: 0, y: POS_CORRENTE.ganchoBaixo.y }).y;
    const BW = 279 * CORRENTE_PECAS.escalaBaixo, BH = 359 * CORRENTE_PECAS.escalaBaixo;   // ganchos de baixo
    LANES_TAB.forEach((lane) => {
        const F = FILEIRAS[lane];
        const lado = 2 * G.cw * F.k - 2 * PAD;
        const cA = { x: gEsq.x + IW - ENC + lado / 2, y: gEsq.y + PLACA_GANCHO * IH };   // centro da casa A
        const cE = { x: gDir.x + ENC - lado / 2,      y: gDir.y + PLACA_GANCHO * IH };   // centro da casa E
        for (let i = 0; i < N_CASAS; i++) {
            const side = LADO_DA_CASA(i);
            const u = i / Math.max(1, N_CASAS - 1);
            const cx = cA.x + (cE.x - cA.x) * u, cy = cA.y + (cE.y - cA.y) * u;
            slots += `<div class="slot lado-${side.toLowerCase()} ${F.cls}" data-side="${side}" data-lane="${lane}" data-index="${i}" style="left:${px(cx - lado / 2)};top:${px(cy - lado / 2)};width:${px(lado)};height:${px(lado)}"></div>`;
            /* B, C, D: o gancho padrão por baixo, segurando a casa */
            if (lane === LANES_TAB[LANES_TAB.length - 1] && i > 0 && i < N_CASAS - 1)
                ganchosBaixo += `<img class="gancho gancho-baixo" data-index="${i}" src="${CATALOGO.GRID.CORRENTE.GANCHO}" alt="" draggable="false" style="${caixa(cx - BW / 2, yBaixo, BW, BH)}">`;
        }
    });
    const furo = ANEL.furo * AW;                                               // diâmetro do furo do anel
    const noAnel = (f, d) => `left:${px(f[0] * AW - d / 2)};top:${px(f[1] * AH - d / 2)};width:${px(d)};height:${px(d)}`;
    /* por baixo da imagem: o círculo de energia (e, no Gera, as correntes brigando
       — desenhadas no canvas .cp-raios); por cima: o clarão (.cp-brilho) */
    const energia = (f, raios) => `<span class="cp-energia" style="${noAnel(f, furo * 1.55)}"></span>`
        + (raios ? `<canvas class="cp-raios" style="${noAnel(f, furo * 2.4)}"></canvas>` : '');
    const brilho = (f) => `<span class="cp-brilho" style="${noAnel(f, furo * 2.3)}"></span>`;   // clarão colado no círculo
    const CI = CATALOGO.GRID.CORRENTE;
    /* tudo dentro da .corrente-mascara: o que passar da borda da mesa é cortado */
    const turno = `
          <div class="corrente-mascara">
            <div class="corrente-ponta gera-corrente" id="correnteInicio" data-anel="${ANEL.gera.join(',')}" style="${caixa(geraBox.x, geraBox.y, AW, AH)}" title="Puxe a corrente daqui (botão direito: solta a corrente)">
                ${energia(ANEL.gera, true)}<img src="${CI.GERA}" alt="" draggable="false">${brilho(ANEL.gera)}
            </div>
            <div class="corrente-ponta fecha-corrente" id="turnoIniciar" data-anel="${ANEL.fecha.join(',')}" style="${caixa(fechaBox.x, fechaBox.y, AW, AH)}" title="Leve a corrente até aqui para começar o turno (clique durante o turno: solta a corrente)">
                ${energia(ANEL.fecha, false)}<img src="${CI.FECHA}" alt="" draggable="false">${brilho(ANEL.fecha)}
            </div>
            <img class="gancho gancho-esq" src="${CI.GANCHO_ESQ}" alt="" draggable="false" style="${caixa(gEsq.x, gEsq.y)}">
            <img class="gancho gancho-dir" src="${CI.GANCHO_DIR}" alt="" draggable="false" style="${caixa(gDir.x, gDir.y)}">
            ${ganchosBaixo}
            <button type="button" class="skip-turn" id="skipTurn" aria-label="Passar a vez"><img src="${CATALOGO.IMG.TURNO.SKIP}" alt="" draggable="false"></button>
            <div class="turno-papel" id="turnoPapel"><img src="${CATALOGO.IMG.TURNO.PAPEL}" alt="" draggable="false"><span class="turno-texto" id="turnoTexto">TURNO 1</span></div>
          </div>`;
    return `
<div class="mod-grid" id="modGrid">
    <div class="mesa-tela" id="boardWrapper">
        <div class="board" id="board">
            <div class="mesa-sombra"></div>
            <div class="mg-campo mg-campo-a" style="${casa(0, 5.25, 18, 2.75)}"></div>
            <div class="mg-campo mg-meio" style="${casa(MEIO.c0, 0, MEIO.cols, 8)}"></div>
            ${slots}${turno}
            <canvas id="linesCanvas"></canvas>
            <div class="itens-mesa" id="itensMesa"></div>
            <div class="chao-mesa" id="chaoMesa"></div>
        </div>
    </div>
</div>`;
}
function htmlTooltipTabuleiro() {
    const G = C.GRID;
    return `
<div class="tt-grid">
    <div class="tooltip-overlay" id="gridTooltipOverlay">
        <div class="tooltip" id="gridTooltip">
            <div class="tooltip-header">
                <div class="tooltip-header-left">
                    <img src="${G.HEADER_ICON}" alt="Icon" class="tooltip-header-icon">
                    <span class="tooltip-header-title">ADICIONAR</span>
                </div>
                <button class="tooltip-close-btn" id="gridTooltipClose"><img src="${G.FECHAR}" alt="Fechar"></button>
            </div>
            <div id="gridTooltipContent"></div>
        </div>
    </div>
</div>`;
}

/* ---------- DOSSIÊ (Landing Page do personagem — código original) ---------- */
function htmlDossie() {
    const D = F.dossie || {};
    const nome = D.nome || F.nome;
    const specs = (D.specs || []).map(([val, key]) =>
        `<div class="spec"><span class="val">${esc(val)}</span><span class="key">${esc(key)}</span></div>`).join('\n      ');
    const ids = (D.identidades || []).map((it, i) => {
        const n = String(i + 1).padStart(2, '0');
        return `
      <div class="ids-card" data-id="${n}">
        <img src="${it.imagem}" alt="${esc(it.nome)}">
        <div class="lbl"><span class="mark">◈</span><span class="n">${n}</span><span>${esc(it.nome)}</span></div>
      </div>`;
    }).join('');
    return `
<div class="mod-dossie" id="dossie">
<div class="sheet" id="dosSheet">

  <button class="ids-toggle" id="dosIdsToggle" aria-label="Abrir identidades">
    <img class="ico ico-open" src="${IMG.GANCHO_DIREITA}" alt="">
    <img class="ico ico-close" src="${IMG.GANCHO_ESQUERDA}" alt="">
  </button>
  ${htmlGancho('dosEntrar', 'fas fa-dice-d20', 'Abrir a ficha (Enter)', 'g-dos-entrar')}

  <div class="bg" id="dosBg" style="background-image:url('${D.fundo || ''}')"></div>
  <div class="bg-vignette"></div>
  <div class="particles" id="dosParticles"></div>

  <section class="info-panel" id="dosInfo">
    <div class="classbar">
      <span class="tag">${esc(D.classe || '')}</span>
      <span class="meta">
        <span class="meta-label">${esc(F.nome)}</span>
        ${D.selo ? `<span class="meta-id"><img src="${D.selo.imagem}" alt="${esc(D.selo.texto)}">${esc(D.selo.texto)}</span>` : ''}
      </span>
    </div>

    <div class="identity">
      <div class="name-box">
        <div class="name-main"><span class="k">${esc(nome.charAt(0))}</span>${esc(nome.slice(1))}</div>
      </div>
    </div>

    <div class="meta-strip">
      <div class="meta-cell"><span class="key">Voice</span><span class="val">${esc(D.voz || '—')}</span></div>
      <div class="meta-cell"><span class="key">Origin</span><span class="val">${esc(D.origem || '—')}</span></div>
    </div>

    <div class="brief">
      <p class="brief-text">
        ${D.destaque ? `<span class="hl">${esc(D.destaque)}</span>, ` : ''}${esc(D.historia || '')}
        ${D.verMais ? `<a class="btn-more" id="dosMais" href="${D.verMais}" target="_blank" rel="noopener">
          <span class="bracket l">[</span><span class="label">Ver mais</span><span class="bracket r">]</span>
        </a>` : ''}
      </p>
    </div>

    <div class="specs">
      ${specs}
    </div>
  </section>

  <section class="ids-panel" id="dosIdsPanel">
    <div class="ids-head">
      <div class="title-row"><span class="title">Identidades</span></div>
      <div class="rule"></div>
    </div>
    <div class="ids-list">${ids}
    </div>
  </section>

</div>
</div>`;
}

/* ---------- LIFEBAR em três peças: perfil · barras · ataques ---------- */
function htmlPerfil() {
    return `
<div class="mod-vida vida-peca" id="vidaPerfil">
    <div class="coin-overlay" id="coinOverlay">
        <div class="background-layer"><img src="${F.icone}" alt=""></div>
    </div>
</div>`;
}
function htmlBarras() {
    return `
<div class="mod-vida vida-peca" id="vidaBarras">
    <div class="bars-container" id="barsContainer">
        <img src="${IMG.BARRAS}" class="bars-image" alt="">
        <div class="bar-area life-bar-area">
            <div class="bar-filler life-filler" id="lifeFiller"></div>
            <div class="bar-filler shield-filler" id="shieldFiller"></div>
            <div class="bar-text" id="lifeText"></div>
        </div>
        <div class="bar-area sanity-bar-area"><div class="bar-filler sanity-filler" id="sanityFiller" style="width:100%"></div><div class="bar-text" id="sanityText"></div></div>
    </div>
</div>`;
}
function htmlAtaque() {
    const arma = F.armas[0];
    const habs = F.reliquias.map((r, i) => `
            <div class="hab-dice" id="${r.id}"><img src="${r.imagem}" alt="${esc(r.nome)}" class="dice-image" id="${r.id}Image"><img class="hab-item" id="${r.id}Item" alt="" draggable="false" hidden><span class="rotulo-id rotulo-reliquia">${i + 1}</span><canvas class="cooldown-canvas" id="cooldown-${r.id}"></canvas><div class="digit-container" id="${r.id}Digits"></div>${r.cargas ? `<div class="charges-container" id="${r.id}Charges"></div>` : ''}</div>`).join('');
    return `
<div class="mod-vida vida-peca" id="vidaAtaque">
    <div class="dice-panel" id="dicePanel">
        <div class="main-dice" id="mainDice"><img src="${arma.imagem}" alt="Principal" class="dice-image" id="mainImage"><img src="" alt="" class="arma-item" id="mainArmaItem" hidden><img src="${IMG.ARMAS.SHIFT}" alt="" class="arma-shift" id="mainArmaShift" draggable="false" hidden><img class="arma-tipo" id="mainArmaTipo" alt="" draggable="false" hidden><div class="digit-container" id="mainDigits"></div></div>
        <div class="hab-row">${habs}
        </div>
    </div>
</div>`;
}

function htmlTooltipsVida() {
    const V = F.vida;
    /* três faixas de 3: vida·sanidade·moedas / resistências / staggers */
    const grade = [
        [['VIDA', '', 'cn-critico', 'lifeVal'], ['SANIDADE', '', 'cn-sanidade', 'sanityVal'], ['MOEDAS', '', '', 'coinsVal']],
        V.resistencias.filter(r => r.icone).map(r => [`${esc(r.texto)} <em>${esc(r.valor)}</em>`, `<img src="${r.icone}" alt="">`, 'cn-' + r.classe]),
        V.stagger.map((st, i) => [`STAGGER: <em>${st}</em>`, `<img src="${IMG.NIVEL[i + 1]}" alt="${i + 1}">`])
    ].map(htmlFaixa).join('');
    const perfil = htmlCard({ name: F.nome, icon: F.icone, desc: '' }, `<div class="card-grade">${grade}</div>`);
    return `
<div class="tt-vida">
    <div class="tooltip-base card-popup card-perfil" id="profileTooltip">${perfil}</div>
    <div class="tooltip-base card-popup" id="mainTooltip"></div>
    <div class="tooltip-base card-popup" id="habTooltip"></div>
</div>`;
}

function htmlDados() {
    const btn = (n) => `
            <div class="dice-button" id="dice${n}" data-dice="${n}" data-max="${C.DICE[n].max}">
                <img src="${C.DICE[n].botao}" alt="${n}" class="dice-image">
                <span class="rotulo-id rotulo-dado">${n}</span>
            </div>`;
    /* Painel original (Dados.html): moldura de latão presa na parede esquerda.
       Clicar num dado JOGA o dado na mesa (ele cai em cima do Grid). */
    return `
<div class="mod-dados">
    <div class="dice-panel-vertical" id="dicePanelVertical">
        <img src="${IMG.DADOS_FUNDO}" alt="" class="background-img">
        <div class="buttons-wrapper">${btn('D4')}${btn('D6')}${btn('D12')}${btn('D20')}
        </div>
    </div>
</div>`;
}
/* (o conteúdo é montado ao abrir: showDiceTooltip) */
const htmlTooltipDados = () => '<div class="tt-vida"><div class="tooltip-base card-popup" id="diceTooltip"></div></div>';

function htmlClash() {
    return `
<div class="mod-clash">
    <div class="coin-stage">
        <div class="coin-container">
            <button class="coin-button" id="coinFlipButton">
                <img src="${IMG.CLASH.COROA}" alt="Moeda Mística" class="coin-image" id="coinImage">
            </button>
        </div>
    </div>
</div>`;
}
const htmlTooltipClash = () => '<div class="tt-vida"><div class="tooltip-base card-popup" id="statsTooltip"></div></div>';

function htmlLunacy() {
    return `
<div class="mod-lunacy">
    <div class="icon-panel" id="lunacyIconPanel">
        <img src="${IMG.LUNACY_PAINEL}" alt="Lunacys Coin" class="currency-icon" id="mainCurrencyIcon" draggable="false">
        <div class="value-overlay" id="lunacyValueDisplay">0</div>
    </div>
</div>`;
}
const htmlTooltipLunacy = () => `<div class="tt-vida"><div class="tooltip-base card-popup" id="lunacyTooltip">${htmlCard(
    { name: 'LUNACY', icon: IMG.LUNACY_ICONE, desc: 'As rosas que você juntou até agora. É com elas que se paga no Mercado Negro.' },
    htmlFaixa([['SALDO', '0', '', 'tooltipSaldoValue']]))}</div></div>`;

function htmlNotas() {
    return `
<div class="mod-notas">
    <div class="image-container" id="notasContainer">
        <img src="${IMG.PAPEL}" alt="Papel de fundo">
        <div class="text-overlay" id="notasTexto" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="false"></div>
        <button class="copy-button" id="notasCopiar" aria-label="Copiar texto"><i class="fas fa-copy"></i></button>
    </div>
</div>`;
}

function htmlHab() {
    return `
<div class="mod-hab" id="modHab">
<div class="main-container">
    <button class="page-btn-1 active" id="pageBtn1" title="Testes"><img data-asset="PAGE_BTN_1" alt="Testes" /></button>
    <button class="page-btn-2" id="pageBtn2" title="Inventário"><img data-asset="PAGE_BTN_2" alt="Inventário" /></button>

    <div class="sins-panel" id="sinsPanel"></div>

    <div class="title-container">
        <div class="title-glow"></div>
        <span class="title-text" id="titleText">TESTES</span>
    </div>

    <div class="table-wrapper" id="tableWrapper">
        <input type="text" class="search-bar" id="searchInput" placeholder="Pesquisar perícias..." />
        <div class="table-scroll">
            <table>
                <thead>
                    <tr><th>Pecado</th><th>Perícia</th><th>Dados</th><th>Valor</th><th></th><th>Pontos</th><th></th><th>Resultados</th></tr>
                </thead>
                <tbody id="skills-body"></tbody>
            </table>
        </div>
    </div>

    <div class="side-actions">
        <button class="btn-action" id="btn-plus" title="Aumentar"><img data-asset="BTN_PLUS" alt="+" /></button>
        <button class="btn-action" id="btn-minus" title="Diminuir"><img data-asset="BTN_MINUS" alt="-" /></button>
        <button class="btn-action" id="btn-recall" title="Resetar"><img data-asset="BTN_RECALL" alt="Recall" /></button>
    </div>

    <div class="inventory-page" id="inventoryPage">
        <div class="inv-viewer">
            <div class="inv-viewer-frame" id="invViewerFrame">
                <div class="inv-viewer-info"><div class="inv-viewer-name" id="invViewerName"></div></div>
            </div>
        </div>
        <div class="inv-grid-wrapper">
            <input type="text" class="inv-search" id="invSearchInput" placeholder="Pesquisar item..." />
            <div class="inv-grid" id="invGrid"></div>
        </div>
    </div>

    <div class="inv-detail-card-wrapper" id="invDetailCardWrapper">
        <img class="inv-detail-gancho" src="${C.GRID.CORRENTE.GANCHO_ESQ}" alt="" draggable="false">
        <div class="inv-detail-card">
            <div class="inv-detail-card-level" id="invDetailLevel"></div>
            <div class="inv-detail-card-icon" id="invDetailIcon"></div>
            <div class="inv-detail-card-title" id="invDetailTitle"></div>
            <div class="inv-detail-card-desc" id="invDetailDesc"></div>
            <div id="invDetailNumeros"></div>
            <div class="inv-detail-card-effect" id="invDetailEffect"></div>
            <div class="inv-detail-card-skill" id="invDetailSkill"></div>
        </div>
    </div>
</div>

<div class="loja" id="collectOverlay" role="dialog" aria-label="O Relicário" style="--slot-loja:url('${IMG.SLOT_LOJA}');--btn-img:url('${IMG.LOJA_PECAS.BOTAO}');--fita-preco:url('${IMG.LOJA_PECAS.FITA}');--estante:url('${IMG.LOJA_PECAS.ESTANTE}')">
    <div class="loja-interior">
        <!-- seções: os botões do Lobby, o 1º segurado pelo SUPORTE MAC e os outros pelos SUPORTES FEM -->
        <img class="loja-pelucia" src="${IMG.LOJA_PECAS.PELUCIA}" alt="" draggable="false">
        <div class="loja-menu" id="lojaMenu">
            <div class="loja-suportes" aria-hidden="true">
                ${C.LOJAS.slice(1).map((_, n, a) => `<img class="loja-fem" src="${IMG.LOJA_PECAS.FEM}" alt="" draggable="false" style="top:${(1.91 + 130.32 * (a.length - 1 - n)).toFixed(2)}px">`).join('')}
                <img class="loja-mac" src="${IMG.LOJA_PECAS.MAC}" alt="" draggable="false">
            </div>
            <nav class="loja-gavetas" id="lojaAbas" aria-label="Seções"></nav>
        </div>
        <div class="loja-prateleiras" id="collectGrid"></div>
        <div class="loja-vitrine vazia" id="lojaVitrine">
            <div class="redoma"><img class="redoma-item" id="redomaItem" alt=""></div>
            <img class="vitrine-gancho" src="${C.GRID.CORRENTE.GANCHO_DIR}" alt="" draggable="false">   <!-- segura o card, vindo da borda direita -->
            <div class="vitrine-card" id="vitrineCard"></div>
            <div class="vitrine-compra">
                <div class="loja-preco grande"><b id="vitrinePreco"></b><img src="${IMG.MOEDA_BOLSA}" alt="moedas"></div>
                <button type="button" class="loja-comprar" id="lojaComprar">COMPRAR</button>
            </div>
        </div>
    </div>
    <div class="loja-toldo"></div>
    <div class="loja-sombra-perfil" aria-hidden="true"></div>   <!-- escurece atrás do Perfil e das OPTIONS do site (só na mesa do Lobby) -->
    <div class="loja-letreiro">
        <!-- a PLACA do título, pendurada por duas correntes -->
        <div class="loja-placa">
            <img class="loja-corrente esq" src="${C.GRID.CORRENTE.VERTICAL}" alt="" draggable="false">
            <img class="loja-corrente dir" src="${C.GRID.CORRENTE.VERTICAL}" alt="" draggable="false">
            <div class="loja-nome">o Relicario</div>
        </div>
        <div class="loja-secao" id="collectSubtitle"></div>
    </div>
    <button type="button" class="loja-fechar" id="collectClose" aria-label="Voltar"><img src="${IMG.LOJA_PECAS.VOLTAR}" alt="" draggable="false"></button>
    <div class="loja-balcao">
        <input type="text" class="collect-search loja-pesquisa" id="collectSearch" placeholder="Pesquisar na loja..." />
        <div class="loja-espaco"><span>ARMAS<b id="lojaEspArmas"></b></span><span>RELÍQUIAS<b id="lojaEspRel"></b></span></div>
        <div class="loja-saldo"><span>SUAS MOEDAS</span><b id="lojaSaldo"></b><img src="${IMG.MOEDA_BOLSA}" alt="moedas"></div>
    </div>
</div>

<div class="confirm-overlay" id="confirmOverlay">
    <div class="confirm-dialog">
        <div class="confirm-question" id="confirmQuestion">TEM CERTEZA?</div>
        <div class="confirm-item-info" id="confirmItemInfo">
            <img class="confirm-item-icon" id="confirmIcon" src="" alt="" />
            <div class="confirm-item-name" id="confirmName"></div>
        </div>
        <div class="confirm-qtd" id="confirmQtd" hidden>
            <button type="button" id="qtdMenos"><img data-asset="BTN_MINUS" alt="Menos um"></button>
            <b id="qtdValor">1</b>
            <button type="button" id="qtdMais"><img data-asset="BTN_PLUS" alt="Mais um"></button>
            <span class="confirm-total">TOTAL <span id="qtdTotal"></span><img src="${IMG.MOEDA_BOLSA}" alt="moedas"></span>
            <span class="confirm-limite" id="qtdLimite"></span>
        </div>
        <div class="confirm-buttons">
            <button class="confirm-btn" id="confirmYes"><img data-asset="BTN_GENERIC" alt="Sim" /><span>SIM</span></button>
            <button class="confirm-btn" id="confirmNo"><img data-asset="BTN_GENERIC" alt="Não" /><span>NÃO</span></button>
        </div>
    </div>
</div>

<audio id="click-sound"  preload="auto"></audio>
<audio id="select-sound" preload="auto"></audio>
<audio id="dice-sound"   preload="auto"></audio>
<audio id="error-sound"  preload="auto"></audio>
</div>`;
}

/* ==================================================================
   A MESA (protótipo da cena MESA do OBS — igual para todos)
     centro  → o GRID: tabuleiro de 2 fileiras · A·B·C (jogadores) | D·E·F (mestre);
               os dados e as moedas jogados CAEM em cima dele
     canto superior esquerdo → Perfil (clique abre o Dossiê) + LifeBar
     parede esquerda → Dados · canto inferior esquerdo → Ataque + Relíquias
     canto superior direito → Lunacy · borda direita → papel das Anotações
     SCROLL para baixo → a barra de TESTES desce presa em correntes (Testes + Inventário)
   ================================================================== */
palco.innerHTML = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pintaVermelho" color-interpolation-filters="sRGB"><feColorMatrix values="0.5 0.7 0.2 0 0.12  0.05 0.1 0.03 0 0  0.04 0.08 0.02 0 0  0 0 0 1 0"/></filter></svg>
<div class="cena" id="cena">
    <div class="cena-efeito"></div>
    <div class="pos-tabuleiro" style="left:${GRADE.LEFT}px;top:${GRADE.TOP.toFixed(1)}px;width:${GRADE.W}px;height:${GRADE.H.toFixed(1)}px;transform:scale(${ESCALA_MESA})">
        ${htmlTabuleiro()}
        <div class="fx-mesa" id="fxMesa"></div>
    </div>
    <div class="pos-dados">${htmlDados()}</div>
    <div class="pos-perfil">${htmlPerfil()}</div>
    <button type="button" class="btn-voltar" id="btnVoltar" aria-label="Voltar"><img src="${CATALOGO.A('tela-inicial/contrato/voltar.webp')}" alt="" draggable="false"></button>
    <div class="pos-barras">${htmlBarras()}</div>
    <div class="pos-ataque">${htmlAtaque()}</div>
    <div class="pos-clash">${htmlClash()}</div>
    <div class="deck-cartas" id="deckCartas"></div>
    <div class="pos-lunacy">${htmlLunacy()}</div>
    <button class="papel-notas" id="btnNotas" title="Anotações" aria-label="Anotações">
        <img src="${IMG.PAPEL}" alt="">
        <div class="pn-espelho mod-notas" aria-hidden="true"><div class="text-overlay pn-texto" id="notasEspelho"></div></div>
    </button>
</div>
<div class="sala" id="sala">
  <div class="sala-balanco" id="salaBalanco">
    <img class="sala-corrente sc-esq" src="${C.GRID.CORRENTE.VERTICAL}" alt="" draggable="false">
    <img class="sala-corrente sc-dir" src="${C.GRID.CORRENTE.VERTICAL}" alt="" draggable="false">
    <div class="gaveta" id="gaveta">${htmlHab()}</div>
  </div>
</div>
<div class="notas-fundo" id="notasFundo"><div class="pos-notas">${htmlNotas()}</div></div>
${htmlDossie()}
${htmlTooltipsVida()}
${htmlTooltipDados()}
${htmlTooltipClash()}
${htmlTooltipLunacy()}
${htmlTooltipTabuleiro()}
<div class="lens" id="lens"><div class="lens-content" id="lensContent"></div></div>
`;

Palco.ajustar();
window.addEventListener('resize', () => { Palco.ajustar(); esconderTooltips(); });

/* O que está aberto por cima da mesa decide quais teclas valem
   (Palco.aba): 'ficha' · 'habilidades' · 'inventario' · 'notas' · 'apresentacao' */
const Estado = { gaveta: false, notas: false, dossie: false, paginaHab: 'habilidades' };
function atualizarEscopo() {
    Palco.aba = Estado.dossie ? 'apresentacao'
              : Estado.notas  ? 'notas'
              : document.querySelector('.loja.active') ? 'loja'
              : Estado.gaveta ? Estado.paginaHab
              : 'ficha';
    document.documentElement.dataset.aba = Palco.aba;   // o Perfil/OPTIONS do site escurecem junto (andar-mesa.js)
}
/** Chamado pelo painel de Habilidades ao trocar de página (1 = habilidades, 2 = inventário). */
function marcarAba(aba) {
    Estado.paginaHab = aba; atualizarEscopo();
    palco.querySelectorAll('.sala-aba').forEach(b => b.classList.toggle('ativa', (b.dataset.pagina === 'inventory') === (aba === 'inventario')));
}
atualizarEscopo();

/* As moedas passam da BOLSA (no retrato) para o lado do CLASH COIN e voltam:
   cada módulo preenche a sua parte e iniciarMoedas (depois do Clash) liga os cliques. */
const Moedas = { bolsa: null, clash: null };
/* O inventário avisa quais armas estão equipadas (slots grandes) → o botão de arma muda */
const ArmaBotao = { atualizar() {} };
/* os 4 primeiros slots pequenos do inventário → os 4 lugares de RELÍQUIA AMALDIÇOADA ao lado da arma */
const ReliquiaBotao = { atualizar() {} };
/* LOJA aberta: o saldo e os preços acompanham as moedas da bolsa */
const Loja = { atualizar() {} };
/* Vida, sanidade, escudo e moedas para quem está fora da LIFEBAR (itens do inventário e dos aliados) */
const Vitais = window.Vitais = {};

/* ==================================================================
   LIFEBAR + RELÍQUIAS (código original adaptado)
   ================================================================== */
(function iniciarVida() {
    const V = F.vida;
    const armas = F.armas;
    const reliquias = F.reliquias;
    const relicsMap = {};
    reliquias.forEach(r => { relicsMap[r.id] = r; });


    function isCritical(value, weapon) {
        if (!weapon.critThreshold) {
            const threshold = weapon.damage - Math.floor(weapon.damage * 0.1);
            return value >= threshold;
        }
        return value >= weapon.critThreshold;
    }
    /* FALHA = % de chance de errar o ataque (0 = nunca erra: só o SOCO) */
    const errou = (weapon) => Math.random() * 100 < weapon.falha;

    /* ---------- MOEDAS DA BOLSA ----------
       Fica no INVENTÁRIO, na coluna dos itens fixos, embaixo do UNIFORME (renderInventory põe bolsaEl na casa):
       a moeda (a mesma da loja) e o contador no canto direito de baixo. Os botões + e − do inventário põem e tiram uma. Morreu (vida ou sanidade 0) = perde todas.
       (Levar moedas da bolsa para o lado do Clash Coin SAIU em 2026-12-20.) */
    const MOEDAS_MAX = 30;
    let currentIndex = clamp(Mesa.get('moedas', V.moedasIniciais), 0, MOEDAS_MAX);
    let voltando = 0;                   // moedas voando do Clash para a bolsa (só aparecem ao chegar)
    const bolsaEl = document.createElement('div');
    bolsaEl.className = 'moeda-bolsa'; bolsaEl.title = 'MOEDAS';
    bolsaEl.innerHTML = `<img class="mb-moeda" src="${IMG.MOEDA_BOLSA}" alt="Moedas" draggable="false"><span class="mb-num"></span>`;
    const bolsaNum = bolsaEl.querySelector('.mb-num');
    let bolsaMostrada = -1;
    function updateNumber() {
        const n = Math.max(0, currentIndex - voltando);
        if (n === bolsaMostrada) return;
        bolsaMostrada = n;
        bolsaNum.textContent = n;
        bolsaEl.classList.remove('mudou'); void bolsaEl.offsetWidth; bolsaEl.classList.add('mudou');
    }
    Moedas.bolsa = {
        el: bolsaEl,
        tem: () => currentIndex - voltando > 0,
        cabe: () => currentIndex < MOEDAS_MAX,
        /** Tira uma moeda da bolsa (para voar ao Clash). false = bolsa vazia. */
        tirar() {
            if (currentIndex - voltando <= 0) return false;
            currentIndex--; updateNumber(); updateAllRelicsDisabled(); updateCoinsDisplay();
            return true;
        },
        /** Guarda lugar para uma moeda que está voltando. false = bolsa cheia. */
        reservar() {
            if (currentIndex >= MOEDAS_MAX) return false;
            currentIndex++; voltando++; updateAllRelicsDisabled(); updateCoinsDisplay();
            return true;
        },
        chegou() { voltando = Math.max(0, voltando - 1); updateNumber(); }
    };
    function decreaseCoin(amount = 1) {
        let ok;
        if (currentIndex - amount >= 0) { currentIndex -= amount; updateNumber(); tocar(SONS.coinNormal); ok = true; }
        else { tocar(SONS.coinFail); ok = false; }
        updateAllRelicsDisabled(); updateCoinsDisplay();
        return ok;
    }
    function increaseCoin() {
        if (currentIndex < MOEDAS_MAX && lifeCurrent > 0 && sanityCurrent > 0) { currentIndex++; updateNumber(); tocar(SONS.coinNormal); }   // morto não ganha moedas
        else tocar(SONS.coinFail);
        updateAllRelicsDisabled(); updateCoinsDisplay();
    }

    /* ---------- VIDA / SANIDADE / ESCUDO ---------- */
    const lifeMax = V.vidaMax, sanityMax = V.sanidadeMax;
    let lifeCurrent = clamp(Mesa.get('vida', lifeMax), 0, lifeMax);
    let sanityCurrent = clamp(Mesa.get('sanidade', sanityMax), 0, sanityMax);
    let shieldCurrent = Math.max(0, Number(Mesa.get('escudo', 0)) || 0);
    let armaIdx = clamp(Mesa.get('arma', 0), 0, armas.length - 1);
    const arma = () => armaEmUso(armaIdx);
    let equipadas = [null, null];      // armas equipadas no inventário (slot grande 1 → arma 1, slot 2 → arma 2)

    const barsContainer = document.getElementById('barsContainer'), coinOverlay = document.getElementById('coinOverlay');
    const lifeFiller = document.getElementById('lifeFiller');
    const shieldFiller = document.getElementById('shieldFiller');
    const lifeText = document.getElementById('lifeText');
    const sanityFiller = document.getElementById('sanityFiller'), sanityText = document.getElementById('sanityText');
    const dicePanel = document.getElementById('dicePanel');
    const pecasVida = ['vidaPerfil', 'vidaBarras', 'vidaAtaque'].map(id => document.getElementById(id));

    /* ícone em cima do Shift_Button: o tipo (ou efeito) da arma do inventário; nos golpes, o do personagem
       (typeIcon) ou, no SOCO e no CHUTE, CONTUNDENTE */
    function visualDaArma(i) {
        const it = equipadas[i], w = armas[i];
        return { tipo: it ? tipoDoItem(it) : (w.typeIcon || IMG.DANO.CONTUNDENTE) };
    }
    /* A ARMA EM USO no lugar i (0 = SOCO · 1 = CHUTE).
       Arma do inventário no slot → SUBSTITUI o golpe do personagem: números de CATALOGO.ARMAS; os efeitos
       próprios do golpe (escudo no crítico, recuo…) não valem com ela.
       FALHA (%): cada arma e cada golpe tem a sua no catálogo; só o SOCO nunca erra. */
    const SOM_KAIO = 'audios/efeitos/personagens/kaio-thauan/';
    const ERRO = { imagem: C.A('personagens/kaio-thauan/armas/0.png'), som: C.A(SOM_KAIO + '026-battle-ui-make-ego-error-a-v1.wav') };
    function armaEmUso(i) {
        const w = armas[i], it = equipadas[i], n = it && C.ARMAS[it.catalogId];
        const falha = (n || C.GOLPES[w.name] || {}).falha || 0;
        const skill = n ? it.skill : (C.GOLPES[w.name] || {}).skill;
        const pontos = pontosDeDano(skill);                                             // LUTA, ARMAS…: somam no dano e no crítico
        const dodge = clamp((n ? n.dodge : w.dodge) + pontosDe(C.INFLUENCIA.DODGE), 0, 100);   // REFLEXOS: soma na % de desvio
        if (!n) return Object.assign({}, w, { falha, pontos, dodge });
        return {
            name: it.name, imagem: w.imagem, falha, pontos, dodge,
            damage: n.dano, critBonus: n.critico, critThreshold: n.limiar,
            attackSound: C.A(SOM_KAIO + (i === 1 ? 'chute.mp3' : 'soco.mp3')),
            dodgeSound: w.dodgeSound, shiftSound: w.shiftSound, switchSound: w.switchSound
        };
    }
    /* os números da arma em uso para o card: DANO e LIMIAR já com os pontos dos TESTES (é o que aparece no ataque) */
    function numerosEmUso() {
        const w = arma();
        return { dano: w.damage + w.pontos, critico: w.critBonus || 0, dodge: w.dodge, falha: w.falha, limiar: (w.critThreshold || (w.damage - Math.floor(w.damage * 0.1))) + w.pontos };
    }
    const cardDaArma = (it) => it ? { numeros: numerosEmUso(), id: it.catalogId || null, name: it.name, icon: it.icon, desc: it.desc || '', skill: it.skill || null, effect: it.effect || null, level: it.level || 1 } : null;
    function publicar() {
        const e = {
            vida: lifeCurrent, vidaMax: lifeMax, escudo: shieldCurrent,
            sanidade: sanityCurrent, sanidadeMax: sanityMax,
            moedas: currentIndex, moedasMax: MOEDAS_MAX,
            arma: armaIdx, armaNome: arma().name, armaImagem: armas[armaIdx].imagem,
            armaItem: (equipadas[armaIdx] && equipadas[armaIdx].icon) || null,   // arma do inventário equipada (ícone em cima da moldura Arma_Icon)
            armaCard: cardDaArma(equipadas[armaIdx]),
            armaTipo: visualDaArma(armaIdx).tipo,                                 // tipo de dano em cima do Shift_Button                             // o card dela: pendurado na mesa durante o turno (sessao.js)
            cargas: Object.assign({}, cargas),
            morto: lifeCurrent === 0 || sanityCurrent === 0
        };
        Mesa.set(e);
    }

    /* ---------- STAGGER ---------- */
    const staggerFlags = V.stagger.map(t => lifeCurrent <= t);
    function triggerStagger(nivel) {
        tocarUnico(SONS.stagger);
        pecasVida.forEach(p => { p.classList.remove('stagger-flash'); void p.offsetWidth; p.classList.add('stagger-flash'); });
        setTimeout(() => { pecasVida.forEach(p => p.classList.remove('stagger-flash')); }, 500);
        Mesa.evento('stagger', { nivel, limite: V.stagger[nivel - 1], vida: lifeCurrent, som: SONS.stagger });
    }
    /* itens que valem por estar no inventário (CATALOGO.EFEITOS → carregado) */
    const carregados = () => (window.invFunctions ? window.invFunctions.getSlots() : []).map(s => s && C.EFEITOS[s.catalogId]?.carregado).filter(Boolean);
    let staggerSeguros = Math.max(0, Number(Mesa.get('staggerSeguros', 0)) || 0);   // Colar de Diamante
    function seguraStagger() {
        if (carregados().some(c => c.semStagger)) return true;                       // Medalha de Archie
        if (staggerSeguros <= 0) return false;
        staggerSeguros--;
        Mesa.set({ staggerSeguros });
        tocar(SONS.escudoMenos);
        return true;
    }
    function checkStaggerThresholds() {
        V.stagger.forEach((limite, i) => {
            if (lifeCurrent <= limite && !staggerFlags[i]) { staggerFlags[i] = true; if (!seguraStagger()) triggerStagger(i + 1); }
            else if (lifeCurrent > limite) staggerFlags[i] = false;
        });
    }

    function updatePulseEffects() {
        lifeFiller.classList.remove('pulse-low', 'pulse-medium', 'pulse-high');
        sanityFiller.classList.remove('pulse-low', 'pulse-medium', 'pulse-high');
        if (lifeCurrent <= 10) lifeFiller.classList.add('pulse-high');
        else if (lifeCurrent <= 20) lifeFiller.classList.add('pulse-medium');
        else if (lifeCurrent <= 30) lifeFiller.classList.add('pulse-low');
        if (sanityCurrent <= 10) sanityFiller.classList.add('pulse-high');
        else if (sanityCurrent <= 20) sanityFiller.classList.add('pulse-medium');
        else if (sanityCurrent <= 30) sanityFiller.classList.add('pulse-low');
    }
    /* MORREU: a bolsa esvazia (reviver não devolve) */
    function perderMoedas() {
        if (!currentIndex) return;
        currentIndex = voltando = 0;
        updateNumber(); updateAllRelicsDisabled(); updateCoinsDisplay();
    }
    function updateDeathEffect() {
        if (lifeCurrent === 0 || sanityCurrent === 0) { barsContainer.classList.add('death'); coinOverlay.classList.add('death'); dicePanel.classList.add('disabled'); perderMoedas(); }
        else { barsContainer.classList.remove('death'); coinOverlay.classList.remove('death'); dicePanel.classList.remove('disabled'); }
    }
    function updateLife() {
        lifeText.innerText = (lifeCurrent + shieldCurrent) + '/' + lifeMax;
        let lifePerc = lifeCurrent / lifeMax;
        const shieldPerc = shieldCurrent / lifeMax;
        if (lifePerc + shieldPerc > 1) { lifePerc = 1 - shieldPerc; if (lifePerc < 0) lifePerc = 0; }
        lifeFiller.style.width = (lifePerc * 100) + '%';
        shieldFiller.style.left = (lifePerc * 100) + '%';
        shieldFiller.style.width = (shieldPerc * 100) + '%';
        updatePulseEffects();
        updateDeathEffect();
        checkStaggerThresholds();
        document.getElementById('lifeVal').textContent = (lifeCurrent + shieldCurrent) + '/' + lifeMax;
        publicar();
    }
    function updateSanity() {
        sanityText.innerText = sanityCurrent + '/' + sanityMax;
        sanityFiller.style.width = (sanityCurrent / sanityMax * 100) + '%';
        updatePulseEffects();
        updateDeathEffect();
        document.getElementById('sanityVal').textContent = sanityCurrent + '/' + sanityMax;
        publicar();
    }
    function updateCoinsDisplay() {
        Loja.atualizar();
        document.getElementById('coinsVal').textContent = currentIndex + '/' + MOEDAS_MAX;
        publicar();
    }

    /* ---------- TOOLTIPS (posição no palco 1920×1080) ---------- */
    function posicionarAcima(tt, e) {
        const p = Palco.ponto(e);
        let left = p.x + 10, top = p.y - tt.offsetHeight - 10;
        if (left + tt.offsetWidth > Palco.W) left = p.x - tt.offsetWidth - 10;
        if (top < 0) top = p.y + 10;
        tt.style.left = left + 'px'; tt.style.top = top + 'px';
    }
    const profileTooltip = document.getElementById('profileTooltip');
    function showProfileTooltip(e) {
        tocar(SONS.tooltip);
        document.getElementById('lifeVal').textContent = (lifeCurrent + shieldCurrent) + '/' + lifeMax;
        document.getElementById('sanityVal').textContent = sanityCurrent + '/' + sanityMax;
        document.getElementById('coinsVal').textContent = currentIndex + '/' + MOEDAS_MAX;
        abrirPopup(profileTooltip);
        posicionarAcima(profileTooltip, e);
    }
    function hideProfileTooltip() { profileTooltip.classList.remove('show'); }

    /* ---------- RELÍQUIAS DO INVENTÁRIO nos 4 lugares ----------
       Slot 1–4 do inventário → lugar 1–4. Enquanto está lá, ela fica no lugar da relíquia do personagem:
       clique (ou tecla 1–4) = usar, igual ao botão direito no inventário (sem moedas nem recarga). */
    const postas = {};                 // hab1…hab4 → item do inventário
    ReliquiaBotao.atualizar = (lista) => {
        reliquias.forEach((r, i) => {
            const item = lista[i] || null, el = document.getElementById(r.id);
            if (postas[r.id] === item || !el) return;
            postas[r.id] = item;
            const icone = document.getElementById(r.id + 'Item');
            document.getElementById(r.id + 'Image').src = item ? IMG.RELIQUIA_SLOT : r.imagem;
            if (item) icone.src = item.icon; else icone.removeAttribute('src');
            icone.hidden = !item;
            el.classList.toggle('com-item', !!item);
            updateRelicDisabledState(r.id);
        });
    };

    /* ---------- RELÍQUIAS: cargas e bloqueio ---------- */
    const cargasSalvas = Mesa.get('cargas', {}) || {};
    const cargas = {};
    reliquias.forEach(r => { if (r.cargas) cargas[r.id] = clamp(cargasSalvas[r.id] ?? r.cargas, 0, r.cargas); });

    function updateChargesDisplay(habId) {
        const r = relicsMap[habId];
        const cont = document.getElementById(habId + 'Charges');
        if (!r || !r.cargas || !cont) return;
        cont.innerHTML = '';
        for (let i = 0; i < r.cargas; i++) {
            const dot = document.createElement('div');
            dot.className = 'charge-dot';
            if (i >= cargas[habId]) dot.classList.add('empty');
            cont.appendChild(dot);
        }
        updateRelicDisabledState(habId);
    }
    /* lugar VAZIO (sem relíquia do inventário e sem relíquia própria do personagem): não faz nada, nem abre popup */
    const vazia = (habId) => !postas[habId] && !relicsMap[habId]?.effect && !relicsMap[habId]?.curse;
    function updateRelicDisabledState(habId) {
        const relic = document.getElementById(habId); if (!relic) return;
        relic.classList.toggle('vazia', vazia(habId));
        if (vazia(habId)) { relic.classList.remove('disabled'); return; }
        if (postas[habId]) { relic.classList.remove('disabled'); return; }      // relíquia do inventário: não gasta moedas
        const r = relicsMap[habId];
        const cost = r?.coinCost || 0;
        let isDisabled = currentIndex < cost;
        if (r?.cargas) isDisabled = isDisabled || cargas[habId] <= 0;
        relic.classList.toggle('disabled', isDisabled);
    }
    function updateAllRelicsDisabled() { reliquias.forEach(r => updateRelicDisabledState(r.id)); }
    function updateAllCharges() { reliquias.forEach(r => updateChargesDisplay(r.id)); }

    /* ---------- COOLDOWNS ---------- */
    const cooldownState = {};
    reliquias.forEach(r => {
        const canvas = document.getElementById('cooldown-' + r.id);
        const container = document.getElementById(r.id);
        const ctx = canvas.getContext('2d');
        const imageUrl = r.imagem;
        canvas.style.webkitMaskImage = `url('${imageUrl}')`;
        canvas.style.maskImage = `url('${imageUrl}')`;
        function resizeCanvas() { canvas.width = container.offsetWidth || 105; canvas.height = container.offsetHeight || 105; }
        resizeCanvas();
        cooldownState[r.id] = {
            active: false, startTime: 0, duration: 0, canvas, ctx, animationFrame: null,
            start(duracaoSegundos) {
                if (this.active) return;
                this.duration = duracaoSegundos * 1000;
                resizeCanvas();
                this.active = true; this.startTime = Date.now();
                canvas.style.display = 'block';
                this.animate();
            },
            animate() {
                if (!this.active) return;
                const elapsed = Date.now() - this.startTime;
                const remaining = Math.max(0, this.duration - elapsed);
                const fraction = remaining / this.duration;
                const w = this.canvas.width, h = this.canvas.height, radius = Math.min(w, h) / 2, cx = w / 2, cy = h / 2;
                this.ctx.clearRect(0, 0, w, h);
                if (fraction <= 0) {
                    this.active = false; this.canvas.style.display = 'none';
                    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
                    Mesa.evento('reliquia-pronta', { id: r.id, nome: r.nome });
                    return;
                }
                this.ctx.beginPath();
                const startAngle = -Math.PI / 2, endAngle = startAngle + (Math.PI * 2 * fraction);
                this.ctx.moveTo(cx, cy); this.ctx.arc(cx, cy, radius, startAngle, endAngle); this.ctx.closePath();
                this.ctx.fillStyle = 'rgba(0,0,0,0.6)'; this.ctx.fill();
                this.animationFrame = requestAnimationFrame(this.animate.bind(this));
            }
        };
    });

    /* ---------- RESET (segurar H por 3s) ---------- */
    let resetTimeout = null;
    function performReset() {
        lifeCurrent = lifeMax; sanityCurrent = sanityMax; shieldCurrent = 0;
        staggerSeguros = 0; Mesa.set({ staggerSeguros });
        V.stagger.forEach((_, i) => { staggerFlags[i] = false; });
        currentIndex = V.moedasIniciais; updateNumber();
        reliquias.forEach(r => { if (r.cargas) cargas[r.id] = r.cargas; });
        for (const hid in cooldownState) {
            const st = cooldownState[hid];
            if (st.active) { st.active = false; st.canvas.style.display = 'none'; if (st.animationFrame) cancelAnimationFrame(st.animationFrame); st.animationFrame = null; }
        }
        updateLife(); updateSanity(); updateCoinsDisplay();
        updateAllCharges(); updateAllRelicsDisabled();
        tocar(SONS.reset);
        Mesa.evento('reset', {});
    }
    document.addEventListener('keydown', (e) => {
        if (Palco.aba !== 'ficha' || Palco.digitando()) return;
        if (e.key.toLowerCase() === 'h' && !resetTimeout) { resetTimeout = setTimeout(() => { performReset(); resetTimeout = null; }, 3000); }
    });
    document.addEventListener('keyup', (e) => {
        if (e.key.toLowerCase() === 'h' && resetTimeout) { clearTimeout(resetTimeout); resetTimeout = null; }
    });

    /* ---------- ARMA PRINCIPAL ---------- */
    const mainImage = document.getElementById('mainImage');
    const mainTooltip = document.getElementById('mainTooltip');
    /* ARMA EQUIPADA no inventário (slot grande 1 → arma 1, slot 2 → arma 2):
       o botão vira a moldura Arma_Icon com o ícone da arma por cima */
    const mainArmaItem = document.getElementById('mainArmaItem');
    const mainArmaTipo = document.getElementById('mainArmaTipo');
    const mainArmaShift = document.getElementById('mainArmaShift');
    function mostrarArma() {
        const item = equipadas[armaIdx];
        mainImage.src = item ? IMG.ARMAS.BASE : arma().imagem;
        if (item && item.icon) { mainArmaItem.src = item.icon; mainArmaItem.alt = item.name || ''; mainArmaItem.hidden = false; }
        else { mainArmaItem.hidden = true; mainArmaItem.removeAttribute('src'); }
        /* CAMADAS (de baixo para cima): Arma_Icon · arma do inventário · Shift_Button · tipo de dano.
            SOCO, CHUTE e armas: todos levam o Shift_Button por cima e, em cima dele, o tipo (Corte · Perfuração · Contundente, ou o efeito das ESPECIAIS). */
        const v = visualDaArma(armaIdx);
        mainArmaShift.hidden = false;
        if (v.tipo) { if (mainArmaTipo.getAttribute('src') !== v.tipo) mainArmaTipo.src = v.tipo; mainArmaTipo.hidden = false; }
        else { mainArmaTipo.hidden = true; mainArmaTipo.removeAttribute('src'); }
    }
    ArmaBotao.atualizar = (lista) => {
        const nova = [lista[0] || null, lista[1] || null];
        if (nova[0]?.catalogId === equipadas[0]?.catalogId && nova[1]?.catalogId === equipadas[1]?.catalogId) return;
        equipadas = nova;
        mostrarArma();
        publicar();                    // a arma em cima do ícone na mesa muda junto
    };
    /* efeitos da arma do inventário em uso: Tremor, Queimadura… ({} = nenhum) */
    const efeitoDaArma = () => (equipadas[armaIdx] && C.EFEITOS[equipadas[armaIdx].catalogId]) || {};
    mostrarArma();

    /* botão direito no botão de ataque: o CARD da arma em uso (do inventário ou o golpe do personagem) */
    function updateMainTooltipContent() {
        const wep = arma(), it = equipadas[armaIdx];
        const card = it || Object.assign({ name: wep.name, icon: wep.imagem, level: 1, desc: '' }, C.GOLPES[wep.name]);
        /* DANO e LIMIAR já com os pontos dos TESTES: é o número que aparece no ataque */
        mainTooltip.innerHTML = htmlCard(card, htmlNumeros(numerosEmUso()), true) + (wep.falha ? '' : '<div class="card-falha">NUNCA ERRA</div>');      // só o SOCO
    }
    function showMainTooltip(event) {
        tocar(SONS.tooltip);
        updateMainTooltipContent();
        abrirPopup(mainTooltip);
        posicionarAcima(mainTooltip, event);
    }
    /* fundo do card e desenhos dos golpes já carregados na primeira abertura */
    [C.ASSETS.CARD_BG, C.ASSETS.SKILL_BADGE_BG, ...armas.map(w => C.GOLPES[w.name] && C.GOLPES[w.name].icon)].filter(Boolean).forEach(u => { new Image().src = u; });
    function hideMainTooltip() { mainTooltip.classList.remove('show'); }

    /* ---------- TOOLTIP RELÍQUIAS ---------- */
    const habTooltip = document.getElementById('habTooltip');
    function showHabTooltip(habId, event) {
        if (vazia(habId)) { esconderTooltips(); return; }
        tocar(SONS.tooltip);
        const data = relicsMap[habId], item = postas[habId];
        if (!data) return;
        const partes = [data.effect && `<div>${data.effect}</div>`, data.curse && `<div class="cp-maldicao">MALDIÇÃO: ${data.curse}</div>`].filter(Boolean);
        habTooltip.innerHTML = item ? htmlCard(item, htmlNumerosItem(item.catalogId)) : htmlCard(
            { name: data.nome, icon: data.imagem, html: partes.join(''), efeitoIcone: data.pecadoIcon },
            htmlFaixa([['CUSTO', `${data.coinCost}<img src="${IMG.MOEDA_BOLSA}" alt="moedas">`], ['RECARGA', data.cooldownSec + 's'],
                ...(data.cargas ? [['CARGAS', `${cargas[habId]}/${data.cargas}`]] : [])]));
        abrirPopup(habTooltip);
        posicionarAcima(habTooltip, event);
    }
    function hideHabTooltip() { habTooltip.classList.remove('show'); }

    /* ---------- USAR RELÍQUIA ---------- */
    function useRelic(habId) {
        if (vazia(habId)) return;
        if (postas[habId]) { window.invFunctions.usarReliquia(reliquias.findIndex(r => r.id === habId)); return; }
        const data = relicsMap[habId];
        if (!data) return;
        const state = cooldownState[habId];
        if (state && state.active) return;
        if (!podeAgirNaMesa()) return;                        // turno de outro jogador: não usa relíquia
        if (currentIndex < data.coinCost) { tocar(SONS.coinFail); return; }
        if (data.cargas && cargas[habId] <= 0) { tocar(SONS.coinFail); return; }
        if (!decreaseCoin(data.coinCost)) return;
        if (data.cargas) { cargas[habId]--; updateChargesDisplay(habId); publicar(); }
        updateAllRelicsDisabled();
        const som = data.audioUse || SONS.coinNormal;
        tocar(som);
        state.start(data.cooldownSec);
        Mesa.evento('reliquia', { id: habId, nome: data.nome, imagem: data.imagem, custo: data.coinCost, recarga: data.cooldownSec, cargas: data.cargas ? cargas[habId] : null, som });
    }

    /* ---------- TECLA J (recarrega relíquias com cargas) ---------- */
    let jTimer = null;
    const faltaCarga = () => reliquias.some(r => r.cargas && cargas[r.id] < r.cargas);
    function addOneCharge() {
        const r = reliquias.find(x => x.cargas && cargas[x.id] < x.cargas);
        if (!r) { pararJ(); return; }
        cargas[r.id]++;
        updateChargesDisplay(r.id);
        updateAllRelicsDisabled();
        publicar();
        tocar(SONS.reset);
        if (!faltaCarga()) pararJ();
    }
    function pararJ() { if (jTimer) { clearTimeout(jTimer); clearInterval(jTimer); jTimer = null; } }
    document.addEventListener('keydown', (e) => {
        if (Palco.aba !== 'ficha' || Palco.digitando()) return;
        if (dicePanel.classList.contains('disabled')) return;
        if (e.key.toLowerCase() !== 'j') return;
        e.preventDefault();
        if (jTimer || !faltaCarga()) return;
        jTimer = setTimeout(() => {
            addOneCharge();
            if (faltaCarga()) jTimer = setInterval(addOneCharge, 3000);
            else jTimer = null;
        }, 3000);
    });
    document.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'j') pararJ(); });

    /* ---------- CLIQUES ---------- */
    const mainContainer = document.getElementById('mainDice');

    coinOverlay.addEventListener('contextmenu', (e) => { e.preventDefault(); hideMainTooltip(); hideHabTooltip(); showProfileTooltip(e); });
    barsContainer.addEventListener('contextmenu', (e) => { e.preventDefault(); hideMainTooltip(); hideHabTooltip(); showProfileTooltip(e); });
    mainContainer.addEventListener('contextmenu', (e) => { e.preventDefault(); hideProfileTooltip(); hideHabTooltip(); showMainTooltip(e); });
    document.querySelectorAll('.mod-vida .hab-dice').forEach(el => { el.addEventListener('contextmenu', (e) => { e.preventDefault(); hideProfileTooltip(); hideMainTooltip(); showHabTooltip(el.id, e); }); });

    /* O valor do dano aparece no botão da arma (como no LifeBar original)
       E TAMBÉM sobe em cima da peça do personagem no tabuleiro (sessao.js). */
    const mainDigits = document.getElementById('mainDigits');
    let digitosTimer = null, digitosFade = null;
    [...Object.values(IMG.DIGITOS), IMG.CRITICO].forEach(u => { new Image().src = u; });   // já carregados no primeiro ataque
    const digitosHtml = (valor) => String(valor).split('').map(d => `<img class="digit-img" src="${IMG.DIGITOS[d]}" alt="${d}">`).join('');
    /* imagem = só o ícone (erro) · critico = ícone do CRÍTICO à esquerda e o dano em VERMELHO à direita */
    function mostrarNoBotao(valor, imagem, critico) {
        clearTimeout(digitosTimer); clearTimeout(digitosFade);
        mainDigits.classList.remove('show', 'fade-out');
        mainDigits.classList.toggle('critico', !!critico);
        mainDigits.innerHTML = critico
            ? `<img class="critico-icone" src="${IMG.CRITICO}" alt="CRÍTICO"><span class="critico-valor">${digitosHtml(valor)}</span>`
            : imagem
            ? `<img class="digit-img critical-img" src="${imagem}" alt="">`
            : digitosHtml(valor);
        void mainDigits.offsetWidth;
        mainDigits.classList.add('show');
        mainImage.classList.add('darken');
        digitosTimer = setTimeout(() => {
            mainDigits.classList.remove('show'); mainDigits.classList.add('fade-out');
            mainImage.classList.remove('darken');
            digitosFade = setTimeout(() => mainDigits.classList.remove('fade-out'), 800);
        }, 2500);
    }
    /* som de ataque: um só ou uma lista (sorteia um) */
    const somDe = (s) => Array.isArray(s) ? s[Math.floor(Math.random() * s.length)] : s;
    function atacar() {
        const wep = arma();
        if (errou(wep)) {
            mostrarNoBotao(null, ERRO.imagem);
            tocar(ERRO.som);
            Mesa.evento('ataque', { arma: wep.name, valor: 0, falha: true, critico: false, som: ERRO.som, falhaImagem: ERRO.imagem });
            return;
        }
        if (wep.custoVida) applyDamage(wep.custoVida);          // recuo: perde vida a cada ataque (ex.: PARABELLUM)
        const n = randomInt(1, wep.damage);
        const crit = isCritical(n, wep);
        const ef = efeitoDaArma();
        const total = Math.max(1, (crit ? wep.damage + (wep.critBonus || 0) : n) + wep.pontos);   // crítico = dano máximo + bônus · os PONTOS somam nos dois
        mostrarNoBotao(total, null, crit);
        const som = crit ? SONS.critical : somDe(wep.attackSound);
        tocar(som);
        if (crit && wep.aoCritico) {                             // ex.: +5 de escudo · +1 ponto de Wrath
            if (wep.aoCritico.escudo) increaseShield(wep.aoCritico.escudo);
            if (wep.aoCritico.pecado && window.sinFunctions) window.sinFunctions.addValue(wep.aoCritico.pecado, wep.aoCritico.pontos || 1);
        }
        if (crit && ef.criticoVida && lifeCurrent > 0 && lifeCurrent < lifeMax) increaseLife(ef.criticoVida);
        Mesa.evento('ataque', { arma: wep.name, valor: total, dado: n, critico: crit, som: som || null });
        /* efeitos no inimigo (Tremor, Queimadura…): sobem escritos na mesa logo depois do número */
        const avisos = [ef, ...carregados()].flatMap(x => [x.acerto, crit && x.critico]).filter(Boolean);
        if (avisos.length) setTimeout(() => Mesa.evento('aviso', { textos: avisos }), 900);
    }

    mainContainer.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return; e.preventDefault();
        if (dicePanel.classList.contains('disabled')) return;
        if (e.ctrlKey) {
            if (!podeTrocarArma()) return;                    // corrente feita: troca só no round de estratégia
            const antes = arma();
            armaIdx = (armaIdx + 1) % armas.length;
            mostrarArma();
            tocar(antes.switchSound);
            publicar();
            Mesa.evento('troca-arma', { arma: arma().name, som: antes.switchSound || null });
            return;
        }
        if (!podeAgirNaMesa()) return;                        // turno de outro jogador: não ataca
        atacar();
    });
    mainContainer.addEventListener('touchstart', (e) => {
        e.preventDefault(); if (dicePanel.classList.contains('disabled')) return;
        if (!podeAgirNaMesa()) return;
        atacar();
    });

    reliquias.forEach(rel => {
        const el = document.getElementById(rel.id);
        if (!el) return;
        el.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            if (dicePanel.classList.contains('disabled')) return;
            useRelic(rel.id);
        });
        el.addEventListener('touchstart', (e) => { e.preventDefault(); if (dicePanel.classList.contains('disabled')) return; useRelic(rel.id); });
    });

    document.addEventListener('keydown', (e) => {
        if (Palco.aba !== 'ficha' || Palco.digitando()) return;
        if (dicePanel.classList.contains('disabled')) return;
        if (e.code.startsWith('Digit') && !e.ctrlKey && !e.altKey && !e.metaKey) {
            const r = reliquias[parseInt(e.code.slice(-1), 10) - 1];
            if (r) { e.preventDefault(); useRelic(r.id); }
        }
    });

    document.addEventListener('mousedown', (e) => { if (e.button === 0) { hideMainTooltip(); hideHabTooltip(); hideProfileTooltip(); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hideMainTooltip(); hideHabTooltip(); hideProfileTooltip(); } });
    document.querySelectorAll('.mod-vida img').forEach(img => img.addEventListener('contextmenu', e => e.preventDefault()));

    /* ---------- TECLAS DE CONTROLE ---------- */
    window.addEventListener('keydown', (e) => {
        if (Palco.aba !== 'ficha' || Palco.digitando()) return;
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const key = e.key.toLowerCase();
        if (['q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 't'].includes(key)) e.preventDefault();
        if (key === 'q') applyDamage(10);
        else if (key === 'w') applyDamage(1);
        else if (key === 'e') increaseLife(1);
        else if (key === 'r') increaseLife(10);
        else if (key === 'a') decreaseSanity(10);
        else if (key === 's') decreaseSanity(1);
        else if (key === 'd') increaseSanity(1);
        else if (key === 'f') increaseSanity(10);
        else if (key === 't') increaseShield(1);
    });

    /* ---------- DANO E CURA ---------- */
    function applyDamage(amount) {
        if (lifeCurrent === 0) { tocar(SONS.coinFail); return; }
        let remaining = amount;
        let shieldHit = false, lifeHit = false;
        if (shieldCurrent > 0) {
            if (shieldCurrent >= remaining) { shieldCurrent -= remaining; remaining = 0; }
            else { remaining -= shieldCurrent; shieldCurrent = 0; }
            shieldHit = true;
        }
        if (remaining > 0) {
            const newLife = Math.max(0, lifeCurrent - remaining);
            if (newLife !== lifeCurrent) { lifeCurrent = newLife; lifeHit = true; }
        }
        if (shieldHit) tocar(SONS.escudoMenos);
        if (lifeHit) {
            if (lifeCurrent === 0) tocar(SONS.coinFail);
            else tocarUnico(SONS.vidaMenos);
        }
        updateLife();
    }
    function increaseLife(amount) {
        const newVal = Math.min(lifeMax, lifeCurrent + amount);
        if (newVal !== lifeCurrent) {
            lifeCurrent = newVal;
            updateLife();
            tocarUnico(amount === 1 ? SONS.vidaMaisUm : SONS.vidaMais);
        } else tocar(SONS.coinFail);
    }
    function decreaseSanity(amount) {
        if (carregados().some(c => c.sanidadePelaMetade)) amount = Math.ceil(amount / 2);   // Companheiro de Pelúcia
        const newVal = Math.max(0, sanityCurrent - amount);
        if (newVal !== sanityCurrent) {
            sanityCurrent = newVal;
            updateSanity();
            if (newVal === 0) tocar(SONS.coinFail);
            else tocarUnico(SONS.sanidadeMenos);
        } else tocar(SONS.coinFail);
    }
    function increaseSanity(amount) {
        const newVal = Math.min(sanityMax, sanityCurrent + amount);
        if (newVal !== sanityCurrent) {
            sanityCurrent = newVal;
            updateSanity();
            tocarUnico(SONS.vidaMais);
        } else tocar(SONS.coinFail);
    }
    function increaseShield(amount) {
        shieldCurrent += amount;
        updateLife();
        tocar(SONS.escudoMais);
    }

    /* ---------- ITENS (CATALOGO.EFEITOS) ---------- */
    Object.assign(Vitais, {
        morto: () => lifeCurrent === 0,
        moedas: () => currentIndex,
        moedasMax: MOEDAS_MAX,
        /** Compra na LOJA. false = moedas insuficientes. */
        pagar: (n) => decreaseCoin(n),
        /** Botões + e − do INVENTÁRIO: põe ou tira uma moeda. */
        mudarMoedas(delta) { if (delta > 0) increaseCoin(); else decreaseCoin(1); },
        /** Cupom Violeta: as moedas da compra voltam. */
        devolver(n) { currentIndex = Math.min(MOEDAS_MAX, currentIndex + n); updateNumber(); updateAllRelicsDisabled(); updateCoinsDisplay(); },
        publicar,                       // os pontos dos TESTES mudaram: o card na mesa muda junto
        /** Tem algo a ganhar com esse efeito? (vida cheia e item só de vida = não gasta o item) */
        aproveita: (ef) => Boolean((ef.vida && lifeCurrent < lifeMax) || (ef.sanidade && sanityCurrent < sanityMax)
            || ef.escudo || ef.lunacy || (ef.moedas && currentIndex < MOEDAS_MAX)),
        /** Vida, sanidade, escudo, moedas e Lunacy. Morto não recebe (só o Kit Médico revive). */
        aplicar(ef) {
            if (lifeCurrent === 0) return;
            if (ef.bloqueiaStagger) { staggerSeguros += ef.bloqueiaStagger; Mesa.set({ staggerSeguros }); }
            if (ef.vida && lifeCurrent < lifeMax) increaseLife(ef.vida);
            if (ef.sanidade && sanityCurrent < sanityMax) increaseSanity(ef.sanidade);
            if (ef.escudo) increaseShield(ef.escudo);
            if (ef.moedas && currentIndex < MOEDAS_MAX) {
                currentIndex = Math.min(MOEDAS_MAX, currentIndex + ef.moedas);
                updateNumber(); updateAllRelicsDisabled(); updateCoinsDisplay(); tocar(SONS.coinNormal);
            }
            if (ef.lunacy) { window.updateLunacysBalance((Number(Mesa.get('lunacy', 0)) || 0) + ef.lunacy); if (!ef.moedas) tocar(SONS.coinNormal); }
        },
        reviver(vida) { if (lifeCurrent === 0) { lifeCurrent = Math.min(lifeMax, vida); updateLife(); tocarUnico(SONS.vidaMais); } },
        mostrarDano: (valor, critico) => mostrarNoBotao(valor, null, critico)
    });

    /* ---------- INÍCIO ---------- */
    updateNumber();
    updateLife();
    updateSanity();
    updateCoinsDisplay();
    updateAllCharges();
    updateAllRelicsDisabled();
})();

/* ==================================================================
   DADOS D4 · D6 · D12 · D20 (código original adaptado)
   ================================================================== */
(function iniciarDados() {
    const NIVEL_DO_DADO = { D4: 1, D6: 2, D12: 3, D20: 4 };

    const tooltip = document.getElementById('diceTooltip');

    function showDiceTooltip(diceName, maxValue, event) {
        tocar(SONS.tooltip);
        tooltip.innerHTML = htmlCard(
            { name: `DADO ${diceName}`, icon: C.DICE[diceName].botao, level: NIVEL_DO_DADO[diceName], desc: `Joga um dado de ${maxValue} lados em cima da mesa. O maior valor é CRÍTICO.` },
            htmlFaixa([['MENOR', 1], ['MAIOR', maxValue], ['CRÍTICO', maxValue, 'cn-critico']]));
        abrirPopup(tooltip);
        positionTooltip(event, tooltip);
    }
    function hideTooltip() { tooltip.classList.remove('show'); }
    function positionTooltip(event, el) {
        const p = Palco.ponto(event);
        let left = p.x + 15, top = p.y - el.offsetHeight / 2;
        if (left + el.offsetWidth + 10 > Palco.W) left = p.x - el.offsetWidth - 15;
        if (left < 10) left = 10;
        if (top < 10) top = 10;
        if (top + el.offsetHeight > Palco.H - 10) top = Palco.H - el.offsetHeight - 10;
        el.style.left = left + 'px'; el.style.top = top + 'px';
    }

    /* O dado sai do painel e CAI NA MESA (ChaoMesa, via sessao.js) com o
       resultado em cima dele; o som toca quando ele bate no Grid. */
    function rolar(dice, image) {
        if (!podeJogarNaMesa()) return;                      // turno de outro jogador: não joga dado
        const number = randomInt(dice.min, dice.max);
        const isCritical = (number === dice.max);
        image.classList.add('darken');
        setTimeout(() => image.classList.remove('darken'), 220);
        Mesa.evento('dado', { dado: dice.name, valor: number, critico: isCritical });
    }

    [
        { id: 'diceD4', name: 'D4', min: 1, max: 4 },
        { id: 'diceD6', name: 'D6', min: 1, max: 6 },
        { id: 'diceD12', name: 'D12', min: 1, max: 12 },
        { id: 'diceD20', name: 'D20', min: 1, max: 20 }
    ].forEach(dice => {
        const container = document.getElementById(dice.id);
        const image = container.querySelector('.dice-image');
        container.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            rolar(dice, image);
        });
        container.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            hideTooltip();
            showDiceTooltip(dice.name, dice.max, e);
        });
        let touchTimer = null;
        container.addEventListener('touchstart', (e) => {
            e.preventDefault();
            touchTimer = setTimeout(() => {
                const touch = e.touches[0];
                hideTooltip();
                showDiceTooltip(dice.name, dice.max, { clientX: touch.clientX, clientY: touch.clientY });
                touchTimer = null;
            }, 500);
        });
        container.addEventListener('touchend', () => {
            if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; rolar(dice, image); }
        });
        container.addEventListener('touchmove', () => { if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; } });
    });

    document.addEventListener('mousedown', (e) => { if (e.button === 0) hideTooltip(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTooltip(); });
    document.addEventListener('touchstart', (e) => { if (!e.target.closest || !e.target.closest('.dice-button')) hideTooltip(); });
    document.querySelectorAll('.mod-dados .dice-image').forEach(img => img.addEventListener('contextmenu', e => e.preventDefault()));
})();

/* ==================================================================
   CLASH COIN (código original adaptado)
   ================================================================== */
(function iniciarClash() {
    const ICON_CARA = IMG.CLASH.CARA, ICON_COROA = IMG.CLASH.COROA;
    const ICON_GOLDEN = IMG.CLASH.GOLDEN, ICON_BROKEN = IMG.CLASH.BROKEN;

    const coinButton = document.getElementById('coinFlipButton');
    const coinImage = document.getElementById('coinImage');
    const tooltipEl = document.getElementById('statsTooltip');

    /* (As MOEDAS EXTRAS em volta do Clash Coin saíram: o Clash só joga a moeda.
        Moedas que estavam salvas como extras voltam para a bolsa.) */
    for (let n = clamp(Mesa.get('clashExtras', 0), 0, 5); n > 0; n--) { if (Moedas.bolsa && Moedas.bolsa.reservar()) Moedas.bolsa.chegou(); }
    if (Mesa.get('clashExtras', 0)) Mesa.set({ clashExtras: 0 });
    let isFlipping = false;
    let darkenTimeout = null, touchTimer = null, storedTouch = null;

    function playRandomNormalSound() { const s = SONS.clashNormais[Math.floor(Math.random() * SONS.clashNormais.length)]; tocar(s, 0.9); return s; }

    function applyDarkenEffect() {
        if (darkenTimeout) clearTimeout(darkenTimeout);
        coinImage.classList.add('coin-darken');
        darkenTimeout = setTimeout(() => coinImage.classList.remove('coin-darken'), 150);
    }

    function performCoinFlip() {
        if (isFlipping) return;
        if (!podeJogarNaMesa()) return;                      // turno de outro jogador: não joga moeda
        isFlipping = true;
        const roll = Math.floor(Math.random() * 21);
        let resultType;
        if (roll === 0) resultType = 'broken';
        else if (roll === 20) resultType = 'golden';
        else resultType = Math.random() < 0.5 ? 'cara' : 'coroa';
        /* DUAS PARTES:
           1) o CLIQUE: sempre o mesmo som de cara/coroa, seja qual for o resultado;
           2) a QUEDA: a moeda gira até a mesa e, ao revelar o resultado, toca o
              som da golden/broken (ChaoMesa.moeda) — cara e coroa não tocam mais nada.
           SEM SPOILER: o botão fica SEMPRE com o ícone de COROA (nunca mostra
           o resultado); o resultado só aparece na moeda que cai na mesa. */
        const somClique = playRandomNormalSound();
        Mesa.evento('clash', { resultado: resultType, som: somClique });
        Mesa.set({ clashUltimo: resultType });

        applyDarkenEffect();

        setTimeout(() => { isFlipping = false; }, 380);
    }

    const PERCENT_CARA = ((19 / 2) / 21) * 100;
    const PERCENT_COROA = ((19 / 2) / 21) * 100;
    const PERCENT_GOLDEN = (1 / 21) * 100;
    const PERCENT_BROKEN = (1 / 21) * 100;
    const formatPercent = (v) => v.toFixed(1) + '%';
    function buildTooltipContent() {
        tooltipEl.innerHTML = htmlCard(
            { name: 'CLASH COIN', icon: ICON_COROA, desc: 'A moeda que decide os confrontos. GOLDEN e BROKEN são os resultados raros.' },
            htmlFaixa([['CARA', formatPercent(PERCENT_CARA)], ['COROA', formatPercent(PERCENT_COROA)], ['GOLDEN', formatPercent(PERCENT_GOLDEN)], ['BROKEN', formatPercent(PERCENT_BROKEN), 'cn-critico']]));
    }
    function positionTooltip(clientX, clientY) {
        const p = Palco.ponto({ clientX, clientY });
        const w = tooltipEl.offsetWidth, h = tooltipEl.offsetHeight;
        let left = p.x + 15, top = p.y - h / 2;
        if (left + w + 10 > Palco.W) left = p.x - w - 15;
        if (left < 10) left = 10;
        if (left + w > Palco.W - 10) left = Palco.W - w - 10;
        if (top < 10) top = 10;
        if (top + h > Palco.H - 10) top = Palco.H - h - 10;
        tooltipEl.style.left = left + 'px'; tooltipEl.style.top = top + 'px';
    }
    function showStatsTooltip(clientX, clientY) {
        tocar(SONS.tooltip, 0.5);
        buildTooltipContent();
        abrirPopup(tooltipEl);
        positionTooltip(clientX, clientY);
    }
    function hideTooltip() { tooltipEl.classList.remove('show'); }

    function handleClick(e) {
        e.preventDefault();
        if (isFlipping) return;
        performCoinFlip();
    }
    function onTouchEnd(e) {
        e.preventDefault();
        if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; }
        if (!isFlipping) performCoinFlip(false);
        storedTouch = null;
    }
    function onTouchStart(e) {
        e.preventDefault();
        storedTouch = e.touches[0];
        touchTimer = setTimeout(() => {
            if (storedTouch) { hideTooltip(); showStatsTooltip(storedTouch.clientX, storedTouch.clientY); }
            touchTimer = null;
        }, 500);
    }
    function onTouchMove() { if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; } }
    function handleContext(e) {
        e.preventDefault();
        hideTooltip();
        showStatsTooltip(e.clientX, e.clientY);
    }
    const isCoinElement = (t) => !!(t && t.closest && t.closest('.coin-button'));

    document.addEventListener('mousedown', (e) => { if (!isCoinElement(e.target)) hideTooltip(); });
    document.addEventListener('touchstart', (e) => { if (!isCoinElement(e.target)) hideTooltip(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTooltip(); });

    coinButton.addEventListener('click', handleClick);
    coinButton.addEventListener('contextmenu', handleContext);
    coinButton.addEventListener('touchstart', onTouchStart, { passive: false });
    coinButton.addEventListener('touchend', onTouchEnd);
    coinButton.addEventListener('touchmove', onTouchMove);

    [ICON_CARA, ICON_COROA, ICON_GOLDEN, ICON_BROKEN].forEach(u => { new Image().src = u; });
    coinImage.src = ICON_COROA;          // sempre COROA: o botão nunca revela o último resultado
    buildTooltipContent();
})();

/* ==================================================================
   LUNACY (código original adaptado)
   ================================================================== */
(function iniciarLunacy() {
    let currentAmount = Math.max(0, Number(Mesa.get('lunacy', F.lunacy ?? 0)) || 0);
    const formatAmount = (v) => v.toLocaleString('pt-BR');
    const tooltip = document.getElementById('lunacyTooltip');
    const panel = document.getElementById('lunacyIconPanel');
    let tooltipTimeout = null;

    function updateDisplayedValue() {
        const formatted = formatAmount(currentAmount);
        document.getElementById('lunacyValueDisplay').textContent = formatted;
        document.getElementById('tooltipSaldoValue').textContent = formatted;
        Mesa.set({ lunacy: currentAmount });
    }
    function hideTooltip() {
        tooltip.classList.remove('show');
        if (tooltipTimeout) { clearTimeout(tooltipTimeout); tooltipTimeout = null; }
    }
    function positionTooltip(clientX, clientY) {
        const p = Palco.ponto({ clientX, clientY });
        const w = tooltip.offsetWidth, h = tooltip.offsetHeight, m = 10;
        let left = p.x + 15, top = p.y - h / 2;
        if (left + w + m > Palco.W) left = p.x - w - 15;
        if (left < m) left = m;
        if (left + w > Palco.W - m) left = Palco.W - w - m;
        if (top < m) top = m;
        if (top + h > Palco.H - m) top = Palco.H - h - m;
        tooltip.style.left = left + 'px'; tooltip.style.top = top + 'px';
    }
    function showTooltip(clientX, clientY) {
        tocar(SONS.tooltip, 0.6);
        document.getElementById('tooltipSaldoValue').textContent = formatAmount(currentAmount);
        positionTooltip(clientX, clientY);
        abrirPopup(tooltip);
        if (tooltipTimeout) clearTimeout(tooltipTimeout);
        tooltipTimeout = setTimeout(hideTooltip, 4000);
    }
    panel.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); hideTooltip(); showTooltip(e.clientX, e.clientY); });

    let longPressTimer = null, touchStartCoords = null;
    panel.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        touchStartCoords = { clientX: t.clientX, clientY: t.clientY };
        longPressTimer = setTimeout(() => {
            if (touchStartCoords) { hideTooltip(); showTooltip(touchStartCoords.clientX, touchStartCoords.clientY); }
            longPressTimer = null;
        }, 500);
    }, { passive: false });
    panel.addEventListener('touchend', () => { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; } touchStartCoords = null; });
    panel.addEventListener('touchmove', () => { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; touchStartCoords = null; } });
    const fora = (e) => { if (!panel.contains(e.target) && !tooltip.contains(e.target)) hideTooltip(); };
    document.addEventListener('mousedown', fora);
    document.addEventListener('touchstart', fora);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTooltip(); });

    updateDisplayedValue();

    /** Chamado pelo Mercado Negro / Mestre para mudar o saldo. */
    window.updateLunacysBalance = function (newValue) {
        if (typeof newValue === 'number' && !isNaN(newValue) && newValue >= 0) {
            currentAmount = newValue;
            updateDisplayedValue();
        }
    };
})();

/* ==================================================================
   ANOTAÇÕES (código original adaptado + salvamento)
   ================================================================== */
(function iniciarNotas() {
    const CHAVE = 'archiridion:notas:' + F.slug;
    const container = document.getElementById('notasContainer');
    const copyButton = document.getElementById('notasCopiar');
    const textOverlay = document.getElementById('notasTexto');
    const copyIcon = copyButton.querySelector('i');

    try { textOverlay.innerText = localStorage.getItem(CHAVE) || ''; } catch (_) {}
    let salvarT = null;
    const salvarNotas = () => { clearTimeout(salvarT); try { localStorage.setItem(CHAVE, textOverlay.innerText); } catch (_) {} };
    textOverlay.addEventListener('input', () => {
        clearTimeout(salvarT);
        salvarT = setTimeout(salvarNotas, 300);
    });
    window.addEventListener('pagehide', salvarNotas);

    container.addEventListener('mouseenter', () => tocarUnico(SONS.cartaHover));

    let audioCtx = null, typingSoundAllowed = false;
    function actuallyPlayBeep(frequency, duration, volume) {
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.frequency.value = frequency; gain.gain.value = volume;
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
            osc.stop(audioCtx.currentTime + duration);
        } catch (_) {}
    }
    function playBeep(frequency, duration, volume = 0.15) {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume().then(() => actuallyPlayBeep(frequency, duration, volume)).catch(() => {});
        else actuallyPlayBeep(frequency, duration, volume);
    }
    function playTypingSound() { if (typingSoundAllowed) playBeep(880, 0.12, 0.1); }
    function enableTypingSound() {
        if (typingSoundAllowed) return;
        typingSoundAllowed = true;
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioCtx.resume().then(() => playTypingSound()).catch(() => {});
    }
    textOverlay.addEventListener('focus', enableTypingSound);
    textOverlay.addEventListener('input', playTypingSound);

    function feedback(classe, ms) {
        const original = 'fas fa-copy';
        copyIcon.className = classe;
        setTimeout(() => { copyIcon.className = original; }, ms);
    }
    copyButton.addEventListener('click', async (e) => {
        e.stopPropagation();
        const texto = textOverlay.innerText || textOverlay.textContent || '';
        if (!texto.trim()) { feedback('fas fa-exclamation-triangle', 800); playBeep(440, 0.2, 0.1); return; }
        try { await navigator.clipboard.writeText(texto); }
        catch (_) {
            const ta = document.createElement('textarea');
            ta.value = texto; document.body.appendChild(ta); ta.select();
            document.execCommand('copy'); document.body.removeChild(ta);
        }
        feedback('fas fa-check', 1500);
        playBeep(1200, 0.1, 0.18);
    });
})();

/* ==================================================================
   TABULEIRO (código Grid original adaptado)
   - coordenadas convertidas para o palco 1920×1080 escalado
   - o tabuleiro é DA MESA: fica salvo em 'archiridion:tabuleiro' e
     é sincronizado com as outras fichas abertas (canal da mesa)
   ================================================================== */
const Tabuleiro = (function iniciarTabuleiro() {
    const G = C.GRID;
    const LEFT_CHARACTERS = G.ALIADOS;
    const RIGHT_CHARACTERS = G.INIMIGOS;
    const cardMap = {};
    [...LEFT_CHARACTERS, ...RIGHT_CHARACTERS].forEach(c => cardMap[c.id] = c);
    const COIN_ICON = G.COIN_ICON, X_ICON = G.X_ICON, SHIELD_ICON = G.SHIELD_ICON, NUMBER_IMAGES = G.NUMEROS;
    const AUDIO_URLS = G.SONS;
    /* Lado A (A·B·C) = jogadores · Lado B (D·E·F) = MESTRE.
       Na ficha do jogador o lado B só é visto; mesa/...html?mestre=1 libera. */
    const MESTRE = !!Mesa.mestre;
    const podeMexer = (side) => side === 'A' || MESTRE;
    /* a peça DESTA ficha (ex.: 'kaio'): cada jogador põe e tira só a SUA carta
       e só ele passa a SUA vez no turno — o mestre (?mestre=1) mexe em todas */
    const MINHA_PECA = ((window.CATALOGO.JOGADORES || []).find(j => j.slug === F.slug) || {}).peca || null;
    const ehMinha = (cardId) => MESTRE || cardId === MINHA_PECA;
    function trancado(slot) {
        slot.classList.remove('trancado-flash'); void slot.offsetWidth; slot.classList.add('trancado-flash');
        playSound(AUDIO_URLS.naoPodeMarcar);
    }
    function playSound(url) {
        if (!url) return;
        try { const audio = new Audio(url); audio.volume = 0.6; audio.play().catch(() => {}); } catch (e) {}
    }

    /* ---------- ESTADO ---------- */
    const LANES = LANES_TAB;
    const TOTAL_SLOTS = N_CASAS;
    const SIDE_A_INDICES = [...Array(N_CASAS).keys()].filter(i => LADO_DA_CASA(i) === 'A');
    let boardState = [
        LANES.map(() => Array(TOTAL_SLOTS).fill(null)),
        LANES.map(() => Array(TOTAL_SLOTS).fill(null))
    ];
    let connections = [];
    let cardNumbers = {};
    /* CORRENTE DO TURNO: ['INICIO', casa, casa, …, ('INICIAR')] — a ordem é a do turno */
    let corrente = [];
    let turno = false;
    /* VEZ no turno: índice (na ordem da corrente) de quem está jogando agora; -1 = ninguém.
       RODADA: o número no papel "Turno" (sobe quando todos da corrente jogaram). */
    let vez = -1;
    let itensMesa = [];                       // itens SOLTOS NA MESA (do inventário): [{ uid, id, x, y, giro }] — todos veem
    let rodada = 1;
    let puxando = null;                       // puxando a corrente agora (mouse apertado no GeraCorrente)
    let puxandoRemoto = null;                 // OUTRO jogador está puxando: { ponta, timer } (ao vivo, todos veem)
    let ultimaPontaRemota = null;             // onde a ponta dele parou (para recolher igual aqui)
    const mortos = new Set();                 // peças com vida 0 (somem do tabuleiro)
    const saindo = new Set();                 // peças sumindo agora (animação)
    const BOSS_SOURCE_SLOTS = [
        'B-top-3', 'B-top-4', 'B-top-5',
        'B-bottom-3', 'B-bottom-4', 'B-bottom-5'
    ];
    const BOSS_TARGET_SLOT = 'B-bottom-4';
    let bossSlotKey = null;

    /* ---------- MESA COMPARTILHADA ---------- */
    const CHAVE = 'archiridion:tabuleiro-v2';     // v2: a mesa começa vazia (os personagens saem do deck de cartas)
    const canal = ('BroadcastChannel' in window) ? new BroadcastChannel('archiridion-mesa') : null;
    function fotografia() { return { boardState, connections, cardNumbers, bossSlotKey, corrente, turno, vez, rodada, itensMesa }; }
    function aplicar(e) {
        if (!e || !Array.isArray(e.boardState) || e.boardState.length !== 2) return false;
        if (!e.boardState.every(lado => Array.isArray(lado) && lado.length === LANES.length && lado.every(l => Array.isArray(l) && l.length === TOTAL_SLOTS))) return false;  // mesa salva em outro formato
        boardState = e.boardState; connections = e.connections || []; cardNumbers = e.cardNumbers || {}; bossSlotKey = e.bossSlotKey || null;
        corrente = Array.isArray(e.corrente) ? e.corrente : []; turno = !!e.turno;
        vez = turno && Number.isInteger(e.vez) ? e.vez : -1;
        rodada = Number.isInteger(e.rodada) && e.rodada > 0 ? e.rodada : 1;
        itensMesa = Array.isArray(e.itensMesa) ? e.itensMesa.filter(i => i && i.uid && i.id) : [];
        return true;
    }
    function compartilhar() {
        const e = fotografia();
        try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch (_) {}
        if (canal) canal.postMessage({ tipo: 'tabuleiro', personagem: F.slug, estado: JSON.parse(JSON.stringify(e)), ts: Date.now() });
    }
    try { aplicar(JSON.parse(localStorage.getItem(CHAVE))); } catch (_) {}
    if (canal) canal.addEventListener('message', (m) => {
        const d = m.data;
        if (d && d.tipo === 'corrente-ponta' && d.personagem !== F.slug) { pontaRemota(d); return; }
        if (!d || d.tipo !== 'tabuleiro' || !d.estado) return;
        /* a corrente completa (turno) estourou em outra ficha → estoura aqui também (elos voando + som) */
        const sumiu = corrente.length > 1 && Array.isArray(d.estado.corrente) && d.estado.corrente.length === 0;
        if (sumiu && turno) estourarCorrente(d.estado);                 // a corrente completa estourou
        else if (sumiu && ultimaPontaRemota && !puxando) {              // soltou no meio: volta para o GeraCorrente aqui também
            const p = ultimaPontaRemota; ultimaPontaRemota = null;
            recolherCorrente(p, d.estado);
        }
        else if (aplicar(d.estado)) renderBoard(true);
    });

    /* ---------- REFERÊNCIAS DOM ---------- */
    const raiz = document.getElementById('modGrid');
    const slots = raiz.querySelectorAll('.slot');
    const canvas = document.getElementById('linesCanvas');
    const ctx = canvas.getContext('2d');
    const boardWrapper = document.getElementById('boardWrapper');
    const tooltipOverlay = document.getElementById('gridTooltipOverlay');
    const tooltipContent = document.getElementById('gridTooltipContent');
    const tooltipCloseBtn = document.getElementById('gridTooltipClose');

    const slotMap = {};
    const colNames = COLUNAS_NOMES;
    slots.forEach(slot => {
        const key = `${slot.dataset.side}-${slot.dataset.lane}-${parseInt(slot.dataset.index)}`;
        slotMap[key] = slot;
        slot.addEventListener('click', (e) => {
            if (e.target.closest('.slot-card')) return;
            openTooltip(slot);
        });
    });
    tooltipCloseBtn.addEventListener('click', closeTooltip);
    const inicioEl = document.getElementById('correnteInicio');
    const iniciarEl = document.getElementById('turnoIniciar');
    slotMap.INICIO = inicioEl;
    slotMap.INICIAR = iniciarEl;

    /* ---------- TOOLTIP (ADICIONAR) ---------- */
    function openTooltip(slot) {
        const side = slot.dataset.side;
        if (!podeMexer(side)) { trancado(slot); return; }
        const characters = side === 'A' ? LEFT_CHARACTERS : RIGHT_CHARACTERS;
        const isLeftSide = side === 'A';
        let html = `<div class="tooltip-grid">`;
        characters.forEach(char => {
            const isUsed = isLeftSide ? (isCardOnBoard(char.id) || mortos.has(char.id)) : false;
            html += `
                <div class="tooltip-item ${isUsed ? 'used' : ''}" data-card-id="${char.id}" title="${esc(char.name)}">
                    <div class="tooltip-item-image" style="background-image: url(${char.image})"></div>
                </div>`;
        });
        html += `</div>`;
        tooltipContent.innerHTML = html;
        tooltipOverlay.classList.add('active');
        tooltipContent.querySelectorAll('.tooltip-item:not(.used)').forEach(item => {
            item.addEventListener('click', () => {
                addCardToSlot(slot, item.dataset.cardId);
                closeTooltip();
            });
        });
    }
    function closeTooltip() { tooltipOverlay.classList.remove('active'); }
    const tooltipAberto = () => tooltipOverlay.classList.contains('active');
    tooltipOverlay.addEventListener('click', (e) => { if (e.target === tooltipOverlay) closeTooltip(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTooltip(); });

    /* ---------- MANIPULAÇÃO ---------- */
    function getSideIndex(side) { return side === 'A' ? 0 : 1; }
    function getLaneIndex(lane) { return LANES.indexOf(lane); }
    function getSlotKey(side, lane, index) { return `${side}-${lane}-${index}`; }
    function getCardAt(side, lane, index) { return boardState[getSideIndex(side)][getLaneIndex(lane)][index] || null; }
    function setCardAt(side, lane, index, cardId) { boardState[getSideIndex(side)][getLaneIndex(lane)][index] = cardId; }
    function findCardOnBoard(cardId) {
        for (let s = 0; s < 2; s++)
            for (let l = 0; l < LANES.length; l++)
                for (let i = 0; i < TOTAL_SLOTS; i++)
                    if (boardState[s][l][i] === cardId) return { side: s === 0 ? 'A' : 'B', lane: LANES[l], index: i };
        return null;
    }
    function isCardOnBoard(cardId) { return findCardOnBoard(cardId) !== null; }
    function hasConnections() { return connections.length > 0; }

    /* PROTEÇÃO: personagem do lado A protegido se houver outro do lado A entre ele e o atacante (lado B) */
    function isCharacterProtected(slotKey, attackerSlotKey) {
        const side = slotKey.split('-')[0];
        if (side !== 'A' || !attackerSlotKey) return false;
        if (attackerSlotKey.split('-')[0] !== 'B') return false;
        const [, lane, indexStr] = slotKey.split('-');
        const index = parseInt(indexStr);
        const attackerIndex = parseInt(attackerSlotKey.split('-')[2]);
        if (attackerIndex <= index) return false;
        for (let i = index + 1; i < attackerIndex; i++) {
            if (!SIDE_A_INDICES.includes(i)) continue;
            if (getCardAtSlotKey(`A-${lane}-${i}`) !== null) return true;
        }
        return false;
    }
    function applyProtectedFlash(slotKey) {
        const slot = slotMap[slotKey];
        const cardElement = slot && slot.querySelector('.slot-card');
        if (!cardElement) return;
        cardElement.classList.remove('protected-flash');
        void cardElement.offsetWidth;
        cardElement.classList.add('protected-flash');
    }
    function addCardToSlot(slot, cardId) {
        const side = slot.dataset.side, lane = slot.dataset.lane, index = parseInt(slot.dataset.index);
        if (getCardAt(side, lane, index) !== null) return;
        if (side === 'A' && isCardOnBoard(cardId)) return;
        const hadConnections = hasConnections();
        setCardAt(side, lane, index, cardId);
        limparCorrente();
        renderBoard();
        playSound(hadConnections ? AUDIO_URLS.quebraLinha : AUDIO_URLS.tapClick);
        checkBossFormation();
    }
    function removeCardFromSlot(slot) {
        const side = slot.dataset.side, lane = slot.dataset.lane, index = parseInt(slot.dataset.index);
        if (!getCardAt(side, lane, index)) return;
        const hadConnections = hasConnections();
        clearBossIfSlot(getSlotKey(side, lane, index));
        setCardAt(side, lane, index, null);
        limparCorrente();
        renderBoard();
        playSound(hadConnections ? AUDIO_URLS.quebraLinha : AUDIO_URLS.tapClick);
    }
    function isCrossTarget(slotKey) { return connections.some(c => c.toSlot === slotKey && c.type === 'cross'); }
    function hasConnectionAsOrigin(slotKey) { return connections.some(c => c.fromSlot === slotKey); }
    function hasChainAsTarget(slotKey) { return connections.some(c => c.toSlot === slotKey && c.type === 'chain'); }
    function getReachableNodes(startSlot) {
        const visited = new Set();
        const stack = [startSlot];
        while (stack.length > 0) {
            const current = stack.pop();
            if (visited.has(current)) continue;
            visited.add(current);
            connections.forEach(c => { if (c.type === 'chain' && c.fromSlot === current && !visited.has(c.toSlot)) stack.push(c.toSlot); });
        }
        return visited;
    }
    function wouldCreateCycle(fromSlot, toSlot) { return getReachableNodes(toSlot).has(fromSlot); }
    function getCardAtSlotKey(slotKey) { const [side, lane, i] = slotKey.split('-'); return getCardAt(side, lane, parseInt(i)); }

    /* ---------- BOSS ---------- */
    function checkBossFormation() {
        if (bossSlotKey) return;
        /* (as fileiras do boss saíram da mesa de uma linha só: sem elas, não há boss) */
        if (BOSS_SOURCE_SLOTS.every(key => LANES.includes(key.split('-')[1]) && getCardAtSlotKey(key) === 'cabeca')) formBoss();
    }
    function clearBossIfSlot(slotKey) { if (bossSlotKey === slotKey) bossSlotKey = null; }
    function formBoss() {
        const targetSlot = slotMap[BOSS_TARGET_SLOT];
        if (!targetSlot) return;
        const targetRect = targetSlot.getBoundingClientRect();
        const targetX = targetRect.left + targetRect.width / 2;
        const targetY = targetRect.top + targetRect.height / 2;
        const headImage = cardMap['cabeca'] ? cardMap['cabeca'].image : '';
        const travelers = [];
        const origens = BOSS_SOURCE_SLOTS.filter(k => k !== BOSS_TARGET_SLOT).map(k => slotMap[k].getBoundingClientRect());
        BOSS_SOURCE_SLOTS.forEach(key => {
            if (key === BOSS_TARGET_SLOT) return;
            const [side, lane, idxStr] = key.split('-');
            setCardAt(side, lane, parseInt(idxStr), null);
        });
        renderBoard(true);
        origens.forEach(rect => {
            const clone = document.createElement('div');
            clone.className = 'grid-boss-traveler';
            clone.style.backgroundImage = `url(${headImage})`;
            clone.style.width = `${rect.width}px`;
            clone.style.height = `${rect.height}px`;
            clone.style.left = `${rect.left}px`;
            clone.style.top = `${rect.top}px`;
            document.body.appendChild(clone);
            travelers.push(clone);
        });
        void document.body.offsetWidth;
        requestAnimationFrame(() => {
            travelers.forEach(clone => {
                clone.style.left = `${targetX - clone.offsetWidth / 2}px`;
                clone.style.top = `${targetY - clone.offsetHeight / 2}px`;
                clone.style.transform = 'scale(0.1)';
                clone.style.opacity = '0';
            });
        });
        setTimeout(() => {
            travelers.forEach(clone => clone.remove());
            const [targetSide, targetLane, targetIdx] = BOSS_TARGET_SLOT.split('-');
            setCardAt(targetSide, targetLane, parseInt(targetIdx), 'cabeca');
            bossSlotKey = BOSS_TARGET_SLOT;
            limparCorrente();
            renderBoard();
            playSound(AUDIO_URLS.bossForm);
        }, 650);
    }

    function addConnection(fromId, toId, fromSlotKey, toSlotKey) {
        if (fromSlotKey === toSlotKey) return false;
        if (isCrossTarget(fromSlotKey)) return false;
        if (hasConnectionAsOrigin(fromSlotKey)) return false;
        if (!getCardAtSlotKey(fromSlotKey) || !getCardAtSlotKey(toSlotKey)) return false;
        const fromSide = fromSlotKey.split('-')[0];
        const toSide = toSlotKey.split('-')[0];
        if (fromSide === 'B' && toSide === 'A' && isCharacterProtected(toSlotKey, fromSlotKey)) {
            playSound(AUDIO_URLS.naoPodeMarcar);
            applyProtectedFlash(toSlotKey);
            return false;
        }
        if (fromSide === toSide) {
            if (hasChainAsTarget(toSlotKey)) return false;
            if (wouldCreateCycle(fromSlotKey, toSlotKey)) return false;
            connections.push({ from: fromId, to: toId, type: 'chain', fromSlot: fromSlotKey, toSlot: toSlotKey });
            renumberCards();
            return true;
        }
        connections.push({ from: fromId, to: toId, type: 'cross', fromSlot: fromSlotKey, toSlot: toSlotKey });
        return true;
    }
    function renumberCards() {
        const newNumbers = {};
        const graph = {};
        connections.forEach(conn => {
            if (conn.type !== 'chain') return;
            (graph[conn.fromSlot] = graph[conn.fromSlot] || []).push(conn.toSlot);
            (graph[conn.toSlot] = graph[conn.toSlot] || []).push(conn.fromSlot);
        });
        const visited = new Set();
        for (const node in graph) {
            if (visited.has(node)) continue;
            const queue = [node], component = [];
            visited.add(node);
            while (queue.length > 0) {
                const current = queue.shift();
                component.push(current);
                (graph[current] || []).forEach(n => { if (!visited.has(n)) { visited.add(n); queue.push(n); } });
            }
            component.forEach((slotKey, idx) => { newNumbers[slotKey] = idx + 1; });
        }
        cardNumbers = newNumbers;
    }

    /* ---------- COORDENADAS (tela real → palco) ---------- */
    function centroDoSlot(slotKey) {
        const slot = slotMap[slotKey];
        if (!slot) return null;
        const r = slot.getBoundingClientRect(), c = canvas.getBoundingClientRect();
        if (slot.dataset.anel) {                       // Gera/FechaCorrente: a corrente sai/entra pelo centro do anel
            const [fx, fy] = slot.dataset.anel.split(',').map(Number);
            return { x: (r.left + fx * r.width - c.left) / Palco.sMesa, y: (r.top + fy * r.height - c.top) / Palco.sMesa };
        }
        return { x: (r.left + r.width / 2 - c.left) / Palco.sMesa, y: (r.top + r.height / 2 - c.top) / Palco.sMesa };
    }
    function pontoNoCanvas(e) {
        const c = canvas.getBoundingClientRect();
        return { x: (e.clientX - c.left) / Palco.sMesa, y: (e.clientY - c.top) / Palco.sMesa };
    }

    /* ---------- DESENHO DAS LINHAS ---------- */
    function prepararCanvas() {
        const k = Palco.sMesa * (window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.round(canvas.offsetWidth * k));
        canvas.height = Math.max(1, Math.round(canvas.offsetHeight * k));
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
    }
    function seta(fromX, fromY, toX, toY) {
        const dx = toX - fromX, dy = toY - fromY;
        if (Math.sqrt(dx * dx + dy * dy) <= 10) return;
        const angle = Math.atan2(dy, dx), arrowSize = 16;
        const baseX = toX - arrowSize * 0.6 * Math.cos(angle), baseY = toY - arrowSize * 0.6 * Math.sin(angle);
        ctx.shadowBlur = 15;
        ctx.fillStyle = '#ff4400';
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(baseX - arrowSize * 0.35 * Math.sin(angle), baseY + arrowSize * 0.35 * Math.cos(angle));
        ctx.lineTo(baseX + arrowSize * 0.35 * Math.sin(angle), baseY - arrowSize * 0.35 * Math.cos(angle));
        ctx.closePath();
        ctx.fill();
    }
    /* CORRENTE laranja entre dois aliados: elos alternando de frente (anel) e
       de perfil (barra), como se prendesse um personagem no outro. */
    const ELO = { L: 20, W: 10, passo: 14 };
    function elo(cx, cy, ang, deFrente) {
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.beginPath();
        if (deFrente) ctx.roundRect(-ELO.L / 2, -ELO.W / 2, ELO.L, ELO.W, ELO.W / 2);
        else { ctx.moveTo(-ELO.L / 2 + 2, 0); ctx.lineTo(ELO.L / 2 - 2, 0); }
        ctx.lineCap = 'round';
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#3d1600'; ctx.lineWidth = deFrente ? 6 : 7.5; ctx.stroke();      // contorno escuro
        ctx.shadowColor = '#ff8c00'; ctx.shadowBlur = 12;
        ctx.strokeStyle = '#ff8c00'; ctx.lineWidth = deFrente ? 3.4 : 4.6; ctx.stroke();    // metal laranja
        ctx.shadowBlur = 0;
        ctx.translate(0, -0.9);
        ctx.strokeStyle = 'rgba(255, 214, 140, 0.75)'; ctx.lineWidth = 1.1; ctx.stroke(); // brilho
        ctx.restore();
    }
    function desenharCorrente(x1, y1, x2, y2, alfa = 1) {
        const dx = x2 - x1, dy = y2 - y1, dist = Math.hypot(dx, dy);
        if (dist < 1) return;
        const ang = Math.atan2(dy, dx), ux = dx / dist, uy = dy / dist;
        ctx.save();
        ctx.globalAlpha = alfa;
        if (dist <= ELO.L) elo((x1 + x2) / 2, (y1 + y2) / 2, ang, true);
        else {
            const n = Math.max(2, Math.ceil((dist - ELO.L) / ELO.passo) + 1);
            const passo = (dist - ELO.L) / (n - 1);
            for (let i = 0; i < n; i++) {
                const t = ELO.L / 2 + i * passo;
                elo(x1 + ux * t, y1 + uy * t, ang, i % 2 === 0);
            }
        }
        /* argolas nas pontas, presas em cada personagem */
        [[x1, y1], [x2, y2]].forEach(([x, y]) => {
            ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.lineWidth = 6; ctx.strokeStyle = '#3d1600'; ctx.stroke();
            ctx.shadowColor = '#ff8c00'; ctx.shadowBlur = 12;
            ctx.lineWidth = 3.2; ctx.strokeStyle = '#ff8c00'; ctx.stroke();
            ctx.shadowBlur = 0;
        });
        ctx.restore();
    }
    function drawLines() {
        prepararCanvas();
        slots.forEach(slot => { slot.classList.remove('highlighted', 'highlighted-attack', 'dimmed'); slot.style.opacity = '1'; });
        if (connections.length === 0) return;
        const highlightedSlots = new Set();
        connections.forEach(conn => {
            const from = centroDoSlot(conn.fromSlot), to = centroDoSlot(conn.toSlot);
            if (!from || !to) return;
            if (conn.type === 'chain') desenharCorrente(from.x, from.y, to.x, to.y);
            else {
                ctx.strokeStyle = '#ff4400'; ctx.shadowColor = '#ff4400'; ctx.shadowBlur = 20;
                ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
                ctx.shadowBlur = 15;
                ctx.fillStyle = '#ff2200';
                ctx.beginPath(); ctx.arc(from.x, from.y, 6, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(to.x, to.y, 6, 0, Math.PI * 2); ctx.fill();
                seta(from.x, from.y, to.x, to.y);
            }
            highlightedSlots.add(conn.fromSlot); highlightedSlots.add(conn.toSlot);
        });
        slots.forEach(slot => {
            const key = getSlotKey(slot.dataset.side, slot.dataset.lane, parseInt(slot.dataset.index));
            if (highlightedSlots.has(key)) {
                const hasAttack = connections.some(c => (c.fromSlot === key || c.toSlot === key) && c.type === 'cross');
                slot.classList.add(hasAttack ? 'highlighted-attack' : 'highlighted');
            } else slot.classList.add('dimmed');
        });
        ctx.shadowBlur = 0;
    }
    function updateTempLine(x1, y1, x2, y2, isAttack) {
        drawLines();
        if (!isAttack) { desenharCorrente(x1, y1, x2, y2, 0.9); return; }
        const cor = '#ff4400';
        ctx.strokeStyle = cor; ctx.shadowColor = cor; ctx.shadowBlur = 20;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = cor; ctx.shadowBlur = 15;
        ctx.beginPath(); ctx.arc(x2, y2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x1, y1, 6, 0, Math.PI * 2); ctx.fill();
        if (isAttack) seta(x1, y1, x2, y2);
        ctx.shadowBlur = 0;
    }
    function removeTempLine() { drawLines(); }

    /* ---------- DRAG & DROP ---------- */
    function onDragStart(e) {
        const el = e.target.closest('.slot-card');
        if (!el || !el.dataset.cardId) return;
        const dragData = { cardId: el.dataset.cardId, source: 'board', side: el.dataset.side, lane: el.dataset.lane, index: parseInt(el.dataset.index) };
        e.dataTransfer.setData('text/plain', JSON.stringify(dragData));
        e.dataTransfer.effectAllowed = 'move';
        imagemDeArrasto(e, el, el.style.backgroundImage);
        el.style.opacity = '0.5';
        raiz.classList.add('arrastando');           // mostra as casas vazias enquanto arrasta
    }
    function onDragEnd(e) {
        const el = e.target.closest('.slot-card');
        if (el) el.style.opacity = '1';
        raiz.classList.remove('arrastando');
        raiz.querySelectorAll('.slot.drag-over').forEach(s => s.classList.remove('drag-over'));
    }
    slots.forEach(slot => {
        slot.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; slot.classList.add('drag-over'); });
        slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
        slot.addEventListener('drop', onSlotDrop);
    });
    function onSlotDrop(e) {
        e.preventDefault();
        const slot = e.target.closest('.slot');
        if (!slot) return;
        slot.classList.remove('drag-over');
        let data;
        try { data = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (_) { return; }
        if (!data || !data.cardId || data.source !== 'board') return;
        if (!podeMexer(data.side) || !podeMexer(slot.dataset.side)) { trancado(slot); return; }
        const targetSide = slot.dataset.side, targetLane = slot.dataset.lane, targetIndex = parseInt(slot.dataset.index);
        if (getCardAt(data.side, data.lane, data.index) !== data.cardId) return;
        const movedFromKey = getSlotKey(data.side, data.lane, data.index);
        const movedToKey = getSlotKey(targetSide, targetLane, targetIndex);
        if (movedFromKey === movedToKey) return;
        /* casa ocupada → as duas peças TROCAM de lugar */
        const outra = getCardAt(targetSide, targetLane, targetIndex);
        const hadConnections = hasConnections();
        setCardAt(data.side, data.lane, data.index, outra);
        limparCorrente();
        if (hadConnections) playSound(AUDIO_URLS.quebraLinha);
        else if (outra) playSound(AUDIO_URLS.tapClick);
        setCardAt(targetSide, targetLane, targetIndex, data.cardId);
        if (bossSlotKey === movedFromKey) bossSlotKey = movedToKey;
        else if (outra && bossSlotKey === movedToKey) bossSlotKey = movedFromKey;
        renderBoard();
        checkBossFormation();
    }

    /* ---------- LINHAS DE CONEXÃO (Ctrl + arrastar) ---------- */
    let lineDragState = null;
    let wasAttack = false;
    function lineMouseDownHandler(e) {
        if (CORRENTE_DO_TURNO) return;            // a corrente agora é puxada da argola INÍCIO
        if (e.button !== 0 || !e.ctrlKey) return;
        const el = e.currentTarget;
        const cardId = el._lineCardId || el.dataset.cardId;
        const slotKey = el._slotKey;
        if (!cardId || !slotKey) return;
        if (!podeMexer(el.dataset.side)) return;
        if (isCrossTarget(slotKey) || hasConnectionAsOrigin(slotKey)) return;
        e.preventDefault();
        const start = centroDoSlot(slotKey);
        lineDragState = { fromCardId: cardId, fromSlotKey: slotKey, startX: start.x, startY: start.y };
        wasAttack = false;
        playSound(AUDIO_URLS.esticar);
        document.addEventListener('mousemove', onLineMouseMove);
        document.addEventListener('mouseup', onLineMouseUp);
    }
    function onLineMouseMove(e) {
        if (!lineDragState) return;
        const p = pontoNoCanvas(e);
        let isAttack = false, isProtected = false;
        const target = document.elementFromPoint(e.clientX, e.clientY);
        raiz.querySelectorAll('.shield-icon').forEach(el => el.remove());
        const slotCard = target && target.closest('.mod-grid .slot-card');
        if (slotCard) {
            const targetSlotKey = getSlotKey(slotCard.dataset.side, slotCard.dataset.lane, parseInt(slotCard.dataset.index));
            if (slotCard.dataset.cardId && targetSlotKey !== lineDragState.fromSlotKey) {
                const fromSide = lineDragState.fromSlotKey.split('-')[0];
                const toSide = slotCard.dataset.side;
                if (fromSide !== toSide) {
                    isAttack = true;
                    if (fromSide === 'B' && toSide === 'A') {
                        isProtected = isCharacterProtected(targetSlotKey, lineDragState.fromSlotKey);
                        if (isProtected) {
                            const overlay = slotCard.querySelector('.card-overlay');
                            if (overlay) {
                                const shieldDiv = document.createElement('div');
                                shieldDiv.className = 'shield-icon';
                                shieldDiv.style.backgroundImage = `url(${SHIELD_ICON})`;
                                overlay.appendChild(shieldDiv);
                            }
                            applyProtectedFlash(targetSlotKey);
                        }
                    }
                }
            }
        }
        if (isAttack && !wasAttack) playSound(isProtected ? AUDIO_URLS.naoPodeMarcar : AUDIO_URLS.marcarInimigo);
        wasAttack = isAttack;
        updateTempLine(lineDragState.startX, lineDragState.startY, p.x, p.y, isAttack && !isProtected);
    }
    function onLineMouseUp(e) {
        if (!lineDragState) return;
        removeTempLine();
        raiz.querySelectorAll('.shield-icon').forEach(el => el.remove());
        raiz.querySelectorAll('.slot-card.protected-flash').forEach(el => el.classList.remove('protected-flash'));
        const target = document.elementFromPoint(e.clientX, e.clientY);
        const targetCard = target ? target.closest('.mod-grid .slot-card') : null;
        if (targetCard) {
            const slot = target.closest('.slot');
            const targetSlotKey = slot ? getSlotKey(slot.dataset.side, slot.dataset.lane, parseInt(slot.dataset.index)) : null;
            if (targetCard.dataset.cardId && targetSlotKey && targetSlotKey !== lineDragState.fromSlotKey) {
                if (addConnection(lineDragState.fromCardId, targetCard.dataset.cardId, lineDragState.fromSlotKey, targetSlotKey)) {
                    const conn = connections.find(c => c.fromSlot === lineDragState.fromSlotKey && c.toSlot === targetSlotKey);
                    if (conn && conn.type === 'chain') {
                        const destNum = cardNumbers[targetSlotKey];
                        if (destNum >= 2 && destNum <= 5) playSound(AUDIO_URLS[`newChain_${destNum}`]);
                    }
                    renderBoard();
                }
            }
        }
        lineDragState = null;
        wasAttack = false;
        document.removeEventListener('mousemove', onLineMouseMove);
        document.removeEventListener('mouseup', onLineMouseUp);
    }

    /* ---------- CORRENTE DO TURNO ----------
       Aperte na argola INÍCIO e arraste: a corrente segue o mouse e prende
       cada personagem em que você passar, SEMPRE em sequência A → B → C → D → E
       (pular uma casa é recusado; não dá para voltar). Com
       TODOS presos, leve até o INICIAR → começa o TURNO. Soltar no meio do
       caminho → a corrente é puxada de volta para o GeraCorrente. Alguém
       morre → a corrente estoura. A 1ª casa tem que ser a A. Com a corrente completa (turno),
       um clique no GeraCorrente ou no FechaCorrente → a corrente ESTOURA.
       Botão direito no GeraCorrente → solta a corrente. */
    const CORRENTE_DO_TURNO = true;
    const ehCasa = (k) => k !== 'INICIO' && k !== 'INICIAR';
    const idxDaCasa = (k) => parseInt(k.split('-')[2]);            // "A-bottom-3" → 3
    function casasOcupadas() {
        const r = [];
        for (let l = 0; l < LANES.length; l++)
            for (let i = 0; i < TOTAL_SLOTS; i++) {
                const k = getSlotKey('A', LANES[l], i);
                if (getCardAt('A', LANES[l], i) && !saindo.has(getCardAt('A', LANES[l], i))) r.push(k);
            }
        return r;
    }
    const correnteCompleta = () => { const o = casasOcupadas(); return o.length > 0 && o.every(k => corrente.includes(k)); };
    function limparCorrente() { corrente = []; turno = false; vez = -1; connections = []; cardNumbers = {}; }
    /** connections / números das peças a partir da corrente */
    function aplicarCorrente() {
        connections = []; cardNumbers = {};
        for (let i = 0; i + 1 < corrente.length; i++)
            connections.push({ from: corrente[i], to: corrente[i + 1], type: 'chain', fromSlot: corrente[i], toSlot: corrente[i + 1] });
        corrente.forEach((k, i) => { if (ehCasa(k)) cardNumbers[k] = i; });
    }
    /* ---------- CORRENTES BRIGANDO dentro do anel do GeraCorrente ----------
       Enquanto a corrente é gerada: três anéis de elos girando em sentidos
       opostos e se debatendo, núcleo de luz piscando, faíscas onde eles se
       chocam e raios entre eles (canvas .cp-raios, por baixo da imagem). */
    const Briga = (function () {
        const cv = inicioEl.querySelector('.cp-raios');
        if (!cv) return { ligar() {}, desligar() {} };
        const g = cv.getContext('2d');
        let raf = null, forca = 0, alvo = 0, W = 0, ult = 0;
        const faiscas = [];
        const rnd = (a, b) => a + Math.random() * (b - a);
        function medir() {
            W = cv.offsetWidth || 1;
            const k = Palco.sMesa * (window.devicePixelRatio || 1);
            cv.width = Math.max(1, Math.round(W * k)); cv.height = cv.width;
            g.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
        }
        /* elo de metal: contorno escuro + metal laranja incandescente + fio de brilho */
        function elo(x, y, ang, L, deFrente, cor, larg, f) {
            g.save(); g.translate(x, y); g.rotate(ang);
            g.beginPath();
            if (deFrente) g.ellipse(0, 0, L / 2, L / 4.2, 0, 0, Math.PI * 2);
            else { g.moveTo(-L / 2.4, 0); g.lineTo(L / 2.4, 0); }
            g.shadowBlur = 0;
            g.strokeStyle = `rgba(50, 14, 0, ${0.9 * f})`; g.lineWidth = larg * 1.9; g.stroke();
            g.strokeStyle = cor; g.lineWidth = larg; g.shadowColor = 'rgba(255, 130, 0, 1)'; g.shadowBlur = larg * 3; g.stroke();
            g.shadowBlur = 0;
            g.strokeStyle = `rgba(255, 240, 200, ${0.8 * f})`; g.lineWidth = larg * 0.35; g.stroke();
            g.restore();
        }
        function quadro(ts) {
            const t = ts / 1000, dt = Math.min(0.05, ult ? t - ult : 0.016); ult = t;
            forca += (alvo - forca) * (alvo ? 0.18 : 0.08);
            const c = W / 2, rh = W / 4.8;                       // centro e raio do furo
            g.globalCompositeOperation = 'source-over';
            g.clearRect(0, 0, W, W);
            if (alvo === 0 && forca < 0.02 && !faiscas.length) { raf = null; ult = 0; return; }
            const f = forca * (0.82 + 0.18 * Math.sin(t * 41) * Math.sin(t * 17) + Math.random() * 0.12);
            g.globalCompositeOperation = 'lighter';
            /* núcleo */
            const nuc = g.createRadialGradient(c, c, 0, c, c, rh * 1.5);
            nuc.addColorStop(0, `rgba(255, 235, 200, ${0.7 * f})`);
            nuc.addColorStop(0.3, `rgba(255, 150, 40, ${0.55 * f})`);
            nuc.addColorStop(0.75, `rgba(255, 80, 0, ${0.25 * f})`);
            nuc.addColorStop(1, 'rgba(255, 60, 0, 0)');
            g.fillStyle = nuc; g.beginPath(); g.arc(c, c, rh * 1.5, 0, Math.PI * 2); g.fill();
            /* três anéis de elos girando em sentidos opostos, se debatendo */
            const pontos = [];
            g.lineCap = 'round';
            g.globalCompositeOperation = 'source-over';          // os elos são metal sólido por cima da luz
            for (let i = 0; i < 3; i++) {
                const dir = i % 2 ? -1 : 1;
                const r = rh * (0.42 + 0.24 * i) + Math.sin(t * (6 + i * 2.3) + i * 2) * rh * 0.1;
                const ox = Math.sin(t * (9 + i) + i) * rh * 0.07, oy = Math.cos(t * (7.5 + i * 1.7)) * rh * 0.07;
                const giro = t * dir * (3.2 + i * 1.4) + Math.sin(t * 5 + i) * 0.4;
                const L = rh * 0.36, n = Math.max(6, Math.round((Math.PI * 2 * r) / (L * 0.8)));
                const cor = `rgba(255, ${140 + i * 30}, ${30 + i * 20}, ${f})`;
                for (let k = 0; k < n; k++) {
                    const a = giro + (k / n) * Math.PI * 2;
                    const x = c + ox + Math.cos(a) * r, y = c + oy + Math.sin(a) * r;
                    elo(x, y, a + Math.PI / 2, L, k % 2 === 0, cor, rh * 0.08, f);
                    if (k % 3 === 0) pontos.push([x, y]);
                }
            }
            g.shadowBlur = 0;
            g.globalCompositeOperation = 'lighter';
            /* raios entre os anéis */
            if (Math.random() < 0.55 * forca && pontos.length > 2) {
                for (let r = 0; r < 2; r++) {
                    const a = pontos[Math.floor(Math.random() * pontos.length)], b = pontos[Math.floor(Math.random() * pontos.length)];
                    g.strokeStyle = `rgba(255, 235, 190, ${0.9 * f})`; g.lineWidth = Math.max(1, rh * 0.03);
                    g.shadowColor = 'rgba(255, 200, 120, 1)'; g.shadowBlur = rh * 0.3;
                    g.beginPath(); g.moveTo(a[0], a[1]);
                    for (let s = 1; s <= 5; s++) {
                        const u = s / 5;
                        g.lineTo(a[0] + (b[0] - a[0]) * u + rnd(-1, 1) * rh * 0.18, a[1] + (b[1] - a[1]) * u + rnd(-1, 1) * rh * 0.18);
                    }
                    g.stroke(); g.shadowBlur = 0;
                }
            }
            /* faíscas dos choques */
            if (alvo) {
                const nova = Math.random() < 0.9 ? Math.ceil(Math.random() * 3) : 0;
                for (let s = 0; s < nova; s++) {
                    const a = rnd(0, Math.PI * 2), r = rh * rnd(0.4, 1.0), v = rh * rnd(3, 9);
                    const va = a + rnd(-0.9, 0.9);
                    faiscas.push({ x: c + Math.cos(a) * r, y: c + Math.sin(a) * r, vx: Math.cos(va) * v, vy: Math.sin(va) * v, vida: rnd(0.15, 0.4), t: 0 });
                }
            }
            g.lineWidth = Math.max(1, rh * 0.04);
            for (let s = faiscas.length - 1; s >= 0; s--) {
                const p = faiscas[s];
                p.t += dt;
                if (p.t >= p.vida) { faiscas.splice(s, 1); continue; }
                const u = 1 - p.t / p.vida;
                const x2 = p.x + p.vx * dt * 2.2, y2 = p.y + p.vy * dt * 2.2;
                g.strokeStyle = `rgba(255, ${200 + 55 * u | 0}, ${120 + 100 * u | 0}, ${u})`;
                g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x2, y2); g.stroke();
                p.x += p.vx * dt; p.y += p.vy * dt;
            }
            raf = requestAnimationFrame(quadro);
        }
        return {
            ligar() { alvo = 1; if (!raf) { medir(); raf = requestAnimationFrame(quadro); } },
            desligar() { alvo = 0; }
        };
    })();
    function atualizarBotoesTurno() {
        inicioEl.classList.toggle('ligada', corrente.length > 1);
        iniciarEl.classList.toggle('ativo', turno);
        iniciarEl.classList.toggle('pronto', !turno && corrente.length > 1 && correnteCompleta());
        /* as correntes brigando no GeraCorrente continuam durante o turno */
        const gerando = !!puxando || !!puxandoRemoto;
        inicioEl.classList.toggle('gerando', gerando || turno);
        raiz.classList.toggle('puxando-corrente', gerando);     // puxando: os valores das peças somem
        if (gerando || turno) Briga.ligar(); else Briga.desligar();
    }
    function comecarTurno() {
        if (corrente[corrente.length - 1] !== 'INICIAR') corrente.push('INICIAR');
        turno = true;
        vez = 0;                                             // quem está no começo da corrente (A) joga primeiro
        aplicarCorrente();
        renderBoard();
        playSound(AUDIO_URLS.bossForm);
        Mesa.evento('turno', { ordem: corrente.filter(ehCasa).map(getCardAtSlotKey) });
    }
    function soltarCorrente() {
        const tinha = corrente.length > 1;
        limparCorrente();
        renderBoard();
        if (tinha) playSound(AUDIO_URLS.quebraLinha);
    }
    function recusar() {
        playSound(AUDIO_URLS.naoPodeMarcar);
        iniciarEl.classList.remove('recusa'); void iniciarEl.offsetWidth; iniciarEl.classList.add('recusa');
    }
    /* casa fora de ordem (a corrente tem que começar na A): som de recusa + piscada vermelha */
    function recusarCasa(slot) {
        playSound(AUDIO_URLS.naoPodeMarcar);
        const card = slot.querySelector('.slot-card');
        if (!card) return;
        card.classList.remove('recusa'); void card.offsetWidth; card.classList.add('recusa');
        setTimeout(() => card.classList.remove('recusa'), 500);
    }
    /* A CORRENTE ESTOURA: os elos voam para os lados, giram, caem e somem */
    let estouro = null;
    /** remoto = estado vindo de outra ficha (só anima aqui, sem reenviar). */
    function estourarCorrente(remoto) {
        const pecas = [];
        for (let i = 0; i + 1 < corrente.length; i++) {
            const a = centroDoSlot(corrente[i]), b = centroDoSlot(corrente[i + 1]);
            if (!a || !b) continue;
            const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
            if (dist < 1) continue;
            const ang = Math.atan2(dy, dx), ux = dx / dist, uy = dy / dist;
            const n = Math.max(2, Math.ceil((dist - ELO.L) / ELO.passo) + 1), passo = (dist - ELO.L) / (n - 1);
            for (let k = 0; k < n; k++) {
                const t = ELO.L / 2 + k * passo, lado = Math.random() < 0.5 ? -1 : 1;
                const v = 120 + Math.random() * 260;
                pecas.push({
                    x: a.x + ux * t, y: a.y + uy * t, ang, deFrente: k % 2 === 0,
                    vx: -uy * lado * v + (Math.random() - 0.5) * 160,     // para os lados da corrente
                    vy: ux * lado * v - 80 - Math.random() * 160,
                    va: (Math.random() - 0.5) * 18
                });
            }
        }
        pararDePuxar();
        if (remoto) { if (!aplicar(remoto)) limparCorrente(); renderBoard(true); }
        else { limparCorrente(); renderBoard(); }
        playSound(AUDIO_URLS.quebraLinha);
        if (!pecas.length) return;
        const DUR = 750, t0 = performance.now();
        let ult = t0;
        if (estouro) cancelAnimationFrame(estouro);
        const quadro = (agora) => {
            if (connections.length || puxando) { estouro = null; drawLines(); return; }   // nova corrente: para
            const dt = Math.min(0.05, (agora - ult) / 1000); ult = agora;
            const u = (agora - t0) / DUR;
            ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
            if (u >= 1) { estouro = null; return; }
            ctx.save();
            ctx.globalAlpha = 1 - u * u;
            pecas.forEach(p => {
                p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.ang += p.va * dt;
                elo(p.x, p.y, p.ang, p.deFrente);
            });
            ctx.restore();
            estouro = requestAnimationFrame(quadro);
        };
        estouro = requestAnimationFrame(quadro);
    }
    /* SOLTOU NO MEIO DO CAMINHO: a corrente é puxada de volta para dentro do
       GeraCorrente (a ponta volta pelo mesmo caminho, cada vez mais rápido) */
    /** remoto = estado vindo de outra ficha (só anima aqui, sem reenviar). */
    function recolherCorrente(ultimo, remoto) {
        const pts = corrente.map(centroDoSlot).filter(Boolean);
        if (ultimo) pts.push(ultimo);
        if (remoto) { if (!aplicar(remoto)) limparCorrente(); renderBoard(true); }
        else { limparCorrente(); renderBoard(); }
        if (pts.length < 2) return;
        const segs = [];
        let total = 0;
        for (let i = 0; i + 1 < pts.length; i++) {
            const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
            segs.push({ a: pts[i], b: pts[i + 1], d }); total += d;
        }
        if (total < 1) return;
        playSound(AUDIO_URLS.tapClick);
        const DUR = Math.min(700, 260 + total * 0.35), t0 = performance.now();
        if (estouro) cancelAnimationFrame(estouro);
        const quadro = (agora) => {
            if (connections.length || puxando) { estouro = null; drawLines(); return; }   // começou outra corrente: para
            const u = Math.min(1, (agora - t0) / DUR);
            ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
            if (u >= 1) { estouro = null; return; }
            let resta = total * (1 - u * u);                       // ease-in: acelera para dentro
            for (const sg of segs) {
                if (resta <= 0) break;
                const f = Math.min(1, resta / sg.d);
                desenharCorrente(sg.a.x, sg.a.y, sg.a.x + (sg.b.x - sg.a.x) * f, sg.a.y + (sg.b.y - sg.a.y) * f);
                resta -= sg.d;
            }
            estouro = requestAnimationFrame(quadro);
        };
        estouro = requestAnimationFrame(quadro);
    }
    /* para de puxar sem mexer na corrente (estouro, morte…) */
    function pararDePuxar() {
        if (!puxando) return;
        puxando = null;
        document.removeEventListener('mousemove', puxarMove);
        document.removeEventListener('mouseup', puxarFim);
        pararMakeChain();
    }
    /* som da corrente sendo gerada (um só, recomeça a cada puxada) */
    const somMake = AUDIO_URLS.makeChain ? new Audio(AUDIO_URLS.makeChain) : null;
    if (somMake) { somMake.preload = 'auto'; somMake.volume = 0.7; }
    function tocarMakeChain() {
        if (!somMake) return;
        try { somMake.currentTime = 0; const p = somMake.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    }
    function pararMakeChain() { if (somMake) try { somMake.pause(); } catch (_) {} }
    inicioEl.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        if (turno) { estourarCorrente(); return; }          // corrente completa: um clique no GeraCorrente → estoura
        if (!corrente.length) corrente = ['INICIO'];
        puxando = { recusou: false };
        tocarMakeChain();
        atualizarBotoesTurno();
        document.addEventListener('mousemove', puxarMove);
        document.addEventListener('mouseup', puxarFim);
        puxarMove(e);
    });
    inicioEl.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); if (corrente.length) soltarCorrente(); });
    function puxarMove(e) {
        if (!puxando) return;
        const alvo = document.elementFromPoint(e.clientX, e.clientY);
        const slot = alvo && alvo.closest('.mod-grid .slot.has-card');
        if (slot) {
            /* corrente EM SEQUÊNCIA: A → B → C → D → E, uma de cada vez. Só prende
               a PRÓXIMA casa ocupada depois da última presa (a 1ª é a A, ou a
               primeira ocupada se a A estiver vazia). Pular uma casa → recusa
               (som + piscada vermelha); voltar para uma casa já presa não faz nada. */
            const alvoIdx = parseInt(slot.dataset.index);
            const presas = corrente.filter(ehCasa);
            const ultimo = presas.length ? idxDaCasa(presas[presas.length - 1]) : -1;
            const proxima = casasOcupadas().find(k => idxDaCasa(k) > ultimo && !corrente.includes(k));
            if (proxima && alvoIdx === idxDaCasa(proxima)) {
                corrente.push(proxima);
                aplicarCorrente();
                renderBoard();
                /* 1º personagem → newChain 2 … 5º personagem → newChain 6 */
                const n = cardNumbers[proxima] + 1;
                playSound(AUDIO_URLS[`newChain_${n}`] || AUDIO_URLS.tapClick);
            } else if (alvoIdx > ultimo) {
                if (puxando.recusouCasa !== alvoIdx) { puxando.recusouCasa = alvoIdx; recusarCasa(slot); }
            }
        } else puxando.recusouCasa = null;
        const noIniciar = alvo && alvo.closest('#turnoIniciar');   // chegou no FechaCorrente
        if (noIniciar) {
            if (correnteCompleta()) { puxarFim(null); comecarTurno(); return; }
            if (!puxando.recusou) { puxando.recusou = true; recusar(); }
        } else puxando.recusou = false;
        const de = centroDoSlot(corrente[corrente.length - 1]);
        const p = pontoNoCanvas(e);
        puxando.ultimo = p;                                  // ponta da corrente (para recolher)
        if (de) updateTempLine(de.x, de.y, p.x, p.y, false);
        enviarPonta(p);
    }
    /* ---------- CORRENTE AO VIVO: os outros veem a corrente sendo puxada ----------
       Enquanto puxa, a ponta (em px da mesa, igual em qualquer tamanho de janela)
       vai pelo canal ~30 vezes por segundo, junto com as casas já presas. */
    let pontaEnviada = 0;
    function enviarPonta(p, fim) {
        if (!canal) return;
        const agora = performance.now();
        if (!fim && agora - pontaEnviada < 33) return;
        pontaEnviada = agora;
        canal.postMessage({ tipo: 'corrente-ponta', personagem: F.slug, corrente: corrente.slice(), ponta: p ? { x: Math.round(p.x), y: Math.round(p.y) } : null, fim: !!fim });
    }
    function pontaRemota(d) {
        if (puxando) return;                                 // eu mesmo estou puxando: a minha vale
        if (d.fim) {
            if (puxandoRemoto) clearTimeout(puxandoRemoto.timer);
            puxandoRemoto = null;
            atualizarBotoesTurno();
            return;
        }
        if (Array.isArray(d.corrente) && d.corrente.join() !== corrente.join()) { corrente = d.corrente.slice(); aplicarCorrente(); renderBoard(true); }
        const novo = !puxandoRemoto;
        if (puxandoRemoto) clearTimeout(puxandoRemoto.timer);
        puxandoRemoto = { ponta: d.ponta, timer: setTimeout(() => { puxandoRemoto = null; atualizarBotoesTurno(); drawLines(); }, 1500) };  // a outra aba fechou no meio
        ultimaPontaRemota = d.ponta;
        if (novo) atualizarBotoesTurno();
        const de = centroDoSlot(corrente[corrente.length - 1]);
        if (de && d.ponta) updateTempLine(de.x, de.y, d.ponta.x, d.ponta.y, false);
    }
    /* soltou o mouse: chegou no FechaCorrente (puxarFim(null) → começa o turno)
       ou parou no meio do caminho → a corrente volta para o GeraCorrente */
    function puxarFim(e) {
        if (!puxando) return;
        const ultimo = puxando.ultimo;
        pararDePuxar();
        enviarPonta(ultimo, true);
        if (e === null) { aplicarCorrente(); renderBoard(); return; }
        recolherCorrente(ultimo);
    }
    inicioEl.addEventListener('dragstart', (e) => e.preventDefault());
    iniciarEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (turno) { estourarCorrente(); return; }          // corrente completa: um clique no FechaCorrente → estoura
        if (corrente.length > 1 && correnteCompleta()) comecarTurno();
        else recusar();
    });

    /* ---------- VIDA 0: o personagem some do slot ---------- */
    function definirMorto(cardId, morto) {
        if (!morto) { if (mortos.delete(cardId)) renderDeck(); return; }
        if (!mortos.has(cardId)) { mortos.add(cardId); renderDeck(); }
        const pos = findCardOnBoard(cardId);
        if (!pos || saindo.has(cardId)) return;
        /* morreu alguém: a corrente ESTOURA (antes de marcar a peça, porque o
           estouro redesenha o tabuleiro) */
        if (corrente.length > 1 || puxando) estourarCorrente();
        saindo.add(cardId);
        const el = raiz.querySelector(`.slot-card[data-card-id="${cardId}"]`);
        if (el) el.classList.add('morrendo');
        setTimeout(() => {
            saindo.delete(cardId);
            const p = findCardOnBoard(cardId);
            if (!p) return;
            const k = getSlotKey(p.side, p.lane, p.index);
            setCardAt(p.side, p.lane, p.index, null);
            if (corrente.includes(k)) limparCorrente();
            renderBoard();
        }, 700);
    }

    /* ---------- DECK DE CARTAS (embaixo da tela) ----------
       As cartas de quem ainda não está na mesa ficam em leque embaixo da tela
       (só a metade de cima aparece). Clicar numa carta → ela voa até a
       primeira casa livre (A → E) e vira o ícone do personagem. Tirar o
       personagem da casa (botão direito no ícone) → a carta volta ao deck. */
    const deckEl = document.getElementById('deckCartas');
    const CW = 344 * DECK.escala, CH = 510 * DECK.escala;
    const LANE_DECK = LANES[LANES.length - 1];
    const cartas = {};                        // id → elemento da carta
    const voando = new Map();                 // carta a caminho da mesa: id → casa reservada
    const MEU_DECK = DECK.ordem.filter(ehMinha);          // só a carta do dono da ficha
    MEU_DECK.forEach(id => {
        const ch = cardMap[id];
        if (!ch || !ch.carta || !deckEl) return;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'carta fora';
        el.dataset.cardId = id;
        el.title = ch.name;
        el.style.width = CW + 'px'; el.style.height = CH + 'px';
        el.innerHTML = `<img src="${ch.carta}" alt="${esc(ch.name)}" draggable="false">`;
        el.addEventListener('click', (e) => { e.stopPropagation(); jogarCarta(id); });
        el.addEventListener('contextmenu', (e) => e.preventDefault());
        deckEl.appendChild(el);
        cartas[id] = el;
    });
    const naMao = (id) => !isCardOnBoard(id) && !voando.has(id);   // (vida 0: fica no deck, apagada)
    function renderDeck() {
        const mao = MEU_DECK.filter(id => cartas[id] && naMao(id));
        const meio = (mao.length - 1) / 2;
        Object.keys(cartas).forEach(id => {
            const el = cartas[id], i = mao.indexOf(id);
            if (i < 0) { el.classList.add('fora'); if (!voando.has(id)) el.classList.remove('sumida'); return; }
            const k = i - meio;                                   // 0 = a do meio
            el.classList.remove('fora', 'sumida');
            const semVida = mortos.has(id);
            el.classList.toggle('sem-vida', semVida);
            el.title = cardMap[id].name + (semVida ? ' — sem vida' : '');
            el.style.setProperty('--x', (Palco.W / 2 + k * DECK.passo - CW / 2).toFixed(1) + 'px');
            el.style.setProperty('--y', (Palco.H - CH / 2 + DECK.arco * k * k).toFixed(1) + 'px');
            el.style.setProperty('--giro', (k * DECK.giro).toFixed(2) + 'deg');
            el.style.zIndex = String(20 - Math.round(Math.abs(k) * 2));   // a do meio por cima
        });
    }
    function jogarCarta(id) {
        if (!naMao(id)) return;
        if (mortos.has(id)) { playSound(AUDIO_URLS.naoPodeMarcar); return; }   // vida 0: não entra na mesa
        const reservadas = [...voando.values()];
        const livre = [...Array(TOTAL_SLOTS).keys()].find(i => !getCardAt('A', LANE_DECK, i) && !reservadas.includes(i));
        const slot = livre === undefined ? null : slotMap[getSlotKey('A', LANE_DECK, livre)];
        if (!slot) { playSound(AUDIO_URLS.naoPodeMarcar); return; }      // mesa cheia
        const el = cartas[id];
        const de = el.getBoundingClientRect(), para = slot.getBoundingClientRect();
        const a = Palco.ponto({ clientX: de.left + de.width / 2, clientY: de.top + de.height / 2 });
        const b = Palco.ponto({ clientX: para.left + para.width / 2, clientY: para.top + para.height / 2 });
        const giro = parseFloat(el.style.getPropertyValue('--giro')) || 0;
        voando.set(id, livre);
        el.classList.add('sumida');                               // some do deck na hora
        renderDeck();
        const img = document.createElement('img');
        img.src = cardMap[id].carta; img.alt = ''; img.className = 'carta-voando'; img.draggable = false;
        Object.assign(img.style, { left: a.x + 'px', top: a.y + 'px', width: CW + 'px', height: CH + 'px' });
        palco.appendChild(img);
        const k = (para.width / Palco.s) / CW, dx = b.x - a.x, dy = b.y - a.y;
        const anim = img.animate([
            { transform: `translate(-50%, -50%) rotate(${giro}deg) scale(1)`, opacity: 1 },
            { transform: `translate(-50%, -50%) translate(${dx * 0.45}px, ${dy * 0.55 - 70}px) rotate(${giro / 3}deg) scale(${(1 + k) / 2 * 1.08})`, opacity: 1, offset: 0.55 },
            { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(0deg) scale(${k})`, opacity: 0 }
        ], { duration: 560, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
        const fim = () => {
            img.remove();
            voando.delete(id);
            if (!getCardAt('A', LANE_DECK, livre) && !isCardOnBoard(id)) {
                addCardToSlot(slot, id);
                const novo = slot.querySelector('.slot-card');
                if (novo) novo.classList.add('chegou');
            } else renderBoard();
        };
        anim.onfinish = fim; anim.oncancel = fim;
    }
    /* os ganchos de baixo (B, C, D) sobem para segurar o ícone quando a casa tem alguém */
    function atualizarGanchosBaixo() {
        raiz.querySelectorAll('.gancho-baixo').forEach(g => {
            const id = getCardAt('A', LANE_DECK, parseInt(g.dataset.index));
            g.classList.toggle('segurando', !!id && !saindo.has(id));
        });
    }

    /* ---------- ITENS SOLTOS NA MESA ----------
       Item arrastado para FORA do inventário → cai num lugar livre da mesa
       (longe do centro, onde caem os dados e moedas, e longe dos outros itens).
       Todos veem (vai junto com o estado do tabuleiro). Qualquer jogador VIVO
       clica nele → o item voa até o retrato dele (canto superior esquerdo) e
       entra no inventário. */
    const itensEl = document.getElementById('itensMesa');
    const catalogoItens = {};
    (window.CATALOGO.ITEMS_CATALOG || []).forEach(c => { catalogoItens[c.id] = c; });
    const elItens = new Map();                // uid → elemento
    const vindoDe = new Map();                // uid → ponto (px da mesa) de onde o MEU item foi solto (animação)
    let itensJaVistos = false;                // na 1ª renderização (abrir a página) os itens já estão lá: sem queda
    const ITEM_TAM = 74;
    function pontoNaMesa(clientX, clientY) {
        const r = itensEl.getBoundingClientRect();
        return { x: (clientX - r.left) / Palco.sMesa, y: (clientY - r.top) / Palco.sMesa };
    }
    function lugarLivre() {
        const W = itensEl.offsetWidth, H = itensEl.offsetHeight, cx = W / 2, cy = H / 2;
        let melhor = null, folgaMelhor = -1;
        for (let k = 0; k < 40; k++) {
            const x = W * (0.12 + Math.random() * 0.76), y = H * (0.14 + Math.random() * 0.56);
            if (Math.hypot((x - cx) / 1.4, y - cy) < 150) continue;           // o meio é dos dados e moedas
            const folga = Math.min(999, ...itensMesa.map(i => Math.hypot(i.x - x, i.y - y)));
            if (folga > 110) return { x, y };
            if (folga > folgaMelhor) { folgaMelhor = folga; melhor = { x, y }; }
        }
        return melhor || { x: W * 0.25, y: H * 0.35 };
    }
    function soltarItem(id, clientX, clientY) {
        if (!catalogoItens[id]) return false;
        const p = lugarLivre();
        const uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        itensMesa = itensMesa.concat([{ uid, id, x: Math.round(p.x), y: Math.round(p.y), giro: Math.round(Math.random() * 50 - 25) }]);
        if (clientX != null) vindoDe.set(uid, pontoNaMesa(clientX, clientY));
        renderBoard();
        Mesa.evento('item-solto', { item: catalogoItens[id].name, id });
        return true;
    }
    function renderItens() {
        if (!itensEl) return;
        const ficam = new Set(itensMesa.map(i => i.uid));
        elItens.forEach((el, uid) => {
            if (ficam.has(uid)) return;
            elItens.delete(uid);
            el.classList.add('sumiu');                                   // alguém pegou
            setTimeout(() => el.remove(), 420);
        });
        itensMesa.forEach(it => {
            if (elItens.has(it.uid)) return;
            const cat = catalogoItens[it.id];
            if (!cat) return;
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'item-mesa'; b.title = cat.name;
            b.style.left = it.x + 'px'; b.style.top = it.y + 'px';
            b.style.setProperty('--giro', (it.giro || 0) + 'deg');
            b.innerHTML = `<img src="${cat.icon}" alt="${esc(cat.name)}" draggable="false">`;
            b.addEventListener('click', (e) => { e.stopPropagation(); pegarItem(it.uid, b); });
            b.addEventListener('contextmenu', (e) => e.preventDefault());
            b.addEventListener('mousedown', (e) => e.stopPropagation());
            itensEl.appendChild(b);
            elItens.set(it.uid, b);
            if (!itensJaVistos) return;
            const de = vindoDe.get(it.uid);
            vindoDe.delete(it.uid);
            if (de) {                                                    // o meu: voa da mão até a mesa
                const dx = de.x - it.x, dy = de.y - it.y;
                b.animate([
                    { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(-8deg) scale(1.3)` },
                    { transform: `translate(-50%, -50%) translate(${dx * 0.35}px, ${dy * 0.35 - 110}px) rotate(${(it.giro || 0) / 2}deg) scale(1.2)`, offset: 0.55 },
                    { transform: `translate(-50%, -50%) rotate(${it.giro || 0}deg) scale(1)` }
                ], { duration: 650, easing: 'cubic-bezier(0.45, 0, 0.3, 1)' }).onfinish = () => { b.classList.add('pousou'); playSound(AUDIO_URLS.tapClick); };
            } else {                                                     // de outro jogador: cai do alto
                b.classList.add('caindo');
                setTimeout(() => playSound(AUDIO_URLS.tapClick), 420);
            }
        });
        itensJaVistos = true;
    }
    function pegarItem(uid, el) {
        const it = itensMesa.find(i => i.uid === uid);
        if (!it) return;
        const eu = Mesa.estado() || {};
        if (eu.morto || eu.vida === 0 || eu.sanidade === 0) { playSound(AUDIO_URLS.naoPodeMarcar); return; }   // morto (vida ou sanidade) não pega
        const inv = window.invFunctions;
        if (!inv || !inv.cabe(it.id)) { playSound(AUDIO_URLS.naoPodeMarcar); return; }               // inventário cheio (ou arma travada no turno)
        itensMesa = itensMesa.filter(i => i.uid !== uid);
        elItens.delete(uid);
        renderBoard();
        /* voa até o retrato (canto superior esquerdo) e entra no inventário */
        const de = el.getBoundingClientRect(), alvo = document.getElementById('coinOverlay').getBoundingClientRect();
        const a = Palco.ponto({ clientX: de.left + de.width / 2, clientY: de.top + de.height / 2 });
        const b = Palco.ponto({ clientX: alvo.left + alvo.width / 2, clientY: alvo.top + alvo.height / 2 });
        el.remove();
        const img = document.createElement('img');
        img.src = catalogoItens[it.id].icon; img.alt = ''; img.className = 'item-voando'; img.draggable = false;
        const tam = de.width / Palco.s;
        Object.assign(img.style, { left: a.x + 'px', top: a.y + 'px', width: tam + 'px', height: tam + 'px' });
        palco.appendChild(img);
        playSound(AUDIO_URLS.tapClick);
        const dx = b.x - a.x, dy = b.y - a.y;
        const anim = img.animate([
            { transform: `translate(-50%, -50%) rotate(${it.giro || 0}deg) scale(1)`, opacity: 1 },
            { transform: `translate(-50%, -50%) translate(${dx * 0.45}px, ${dy * 0.45 - 140}px) rotate(180deg) scale(1.35)`, opacity: 1, offset: 0.5 },
            { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(360deg) scale(0.5)`, opacity: 0.2 }
        ], { duration: 720, easing: 'cubic-bezier(0.45, 0, 0.3, 1)' });
        const fim = () => {
            img.remove();
            inv.receber(it.id);
            const retrato = document.getElementById('coinOverlay');
            retrato.classList.remove('recebeu'); void retrato.offsetWidth; retrato.classList.add('recebeu');
            Mesa.evento('item-pego', { item: catalogoItens[it.id].name, id: it.id });
        };
        anim.onfinish = fim; anim.oncancel = fim;
    }

    /* ---------- VEZ NO TURNO ----------
       Durante o turno: quem está na vez ganha o "Position" (setinha subindo e
       descendo em cima do ícone) e os outros ficam um pouco mais escuros.
       SkipTurn (canto superior esquerdo da mesa) → passa para o próximo da
       corrente; depois do último, volta ao primeiro e o papel "Turno" soma 1.
       Botão direito no papel "Turno" → volta para o TURNO 1. */
    const ordemDaVez = () => corrente.filter(ehCasa);
    let skipAberto = false;
    const skipEl = document.getElementById('skipTurn');
    const turnoPapel = document.getElementById('turnoPapel');
    const turnoTexto = document.getElementById('turnoTexto');
    /* é a vez DESTA ficha? (o mestre pode passar a vez de qualquer um) */
    function minhaVez() {
        const ordem = ordemDaVez();
        return !!turno && vez >= 0 && vez < ordem.length && ehMinha(getCardAtSlotKey(ordem[vez]));
    }
    function passarVez() {
        if (!turno || !minhaVez()) { playSound(AUDIO_URLS.naoPodeMarcar); return; }   // só quem está na vez pula
        const ordem = ordemDaVez();
        if (!ordem.length) return;
        skipEl.classList.remove('apertado'); void skipEl.offsetWidth; skipEl.classList.add('apertado');
        vez += 1;
        if (vez >= ordem.length) {
            /* o último jogou: começa o PRÓXIMO TURNO com a mesma corrente, de volta no
               primeiro. Ela só estoura se alguém morrer ou clicar nas pontas → ROUND DE ESTRATÉGIA. */
            vez = 0;
            rodada += 1;
            turnoTexto.classList.remove('mudou'); void turnoTexto.offsetWidth; turnoTexto.classList.add('mudou');
            Mesa.evento('fim-do-turno', { rodada });
        }
        playSound(AUDIO_URLS.tapClick);
        renderBoard();
        Mesa.evento('vez', { personagem: getCardAtSlotKey(ordem[vez]), rodada });
    }
    skipEl.addEventListener('click', (e) => { e.stopPropagation(); passarVez(); });
    turnoPapel.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (rodada === 1) return;
        rodada = 1;
        playSound(AUDIO_URLS.tapClick);
        renderBoard();
    });
    function atualizarVez() {
        const ordem = turno ? ordemDaVez() : [];
        if (vez >= ordem.length) vez = ordem.length ? 0 : -1;
        const chaveDaVez = turno && vez >= 0 ? ordem[vez] : null;
        raiz.classList.toggle('em-turno', !!chaveDaVez);
        slots.forEach(slot => {
            const key = getSlotKey(slot.dataset.side, slot.dataset.lane, parseInt(slot.dataset.index));
            const card = slot.querySelector('.slot-card');
            const naVez = key === chaveDaVez && !!card;
            if (card) card.classList.toggle('na-vez', naVez);
            let marca = slot.querySelector('.marca-vez');
            if (naVez && !marca) {
                marca = document.createElement('img');
                marca.className = 'marca-vez'; marca.alt = ''; marca.draggable = false;
                marca.src = CATALOGO.IMG.TURNO.POSITION;
                slot.appendChild(marca);
            } else if (!naVez && marca) marca.remove();
        });
        turnoTexto.textContent = 'TURNO ' + rodada;
        skipEl.classList.toggle('travado', !!chaveDaVez && !minhaVez());   // não é a sua vez: o SkipTurn fica recolhido
        const skipFora = !!chaveDaVez && minhaVez();
        if (skipFora && !skipAberto) playSound(AUDIO_URLS.skipTurn);          // o SkipTurn é puxado para fora: som
        skipAberto = skipFora;
        document.body.classList.toggle('fora-da-vez', turno && !minhaVez()); // e os dados e a Clash Coin ficam escuros
    }

    /* ---------- RENDERIZAÇÃO ---------- */
    function renderBoard(semCompartilhar) {
        for (let s = 0; s < 2; s++) {
            const side = s === 0 ? 'A' : 'B';
            for (let l = 0; l < LANES.length; l++) {
                const lane = LANES[l];
                for (let i = 0; i < TOTAL_SLOTS; i++) {
                    const key = getSlotKey(side, lane, i);
                    const slot = slotMap[key];
                    if (!slot) continue;
                    const cardId = boardState[s][l][i];
                    slot.querySelectorAll('.slot-card, .placeholder, .col-label, .plus-icon').forEach(n => n.remove());
                    if (cardId && cardMap[cardId]) {
                        const div = document.createElement('div');
                        div.className = 'slot-card';
                        div.dataset.cardId = cardId;
                        div.style.backgroundImage = `url(${cardMap[cardId].image})`;
                        if (key === bossSlotKey) div.classList.add('boss');
                        div.draggable = podeMexer(side) && ehMinha(cardId);   // arrasta só a sua (pode trocar de lugar com outra)
                        div.dataset.source = 'board';
                        div.dataset.side = side;
                        div.dataset.lane = lane;
                        div.dataset.index = i;
                        div.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); if (podeMexer(side) && ehMinha(cardId)) removeCardFromSlot(slot); else trancado(slot); });
                        div.addEventListener('dragstart', onDragStart);
                        div.addEventListener('dragend', onDragEnd);
                        div.addEventListener('mousedown', lineMouseDownHandler);
                        div._lineCardId = cardId;
                        div._slotKey = key;
                        slot.appendChild(div);
                        slot.classList.add('has-card');

                        /* sem moedinha nem número da ordem em cima do ícone
                           (a corrente é sempre A → E); o overlay fica só para
                           o X de ataque e o escudo */
                        const overlay = document.createElement('div');
                        overlay.className = 'card-overlay';
                        if (isCrossTarget(key)) {
                            const xDiv = document.createElement('div');
                            xDiv.className = 'x-icon';
                            xDiv.style.backgroundImage = `url(${X_ICON})`;
                            overlay.appendChild(xDiv);
                        }
                        div.appendChild(overlay);
                    } else {
                        slot.classList.remove('has-card');
                        const plus = document.createElement('span');
                        plus.className = 'plus-icon';
                        plus.textContent = '+';
                        slot.appendChild(plus);
                    }
                    const label = document.createElement('span');
                    label.className = 'col-label';
                    label.textContent = colNames[i] || '';
                    slot.appendChild(label);
                }
            }
        }
        atualizarBotoesTurno();
        drawLines();
        atualizarGanchosBaixo();
        atualizarVez();
        renderItens();
        renderDeck();
        if (!semCompartilhar) compartilhar();
        aoRenderizar.forEach(fn => { try { fn(); } catch (_) {} });
    }

    /* ---------- INICIALIZAÇÃO ---------- */
    const aoRenderizar = [];
    raiz.classList.toggle('modo-mestre', MESTRE);
    renderBoard(true);
    let resizeTimeout = null;
    const redesenhar = () => { clearTimeout(resizeTimeout); resizeTimeout = setTimeout(drawLines, 120); };
    window.addEventListener('resize', redesenhar);
    if ('ResizeObserver' in window) new ResizeObserver(redesenhar).observe(boardWrapper);
    /* vida / sanidade / moedas das peças: só aparecem com o cursor em cima da mesa */
    boardWrapper.addEventListener('mouseenter', () => raiz.classList.add('mouse-na-mesa'));
    boardWrapper.addEventListener('mouseleave', () => raiz.classList.remove('mouse-na-mesa'));
    document.addEventListener('dragover', e => e.preventDefault());
    document.addEventListener('drop', e => e.preventDefault());

    return {
        tooltipAberto, fecharTooltip: closeTooltip,
        /** Elemento da peça no tabuleiro (ou null se não estiver lá). */
        peca(cardId) { return raiz.querySelector(`.slot-card[data-card-id="${cardId}"]`); },
        /** fn() roda sempre que o tabuleiro é redesenhado. */
        aoRenderizar(fn) { aoRenderizar.push(fn); fn(); },
        vazio() { return boardState.every(lado => lado.every(l => l.every(c => !c))); },
        /** Pode jogar dado/moeda na mesa? Sem turno: todos · no turno: só quem está na vez (e o mestre). */
        podeJogar() { return !turno || minhaVez(); },
        /** A corrente está feita (turno em andamento)? */
        emTurno() { return !!turno; },
        /** Solta um item do inventário NA MESA (id do catálogo; x/y = onde o mouse soltou, na tela). */
        soltarItem,
        /** Peça de quem está na vez (ou null fora do turno). */
        daVez() { const o = ordemDaVez(); return turno && vez >= 0 && vez < o.length ? getCardAtSlotKey(o[vez]) : null; },
        /** Vida 0 → a peça some do slot (e da corrente); vida > 0 → pode voltar a ser posta. */
        definirMorto,
        /** Coloca várias peças de uma vez: [[side, lane, index, cardId], ...] */
        montar(lista) {
            lista.forEach(([side, lane, index, cardId]) => { if (LANES.includes(lane) && !getCardAt(side, lane, index) && !(side === 'A' && isCardOnBoard(cardId))) setCardAt(side, lane, index, cardId); });
            renderBoard();
        }
    };
})();
window.Tabuleiro = Tabuleiro;

/* ==================================================================
   O CHÃO DA MESA — dados e moedas jogados caem em cima do Grid
   - caem SEMPRE no centro da mesa (o meio do Grid, entre o lado dos
     JOGADORES e o do MESTRE), sem nada escrito: o dado mostra só o valor
     (ou o ícone de crítico) e a moeda só a face
   - o que cai tira o que estava lá antes
   - quem jogou da própria ficha: o dado sai do painel / a moeda sai do
     botão; quem jogou de outra ficha: cai do alto
   - fica na mesa alguns segundos e some
   ================================================================== */
const ChaoMesa = (function () {
    const chao = document.getElementById('chaoMesa');
    const G = GRADE;
    const FICA_MS = 7000;
    const CENTRO = { x: G.W / 2, y: G.H / 2 };
    let atual = null;                      // o que está no centro da mesa agora

    /** Centro de um elemento da tela no sistema do Grid (ou null). */
    function origemDe(el) {
        if (!el) return null;
        const r = el.getBoundingClientRect(), b = chao.getBoundingClientRect();
        if (!r.width) return null;
        return { x: (r.left + r.width / 2 - b.left) / Palco.sMesa, y: (r.top + r.height / 2 - b.top) / Palco.sMesa };
    }
    function digitos(n) {
        return String(n).split('').map(d => `<img src="${IMG.DIGITOS[d]}" alt="${d}">`).join('');
    }
    function sumir(el, ms) {
        if (!el || el.classList.contains('cm-some')) return;
        el.style.setProperty('--sumir', ms + 'ms');
        el.classList.add('cm-some');
        setTimeout(() => el.remove(), ms);
    }
    function largar(el, p) {
        sumir(atual, 250);                 // o anterior sai do centro
        atual = el;
        el.style.left = p.x + 'px';
        el.style.top = p.y + 'px';
        chao.appendChild(el);
        setTimeout(() => { if (atual === el) atual = null; sumir(el, 700); }, FICA_MS);
    }
    /** Trajetória (animação CSS cm-voo): do ponto de origem (ou do alto) até p,
        girando e quicando. giro(k) → transformação de giro na fração k do voo. */
    function arremesso(el, p, origem, giro, ms) {
        const dx = origem ? origem.x - p.x : (Math.random() - 0.5) * 120;
        const dy = origem ? origem.y - p.y : -260;
        const v = {
            '--dx': dx + 'px', '--dy': dy + 'px',
            '--mx': (dx * 0.45) + 'px', '--my': (origem ? Math.min(dy, 0) - 230 : dy * 0.35) + 'px',
            '--s0': origem ? 0.8 : 1.7, '--o0': origem ? 1 : 0, '--voo': ms + 'ms',
            '--g0': giro(0), '--g1': giro(0.5), '--g2': giro(0.82), '--g3': giro(0.9), '--g4': giro(1)
        };
        Object.entries(v).forEach(([k, val]) => el.style.setProperty(k, val));
        el.classList.add('cm-voando');
    }

    /** Centro de um elemento da tela em px do palco (ou null). */
    function noPalco(el) {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (!r.width) return null;
        return Palco.ponto({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
    }
    /** Um dado cai no centro da mesa. origem = elemento de onde ele sai (ou null = cai do alto).
        Com o Dados3D pronto, é o dado 3D (malha + texturas do FBX) que sai do ícone e rola na mesa. */
    function dado(ev, origemEl, volume) {
        if (window.Dados3D && Dados3D.pronto()) {
            sumir(atual, 250); atual = null;       // tira a moeda/valor anterior
            const jogou = Dados3D.jogar(ev.dado, ev.valor, {
                origem: noPalco(origemEl),
                centro: { x: G.LEFT + CENTRO.x, y: G.TOP + CENTRO.y },
                critico: ev.critico,                     // valor máximo: o dado acende em vermelho (sem som nem ícone)
                aoBater: () => tocar(SONS.dado, volume)
            });
            if (jogou) return;
        }
        const p = CENTRO;
        const info = C.DICE[ev.dado] || C.DICE.D20;
        const angulo = Math.round((Math.random() - 0.5) * 50);
        const el = document.createElement('div');
        el.className = 'cm-dado' + (ev.critico ? ' cm-critico' : '');
        el.innerHTML = `
            <div class="cm-sombra"></div>
            <div class="cm-corpo"><img class="cm-img" src="${info.icon}" alt="${esc(ev.dado)}"></div>
            <div class="cm-num">${digitos(ev.valor)}</div>`;
        const voltas = 2 + Math.floor(Math.random() * 2);
        const fim = 360 * voltas + angulo;
        arremesso(el, p, origemDe(origemEl), (k) => `rotate(${Math.round(fim * k)}deg)`, 760);
        largar(el, p);
        setTimeout(() => {
            el.classList.add('cm-pousou');
            tocar(SONS.dado, volume);              // crítico: sem som nem ícone próprios
        }, 580);
    }

    const FACES = {
        cara:   { img: IMG.CLASH.CARA,   rotulo: 'CARA' },
        coroa:  { img: IMG.CLASH.COROA,  rotulo: 'COROA' },
        golden: { img: IMG.CLASH.GOLDEN, rotulo: 'GOLDEN' },
        broken: { img: IMG.CLASH.BROKEN, rotulo: 'BROKEN' }
    };
    /** Uma moeda (Clash Coin) cai no centro da mesa girando e mostra a face. */
    /** Som de quando a moeda REVELA o resultado na mesa: só golden e broken
        (cara e coroa ficam só com o som do clique). */
    function somDaMoeda(resultado, volume) {
        if (resultado === 'golden') tocar(SONS.clashGolden, volume);
        else if (resultado === 'broken') tocar(SONS.clashBroken, volume);
    }
    const REVELA_MOEDA_2D = 660;   // moeda 2D (reserva): ms do clique até o resultado aparecer (a 3D avisa por aoRevelar)

    /** A Clash Coin cai na mesa. volume = do som golden/broken (1 = a minha, menor = de outro jogador). */
    function moeda(resultado, origemEl, volume) {
        if (volume == null) volume = 1;
        /* moeda 3D: sai do botão girando, quica e bambeia até deitar (igual ao dado) */
        if (window.Dados3D && Dados3D.moedaPronta && Dados3D.moedaPronta()) {
            sumir(atual, 250); atual = null;
            if (Dados3D.moeda(resultado, {
                origem: noPalco(origemEl),
                centro: { x: G.LEFT + CENTRO.x, y: G.TOP + CENTRO.y },
                aoRevelar: () => somDaMoeda(resultado, volume)
            })) return;
        }
        if (window.Dados3D) Dados3D.limpar(250);   // a moeda 2D tira o dado 3D da mesa
        const p = CENTRO;
        const f = FACES[resultado] || FACES.cara;
        const el = document.createElement('div');
        el.className = 'cm-moeda cm-' + resultado;
        el.innerHTML = `
            <div class="cm-sombra"></div>
            <div class="cm-corpo"><img class="cm-img" src="${f.img}" alt="${f.rotulo}"></div>`;
        const voltas = 6 + Math.floor(Math.random() * 3);
        arremesso(el, p, origemDe(origemEl), (k) => `rotateY(${Math.round(360 * voltas * k)}deg)`, 870);
        largar(el, p);
        setTimeout(() => { el.classList.add('cm-pousou'); somDaMoeda(resultado, volume); }, REVELA_MOEDA_2D);
    }

    return { dado, moeda };
})();
window.ChaoMesa = ChaoMesa;

/* ==================================================================
   HABILIDADES + INVENTÁRIO (código original adaptado)
   ================================================================== */
const Hab = (function iniciarHab() {
    const raiz = document.getElementById('modHab');
    const CONFIG = {
        ASSETS: C.ASSETS,
        SINS: C.SINS,
        SKILLS: C.SKILLS.map(s => ({ name: s.name, sin: s.sin, initial: (F.pericias && F.pericias[s.name]) || 0 })),
        DICE: C.DICE,
        PRESET_ITEMS: F.itensFixos || [],
        ITEMS_CATALOG: C.ITEMS_CATALOG
    };
    const normalizeText = (str) => String(str || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

    (function injectAssets() {
        const A = CONFIG.ASSETS;
        const root = document.documentElement;
        root.style.setProperty('--main-bg',           `url('${A.MAIN_BG}')`);
        root.style.setProperty('--slot-bg',           `url('${A.SLOT_BG}')`);
        root.style.setProperty('--card-bg',           `url('${A.CARD_BG}')`);
        root.style.setProperty('--skill-badge-bg',    `url('${A.SKILL_BADGE_BG}')`);
        root.style.setProperty('--confirm-dialog-bg', `url('${A.CONFIRM_DIALOG_BG}')`);
        root.style.setProperty('--search-icon',       `url('${A.SEARCH_ICON}')`);
        raiz.querySelectorAll('[data-asset]').forEach(el => { const k = el.dataset.asset; if (A[k]) el.src = A[k]; });
        document.getElementById('click-sound').src  = A.SOUND.CLICK;
        document.getElementById('select-sound').src = A.SOUND.SELECT;
        document.getElementById('dice-sound').src   = A.SOUND.DICE;
        document.getElementById('error-sound').src  = A.SOUND.ERROR;
    })();

    function playSound(id) {
        try { const el = document.getElementById(id); if (el) { el.currentTime = 0; el.play().catch(() => {}); } } catch (_) {}
    }
    const playDiceSound = () => playSound('dice-sound');
    const rollDice = (max) => Math.floor(Math.random() * max) + 1;

    let currentPage = 'skills';

    /* ---------- CONFIRMAÇÃO ---------- */
    const confirmOverlay  = document.getElementById('confirmOverlay');
    const confirmQuestion = document.getElementById('confirmQuestion');
    const confirmItemInfo = document.getElementById('confirmItemInfo');
    const confirmIcon     = document.getElementById('confirmIcon');
    const confirmName     = document.getElementById('confirmName');
    const confirmYes      = document.getElementById('confirmYes');
    const confirmNo       = document.getElementById('confirmNo');
    const confirmYesTexto = document.querySelector('#confirmYes span');
    let onConfirmCallback = null, onRecusaCallback = null;

    /* QUANTIDADE (compra na loja): − N + e o total em moedas */
    const confirmQtd = document.getElementById('confirmQtd');
    let qtd = 1, qtdRegra = null;                          // { max, preco, limite: o recado de quando chega no máximo }
    function mudarQtd(n) {
        qtd = Math.max(1, Math.min(qtdRegra.max, n));
        document.getElementById('qtdValor').textContent = qtd;
        document.getElementById('qtdTotal').textContent = qtd * qtdRegra.preco;
        document.getElementById('qtdMenos').disabled = qtd <= 1;
        document.getElementById('qtdMais').disabled = qtd >= qtdRegra.max;
        document.getElementById('qtdLimite').textContent = qtd >= qtdRegra.max ? qtdRegra.limite : '';
    }
    document.getElementById('qtdMenos').addEventListener('click', () => { mudarQtd(qtd - 1); playSound('click-sound'); });
    document.getElementById('qtdMais').addEventListener('click', () => { mudarQtd(qtd + 1); playSound('click-sound'); });

    /* aviso: true → só um recado, com o botão OK · quantidade: { max, preco } → escolhe quantos (vai para o onYes) */
    function askConfirm({ question, item, onYes, onNo, aviso, quantidade }) {
        confirmQtd.hidden = !quantidade;
        qtdRegra = quantidade || null;
        if (quantidade) mudarQtd(1);
        confirmNo.style.display = aviso ? 'none' : '';
        confirmYesTexto.textContent = aviso ? 'OK' : quantidade ? 'COMPRAR' : 'SIM';
        onRecusaCallback = onNo || null;
        confirmQuestion.textContent = question || 'TEM CERTEZA?';
        if (item && item.name && item.icon) {
            confirmItemInfo.style.display = 'flex';
            confirmIcon.src = item.icon; confirmIcon.alt = item.name;
            confirmName.textContent = item.name;
        } else confirmItemInfo.style.display = 'none';
        onConfirmCallback = onYes || null;
        confirmOverlay.classList.add('active');
        confirmYes.focus({ preventScroll: true });              // já marcado: ENTER confirma
        playSound('select-sound');
    }
    function closeConfirm() {
        confirmOverlay.classList.remove('active'); onConfirmCallback = onRecusaCallback = null;
        if (confirmOverlay.contains(document.activeElement)) document.activeElement.blur();
    }
    /* TECLADO na janela: ENTER = SIM/OK/COMPRAR (ou NÃO, se ele estiver marcado com o Tab) · ESC = fechar.
       Na captura: enquanto ela está aberta, nenhuma outra tecla chega na ficha. */
    window.addEventListener('keydown', (e) => {
        if (!confirmOverlay.classList.contains('active')) return;
        e.stopImmediatePropagation();
        if (e.key !== 'Enter' && e.key !== 'Escape') return;
        e.preventDefault();
        if (e.repeat) return;
        if (e.key === 'Escape') closeConfirm();
        else if (document.activeElement === confirmNo) confirmNo.click();
        else confirmYes.click();
    }, true);
    document.getElementById('confirmYes').addEventListener('click', () => {
        const cb = onConfirmCallback;
        closeConfirm();
        if (typeof cb === 'function') { try { cb(qtd); } catch (e) { console.error(e); } }
    });
    confirmNo.addEventListener('click', () => { const cb = onRecusaCallback; playSound('click-sound'); closeConfirm(); if (cb) cb(); });
    confirmOverlay.addEventListener('click', (e) => { if (e.target === confirmOverlay) closeConfirm(); });

    document.getElementById('btn-recall').addEventListener('click', () => {
        const isInv = currentPage === 'inventory';
        askConfirm({
            question: isInv ? 'DESEJA RESETAR TODO O INVENTÁRIO?' : 'DESEJA RESETAR TODOS OS PONTOS?',
            item: null,
            onYes: () => {
                if (isInv) window.invFunctions?.reset?.();
                else {
                    window.sinFunctions?.reset?.();
                    window.skillFunctions?.reset?.();
                    window.sinFunctions?.deselect?.();
                    window.skillFunctions?.setSelected(0);
                }
                playSound('click-sound');
            }
        });
    });

    /* ---------- PÁGINAS ---------- */
    const pageBtn1      = document.getElementById('pageBtn1');
    const pageBtn2      = document.getElementById('pageBtn2');
    const inventoryPage = document.getElementById('inventoryPage');
    const titleText     = document.getElementById('titleText');
    const sinsPanel     = document.getElementById('sinsPanel');
    const tableWrapper  = document.getElementById('tableWrapper');
    const telaHab       = document.getElementById('gaveta');

    pageBtn1.addEventListener('click', () => currentPage !== 'skills'    ? switchPage('skills')    : playSound('click-sound'));
    pageBtn2.addEventListener('click', () => currentPage !== 'inventory' ? switchPage('inventory') : playSound('click-sound'));

    function switchPage(page, opts) {
        const silencioso = opts && opts.silencioso;
        currentPage = page;
        if (!silencioso) playSound('click-sound');
        pageBtn1.classList.toggle('active', page === 'skills');
        pageBtn2.classList.toggle('active', page === 'inventory');
        telaHab.classList.toggle('inventario', page === 'inventory');
        if (page === 'inventory') {
            sinsPanel.style.display = 'none';
            tableWrapper.style.display = 'none';
            titleText.textContent = 'INVENTÁRIO';
            inventoryPage.classList.add('active');
            window.invFunctions?.render?.();
        } else {
            sinsPanel.style.display = '';
            tableWrapper.style.display = '';
            titleText.textContent = 'TESTES';
            inventoryPage.classList.remove('active');
            document.getElementById('invDetailCardWrapper').classList.remove('active');
        }
        marcarAba(page === 'inventory' ? 'inventario' : 'habilidades');
    }

    /* ---------- PAINEL DE PECADOS ---------- */
    (function () {
        const salvos = Mesa.get('pecados', {}) || {};
        const sins = CONFIG.SINS.map(s => ({ ...s, value: Number(salvos[s.name]) || 0, initialValue: 0, bonusFromItems: 0 }));
        let selectedSinIndex = -1;
        const panel = document.getElementById('sinsPanel');
        const eff = (sin) => sin.value + sin.bonusFromItems;

        function publicar() {
            const p = {}; sins.forEach(s => { p[s.name] = s.value; });
            const t = {}; sins.forEach(s => { t[s.name] = eff(s); });
            Mesa.set({ pecados: p, pecadosTotal: t });
        }
        function formatSinValue(sin) {
            const total = eff(sin);
            if (total === 0 && sin.initialValue === 0) return { text: '0', className: 'zero' };
            if (total > sin.initialValue && total > 0)  return { text: '+' + total, className: 'positive' };
            if (total < 0)                              return { text: String(total), className: 'negative' };
            return { text: String(total), className: 'zero' };
        }
        function applyGlow(img, index) {
            if (index === selectedSinIndex && index >= 0) {
                img.style.setProperty('--glow-color', sins[index].color);
                img.classList.add('glow-active');
            } else img.classList.remove('glow-active');
        }
        function renderSins() {
            panel.innerHTML = '';
            sins.forEach((sin, index) => {
                const div = document.createElement('div');
                div.className = 'sin-item'; div.dataset.index = index;
                const img = document.createElement('img');
                img.src = CONFIG.ASSETS.SIN_PANEL_ICON[sin.name] || '';
                img.alt = sin.name; img.className = 'sin-icon';
                applyGlow(img, index);
                const span = document.createElement('span');
                span.className = 'sin-value';
                const fmt = formatSinValue(sin);
                span.textContent = fmt.text; span.classList.add(fmt.className);
                div.appendChild(img); div.appendChild(span);
                div.addEventListener('click', (e) => { e.stopPropagation(); setSelectedSin(selectedSinIndex === index ? -1 : index); });
                panel.appendChild(div);
            });
        }
        function setSelectedSin(index) {
            if (index < -1 || index >= sins.length) return;
            selectedSinIndex = index;
            playSound('select-sound');
            renderSins();
            if (index >= 0) panel.querySelectorAll('.sin-item')[index]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        function changeSinValue(delta) {
            if (selectedSinIndex === -1) return;
            sins[selectedSinIndex].value += delta;
            renderSins(); publicar();
            playSound('click-sound');
        }
        let lastItemBonusSig = '';
        function setSinItemBonuses(map) {
            const sig = JSON.stringify(Object.keys(map).sort().map(k => [k, map[k]]));
            if (sig === lastItemBonusSig) return;
            lastItemBonusSig = sig;
            let changed = false;
            sins.forEach(s => {
                const nb = map[s.name.toUpperCase()] || 0;
                if (s.bonusFromItems !== nb) { s.bonusFromItems = nb; changed = true; }
            });
            if (changed) { renderSins(); publicar(); }
        }
        function resetSins() { sins.forEach(s => { s.value = s.initialValue; }); renderSins(); publicar(); }

        window.sinFunctions = {
            getSelectedIndex: () => selectedSinIndex,
            changeValue: changeSinValue,
            setSelected: setSelectedSin,
            getSins: () => sins,
            render: renderSins,
            deselect: () => setSelectedSin(-1),
            reset: resetSins,
            setItemBonuses: setSinItemBonuses,
            /** soma pontos num pecado pelo nome (ex.: crítico da BICUDA → +1 Wrath) */
            addValue(nome, delta) {
                const s = sins.find(x => x.name.toLowerCase() === String(nome).toLowerCase());
                if (!s) return;
                s.value += delta; renderSins(); publicar();
            }
        };
        renderSins(); publicar();
    })();

    /* ---------- TABELA DE PERÍCIAS ---------- */
    (function () {
        const salvas = Mesa.get('pericias', {}) || {};
        const skills = CONFIG.SKILLS.map(s => ({
            name: s.name, sin: s.sin,
            value: (s.name in salvas) ? Number(salvas[s.name]) || 0 : (s.initial || 0),
            initialValue: s.initial || 0,
            bonus: 0
        }));
        const eff = (sk) => sk.value + sk.bonus;
        let selectedSkillIndex = 0;
        const tbody = document.getElementById('skills-body');
        const searchInput = document.getElementById('searchInput');
        const timeouts = {};

        function publicar() {
            const v = {}, b = {};
            skills.forEach(s => { v[s.name] = s.value; if (s.bonus) b[s.name] = s.bonus; });
            Mesa.set({ pericias: v, periciasBonus: b });
            Vitais.publicar();
        }
        function formatValue(val, initialVal) {
            if (val === 0 && initialVal === 0) return { text: '0', className: 'value-zero' };
            if (val > initialVal && val > 0)   return { text: '+' + val, className: 'value-positive' };
            if (val < 0)                       return { text: String(val), className: 'value-negative' };
            return { text: String(val), className: 'value-zero' };
        }
        function sortSkills(arr) {
            return arr.sort((a, b) => {
                const av = eff(a), bv = eff(b);
                if (av > 0 && bv > 0) return bv - av;
                if (av > 0) return -1;
                if (bv > 0) return 1;
                if (av === 0 && bv === 0) return 0;
                if (av === 0) return -1;
                if (bv === 0) return 1;
                return bv - av;
            });
        }
        function showDiceResult(skillIndex, diceName) {
            const skill = skills[skillIndex];
            if (!skill) return;
            const roll = rollDice(CONFIG.DICE[diceName].max);
            const total = roll + eff(skill);
            const targetRow = [...tbody.querySelectorAll('tr')].find(r => +r.dataset.originalIndex === skillIndex);
            if (!targetRow) return;
            const rowKey = 'row-' + skillIndex;
            if (timeouts[rowKey]) { clearTimeout(timeouts[rowKey]); delete timeouts[rowKey]; }
            const valorCell = targetRow.querySelector('.valor-cell');
            const resultadoCell = targetRow.querySelector('.resultado-cell');
            if (valorCell) { valorCell.innerHTML = `<span class="valor-roll">${roll}</span>`; valorCell.style.color = '#f5d742'; }
            if (resultadoCell) {
                const cls = total > 0 ? 'result-positive' : total < 0 ? 'result-negative' : 'result-zero';
                resultadoCell.innerHTML = `<span class="${cls}">${total}</span>`;
            }
            playDiceSound();
            Mesa.evento('pericia', { pericia: skill.name, pecado: skill.sin, dado: diceName, valor: roll, bonus: eff(skill), total, critico: roll === CONFIG.DICE[diceName].max, som: CONFIG.ASSETS.SOUND.DICE });
            timeouts[rowKey] = setTimeout(() => {
                if (valorCell) { valorCell.innerHTML = '<span class="valor-empty">—</span>'; valorCell.style.color = 'rgba(245,215,66,0.3)'; }
                if (resultadoCell) resultadoCell.innerHTML = '<span class="result-empty">—</span>';
                delete timeouts[rowKey];
            }, 2500);
        }
        function renderSkills() {
            const term = normalizeText(searchInput.value.trim());
            const filtered = sortSkills(skills.filter(sk => normalizeText(sk.name).includes(term)));
            tbody.innerHTML = '';
            filtered.forEach(skill => {
                const idx = skills.indexOf(skill);
                const tr = document.createElement('tr');
                tr.dataset.originalIndex = idx;
                if (idx === selectedSkillIndex) tr.classList.add('selected');

                const tdIcon = document.createElement('td'); tdIcon.className = 'icon-cell';
                const imgIcon = document.createElement('img');
                imgIcon.src = CONFIG.ASSETS.SIN_TABLE_ICON[skill.sin] || ''; imgIcon.alt = skill.sin;
                tdIcon.appendChild(imgIcon);

                const tdName = document.createElement('td'); tdName.className = 'name-cell'; tdName.textContent = skill.name;

                const tdDice = document.createElement('td'); tdDice.className = 'dice-cell';
                const group = document.createElement('div'); group.className = 'dice-group';
                Object.keys(CONFIG.DICE).forEach(diceName => {
                    const dd = document.createElement('div');
                    dd.className = 'dice-mini'; dd.title = `Rolar ${diceName}`;
                    const im = document.createElement('img');
                    im.src = CONFIG.DICE[diceName].icon; im.alt = diceName;
                    dd.appendChild(im);
                    dd.addEventListener('mousedown', e => e.preventDefault());
                    dd.addEventListener('click', e => {
                        e.stopPropagation();
                        window.sinFunctions?.deselect?.();
                        setSelectedSkill(idx);
                        showDiceResult(idx, diceName);
                    });
                    group.appendChild(dd);
                });
                tdDice.appendChild(group);

                const tdValor = document.createElement('td'); tdValor.className = 'valor-cell';
                tdValor.style.color = 'rgba(245,215,66,0.3)';
                tdValor.innerHTML = '<span class="valor-empty">—</span>';
                const tdPlus = document.createElement('td'); tdPlus.className = 'operator-cell'; tdPlus.textContent = '+';
                const tdValue = document.createElement('td'); tdValue.className = 'value-cell';
                const spanVal = document.createElement('span');
                const fmt = formatValue(eff(skill), skill.initialValue);
                spanVal.textContent = fmt.text; spanVal.className = 'skill-value ' + fmt.className;
                tdValue.appendChild(spanVal);
                const tdEquals = document.createElement('td'); tdEquals.className = 'operator-cell'; tdEquals.textContent = '=';
                const tdResultado = document.createElement('td'); tdResultado.className = 'resultado-cell';
                tdResultado.innerHTML = '<span class="result-empty">—</span>';

                tr.append(tdIcon, tdName, tdDice, tdValor, tdPlus, tdValue, tdEquals, tdResultado);
                tr.addEventListener('click', (e) => {
                    if (e.target.closest('.dice-mini')) return;
                    window.sinFunctions?.deselect?.();
                    setSelectedSkill(idx);
                    playSound('select-sound');
                });
                tbody.appendChild(tr);
            });
            if (!tbody.children.length) {
                const tr = document.createElement('tr');
                const td = document.createElement('td');
                td.colSpan = 8; td.style.cssText = 'text-align:center;color:#8e9eb5;padding:20px 0';
                td.textContent = 'Nenhuma perícia encontrada';
                tr.appendChild(td); tbody.appendChild(tr);
            }
        }
        function setSelectedSkill(index) {
            if (index < 0) index = 0;
            if (index >= skills.length) index = skills.length - 1;
            if (index === selectedSkillIndex) return;
            tbody.querySelectorAll('tr').forEach(r => { if (+r.dataset.originalIndex === selectedSkillIndex) r.classList.remove('selected'); });
            selectedSkillIndex = index;
            tbody.querySelectorAll('tr').forEach(r => {
                if (+r.dataset.originalIndex === selectedSkillIndex) { r.classList.add('selected'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            });
            playSound('select-sound');
        }
        function changeSkillValue(delta) {
            const sk = skills[selectedSkillIndex];
            if (!sk) return;
            sk.value += delta;
            const keep = selectedSkillIndex;
            renderSkills();
            tbody.querySelectorAll('tr').forEach(r => {
                if (+r.dataset.originalIndex === keep) { r.classList.add('selected'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            });
            selectedSkillIndex = keep;
            publicar();
            playSound('click-sound');
        }
        function resetSkills() {
            skills.forEach(sk => { sk.value = sk.initialValue; });
            renderSkills();
            tbody.querySelectorAll('tr').forEach(r => { if (+r.dataset.originalIndex === selectedSkillIndex) r.classList.add('selected'); });
            publicar();
        }
        let lastBonusSig = '';
        function setSkillBonuses(map) {
            const sig = JSON.stringify(Object.keys(map).sort().map(k => [k, map[k]]));
            if (sig === lastBonusSig) return;
            lastBonusSig = sig;
            const norm = {};
            Object.keys(map).forEach(k => { norm[normalizeText(k)] = map[k]; });
            skills.forEach(sk => { sk.bonus = norm[normalizeText(sk.name)] || 0; });
            renderSkills();
            publicar();
        }

        window.skillFunctions = {
            getSelectedIndex: () => selectedSkillIndex,
            changeValue: changeSkillValue,
            setSelected: setSelectedSkill,
            getSkills: () => skills,
            render: renderSkills,
            reset: resetSkills,
            setBonuses: setSkillBonuses
        };

        searchInput.addEventListener('input', renderSkills);

        document.getElementById('btn-plus').addEventListener('click', () => {
            if (currentPage === 'inventory') return Vitais.mudarMoedas(1);      // no inventário, + e − são das MOEDAS
            if (window.sinFunctions?.getSelectedIndex() !== -1) window.sinFunctions.changeValue(1);
            else changeSkillValue(1);
        });
        document.getElementById('btn-minus').addEventListener('click', () => {
            if (currentPage === 'inventory') return Vitais.mudarMoedas(-1);
            if (window.sinFunctions?.getSelectedIndex() !== -1) window.sinFunctions.changeValue(-1);
            else changeSkillValue(-1);
        });

        document.addEventListener('keydown', (e) => {
            if (Palco.aba !== 'habilidades' || currentPage !== 'skills') return;
            if (Palco.digitando()) return;
            if (document.querySelector('.mod-hab .confirm-overlay.active')) return;
            const k = e.key;
            if (k === 'ArrowUp' || k === 'ArrowDown') {
                e.preventDefault();
                const cur = window.sinFunctions.getSelectedIndex();
                let ni = k === 'ArrowUp' ? (cur === -1 ? 0 : cur - 1) : (cur === -1 ? 0 : cur + 1);
                ni = Math.max(0, Math.min(window.sinFunctions.getSins().length - 1, ni));
                window.sinFunctions.setSelected(ni);
                return;
            }
            if (k === 'w' || k === 'W' || k === 's' || k === 'S') {
                e.preventDefault();
                window.sinFunctions?.deselect?.();
                const d = (k === 'w' || k === 'W') ? -1 : 1;
                setSelectedSkill(Math.max(0, Math.min(skills.length - 1, selectedSkillIndex + d)));
                return;
            }
            if (k === '+' || k === '=') {
                e.preventDefault();
                if (window.sinFunctions?.getSelectedIndex() !== -1) window.sinFunctions.changeValue(1);
                else changeSkillValue(1);
                return;
            }
            if (k === '-' || k === '_') {
                e.preventDefault();
                if (window.sinFunctions?.getSelectedIndex() !== -1) window.sinFunctions.changeValue(-1);
                else changeSkillValue(-1);
            }
        });

        renderSkills();
        setSelectedSkill(0);
        publicar();
    })();

    /* ---------- INVENTÁRIO ---------- */
    (function () {
        const TOTAL_SLOTS = 17;
        const FIXED_SLOTS = [0, 1, 2, 3, 4];
        const LARGE_SLOTS = [5, 6];
        const SMALL_SLOTS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
        const isFixedSlot = (i) => FIXED_SLOTS.includes(i);
        const isLargeSlot = (i) => LARGE_SLOTS.includes(i);

        let slots = new Array(TOTAL_SLOTS).fill(null);
        let selectedSlotIndex = -1;
        let pendingSlotIndex = -1;
        let clipboard = null;

        const grid        = document.getElementById('invGrid');
        const invSearch   = document.getElementById('invSearchInput');
        const viewerFrame = document.getElementById('invViewerFrame');
        const viewerName  = document.getElementById('invViewerName');
        const detailWrap   = document.getElementById('invDetailCardWrapper');
        const detailLevel  = document.getElementById('invDetailLevel');
        const detailIcon   = document.getElementById('invDetailIcon');
        const detailTitle  = document.getElementById('invDetailTitle');
        const detailDesc   = document.getElementById('invDetailDesc');
        const detailEffect = document.getElementById('invDetailEffect');
        const detailSkill  = document.getElementById('invDetailSkill');
        const collectOverlay  = document.getElementById('collectOverlay');
        const collectClose    = document.getElementById('collectClose');
        const collectSearch   = document.getElementById('collectSearch');
        const collectGrid     = document.getElementById('collectGrid');
        window.BarraUpDown?.ligar(collectGrid, { margem: 0 });   // barra de SOBE e DESCE (UpDown)
        window.BarraUpDown?.ligar(grid, { fora: 56 });

        const catalogoPorId = {};
        CONFIG.ITEMS_CATALOG.forEach(it => { catalogoPorId[it.id] = it; });

        function itemDoCatalogo(c) {
            return {
                catalogId: c.id, name: c.name, icon: c.icon, desc: c.desc, skill: c.skill,
                bonus: c.bonus, category: c.category, effect: c.effect, level: c.level,
                sinBonus: c.sinBonus || null
            };
        }
        function initializeFixedSlots() {
            CONFIG.PRESET_ITEMS.slice(0, FIXED_SLOTS.length).forEach((item, i) => {
                slots[i] = {
                    catalogId: item.catalogId, name: item.name, icon: item.icon,
                    desc: item.desc, skill: item.skill, bonus: item.bonus,
                    category: 'FIXED', effect: item.effect, level: item.level, isFixed: true
                };
            });
        }
        initializeFixedSlots();
        (function restaurar() {
            const salvo = Mesa.get('inventario', null);
            if (!Array.isArray(salvo)) return;
            salvo.forEach((id, i) => {
                if (isFixedSlot(i) || i >= TOTAL_SLOTS || !id || !catalogoPorId[id]) return;
                slots[i] = itemDoCatalogo(catalogoPorId[id]);
            });
        })();
        function publicar() {
            Mesa.set({
                inventario: slots.map(s => (s && !s.isFixed) ? s.catalogId : null),
                inventarioNomes: slots.map(s => s ? s.name : null)
            });
        }

        function canPlaceItemInSlot(item, slotIndex) {
            if (!item) return true;
            if (isFixedSlot(slotIndex)) return false;
            if (item.isFixed) return false;
            const isLarge = isLargeSlot(slotIndex);
            if (item.category === 'ARMA') return isLarge;
            if (item.category === 'UTILITARIO') return !isLarge;
            return true;
        }
        function buildBadgeHTML(skills) {
            if (!skills) return '';
            const arr = Array.isArray(skills) ? skills : [skills];
            return arr.map(name => {
                const trimmed = String(name).trim();
                const found = CONFIG.SKILLS.find(s => normalizeText(s.name) === normalizeText(trimmed));
                const icon = found ? CONFIG.ASSETS.SIN_TABLE_ICON[found.sin] : '';
                return `<div class="skill-badge"><img class="skill-icon" src="${icon}" alt="${esc(trimmed)}" /><span class="skill-name">${esc(trimmed)}</span></div>`;
            }).join('');
        }
        /* MOEDAS: não é um item de verdade (não ocupa slots[]), mas clica e mostra o CARD como os outros */
        const ITEM_MOEDAS = {
            name: 'MOEDAS', icon: IMG.MOEDA_BOLSA, level: 1, effect: 'AUMENTO_DE_MOEDA',
            desc: `As moedas que você carrega, até o limite de ${Vitais.moedasMax}. Servem para comprar armas e relíquias na loja O Relicário. Quem morre perde todas.`,
            skill: ['Profissão', 'Atualidades']
        };
        const casaMoedas = () => FIXED_SLOTS.find(i => !slots[i]);      // a 1ª casa livre depois dos itens fixos (embaixo do UNIFORME)
        const itemDaCasa = (i) => slots[i] || (i >= 0 && i === casaMoedas() ? ITEM_MOEDAS : null);
        function updateDetailCard(item) {
            if (!item) { detailWrap.classList.remove('active'); return; }
            detailWrap.classList.add('active');
            detailLevel.innerHTML = '';
            const lvlImg = document.createElement('img');
            lvlImg.src = CONFIG.ASSETS.LEVEL[item.level] || CONFIG.ASSETS.LEVEL[1];
            lvlImg.alt = `Nível ${item.level}`;
            detailLevel.appendChild(lvlImg);
            detailIcon.innerHTML = '';
            const iImg = document.createElement('img');
            iImg.src = item.icon; iImg.alt = item.name;
            detailIcon.appendChild(iImg);
            detailTitle.textContent = item.name;
            detailDesc.textContent = item.desc || '';
            document.getElementById('invDetailNumeros').innerHTML = htmlNumerosItem(item.catalogId);
            detailDesc.classList.toggle('longo', !!classeDesc(item.desc));
            detailEffect.innerHTML = '';
            if (item.effect && CONFIG.ASSETS.EFFECT[item.effect]) {
                const eImg = document.createElement('img');
                eImg.src = CONFIG.ASSETS.EFFECT[item.effect]; eImg.alt = item.effect; eImg.title = item.effect;
                detailEffect.appendChild(eImg);
            }
            detailSkill.innerHTML = buildBadgeHTML(item.skill);
        }
        function syncBonuses() {
            if (!window.skillFunctions?.setBonuses) return;
            const map = {};
            slots.forEach(it => { it?.bonus?.forEach(b => { map[b.skill] = (map[b.skill] || 0) + b.value; }); });
            window.skillFunctions.setBonuses(map);
        }
        function syncSinBonuses() {
            if (!window.sinFunctions?.setItemBonuses) return;
            const map = {};
            slots.forEach(it => {
                if (it?.sinBonus?.sin) { const k = it.sinBonus.sin.toUpperCase(); map[k] = (map[k] || 0) + (it.sinBonus.value || 0); }
            });
            window.sinFunctions.setItemBonuses(map);
        }

        function renderInventory() {
            syncBonuses();
            syncSinBonuses();
            publicar();
            Loja.atualizar();
            ArmaBotao.atualizar([slots[LARGE_SLOTS[0]], slots[LARGE_SLOTS[1]]]);   // armas equipadas → botão de arma
            ReliquiaBotao.atualizar(SMALL_SLOTS.slice(0, 4).map(i => slots[i]));      // 4 primeiros → lugares de relíquia
            if (currentPage !== 'inventory') return;
            const term = normalizeText(invSearch.value.trim());
            grid.innerHTML = '';
            for (let i = 0; i < TOTAL_SLOTS; i++) {
                const item = slots[i];
                const fixed = isFixedSlot(i);
                const isLarge = isLargeSlot(i);
                const slot = document.createElement('div');
                slot.className = fixed ? 'inv-slot-fixed' : (isLarge ? 'inv-slot-large' : 'inv-slot');
                slot.dataset.slotIndex = i;
                if (fixed) { slot.style.gridColumn = '1'; slot.style.gridRow = String(i + 1); }
                else if (isLarge) { slot.style.gridColumn = (i === LARGE_SLOTS[0]) ? '2 / 6' : '6 / 10'; slot.style.gridRow = '1 / 6'; }
                else {
                    const off = i - SMALL_SLOTS[0];
                    slot.style.gridColumn = String(10 + (off % 2));
                    slot.style.gridRow = String(Math.floor(off / 2) + 1);
                }
                const matches = !term || (item && normalizeText(item.name).includes(term));
                if (item) {
                    slot.classList.add('has-item');
                    if (i === selectedSlotIndex) slot.classList.add('selected');
                    const card = document.createElement('div');
                    card.className = 'item-card';
                    card.draggable = false;              // arrasto próprio (o item fica agarrado no cursor)
                    card.dataset.slotIndex = i;
                    const im = document.createElement('img');
                    im.src = item.icon; im.alt = item.name;
                    card.appendChild(im);
                    if (!matches) card.style.opacity = '0.15';
                    slot.appendChild(card);
                    slot.addEventListener('click', (e) => { e.stopPropagation(); selectSlot(i); });
                    slot.addEventListener('contextmenu', (e) => {
                        e.preventDefault(); e.stopPropagation();
                        pedirUso(i);
                    });
                    if (!fixed) card.addEventListener('mousedown', (e) => iniciarArrasto(e, i, card));
                } else if (i === casaMoedas() && Moedas.bolsa) {
                    slot.classList.add('has-item');
                    if (i === selectedSlotIndex) slot.classList.add('selected');
                    slot.addEventListener('click', (e) => { e.stopPropagation(); selectSlot(i); });
                    Moedas.bolsa.el.style.opacity = term && !'moedas'.includes(term) ? '0.15' : '';
                    slot.appendChild(Moedas.bolsa.el);
                } else if (fixed) {
                    const dot = document.createElement('span');
                    dot.className = 'dot-icon'; dot.textContent = '•';
                    slot.appendChild(dot);
                } else {
                    const plus = document.createElement('span');
                    plus.className = 'plus-icon';
                    const lugar = i - SMALL_SLOTS[0];                    // os 4 primeiros vão para os lugares 1–4 ao lado da arma
                    if (lugar >= 0 && lugar < 4) plus.classList.add('numero');
                    plus.textContent = plus.classList.contains('numero') ? lugar + 1 : '+';
                    slot.appendChild(plus);
                    if (term) plus.style.opacity = '0.15';
                    slot.addEventListener('dblclick', (e) => {
                        e.stopPropagation();
                        if (term) return;
                        pendingSlotIndex = i;
                        openCollectModal(i);
                    });
                }
                if (!fixed) {
                    slot.addEventListener('dragover', (e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
                        if (!isNaN(fromIdx) && slots[fromIdx] && !canPlaceItemInSlot(slots[fromIdx], i)) { slot.classList.add('drag-invalid'); return; }
                        slot.classList.add('drag-over');
                    });
                    slot.addEventListener('dragleave', (e) => { if (!slot.contains(e.relatedTarget)) slot.classList.remove('drag-over', 'drag-invalid'); });
                    slot.addEventListener('drop', (e) => {
                        e.preventDefault();
                        slot.classList.remove('drag-over', 'drag-invalid');
                        const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
                        if (isNaN(fromIdx)) return;
                        if (!canPlaceItemInSlot(slots[fromIdx], i)) { playSound('error-sound'); return; }
                        moveItem(fromIdx, i);
                    });
                }
                grid.appendChild(slot);
            }
        }

        /* ---------- USAR ITEM (botão direito) ----------
           O que cada um faz está em CATALOGO.EFEITOS (catalogo.js). */
        function pedirUso(i) {
            const item = slots[i];
            if (!item) return;
            const info = { name: item.name, icon: item.icon };
            const recado = (question) => { askConfirm({ question, item: info, aviso: true }); playSound('error-sound'); };
            const ef = C.EFEITOS[item.catalogId] || {};
            if (item.isFixed) { recado('ESTE ITEM É PERMANENTE'); return; }              // selo do espectro, relíquia, uniforme
            /* ARMA: botão direito = JOGAR FORA (some do inventário e NÃO cai na mesa; para deixar na mesa, é arrastar) */
            if (item.category === 'ARMA') {
                if (armaTravada(i)) return;                                              // corrente feita: arma só no round de estratégia
                askConfirm({ question: 'DESEJA JOGAR ESSA ARMA FORA?', item: info, onYes: () => { if (slots[i] === item) removeItemFromSlot(i); } });
                return;
            }
            if (Vitais.morto()) { recado('VOCÊ ESTÁ MORTO'); return; }
            if (ef.carregado || /enquanto (estiver )?carregad/i.test(item.desc || '')) { recado('JÁ FUNCIONA ENQUANTO ESTIVER COM VOCÊ'); return; }
            if (ef.dano && !podeAgirNaMesa()) return;                                    // arremesso é ataque: só na sua vez
            if (ef.reviver) { pedirAliado(i, item, info, ef, window.Sessao.mortos(), recado); return; }
            const soNoUsuario = !ef.dano && !ef.aviso && !ef.aliados;
            if (soNoUsuario && Object.keys(ef).length && !Vitais.aproveita(ef)) { recado('NÃO HÁ NADA PARA RECUPERAR'); return; }
            askConfirm({ question: 'DESEJA USAR ESSA RELÍQUIA?', item: info, onYes: () => gastar(i, item, ef) });
        }
        /* KIT MÉDICO: pergunta por um aliado morto de cada vez */
        function pedirAliado(i, item, info, ef, mortos, recado) {
            if (!mortos.length) { recado('NENHUM ALIADO MORTO NA MESA'); return; }
            const [alvo, ...resto] = mortos;
            askConfirm({
                question: `REVIVER ${alvo.curto}?`, item: info,
                onYes: () => gastar(i, item, ef, alvo.slug),
                onNo: resto.length ? () => pedirAliado(i, item, info, ef, resto, recado) : null
            });
        }
        function gastar(i, item, ef, alvo) {
            if (slots[i] !== item) return;
            /* MEDICINA de quem usa: soma na Vida recuperada, dele e do grupo (pontos negativos tiram; no mínimo 1) */
            const med = pontosDe(C.INFLUENCIA.CURA);
            const cura = (x) => x && x.vida ? Object.assign({}, x, { vida: Math.max(1, x.vida + med) }) : x;
            removeItemFromSlot(i);
            Vitais.aplicar(cura(ef));
            Mesa.evento('item-usado', { item: item.name, id: item.catalogId, aliados: cura(ef.aliados) || null, reviver: ef.reviver ? Math.max(1, ef.reviver + med) : null, alvo: alvo || null });
            if (!ef.dano && !ef.aviso) return;
            const crit = !!ef.bonusCritico && Math.random() * 100 < C.CHANCE_CRITICO_ITEM;
            const extra = crit ? ef.bonusCritico : 0;
            const aviso = ef.aviso && (ef.porTurno && crit ? 'CRÍTICO: ' : '') + ef.aviso.replace('{d}', (ef.porTurno || 0) + extra);
            /* arremesso ou efeito na cena: a barra sobe e o resultado aparece na mesa */
            fecharGaveta(true);
            setTimeout(() => {
                const som = crit ? SONS.critical : null;
                if (som) tocar(som);
                if (ef.dano) { Vitais.mostrarDano(ef.dano + extra, crit); Mesa.evento('item-dano', { item: item.name, valor: ef.dano + extra, critico: crit, som }); }
                if (aviso) setTimeout(() => Mesa.evento('aviso', { textos: [aviso], som: ef.dano ? null : som }), ef.dano ? 900 : 0);
            }, 700);
        }

        /* ---------- ARRASTAR ITEM (segura com o botão esquerdo) ----------
           O ícone fica AGARRADO no cursor. Soltar num slot → move/troca (mesmas
           regras de antes). Soltar FORA do inventário:
             para CIMA (ou para os lados) → o item CAI NA MESA (só na sua vez
               com a corrente montada, ou à vontade sem corrente)
             para BAIXO da barra → o item é EXCLUÍDO (o ícone fica vermelho antes de soltar) */
        let arrasto = null;
        const mainPanel = raiz.querySelector('.main-container');
        /* a arte da barra (painel-habilidades 2400×1005, "contain" à esquerda) ocupa só uma parte do .main-container */
        const ARTE = { x0: 0.055, x1: 0.945, y0: 0.139, y1: 0.861 };
        function foraDoInventario(e) {
            const r = mainPanel.getBoundingClientRect();
            const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
            return fx < ARTE.x0 || fx > ARTE.x1 || fy < ARTE.y0 || fy > ARTE.y1;
        }
        /* embaixo da barra = lixo */
        function abaixoDoInventario(e) {
            const r = mainPanel.getBoundingClientRect();
            return (e.clientY - r.top) / r.height > ARTE.y1;
        }
        function slotSob(e) {
            const el = document.elementFromPoint(e.clientX, e.clientY);
            const s = el && el.closest && el.closest('#invGrid [data-slot-index]');
            return s ? +s.dataset.slotIndex : null;
        }
        function limparMarcas() { grid.querySelectorAll('.drag-over, .drag-invalid, .drag-source').forEach(s => s.classList.remove('drag-over', 'drag-invalid', 'drag-source')); }
        function iniciarArrasto(e, i, card) {
            if (e.button !== 0 || arrasto) return;
            e.preventDefault();
            arrasto = { i, card, x0: e.clientX, y0: e.clientY, ativo: false, fantasma: null };
            document.addEventListener('mousemove', moverArrasto);
            document.addEventListener('mouseup', soltarArrasto);
        }
        function moverArrasto(e) {
            const a = arrasto;
            if (!a) return;
            if (!a.ativo) {
                if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 5) return;     // ainda é um clique
                if (!slots[a.i]) return;
                a.ativo = true;
                const r = a.card.getBoundingClientRect();
                const f = document.createElement('img');
                f.className = 'item-agarrado'; f.src = slots[a.i].icon; f.alt = ''; f.draggable = false;
                f.style.width = r.width + 'px'; f.style.height = r.height + 'px';
                document.body.appendChild(f);
                a.fantasma = f;
                selectSlot(a.i);
                const origem = grid.querySelector(`[data-slot-index="${a.i}"]`);
                if (origem) origem.classList.add('drag-source');
                document.body.classList.add('agarrando-item');
            }
            a.fantasma.style.left = e.clientX + 'px';
            a.fantasma.style.top = e.clientY + 'px';
            grid.querySelectorAll('.drag-over, .drag-invalid').forEach(s => s.classList.remove('drag-over', 'drag-invalid'));
            const alvo = slotSob(e);
            if (alvo !== null && alvo !== a.i) {
                const s = grid.querySelector(`[data-slot-index="${alvo}"]`);
                if (s) s.classList.add(canPlaceItemInSlot(slots[a.i], alvo) ? 'drag-over' : 'drag-invalid');
            }
            const fora = alvo === null && foraDoInventario(e), lixo = fora && abaixoDoInventario(e) && !slots[a.i].isFixed;
            document.body.classList.toggle('item-fora', fora && !lixo);      // vai cair na mesa
            document.body.classList.toggle('item-lixo', lixo);               // vai ser excluído
        }
        function soltarArrasto(e) {
            document.removeEventListener('mousemove', moverArrasto);
            document.removeEventListener('mouseup', soltarArrasto);
            const a = arrasto;
            arrasto = null;
            document.body.classList.remove('agarrando-item', 'item-fora', 'item-lixo');
            if (!a || !a.ativo) return;                                  // foi só um clique (seleciona o item)
            /* o clique que vem junto com o soltar não pode fechar a barra nem selecionar outro slot */
            const engolir = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
            window.addEventListener('click', engolir, true);
            setTimeout(() => window.removeEventListener('click', engolir, true), 0);
            const fantasma = a.fantasma;
            limparMarcas();
            const alvo = slotSob(e);
            if (alvo !== null) {
                fantasma.remove();
                if (alvo === a.i) return;
                if (!canPlaceItemInSlot(slots[a.i], alvo)) { playSound('error-sound'); return; }
                moveItem(a.i, alvo);
                return;
            }
            if (foraDoInventario(e) && abaixoDoInventario(e)) { excluirArrastado(a.i, fantasma); return; }
            if (foraDoInventario(e)) { soltarNaMesa(a.i, e.clientX, e.clientY, fantasma); return; }
            voltarFantasma(fantasma, a.i);                              // soltou dentro da barra, fora dos slots
        }
        /* o ícone volta para o slot de onde saiu */
        function voltarFantasma(f, i) {
            const s = grid.querySelector(`[data-slot-index="${i}"] .item-card`);
            if (!s) { f.remove(); return; }
            const r = s.getBoundingClientRect();
            const anim = f.animate([
                { left: f.style.left, top: f.style.top },
                { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' }
            ], { duration: 220, easing: 'ease-out' });
            anim.onfinish = anim.oncancel = () => f.remove();
        }
        /* EXCLUIR: solto embaixo da barra → some do inventário (a barra continua aberta) e o ícone cai e apaga */
        function excluirArrastado(i, fantasma) {
            const item = slots[i];
            if (!item || item.isFixed || armaTravada(i)) { voltarFantasma(fantasma, i); return; }   // item fixo / arma travada na corrente
            removeItemFromSlot(i);
            fantasma.classList.add('excluido');
            const anim = fantasma.animate([
                { transform: 'translate(-50%, -50%)', opacity: 1 },
                { transform: 'translate(-50%, 90%) rotate(25deg) scale(0.5)', opacity: 0 }
            ], { duration: 380, easing: 'ease-in', fill: 'forwards' });
            anim.onfinish = anim.oncancel = () => fantasma.remove();
        }
        /* SOLTAR NA MESA: sai do inventário, a barra sobe e o item cai na mesa */
        function soltarNaMesa(i, x, y, fantasma) {
            const item = slots[i];
            if (!item || item.isFixed || !item.catalogId) { voltarFantasma(fantasma, i); return; }
            if (armaTravada(i) || !podeJogarNaMesa()) { voltarFantasma(fantasma, i); return; }   // turno de outro / arma travada
            slots[i] = null;
            if (selectedSlotIndex === i) { selectedSlotIndex = -1; updateViewer(null); updateDetailCard(null); }
            renderInventory();
            fantasma.remove();
            if (typeof fecharGaveta === 'function') fecharGaveta(true);
            window.Tabuleiro.soltarItem(item.catalogId, x, y);
        }
        /* pegar da mesa: cabe no inventário? (arma → slots grandes, o resto → pequenos) */
        function slotParaItem(c) {
            const cands = c.category === 'ARMA' ? LARGE_SLOTS : SMALL_SLOTS;
            return cands.find(idx => slots[idx] === null);
        }

        /* slot de ARMA (grande) com a corrente feita: não mexe (só no round de estratégia) */
        const armaTravada = (i) => isLargeSlot(i) && window.Tabuleiro && window.Tabuleiro.emTurno() && (podeTrocarArma(), true);
        function moveItem(from, to) {
            if (from === to) return;
            if (from < 0 || from >= TOTAL_SLOTS || to < 0 || to >= TOTAL_SLOTS) return;
            if (armaTravada(from) || armaTravada(to)) return;
            if (isFixedSlot(from) || isFixedSlot(to)) return;
            const fromItem = slots[from], toItem = slots[to];
            if (!fromItem) return;
            if (toItem && !canPlaceItemInSlot(toItem, from)) return;
            if (!canPlaceItemInSlot(fromItem, to)) return;
            if (!toItem) {
                slots[to] = fromItem; slots[from] = null;
                if (selectedSlotIndex === from) selectedSlotIndex = to;
            } else {
                slots[to] = fromItem; slots[from] = toItem;
                if (selectedSlotIndex === from) selectedSlotIndex = to;
                else if (selectedSlotIndex === to) selectedSlotIndex = from;
            }
            playSound('click-sound');
            renderInventory();
            updateViewer(itemDaCasa(selectedSlotIndex));
            updateDetailCard(itemDaCasa(selectedSlotIndex));
        }
        function removeItemFromSlot(index) {
            if (index < 0 || index >= TOTAL_SLOTS || !slots[index]) return;
            if (armaTravada(index)) return;
            slots[index] = null;
            if (selectedSlotIndex === index) { selectedSlotIndex = -1; updateViewer(null); updateDetailCard(null); }
            playSound('click-sound');
            renderInventory();
        }
        function selectSlot(index) {
            if (index < 0 || index >= TOTAL_SLOTS) return;
            const item = itemDaCasa(index);
            if (!item) return;
            selectedSlotIndex = index;
            playSound('select-sound');
            grid.querySelectorAll('.inv-slot, .inv-slot-fixed, .inv-slot-large').forEach(s => s.classList.toggle('selected', +s.dataset.slotIndex === index));
            updateViewer(item);
            updateDetailCard(item);
        }
        grid.addEventListener('click', (e) => {
            if (e.target === grid) {
                selectedSlotIndex = -1;
                updateViewer(null); updateDetailCard(null);
                grid.querySelectorAll('.selected').forEach(s => s.classList.remove('selected'));
            }
        });

        let viewerState = { rotX: 0, rotY: 0, scale: 1, dragging: false };
        function updateViewer(item) {
            const old = document.getElementById('viewerIconImg');
            if (old) old.remove();
            if (!item) { viewerName.textContent = ''; return; }
            const img = document.createElement('img');
            img.className = 'viewer-icon'; img.id = 'viewerIconImg';
            img.src = item.icon; img.alt = item.name;
            viewerFrame.insertBefore(img, viewerFrame.firstChild);
            viewerName.textContent = item.name;
            viewerState = { rotX: 0, rotY: 0, scale: 1, dragging: false };
            applyViewerTransform(false);
        }
        function applyViewerTransform(animate) {
            const img = document.getElementById('viewerIconImg');
            if (!img) return;
            img.style.transition = animate ? 'transform 0.45s cubic-bezier(0.25,1,0.5,1)' : 'none';
            img.style.transform = `rotateX(${viewerState.rotX}deg) rotateY(${viewerState.rotY}deg) scale(${viewerState.scale})`;
        }
        function smoothResetViewer() {
            viewerState.rotX = 0; viewerState.rotY = 0; viewerState.scale = 1;
            applyViewerTransform(true);
            setTimeout(() => { const i = document.getElementById('viewerIconImg'); if (i) i.style.transition = 'none'; }, 500);
        }
        (function setupViewer() {
            let sx = 0, sy = 0, srx = 0, sry = 0;
            viewerFrame.addEventListener('mousedown', (e) => {
                const img = document.getElementById('viewerIconImg'); if (!img) return;
                img.style.transition = 'none';
                viewerState.dragging = true;
                sx = e.clientX; sy = e.clientY; srx = viewerState.rotX; sry = viewerState.rotY;
                e.preventDefault();
            });
            window.addEventListener('mousemove', (e) => {
                if (!viewerState.dragging) return;
                viewerState.rotY = sry + (e.clientX - sx) * 0.8 / Palco.s;
                viewerState.rotX = srx - (e.clientY - sy) * 0.8 / Palco.s;
                applyViewerTransform(false);
            });
            window.addEventListener('mouseup', () => {
                if (!viewerState.dragging) return;
                viewerState.dragging = false;
                smoothResetViewer();
            });
            viewerFrame.addEventListener('wheel', (e) => {
                if (!document.getElementById('viewerIconImg')) return;
                e.preventDefault();
                viewerState.scale = Math.max(0.3, Math.min(3, viewerState.scale + (e.deltaY > 0 ? -0.1 : 0.1)));
                applyViewerTransform(false);
            }, { passive: false });
        })();

        /* ---------- O RELICÁRIO (loja.css) ----------
           Gavetas = seções (C.LOJAS) · prateleiras = itens · vitrine = o item escolhido.
           Pesquisar procura na loja inteira. */
        const lojaAbas = document.getElementById('lojaAbas');
        const vitrine = document.getElementById('lojaVitrine');
        // as primeiras seções são as das ARMAS (CORTE · PERFURAÇÃO · CONTUNDENTE · ESPECIAIS)
        const ehSecaoArma = (i) => C.LOJAS[i].categoria === 'ARMA';
        const PRIMEIRA_RELIQUIA = C.LOJAS.findIndex(l => l.categoria !== 'ARMA');
        let lojaAtual = PRIMEIRA_RELIQUIA, escolhido = null;
        C.LOJAS.forEach((l, i) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'loja-gaveta'; b.style.setProperty('--i', i);
            // igual aos botões do Lobby, com o item que representa a seção ao lado do nome (campo icone em C.LOJAS)
            const icone = CONFIG.ITEMS_CATALOG.find(it => it.id === l.icone)?.icon;
            b.innerHTML = `${icone ? `<img class="gaveta-ico" src="${icone}" alt="" draggable="false">` : ''}<span class="gaveta-rot${l.nome.length > 10 ? ' longo' : ''}">${esc(l.nome)}</span>`;
            b.addEventListener('click', () => { abrirSecao(i); playSound('select-sound'); });
            lojaAbas.appendChild(b);
        });
        function abrirSecao(i) {
            lojaAtual = i; escolhido = null;
            collectSearch.value = '';
            renderCollectGrid('');
            collectGrid.scrollTop = 0;
        }
        /* SHOP SOUNDTRACK: começa subindo o volume (fade in) quando a loja abre; ao sair some num FADE OUT
           e PAUSA onde está — ao voltar, continua dali. Volume = Volume Geral × Música do Relicário (Configurações). */
        let musicaLoja = null, fadeLoja = 0;
        const volumeMusicaLoja = () => {
            let s = {};
            try { s = JSON.parse(localStorage.getItem('archiridion.settings.v1')) || {}; } catch (_) {}
            return Math.max(0, Math.min(1, (s.volumeGeral ?? 0.8) * (s.volumeLoja ?? 0.5)));   // Configurações → Áudio → Música do Relicário
        };
        function fadeMusicaLoja(alvo, ms, fim) {
            clearInterval(fadeLoja);
            const a = musicaLoja, inicio = a.volume, t0 = performance.now();
            fadeLoja = setInterval(() => {
                const p = Math.min(1, (performance.now() - t0) / ms);
                a.volume = Math.max(0, Math.min(1, inicio + (alvo() - inicio) * p));
                if (p >= 1) { clearInterval(fadeLoja); fadeLoja = 0; if (fim) fim(); }
            }, 30);
        }
        function tocarMusicaLoja() {
            if (!SONS.musicaLoja) return;
            if (!musicaLoja) { musicaLoja = new Audio(SONS.musicaLoja); musicaLoja.loop = true; musicaLoja.preload = 'auto'; musicaLoja.volume = 0; }
            if (musicaLoja.paused) musicaLoja.volume = 0;
            musicaLoja.play().catch(() => {});
            fadeMusicaLoja(volumeMusicaLoja, 700);
        }
        function pausarMusicaLoja(ms = 900) {
            if (!musicaLoja || musicaLoja.paused) return;
            fadeMusicaLoja(() => 0, ms, () => { if (!collectOverlay.classList.contains('active')) musicaLoja.pause(); });
        }
        // mexeu no volume nas Configurações (outra página/camada): acompanha na hora
        window.addEventListener('storage', (e) => { if (musicaLoja && !fadeLoja && !musicaLoja.paused && e.key === 'archiridion.settings.v1') musicaLoja.volume = volumeMusicaLoja(); });
        window.addEventListener('pagehide', () => { clearInterval(fadeLoja); if (musicaLoja) musicaLoja.pause(); });

        function openCollectModal(slotIndex) {
            pendingSlotIndex = slotIndex;
            // slot de arma → abre numa seção de arma (a última vista); slot de relíquia → numa de relíquia
            const querArma = isLargeSlot(slotIndex);
            abrirSecao(ehSecaoArma(lojaAtual) === querArma ? lojaAtual : (querArma ? 0 : PRIMEIRA_RELIQUIA));
            collectOverlay.classList.add('active');
            tocarMusicaLoja();
            // os SUPORTES e os botões das seções CAEM de cima, como no Lobby (mesmo som da queda)
            const menu = document.getElementById('lojaMenu');
            menu.classList.remove('is-caindo'); void menu.offsetWidth; menu.classList.add('is-caindo');
            tocar(SONS.dossieEntrada);
            atualizarEscopo();                                      // aba 'loja': as teclas da ficha ficam paradas
            playSound('click-sound');
        }
        function closeCollectModal() { collectOverlay.classList.remove('active'); pausarMusicaLoja(); pendingSlotIndex = -1; collectSearch.blur(); atualizarEscopo(); }

        function escolher(item) {
            escolhido = item;
            vitrine.classList.toggle('vazia', !item);
            collectGrid.querySelectorAll('.loja-item').forEach(b => b.classList.toggle('escolhido', !!item && b.dataset.id === item.id));
            if (!item) return;
            document.getElementById('redomaItem').src = item.icon;
            document.getElementById('vitrineCard').innerHTML = htmlCard(item, htmlNumerosItem(item.id));
            document.getElementById('vitrinePreco').textContent = C.precoDe(item);
            Loja.atualizar();
        }
        document.getElementById('lojaComprar').addEventListener('click', () => { if (escolhido) comprar(escolhido, pendingSlotIndex); });

        function renderCollectGrid(term) {
            const t = normalizeText(term.trim()), secao = C.LOJAS[lojaAtual];
            document.getElementById('collectSubtitle').textContent = t ? 'PESQUISA' : secao.nome;
            [...lojaAbas.children].forEach((b, i) => b.classList.toggle('ativa', !t && i === lojaAtual));
            const daSecao = (it) => secao.categoria
                ? it.category === secao.categoria && C.tipoDaArma(it.id) === secao.tipo
                : secao.itens.includes(it.id);
            const list = CONFIG.ITEMS_CATALOG
                .filter(it => t ? normalizeText(it.name).includes(t) : daSecao(it))
                .sort((a, b) => (a.level || 0) - (b.level || 0) || C.precoDe(a) - C.precoDe(b));
            collectGrid.innerHTML = list.length ? '' : '<div class="loja-vazia">NADA COM ESSE NOME NAS PRATELEIRAS</div>';
            list.forEach(item => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'loja-item'; b.dataset.id = item.id; b.dataset.preco = C.precoDe(item);
                /* SHOP SLOT: nome no letreiro de cima; dentro do vidro o item, o nível (I–IV), o efeito e o preço */
                const efeito = item.efeitoIcone || (item.effect && C.ASSETS.EFFECT[item.effect]);
                b.innerHTML = `<span class="nome${item.name.length > 15 ? ' longo' : ''}">${esc(item.name)}</span>
                    <img class="produto" src="${item.icon}" alt="" draggable="false">
                    <img class="nivel" src="${CONFIG.ASSETS.LEVEL[item.level] || CONFIG.ASSETS.LEVEL[1]}" alt="Nível ${item.level}">
                    ${efeito ? `<img class="efeito" src="${efeito}" alt="" draggable="false">` : ''}
                    <span class="loja-preco"><b>${C.precoDe(item)}</b><img src="${IMG.MOEDA_BOLSA}" alt="moedas"></span>`;   // a Fita com o preço e a moeda
                b.addEventListener('click', () => { escolher(item); playSound('select-sound'); });
                collectGrid.appendChild(b);
            });
            escolher(list.includes(escolhido) ? escolhido : list[0] || null);
        }
        /* saldo e preços da LOJA (também quando as moedas mudam com ela aberta) */
        Loja.atualizar = () => {
            const tem = Vitais.moedas();
            document.getElementById('lojaSaldo').textContent = `${tem}/${Vitais.moedasMax}`;
            [['lojaEspArmas', LARGE_SLOTS], ['lojaEspRel', SMALL_SLOTS]].forEach(([id, lista]) => {
                const b = document.getElementById(id), n = lista.filter(i => slots[i]).length, cheio = n === lista.length;
                b.textContent = `${n}/${lista.length}${cheio ? ' CHEIO' : ''}`;
                b.classList.toggle('cheio', cheio);
            });
            collectGrid.querySelectorAll('.loja-item').forEach(b => b.classList.toggle('sem-saldo', +b.dataset.preco > tem));
            vitrine.classList.toggle('sem-saldo', !!escolhido && C.precoDe(escolhido) > tem);
        };
        /* COMPRAR: o único jeito de criar um item no inventário (LOJA, botão + e Ctrl+V).
           lugar = slot escolhido; ocupado ou sem lugar → o primeiro livre. */
        function comprar(item, lugar) {
            const info = { name: item.name, icon: item.icon }, preco = C.precoDe(item);
            const recado = (question) => { askConfirm({ question, item: info, aviso: true }); playSound('error-sound'); };
            const cabem = () => (item.category === 'ARMA' ? LARGE_SLOTS : SMALL_SLOTS).filter(i => slots[i] === null);
            const alvo = lugar >= 0 && slots[lugar] === null && canPlaceItemInSlot(item, lugar) ? lugar : slotParaItem(item);
            if (alvo === undefined) { recado(item.category === 'ARMA' ? `SEM ESPAÇO: O LIMITE É DE ${LARGE_SLOTS.length} ARMAS` : `INVENTÁRIO CHEIO: O LIMITE É DE ${SMALL_SLOTS.length} RELÍQUIAS`); return; }
            if (armaTravada(alvo)) return;
            if (Vitais.moedas() < preco) { recado(`MOEDAS INSUFICIENTES: CUSTA ${preco}, VOCÊ TEM ${Vitais.moedas()}`); return; }
            const espaco = cabem().length, pagam = Math.floor(Vitais.moedas() / preco);
            askConfirm({
                question: 'QUANTOS VOCÊ QUER COMPRAR?', item: info,
                quantidade: {
                    preco, max: Math.min(espaco, pagam),
                    limite: espaco <= pagam ? `SÓ ${espaco === 1 ? 'CABE' : 'CABEM'} MAIS ${espaco} NO INVENTÁRIO` : `SUAS MOEDAS SÓ PAGAM ${pagam}`
                },

                onYes: (n) => {
                    /* o slot escolhido primeiro, depois os livres em ordem */
                    const alvos = [alvo, ...cabem().filter(i => i !== alvo)].slice(0, n);
                    if (alvos.length < n || slots[alvo] !== null || armaTravada(alvo) || !Vitais.pagar(preco * n)) return;
                    /* CUPOM VIOLETA: UMA unidade sai de graça e ele é gasto (menos em item que já devolve moedas) */
                    const cupom = (C.EFEITOS[item.id] || {}).moedas ? -1 : slots.findIndex(s => s && C.EFEITOS[s.catalogId]?.carregado?.reembolso);
                    if (cupom >= 0) { slots[cupom] = null; Vitais.devolver(preco); }
                    alvos.forEach(i => colocar(item, i));
                    Mesa.evento('item-comprado', { item: item.name, id: item.id, categoria: item.category, quantidade: n, preco: preco * (cupom >= 0 ? n - 1 : n) });
                }
            });
        }
        function colocar(catalogItem, target) {
            slots[target] = itemDoCatalogo(catalogItem);
            selectedSlotIndex = target;
            renderInventory();
            updateViewer(itemDaCasa(selectedSlotIndex));
            updateDetailCard(itemDaCasa(selectedSlotIndex));
        }
        collectClose.addEventListener('click', closeCollectModal);
        collectSearch.addEventListener('input', () => renderCollectGrid(collectSearch.value));
        /* ESC fecha só a loja (na captura: a barra e as Configurações não recebem este ESC) */
        window.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' || !collectOverlay.classList.contains('active')) return;
            e.preventDefault(); e.stopImmediatePropagation();
            if (!e.repeat) closeCollectModal();
        }, true);


        function resetInventory() {
            if (LARGE_SLOTS.some(i => slots[i]) && LARGE_SLOTS.some(armaTravada)) return;
            slots = new Array(TOTAL_SLOTS).fill(null);
            initializeFixedSlots();
            selectedSlotIndex = -1;
            clipboard = null;
            updateViewer(null); updateDetailCard(null);
            renderInventory();
        }

        document.addEventListener('keydown', (e) => {
            if (Palco.aba !== 'inventario' || Palco.digitando()) return;
            const ctrl = e.ctrlKey || e.metaKey;
            if (ctrl && (e.key === 'c' || e.key === 'C')) {
                if (selectedSlotIndex < 0 || selectedSlotIndex >= TOTAL_SLOTS) return;
                if (isFixedSlot(selectedSlotIndex)) return;
                const item = slots[selectedSlotIndex];
                if (!item) return;
                clipboard = { ...item };
                e.preventDefault();
                playSound('click-sound');
            }
            if (ctrl && (e.key === 'v' || e.key === 'V')) {
                if (!clipboard) return;
                e.preventDefault();
                if (modalHabAberto()) return;
                comprar(catalogoPorId[clipboard.catalogId], -1);
            }
        });

        invSearch.addEventListener('input', renderInventory);

        window.invFunctions = {
            /** Abre a loja sem slot escolhido: a compra vai para o primeiro livre. */
            abrirLoja: () => openCollectModal(-1),
            /** Fecha a loja (ex.: voltou para o Lobby com ela aberta) — a música para onde está. */
            fecharLoja: () => { if (collectOverlay.classList.contains('active')) closeCollectModal(); },
            render: renderInventory,
            reset: resetInventory,
            getSelectedIndex: () => selectedSlotIndex,
            /* a barra subiu: o card sai do gancho (clique no item de novo para ver) */
            soltarCard() {
                selectedSlotIndex = -1;
                updateViewer(null); updateDetailCard(null);
                grid.querySelectorAll('.selected').forEach(s => s.classList.remove('selected'));
            },
            getSlots: () => slots,
            /** Clique no lugar 0–3 de relíquia ao lado da arma: usa a do inventário. */
            usarReliquia: (lugar) => pedirUso(SMALL_SLOTS[lugar]),
            /** Item da mesa (id do catálogo) cabe no inventário? (arma com a corrente feita: travada) */
            cabe(id) {
                const c = catalogoPorId[id];
                if (!c) return false;
                const alvo = slotParaItem(c);
                return alvo !== undefined && !armaTravada(alvo);
            },
            /** Coloca no inventário o item pego da mesa. */
            receber(id) {
                const c = catalogoPorId[id];
                const alvo = c && slotParaItem(c);
                if (alvo === undefined || alvo === null || !c) return false;
                slots[alvo] = itemDoCatalogo(c);
                playSound('select-sound');
                renderInventory();
                return true;
            }
        };
        renderInventory();
    })();

    return { switchPage, getPage: () => currentPage };
})();

/* ==================================================================
   LUNETA (tecla C — vale para a ficha inteira)
   ================================================================== */
(function iniciarLente() {
    const LENS_SIZE = 300, LENS_HALF = LENS_SIZE / 2;
    const ZOOM_INITIAL = 2.0, ZOOM_MIN = 1.2, ZOOM_MAX = 6.0, ZOOM_STEP = 0.15;
    const REBUILD_DELAY = 300;
    let lensActive = false, lensZoom = ZOOM_INITIAL;
    let mouseX = Palco.W / 2, mouseY = Palco.H / 2;
    let rafPending = false, rebuildTimer = null;
    const lensEl = document.getElementById('lens');
    const lensContentEl = document.getElementById('lensContent');

    function buildLensContent() {
        let clone;
        try { clone = palco.cloneNode(true); } catch (_) { return; }
        clone.querySelector('.lens')?.remove();
        clone.querySelectorAll('script, audio').forEach(el => el.remove());
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        clone.removeAttribute('id');
        clone.style.cssText = `position:absolute;top:0;left:0;margin:0;width:${Palco.W}px;height:${Palco.H}px;overflow:hidden;pointer-events:none;transform-origin:0 0;`;
        lensContentEl.replaceChildren(clone);
        updateLens();
    }
    function updateLens() {
        if (!lensActive) return;
        lensEl.style.left = (mouseX - LENS_HALF) + 'px';
        lensEl.style.top = (mouseY - LENS_HALF) + 'px';
        const clone = lensContentEl.firstElementChild;
        if (!clone) return;
        clone.style.transform = `translate(${LENS_HALF - mouseX * lensZoom}px, ${LENS_HALF - mouseY * lensZoom}px) scale(${lensZoom})`;
    }
    function scheduleRebuild() {
        if (rebuildTimer) clearTimeout(rebuildTimer);
        rebuildTimer = setTimeout(() => { rebuildTimer = null; if (lensActive) buildLensContent(); }, REBUILD_DELAY);
    }
    function toggleLens() {
        lensActive = !lensActive;
        if (lensActive) { lensEl.classList.add('active'); buildLensContent(); updateLens(); }
        else {
            lensEl.classList.remove('active');
            lensContentEl.replaceChildren();
            if (rebuildTimer) { clearTimeout(rebuildTimer); rebuildTimer = null; }
        }
    }
    document.addEventListener('keydown', (e) => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (document.querySelector('.mod-hab .loja.active')) return;
        if ((e.key === 'c' || e.key === 'C') && !Palco.digitando()) { e.preventDefault(); toggleLens(); return; }
        if (e.key === 'Escape' && lensActive) { e.preventDefault(); toggleLens(); }
    });
    document.addEventListener('mousemove', (e) => {
        const p = Palco.ponto(e);
        mouseX = p.x; mouseY = p.y;
        if (!lensActive) return;
        if (!rafPending) { rafPending = true; requestAnimationFrame(() => { updateLens(); rafPending = false; }); }
        scheduleRebuild();
    });
    document.addEventListener('wheel', (e) => {
        if (!lensActive) return;
        e.preventDefault();
        lensZoom = e.deltaY > 0 ? Math.max(ZOOM_MIN, lensZoom - ZOOM_STEP) : Math.min(ZOOM_MAX, lensZoom + ZOOM_STEP);
        updateLens();
    }, { passive: false });
})();

/* ==================================================================
   CENA — Sala de baixo (Deck + Inventário), Anotações e Dossiê
   ================================================================== */
const cena        = document.getElementById('cena');
const sala        = document.getElementById('sala');
const gaveta      = document.getElementById('gaveta');      // painel de Habilidades/Inventário (dentro da sala)
const notasFundo  = document.getElementById('notasFundo');
const btnNotas    = document.getElementById('btnNotas');
const abasSala    = [document.getElementById('abaDeck'), document.getElementById('abaInv')].filter(Boolean);   // (as etiquetas saíram: trocam pelos botões Teste/Inventário do painel)

/* ---------- TESTES (barra de habilidades) no centro da mesa ----------
   Scroll para BAIXO → a barra DESCE do alto presa em duas correntes: cai
   rápido, dá uma subidinha e fica balançando devagar (som dossie-entrada);
   scroll para CIMA → ela sobe de volta.
   (Os nomes "sala"/"gaveta" ficaram da antiga sala de baixo.) */
const SALA = { DURACAO: 950, LIMIAR: 30 };
const modalHabAberto = () => !!gaveta.querySelector('.loja.active, .confirm-overlay.active');
let salaAndando = false, salaT = null, rodaAcumulada = 0, rodaT = null;

function moverSala(descer, instantaneo) {
    clearTimeout(salaT);
    Estado.gaveta = descer;
    document.body.classList.toggle('na-sala', descer);
    if (instantaneo) {
        palco.classList.add('sem-transicao');
        void palco.offsetWidth;
        requestAnimationFrame(() => palco.classList.remove('sem-transicao'));
    } else {
        salaAndando = true;
        salaT = setTimeout(() => { salaAndando = false; }, SALA.DURACAO);
        tocarUnico(descer ? SONS.dossieEntrada : SONS.dossieFechar, 0.55);
    }
    cena.classList.toggle('subiu', descer);
    /* subindo: retrato e barras ficam acima da camada escura até ela clarear (ficha.css) */
    cena.classList.toggle('clareando', !descer && !instantaneo);
    if (!descer) setTimeout(() => { if (!Estado.gaveta) cena.classList.remove('clareando'); }, 1000);
    sala.classList.toggle('sem-queda', !!instantaneo);       // instantâneo: aparece já parada, sem a queda
    sala.classList.toggle('chegou', descer);
    esconderTooltips();
    if (Tabuleiro.tooltipAberto()) Tabuleiro.fecharTooltip();
    if (!descer && gaveta.contains(document.activeElement)) document.activeElement.blur();
    /* a barra subiu: o card do item sai do gancho (depois que ela some da tela) */
    if (!descer) setTimeout(() => { if (!Estado.gaveta) window.invFunctions?.soltarCard?.(); }, instantaneo ? 0 : 600);
    atualizarEscopo();
}
function abrirGaveta(instantaneo) {
    if (Estado.gaveta || Estado.notas || Estado.dossie) return;
    moverSala(true, instantaneo);
}
function fecharGaveta(forcar) {
    if (!Estado.gaveta) return;
    if (!forcar && modalHabAberto()) return;
    moverSala(false);
}

/** Algum pedaço rolável embaixo do mouse ainda pode rolar nessa direção? */
function rolavelNoCaminho(alvo) {
    for (let el = alvo; el && el !== palco; el = el.parentElement) {
        const cs = getComputedStyle(el);
        // dentro de uma lista rolável o scroll é dela, não da sala
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
}
window.addEventListener('wheel', (e) => {
    if (Estado.notas || Estado.dossie || modalHabAberto() || Tabuleiro.tooltipAberto()) return;
    if (document.getElementById('lens').classList.contains('active')) return;
    if (Estado.gaveta && rolavelNoCaminho(e.target)) return;
    e.preventDefault();
    if (salaAndando) return;
    clearTimeout(rodaT);
    rodaT = setTimeout(() => { rodaAcumulada = 0; }, 220);
    rodaAcumulada += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    if (Math.abs(rodaAcumulada) < SALA.LIMIAR) return;
    const paraCima = rodaAcumulada < 0;
    rodaAcumulada = 0;
    if (!paraCima && !Estado.gaveta) abrirGaveta();        // para baixo: a barra desce
    else if (paraCima && Estado.gaveta) fecharGaveta();     // para cima: a barra sobe
}, { passive: false });

/* botão LOJA das OPTIONS (o site chama de fora): abre a loja por cima da mesa, sem descer a barra */
window.fecharLoja = () => window.invFunctions?.fecharLoja?.();
window.abrirLoja = () => {
    if (salaAndando || Estado.gaveta || Estado.notas || Estado.dossie || modalHabAberto()) return false;
    window.invFunctions.abrirLoja();
    return true;
};

/* clique fora da barra (na mesa escurecida) também guarda as habilidades */
sala.addEventListener('click', (e) => { if (e.target === sala || e.target.id === 'salaBalanco') fecharGaveta(); });
abasSala.forEach(b => b.addEventListener('click', () => {
    const pag = b.dataset.pagina;
    if (Hab.getPage() !== pag) Hab.switchPage(pag);
}));

/* ---------- ANOTAÇÕES: o papel que espia na borda direita da mesa ----------
   Clique: o PRÓPRIO papel desliza (girando de volta) da borda até o centro;
   fechar faz o caminho inverso. */
const NOTAS_MS = { abre: 720, fecha: 520 };
let notasAnim = null, notasFundoAnim = null;
/* só o escuro do fundo aparece/some (o papel continua visível desde a borda) */
const FUNDO_NOTAS = [
    { backgroundColor: 'rgba(0, 0, 0, 0)',   backdropFilter: 'blur(0px)' },
    { backgroundColor: 'rgba(0, 0, 0, 0.8)', backdropFilter: 'blur(3px)' }
];
/** Transformação que leva o papel aberto (centro) até onde o papel da borda está. */
function papelNaBorda(cont) {
    const img = btnNotas.querySelector('img');
    const r = img.getBoundingClientRect();
    const o = Palco.ponto({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
    const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
    const wBorda = Math.min(img.offsetWidth, img.offsetHeight * nw / nh);   // object-fit: contain
    const c = cont.getBoundingClientRect();
    const d = Palco.ponto({ clientX: c.left + c.width / 2, clientY: c.top + c.height / 2 });
    const k = wBorda / Math.max(1, c.width / Palco.s);
    return `translate(${(o.x - d.x).toFixed(1)}px, ${(o.y - d.y).toFixed(1)}px) rotate(-7.4deg) scale(${k.toFixed(3)})`;
}
function pararAnimNotas() {
    if (notasAnim) { notasAnim.onfinish = null; notasAnim.cancel(); notasAnim = null; }
    if (notasFundoAnim) { notasFundoAnim.cancel(); notasFundoAnim = null; }
}
function abrirNotas() {
    if (Estado.dossie || Estado.notas) return;
    fecharGaveta(true);
    pararAnimNotas();
    Estado.notas = true;
    notasFundo.classList.add('aberto');
    btnNotas.classList.add('ativo');
    const cont = document.getElementById('notasContainer');
    const de = papelNaBorda(cont);
    btnNotas.style.visibility = 'hidden';            // é o mesmo papel que sai da borda
    notasAnim = cont.animate([{ transform: de }, { transform: 'none' }],
        { duration: NOTAS_MS.abre, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    notasFundoAnim = notasFundo.animate(FUNDO_NOTAS, { duration: NOTAS_MS.abre * 0.7, easing: 'ease-out' });
    esconderTooltips();
    tocarUnico(SONS.dossieAbrir);
    atualizarEscopo();
}
function fecharNotas(instantaneo) {
    if (!Estado.notas) return;
    Estado.notas = false;
    btnNotas.classList.remove('ativo');
    if (notasFundo.contains(document.activeElement)) document.activeElement.blur();
    pararAnimNotas();
    const fim = () => { notasFundo.classList.remove('aberto'); btnNotas.style.visibility = ''; notasAnim = null; notasFundoAnim = null; };
    if (instantaneo) fim();
    else {
        const cont = document.getElementById('notasContainer');
        notasAnim = cont.animate([{ transform: 'none' }, { transform: papelNaBorda(cont) }],
            { duration: NOTAS_MS.fecha, easing: 'cubic-bezier(0.55, 0, 0.75, 0.2)', fill: 'forwards' });
        notasFundoAnim = notasFundo.animate(FUNDO_NOTAS.slice().reverse(), { duration: NOTAS_MS.fecha, easing: 'ease-in', fill: 'forwards' });
        notasAnim.onfinish = () => { pararAnimNotas(); fim(); };
    }
    tocarUnico(SONS.dossieFechar);
    atualizarEscopo();
}
btnNotas.addEventListener('click', (e) => { e.stopPropagation(); Estado.notas ? fecharNotas() : abrirNotas(); });

/* O que foi escrito continua no papel da borda: uma cópia do texto, do
   mesmo tamanho do papel aberto, encolhida até o tamanho do papel da borda
   (mesma proporção: a escrita fica no mesmo lugar, só que pequena). */
(function espelharNotas() {
    const texto = document.getElementById('notasTexto');
    const espelho = document.getElementById('notasEspelho');
    const caixa = espelho.parentElement;
    const img = btnNotas.querySelector('img');
    const ALTURA_ABERTO = 900;                       // .mod-notas .image-container img { height: 900px }
    function medir() {
        const nw = img.naturalWidth || 1024, nh = img.naturalHeight || 1013;   // (papel.png: 1024×1013)
        /* tamanho pelo CSS (o offsetWidth dá 0 se a mesa ainda estiver escondida) */
        const cs = getComputedStyle(btnNotas);
        const bw = parseFloat(cs.width) || 600, bh = parseFloat(cs.height) || 594;
        const c = Math.min(bw / nw, bh / nh);       // object-fit: contain
        const w = nw * c, h = nh * c;
        Object.assign(caixa.style, {
            left: ((bw - w) / 2) + 'px', top: ((bh - h) / 2) + 'px',
            width: (ALTURA_ABERTO * nw / nh) + 'px', height: ALTURA_ABERTO + 'px',
            transform: `scale(${h / ALTURA_ABERTO})`
        });
    }
    const copiar = () => { espelho.innerHTML = texto.innerHTML; };
    if (img.complete) medir();
    img.addEventListener('load', medir);
    btnNotas.addEventListener('mouseenter', () => { medir(); copiar(); });
    copiar();
    new MutationObserver(copiar).observe(texto, { childList: true, characterData: true, subtree: true });
})();
notasFundo.addEventListener('click', (e) => { if (e.target === notasFundo || e.target.classList.contains('pos-notas')) fecharNotas(); });

/* ---------- DOSSIÊ (Landing Page — script original adaptado) ---------- */
const Dossie = (function () {
    const raiz      = document.getElementById('dossie');
    const sheet     = document.getElementById('dosSheet');
    const idsToggle = document.getElementById('dosIdsToggle');
    const infoPanel = document.getElementById('dosInfo');
    const btnMore   = document.getElementById('dosMais');
    const particles = document.getElementById('dosParticles');
    const bg        = document.getElementById('dosBg');

    /* Partículas */
    const PARTICLE_COUNT = 32;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = document.createElement('span');
        p.className = 'particle';
        const size = 2 + Math.random() * 3.5;
        const duration = 7 + Math.random() * 8;
        const drift = (Math.random() * 60 - 30).toFixed(1);
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.left = (4 + Math.random() * 92) + '%';
        p.style.animationDuration = duration + 's';
        p.style.animationDelay = (-Math.random() * duration) + 's';
        p.style.setProperty('--drift', drift + 'px');
        p.style.bottom = (-20 - Math.random() * 40) + 'px';
        particles.appendChild(p);
    }

    /* Áudios */
    const audioOpen  = new Audio(SONS.dossieAbrir);
    const audioClose = new Audio(SONS.dossieFechar);
    const audioInit  = new Audio(SONS.dossieEntrada);
    audioOpen.preload = 'auto'; audioClose.preload = 'auto'; audioInit.preload = 'auto';
    audioInit.volume = 1.0;
    function playSound(audio) {
        try { audio.currentTime = 0; const p = audio.play(); if (p !== undefined && p.catch) p.catch(() => {}); } catch (e) {}
    }

    /* Som de abertura (muted → unmute), só quando o Dossiê abre a página */
    let initSoundPlayed = false;
    const EVENTOS_DESBLOQUEIO = ['click', 'keydown', 'touchstart', 'mousemove', 'scroll'];
    function tryPlayInit() {
        if (initSoundPlayed || !Estado.dossie) return;
        audioInit.muted = true;
        audioInit.currentTime = 0;
        const p = audioInit.play();
        if (p !== undefined && p.then) {
            p.then(() => {
                setTimeout(() => { audioInit.muted = false; }, 60);
                initSoundPlayed = true;
                removeUnlockListeners();
            }).catch(() => { audioInit.muted = false; });
        } else {
            audioInit.muted = false;
            initSoundPlayed = true;
            removeUnlockListeners();
        }
    }
    function removeUnlockListeners() { EVENTOS_DESBLOQUEIO.forEach(evt => document.removeEventListener(evt, tryPlayInit)); }

    /* Toggle identidades */
    const idsAberto = () => sheet.classList.contains('ids-open');
    idsToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        if (idsAberto()) { playSound(audioClose); sheet.classList.remove('ids-open'); }
        else { playSound(audioOpen); sheet.classList.add('ids-open'); }
    });
    infoPanel.addEventListener('click', () => {
        if (idsAberto()) { playSound(audioClose); sheet.classList.remove('ids-open'); }
    });
    if (btnMore) btnMore.addEventListener('click', () => playSound(audioOpen));

    /* Feedback dos cards */
    raiz.querySelectorAll('.ids-card').forEach(card => {
        card.addEventListener('click', function () {
            this.style.transform = 'scale(0.98)';
            setTimeout(() => { this.style.transform = ''; }, 160);
        });
    });

    /* Parallax */
    let mx = 0, my = 0, cx = 0, cy = 0;
    document.addEventListener('mousemove', e => {
        mx = (e.clientX / window.innerWidth - 0.5) * 2;
        my = (e.clientY / window.innerHeight - 0.5) * 2;
    });
    function loop() {
        if (Estado.dossie) {
            cx += (mx - cx) * 0.05;
            cy += (my - cy) * 0.05;
            if (!idsAberto()) bg.style.transform = `translate(${cx * -6}px, ${cy * -4}px) scale(1.02)`;
        }
        requestAnimationFrame(loop);
    }
    loop();

    /* Abrir / fechar o Dossiê por cima da mesa */
    let saindoT = null;
    function abrir(opts) {
        const inicial = opts && opts.inicial;
        clearTimeout(saindoT);
        fecharGaveta(true);
        if (Estado.notas) fecharNotas();
        Estado.dossie = true;
        sheet.classList.remove('ids-open');
        raiz.classList.remove('saindo');
        raiz.classList.add('aberto');           // display:none → block reinicia as animações de entrada
        esconderTooltips();
        atualizarEscopo();
        if (inicial) {
            tryPlayInit();
            [100, 300, 700].forEach(t => setTimeout(tryPlayInit, t));
            EVENTOS_DESBLOQUEIO.forEach(evt => document.addEventListener(evt, tryPlayInit, { passive: true }));
        } else playSound(audioInit);
    }
    function fechar() {
        if (!Estado.dossie) return;
        Estado.dossie = false;
        removeUnlockListeners();
        playSound(audioClose);
        raiz.classList.add('saindo');
        saindoT = setTimeout(() => raiz.classList.remove('aberto', 'saindo'), 380);
        try { sessionStorage.setItem('archiridion:dossie-visto:' + F.slug, '1'); } catch (_) {}
        atualizarEscopo();
    }
    document.getElementById('dosEntrar').addEventListener('click', (e) => { e.stopPropagation(); fechar(); });
    /* o botão VOLTAR (embaixo do retrato) volta para a ESCOLHA DOS
       PERSONAGENS — o andar de CONTRATO da tela inicial (../index.html#/contratos).
       O Dossiê só abre pelo link ...html#dossie. */
    document.getElementById('btnVoltar').addEventListener('click', (e) => {
        e.stopPropagation();
        // só na ficha aberta sozinha; dentro do site a saída fica nas Configurações (Voltar para o Lobby)
        location.href = '../index.html#/contratos';
    });

    return { abrir, fechar, idsAberto, fecharIds() { playSound(audioClose); sheet.classList.remove('ids-open'); } };
})();

/* ---------- TECLAS DA CENA ---------- */
/* ESC sem nada aberto, dentro do site: abre as CONFIGURAÇÕES (home.js ouve "mesa:esc").
   Decide na captura, antes de a lupa, os balões e as janelas usarem o ESC para se fechar. */
window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || Palco.digitando()) return;
    if (Estado.dossie || Estado.notas || Estado.gaveta || modalHabAberto() || Tabuleiro.tooltipAberto()) return;
    if (document.getElementById('lens').classList.contains('active')) return;
    let quadro = null;
    try { quadro = window.frameElement; } catch (_) {}
    if (quadro && quadro.dataset.mesa) quadro.dispatchEvent(new CustomEvent('mesa:esc', { bubbles: true }));
}, true);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (document.getElementById('lens').classList.contains('active')) return;   // a lupa fecha primeiro
        if (Tabuleiro.tooltipAberto()) return;                                        // e o ADICIONAR do tabuleiro
        if (Estado.dossie) { if (Dossie.idsAberto()) Dossie.fecharIds(); return; }
        if (Estado.notas) { fecharNotas(); return; }
        if (Estado.gaveta && !modalHabAberto()) { fecharGaveta(); return; }
    }
    if (e.key === 'Enter' && Estado.dossie && !Palco.digitando()) { e.preventDefault(); Dossie.fechar(); }
});

/* ---------- COMEÇO ----------
   A ficha abre direto na mesa (a entrada agora é a escolha dos personagens, index.html).
   Links: kaio-thauan.html#dossie (Dossiê, só quem tem) · #habilidades · #inventario · #notas */
const pedido = location.hash.replace('#', '');
let jaViu = false;
try { jaViu = sessionStorage.getItem('archiridion:dossie-visto:' + F.slug) === '1'; } catch (_) {}
if (pedido === 'dossie' && F.dossie) Dossie.abrir({ inicial: !jaViu });
else if (pedido === 'notas') abrirNotas();
else if (pedido === 'habilidades' || pedido === 'inventario') {
    abrirGaveta(true);
    Hab.switchPage(pedido === 'inventario' ? 'inventory' : 'skills', { silencioso: true });
}
})();
