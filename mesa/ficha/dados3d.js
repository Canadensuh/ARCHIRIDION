/* =======================================================================
   DADOS 3D + MOEDA 3D — jogados NA MESA (Three.js)
   DADOS D4 · D6 · D12 · D20
   - a malha é a do dices.fbx (low-poly; os chanfros vêm do normal map),
     extraída e embutida aqui embaixo (MALHAS), com as UVs originais
   - texturas da pasta Claude > Dados (mesa/dados3d/2_*.webp):
       2_BaseColor → cor (os números já vêm desenhados no atlas)
       2_Normal    → relevo (chanfros e números gravados)
       2_Roughness → brilho/fosco
       2_Height    → sombra dentro dos números gravados (aoMap)
   - o dado SAI DO ÍCONE, voa, bate na mesa (SFX), quica, rola e para no
     centro da mesa com a face sorteada para cima (no D4 vale a ponta de cima)
   - crítico (valor máximo): o dado acende em vermelho (sem som nem ícone)
   CLASH COIN
   - a moeda sai do botão girando, bate na mesa, quica e fica bambeando
     até deitar com a face sorteada para cima (cara, coroa, golden, broken)
   - broken: as rachaduras transparentes do PNG atravessam a moeda
   - golden: halo amarelo em volta (atrás da moeda), pulsa ao revelar
   - aoRevelar(): quando ela para de girar e o resultado fica à vista
   - o novo (dado ou moeda) tira o que estava na mesa; fica alguns segundos e some
   API: window.Dados3D = { pronto(), jogar(tipo, valor, opcoes),
                           moedaPronta(), moeda(resultado, opcoes), limpar() }
     opcoes: { origem: {x,y} | null  (px do palco; null = cai do alto),
               centro: {x,y}          (px do palco onde para),
               critico, aoBater(), aoRevelar() (só moeda), aoPousar() }
   ======================================================================= */
(function () {
    'use strict';

    const PASTA = 'dados3d/';
    const VERSAO = '?v=3';              // troque quando trocar uma textura (fura o cache)
    const TEXTURAS = {
        cor: '2_BaseColor.webp', normal: '2_Normal.webp',
        rugosidade: '2_Roughness.webp', altura: '2_Height.webp'
    };

    /* Malhas do dices.fbx: v = vértices (x,y,z), uv = coordenadas do atlas,
       f = faces (índices dos vértices), fu = UV de cada canto das faces */
    const MALHAS = {"D4":{"v":[-0.95528,0.1998,-0.21802,0.2613,-0.8716,-0.41476,0.11065,-0.05656,0.99225,0.58332,0.72837,-0.35947],"uv":[0.32528,0.00069,0.16229,0.03044,0.16367,0.09399,0.00069,0.12374,0.32528,0.18729,0.32528,0.18867,0.16229,0.21705,0.16229,0.24214,0.16367,0.28198,0.00069,0.33544,0.32528,0.37528,0.16229,0.42874],"f":[[0,1,2],[0,2,3],[0,3,1],[1,3,2]],"fu":[[3,1,6],[0,4,2],[9,7,11],[10,8,5]]},"D6":{"v":[-0.63064,-0.63064,-0.63064,-0.63064,-0.63064,0.63064,-0.63064,0.63064,-0.63064,-0.63064,0.63064,0.63064,0.63064,-0.63064,-0.63064,0.63064,-0.63064,0.63064,0.63064,0.63064,-0.63064,0.63064,0.63064,0.63064],"uv":[0.73336,0.00069,0.58923,0.00069,0.73336,0.14482,0.58923,0.14482,0.73449,0.1462,0.59036,0.1462,0.73449,0.29033,0.59036,0.29033,0.31039,0.44619,0.45452,0.44619,0.46863,0.45467,0.61276,0.45467,0.00069,0.52351,0.14482,0.52351,0.1462,0.52351,0.29033,0.52351,0.31039,0.59032,0.45452,0.59032,0.46863,0.5988,0.61276,0.5988,0.00069,0.66763,0.14482,0.66763,0.1462,0.66763,0.29033,0.66763],"f":[[0,1,3,2],[2,3,7,6],[6,7,5,4],[4,5,1,0],[2,6,4,0],[7,3,1,5]],"fu":[[0,2,3,1],[8,9,17,16],[13,21,20,12],[15,23,22,14],[5,4,6,7],[18,10,11,19]]},"D12":{"v":[0.49129,-0.59408,0.12551,0.53375,-0.02129,-0.56983,-0.39955,-0.67108,0.00768,-0.35709,-0.09829,-0.68766,0.35709,0.09829,0.68766,0.39955,0.67108,-0.00768,-0.53375,0.02129,0.56983,-0.49129,0.59408,-0.12551,0.76217,-0.15166,-0.07839,0.67923,0.27625,0.26904,-0.67923,-0.27625,-0.26904,-0.76217,0.15166,0.07839,0.09545,-0.73714,-0.23992,0.12169,-0.38314,-0.66966,-0.12169,0.38314,0.66966,-0.09545,0.73714,0.23992,0.24093,-0.43961,0.59896,-0.30963,-0.48719,0.52613,0.30963,0.48719,-0.52613,-0.24093,0.4396,-0.59896],"uv":[0.80733,0.01304,0.74204,0.03425,0.84768,0.06858,0.74204,0.1029,0.80733,0.12412,0.78067,0.14426,0.84596,0.16548,0.74032,0.1998,0.84596,0.23413,0.78067,0.25534,0.85283,0.2917,0.78754,0.31292,0.89318,0.34724,0.78754,0.38157,0.85283,0.40278,0.78604,0.58017,0.72075,0.60138,0.8264,0.63571,0.72075,0.67003,0.78604,0.69125,0.76111,0.69262,0.8264,0.71384,0.72075,0.74816,0.50097,0.75262,0.37823,0.76385,0.66331,0.76962,0.56626,0.77383,0.8264,0.78249,0.44352,0.78506,0.59802,0.79084,0.76111,0.8037,0.46062,0.80816,0.77402,0.81922,0.33788,0.81939,0.27488,0.8228,0.70366,0.82516,0.70873,0.84044,0.56626,0.84248,0.34017,0.84401,0.44352,0.85371,0.59802,0.85949,0.50097,0.8637,0.81437,0.87476,0.37823,0.87493,0.05023,0.87726,0.23453,0.87834,0.17069,0.87938,0.66331,0.8807,0.11552,0.89847,0.23598,0.90059,0.70873,0.90909,0.34017,0.91266,0.77402,0.9303,0.00988,0.9328,0.27488,0.93388,0.13034,0.93492,0.11552,0.96712,0.23598,0.96924,0.05023,0.98833,0.17069,0.99046],"f":[[0,8,9,4,16],[0,12,13,1,8],[0,16,17,2,12],[8,1,18,5,9],[12,2,10,3,13],[16,4,14,6,17],[9,5,15,14,4],[6,11,10,2,17],[3,19,18,1,13],[7,15,5,18,19],[7,11,6,14,15],[7,19,3,10,11]],"fu":[[56,58,53,44,48],[37,41,31,23,26],[10,12,14,13,11],[32,42,52,50,36],[30,22,20,21,27],[0,2,4,3,1],[15,17,19,18,16],[33,24,28,39,43],[47,40,29,25,35],[55,46,49,57,59],[7,5,6,8,9],[45,34,38,51,54]]},"D20":{"v":[0.48832,0.20181,0.62433,-0.72274,-0.33073,0.193,0.72274,0.33073,-0.193,-0.48832,-0.20181,-0.62433,0.65963,-0.46971,0.1151,0.08885,0.79884,0.15148,-0.08885,-0.79884,-0.15148,-0.65963,0.46971,-0.1151,-0.01327,-0.49629,0.65,0.36603,-0.28771,-0.67248,-0.36603,0.28771,0.67248,0.01327,0.49629,-0.65],"uv":[0.99931,0.00069,0.85916,0.03212,0.91729,0.04804,0.94118,0.07948,0.99931,0.09539,0.94209,0.10738,0.85916,0.12683,0.86007,0.15473,0.94209,0.20208,0.96684,0.21124,0.88482,0.25859,0.90729,0.29948,0.96684,0.30595,0.98931,0.34684,0.90729,0.39419,0.91148,0.40375,0.99349,0.4511,0.86345,0.48791,0.91148,0.49846,0.94546,0.53527,0.90979,0.58017,0.91117,0.58017,0.86345,0.58262,0.51335,0.62374,0.82777,0.62752,0.99318,0.62752,0.59536,0.67109,0.90979,0.67487,0.91117,0.67487,0.90979,0.67625,0.99318,0.67625,0.51335,0.71844,0.82777,0.7236,0.91117,0.7236,0.90979,0.77096,0.99318,0.77096,0.91117,0.77233,0.82777,0.77233,0.99318,0.81969,0.90979,0.81969,0.91117,0.86704,0.82777,0.86704,0.99318,0.86842,0.51183,0.87632,0.49843,0.87774,0.61641,0.89126,0.8907,0.89199,0.40655,0.894,0.91117,0.91577,0.59385,0.92368,0.41641,0.92509,0.69843,0.93861,0.80869,0.93934,0.32453,0.94136,0.99318,0.96312,0.51183,0.97103,0.49843,0.97244,0.61641,0.98596,0.8907,0.9867,0.40655,0.98871],"f":[[0,8,4],[0,5,10],[2,4,9],[2,11,5],[1,6,8],[1,10,7],[3,9,6],[3,7,11],[0,10,8],[1,8,10],[2,9,11],[3,11,9],[4,2,0],[5,0,2],[6,1,3],[7,3,1],[8,6,4],[9,4,6],[10,5,7],[11,7,5]],"fu":[[30,35,33],[19,22,17],[42,54,48],[6,1,3],[43,49,55],[32,29,34],[36,38,40],[52,46,58],[10,9,12],[20,27,24],[51,57,45],[11,13,14],[59,53,47],[16,18,15],[25,28,21],[56,50,44],[41,37,39],[5,8,7],[0,4,2],[31,23,26]]}};

    /* Número de cada face (na ordem de MALHAS[tipo].f), lido do atlas e
       conferido pelas faces opostas (D6 soma 7, D12 soma 13, D20 soma 21).
       No D4 o número vale por VÉRTICE (o de cima). */
    const VALORES = {
        D4:  [1, 4, 3, 2],
        D6:  [4, 1, 3, 6, 5, 2],
        D12: [8, 2, 7, 4, 10, 12, 3, 9, 1, 6, 11, 5],
        D20: [14, 11, 16, 19, 2, 5, 10, 7, 4, 18, 3, 17, 6, 9, 12, 15, 20, 8, 13, 1]
    };
    /* Tamanho de cada dado (px na mesa): parado, fica ~120 px como o ícone */
    const MESA = (window.Palco && window.Palco.mesa) || 1;   // a mesa encolheu? os dados e a moeda também (ESCALA_MESA, ficha.js)
    const ESCALA = { D4: 70 * MESA, D6: 64 * MESA, D12: 78 * MESA, D20: 75 * MESA };

    const W = 1920, H = 1080;           // o palco
    const FICA_MS = 7000, SOME_MS = 600;

    /* tempos do DADO (ms) */
    const DADO = { fica: 5000, altura: 150, arco: 240, dur: 1500, bate: 560, quiques: [[560, 820, 80], [820, 980, 24]], escala0: 0.86 };
    /* tempos da MOEDA (ms): o giro termina quando acaba o quique; depois bambeia até deitar */
    const MOEDA = { fica: 7000, altura: 120, arco: 320, dur: 1900, bate: 620, quiques: [[620, 820, 46]], giroFim: 820, revela: 820,
                    tamanho: 227 * MESA, espessura: 12 * MESA, camadas: 8, bambo: 0.3, escala0: 0.8 };
    const HALO = 265 * MESA;                   // tamanho do halo da golden (px) — colado na moeda
    const LUZ_CHAO = 225 * MESA;               // tamanho da luz dourada na mesa, embaixo da golden (px)
    const VERSO = { cara: 'coroa', coroa: 'cara', golden: 'cara', broken: 'coroa' };

    let THREE = null, renderer, cena, camera, raycaster, materialBase, UP, paiTela;
    const formas = {};                  // tipo → { geo, cima[], repouso, raio }
    let texMoeda = null, geoMoeda = null;
    let ok = false, okMoeda = false, carregando = null;
    let ativo = null;                   // o dado/moeda que está na mesa agora
    let saindo = [];                    // sumindo
    let rodando = false;

    /* ------------------------------------------------------------------ */
    function iniciar() {
        if (carregando) return carregando;
        carregando = (async function () {
            paiTela = document.getElementById('cena') || document.getElementById('palco');
            if (!paiTela) throw new Error('sem palco');
            THREE = await import('three');
            UP = new THREE.Vector3(0, 1, 0);

            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.1;
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.setClearColor(0x000000, 0);
            ajustarResolucao();
            const tela = renderer.domElement;
            tela.className = 'dados3d-tela';
            Object.assign(tela.style, {
                position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px',
                pointerEvents: 'none', zIndex: '4'
            });
            paiTela.appendChild(tela);

            cena = new THREE.Scene();
            /* câmera quase de cima, um pouco inclinada; 1 unidade ≈ 1 px na mesa */
            camera = new THREE.PerspectiveCamera(28, W / H, 10, 6000);
            const DIST = 2170, INCL = THREE.MathUtils.degToRad(14);
            camera.position.set(0, DIST * Math.cos(INCL), DIST * Math.sin(INCL));
            camera.lookAt(0, 0, 0);
            camera.updateMatrixWorld();          // o raycast usa a matriz antes do 1º render
            raycaster = new THREE.Raycaster();

            /* luz quente de lampião + preenchimento */
            cena.add(new THREE.HemisphereLight(0xfff2e0, 0x3a2412, 1.25));
            const sol = new THREE.DirectionalLight(0xfff0d8, 2.4);
            sol.position.set(-520, 1500, 620);
            sol.castShadow = true;
            sol.shadow.mapSize.set(2048, 2048);
            Object.assign(sol.shadow.camera, { left: -1150, right: 1150, top: 750, bottom: -750, near: 200, far: 4000 });
            sol.shadow.bias = -0.0004;
            sol.shadow.normalBias = 1.2;
            sol.shadow.radius = 5;
            cena.add(sol);
            const recorte = new THREE.DirectionalLight(0xffb36b, 0.7);
            recorte.position.set(700, 600, -500);
            cena.add(recorte);

            /* a mesa: invisível, só recebe a sombra */
            const chao = new THREE.Mesh(new THREE.PlaneGeometry(5000, 3500), new THREE.ShadowMaterial({ opacity: 0.5, depthWrite: false }));
            chao.rotation.x = -Math.PI / 2;
            chao.receiveShadow = true;
            cena.add(chao);

            const loader = new THREE.TextureLoader();
            const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

            /* moeda: as 4 faces do Clash Coin (carregam em paralelo com os dados) */
            const CL = window.CATALOGO && CATALOGO.IMG && CATALOGO.IMG.CLASH;
            if (CL) {
                const nomes = { cara: CL.CARA, coroa: CL.COROA, golden: CL.GOLDEN, broken: CL.BROKEN };
                Promise.all(Object.entries(nomes).map(([k, url]) => loader.loadAsync(url).then(t => {
                    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return [k, t];
                }))).then(lista => {
                    texMoeda = Object.fromEntries(lista);
                    geoMoeda = new THREE.PlaneGeometry(MOEDA.tamanho, MOEDA.tamanho);
                    okMoeda = true;
                }).catch(err => console.warn('[Dados3D] moeda 3D não carregou, fica a 2D:', err));
            }

            /* dados */
            const [cor, normal, rugosidade, altura] = await Promise.all(
                ['cor', 'normal', 'rugosidade', 'altura'].map(k => loader.loadAsync(PASTA + TEXTURAS[k] + VERSAO)));
            cor.colorSpace = THREE.SRGBColorSpace;
            [cor, normal, rugosidade, altura].forEach(t => { t.anisotropy = aniso; });
            materialBase = new THREE.MeshStandardMaterial({
                map: cor, normalMap: normal, roughnessMap: rugosidade, roughness: 1,
                aoMap: altura, aoMapIntensity: 1, metalness: 0.05
            });
            Object.keys(MALHAS).forEach(tipo => { formas[tipo] = montarForma(tipo); });

            window.addEventListener('resize', () => { ajustarResolucao(); renderizar(); });
            ok = true;
            console.info('[Dados3D] dados prontos (malha do FBX + texturas 2_*)');
        })().catch(err => { console.warn('[Dados3D] não carregou, os dados voltam a ser 2D:', err); });
        return carregando;
    }

    function ajustarResolucao() {
        if (!renderer) return;
        const s = (window.Palco && window.Palco.s) || 1;
        renderer.setPixelRatio(Math.max(0.5, Math.min(2, (window.devicePixelRatio || 1) * s)));
        renderer.setSize(W, H, false);
    }

    /** Monta a geometria (faces planas, UV do atlas) e guarda, para cada
        número, a direção (no dado) que tem de ficar para cima. */
    function montarForma(tipo) {
        const m = MALHAS[tipo];
        const V = (i) => new THREE.Vector3(m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]);
        const pos = [], uv = [];
        let repouso = Infinity, raio = 0;
        const normalDaFace = [];
        m.f.forEach((face, fi) => {
            for (let k = 1; k < face.length - 1; k++) {
                [0, k, k + 1].forEach(j => {
                    const v = V(face[j]); pos.push(v.x, v.y, v.z);
                    const u = m.fu[fi][j]; uv.push(m.uv[u * 2], m.uv[u * 2 + 1]);
                });
            }
            const c = new THREE.Vector3();
            face.forEach(i => c.add(V(i)));
            c.divideScalar(face.length);
            repouso = Math.min(repouso, c.length());      // distância do centro à face
            normalDaFace.push(c.normalize());
        });
        for (let i = 0; i < m.v.length / 3; i++) raio = Math.max(raio, V(i).length());
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();                       // não indexada → faces planas
        const cima = tipo === 'D4' ? VALORES.D4.map((_, i) => V(i).normalize()) : normalDaFace;
        return { geo, cima, repouso, raio };
    }

    /** Ponto do palco (px) → ponto no espaço 3D na altura h acima da mesa. */
    function pontoNaMesa(x, y, h) {
        raycaster.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), camera);
        const p = new THREE.Vector3();
        return raycaster.ray.intersectPlane(new THREE.Plane(UP, -h), p) ? p : new THREE.Vector3(0, h, 0);
    }
    /** Trajetória comum: de onde sai até onde para, e o eixo do giro. */
    function trajeto(op, T) {
        const centro = op.centro || { x: W / 2, y: H / 2 };
        const fim = pontoNaMesa(centro.x, centro.y, 0);
        let ini, arco;
        if (op.origem) { ini = pontoNaMesa(op.origem.x, op.origem.y, T.altura); arco = T.arco; }
        else { ini = fim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 300, 1150, -380)); arco = 0; }
        const dir = new THREE.Vector3(fim.x - ini.x, 0, fim.z - ini.z);
        if (dir.lengthSq() < 1) dir.set(1, 0, 0);
        dir.normalize();
        return { ini, fim, arco, eixo: new THREE.Vector3().crossVectors(UP, dir).normalize() };
    }

    /** Coloca na mesa (tira o anterior), anima e agenda a saída. */
    function lancar(d) {
        limpar(250);
        d.t0 = performance.now();
        d.bateu = false; d.revelou = false; d.pousou = false; d.efeitoT0 = null;
        d.extras = d.extras || [];
        cena.add(d.obj, ...d.extras);
        d.mover(d, 0);
        ativo = d;
        animar();
        agendarSaida(d, d.T.dur + (d.T.fica || FICA_MS));
    }
    /** Some depois de ms — o dado some no tempo dele MESMO se estiver na mão do jogador. */
    function agendarSaida(d, ms) {
        clearTimeout(d.timer);
        d.timer = setTimeout(() => { if (ativo === d) limpar(SOME_MS); }, ms);
    }

    /* comum a dado e moeda: andar (80% no voo, saindo devagar; depois freia) e pular */
    function andar(d, t) {
        const T = d.T;
        let a;
        if (t < T.bate) { const u = t / T.bate; a = 0.8 * (0.45 * u + 0.55 * u * u); }
        else { const u = (t - T.bate) / (T.dur - T.bate); a = 0.8 + 0.2 * (1 - Math.pow(1 - u, 3)); }
        return { x: d.ini.x + (d.fim.x - d.ini.x) * a, z: d.ini.z + (d.fim.z - d.ini.z) * a };
    }
    function pular(d, t) {
        const T = d.T;
        if (t < T.bate) { const u = t / T.bate; return d.ini.y * (1 - u * u) + d.arco * 4 * u * (1 - u); }
        for (const [a, b, h] of T.quiques) if (t >= a && t < b) { const u = (t - a) / (b - a); return h * 4 * u * (1 - u); }
        return 0;
    }

    const qTmp = () => new THREE.Quaternion();
    const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    /* ------------------------------------------------------------------ */
    /** Joga um dado. Devolve false se o 3D ainda não estiver pronto. */
    function jogar(tipo, valor, op) {
        if (!ok || !formas[tipo]) return false;
        op = op || {};
        const f = formas[tipo];
        const lista = VALORES[tipo];
        let idx = lista.indexOf(valor);
        if (idx < 0) idx = Math.floor(Math.random() * lista.length);
        const s = ESCALA[tipo];

        const mat = materialBase.clone();
        const mesh = new THREE.Mesh(f.geo, mat);
        mesh.castShadow = true;

        /* orientação final: o número sorteado para cima, girado ao acaso */
        const qFim = new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * Math.PI * 2)
            .multiply(new THREE.Quaternion().setFromUnitVectors(f.cima[idx], UP));

        lancar(Object.assign(trajeto(op, DADO), {
            T: DADO, obj: mesh, mats: [mat], s, qFim, op, mover: moverDado,
            eixo2: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
            voltas: (3 + Math.random() * 1.5) * Math.PI * 2,
            voltas2: (0.6 + Math.random() * 0.8) * Math.PI * 2,
            repouso: f.repouso * s, raio: f.raio * s, arrastavel: true,
            efeito: op.critico ? brilhoCritico : null
        }));
        return true;
    }

    /** Posição/rotação do dado no instante t (ms desde que saiu do ícone). */
    function moverDado(d, t) {
        const T = d.T;
        t = Math.min(t, T.dur);
        const k = t / T.dur;
        const { x, z } = andar(d, t);
        /* enquanto gira, levanta o suficiente para as pontas não entrarem na mesa */
        const girando = 1 - suave(T.dur * 0.6, T.dur, t);
        d.obj.position.set(x, d.repouso + (d.raio - d.repouso) * girando + pular(d, t), z);
        /* giro: rola na direção do movimento e vai freando até a face sorteada */
        const g1 = 1 - Math.pow(1 - k, 3);
        const g2 = 1 - Math.pow(1 - Math.min(1, t / (T.dur * 0.7)), 2);
        d.obj.quaternion.copy(qTmp().setFromAxisAngle(d.eixo2, -d.voltas2 * (1 - g2)))
            .multiply(qTmp().setFromAxisAngle(d.eixo, -d.voltas * (1 - g1)))
            .multiply(d.qFim);
        d.obj.scale.setScalar(d.s * (T.escala0 + (1 - T.escala0) * Math.min(1, t / T.bate)));
    }
    /** crítico: o dado acende em vermelho ao parar. Devolve true enquanto anima. */
    function brilhoCritico(d, ms) {
        const b = Math.min(1, ms / 500);
        d.mats[0].emissive.setRGB(1, 0.06, 0.02);
        d.mats[0].emissiveIntensity = 0.6 * b + 0.35 * Math.sin(b * Math.PI);
        return b < 1;
    }

    /* ------------------------------------------------------------------ */
    /** Joga a Clash Coin. Devolve false se a moeda 3D não estiver pronta. */
    function moeda(resultado, op) {
        if (!okMoeda || !texMoeda[resultado]) return false;
        op = op || {};
        const grupo = new THREE.Group();
        const mats = [];
        const material = (tex, extra) => {
            const m = new THREE.MeshStandardMaterial(Object.assign({
                map: tex, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.5, metalness: 0.15,
                side: THREE.FrontSide, shadowSide: THREE.DoubleSide
            }, extra));
            mats.push(m);
            return m;
        };
        const E = MOEDA.espessura;
        const golden = resultado === 'golden';
        /* verso e borda usam a MESMA silhueta da face sorteada: na broken as
           rachaduras (transparentes no PNG) atravessam a moeda inteira — dá
           para ver a mesa por elas, e a sombra também sai rachada */
        const silhueta = texMoeda[resultado];
        /* frente (o resultado, virada para cima); a golden brilha um pouco */
        const frente = new THREE.Mesh(geoMoeda, material(silhueta, golden ? {
            emissive: new THREE.Color(1, 0.8, 0.3), emissiveMap: silhueta, emissiveIntensity: 0.15
        } : {}));
        frente.rotation.x = -Math.PI / 2; frente.position.y = E / 2; frente.castShadow = !golden;   // a golden ilumina: sem sombra escura
        const versoTex = (resultado === 'broken' || golden) ? silhueta : texMoeda[VERSO[resultado]];
        const verso = new THREE.Mesh(geoMoeda, material(versoTex));
        verso.rotation.x = Math.PI / 2; verso.position.y = -E / 2; verso.castShadow = !golden;
        grupo.add(frente, verso);
        let aura = null, luz = null;
        if (golden) {
            /* a LUZ NO CHÃO: a golden ilumina a mesa embaixo dela (no lugar da
               sombra); mais forte e concentrada quanto mais perto da mesa */
            const ml = new THREE.MeshBasicMaterial({ map: texHalo(), color: 0xffc23a, transparent: true, opacity: 0.75,
                blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
            ml.userData.op0 = 0.75;
            mats.push(ml);
            luz = new THREE.Mesh(geoLuz(), ml);
            luz.rotation.x = -Math.PI / 2;
            luz.scale.setScalar(LUZ_CHAO);

            /* a AURA: um halo amarelo sempre virado para a câmera, um pouco ATRÁS
               da moeda (só aparece em volta dela); acompanha a moeda no voo e
               pulsa quando ela revela o resultado. Não encosta na mesa. */
            const m = new THREE.SpriteMaterial({ map: texHalo(), color: 0xffcf40, transparent: true, opacity: 0.6,
                blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
            m.userData.op0 = 0.6;
            mats.push(m);
            aura = new THREE.Sprite(m);
            aura.scale.setScalar(HALO);
        }
        /* a borda: camadas da silhueta, mais escuras, dando a espessura */
        const matBorda = material(silhueta, { color: golden ? 0xb8801a : 0x7a3a0c, side: THREE.DoubleSide, roughness: 0.6 });
        for (let i = 1; i <= MOEDA.camadas; i++) {
            const c = new THREE.Mesh(geoMoeda, matBorda);
            c.rotation.x = -Math.PI / 2;
            c.position.y = -E / 2 + E * i / (MOEDA.camadas + 1);
            grupo.add(c);
        }

        /* parada: a face sorteada para cima, quase reta (a arte de pé) */
        const qFim = qTmp().setFromAxisAngle(UP, (Math.random() - 0.5) * 0.35);
        lancar(Object.assign(trajeto(op, MOEDA), {
            T: MOEDA, obj: grupo, mats, s: 1, qFim, op, mover: moverMoeda,
            voltas: (4 + Math.floor(Math.random() * 3)) * Math.PI * 2 + (Math.random() - 0.5) * 0.6,
            fase0: Math.random() * Math.PI * 2,
            raio: MOEDA.tamanho * 0.43, meia: E / 2, aura, luz, extras: golden ? [aura, luz] : [],
            efeito: golden ? brilhoGolden : null
        }));
        return true;
    }

    /** A moeda: gira de ponta a ponta no voo, quica e bambeia até deitar. */
    function moverMoeda(d, t) {
        const T = d.T;
        t = Math.min(t, T.dur);
        const { x, z } = andar(d, t);
        /* giro de ponta a ponta, freando até acabar o quique */
        const gF = 1 - Math.pow(1 - Math.min(1, t / T.giroFim), 3);
        const ang = -d.voltas * (1 - gF);
        /* bambeando: inclinação que diminui enquanto o ponto de apoio roda cada vez mais rápido */
        let bambo = 0, fase = d.fase0;
        if (t > T.giroFim) {
            const u = (t - T.giroFim) / (T.dur - T.giroFim);
            bambo = T.bambo * Math.min(1, u / 0.08) * Math.pow(1 - u, 1.8);
            fase += 9 * u + 22 * u * u;
        }
        const eixoBambo = new THREE.Vector3(Math.cos(fase), 0, Math.sin(fase));
        d.obj.quaternion.copy(qTmp().setFromAxisAngle(eixoBambo, bambo))
            .multiply(qTmp().setFromAxisAngle(d.eixo, ang))
            .multiply(d.qFim);
        /* altura: a borda encosta na mesa quando está inclinada/girando */
        const y = d.meia + d.raio * (Math.abs(Math.sin(ang)) + Math.sin(bambo)) + pular(d, t);
        d.obj.position.set(x, y, z);
        d.obj.scale.setScalar(T.escala0 + (1 - T.escala0) * Math.min(1, t / T.bate));
        seguirAura(d);
    }
    /** O halo fica no mesmo ponto da tela que a moeda, só que atrás dela;
        a luz fica na mesa embaixo dela (espalha e enfraquece quando ela sobe). */
    function seguirAura(d) {
        if (!d.aura) return;
        const p = d.obj.position;
        const longe = p.clone().sub(camera.position).normalize().multiplyScalar(70);
        d.aura.position.copy(p).add(longe);
        const alto = Math.max(0, p.y - d.meia);
        d.luz.position.set(p.x, 0.5, p.z);
        d.luz.scale.setScalar(LUZ_CHAO * (1 + alto / 500));
        const m = d.luz.material;
        m.opacity = m.userData.op0 = 0.6 * Math.max(0.15, 1 - alto / 450) * (d.pulso || 1);
    }
    let geoLuzCache = null;
    function geoLuz() { return geoLuzCache || (geoLuzCache = new THREE.PlaneGeometry(1, 1)); }
    let halo = null;
    /** Textura do halo: degradê redondo amarelo (feito uma vez, em canvas). */
    function texHalo() {
        if (halo) return halo;
        const cv = document.createElement('canvas');
        cv.width = cv.height = 256;
        const g = cv.getContext('2d');
        const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        gr.addColorStop(0.0, 'rgba(255,232,130,1)');
        gr.addColorStop(0.62, 'rgba(255,220,95,0.95)');
        gr.addColorStop(0.78, 'rgba(255,195,55,0.45)');
        gr.addColorStop(0.9, 'rgba(255,175,35,0.1)');
        gr.addColorStop(1.0, 'rgba(255,165,30,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 256, 256);
        halo = new THREE.CanvasTexture(cv);
        halo.colorSpace = THREE.SRGBColorSpace;
        return halo;
    }
    function brilhoGolden(d, ms) {
        const b = Math.min(1, ms / 700);
        const pico = Math.sin(b * Math.PI);
        d.mats[0].emissiveIntensity = 0.15 + 0.3 * pico;
        if (d.aura) {
            const m = d.aura.material;
            m.opacity = m.userData.op0 = 0.6 + 0.4 * pico;
            d.aura.scale.setScalar(HALO * (1 + 0.08 * pico));
            d.pulso = 1 + 0.35 * pico;          // a luz na mesa pulsa junto
            seguirAura(d);
        }
        return b < 1;
    }

    /* ------------------------------------------------------------------ */
    /* ------------------------------------------------------------------ */
    /* GIRAR O DADO COM O MOUSE: depois que ele para, o jogador pode clicar
       nele e arrastar para girar e ver melhor as faces (6 ou 9?).
         botão DIREITO  → rola para o lado que você puxa (no toque também)
         botão ESQUERDO → gira de lado (em volta do próprio eixo, puxando para os lados)
       Ao soltar, ele volta sozinho para a posição em que caiu (o resultado
       não muda). O dado some no tempo dele mesmo se estiver na mão. */
    let arrasto = null;                 // { d, x, y, id, lado, direito }
    let soltouDireitoEm = 0;
    let direitoPreso = false;           // o dado sumiu com o botão direito ainda apertado
    let cursorMao = false;
    const GIRO_POR_PX = 0.012;          // radianos por px arrastado
    const ERGUE = 26;                   // quanto ele sobe da mesa enquanto gira (px)

    function podeMexer() {
        if (!ok || !ativo || !ativo.arrastavel || !ativo.pousou) return false;
        if (window.Palco && Palco.aba && Palco.aba !== 'ficha') return false;   // dossiê, notas etc. abertos
        const c = document.getElementById('cena');
        return !(c && c.classList.contains('subiu'));                           // está na sala de baixo
    }
    function acertouDado(e) {
        if (!podeMexer()) return false;
        const p = window.Palco ? Palco.ponto(e) : { x: e.clientX, y: e.clientY };
        raycaster.setFromCamera(new THREE.Vector2(p.x / W * 2 - 1, -(p.y / H) * 2 + 1), camera);
        return raycaster.intersectObject(ativo.obj, false).length > 0;
    }
    function mudarCursor(mao) {
        if (mao === cursorMao) return;
        cursorMao = mao;
        const palco = document.getElementById('palco');
        if (palco) palco.style.cursor = mao ? (arrasto ? 'grabbing' : 'grab') : '';
    }
    function pegar(e) {
        if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
        if (!acertouDado(e)) return;
        e.preventDefault(); e.stopPropagation();
        const d = ativo;
        const mouse = e.pointerType === 'mouse';
        arrasto = { d, x: e.clientX, y: e.clientY, id: e.pointerId, lado: mouse && e.button === 0, direito: mouse && e.button === 2 };
        d.naMao = true; d.voltaT0 = null;
        cursorMao = false; mudarCursor(true);
        animar();
    }
    function mexer(e) {
        if (!arrasto) { mudarCursor(acertouDado(e)); return; }
        if (e.pointerId !== arrasto.id) return;
        e.preventDefault();
        const s = (window.Palco && Palco.s) || 1;
        const dx = (e.clientX - arrasto.x) / s, dy = (e.clientY - arrasto.y) / s;
        arrasto.x = e.clientX; arrasto.y = e.clientY;
        if (arrasto.lado) {
            /* ESQUERDO: gira de lado, em volta do eixo vertical (como girar o dado em cima da mesa) */
            if (Math.abs(dx) < 0.01) return;
            arrasto.d.obj.quaternion.premultiply(qTmp().setFromAxisAngle(UP, dx * GIRO_POR_PX));
        } else {
            /* DIREITO (e toque): a face de cima rola para o lado que você puxa */
            const dist = Math.hypot(dx, dy);
            if (dist < 0.01) return;
            const eixo = new THREE.Vector3().crossVectors(UP, new THREE.Vector3(dx, 0, dy)).normalize();
            arrasto.d.obj.quaternion.premultiply(qTmp().setFromAxisAngle(eixo, dist * GIRO_POR_PX));
        }
        animar();
    }
    function soltar(e) {
        if (!arrasto) {
            if (direitoPreso && e && e.button === 2) { direitoPreso = false; soltouDireitoEm = performance.now(); }
            return;
        }
        if (e && e.pointerId !== arrasto.id) return;
        const d = arrasto.d;
        if (arrasto.direito) { if (e) soltouDireitoEm = performance.now(); else direitoPreso = true; }
        arrasto = null;
        d.naMao = false;
        d.voltaT0 = performance.now();
        d.qSolto = d.obj.quaternion.clone();
        d.ySolto = d.obj.position.y;
        cursorMao = false;
        if (e) mudarCursor(acertouDado(e)); else mudarCursor(false);
        animar();
    }
    /** Ergue enquanto está na mão; ao soltar, volta para como caiu. true = ainda anima. */
    function girarNaMao(d, agora) {
        if (d.naMao) {
            const alvo = d.raio + ERGUE;
            d.obj.position.y += (alvo - d.obj.position.y) * 0.25;
            return true;
        }
        if (d.voltaT0 == null) return false;
        const u = Math.min(1, (agora - d.voltaT0) / 450);
        const k = 1 - Math.pow(1 - u, 3);
        d.obj.quaternion.slerpQuaternions(d.qSolto, d.qFim, k);
        d.obj.position.y = d.ySolto + (d.repouso - d.ySolto) * k;
        if (u >= 1) { d.voltaT0 = null; return false; }
        return true;
    }
    window.addEventListener('pointerdown', pegar, true);
    window.addEventListener('pointermove', mexer, true);
    window.addEventListener('pointerup', soltar, true);
    window.addEventListener('pointercancel', soltar, true);
    /* clique direito no dado (ou logo depois de girar com o direito) não abre o menu do navegador */
    window.addEventListener('contextmenu', (e) => {
        if (arrasto || direitoPreso || performance.now() - soltouDireitoEm < 400 || acertouDado(e)) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    function animar() {
        if (rodando || !renderer) return;
        rodando = true;
        requestAnimationFrame(quadro);
    }
    function renderizar() { if (renderer) renderer.render(cena, camera); }

    function quadro() {
        const agora = performance.now();
        let continuar = false;
        const d = ativo;
        if (d) {
            const t = agora - d.t0;
            if (!d.pousou) {
                d.mover(d, t);
                if (!d.bateu && t >= d.T.bate) { d.bateu = true; chamar(d.op.aoBater); }
                if (d.T.revela && !d.revelou && t >= d.T.revela) { d.revelou = true; d.efeitoT0 = agora; chamar(d.op.aoRevelar); }
                if (t >= d.T.dur) {
                    d.pousou = true;
                    if (d.efeitoT0 == null) d.efeitoT0 = agora;
                    chamar(d.op.aoPousar);
                }
                continuar = true;
            } else if (girarNaMao(d, agora)) continuar = true;
            if (d.efeitoT0 != null && d.efeito) {
                if (d.efeito(d, agora - d.efeitoT0)) continuar = true;
                else d.efeito = null;
            }
        }
        saindo = saindo.filter(x => {
            const u = Math.min(1, (agora - x.t0) / x.ms);
            x.d.mats.forEach(m => { m.opacity = (m.userData.op0 ?? 1) * (1 - u); });
            x.d.obj.scale.setScalar(x.d.s * (1 - 0.25 * u));
            if (u >= 1) {
                cena.remove(x.d.obj, ...(x.d.extras || []));
                x.d.mats.forEach(m => m.dispose());
                return false;
            }
            continuar = true;
            return true;
        });
        renderizar();
        if (continuar) requestAnimationFrame(quadro);
        else rodando = false;
    }
    function chamar(fn) { if (typeof fn === 'function') { try { fn(); } catch (e) { console.error(e); } } }

    /** Tira da mesa o que estiver nela (some em ms). */
    function limpar(ms) {
        if (!ativo) return;
        const d = ativo;
        ativo = null;
        clearTimeout(d.timer);
        if (arrasto && arrasto.d === d) soltar();
        d.mats.forEach(m => { m.transparent = true; m.needsUpdate = true; });
        saindo.push({ d, t0: performance.now(), ms: ms == null ? SOME_MS : ms });
        animar();
    }

    window.Dados3D = {
        pronto: () => ok, jogar,
        moedaPronta: () => okMoeda, moeda,
        limpar: (ms) => limpar(ms), iniciar
    };
    iniciar();
})();
