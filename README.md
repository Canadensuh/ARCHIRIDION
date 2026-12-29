# ◈ ARCHIRIDION

Site do RPG **ARCHIRIDION** (MPS — MapleProjectSeries). Ele não funciona como um site comum, e sim como a **tela de um jogo**. O jogador cai na tela inicial, navega por um menu, entra na mesa, abre contratos, assiste às fitas da história e encontra easter eggs.

- **Stack:** HTML + CSS + JavaScript puro (ES Modules), sem build.
- **Hospedagem:** GitHub Pages. Por enquanto em `https://canadensuh.github.io/ARCHIRIDION/`; o domínio `www.archiridion.com.br` entra quando o site estiver completo.
- **Banco/Login:** Supabase (opcional). Sem ele, o site roda em **modo offline**.

---

## Mapa de telas

| Tela | Rota | O que é |
|---|---|---|
| Tela Inicial | `#/home` | Menu (JOGAR, CONTRATO, EXTRAÇÃO, TEATRO, FAÇA PARTE — JOGAR, CONTRATO e FAÇA PARTE ligados; os outros ficam em preto e branco até a tela ser feita) + **NEWS** à direita |
| Jogar | `#/jogar` · `#/jogar/<modo>` | Sala à direita do Lobby: 4 portas (INTERVALLO, CHRONICLES, MEMORIES, FRACTURES) e os episódios de cada uma. Conteúdo: `data/modos.json` |
| Faça Parte | `#/faca-parte` | Formulário de inscrição em 8 etapas, no centro da tela (`components/faca-parte.js`) |
| Contrato | `#/contratos` → `mesa/index.html` | Cartas dos personagens; cada carta abre a ficha (`mesa/<personagem>.html`) |
| Contrato (antigo) | `#/contratos/<personagem>` | Dossiê individual: Perfil, Atributos, Inventário, Arquivo |
| Configurações | `#/configuracoes` | Áudio, vídeo (CRT, animações, tela cheia), jogo e conta |
| 🖥 Sala de Controle | `#/sala-de-controle` | Easter egg: câmeras de segurança |
| 🔒 O Cofre de Edgar | `#/cofre` | Easter egg: cofre com senha |

**Controles:** `Esc` volta, `↑/↓` navega no menu, `←/→` troca personagem/contrato, `R` rola dados na Mesa, `1–4` trocam as abas do contrato.

Links antigos do Google Sites (`/contracts/edgar-vane`, `/theater`, `/be-part`…) são redirecionados automaticamente pelo `404.html`.

---

## Estrutura

```
index.html              → palco único do jogo
404.html                → redireciona URLs antigas/desconhecidas
data/                   → CONTEÚDO (edite aqui, sem mexer em código)
  personagens.json        fichas dos 10 contratos + lista de atributos
  news.json               painel NEWS
  mensagens.json          botão MENSAGENS
  patch-notes.json        botão ANÚNCIOS (patch notes)
  fitas.json              fitas do Teatro (texto ou vídeo do YouTube)
  locais.json             locais do Reconhecimento (posição no mapa em %)
  cameras.json            câmeras da Sala de Controle
  mercado.json            vitrine do Mercado Negro no modo offline
assets/
  css/base.css            cores, fontes, efeitos CRT/grão/vinheta
  css/ui.css              botões, painéis, modais, HUD, formulários
  css/screens/*.css       estilo de cada tela
  js/main.js              ponto de entrada
  js/config.js            ⚙ Supabase, nome da moeda, cofre, música
  js/core/                roteador de cenas, áudio, estado, configurações, UI
  js/services/            Supabase, login, API do jogo, carregamento de dados
  js/components/          HUD, login, fichas, ícones, abertura
  js/screens/             uma tela por arquivo
  img/personagens/        retratos (ex.: edgar-vane.webp)
  img/locais/             imagens de locais/mapa
  audio/                  música (opcional)
supabase/schema.sql     → tabelas, segurança (RLS) e funções do banco
```

### Como adicionar uma tela nova
1. Crie `assets/js/screens/minha-tela.js` exportando `{ id, title, back, render(), mount() }` (use qualquer tela existente como modelo).
2. Registre a rota em `ROUTES`, em [assets/js/core/router.js](assets/js/core/router.js).
3. Crie o CSS em `assets/css/screens/` e adicione o `<link>` no `index.html`.

---

## Rodando localmente

Os módulos JS não funcionam abrindo o arquivo direto (`file://`). Use um servidor local:

```bash
python -m http.server 8000
# abra http://localhost:8000
```

Outra opção: a extensão **Live Server** do VS Code.

---

## Editando o conteúdo

Tudo fica em `data/*.json`. Cada arquivo tem um campo `_ajuda` explicando seu formato.

- **Personagens:** as fichas atuais são **provisórias** (`"provisorio": true` exibe o carimbo). Atributos, vida, sanidade e descrições são *valores de exemplo* e precisam ser trocados pelos oficiais. Para usar um retrato, coloque a imagem em `assets/img/personagens/` e preencha `"imagem"`.
- **Fitas:** preencha `"youtube"` com o ID do vídeo (o trecho depois de `v=`) **ou** `"texto"` com os parágrafos, que aparecem com efeito de máquina de escrever.
- **Mapa:** para usar o mapa oficial, salve a imagem em `assets/img/` e preencha `"mapa": { "imagem": "assets/img/mapa.webp" }` em `locais.json`. Depois ajuste `x`/`y` (em %) de cada local.
- **News:** adicione itens no topo de `news.json`. Use `"tipo": "patch"` com `"mudancas": [...]` para patch notes.

---

## Assets (imagens, sons, vídeos)

A Tela Inicial é uma adaptação do **MAIN MENU da Tela de Exibição** do jogo (`ARCHIRIDION O RPG/pages/exibicao`). As molduras (trilho, engrenagens, placas de cobre, quadro de NEWS, hexágonos) são **desenhadas em CSS**. Do acervo, o site só usa artes próprias do ARCHIRIDION:

| Arquivo no site | Origem no acervo |
|---|---|
| `assets/img/menu/fundo-main-menu.webp` | `CENÁRIO/MODO HISTÓRIA/Background Main Menu Padrão.png` |
| `assets/img/logo-archiridion.webp` | `Icones/ARCHIRIDION O RPG Logo.png` |
| `assets/img/logo-maple.webp` | `Icones/MapleProjectSeries Logo.png` |
| `assets/img/news/intervallo-ii.webp` | `ADVERTS/INTERVALLO II.png` |
| `assets/audio/menu.mp3` | `Soundtracks/Menu/ARCHIRIDION - Main Menu.mp3` |

**Regras:**
- **Imagens pequenas** (interface, retratos, banners) ficam no repositório em `.webp`. Elas carregam rápido pelo CDN do GitHub Pages.
- **Mídia pesada** (trilhas, vídeos) fica no **YouTube** (vídeos) ou no **Supabase Storage** (bucket público). O plano grátis tem 1 GB de armazenamento, 50 MB por arquivo e 10 GB de tráfego por mês.
- **Não publique** sprites, sons e fontes extraídos de outros jogos (por exemplo `OBS/Main Menu/*`, `Sound Effects/.../UI`, a fonte Mikodacs). Na transmissão eles passam, mas num site público isso é redistribuir arte de terceiros.

---

## Supabase (login, moedas, loja, mesa online)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor → New query**, cole todo o conteúdo de [supabase/schema.sql](supabase/schema.sql) e clique em **Run**.
3. Em **Project Settings → API**, copie a **Project URL** e a **anon public key** para [assets/js/config.js](assets/js/config.js):
   ```js
   supabase: { url: 'https://xxxx.supabase.co', anonKey: 'eyJ...', ... }
   ```
   A anon key é pública por design, e a proteção vem das políticas RLS. **Nunca** coloque a `service_role` key no site.
4. Em **Authentication → URL Configuration**, defina:
   - Site URL: `https://www.archiridion.com.br`
   - Redirect URLs: `https://www.archiridion.com.br/**`, `http://localhost:8000/**`

### O que o banco guarda

| Tabela | Conteúdo |
|---|---|
| `profiles` | Jogador: username, `moedas`, `papel` (jogador/mestre/admin), `personagem_slug` (contrato vinculado) |
| `itens_loja` | Catálogo do Mercado Negro (preço, estoque, raridade) |
| `inventario` / `transacoes` | Itens comprados e histórico de moedas |
| `rolagens` | Dados rolados na Mesa (em tempo real para todos os logados) |
| `inscricoes` | Formulário Faça Parte (só o Mestre lê) |
| `cofre_config` | Senha (hash), mensagem e conteúdo do Cofre de Edgar (inacessível ao navegador) |
| `cofre_tentativas` | Tentativas no cofre (para o limite de erros) |

Moedas, compras, dados e senha do cofre são validados **no servidor**, por funções RPC. O navegador não consegue alterar saldo nem forjar resultado de dado.

### Comandos úteis (SQL Editor)

```sql
-- Tornar-se Mestre
update public.profiles set papel = 'mestre' where username = 'SEU_USUARIO';

-- Vincular um jogador ao seu contrato
update public.profiles set personagem_slug = 'edgar-vane' where username = 'fulano';

-- Dar moedas (ou use a função conceder_moedas logado como Mestre)
update public.profiles set moedas = moedas + 500 where username = 'fulano';

-- Ver inscrições
select * from public.inscricoes order by criado_em desc;

-- Cofre de Edgar: trocar a mensagem / fazer o cofre abrir um dia
update public.cofre_config set mensagem = 'Você não é Edgar Vane';
update public.cofre_config set abre = true, conteudo = 'O que está dentro do cofre…';
```

### O Cofre de Edgar

A senha e a resposta ficam **só no servidor**. O site manda os dígitos e recebe "errada" ou "certa", e nunca fica sabendo qual é a senha. Qualquer visitante pode tentar, com limite de 10 erros a cada 10 minutos por IP. Com a senha certa, o cofre **não abre** e mostra a `mensagem` ("Você não é Edgar Vane").

Para trocar a senha, rode no computador (ela não fica salva em nenhum arquivo):
```bash
python tools/senha-cofre.py
```

### Scripts (pasta `tools/`, usam o `.env`)

| Comando | O que faz |
|---|---|
| `python tools/verificar-supabase.py` | Confere tabelas, funções, bucket e login |
| `python tools/enviar-assets.py` | Envia a pasta `assets-supabase/` para o bucket `assets` |
| `python tools/senha-cofre.py` | Troca a senha do Cofre de Edgar |

### Mudanças no banco (`supabase/migracoes/`)

Quando o banco já existe, rode **só** o arquivo novo de `supabase/migracoes/` no SQL Editor. O `schema.sql` serve para criar tudo do zero e já inclui todas as migrações.

| Arquivo | O que muda |
|---|---|
| `002_cofre_edgar.sql` | Visitantes podem tentar o cofre. A senha passa a ser definida por `definir_senha_cofre` e a senha certa responde "Você não é Edgar Vane" |

### Contas (desligadas por enquanto)

Em [config.js](assets/js/config.js), `recursos.contas: false` mantém o site **só para visitantes**: o servidor está ligado (loja, inscrições, cofre), mas login, cadastro, moedas por jogador e compras ficam como "em breve". Para ligar as contas, mude para `true`.

---

## Publicando no GitHub Pages

```bash
git add .
git commit -m "Estrutura inicial do ARCHIRIDION"
git push -u origin main
```

No GitHub, abra **Settings → Pages**, escolha **Source: Deploy from a branch**, depois **Branch: `main` / `(root)`** e salve.

## Migrando o domínio do Google Sites

0. **Repositório:** crie na raiz o arquivo `CNAME` com uma linha só: `www.archiridion.com.br`.
1. **Google Sites:** no site antigo, vá em **Configurações → Domínios personalizados** e remova `www.archiridion.com.br`.
2. **DNS** (no Registro.br ou onde o domínio estiver registrado):
   - Apague o registro antigo do Google (geralmente `www CNAME ghs.googlehosted.com`).
   - Crie `www` → **CNAME** → `canadensuh.github.io`
   - Para o domínio sem www (`archiridion.com.br`), crie 4 registros **A**:
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     (opcional, IPv6 **AAAA**: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`)
3. **GitHub:** em **Settings → Pages → Custom domain**, confirme `www.archiridion.com.br`. Quando o DNS propagar (de minutos a 48 h), marque **Enforce HTTPS**.
4. Recomendado: verifique o domínio em **GitHub → Settings (da sua conta) → Pages → Verified domains**. Isso impede que outra conta use o domínio.

---

## Próximos passos sugeridos

- [ ] Fichas oficiais, retratos e descrições dos 10 personagens
- [ ] Mapa oficial no Reconhecimento e textos completos dos locais
- [ ] Conteúdo das fitas (textos ou vídeos do YouTube)
- [ ] Trilha sonora do menu (`CONFIG.musica.menu`)
- [ ] Painel do Mestre (aprovar inscrições, dar moedas, editar loja e news pelo site)
- [ ] Mesa: salvar vida/sanidade no banco, chat e cena controlada pelo Mestre
- [ ] Senha e conteúdo reais do Cofre de Edgar

---

© 2020–2026 ARCHIRIDION · MPS — MapleProjectSeries
