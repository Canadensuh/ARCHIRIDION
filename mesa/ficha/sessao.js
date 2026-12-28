/* ==================================================================
   ARCHIRIDION — A SESSÃO NA MESA
   O que TODOS os jogadores veem juntos em cima do Grid:
     · os DADOS e as MOEDAS que qualquer jogador joga caem no centro da
       mesa (ChaoMesa, em ficha.js), sem nada escrito
     · o valor do dano/desvio de cada um sobe em cima da peça dele no
       tabuleiro (só o número; no crítico, só o ícone de crítico)
     · relíquia usada: o ícone dela sobe em cima da peça
     · stagger: o ícone Stagger/Stagger+/Stagger++ estoura em cima da peça
       e ela pisca esbranquiçada (níveis 1–2) ou alaranjada (nível 3)

   (A coluna "NA MESA", as barrinhas de vida/sanidade e o Registro da
    Mesa saíram no protótipo da cena MESA do OBS — voltam quando pedidos.)

   Transporte: canal 'archiridion-mesa' (mesa-sync.js). Hoje é
   BroadcastChannel (abas do mesmo navegador); com Supabase Realtime o
   mesmo formato de mensagem passa a valer entre computadores.

   PROTÓTIPO: enquanto só existe a ficha do Kaio, a mesa começa com uma
   formação de exemplo no tabuleiro (os outros quatro jogadores e o chefe).
   Ninguém é simulado jogando: dados, moedas e ataques que aparecem são
   só os de fichas abertas de verdade.
   Desligar a formação de exemplo: mesa/kaio-thauan.html?demo=0
   ================================================================== */
(function () {
'use strict';

const F = window.FICHA, C = window.CATALOGO, IMG = C.IMG, SONS = C.SONS;
const EU = F.slug;
const DEMO = new URLSearchParams(location.search).get('demo') !== '0'
          && !document.body.classList.contains('mesa-teste');   // mesa de teste = vazia
const CORES = {                    // cor de cada jogador (etiqueta de quem jogou)
    'kaio-thauan': '#ffa600', 'edward-elias': '#6fb7ff', 'chiharu-doragon': '#ff6f91',
    'edgar-vane': '#9be07a', 'kallias-kristallos': '#c79bff'
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function tocar(url, volume) {
    if (!url) return;
    try { const a = new Audio(url); a.volume = volume; a.play().catch(() => {}); } catch (_) {}
}

/* ---------- QUEM SENTA NA MESA ---------- */
const jog = {};
C.JOGADORES.forEach(j => {
    jog[j.slug] = Object.assign({}, j, { cor: CORES[j.slug] || '#eccaa2' });
});
const lista = C.JOGADORES.map(j => jog[j.slug]);

/* ---------- EFEITOS EM CIMA DA PEÇA (dano, desvio...) ---------- */
const fx = document.getElementById('fxMesa');
/** Ponto (no sistema do Grid) em cima da peça do jogador, ou no lado A se ela não estiver no tabuleiro. */
function pontoDo(j) {
    const base = fx.getBoundingClientRect();
    const escala = base.width / fx.offsetWidth || 1;
    const card = Tabuleiro.peca(j.peca);
    if (card) {
        const r = card.getBoundingClientRect();
        return { x: (r.left + r.width / 2 - base.left) / escala, y: (r.top + r.height / 2 - base.top) / escala };
    }
    const i = lista.indexOf(j);
    return { x: fx.offsetWidth * (0.12 + 0.1 * (i % 3)), y: fx.offsetHeight * (0.25 + 0.14 * i) };
}
function soltarFx(j, classe, html, ms) {
    const p = pontoDo(j);
    const el = document.createElement('div');
    el.className = 'fx ' + classe;
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    el.style.setProperty('--cor', j.cor);
    el.innerHTML = html;
    fx.appendChild(el);
    setTimeout(() => el.remove(), ms || 3000);
}
function digitos(n) {
    return String(n).split('').map(d => `<img src="${IMG.DIGITOS[d]}" alt="${d}">`).join('');
}
/* só o valor sobe em cima da peça (sem nome, sem rótulo) */
function fxNumero(j, classe, valor) {
    soltarFx(j, 'fx-dano ' + classe, `<div class="fxd-num">${digitos(valor)}</div>`, 2800);
}
/* só o ícone (evade, falha) */
function fxImagem(j, classe, img) {
    soltarFx(j, 'fx-dano ' + classe, `<div class="fxd-num"><img class="fxd-img" src="${img}" alt=""></div>`, 2800);
}
/* CRÍTICO: o ícone à esquerda e o dano em vermelho à direita */
function fxCritico(j, valor) {
    soltarFx(j, 'fx-dano critico', `<div class="fxd-num"><img class="fxd-img" src="${IMG.CRITICO}" alt=""><span class="critico-valor">${digitos(valor)}</span></div>`, 2800);
}
function fxTexto(j, texto, classe) {
    soltarFx(j, 'fx-texto ' + (classe || ''), `<div class="fx-rotulo">${texto}</div>`, 2600);
}
/* a relíquia usada: o ícone dela sobe em cima da peça */
function fxReliquia(j, img) {
    soltarFx(j, 'fx-reliquia', `<img src="${img}" alt="">`, 2800);
}
/* STAGGER: o ícone (Stagger · Stagger+ · Stagger++) estoura em cima da peça
   e, só durante o efeito, a peça fica esbranquiçada (níveis 1 e 2) ou
   alaranjada (nível 3) */
IMG.STAGGER.forEach(u => { new Image().src = u; });   // já carregados quando o stagger vier
function fxStagger(j, nivel) {
    const n = Math.max(1, Math.min(3, nivel || 1));
    soltarFx(j, 'fx-stagger fx-stagger-' + n, `<img src="${IMG.STAGGER[n - 1]}" alt="">`, 1300);
    const card = Tabuleiro.peca(j.peca);
    if (!card) return;
    const classe = n === 3 ? 'stagger-laranja' : 'stagger-branco';
    card.classList.remove('stagger-branco', 'stagger-laranja');
    void card.offsetWidth;
    card.classList.add(classe);
    setTimeout(() => card.classList.remove(classe), 1300);
}

/* ---------- UM ACONTECIMENTO ---------- */
function mostrarEvento(slug, ev) {
    const j = jog[slug];
    if (!j || !ev) return;
    /* ITEM de um aliado que vale para mim: cura/escudo do grupo ou o Kit Médico (mesmo fora do tabuleiro) */
    if (ev.tipo === 'item-usado' && slug !== EU) {
        if (ev.aliados) Vitais.aplicar(ev.aliados);
        if (ev.reviver && ev.alvo === EU) Vitais.reviver(ev.reviver);
    }
    /* VALIDAÇÃO: personagem fora da mesa (o ícone não está em nenhuma casa)
       → nada dele aparece na mesa: ataque, desvio, perícia, relíquia,
       stagger, dados e Clash Coin */
    if (!Tabuleiro.peca(j.peca)) return;
    const meu = slug === EU;
    /* SONS: o que um jogador faz na mesa (ataque, soco, chute, desvio, troca de
       arma, relíquia, stagger, teste, moeda) TODOS ouvem, no mesmo volume de
       quem fez. A ficha de quem fez já tocou o som dela; aqui toca nas outras.
       (O dado toca ao bater na mesa e a golden/broken ao revelar: ChaoMesa.) */
    if (!meu && ev.som) tocar(ev.som, ev.tipo === 'clash' ? 0.9 : 1);
    switch (ev.tipo) {
        case 'dado':
            /* o meu sai do painel de dados; o dos outros cai do alto */
            ChaoMesa.dado(ev, meu ? document.getElementById('dice' + ev.dado) : null, 1);
            break;
        case 'clash':
            ChaoMesa.moeda(ev.resultado, meu ? document.getElementById('coinFlipButton') : null, 1);
            break;
        case 'ataque':
            /* o valor do dano sobe na peça do personagem; no crítico, o ícone + o valor em vermelho */
            if (ev.falha) fxImagem(j, 'falha', ev.falhaImagem || IMG.SEM);   // o mesmo ícone de ERRO do botão da arma
            else if (ev.critico) fxCritico(j, ev.valor);
            else fxNumero(j, '', ev.valor);
            break;
        case 'item-dano':
            if (ev.critico) fxCritico(j, ev.valor); else fxNumero(j, '', ev.valor);
            break;
        case 'aviso':
            /* efeito que o mestre aplica no inimigo (Tremor, Queimadura…) */
            ev.textos.forEach((t, i) => setTimeout(() => fxTexto(j, esc(t), 'fx-aviso'), i * 900));
            break;
        case 'desvio':
            if (ev.evadiu) fxImagem(j, 'evade', IMG.EVADE);
            else fxNumero(j, 'desvio', ev.valor);
            break;
        case 'pericia':
            fxTexto(j, `${esc(ev.pericia)} · <strong>${ev.total}</strong>`);
            break;
        case 'stagger':
            fxStagger(j, ev.nivel);
            break;
        case 'reliquia':
            if (ev.imagem) fxReliquia(j, ev.imagem);
            else fxTexto(j, esc(ev.nome));
            break;
        default:
            break;
    }
}

/* ---------- O QUE É MEU (esta ficha) ---------- */
Mesa.ouvir((msg) => { if (msg.tipo === 'evento') mostrarEvento(EU, msg.evento); });

/* ---------- VIDA / SANIDADE / MOEDAS embaixo do ícone de cada peça ----------
   Degradê escuro na parte de baixo do ícone com "140 / 80  7"
   (vida / sanidade · moedas da bolsa). Vem do estado que cada ficha publica;
   quem ainda não abriu a ficha aparece com a vida, a sanidade e as moedas
   iniciais dele (CATALOGO.JOGADORES). */
const estados = {};
estados[EU] = Mesa.estado();
/* aliados mortos com a ficha aberta (Kit Médico) */
window.Sessao = { mortos: () => lista.filter(j => j.slug !== EU && estados[j.slug] && estados[j.slug].vida === 0) };
const num = (v, padrao) => (typeof v === 'number' && isFinite(v)) ? v : padrao;
/* quem ainda não abriu a ficha: as moedas iniciais dele (CATALOGO.JOGADORES) */
function htmlInfo(j) {
    const e = estados[j.slug] || {};
    const moedas = num(e.moedas, num(j.moedas, null));
    return `<span class="pi-vida">${num(e.vida, j.vidaMax)}</span><span class="pi-sep">/</span><span class="pi-san">${num(e.sanidade, j.sanidadeMax)}</span>`
         + `<span class="pi-moeda"><img src="${IMG.CLASH.COROA}" alt="">${moedas === null ? '—' : moedas}</span>`;
}
function atualizarInfos() {
    lista.forEach(j => {
        const e = estados[j.slug];
        Tabuleiro.definirMorto(j.peca, !!e && e.vida === 0);      // vida 0 → some do slot
        const card = Tabuleiro.peca(j.peca);
        if (!card) return;
        let el = card.querySelector('.peca-info');
        if (!el) { el = document.createElement('div'); el.className = 'peca-info'; card.appendChild(el); }
        const html = htmlInfo(j);
        if (el.innerHTML !== html) el.innerHTML = html;
    });
}
/* ---------- ARMA EM USO: no canto direito do ícone, sempre visível ----------
   Igual ao botão de arma do canto esquerdo da ficha: Punch_Icon / Kick_Icon
   (arma 1 / arma 2) sozinhos ou, com Arma_Icon (arma do inventário ou arma
   normal), a arma por cima, o Shift_Button e o ícone do tipo de dano em cima dele.
   Quem ainda não abriu a ficha aparece com a arma 1 dele (CATALOGO.JOGADORES).
   Fica na CASA, ao lado do ícone (não dentro dele): assim não escurece junto
   quando a corrente começa e fica por cima da corrente e dos ganchos. */
function armaDe(j) {
    const e = estados[j.slug] || {};
    const tipo = ('armaTipo' in e) ? e.armaTipo : null;
    if (e.armaItem) return { moldura: IMG.ARMAS.BASE, item: e.armaItem, tipo };
    if (e.armaImagem) return { moldura: e.armaImagem, item: null, tipo };
    if (j.slug === EU && F.armas && F.armas.length) {
        const w = F.armas[num(e.arma, 0)] || F.armas[0];
        return { moldura: w.imagem, item: null, tipo: w.typeIcon || null };
    }
    return { moldura: j.arma || IMG.ARMAS.SOCO, item: null, tipo: j.armaTipo || null };
}
function atualizarArmas() {
    /* tira as que sobraram (casa vazia ou outro personagem nela) */
    document.querySelectorAll('.mod-grid .peca-arma').forEach(a => {
        const card = a.parentElement && a.parentElement.querySelector('.slot-card');
        if (!card || card.dataset.cardId !== a.dataset.id) a.remove();
    });
    lista.forEach(j => {
        const card = Tabuleiro.peca(j.peca);
        if (!card || !card.parentElement) return;
        const slot = card.parentElement;
        let el = slot.querySelector('.peca-arma');
        if (!el) {
            el = document.createElement('div');
            el.className = 'peca-arma';
            el.dataset.id = j.peca;
            el.innerHTML = '<img class="pa-moldura" alt="" draggable="false"><img class="pa-item" alt="" draggable="false" hidden>'
                         + `<img class="pa-shift" src="${IMG.ARMAS.SHIFT}" alt="" draggable="false" hidden><img class="pa-tipo" alt="" draggable="false" hidden>`;
            slot.appendChild(el);
        }
        const w = armaDe(j), mold = el.querySelector('.pa-moldura'), item = el.querySelector('.pa-item');
        if (mold.getAttribute('src') !== w.moldura) mold.src = w.moldura;
        if (w.item) { if (item.getAttribute('src') !== w.item) item.src = w.item; item.hidden = false; }
        else { item.hidden = true; item.removeAttribute('src'); }
        /* Punch/Kick: só o ícone · Arma_Icon: Shift_Button por cima e o tipo de dano em cima dele */
        const base = w.moldura === IMG.ARMAS.BASE, tipo = el.querySelector('.pa-tipo');
        el.querySelector('.pa-shift').hidden = !base;
        if (base && w.tipo) { if (tipo.getAttribute('src') !== w.tipo) tipo.src = w.tipo; tipo.hidden = false; }
        else { tipo.hidden = true; tipo.removeAttribute('src'); }
        if (slot.lastElementChild !== el) slot.appendChild(el);   // depois do ícone (o CSS some com ela quando ele morre)
    });
}
/* ---------- CARD DA ARMA NA MESA (só durante o turno) ----------
   Só o de QUEM ESTÁ NA VEZ, se ele estiver usando uma arma do inventário: o
   MESMO card do inventário aparece para todos verem, preso no TETO DA TELA
   (acima da mesa, centralizado com ela), SEGURADO DE CIMA PARA BAIXO pelo
   gancho da tela inicial (tela-inicial/graficos/gancho.png). Passar o mouse aumenta.
   A vez passa → o card sobe e o do próximo desce; a corrente estoura → sobe. */
const mascara = document.getElementById('cena');   // o card fica preso no TETO DA TELA, acima da mesa
const cardsArma = {};                        // peça → elemento
function htmlCardPendurado(c) {
    return `<img class="am-gancho" src="${IMG.TURNO.GANCHO_CARD}" alt="" draggable="false">
        <div class="am-card">${window.htmlCardItem(c)}</div>`;
}
function atualizarCardsArma() {
    if (!mascara) return;
    const ficam = new Set();
    const daVez = Tabuleiro.daVez();
    const j = daVez && lista.find(x => x.peca === daVez);
    const c = j && (estados[j.slug] || {}).armaCard;
    if (c && Tabuleiro.peca(j.peca)) {
        ficam.add(j.peca);
        let el = cardsArma[j.peca];
        if (!el) { el = document.createElement('div'); el.className = 'arma-mesa'; mascara.appendChild(el); cardsArma[j.peca] = el; }
        const chave = (c.id || '') + '|' + c.name + '|' + JSON.stringify(c.numeros || 0);
        if (el.dataset.chave !== chave) { el.innerHTML = htmlCardPendurado(c); el.dataset.chave = chave; }
    }
    Object.keys(cardsArma).forEach(id => {
        if (ficam.has(id)) return;
        const el = cardsArma[id];
        delete cardsArma[id];
        el.classList.add('saindo');                                   // sobe de volta para fora da mesa
        setTimeout(() => el.remove(), 450);
    });
}

Tabuleiro.aoRenderizar(atualizarInfos);
Tabuleiro.aoRenderizar(atualizarArmas);
Tabuleiro.aoRenderizar(atualizarCardsArma);
Mesa.ouvir((msg) => { if (msg.tipo === 'estado') { estados[EU] = msg.estado; atualizarInfos(); atualizarArmas(); atualizarCardsArma(); } });

/* ---------- O QUE É DOS OUTROS (outras fichas abertas) ---------- */
const canal = ('BroadcastChannel' in window) ? new BroadcastChannel('archiridion-mesa') : null;
if (canal) {
    canal.addEventListener('message', (m) => {
        const d = m.data;
        if (!d || !d.personagem || d.personagem === EU || !jog[d.personagem]) return;
        if (d.tipo === 'evento') mostrarEvento(d.personagem, d.evento);
        if (d.tipo === 'estado' && d.estado) { estados[d.personagem] = d.estado; atualizarInfos(); atualizarArmas(); atualizarCardsArma(); }
    });
    canal.postMessage({ tipo: 'presenca', personagem: EU, ts: Date.now() });
    canal.postMessage({ tipo: 'pedir-estado' });          // as fichas abertas respondem com o estado delas
}

/* (A formação de exemplo saiu: a mesa começa vazia e os personagens
    entram pelo DECK DE CARTAS embaixo da tela — clique na carta.) */
})();
