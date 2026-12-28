/* ==================================================================
   ARCHIRIDION — CANAL FICHA ⇄ MESA (tempo real)

   Toda mudança feita na ficha vira uma mensagem no canal
   'archiridion-mesa'. A MESA DA SESSÃO só precisa ouvir esse canal.

   Mensagens enviadas pela ficha:
     { tipo:'estado', personagem, estado:{...}, ts }
        → foto completa da ficha (vida, sanidade, moedas, arma...)
     { tipo:'evento', personagem, evento:{ tipo, ...dados, ts } }
        → algo que ACONTECEU (rolagem, clash, relíquia, stagger...)

   Mensagens que a ficha responde:
     { tipo:'pedir-estado', personagem? }  → a ficha reenvia o estado

   Hoje o transporte é BroadcastChannel (abas do MESMO navegador).
   Para jogadores em computadores diferentes, basta trocar/adicionar
   um transporte (Supabase Realtime) em `transportes` — o resto da
   ficha não muda.
   ================================================================== */
(function () {
    const CANAL = 'archiridion-mesa';
    const bc = ('BroadcastChannel' in window) ? new BroadcastChannel(CANAL) : null;

    const transportes = [];
    if (bc) transportes.push((msg) => bc.postMessage(msg));

    const ouvintes = [];
    let slug = null;
    let estado = {};
    let envioPendente = false;

    const chave = () => 'archiridion:ficha:' + slug;

    function carregar() {
        try { return JSON.parse(localStorage.getItem(chave())) || {}; }
        catch (_) { return {}; }
    }
    function salvar() {
        try { localStorage.setItem(chave(), JSON.stringify(estado)); } catch (_) {}
    }
    function enviar(msg) {
        transportes.forEach(t => { try { t(msg); } catch (_) {} });
        ouvintes.forEach(f => { try { f(msg); } catch (_) {} });
    }
    function enviarEstado() {
        enviar({ tipo: 'estado', personagem: slug, estado: JSON.parse(JSON.stringify(estado)), ts: Date.now() });
    }

    const Mesa = {
        /** mesa/<ficha>.html?mestre=1 → quem abriu é o MESTRE (mexe no lado D·E·F do tabuleiro). */
        mestre: new URLSearchParams(location.search).get('mestre') === '1',
        /** Liga a ficha ao canal e devolve o estado salvo. */
        iniciar(personagem) {
            slug = personagem;
            estado = carregar();
            estado.personagem = slug;
            return estado;
        },
        /** Lê um valor salvo (ou o padrão). */
        get(k, padrao) {
            return (k in estado && estado[k] !== undefined && estado[k] !== null) ? estado[k] : padrao;
        },
        /** Atualiza parte do estado: salva e transmite (agrupado por tick). */
        set(parcial) {
            Object.assign(estado, parcial);
            salvar();
            if (envioPendente) return;
            envioPendente = true;
            queueMicrotask(() => { envioPendente = false; enviarEstado(); });
        },
        /** Transmite um acontecimento (rolagem, clash, relíquia...). */
        evento(tipo, dados) {
            enviar({ tipo: 'evento', personagem: slug, evento: Object.assign({ tipo, ts: Date.now() }, dados || {}) });
        },
        /** Escuta tudo que a ficha envia (usado pelo indicador "MESA"). */
        ouvir(fn) { ouvintes.push(fn); },
        /** Adiciona outro transporte (ex.: Supabase Realtime). */
        adicionarTransporte(fn) { transportes.push(fn); },
        estado() { return estado; }
    };

    if (bc) {
        bc.onmessage = (m) => {
            const d = m.data;
            if (d && d.tipo === 'pedir-estado' && (!d.personagem || d.personagem === slug)) enviarEstado();
        };
    }

    window.Mesa = Mesa;
})();
