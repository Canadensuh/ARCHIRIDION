/* ==================================================================
   ARCHIRIDION — CATÁLOGO COMPARTILHADO
   Tudo aqui é IGUAL para todos os personagens: imagens, sons,
   pecados, dados, perícias e o catálogo de itens do inventário.
   O que muda por personagem fica em mesa/<personagem>.html (FICHA).
   ================================================================== */
window.CATALOGO = (function () {
    /* Todos os assets ficam no Supabase Storage (bucket público 'assets'),
       espelho da pasta assets-supabase/ do projeto. A('pasta/arquivo.png') → URL. */
    const SUPA = 'https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/';
    const A = (p) => SUPA + p;
    /* imagens guardadas no próprio projeto, em mesa/imagens/ (URL absoluta,
       para funcionar também dentro de var() no CSS) */
    const BASE_MESA = new URL('../', (document.currentScript && document.currentScript.src) || location.href).href;
    const L = (p) => BASE_MESA + p;

    const IMG = {
        SLOT_LOJA: A('loja/shop-slot.webp') + '?v=2',      // Shop Slot: a vitrine de cada item na loja
        /* peças da loja: botões + SUPORTE MAC/FEM do Lobby (seções), Voltar, Fita (preço), Estante (prateleiras) */
        LOJA_PECAS: {
            BOTAO:   A('tela-inicial/botoes/botao-main-menu.png'),
            MAC:     A('tela-inicial/graficos/suporte-mac.png'),
            FEM:     A('tela-inicial/graficos/suporte-fem.png'),
            VOLTAR:  A('tela-inicial/contrato/voltar.webp'),
            FITA:    A('loja/fita.webp'),          // Fita: a base do preço (com a moeda do jogo)
            ESTANTE: A('loja/estante.webp?v=2'),
            PELUCIA: A('loja/cat-oni-pelucia.webp')        // Estante: 4 prateleiras, uma fileira de itens em cada
        },
        FUNDO_LOJA: A('loja/o-relicario.webp'),   // O Relicário: fundo da loja — guardado; por enquanto a loja usa o design anterior (testes)
        /* botões de ARMA: Punch (arma 1) e Kick (arma 2) por padrão; com uma arma
           equipada no inventário, o botão vira a moldura (Arma_Icon) com o ícone dela */
        ARMAS: {
            SOCO:  L('imagens/armas/soco.webp'),    // Punch_Icon
            CHUTE: L('imagens/armas/chute.webp'),   // Kick_Icon
            BASE:  L('imagens/armas/arma.webp'),    // Arma_Icon (ARMA NORMAL)
            /* Shift_Button: por cima do botão de arma (e da arminha em cima do ícone no
               Grid); a arma do inventário fica ENTRE a moldura e ele */
            SHIFT: A('interface/armas/shift-button.webp') + '?v=2'   // v2: o hexágono vazio (o tipo de dano vai em cima)
        },
        /* TURNO: Position (setinha em cima de quem está na vez) · SkipTurn (passa
           a vez, canto superior esquerdo da mesa) · Turno (papel com o número do
           turno, canto superior direito da mesa) */
        TURNO: {
            POSITION: A('interface/turno/position.webp'),
            SKIP:     A('interface/turno/skip-turn.webp'),
            PAPEL:    A('interface/turno/turno.webp'),
            GANCHO_CARD: A('tela-inicial/graficos/gancho.png')   // segura o card da arma no centro da mesa
        },
        RELIQUIA_SLOT: L('imagens/armas/reliquia-slot.webp'),   // Reliquia_Slot (ícone das 4 relíquias)
        DIGITOS: {
            0: A('interface/digitos/0.png'),
            1: A('interface/digitos/1.png'),
            2: A('interface/digitos/2.png'),
            3: A('interface/digitos/3.png'),
            4: A('interface/digitos/4.png'),
            5: A('interface/digitos/5.png'),
            6: A('interface/digitos/6.png'),
            7: A('interface/digitos/7.png'),
            8: A('interface/digitos/8.png'),
            9: A('interface/digitos/9.png')
        },
        X:            A('interface/digitos/x.png'),
        CRITICO:      A('combate/resultados/critico.png'),
        EVADE:        A('combate/resultados/evade.png'),
        SEM:          A('combate/resultados/sem.png'),
        ARC_COIN:     A('combate/moedas/arc-coin.png'),
        COIN_PRESET:  A('combate/moedas/coin-preset.png'),
        MOEDA_BOLSA:  A('interface/lifebar/arc-coin.png') + '?v=2',      // moedas da bolsa (inventário, loja)
        /* ícone que aparece em cima da peça no stagger: [nível 1, 2, 3] */
        STAGGER: [
            A('combate/stagger/stagger.png'),
            A('combate/stagger/stagger-mais.png'),
            A('combate/stagger/stagger-mais-mais.png')
        ],
        BARRAS:       A('interface/lifebar/barras.png'),
        TV_BG:        A('interface/paineis/tv-bg.png'),
        NIVEL: {
            1: A('interface/niveis/i.png'),
            2: A('interface/niveis/ii.png'),
            3: A('interface/niveis/iii.png'),
            4: A('interface/niveis/iv.png')
        },
        DANO: {
            CORTE:       A('combate/tipos-de-dano/corte.png'),
            PERFURACAO:  A('combate/tipos-de-dano/perfuracao.png'),
            CONTUNDENTE: A('combate/tipos-de-dano/contundente.png')
        },
        /* Dados */
        DADOS_FUNDO: A('combate/dados/dados-fundo.png'),
        /* Clash Coin */
        CLASH: {
            CARA:   A('combate/clash-coin/cara.png'),
            COROA:  A('combate/clash-coin/coroa.png'),
            GOLDEN: A('combate/clash-coin/golden.png'),
            BROKEN: A('combate/clash-coin/broken.png'),
            CONTADOR: {
                1: A('combate/clash-coin/contador/i.png'),
                2: A('combate/clash-coin/contador/ii.png'),
                3: A('combate/clash-coin/contador/iii.png'),
                4: A('combate/clash-coin/contador/iv.png'),
                5: A('combate/clash-coin/contador/v.png')
            }
        },
        /* Lunacy */
        LUNACY_PAINEL: A('interface/lunacy/lunacy-painel.png'),
        LUNACY_ICONE:  A('interface/lunacy/lunacy-icone.png'),
        /* Anotações */
        PAPEL: A('interface/anotacoes/papel.png'),
        /* botões pendurados no gancho (do Dossiê/Landing) */
        GANCHO_DIREITA:  A('interface/ganchos/gancho-direita.png'),
        GANCHO_ESQUERDA: A('interface/ganchos/gancho-esquerda.png'),
        /* a mesa (protótipo da cena MESA do OBS): fundo e a tela quadriculada */
        FUNDO_MESA: A('tabuleiro/mesa/fundo-mesa.webp'),
        GRID_MESA:  A('tabuleiro/mesa/grid.webp')
    };

    /* ===== TABULEIRO (código Grid original) ===== */
    const GRID = {
        /* lado A — jogadores */
        ALIADOS: [
            { id: 'kaio',    name: 'KAIO THAUAN',        image: A('tabuleiro/pecas-aliados/kaio-thauan-not-speaking.png'), carta: L('imagens/cartas/kaio.webp') },
            { id: 'edward',  name: 'EDWARD ELIAS',       image: A('tabuleiro/pecas-aliados/edward-not-speaking.png'), carta: L('imagens/cartas/edward.webp') },
            { id: 'chiharu', name: 'CHIHARU DORAGON',    image: A('tabuleiro/pecas-aliados/chiharu-not-speaking.png'), carta: L('imagens/cartas/chiharu.webp') },
            { id: 'edgar',   name: 'EDGAR VANE',         image: A('tabuleiro/pecas-aliados/edgar-not-speaking.png'), carta: L('imagens/cartas/edgar.webp') },
            { id: 'kallias', name: 'KALLIAS KRISTALLOS', image: A('tabuleiro/pecas-aliados/kallias-not-speaking.png'), carta: L('imagens/cartas/kallias.webp') }
        ],
        /* lado B — inimigos */
        INIMIGOS: [
            { id: 'cabeca',  name: 'CABEÇA',  image: A('tabuleiro/pecas-inimigos/cabeca.png') },
            { id: 'tronco',  name: 'TRONCO',  image: A('tabuleiro/pecas-inimigos/tronco.png') },
            { id: 'mao_esq', name: 'MÃO ESQ', image: A('tabuleiro/pecas-inimigos/mao-esq.png') },
            { id: 'mao_dir', name: 'MÃO DIR', image: A('tabuleiro/pecas-inimigos/mao-dir.png') },
            { id: 'pe',      name: 'PÉ',      image: A('tabuleiro/pecas-inimigos/pe.png') },
            { id: 'cauda',   name: 'CAUDA',   image: A('tabuleiro/pecas-inimigos/cauda.png') }
        ],
        COIN_ICON:   A('combate/moedas/coin-preset.png'),
        X_ICON:      A('interface/digitos/x.png'),
        SHIELD_ICON: A('combate/tipos-de-dano/shield-icon.png'),
        HEADER_ICON: A('interface/botoes/header-icon.webp'),
        FECHAR:      A('interface/botoes/fechar.png'),
        NUMEROS: {
            1: A('interface/digitos/1.png'), 2: A('interface/digitos/2.png'), 3: A('interface/digitos/3.png'),
            4: A('interface/digitos/4.png'), 5: A('interface/digitos/5.png')
        },
        /* a corrente do turno: ganchos que seguram as casas A e E,
           GeraCorrente (de onde ela sai) e FechaCorrente (onde ela fecha) */
        CORRENTE: {
            GANCHO_ESQ: L('imagens/corrente/gancho-esq.webp'),
            GANCHO_DIR: L('imagens/corrente/gancho-dir.webp'),
            GANCHO:     L('imagens/corrente/gancho.webp'),
            VERTICAL:   L('imagens/corrente/corrente-vertical.webp'),   // segura a barra de TESTES     // gancho padrão, por baixo das casas B, C, D
            GERA:       L('imagens/corrente/gera-corrente.webp'),
            FECHA:      L('imagens/corrente/fecha-corrente.webp')
        },
        SONS: {
            esticar:       A('audios/efeitos/tabuleiro/esticar.wav'),
            marcarInimigo: A('audios/efeitos/tabuleiro/marcar-inimigo.wav'),
            newChain_2:    A('audios/efeitos/tabuleiro/new-chain-2.wav'),
            newChain_3:    A('audios/efeitos/tabuleiro/new-chain-3.wav'),
            newChain_4:    A('audios/efeitos/tabuleiro/new-chain-4.wav'),
            newChain_5:    A('audios/efeitos/tabuleiro/new-chain-5.wav'),
            newChain_6:    L('audios/new-chain-6.wav'),          // 5º personagem preso na corrente
            makeChain:     L('audios/makechain.wav'),            // a corrente começa a ser gerada (GeraCorrente)
            quebraLinha:   A('audios/efeitos/tabuleiro/quebra-linha.wav'),
            tapClick:      A('audios/efeitos/tabuleiro/tap-click.wav'),
            skipTurn:      A('audios/efeitos/tabuleiro/skip-turn.wav'),   // o SkipTurn é puxado para fora (é a sua vez)
            bossForm:      A('audios/efeitos/tabuleiro/boss-form.wav'),
            naoPodeMarcar: A('audios/efeitos/tabuleiro/nao-pode-marcar.wav')
        }
    };

    const SONS = {
        musicaLoja:  A('audios/musicas/shop-soundtrack.mp3'),   // Shop Soundtrack: em looping enquanto O Relicário está aberto
        coinNormal:  A('audios/efeitos/clash-coin/coin-normal.wav'),
        coinFail:    A('audios/efeitos/clash-coin/coin-fail.wav'),
        reset:       A('audios/efeitos/lifebar/reset.wav'),
        critical:    A('audios/efeitos/lifebar/critical.wav'),
        tooltip:     A('audios/efeitos/interface/tooltip.wav'),
        dado:        A('audios/efeitos/dados/dado.mp3'),
        vidaMais:      A('audios/efeitos/lifebar/vida-mais.wav'),
        vidaMaisUm:    A('audios/efeitos/lifebar/vida-mais-um.wav'),
        vidaMenos:     A('audios/efeitos/lifebar/vida-menos.wav'),
        sanidadeMenos: A('audios/efeitos/lifebar/sanidade-menos.wav'),
        escudoMais:    A('audios/efeitos/lifebar/escudo-mais.wav'),
        escudoMenos:   A('audios/efeitos/lifebar/escudo-menos.wav'),
        stagger:       A('audios/efeitos/lifebar/stagger.mp3'),
        reliquia:      A('audios/efeitos/lifebar/reliquia.wav'),
        /* Clash Coin */
        clashNormais: [
            A('audios/efeitos/clash-coin/032-battle-ui-coin-front1-a-v1.wav'),
            A('audios/efeitos/clash-coin/033-battle-ui-coin-front2-a-v1.wav'),
            A('audios/efeitos/clash-coin/034-battle-ui-coin-front3-a-v1.wav')
        ],
        clashGolden:  A('audios/efeitos/clash-coin/clash-golden.wav'),
        clashBroken:  A('audios/efeitos/clash-coin/clash-broken.wav'),
        clashConsumo: A('audios/efeitos/clash-coin/clash-consumo.wav'),
        /* Anotações */
        cartaHover:   A('audios/efeitos/interface/carta-hover.wav'),
        /* Interface (Habilidades) */
        click:  A('audios/efeitos/interface/click.wav'),
        select: A('audios/efeitos/interface/select.wav'),
        erro:   A('audios/efeitos/tabuleiro/nao-pode-marcar.wav'),
        /* Dossiê (Landing) */
        dossieAbrir:   A('audios/efeitos/dossie/dossie-abrir.wav'),
        dossieFechar:  A('audios/efeitos/dossie/dossie-fechar.wav'),
        dossieEntrada: A('audios/efeitos/dossie/dossie-entrada.wav')
    };

    /* ===== HABILIDADES / INVENTÁRIO (igual ao CONFIG original) ===== */
    const ASSETS = {
        MAIN_BG:            L('imagens/painel-habilidades.webp') + '?v=2',   // MainUI_Glossary (barra de habilidades)
        SLOT_BG:            A('interface/paineis/tv-bg.png'),
        CARD_BG:            A('interface/paineis/card-bg.png'),
        SKILL_BADGE_BG:     A('interface/paineis/skill-badge-bg.png'),
        CONFIRM_DIALOG_BG:  A('interface/paineis/confirm-dialog-bg.png'),

        SEARCH_ICON:        A('interface/botoes/search-icon.png'),
        PAGE_BTN_1:         L('imagens/botoes/teste.webp'),        // Teste_Icon
        PAGE_BTN_2:         L('imagens/botoes/inventario.webp'),   // Inventario_Icon
        CLOSE_BTN:          A('interface/botoes/fechar.png'),
        BTN_GENERIC:        A('interface/botoes/btn-generic.png'),
        COLLECT_HEADER:     A('interface/botoes/header-icon.webp'),

        BTN_PLUS:           A('interface/botoes/btn-plus.png'),
        BTN_MINUS:          A('interface/botoes/btn-minus.png'),
        BTN_RECALL:         A('interface/botoes/btn-recall.png'),

        LEVEL: IMG.NIVEL,

        EFFECT: {
            AFUNDADO:                    A('combate/efeitos/afundado.png'),
            QUEIMADURA:                  A('combate/efeitos/queimadura.png'),
            COBRANCA:                    A('combate/efeitos/cobranca.png'),
            POISE:                       A('combate/efeitos/poise.png'),
            SANGRAMENTO:                 A('combate/efeitos/sangramento.png'),
            RUPTURA:                     A('combate/efeitos/ruptura.png'),
            TREMOR:                      A('combate/efeitos/tremor.png'),
            SANIDADE:                    A('combate/efeitos/sanidade.png'),
            ESCUDO:                      A('combate/efeitos/escudo.png'),
            AUMENTO_DE_VIDA:             A('combate/efeitos/aumento-de-vida.png'),
            REFORCO_ELEMENTOS:           A('combate/efeitos/reforco-elementos.png'),
            POTENCIALIZAR:               A('combate/efeitos/potencializar.png'),
            PERCA_DE_MOEDA:              A('combate/efeitos/perca-de-moeda.png'),
            NERF:                        A('combate/efeitos/nerf.png'),
            BUFF:                        A('combate/efeitos/buff.png'),
            AUMENTO_DE_MOEDA:            A('combate/efeitos/aumento-de-moeda.png'),
            AUMENTO_DE_DANO:             A('combate/efeitos/aumento-de-dano.png'),
            AUMENTO_CURA_GRUPO:          A('combate/efeitos/aumento-cura-grupo.png'),
            ESPECTRO:                    A('combate/efeitos/espectro.png'),
            UNIFORME:                    A('combate/efeitos/uniforme.png'),
            CONGELAMENTO:                A('combate/efeitos/congelamento.png'),
            AUMENTO_ESCUDO_GRUPO:        A('combate/efeitos/aumento-escudo-grupo.png'),
            INCONSCIENTE:                A('combate/efeitos/inconsciente.png'),
            ENVENENAMENTO:               A('combate/efeitos/envenenamento.png'),
            AUMENTO_DE_DANO_CONTUNDENTE: A('combate/efeitos/aumento-de-dano-contundente.png'),
            AUMENTO_DE_DANO_CORTANTE:    A('combate/efeitos/aumento-de-dano-cortante.png'),
            AUMENTO_DE_DANO_PERFURANTE:  A('combate/efeitos/aumento-de-dano-perfurante.png'),
            UTILITARIO:                  A('combate/efeitos/utilitario.png'),
            MOVIMENTACAO:                A('combate/efeitos/movimentacao.png')
        },

        SIN_PANEL_ICON: {
            WRATH:    A('pecados/painel/wrath.png'),
            ENVY:     A('pecados/painel/envy.png'),
            GLUTTONY: A('pecados/painel/gluttony.png'),
            LUST:     A('pecados/painel/lust.png'),
            SLOTH:    A('pecados/painel/sloth.png'),
            PRIDE:    A('pecados/painel/pride.png'),
            GLOOM:    A('pecados/painel/gloom.png')
        },

        SIN_TABLE_ICON: {
            Wrath:    A('pecados/tabela/wrath.png'),
            Pride:    A('pecados/tabela/pride.png'),
            Lust:     A('pecados/tabela/lust.png'),
            Gloom:    A('pecados/tabela/gloom.png'),
            Envy:     A('pecados/tabela/envy.png'),
            Gluttony: A('pecados/tabela/gluttony.png'),
            Sloth:    A('pecados/tabela/sloth.png')
        },

        SOUND: {
            CLICK:  SONS.click,
            SELECT: SONS.select,
            DICE:   SONS.dado,
            ERROR:  SONS.erro
        }
    };

    const SINS = [
        { name: 'WRATH',    color: '#D72626' },
        { name: 'ENVY',     color: '#7700ff' },
        { name: 'GLUTTONY', color: '#FF8C00' },
        { name: 'LUST',     color: '#FF6A2B' },
        { name: 'SLOTH',    color: '#3FA34D' },
        { name: 'PRIDE',    color: '#0000ff' },
        { name: 'GLOOM',    color: '#2D6CDF' }
    ];

    /* Lista de perícias (igual para todos). O valor inicial de cada
       personagem fica em FICHA.pericias. */
    const SKILLS = [
        { name: 'Armas Contundentes',      sin: 'Wrath' },
        { name: 'Armas Cortantes',         sin: 'Wrath' },
        { name: 'Armas Perfurantes',       sin: 'Wrath' },
        { name: 'Luta',                    sin: 'Wrath' },
        { name: 'Intimidação',             sin: 'Wrath' },
        { name: 'Adestramento',            sin: 'Gluttony' },
        { name: 'Medicina',                sin: 'Gluttony' },
        { name: 'Alquimia',                sin: 'Gluttony' },
        { name: 'Sobrevivência',           sin: 'Gluttony' },
        { name: 'Fortitude',               sin: 'Gluttony' },
        { name: 'Diplomacia',              sin: 'Lust' },
        { name: 'Enganação',               sin: 'Lust' },
        { name: 'Crime',                   sin: 'Lust' },
        { name: 'Atuação',                 sin: 'Lust' },
        { name: 'Artes',                   sin: 'Lust' },
        { name: 'Liderança',               sin: 'Pride' },
        { name: 'Tática',                  sin: 'Pride' },
        { name: 'Profissão',               sin: 'Pride' },
        { name: 'Atualidades',             sin: 'Pride' },
        { name: 'Ciências',                sin: 'Pride' },
        { name: 'Acrobacia',               sin: 'Sloth' },
        { name: 'Atletismo',               sin: 'Sloth' },
        { name: 'Furtividade',             sin: 'Sloth' },
        { name: 'Reflexos',                sin: 'Sloth' },
        { name: 'Iniciativa',              sin: 'Sloth' },
        { name: 'Paciência',               sin: 'Sloth' },
        { name: 'Investigação',            sin: 'Gloom' },
        { name: 'Percepção',               sin: 'Gloom' },
        { name: 'Intuição',                sin: 'Gloom' },
        { name: 'Ocultismo',               sin: 'Gloom' },
        { name: 'Religião do ARCHIRIDION', sin: 'Gloom' },
        { name: 'Memória',                 sin: 'Gloom' },
        { name: 'Pontaria',                sin: 'Envy' },
        { name: 'Aprendizado',             sin: 'Envy' },
        { name: 'Pilotagem',               sin: 'Envy' },
        { name: 'Determinação',            sin: 'Envy' },
        { name: 'Criatividade',            sin: 'Envy' },
        { name: 'Análise',                 sin: 'Envy' }
    ];

    const DICE = {
        /* icon  = o dado sozinho (D4…D20 da pasta Claude) → tabela de HABILIDADES
           botao = o dado na moldura (D4_SQUARE…) → botões da esquerda que jogam o dado 3D */
        D4:  { max: 4,  icon: L('imagens/dados/d4.webp'),  botao: L('imagens/dados/d4-botao.webp') },
        D6:  { max: 6,  icon: L('imagens/dados/d6.webp'),  botao: L('imagens/dados/d6-botao.webp') },
        D12: { max: 12, icon: L('imagens/dados/d12.webp'), botao: L('imagens/dados/d12-botao.webp') },
        D20: { max: 20, icon: L('imagens/dados/d20.webp'), botao: L('imagens/dados/d20-botao.webp') }
    };

    const ITEMS_CATALOG = [
        /* ==================== ARMAS ==================== */
        { id:'manopla-do-destino', name:'MANOPLA DO DESTINO',
          icon:A('itens/wrist-guards.png'),
          category:'ARMA', level:3, effect:'AUMENTO_DE_DANO',
          desc:'Uma manopla robusta e desgastada, capaz de potencializar qualquer golpe desferido por seu usuário, independentemente do tipo de dano causado.',
          skill:['Armas Contundentes','Luta'],
          bonus:[{skill:'Luta',value:6},{skill:'Armas Contundentes',value:6}] },

        { id:'guarda-gasta', name:'GUARDA GASTA',
          icon:A('itens/worn-hilt.png'),
          category:'ARMA', level:1, effect:'AUMENTO_DE_DANO_CONTUNDENTE',
          desc:'Apenas o cabo de uma katana, com a guarda desgastada pelo tempo e sem a lâmina. Leve, ainda serve para golpes contundentes.',
          skill:['Armas Contundentes','Armas Cortantes'],
          bonus:[{skill:'Armas Contundentes',value:6},{skill:'Armas Cortantes',value:6}] },

        { id:'martelo-voraz', name:'MARTELO VORAZ',
          icon:A('itens/voracious-hammer.png'),
          category:'ARMA', level:3, effect:'TREMOR',
          desc:'Um martelo pesado e brutal, projetado para esmagar tudo em seu caminho. Aplica Tremor quando crítico.',
          skill:['Armas Contundentes','Luta'], bonus:[] },

        { id:'interminavel', name:'INTERMINÁVEL',
          icon:A('itens/unbending.png'),
          category:'ARMA', level:4, effect:'AUMENTO_DE_DANO_CORTANTE',
          desc:'Uma espada de lâmina longa e afiada, cuja aparência transmite a sensação de uma arma que jamais deixará de cumprir seu propósito.',
          skill:['Armas Cortantes','Luta'], bonus:[] },

        { id:'corte-violeta', name:'CORTE VIOLETA',
          icon:A('itens/tailor-s-scissors.png'),
          category:'ARMA', level:2, effect:'AUMENTO_DE_DANO_CORTANTE',
          desc:'Uma grande tesoura de cabo violeta, com lâminas pesadas capazes de abrir cortes profundos.',
          skill:['Armas Cortantes','Crime'], bonus:[] },

        { id:'bengala', name:'BENGALA',
          icon:A('itens/short-cane-sword.png'),
          category:'ARMA', level:1, effect:'AUMENTO_DE_DANO_CONTUNDENTE',
          desc:'Uma bengala simples e resistente, capaz de ser utilizada para golpear inimigos.',
          skill:['Luta','Fortitude'], bonus:[] },

        { id:'sylver-bite', name:'SYLVER BITE',
          icon:A('itens/severed-snake-head.png'),
          category:'ARMA', level:1, effect:'ENVENENAMENTO',
          desc:'A cabeça decapitada de uma serpente sylveris cujo veneno continua ativo mesmo após a morte. Cada acerto aplica Envenenamento de +5 por 1 turno.',
          skill:['Sobrevivência','Luta'], bonus:[] },

        { id:'estilete-enferrujado', name:'ESTILETE ENFERRUJADO',
          icon:A('itens/rusted-cutting-knife.png'),
          category:'ARMA', level:1, effect:'AUMENTO_DE_DANO_CORTANTE',
          desc:'Um estilete velho e enferrujado, com uma lâmina deteriorada que ainda consegue provocar cortes profundos.',
          skill:['Armas Perfurantes','Crime'], bonus:[] },

        { id:'parasol', name:'PARASOL',
          icon:A('itens/ragged-umbrella.png'),
          category:'ARMA', level:2, effect:'AFUNDADO',
          desc:'Um guarda-chuva rasgado, pertencente a uma anomalia raposa. Sua ponta perfura os alvos e aplica Afundamento quando crítico.',
          skill:['Reflexos','Luta'], bonus:[] },

        { id:'ferrugem', name:'FERRUGEM',
          icon:A('itens/oil-gunked-spanner.png'),
          category:'ARMA', level:1, effect:'AUMENTO_DE_DANO_CONTUNDENTE',
          desc:'Uma chave enferrujada e pesada, usada para golpear inimigos com a força do metal.',
          skill:['Armas Contundentes','Profissão'], bonus:[] },

        { id:'estaca-tres-cabecas', name:'ESTACA TRÊS CABEÇAS',
          icon:A('itens/gathering-skulls.png'),
          category:'ARMA', level:2, effect:'SANIDADE',
          desc:'Uma estaca de madeira que sustenta três crânios empalados. Quando crítico, o alvo também perde 5 de Sanidade.',
          skill:['Luta','Intimidação'], bonus:[] },

        { id:'estilhaco', name:'ESTILHAÇO',
          icon:A('itens/fractured-blade.png'),
          category:'ARMA', level:1, effect:'AUMENTO_DE_DANO_CORTANTE',
          desc:'Um fragmento de espada quebrada que ainda conserva parte de seu fio, permitindo golpes cortantes apesar de sua estrutura danificada.',
          skill:['Armas Cortantes','Percepção'], bonus:[] },

        { id:'equalizador', name:'EQUALIZADOR',
          icon:A('itens/equalizer.png'),
          category:'ARMA', level:4, effect:'AUMENTO_DE_DANO_PERFURANTE',
          desc:'Uma pistola de alto calibre, projetada para neutralizar ameaças com disparos precisos e letais.',
          skill:['Pontaria','Determinação'], bonus:[] },

        { id:'devocao', name:'DEVOÇÃO',
          icon:A('itens/devotion.png'),
          category:'ARMA', level:3, effect:'SANGRAMENTO',
          desc:'Uma estaca de madeira marcada por sangue na ponta, usada em rituais brutais. Quando crítico, aplica Sangramento de +5 por 1 turno e recupera +5 de Vida do usuário.',
          skill:['Religião do ARCHIRIDION','Armas Perfurantes'], bonus:[] },

        { id:'colosso', name:'COLOSSO',
          icon:A('itens/broken-greatsword.png'),
          category:'ARMA', level:4, effect:'TREMOR',
          desc:'Um enorme cabo de arma, reforçado para suportar impactos brutais e esmagar tudo em seu caminho. Aplica Tremor quando crítico.',
          skill:['Armas Cortantes','Fortitude'], bonus:[] },

        { id:'chumbo', name:'CHUMBO',
          icon:A('itens/broken-revolver.png'),
          category:'ARMA', level:2, effect:'AUMENTO_DE_DANO_PERFURANTE',
          desc:'Um revólver quebrado e desgastado, com o mecanismo danificado, mas ainda capaz de disparar projéteis contra seus alvos.',
          skill:['Pontaria','Determinação'], bonus:[] },

        { id:'corta-ossos', name:'CORTA-OSSOS',
          icon:A('itens/bloodsevering-blade.png'),
          category:'ARMA', level:2, effect:'AUMENTO_DE_DANO_CORTANTE',
          desc:'Um facão enferrujado, com uma lâmina deteriorada que ainda é capaz de provocar cortes profundos.',
          skill:['Armas Cortantes','Sobrevivência'], bonus:[] },

        { id:'impacto-glacial', name:'IMPACTO GLACIAL',
          icon:A('itens/enrapturing-trance.png'),
          category:'ARMA', level:4, effect:'CONGELAMENTO',
          desc:'Uma espada formada por um cristal gélido, com uma ponta afiada que libera um frio sobrenatural. Aplica Congelamento quando crítico.',
          skill:['Armas Cortantes','Determinação'], bonus:[] },

        { id:'incandescente', name:'INCANDESCENTE',
          icon:A('itens/bloodflame-sword.png'),
          category:'ARMA', level:4, effect:'QUEIMADURA',
          desc:'Uma espada cuja lâmina quente queima os alvos. Quando crítico, aplica Queimadura de +5 por 1 turno.',
          skill:['Armas Cortantes','Determinação'], bonus:[] },

        { id:'punho-de-pedra', name:'PUNHO DE PEDRA',
          icon:A('itens/clasped-sculpture.png'),
          category:'ARMA', level:3, effect:'AUMENTO_DE_DANO_CONTUNDENTE',
          desc:'Uma arma robusta feita de pedra maciça, moldada para concentrar o impacto dos golpes e esmagar os inimigos.',
          skill:['Armas Contundentes','Fortitude'], bonus:[] },

        { id:'steampunk', name:'STEAMPUNK',
          icon:A('itens/charge-type-gloves.png'),
          category:'ARMA', level:4, effect:'POISE',
          desc:'Uma luva steampunk com um medidor de gás que acumula pressão até 100%, liberando seu potencial máximo de impacto. Aplica Poise no inimigo por 1 turno quando crítico.',
          skill:['Luta','Ciências'], bonus:[] },

        { id:'carnificina', name:'CARNIFICINA',
          icon:A('itens/arrested-hymn.png'),
          category:'ARMA', level:3, effect:'SANGRAMENTO',
          desc:'Uma mão deformada pertencente a uma anomalia, com garras capazes de rasgar a carne de suas vítimas. Aplica Sangramento por 1 turno quando crítico.',
          skill:['Armas Cortantes','Ocultismo'], bonus:[] },

        { id:'ponto-vital', name:'PONTO VITAL',
          icon:A('itens/classical-design-letter-opener.png'),
          category:'ARMA', level:2, effect:'AUMENTO_DE_DANO_PERFURANTE',
          desc:'Uma faca de design clássico, com uma lâmina fina e afiada, ideal para perfurar seus alvos com precisão.',
          skill:['Armas Perfurantes','Crime'], bonus:[] },

        { id:'guilhotina', name:'GUILHOTINA',
          icon:A('itens/lightening-axe.png'),
          category:'ARMA', level:3, effect:'AUMENTO_DE_DANO_CORTANTE',
          desc:'Um enorme machado de guerra com uma lâmina pesada e afiada, capaz de abrir cortes profundos com golpes devastadores.',
          skill:['Armas Cortantes','Luta'], bonus:[] },

        /* ==================== UTILITÁRIOS ==================== */
        { id:'formiga-rubi', name:'FORMIGA RUBI',
          icon:A('itens/wound-clerid.png'),
          category:'UTILITARIO', level:3, effect:'SANGRAMENTO',
          desc:'Uma formiga anômala de coloração rubi, com mandíbulas e ferrão extremamente afiados. Ao ser arremessada contra um alvo, causa +10 de dano perfurante e aplica Sangramento por +2 turnos, causando +7 de dano por turno enquanto o efeito estiver ativo.',
          skill:['Armas Perfurantes','Alquimia'],
          bonus:[{skill:'Armas Perfurantes',value:9},{skill:'Alquimia',value:9}] },

        { id:'fortuna', name:'FORTUNA',
          icon:A('itens/wealth.png'),
          category:'UTILITARIO', level:3, effect:'AUMENTO_DE_MOEDA',
          desc:'Uma pilha de dinheiro, moedas e sacos repletos de riquezas que concede +5 Moedas ao inventário e +5 Moedas de Clash ao ser usada.',
          skill:['Determinação','Enganação'], bonus:[] },

        { id:'barril-bambo', name:'BARRIL BAMBO',
          icon:A('itens/wobbling-keg.png'),
          category:'UTILITARIO', level:2, effect:'TREMOR',
          desc:'Um barril misterioso que se balança sozinho, como se uma energia estivesse aprisionada em seu interior. Ao ser quebrado, libera essa energia em uma explosão que cega e desorienta os inimigos próximos, aplicando TREMOR durante a rodada.',
          skill:['Armas Contundentes','Ciências'], bonus:[] },

        { id:'livro-do-corpo-humano', name:'LIVRO DO CORPO HUMANO',
          icon:A('itens/wholeness.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Um livro detalhado sobre a anatomia humana, contendo ilustrações e informações sobre o funcionamento do corpo, auxiliando o usuário em diagnósticos e tratamentos, concedendo +2 em Medicina enquanto carregado.',
          skill:['Ciências','Aprendizado'],
          bonus:[{skill:'Medicina',value:2}] },

        { id:'frasco-do-ossario', name:'FRASCO DO OSSÁRIO',
          icon:A('itens/wb-flask.png'),
          category:'UTILITARIO', level:4, effect:'REFORCO_ELEMENTOS',
          desc:'Um frasco misterioso contendo um olho banhado em sangue, envolto por mãos esqueléticas. Ao ser quebrado, libera uma energia anômala que concede +3 pontos de um Elemento à escolha do usuário.',
          skill:['Intimidação','Percepção'], bonus:[] },

        { id:'olhar-fixo', name:'OLHAR FIXO',
          icon:A('itens/watchful-eye.png'),
          category:'UTILITARIO', level:3, effect:'POTENCIALIZAR',
          desc:'Um olho anômalo com veias saltadas cujo olhar parece acompanhar constantemente todos ao seu redor. Sua presença aguça os reflexos do usuário, concedendo +3 em Reflexos enquanto carregado.',
          skill:['Percepção','Intuição'],
          bonus:[{skill:'Reflexos',value:3}] },

        { id:'boneco-voodoo', name:'BONECO VOODOO',
          icon:A('itens/voodoo-doll.png'),
          category:'UTILITARIO', level:3, effect:'SANIDADE',
          desc:'Um pequeno boneco de vodu roxo, perfurado por pregos e alfinetes, que manipula a sanidade daqueles ligados ao seu ritual. Ao ser utilizado, recupera +15 de Sanidade do usuário e reduz -15 de Sanidade do inimigo.',
          skill:['Ocultismo','Crime'], bonus:[] },

        { id:'virtude-de-kadrax', name:'VIRTUDE DE KADRAX',
          icon:A('itens/virtue-kadrax.png'),
          category:'UTILITARIO', level:4, effect:'QUEIMADURA',
          desc:'Uma relíquia ancestral de Kadrax, imbuída de uma energia abrasadora que protege seu portador contra todo dano de Queimadura. Ao realizar um ataque crítico, aplica +20 de dano de Queimadura durante 1 turno.',
          skill:['Atualidades','Religião do ARCHIRIDION'], bonus:[] },

        { id:'virtude-de-krypos', name:'VIRTUDE DE KRYPOS',
          icon:A('itens/virtue-kryphos.png'),
          category:'UTILITARIO', level:4, effect:'CONGELAMENTO',
          desc:'Uma relíquia ancestral de Kryphos, envolta por uma aura gélida que protege seu portador contra todo dano de Congelamento. Ao realizar um ataque crítico, aplica Congelamento ao inimigo durante 1 turno.',
          skill:['Atualidades','Religião do ARCHIRIDION'], bonus:[] },

        { id:'virtude-de-sylveris', name:'VIRTUDE DE SYLVERIS',
          icon:A('itens/virtue-sylveris.png'),
          category:'UTILITARIO', level:4, effect:'ENVENENAMENTO',
          desc:'Uma relíquia ancestral de Sylveris, carregada de uma energia tóxica que protege seu portador contra todo dano de Envenenamento. Ao realizar um ataque crítico, aplica +20 de dano de Envenenamento durante 1 turno.',
          skill:['Atualidades','Religião do ARCHIRIDION'], bonus:[] },

        { id:'rocha-do-sapo', name:'ROCHA DO SAPO',
          icon:A('itens/venomous-skin.png'),
          category:'UTILITARIO', level:2, effect:'ENVENENAMENTO',
          desc:'Uma rocha azulada proveniente de uma anomalia semelhante a um sapo de pedra, contendo um brilho azul radioativo. Ao ser arremessada contra um alvo, aplica Envenenamento, causando +7 de dano durante +2 turnos.',
          skill:['Sobrevivência','Alquimia'], bonus:[] },

        { id:'kit-reparo', name:'KIT REPARO',
          icon:A('itens/twinkling-scrap.png'),
          category:'UTILITARIO', level:1, effect:'UTILITARIO',
          desc:'Um conjunto compacto de ferramentas mecânicas, pregos e porcas que permitem realizar pequenos reparos em mecanismos, equipamentos e objetos danificados.',
          skill:['Ciências','Criatividade'],
          bonus:[{skill:'Profissão',value:3}] },

        { id:'ponta-de-arpao', name:'PONTA DE ARPÃO',
          icon:A('itens/town-protecting-harpoon.png'),
          category:'UTILITARIO', level:3, effect:'MOVIMENTACAO',
          desc:'Uma ponta de arpão resistente que, ao acertar um inimigo, causa +15 de dano perfurante. Após acertar, o usuário pode escolher entre puxar o inimigo até si ou utilizar o arpão para se puxar até o alvo, permitindo encurtar a distância durante o combate.',
          skill:['Atletismo','Pontaria'], bonus:[] },

        { id:'elmo-santino', name:'ELMO SANTINO',
          icon:A('itens/topfhelm.png'),
          category:'UTILITARIO', level:4, effect:'ESCUDO',
          desc:'Um elmo metálico marcado por uma cruz, utilizado como símbolo de proteção e fé. Sua natureza sagrada fortalece a defesa do usuário, concedendo +25 de Escudo.',
          skill:['Religião do ARCHIRIDION','Fortitude'], bonus:[] },

        { id:'globo-de-cosmus', name:'GLOBO DE COSMUS',
          icon:A('itens/tomorrow-s-fortune.png'),
          category:'UTILITARIO', level:3, effect:'AUMENTO_ESCUDO_GRUPO',
          desc:'Um globo de vidro que contém uma galáxia em seu interior, emanando uma energia cósmica capaz de proteger aqueles ao seu redor. Ao ser ativado, concede +15 de Escudo a todos os aliados, incluindo o próprio usuário.',
          skill:['Ocultismo','Ciências'], bonus:[] },

        { id:'medalha-de-archie', name:'MEDALHA DE ARCHIE',
          icon:A('itens/token-of-victory.png'),
          category:'UTILITARIO', level:4, effect:'BUFF',
          desc:'Uma medalha dourada marcada com o número 1 e manchada por alguns pingos de sangue. Seu poder protege o usuário contra desequilíbrios em combate, anulando completamente todos os efeitos de STAGGER.',
          skill:['Profissão','Atualidades'],
          bonus:[{skill:'Determinação',value:3}] },

        { id:'incendiario', name:'INCENDIÁRIO',
          icon:A('itens/swishing-fuel-tank.png'),
          category:'UTILITARIO', level:4, effect:'QUEIMADURA',
          desc:'Um frasco contendo um líquido vermelho inflamável, semelhante à gasolina. Ao ser arremessado, incendeia uma área, causando +15 de dano de Queimadura por turno a qualquer inimigo que permanecer sobre ela. As chamas persistem por +1 turno, bloqueando a área durante esse período.',
          skill:['Alquimia','Pontaria'], bonus:[] },

        { id:'pilha-de-pedras', name:'PILHA DE PEDRAS',
          icon:A('itens/stone-tomb.png'),
          category:'UTILITARIO', level:1, effect:'UTILITARIO',
          desc:'Um conjunto de pedras resistentes que podem ser arremessadas contra mecanismos frágeis para acionar botões, ativar armadilhas ou distrair inimigos à distância.',
          skill:['Sobrevivência','Pontaria'], bonus:[] },

        { id:'botas-espinhadas', name:'BOTAS ESPINHADAS',
          icon:A('itens/spiked-combat-boots.png'),
          category:'UTILITARIO', level:2, effect:'ESCUDO',
          desc:'Botas resistentes cobertas por espinhos afiados que ferem qualquer inimigo que ataque diretamente o usuário, fazendo o agressor receber +5 de dano perfurante. Sua estrutura reforçada também concede +15 de Escudo ao usuário.',
          skill:['Atletismo','Luta'], bonus:[] },

        { id:'lamparina', name:'LAMPARINA',
          icon:A('itens/snuffed-lantern.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Uma lamparina antiga cuja chama revela detalhes que passariam despercebidos, auxiliando o usuário a observar melhor o ambiente e concedendo +3 em Percepção enquanto carregada.',
          skill:['Investigação','Ciências'],
          bonus:[{skill:'Percepção',value:3}] },

        { id:'chama-serena', name:'CHAMA SERENA',
          icon:A('itens/snuffed-candlestick.png'),
          category:'UTILITARIO', level:1, effect:'POTENCIALIZAR',
          desc:'Uma vela simples cuja chama ajuda o usuário a observar detalhes e perceber elementos ocultos, concedendo +2 em Percepção enquanto carregada.',
          skill:['Religião do ARCHIRIDION','Investigação'],
          bonus:[{skill:'Percepção',value:2}] },

        { id:'pasta-de-documentos', name:'PASTA DE DOCUMENTOS',
          icon:A('itens/sea-terror-notes.png'),
          category:'UTILITARIO', level:1, effect:'POTENCIALIZAR',
          desc:'Uma pasta repleta de documentos, anotações e registros que facilitam a análise de informações, concedendo +2 em Investigação enquanto carregada.',
          skill:['Atualidades','Ciências'],
          bonus:[{skill:'Investigação',value:2}] },

        { id:'companheiro-de-pelucia', name:'COMPANHEIRO DE PELÚCIA',
          icon:A('itens/sad-plushie.png'),
          category:'UTILITARIO', level:2, effect:'SANIDADE',
          desc:'Um cachorro de pelúcia antigo que transmite uma estranha sensação de conforto ao usuário, reduzindo em 50% todo o dano recebido à Sanidade enquanto estiver carregado.',
          skill:['Adestramento','Memória'], bonus:[] },

        { id:'vinho-de-reserva', name:'VINHO DE RESERVA',
          icon:A('itens/reverberation.png'),
          category:'UTILITARIO', level:3, effect:'SANIDADE',
          desc:'Uma garrafa de vinho caro e envelhecido, preservada por muitos anos. Ao ser consumido, proporciona uma sensação de alívio mental, recuperando +20 de Sanidade do usuário.',
          skill:['Alquimia','Profissão'], bonus:[] },

        { id:'contrato-de-sangue', name:'CONTRATO DE SANGUE',
          icon:A('itens/red-order.png'),
          category:'UTILITARIO', level:4, effect:'COBRANCA',
          desc:'Um pergaminho vermelho que formaliza um pacto perigoso entre o usuário e um alvo. Ao ser aplicado, o alvo passa a receber 50% do dano sofrido por um aliado vinculado ao contrato, compartilhando parte dos ferimentos durante o combate durante o próximo turno.',
          skill:['Religião do ARCHIRIDION','Enganação'], bonus:[] },

        { id:'bolsa-de-comunicacao', name:'BOLSA DE COMUNICAÇÃO',
          icon:A('itens/regular-operational-gear.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Uma bolsa equipada com um rádio acoplado que permite transmitir mensagens e se comunicar à distância com outros usuários que possuam dispositivos compatíveis, concedendo +2 em Liderança enquanto carregada.',
          skill:['Ciências','Profissão'],
          bonus:[{skill:'Liderança',value:2}] },

        { id:'motor-a-gas', name:'MOTOR A GÁS',
          icon:A('itens/re-ignition-plug.png'),
          category:'UTILITARIO', level:3, effect:'MOVIMENTACAO',
          desc:'Um pequeno motor movido a gás que libera impulsos de energia, permitindo ao usuário realizar movimentos rápidos e imprevisíveis. Ao ser ativado, concede +5 de DODGE, +2 em Acrobacia e +2 em Reflexos.',
          skill:['Ciências','Profissão'], bonus:[] },

        { id:'cartao-black-gold', name:'CARTÃO BLACK GOLD',
          icon:A('itens/prestige-card.png'),
          category:'UTILITARIO', level:2, effect:'AUMENTO_DE_MOEDA',
          desc:'Um cartão bancário preto com detalhes dourados que representa uma conta de alto valor. Ao ser utilizado, concede +5 Moedas Clash ao usuário.',
          skill:['Profissão','Enganação'], bonus:[] },

        { id:'cupom-violeta', name:'CUPOM VIOLETA',
          icon:A('itens/pre-order-discount.png'),
          category:'UTILITARIO', level:1, effect:'AUMENTO_DE_MOEDA',
          desc:'Um cupom de desconto que reembolsa o mesmo valor de moedas gasto na próxima compra realizada.',
          skill:['Enganação','Profissão'], bonus:[] },

        { id:'bateria-portatil', name:'BATERIA PORTÁTIL',
          icon:A('itens/portable-battery-socket.png'),
          category:'UTILITARIO', level:2, effect:'UTILITARIO',
          desc:'Uma bateria recarregável que pode fornecer energia a dispositivos eletrônicos descarregados, permitindo manter rádios, lanternas e outros equipamentos funcionando durante a exploração.',
          skill:['Ciências','Profissão'], bonus:[] },

        { id:'placa-de-circuito', name:'PLACA DE CIRCUITO',
          icon:A('itens/pinpoint-logic-circuit.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Uma placa eletrônica composta por trilhas condutoras e componentes integrados, utilizada para manipular informações tecnológicas e interferir em sistemas eletrônicos, concedendo +2 pontos em Ciências enquanto carregada.',
          skill:['Criatividade','Profissão'],
          bonus:[{skill:'Ciências',value:2}] },

        { id:'bolsa-de-sangue', name:'BOLSA DE SANGUE',
          icon:A('itens/phlebotomy-pack.png'),
          category:'UTILITARIO', level:3, effect:'AUMENTO_DE_VIDA',
          desc:'Uma bolsa contendo sangue preservado que pode ser consumido para recuperar +25 de Vida do usuário, restaurando parte de sua vitalidade durante a exploração ou o combate.',
          skill:['Medicina','Alquimia'], bonus:[] },

        { id:'lanterna', name:'LANTERNA',
          icon:A('itens/patrolling-flashlight.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Uma lanterna resistente que ilumina áreas escuras e facilita a busca por pistas, objetos escondidos e detalhes importantes do ambiente, concedendo +2 em Investigação enquanto carregada.',
          skill:['Ciências','Percepção'],
          bonus:[{skill:'Investigação',value:2}] },

        { id:'restaurador', name:'RESTAURADOR',
          icon:A('itens/painkiller.png'),
          category:'UTILITARIO', level:3, effect:'AUMENTO_CURA_GRUPO',
          desc:'Uma cápsula que libera uma fumaça verde de propriedades anômalas. Ao ser ativada, recupera +15 de Vida de todos os membros da equipe.',
          skill:['Alquimia','Medicina'], bonus:[] },

        { id:'visao-noturna', name:'VISÃO NOTURNA',
          icon:A('itens/nightvision-goggles.png'),
          category:'UTILITARIO', level:3, effect:'POTENCIALIZAR',
          desc:'Um par de óculos de visão noturna equipado com quatro lentes verdes que permitem enxergar em ambientes escuros e identificar detalhes difíceis de perceber, concedendo +2 em Análise e +2 em Investigação enquanto carregado.',
          skill:['Percepção','Ciências'],
          bonus:[{skill:'Análise',value:2},{skill:'Investigação',value:2}] },

        { id:'prego-gigante', name:'PREGO GIGANTE',
          icon:A('itens/nagel.png'),
          category:'UTILITARIO', level:2, effect:'AUMENTO_DE_DANO_PERFURANTE',
          desc:'Um prego metálico de grandes dimensões com uma ponta extremamente afiada, capaz de causar +7 de dano perfurante ao atingir um alvo.',
          skill:['Pontaria','Profissão'], bonus:[] },

        { id:'nevoa', name:'NÉVOA',
          icon:A('itens/mental-corruption-boosting-gas.png'),
          category:'UTILITARIO', level:4, effect:'AUMENTO_CURA_GRUPO',
          desc:'Uma lata semelhante a um spray de tinta que libera um gás verde de propriedades restauradoras. Ao ser ativada, espalha uma nuvem que recupera +20 de Vida de todos os aliados, incluindo o próprio usuário.',
          skill:['Medicina','Alquimia'], bonus:[] },

        { id:'kit-de-sutura', name:'KIT DE SUTURA',
          icon:A('itens/layered-bandages.png'),
          category:'UTILITARIO', level:2, effect:'AUMENTO_DE_VIDA',
          desc:'Um conjunto médico contendo agulhas, fios cirúrgicos e materiais para fechar ferimentos, permitindo tratar lesões e recuperar +20 de Vida ao ser utilizado.',
          skill:['Medicina','Fortitude'], bonus:[] },

        { id:'doces-sortidos', name:'DOCES SORTIDOS',
          icon:A('itens/kkomi-s-mini-gift.png'),
          category:'UTILITARIO', level:1, effect:'AUMENTO_DE_VIDA',
          desc:'Um pacote com diferentes tipos de doces que recupera +10 de Vida ao ser consumido.',
          skill:['Alquimia','Paciência'], bonus:[] },

        { id:'coxa-de-frango', name:'COXA DE FRANGO',
          icon:A('itens/hot-n-juicy-drumstick.png'),
          category:'UTILITARIO', level:1, effect:'AUMENTO_DE_VIDA',
          desc:'Uma coxa de frango assada que recupera +15 de Vida ao ser consumida.',
          skill:['Sobrevivência','Alquimia'], bonus:[] },

        { id:'esfera-do-vazio', name:'ESFERA DO VAZIO',
          icon:A('itens/glyph-of-glass-shards.png'),
          category:'UTILITARIO', level:4, effect:'BUFF',
          desc:'Uma esfera anômala que distorce o espaço ao seu redor. Ao arremessá-la, o usuário se teleporta instantaneamente para a localização exata onde ela cair, podendo realizar um ataque imediatamente após o teletransporte.',
          skill:['Ocultismo','Ciências'], bonus:[] },

        { id:'kit-medico', name:'KIT MÉDICO',
          icon:A('itens/first-aid-kit.png'),
          category:'UTILITARIO', level:4, effect:'AUMENTO_CURA_GRUPO',
          desc:'Um kit médico completo, equipado com instrumentos cirúrgicos e materiais de emergência capazes de estabilizar até mesmo aqueles que já perderam a vida. Ao ser utilizado, permite reviver um aliado morto, fazendo-o retornar ao combate com +20 de Vida.',
          skill:['Medicina','Alquimia'], bonus:[] },

        { id:'vitalis', name:'VITALIS',
          icon:A('itens/enhancer-mk-4.png'),
          category:'UTILITARIO', level:3, effect:'AUMENTO_DE_VIDA',
          desc:'Uma cápsula contendo pílulas verdes de origem desconhecida, desenvolvidas para restaurar simultaneamente o corpo e a mente. Ao serem consumidas, recuperam +15 de Vida e +15 de Sanidade do usuário.',
          skill:['Medicina','Alquimia'], bonus:[] },

        { id:'colar-de-diamante', name:'COLAR DE DIAMANTE',
          icon:A('itens/coupled-oscillation.png'),
          category:'UTILITARIO', level:4, effect:'ESCUDO',
          desc:'Um colar elegante com um pingente de diamante que parece repelir impactos, criando uma proteção ao redor do usuário. Concede +30 de Escudo e bloqueia completamente o próximo efeito de STAGGER recebido',
          skill:['Profissão','Ciências'], bonus:[] },

        { id:'moeda', name:'MOEDA',
          icon:A('itens/coin.png'),
          category:'UTILITARIO', level:1, effect:'AUMENTO_DE_MOEDA',
          desc:'Uma moeda encontrada pelo caminho que pode ser adicionada ao inventário, concedendo +1 Moeda ao ser usada.',
          skill:['Profissão','Atualidades'], bonus:[] },

        { id:'luvas-flamejantes', name:'LUVAS FLAMEJANTES',
          icon:A('itens/combustion-gloves.png'),
          category:'UTILITARIO', level:3, effect:'QUEIMADURA',
          desc:'Um par de luvas envoltas por chamas anômalas que protegem completamente o usuário contra danos de Queimadura. Ao acertar um inimigo, aplicam +10 de dano de Queimadura durante 1 turno.',
          skill:['Fortitude','Ciências'], bonus:[] },

        { id:'isqueiro', name:'ISQUEIRO',
          icon:A('itens/blue-zippo-lighter.png'),
          category:'UTILITARIO', level:1, effect:'UTILITARIO',
          desc:'Um isqueiro simples que permite acender velas, fogueiras e outros objetos inflamáveis, facilitando a exploração de ambientes escuros.',
          skill:['Profissão','Sobrevivência'], bonus:[] },

        { id:'livro-esquecido', name:'LIVRO ESQUECIDO',
          icon:A('itens/black-ledger.png'),
          category:'UTILITARIO', level:1, effect:'POTENCIALIZAR',
          desc:'Um livro antigo cujas páginas contêm conhecimentos esquecidos, auxiliando o usuário a aprender e compreender novas informações, concedendo +2 em Aprendizado enquanto carregado.',
          skill:['Memória','Investigação'],
          bonus:[{skill:'Aprendizado',value:2}] },

        { id:'estaca-de-madeira', name:'ESTACA DE MADEIRA',
          icon:A('itens/bone-stake.png'),
          category:'UTILITARIO', level:1, effect:'AUMENTO_DE_DANO_PERFURANTE',
          desc:'Uma estaca simples de madeira afiada, capaz de causar +5 de dano perfurante ao atingir um alvo.',
          skill:['Sobrevivência','Armas Perfurantes'], bonus:[] },

        { id:'bussola-quebrada', name:'BÚSSOLA QUEBRADA',
          icon:A('itens/broken-compass.png'),
          category:'UTILITARIO', level:1, effect:'POTENCIALIZAR',
          desc:'Uma bússola danificada que reage à presença de ANOMALIAS, apontando na direção da anomalia mais próxima e concedendo +2 em Percepção enquanto carregada.',
          skill:['Sobrevivência','Ciências'],
          bonus:[{skill:'Percepção',value:2}] },

        { id:'cracha-de-identificacao', name:'CRACHÁ DE IDENTIFICAÇÃO',
          icon:A('itens/employee-card.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Um crachá de empregado autorizado que permite ao usuário se passar por um funcionário legítimo, facilitando a infiltração em áreas restritas e a manipulação de situações suspeitas. Concede +3 em Crime e +3 em Enganação enquanto carregado.',
          skill:['Profissão','Investigação'],
          bonus:[{skill:'Crime',value:3},{skill:'Enganação',value:3}] },

        { id:'estojo-de-escrita', name:'ESTOJO DE ESCRITA',
          icon:A('itens/endorphin-kit.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Um estojo repleto de canetas, lápis e materiais de escrita que auxiliam o usuário a registrar informações com clareza e imaginação, concedendo +4 em Criatividade enquanto carregado.',
          skill:['Profissão','Memória'],
          bonus:[{skill:'Criatividade',value:4}] },

        { id:'dupla-de-tijolos', name:'DUPLA DE TIJOLOS',
          icon:A('itens/endless-hunger.png'),
          category:'UTILITARIO', level:1, effect:'AUMENTO_DE_DANO_CONTUNDENTE',
          desc:'Dois tijolos vermelhos, pesados e resistentes, que podem ser arremessados contra um inimigo. Causam +12 de dano contundente quando utilizados juntos.',
          skill:['Pontaria','Luta'], bonus:[] },

        { id:'dispositivo-de-alimentacao', name:'DISPOSITIVO DE ALIMENTAÇÃO',
          icon:A('itens/entanglement-override-sequencer.png'),
          category:'UTILITARIO', level:1, effect:'UTILITARIO',
          desc:'Um dispositivo misterioso conectado a diversos cabos, aparentemente contendo energia armazenada, que pode ser utilizado para alimentar mecanismos e equipamentos eletrônicos que estejam sem energia.',
          skill:['Ciências','Profissão'], bonus:[] },

        { id:'chapeu-do-ilusionista', name:'CHAPÉU DO ILUSIONISTA',
          icon:A('itens/for-the-capo.png'),
          category:'UTILITARIO', level:2, effect:'POTENCIALIZAR',
          desc:'Um chapéu elegante utilizado por ilusionistas e artistas de palco, auxiliando o usuário a interpretar personagens, realizar performances convincentes e distrair espectadores, concedendo +3 em Atuação enquanto carregado.',
          skill:['Artes','Enganação'],
          bonus:[{skill:'Atuação',value:3}] },

        { id:'focinheira', name:'FOCINHEIRA',
          icon:A('itens/rusted-muzzle.png'),
          category:'UTILITARIO', level:2, effect:'NERF',
          desc:'Uma focinheira resistente que, ao ser colocada em um inimigo, limita sua capacidade de atacar, reduzindo em 20 pontos o dano causado por seus ataques durante 1 turno.',
          skill:['Adestramento','Fortitude'], bonus:[] },

        { id:'cubo-devorador', name:'CUBO DEVORADOR',
          icon:A('itens/devouring-cube.png'),
          category:'UTILITARIO', level:4, effect:'BUFF',
          desc:'Um cubo negro de origem desconhecida, pode devorar uma anomalia ou inimigo causando +30 de dano a Vida e +30 de dano a Sanidade, roubando-a e curando +30 de vida e sanidade própria.',
          skill:['Ocultismo','Determinação'], bonus:[] },

        { id:'copo-de-licor', name:'COPO DE LICOR',
          icon:A('itens/hardwood-liquor-cup.png'),
          category:'UTILITARIO', level:1, effect:'SANIDADE',
          desc:'Um copo de madeira contendo um licor de origem desconhecida que, ao ser consumido, restaura +10 de Sanidade, aliviando temporariamente o desgaste mental do usuário.',
          skill:['Alquimia','Fortitude'], bonus:[] },

        { id:'urna-dourada', name:'URNA DOURADA',
          icon:A('itens/golden-urn.png'),
          category:'UTILITARIO', level:4, effect:'AUMENTO_DE_MOEDA',
          desc:'Um vaso dourado ornamentado, aparentemente valioso e de origem desconhecida. Ao ser quebrado, libera riquezas ocultas que concedem +9 Moedas ao inventário do usuário e +5 Moedas de Clash.',
          skill:['Profissão','Atualidades'], bonus:[] },

        { id:'manual-de-combate', name:'MANUAL DE COMBATE',
          icon:A('itens/dueling-manual-book-3.png'),
          category:'UTILITARIO', level:3, effect:'POTENCIALIZAR',
          desc:'Um manual especializado em técnicas de combate corpo a corpo, contendo instruções e estratégias que aprimoram a capacidade de luta do usuário, concedendo +5 em Luta enquanto carregado.',
          skill:['Aprendizado','Memória'],
          bonus:[{skill:'Luta',value:5}] },

        { id:'manual-de-armas', name:'MANUAL DE ARMAS',
          icon:A('itens/cqc-manual.png'),
          category:'UTILITARIO', level:3, effect:'POTENCIALIZAR',
          desc:'Um manual técnico que reúne instruções de manuseio, técnicas de ataque e treinamento com diferentes armamentos, concedendo +1 em Armas Cortantes, Armas Perfurantes, Armas Contundentes e +2 em Pontaria enquanto carregado.',
          skill:['Aprendizado','Ciências'],
          bonus:[{skill:'Armas Contundentes',value:1},
                 {skill:'Armas Cortantes',value:1},
                 {skill:'Armas Perfurantes',value:1},
                 {skill:'Pontaria',value:2}] },

        { id:'corrente-de-ferro', name:'CORRENTE DE FERRO',
          icon:A('itens/butler-style-binding-arts.png'),
          category:'UTILITARIO', level:2, effect:'NERF',
          desc:'Uma corrente metálica resistente que pode ser utilizada para prender um inimigo, limitando seus movimentos e reduzindo -5 pontos de seu DODGE durante 1 turno.',
          skill:['Atletismo','Luta'], bonus:[] },

        { id:'chave-mestra', name:'CHAVE MESTRA',
          icon:A('itens/old-warehouse-s-key.png'),
          category:'UTILITARIO', level:3, effect:'POTENCIALIZAR',
          desc:'Uma chave de porta comum que, por algum motivo, parece se encaixar em fechaduras de diferentes tipos, facilitando a abertura de portas trancadas e concedendo +3 em Crime enquanto carregada.',
          skill:['Profissão','Investigação'],
          bonus:[{skill:'Crime',value:3}] },

        { id:'corrosivo', name:'CORROSIVO',
          icon:A('itens/sticky-resin.png'),
          category:'UTILITARIO', level:3, effect:'ENVENENAMENTO',
          desc:'Um pote de vidro contendo um líquido verde extraído das cavernas de Sylveris. Sua composição anômala corrói superfícies e tecidos ao entrar em contato com eles. Ao ser aplicado em um inimigo, causa +10 de dano de Envenenamento por turno durante +3 turnos.',
          skill:['Alquimia','Pontaria'], bonus:[] },

        { id:'viuva-rubra', name:'VIÚVA RUBRA',
          icon:A('itens/filial-love.png'),
          category:'UTILITARIO', level:4, effect:'ENVENENAMENTO',
          desc:'Uma aranha metálica de origem anômala, com patas afiadas capazes de perfurar a carne e liberar uma substância tóxica ao atingir o alvo. Ao ser arremessada, causa +15 de dano perfurante e aplica Envenenamento por +2 turnos, causando +9 de dano por turno.',
          skill:['Alquimia','Armas Perfurantes'], bonus:[] },

        { id:'estrela-glacial', name:'ESTRELA GLACIAL',
          icon:A('itens/lowest-star.png'),
          category:'UTILITARIO', level:4, effect:'CONGELAMENTO',
          desc:'Uma estrela cristalina que emana uma energia gélida anômala, capaz de congelar até 3 inimigos simultaneamente, mantendo-os sob o efeito de Congelamento por +1 turno.',
          skill:['Pontaria','Alquimia'], bonus:[] },

        { id:'kryph-king', name:'KRYPH KING',
          icon:A('itens/imposed-weight.png'),
          category:'UTILITARIO', level:4, effect:'RUPTURA',
          desc:'Uma coroa ancestral que concede poderes gélidos ao usuário. Ao ser ativada, congela um inimigo e aplica Ruptura por +1 turno. O próximo ataque de um aliado destrói o gelo, causando o dobro de dano.',
          skill:['Ocultismo','Ciências'], bonus:[] },

        { id:'corda-de-sobrevivencia', name:'CORDA DE SOBREVIVÊNCIA',
          icon:A('itens/unbreakable-knot.png'),
          category:'UTILITARIO', level:1, effect:'UTILITARIO',
          desc:'Uma corda resistente que pode ser utilizada para escalar superfícies, amarrar objetos ou pessoas e auxiliar na travessia de locais perigosos.',
          skill:['Sobrevivência','Atletismo'], bonus:[] }
    ];

    /* ===== GOLPES DOS PERSONAGENS: o card de cada um =====
       Aparece com o botão direito no botão de ataque (o mesmo card da LOJA).
       A chave é o name da arma em FICHA.armas; os números (dano, crítico, limiar, dodge) vêm de lá. */
    /* (SOCO = Luta + Reflexos · CHUTE = Luta + Acrobacia, para todos) */
    const GOLPES = {
        /* 1º lugar: SOCO */
        'SOCO SIMPLES': { icon: L('imagens/armas/card-soco.webp'), falha: 0, level: 1, effect: 'AUMENTO_DE_DANO_CONTUNDENTE', skill: ['Luta', 'Reflexos'],
            desc: 'Um soco direto, de punho fechado. Não é o golpe mais forte, mas é rápido e confiável.' },
        'SOCO ÁGIL': { icon: L('imagens/armas/card-soco.webp'), falha: 0, level: 1, effect: 'AUMENTO_DE_DANO_CONTUNDENTE', skill: ['Luta', 'Reflexos'],
            desc: 'O soco veloz de Kaio, feito para responder ao inimigo no mesmo instante. No contra-ataque, causa +5 de dano extra.' },
        'PORRADA': { icon: L('imagens/armas/card-soco.webp'), falha: 0, level: 2, effect: 'ESCUDO', skill: ['Luta', 'Reflexos'],
            desc: 'Um golpe bruto de Chiharu, com todo o peso do corpo. Quando crítico, Chiharu recebe +5 de Escudo.' },
        'BASTIÃO': { icon: L('imagens/armas/card-bastiao.webp'), falha: 8, level: 3, effect: 'ESCUDO', skill: ['Armas Contundentes', 'Fortitude'],
            desc: 'O guarda-chuva fechado de Edgar, pesado como um porrete. Quando crítico, Edgar recebe +2 de Escudo. Maldição: perde 5 de Vida quando entra em Stagger.' },
        /* 2º lugar: CHUTE */
        'CHUTE BASICO': { icon: L('imagens/armas/card-chute.webp'), falha: 12, level: 1, effect: 'AUMENTO_DE_DANO_CONTUNDENTE', skill: ['Luta', 'Acrobacia'],
            desc: 'Um chute com a sola da bota. Bate mais forte que o soco, mas é mais fácil de errar.' },
        'BICUDA': { icon: L('imagens/armas/card-chute.webp'), falha: 12, level: 2, effect: 'REFORCO_ELEMENTOS', skill: ['Luta', 'Acrobacia'],
            desc: 'O chute de bico de Chiharu, dado com raiva. Quando crítico, Chiharu recebe +1 ponto de Wrath.' },
        'PARABELLUM': { icon: L('imagens/armas/card-parabellum.webp'), falha: 10, level: 3, effect: 'SANGRAMENTO', skill: ['Pontaria', 'Determinação'],
            desc: 'A arma de fogo escondida no guarda-chuva de Edgar. Causa +8 de Sangramento se o alvo estiver com 30 de Vida. Maldição: o recuo tira 5 de Vida de Edgar a cada disparo.' }
    };

    /* ===== PONTOS DOS TESTES que mexem no jogo (pontos da tabela + bônus dos itens) =====
         DANO      a arma ou o golpe que tem a perícia no card soma os pontos dela no dano (e no crítico)
         DODGE     soma na % de desvio de qualquer arma
         CURA      soma na Vida que os itens recuperam (em si, no grupo e no Kit Médico) */
    const INFLUENCIA = {
        DANO: ['Luta', 'Armas Cortantes', 'Armas Contundentes', 'Armas Perfurantes'],
        DODGE: 'Reflexos',
        CURA: 'Medicina'
    };
    /* ===== LOJA: preço em MOEDAS (as da bolsa, máx. 30) =====
       Pelo nível do item (1 · 2 · 3 · 4). POR_ITEM: preço próprio.
       Quem devolve moedas ao usar custa MAIS do que devolve (senão vira moeda infinita). */
    const PRECOS = {
        ARMA:       [6, 9, 15, 21],
        UTILITARIO: [3, 6, 9, 12],
        POR_ITEM: { 'cupom-violeta': 9, 'cartao-black-gold': 8, 'fortuna': 15, 'urna-dourada': 20 }
    };
    /* ===== SEÇÕES DA LOJA (as gavetas do Relicário) =====
       icone = o item que representa a seção. Cada relíquia fica em UMA seção.
       As armas entram sozinhas, pelo tipoDaArma: com EFEITO (Sangramento, Tremor…) = ESPECIAIS (null); as outras, pelo tipo em ARMAS.
       Relíquia nova: pôr o id aqui (fora da lista ela só aparece na pesquisa). */
    const LOJAS = [
        { nome: 'CORTE',       icone: 'guilhotina',         categoria: 'ARMA', tipo: 'CORTE',       itens: [] },
        { nome: 'PERFURAÇÃO',  icone: 'equalizador',        categoria: 'ARMA', tipo: 'PERFURACAO',  itens: [] },
        { nome: 'CONTUNDENTE', icone: 'punho-de-pedra',     categoria: 'ARMA', tipo: 'CONTUNDENTE', itens: [] },
        { nome: 'ESPECIAIS',   icone: 'manopla-do-destino', categoria: 'ARMA', tipo: null,          itens: [] },
        { nome: 'CURA', icone: 'kit-medico', itens: ['doces-sortidos', 'coxa-de-frango', 'kit-de-sutura', 'bolsa-de-sangue', 'vitalis',
            'restaurador', 'nevoa', 'kit-medico', 'copo-de-licor', 'vinho-de-reserva'] },
        { nome: 'COMBATE', icone: 'luvas-flamejantes', itens: ['estaca-de-madeira', 'dupla-de-tijolos', 'prego-gigante', 'rocha-do-sapo', 'barril-bambo',
            'focinheira', 'corrente-de-ferro', 'formiga-rubi', 'ponta-de-arpao', 'corrosivo', 'luvas-flamejantes', 'incendiario', 'viuva-rubra',
            'estrela-glacial', 'kryph-king'] },
        { nome: 'DEFESA', icone: 'elmo-santino', itens: ['botas-espinhadas', 'companheiro-de-pelucia', 'globo-de-cosmus', 'motor-a-gas', 'elmo-santino',
            'colar-de-diamante', 'medalha-de-archie'] },
        { nome: 'MÍSTICA', icone: 'boneco-voodoo', itens: ['olhar-fixo', 'boneco-voodoo', 'frasco-do-ossario', 'virtude-de-kadrax', 'virtude-de-krypos',
            'virtude-de-sylveris', 'contrato-de-sangue', 'esfera-do-vazio', 'cubo-devorador'] },
        { nome: 'CONHECIMENTO', icone: 'livro-do-corpo-humano', itens: ['livro-esquecido', 'pasta-de-documentos', 'livro-do-corpo-humano', 'estojo-de-escrita',
            'cracha-de-identificacao', 'chapeu-do-ilusionista', 'manual-de-combate', 'manual-de-armas'] },
        { nome: 'EXPLORAÇÃO', icone: 'lamparina', itens: ['kit-reparo', 'pilha-de-pedras', 'chama-serena', 'isqueiro', 'bussola-quebrada',
            'corda-de-sobrevivencia', 'dispositivo-de-alimentacao', 'lamparina', 'lanterna', 'bateria-portatil', 'bolsa-de-comunicacao',
            'placa-de-circuito', 'visao-noturna', 'chave-mestra'] },
        { nome: 'RIQUEZAS', icone: 'urna-dourada', itens: ['moeda', 'cupom-violeta', 'cartao-black-gold', 'fortuna', 'urna-dourada'] }
    ];
    const precoDe = (item) => PRECOS.POR_ITEM[item.id] || PRECOS[item.category][(item.level || 1) - 1];

    /* chance (%) de um utilitário que dá dano sair CRÍTICO (dano + bonusCritico) */
    const CHANCE_CRITICO_ITEM = 10;

    /* ===== O QUE CADA ITEM FAZ DE VERDADE =====
       A descrição (desc) é só o texto; quem vale no jogo é esta tabela. Mudou o número na descrição, mude aqui também.
       ARMA equipada (slot grande 1 → arma 1 · slot 2 → arma 2):
         (dano, crítico, limiar e dodge estão em ARMAS, logo abaixo)
         acerto   aviso que sobe na mesa em todo ataque · critico: aviso só no crítico
         criticoVida  vida que o usuário recupera no crítico
       UTILITÁRIO usado (botão direito → SIM; sai do inventário):
         vida · sanidade · escudo · moedas (as da bolsa, máx. 30) · lunacy   → no próprio usuário
         aliados  o mesmo, nas outras fichas abertas · reviver: vida do aliado morto que volta
         dano     dano do arremesso, mostrado como um ataque · bonusCritico: a mais quando sai crítico
         porTurno · turnos   dano por turno (entra no {d} do aviso) · bonusCritico: igual ao de cima
         noCard   dano que não é arremesso, só para mostrar no card: { dano ou critico, turnos }
         aviso    efeito no inimigo ou na cena: sobe escrito na mesa e o mestre aplica
         bloqueiaStagger  quantos staggers a proteção segura
       UTILITÁRIO que vale só por estar no inventário → carregado: { semStagger, sanidadePelaMetade, acerto, critico }
       (os bônus de perícia "enquanto carregado" são o campo bonus do próprio item) */
    const EFEITOS = {
        'martelo-voraz':        { critico: 'TREMOR' },
        'sylver-bite':          { acerto: 'ENVENENAMENTO +5 · 1 TURNO' },
        'parasol':              { critico: 'AFUNDAMENTO' },
        'estaca-tres-cabecas':  { critico: '-5 DE SANIDADE' },
        'devocao':              { critico: 'SANGRAMENTO +5 · 1 TURNO', criticoVida: 5 },
        'colosso':              { critico: 'TREMOR' },
        'impacto-glacial':      { critico: 'CONGELAMENTO' },
        'incandescente':        { critico: 'QUEIMADURA +5 · 1 TURNO' },
        'steampunk':            { critico: 'POISE · 1 TURNO' },
        'carnificina':          { critico: 'SANGRAMENTO · 1 TURNO' },


        'doces-sortidos':       { vida: 10 },
        'coxa-de-frango':       { vida: 15 },
        'kit-de-sutura':        { vida: 20 },
        'bolsa-de-sangue':      { vida: 25 },
        'vitalis':              { vida: 15, sanidade: 15 },
        'copo-de-licor':        { sanidade: 10 },
        'vinho-de-reserva':     { sanidade: 20 },
        'boneco-voodoo':        { sanidade: 15, aviso: 'INIMIGO -15 DE SANIDADE' },
        'elmo-santino':         { escudo: 25 },
        'botas-espinhadas':     { escudo: 15, noCard: { dano: 5 } },
        'colar-de-diamante':    { escudo: 30, bloqueiaStagger: 1 },
        'restaurador':          { vida: 15, aliados: { vida: 15 } },
        'nevoa':                { vida: 20, aliados: { vida: 20 } },
        'globo-de-cosmus':      { escudo: 15, aliados: { escudo: 15 } },
        'kit-medico':           { reviver: 20 },
        'cartao-black-gold':    { moedas: 5 },
        'cupom-violeta':        { carregado: { reembolso: true } },      // a próxima compra na LOJA volta em moedas e ele é gasto
        'moeda':                { lunacy: 1 },
        'fortuna':              { lunacy: 5, moedas: 5 },
        'urna-dourada':         { lunacy: 9, moedas: 5 },

        'prego-gigante':        { dano: 7, bonusCritico: 3 },
        'estaca-de-madeira':    { dano: 5, bonusCritico: 3 },
        'dupla-de-tijolos':     { dano: 12, bonusCritico: 5 },
        'ponta-de-arpao':       { dano: 15, bonusCritico: 6 },
        'formiga-rubi':         { dano: 10, bonusCritico: 4, aviso: 'SANGRAMENTO +7 · 2 TURNOS' },
        'viuva-rubra':          { dano: 15, bonusCritico: 6, aviso: 'ENVENENAMENTO +9 · 2 TURNOS' },
        'cubo-devorador':       { dano: 30, bonusCritico: 10, vida: 30, sanidade: 30, aviso: 'INIMIGO -30 DE SANIDADE' },
        'rocha-do-sapo':        { porTurno: 7, turnos: 2, bonusCritico: 3, aviso: 'ENVENENAMENTO +{d} · 2 TURNOS' },
        'corrosivo':            { porTurno: 10, turnos: 3, bonusCritico: 4, aviso: 'ENVENENAMENTO +{d} · 3 TURNOS' },
        'incendiario':          { porTurno: 15, turnos: 1, bonusCritico: 5, aviso: 'QUEIMADURA +{d} · 1 TURNO' },
        'estrela-glacial':      { aviso: 'CONGELAMENTO · 1 TURNO' },
        'kryph-king':           { aviso: 'CONGELAMENTO E RUPTURA · 1 TURNO' },
        'barril-bambo':         { aviso: 'TREMOR' },
        'focinheira':           { aviso: 'INIMIGO -20 DE DANO · 1 TURNO' },
        'corrente-de-ferro':    { aviso: 'INIMIGO -5 DE DODGE · 1 TURNO' },
        'contrato-de-sangue':   { aviso: 'CONTRATO DE SANGUE · 1 TURNO' },
        'esfera-do-vazio':      { aviso: 'TELETRANSPORTE' },
        'motor-a-gas':          { aviso: '+5 DODGE · +2 ACROBACIA · +2 REFLEXOS' },
        'frasco-do-ossario':    { aviso: '+3 PONTOS DE UM ELEMENTO' },

        'medalha-de-archie':      { carregado: { semStagger: true } },
        'companheiro-de-pelucia': { carregado: { sanidadePelaMetade: true } },
        'luvas-flamejantes':      { carregado: { acerto: 'QUEIMADURA +10 · 1 TURNO' }, noCard: { dano: 10, turnos: 1 } },
        'virtude-de-kadrax':      { carregado: { critico: 'QUEIMADURA +20 · 1 TURNO' }, noCard: { critico: 20, turnos: 1 } },
        'virtude-de-krypos':      { carregado: { critico: 'CONGELAMENTO · 1 TURNO' } },
        'virtude-de-sylveris':    { carregado: { critico: 'ENVENENAMENTO +20 · 1 TURNO' }, noCard: { critico: 20, turnos: 1 } }
    };

    /* ===== JOGADORES DA SESSÃO =====
       Quem senta na mesa. 'peca' = id da peça no tabuleiro (GRID.ALIADOS).
       vidaMax/sanidadeMax/moedas/arma = os da ficha de cada um (valem na mesa
       enquanto a ficha dele não está aberta; com ela aberta, chegam por ela).
       pagina = a ficha (mesa/<pagina>) aberta pela escolha dos personagens. */
    const JOGADORES = [
        { slug: 'kaio-thauan',        peca: 'kaio',    pagina: 'kaio-thauan.html',        nome: 'KAIO THAUAN',        curto: 'KAIO',    retrato: A('personagens/kaio-thauan/kaio-square.png'),               vidaMax: 140, sanidadeMax: 80,  moedas: 7, arma: IMG.ARMAS.SOCO },
        { slug: 'edward-elias',       peca: 'edward',  pagina: 'edward-elias.html',       nome: 'EDWARD ELIAS',       curto: 'EDWARD',  retrato: A('personagens/edward-elias/edward-square.png'),            vidaMax: 110, sanidadeMax: 120, moedas: 6, arma: IMG.ARMAS.SOCO },
        { slug: 'chiharu-doragon',    peca: 'chiharu', pagina: 'chiharu-doragon.html',    nome: 'CHIHARU DORAGON',    curto: 'CHIHARU', retrato: A('personagens/chiharu-doragon/chiharu-square.png'),        vidaMax: 125, sanidadeMax: 130, moedas: 5, arma: IMG.ARMAS.SOCO },
        { slug: 'edgar-vane',         peca: 'edgar',   pagina: 'edgar-vane.html',         nome: 'EDGAR VANE',         curto: 'EDGAR',   retrato: A('personagens/edgar-vane/edgar-square.png'),               vidaMax: 85,  sanidadeMax: 110, moedas: 9, arma: IMG.ARMAS.BASE, armaTipo: IMG.DANO.CONTUNDENTE },
        { slug: 'kallias-kristallos', peca: 'kallias', pagina: 'kallias-kristallos.html', nome: 'KALLIAS KRISTALLOS', curto: 'KALLIAS', retrato: A('personagens/kallias-kristallos/kallias-square.png'),   vidaMax: 100, sanidadeMax: 100, moedas: 8, arma: IMG.ARMAS.SOCO }
    ];

    /* ===== ARMAS: os números de cada uma =====
       A arma do inventário SUBSTITUI o golpe do personagem: slot 1 → no lugar do SOCO · slot 2 → no lugar do CHUTE.
         dano     o dado vai de 1 até aqui            limiar  do limiar até o dano = CRÍTICO
         critico  bônus do crítico (dano + critico)   dodge   % de chance do desvio perfeito (e o maior valor do dado de desvio)
         tipo     CORTE · PERFURACAO · CONTUNDENTE (null = qualquer tipo)
         falha    % de chance de ERRAR, em qualquer um dos dois slots (só o SOCO nunca erra: GOLPES)
       Arma pesada → mais dano, menos dodge e mais falha. */
    const ARMAS = {
        /* nível 1 */
        'sylver-bite':          { dano: 20, critico: 4,  limiar: 19, dodge: 12, falha: 6,  tipo: 'PERFURACAO' },
        'bengala':              { dano: 22, critico: 5,  limiar: 21, dodge: 13, falha: 5,  tipo: 'CONTUNDENTE' },
        'estilete-enferrujado': { dano: 21, critico: 9,  limiar: 19, dodge: 14, falha: 4,  tipo: 'CORTE' },
        'guarda-gasta':         { dano: 23, critico: 6,  limiar: 22, dodge: 12, falha: 6,  tipo: 'CONTUNDENTE' },
        'estilhaco':            { dano: 24, critico: 7,  limiar: 23, dodge: 11, falha: 7,  tipo: 'CORTE' },
        'ferrugem':             { dano: 26, critico: 5,  limiar: 25, dodge: 8,  falha: 10, tipo: 'CONTUNDENTE' },
        /* nível 2 */
        'parasol':              { dano: 27, critico: 6,  limiar: 25, dodge: 13, falha: 5,  tipo: 'PERFURACAO' },
        'ponto-vital':          { dano: 26, critico: 11, limiar: 23, dodge: 14, falha: 4,  tipo: 'PERFURACAO' },
        'estaca-tres-cabecas':  { dano: 29, critico: 7,  limiar: 28, dodge: 11, falha: 7,  tipo: 'PERFURACAO' },
        'corte-violeta':        { dano: 30, critico: 7,  limiar: 28, dodge: 10, falha: 8,  tipo: 'CORTE' },
        'corta-ossos':          { dano: 31, critico: 7,  limiar: 30, dodge: 9,  falha: 9,  tipo: 'CORTE' },
        'chumbo':               { dano: 32, critico: 10, limiar: 31, dodge: 8,  falha: 10, tipo: 'PERFURACAO' },
        /* nível 3 */
        'devocao':              { dano: 33, critico: 8,  limiar: 31, dodge: 11, falha: 7,  tipo: 'PERFURACAO' },
        'carnificina':          { dano: 34, critico: 9,  limiar: 32, dodge: 10, falha: 8,  tipo: 'CORTE' },
        'manopla-do-destino':   { dano: 35, critico: 8,  limiar: 33, dodge: 9,  falha: 9,  tipo: null },
        'punho-de-pedra':       { dano: 37, critico: 8,  limiar: 36, dodge: 7,  falha: 11, tipo: 'CONTUNDENTE' },
        'martelo-voraz':        { dano: 38, critico: 9,  limiar: 37, dodge: 6,  falha: 12, tipo: 'CONTUNDENTE' },
        'guilhotina':           { dano: 40, critico: 12, limiar: 39, dodge: 5,  falha: 13, tipo: 'CORTE' },
        /* nível 4 */
        'impacto-glacial':      { dano: 41, critico: 10, limiar: 39, dodge: 11, falha: 7,  tipo: 'PERFURACAO' },
        'incandescente':        { dano: 42, critico: 9,  limiar: 40, dodge: 10, falha: 8,  tipo: 'CORTE' },
        'equalizador':          { dano: 42, critico: 15, limiar: 40, dodge: 8,  falha: 10, tipo: 'PERFURACAO' },
        'interminavel':         { dano: 43, critico: 10, limiar: 41, dodge: 9,  falha: 9,  tipo: 'CORTE' },
        'steampunk':            { dano: 46, critico: 12, limiar: 45, dodge: 6,  falha: 12, tipo: null },
        'colosso':              { dano: 48, critico: 12, limiar: 47, dodge: 4,  falha: 14, tipo: 'CONTUNDENTE' }
    };

    /* TIPO DA ARMA (seção da loja e ícone do botão de ATAQUE):
         com efeito próprio (campo effect do item: SANGRAMENTO, TREMOR…) = ESPECIAL → tipo null e o ícone é o do efeito;
         sem efeito (effect AUMENTO_DE_DANO_CORTANTE / PERFURANTE / CONTUNDENTE) → o tipo de ARMAS e o ícone do dano. */
    const tipoDaArma = (id) => {
        const it = ITEMS_CATALOG.find(i => i.id === id);
        return it && /^AUMENTO_DE_DANO_/.test(it.effect || '') && ARMAS[id] ? ARMAS[id].tipo : null;
    };
    const iconeDaArma = (id) => {
        if (!ARMAS[id]) return null;
        const it = ITEMS_CATALOG.find(i => i.id === id);
        return IMG.DANO[tipoDaArma(id)] || (it && ASSETS.EFFECT[it.effect]) || null;
    };

    return { tipoDaArma, iconeDaArma, SUPA, A, IMG, SONS, ASSETS, SINS, SKILLS, DICE, ITEMS_CATALOG, ARMAS, GOLPES, INFLUENCIA, PRECOS, precoDe, LOJAS, CHANCE_CRITICO_ITEM, EFEITOS, GRID, JOGADORES };
})();
