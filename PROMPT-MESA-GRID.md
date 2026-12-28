# PROMPT: recriar a MESA + GRID do ARCHIRIDION

Você vai recriar, de forma idêntica, a **mesa de sessão** de um RPG de navegador chamado ARCHIRIDION. O escopo é só a mesa: fundo, grid, casas, ganchos, corrente do turno e deck de cartas. Perfil, barra de vida, dados, armas, relíquias, anotações e inventário **não** fazem parte.

**Como trabalhar**

1. Use HTML, CSS e JavaScript puros, sem framework e sem etapa de build.
2. O código completo está na seção 11. **Copie os três arquivos exatamente como estão.** As seções 1 a 10 explicam o que cada parte faz e por quê; servem para conferir o resultado e para você adaptar o código se precisar integrá-lo a outro projeto.
3. Não "melhore" nada por conta própria: não mude posições, cores, tempos, sons nem regras, e não acrescente textos, legendas, letras nas casas, botões ou tremores de tela.
4. Se faltar algum arquivo de imagem, som ou fonte, peça. Não troque por outro nem desenhe um substituto.
5. No fim, confira a lista da seção 10.

---

## 1. Visão geral

- A tela é um **palco fixo de 1920×1080 px**, escalado inteiro para caber na janela (barras pretas no que sobrar). Todas as medidas deste documento são px desse palco.
- No centro fica a **mesa**: uma imagem de grid quadriculado, escura, com o fundo de uma mesa de investigação atrás.
- Na parte de baixo da mesa há **5 casas em linha reta: A, B, C, D, E**. Casa vazia é invisível.
- **A** é segurada por um gancho que sai da borda esquerda; **E**, por um gancho da borda direita; **B, C e D**, por ganchos que **sobem de baixo** quando a casa é ocupada.
- Acima do gancho esquerdo fica o **GeraCorrente** (engrenagem com um furo no meio) e, acima do direito, o **FechaCorrente** (a mesma peça, espelhada).
- Embaixo da tela fica um **leque de 5 cartas**, uma por personagem. Clicar numa carta faz ela voar até a primeira casa livre e virar o ícone do personagem.
- O jogador monta o turno **puxando uma corrente laranja** do GeraCorrente, passando por A → B → C → D → E, até o FechaCorrente.

## 2. Assets

Pasta raiz do projeto original: `ARCHIRIDION/`. A página da mesa fica em `ARCHIRIDION/mesa/`.

### 2.1 Arquivos locais (precisam ser entregues junto com este prompt)

Na cópia, mantenha as mesmas subpastas ao lado do `index.html`.

| Para que serve | Caminho no projeto original | Caminho na cópia | Tamanho |
|---|---|---|---|
| Gancho da esquerda (casa A) | `mesa/imagens/corrente/gancho-esq.webp` | `imagens/corrente/gancho-esq.webp` | 279×359 |
| Gancho da direita (casa E) | `mesa/imagens/corrente/gancho-dir.webp` | `imagens/corrente/gancho-dir.webp` | 279×359 |
| Gancho de baixo (casas B, C, D) | `mesa/imagens/corrente/gancho.webp` | `imagens/corrente/gancho.webp` | 279×359 |
| GeraCorrente | `mesa/imagens/corrente/gera-corrente.webp` | `imagens/corrente/gera-corrente.webp` | 279×359 |
| FechaCorrente | `mesa/imagens/corrente/fecha-corrente.webp` | `imagens/corrente/fecha-corrente.webp` | 279×359 |
| Cartas dos personagens | `mesa/imagens/cartas/{chiharu,edward,kaio,edgar,kallias}.webp` | `imagens/cartas/…` | 344×510 |
| Som da corrente sendo puxada | `mesa/audios/makechain.wav` | `audios/makechain.wav` | – |
| Som do 5º personagem preso | `mesa/audios/new-chain-6.wav` | `audios/new-chain-6.wav` | – |
| Fonte dos números | `mesa/fontes/BebasKai.ttf` | `fontes/BebasKai.ttf` | – |

### 2.2 Arquivos online (URL pública)

Prefixo de todos: `https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/`
No projeto original existe uma cópia local de todos em `assets-supabase/`, com o mesmo caminho.

| Para que serve | Caminho depois do prefixo | Tamanho |
|---|---|---|
| Fundo da cena | `tabuleiro/mesa/fundo-mesa.webp` | 2048×2048 |
| Imagem da mesa (grid) | `tabuleiro/mesa/grid.webp` | 2048×1020 |
| Ícone de Kaio | `tabuleiro/pecas-aliados/kaio-thauan-not-speaking.png` | 738×728 |
| Ícone de Edward | `tabuleiro/pecas-aliados/edward-not-speaking.png` | 738×728 |
| Ícone de Chiharu | `tabuleiro/pecas-aliados/chiharu-not-speaking.png` | 738×728 |
| Ícone de Edgar | `tabuleiro/pecas-aliados/edgar-not-speaking.png` | 738×728 |
| Ícone de Kallias | `tabuleiro/pecas-aliados/kallias-not-speaking.png` | 738×728 |
| Moedinha dos ícones | `combate/clash-coin/coroa.png` | 394×394 |
| Som: 1º, 2º, 3º e 4º personagem preso | `audios/efeitos/tabuleiro/new-chain-2.wav`, `…-3.wav`, `…-4.wav`, `…-5.wav` | – |
| Som: corrente quebra | `audios/efeitos/tabuleiro/quebra-linha.wav` | – |
| Som: clique / recolher | `audios/efeitos/tabuleiro/tap-click.wav` | – |
| Som: turno começa | `audios/efeitos/tabuleiro/boss-form.wav` | – |
| Som: ação recusada | `audios/efeitos/tabuleiro/nao-pode-marcar.wav` | – |

Fonte reserva: **Bebas Neue**, do Google Fonts.

**A corrente não é imagem.** Ela é desenhada elo por elo num `<canvas>` (seção 6). A energia dentro do anel também é canvas e CSS.

## 3. Posições e medidas (px do palco)

**Escala do palco:** `s = min(largura/1920, altura/1080)`, centralizado com `translate(ox, oy) scale(s)` e `transform-origin: 0 0`. Toda coordenada de mouse é convertida dividindo por `s`.

| Peça | left | top | Tamanho |
|---|---|---|---|
| Fundo | 0 | −394 | 1920×1920 (cortado pela tela) |
| Mesa (grid, esticado a 100%) | 325,5 | 224,7 | 1269×682,6 |
| Gancho esquerdo | 300 | 732 | 181,4×233,4 (escala 0,65) |
| Gancho direito | 1435 | 732 | 181,4×233,4 (escala 0,65) |
| GeraCorrente | 328 | 612 | 145,1×186,7 (escala 0,52) |
| FechaCorrente | 1440 | 608 | 145,1×186,7 (escala 0,52) |
| Gancho de baixo B / C / D | 688,9 / 902,4 / 1115,8 | 858 | 111,6×143,6 (escala 0,4) |

Cada quadrado do grid mede cerca de 66 px.

**Casas:** quadradas, 123,9 px, todas com o centro em y = 813,9.

| Casa | A | B | C | D | E |
|---|---|---|---|---|---|
| Centro x | 531,3 | 744,7 | 958,2 | 1171,6 | 1385,0 |

As casas **não têm posição própria**. Elas saem dos ganchos: A encosta no lado direito do gancho esquerdo e E no lado esquerdo do gancho direito, entrando 12 px na placa; a altura é o meio da placa (126/359 da altura da imagem). B, C e D são divididas por igual entre A e E. Se um gancho mudar de lugar, as casas acompanham.

**Furo do anel** (onde a corrente começa e termina), em fração da imagem:

- GeraCorrente: (189/279, 131,5/359), que cai em (426,3; 680,4) na tela.
- FechaCorrente: (89/279, 131,5/359), que cai em (1486,3; 676,4) na tela.
- Diâmetro do furo: 84/279 da largura, ou 43,7 px.

**Cartas:** 144,5×214,2 px (escala 0,42). Para a carta de índice `i` entre as `n` que estão na mão, `k = i − (n−1)/2`:

- `left = 960 + 125k − 72,2`
- `top = 972,9 + 10k²` (só a metade de cima aparece na tela)
- `rotação = 7k` graus, com origem no meio da base
- `z-index = 20 − round(2·|k|)`: a do meio fica por cima

Ordem fixa: Chiharu, Edward, Kaio, Edgar, Kallias. Quando uma carta sai, as outras se recentralizam em 0,45 s.

## 4. Camadas

De trás para a frente, dentro da mesa:

1. Imagem do grid, com o efeito de TV (listras horizontais de 1 px a cada 3 px + vinheta).
2. **Sombra** na parte de baixo: 58% da altura, degradê do transparente ao preto 92%. Não existe brilho no centro da mesa.
3. Ganchos de baixo (z 1).
4. Canvas da corrente (z 2).
5. GeraCorrente e FechaCorrente (z 5).
6. Ganchos laterais (z 6).
7. Ícones dos personagens (z 8; 10 com o mouse em cima).

O deck fica acima da mesa (z 5 da cena), e a carta em voo acima de tudo (z 60 do palco).

**Dois cuidados que fazem as camadas funcionarem:**

- `.slot` **não pode** ter `z-index`, `filter`, `transform` nem `opacity` menor que 1. Qualquer um deles prenderia o ícone dentro da casa, e ele deixaria de ficar por cima da corrente e dos ganchos. Por isso o escurecimento é aplicado no `.slot-card`.
- `.corrente-mascara` recorta os ganchos no contorno arredondado da mesa (`overflow: hidden`, raio de 16 px) e também **não pode** ter `z-index`, para que seus filhos se misturem às outras camadas.

Dentro de cada anel, de trás para a frente: `.cp-energia` (bola de luz, 1,55× o furo), `.cp-raios` (canvas, 2,4× o furo, só no GeraCorrente), a imagem da engrenagem e `.cp-brilho` (halo, 2,3× o furo, modo `screen`).

## 5. Casas, ícones e deck

**Estado:** `casas` é uma lista de 5 posições com o id do personagem ou `null`.

| Ação | O que acontece |
|---|---|
| Clicar numa carta | Ela some do leque e voa por 560 ms até a primeira casa livre (A → E), subindo em arco, endireitando e sumindo. O ícone nasce com um "pulo" de 0,42 s. Som: clique |
| Clicar em duas cartas seguidas | A segunda vai para a casa seguinte: a casa fica reservada durante o voo |
| Passar o mouse na carta | Ela sobe 26 px. Sem brilho |
| Clicar numa carta com a mesa cheia, ou de personagem sem vida | Som de recusa; nada se move |
| Botão direito no ícone | O personagem sai da casa e a carta volta ao leque |
| Arrastar um ícone para outra casa | Muda de casa. Se estiver ocupada, os dois **trocam de lugar** |
| Começar a arrastar | As casas vazias aparecem (tracejado laranja e um "+") só enquanto durar o arraste |

**Qualquer mudança nas casas apaga a corrente.** Se havia corrente, toca o som de quebra.

**Ganchos de baixo:** a imagem é usada de cabeça para baixo (`scaleY(-1)`). Com a casa vazia, o gancho fica 80 px mais baixo, escondido pelo recorte da mesa. Quando a casa é ocupada, sobe em 0,55 s com um leve exagero no fim.

**Valores no ícone:** no rodapé, `vida / sanidade` e depois a moedinha com a quantidade.

- Fonte Bebas Kai, 18 px. Vida `#d12a1c`, sanidade `#8455d8`, moedas `#ffc56b`.
- Só aparecem com o **cursor sobre a mesa**.
- Somem enquanto a corrente está sendo puxada e voltam quando ela conecta ou é solta.

| Personagem | Vida | Sanidade | Moedas |
|---|---|---|---|
| Chiharu Doragon | 110 | 100 | 0 |
| Edward Elias | 120 | 90 | 0 |
| Kaio Thauan | 140 | 80 | 7 |
| Edgar Vane | 130 | 70 | 0 |
| Kallias Kristallos | 100 | 110 | 0 |

**Morte (vida chega a 0):** se houver corrente, ela estoura. O ícone fica cinza, clareia e some em 0,7 s. A carta volta ao leque em cinza escuro e não pode ser jogada até a vida passar de 0.

## 6. Como a corrente é desenhada

A corrente liga os **centros**: furo do GeraCorrente → centro de cada casa → furo do FechaCorrente. Como o canvas fica atrás dos ícones e das engrenagens, só se vê o trecho entre eles.

- Elo: 20 px de comprimento, 10 px de largura, um a cada 14 px no máximo. O intervalo é ajustado para o último elo terminar exatamente na ponta: `n = max(2, ceil((distância − 20) / 14) + 1)`.
- Os elos **alternam**: um de frente (retângulo arredondado, vazado) e um de lado (barra).
- Cada elo tem três passadas: contorno escuro `#3d1600` (6 px de frente, 7,5 px de lado), metal `#ff8c00` com brilho de 12 px (3,4 / 4,6 px) e um fio de luz `rgba(255,214,140,0.75)` de 1,1 px, deslocado 0,9 px para cima.
- Nas duas pontas de cada trecho há uma argola de raio 6.
- A resolução do canvas acompanha a escala do palco e o `devicePixelRatio`, para não ficar borrada.

## 7. Regras da corrente

**Estado:** `corrente` é uma lista como `['INICIO', 0, 1, 2, 3, 4, 'FIM']`; `turno` é verdadeiro depois que ela fecha.

1. **Puxar:** apertar o botão esquerdo no GeraCorrente. Toca `makechain.wav` enquanto durar, a energia acende no anel e um trecho solto (opacidade 0,9) segue o mouse.
2. **Prender:** passar o mouse sobre um ícone o prende. É **estritamente em sequência**: só a próxima casa ocupada depois da última presa é aceita. Casa vazia é pulada (com gente só em A, C e D, a ordem é A → C → D).
3. **Pular alguém** é recusado: som de recusa e o ícone pisca em vermelho (0,5 s). Passar de novo por quem já está preso não faz nada.
4. Cada personagem preso toca um som diferente, do 1º ao 5º: `new-chain-2`, `3`, `4`, `5`, `6`.
5. Quem **ainda não foi preso fica escurecido** (40% do brilho).
6. **Fechar:** levar o mouse até o FechaCorrente com **todos** os personagens da mesa presos. O turno começa na hora, sem precisar soltar, com o som `boss-form`.
7. Chegar ao FechaCorrente com alguém faltando é recusado: som e a engrenagem pisca em vermelho.
8. **Soltar o mouse no meio do caminho:** a corrente é recolhida (seção 8) e tudo volta ao zero.
9. **Durante o turno**, clicar no GeraCorrente ou no FechaCorrente faz a corrente **estourar** e o turno acaba.
10. Botão direito no GeraCorrente apaga a corrente sem animação, com o som de quebra.
11. Clicar no FechaCorrente sem corrente pronta é recusado.

Ao começar o turno, a página dispara o evento `mesa:turno` no `document`, com a ordem dos personagens em `detail.ordem`.

## 8. Animações da corrente

**Estouro (750 ms).** Cada elo vira uma partícula. Ele sai perpendicular à corrente, para um lado sorteado, a 120–380 px/s, com ±80 px/s de variação e um impulso de 80–240 px/s para cima. Gira até ±9 rad/s e cai com gravidade de 900 px/s². A opacidade é `1 − u²`. Som: `quebra-linha`.

**Recolhimento.** A ponta volta pelo mesmo caminho até o furo do GeraCorrente, acelerando: comprimento visível = `total × (1 − u²)`. Duração: `min(700, 260 + 0,35 × comprimento total)` ms. Som: `tap-click`.

Se o jogador começar outra corrente durante uma dessas animações, ela para na hora.

## 9. Luzes dos anéis

| Anel | Situação | Aparência |
|---|---|---|
| GeraCorrente | Parado | Apagado |
| GeraCorrente | Puxando ou em turno | Bola de luz pulsando a cada 0,6 s + efeito "Briga" + halo tremulando |
| FechaCorrente | Parado | Apagado |
| FechaCorrente | Todos presos, falta fechar | Bola de luz a 80%, pulsando a cada 1,1 s, halo a 50% |
| FechaCorrente | Em turno | Luz forte, ardendo a cada 1,4 s, com halo forte |

**Efeito "Briga"** (canvas `.cp-raios`): três anéis de elos girando em sentidos alternados e se debatendo, com núcleo de luz piscando, raios aleatórios entre os anéis e faíscas. Acende e apaga aos poucos. A imagem da engrenagem fica por cima, então o efeito aparece só pelo furo e pelas aberturas.

O estado da mesa é salvo em `localStorage` e sincronizado entre abas do mesmo navegador por `BroadcastChannel`, os dois com a chave `mesa-grid`.

## 10. Lista de conferência

- [ ] Em 1920×1080, as peças estão nas posições da seção 3; em outra resolução, tudo escala junto.
- [ ] Mesa vazia: nenhuma casa visível, nenhum gancho embaixo, 5 cartas em leque.
- [ ] Clicar nas 5 cartas preenche A, B, C, D e E nessa ordem, e os ganchos de B, C e D sobem.
- [ ] O ícone fica por cima da corrente e dos ganchos.
- [ ] Vida, sanidade e moedas só aparecem com o cursor na mesa e somem ao puxar a corrente.
- [ ] Do GeraCorrente não dá para prender C, D ou E antes de A e B.
- [ ] Não dá para fechar a corrente com alguém faltando.
- [ ] Soltar no meio recolhe a corrente; fechar começa o turno; clicar num dos anéis durante o turno estoura.
- [ ] Arrastar um ícone sobre outro troca os dois e apaga a corrente.
- [ ] No console, `MesaGrid.atualizarPersonagem('kaio', { vida: 0 })` mata o Kaio: a corrente estoura, o ícone some e a carta volta cinza. Com `{ vida: 50 }`, a carta volta a valer.
- [ ] Recarregar a página mantém os personagens nas casas.
- [ ] Nenhum erro no console.

## 11. Código completo

Estrutura da pasta:

```
index.html
mesa.css
mesa.js
imagens/corrente/  gancho-esq.webp  gancho-dir.webp  gancho.webp  gera-corrente.webp  fecha-corrente.webp
imagens/cartas/    chiharu.webp  edward.webp  kaio.webp  edgar.webp  kallias.webp
audios/            makechain.wav  new-chain-6.wav
fontes/            BebasKai.ttf
```

### index.html

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>ARCHIRIDION — MESA</title>
    <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="mesa.css">
</head>
<body>
<div class="janela"><div class="palco" id="palco"></div></div>
<script src="mesa.js"></script>
</body>
</html>
```

### mesa.css

```css
/* ---------- PALCO 1920×1080 + FUNDO ---------- */
html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }
.janela { position: fixed; inset: 0; overflow: clip; background: #000; }
.palco {
    position: absolute; left: 0; top: 0; width: 1920px; height: 1080px;
    transform-origin: 0 0; overflow: clip;
    font-family: 'Bebas Neue', sans-serif; color: #eccaa2;
    user-select: none; -webkit-user-select: none; background: #0b0705;
}
.palco img { -webkit-user-drag: none; }
.cena {
    position: absolute; inset: 0;
    background:
        url('https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/tabuleiro/mesa/fundo-mesa.webp') 0 -394px / 1920px 1920px no-repeat,
        #0b0705;
}
/* efeito de TV (listras + vinheta): só no fundo e na imagem da mesa */
.cena-efeito, .mod-grid .mesa-tela::before {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background:
        repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 3px),
        radial-gradient(ellipse at center, transparent 58%, rgba(0, 0, 0, 0.6) 100%);
}
.cena-efeito { z-index: 1; }
.mod-grid .mesa-tela::before { z-index: 0; border-radius: 18px; }
.cena .pos-tabuleiro { position: absolute; z-index: 2; left: 325.5px; top: 224.7px; width: 1269px; height: 682.6px; }

/* ---------- MESA, CASAS, CORRENTE, GANCHOS, DECK ---------- */
@font-face { font-family: 'Bebas Kai'; src: url('fontes/BebasKai.ttf') format('truetype'); font-display: swap; }
.mod-grid,
.mod-grid * { margin: 0; padding: 0; box-sizing: border-box; user-select: none; }
.mod-grid { font-family: 'Bebas Kai', 'Bebas Neue', sans-serif; }
.mod-grid { position: absolute; inset: 0; }
.mod-grid .mesa-tela {
    position: absolute; inset: 0;
    background: url('https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/tabuleiro/mesa/grid.webp') 0 0 / 100% 100% no-repeat;
    filter: drop-shadow(0 24px 40px rgba(0, 0, 0, 0.75));
}
.mod-grid .board { position: absolute; inset: 0; z-index: 1; }
.mod-grid #linesCanvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
.mod-grid .mesa-sombra {
    position: absolute; left: 0; right: 0; bottom: 0; height: 58%;
    border-radius: 0 0 16px 16px; pointer-events: none;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.55) 32%, rgba(0, 0, 0, 0.82) 68%, rgba(0, 0, 0, 0.92) 100%);
}
.mod-grid .slot {
    position: absolute;
    background: #140b07;
    border-radius: 4px; border: 2px dashed rgba(255, 166, 0, 0.2);
    display: flex; align-items: center; justify-content: center;
    transition: border-color 0.3s ease, background 0.3s ease, box-shadow 0.3s ease, opacity 0.3s ease;
    cursor: pointer;
}
.mod-grid .slot.dimmed { background: #0a0604; border-color: rgba(255, 166, 0, 0.05); }
.mod-grid .slot.slot.dimmed .slot-card,
.mod-grid .slot.slot.dimmed .plus-icon { filter: brightness(0.4); }
.mod-grid .slot:hover { border-color: rgba(255, 166, 0, 0.4); background: #1e140c; }
.mod-grid .slot.drag-over { border-color: #ffa600; background: #2a1c0b; box-shadow: 0 0 15px rgba(255, 166, 0, 0.15); animation: grid-slotPulse 0.8s ease-in-out infinite; }
.mod-grid .slot:not(.has-card) { visibility: hidden; }
.mod-grid.arrastando .slot:not(.has-card) { visibility: visible; }
.mod-grid .slot-card.chegou { animation: peca-chega 0.42s cubic-bezier(0.3, 1.5, 0.5, 1); }
@keyframes peca-chega { from { transform: scale(0.6); opacity: 0.2; } to { transform: scale(1); opacity: 1; } }
.mod-grid .slot.has-card,
.mod-grid .slot.has-card:hover,
.mod-grid .slot.has-card.drag-over { border-color: transparent; background: transparent; box-shadow: none; animation: none; }
.mod-grid .slot.has-card.drag-over .slot-card { filter: brightness(1.25) drop-shadow(0 0 10px rgba(255, 166, 0, 0.7)); }
.mod-grid .slot.fila-frente .slot-card { z-index: 8; }
.mod-grid .slot.fila-frente .slot-card { filter: drop-shadow(0 -5px 7px rgba(0, 0, 0, 0.6)); }
.mod-grid .slot-card {
    width: 100%; height: 100%; border-radius: 0;
    background-size: contain; background-position: center; background-repeat: no-repeat;
    cursor: grab; transition: transform 0.1s; position: relative; z-index: 7; border: none;
}
.mod-grid .slot-card:active { cursor: grabbing; }
.mod-grid .slot-card:hover { transform: scale(1.05); z-index: 10; }
.mod-grid .corrente-mascara { position: absolute; inset: 0; overflow: hidden; border-radius: 16px; pointer-events: none; }
.mod-grid .gancho { position: absolute; z-index: 6; pointer-events: none; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.7)); }
.mod-grid .gancho.gancho-baixo {
    z-index: 1; filter: drop-shadow(0 -6px 8px rgba(0, 0, 0, 0.7));
    transform: translateY(80px) scaleY(-1);
    transition: transform 0.55s cubic-bezier(0.3, 1.45, 0.55, 1);
}
.mod-grid .gancho.gancho-baixo.segurando { transform: translateY(0) scaleY(-1); }
.mod-grid .corrente-ponta { position: absolute; z-index: 5; user-select: none; pointer-events: auto; }
.mod-grid .corrente-ponta img { position: relative; display: block; width: 100%; height: 100%; pointer-events: none; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.7)); transition: filter 0.25s; }
.mod-grid .gera-corrente { cursor: grab; }
.mod-grid .gera-corrente:active { cursor: grabbing; }
.mod-grid .fecha-corrente { cursor: pointer; }
.mod-grid .corrente-ponta:hover img { filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.7)) brightness(1.15); }
.mod-grid .cp-energia {
    position: absolute; border-radius: 50%; pointer-events: none;
    opacity: 0; transform: scale(0.4);
    background:
        radial-gradient(circle, rgba(255, 236, 200, 0.95) 0 14%, rgba(255, 170, 60, 0.9) 30%, rgba(255, 110, 0, 0.55) 48%, rgba(255, 80, 0, 0.18) 62%, transparent 70%);
    box-shadow: 0 0 14px 3px rgba(255, 120, 0, 0.5);
    transition: opacity 0.35s ease, transform 0.35s ease;
}
.mod-grid .cp-energia::after {
    content: ''; position: absolute; inset: 8%; border-radius: 50%;
    background: conic-gradient(from 0deg, transparent 0 8%, rgba(255, 220, 150, 0.9) 10%, transparent 14% 33%, rgba(255, 200, 120, 0.8) 36%, transparent 40% 62%, rgba(255, 230, 170, 0.9) 65%, transparent 69% 100%);
    -webkit-mask: radial-gradient(circle, transparent 0 42%, #000 46% 62%, transparent 66%);
            mask: radial-gradient(circle, transparent 0 42%, #000 46% 62%, transparent 66%);
    animation: energia-gira 0.9s linear infinite;
}
@keyframes energia-gira { to { transform: rotate(360deg); } }
@keyframes energia-pulsa { 0%, 100% { transform: scale(0.92); opacity: 0.85; } 50% { transform: scale(1.08); opacity: 1; } }
.mod-grid .gera-corrente.gerando .cp-energia { opacity: 1; transform: none; animation: energia-pulsa 0.6s ease-in-out infinite; }
.mod-grid .gera-corrente.ligada:not(.gerando) .cp-energia { opacity: 0.55; transform: scale(0.8); }
.mod-grid .fecha-corrente.pronto .cp-energia { opacity: 0.8; transform: scale(0.9); box-shadow: 0 0 16px 4px rgba(255, 130, 0, 0.6); animation: energia-pulsa 1.1s ease-in-out infinite; }
.mod-grid .fecha-corrente.ativo .cp-energia {
    opacity: 1; transform: none;
    box-shadow: 0 0 18px 5px rgba(255, 140, 0, 0.8), inset 0 0 14px 4px rgba(255, 230, 180, 0.6);
    animation: fecha-arde 1.4s ease-in-out infinite;
}
@keyframes fecha-arde { 0%, 100% { transform: scale(1); filter: brightness(1.1); } 50% { transform: scale(1.1); filter: brightness(1.35); } }
.mod-grid .cp-raios { position: absolute; pointer-events: none; }
.mod-grid .cp-brilho {
    position: absolute; border-radius: 50%; pointer-events: none; opacity: 0;
    background: radial-gradient(circle, transparent 0 18%, rgba(255, 190, 100, 0.55) 26%, rgba(255, 130, 20, 0.3) 38%, rgba(255, 100, 0, 0.1) 52%, transparent 68%);
    mix-blend-mode: screen; transition: opacity 0.3s ease;
}
.mod-grid .gera-corrente.gerando .cp-brilho { animation: brilho-briga 0.16s steps(2, jump-none) infinite alternate; }
@keyframes brilho-briga { from { opacity: 0.65; transform: scale(0.94); } to { opacity: 1; transform: scale(1.06); } }
.mod-grid .fecha-corrente.pronto .cp-brilho { opacity: 0.5; }
.mod-grid .fecha-corrente.ativo .cp-brilho { opacity: 1; animation: fecha-clarao 1.4s ease-in-out infinite; }
@keyframes fecha-clarao { 0%, 100% { opacity: 0.85; transform: scale(1); } 50% { opacity: 1; transform: scale(1.12); } }
.mod-grid .fecha-corrente.recusa img { animation: fecha-recusa 0.5s ease; }
@keyframes fecha-recusa { 35% { filter: drop-shadow(0 0 14px rgba(255, 40, 30, 0.95)) sepia(1) saturate(4) hue-rotate(-30deg); } }
.mod-grid .slot-card.recusa { animation: peca-recusa 0.5s ease; }
@keyframes peca-recusa { 35% { filter: drop-shadow(0 0 12px rgba(255, 40, 30, 0.95)) sepia(1) saturate(4) hue-rotate(-30deg) brightness(0.9); } }
.mod-grid .slot-card.morrendo { animation: peca-some 0.7s ease forwards; pointer-events: none; }
@keyframes peca-some { 0% { opacity: 1; filter: none; } 40% { opacity: 1; filter: grayscale(1) brightness(1.6); } 100% { opacity: 0; filter: grayscale(1) brightness(0.2); transform: scale(0.85); } }
.mod-grid .slot-card .peca-info {
    position: absolute; left: 4px; right: 4px; bottom: 4px; height: 44%;
    display: flex; align-items: flex-end; gap: 2px; padding: 0 0 5px 6px;
    background: linear-gradient(180deg, rgba(8, 4, 2, 0) 0%, rgba(8, 4, 2, 0.72) 45%, rgba(8, 4, 2, 0.94) 100%);
    pointer-events: none; z-index: 4;
    font-family: 'Bebas Kai', 'Bebas Neue', sans-serif; font-size: 18px; line-height: 1; letter-spacing: 0.5px;
    text-shadow: 0 1px 2px #000, 0 0 4px rgba(0, 0, 0, 0.8);
    opacity: 0; transition: opacity 0.35s ease;
}
.mod-grid.mouse-na-mesa:not(.puxando-corrente) .slot-card .peca-info { opacity: 1; }
.mod-grid .peca-info .pi-vida { color: #d12a1c; }
.mod-grid .peca-info .pi-sep { color: rgba(236, 202, 162, 0.6); margin: 0 1px; }
.mod-grid .peca-info .pi-san { color: #8455d8; }
.mod-grid .peca-info .pi-moeda { color: #ffc56b; margin-left: 7px; display: inline-flex; align-items: flex-end; gap: 2px; }
.mod-grid .peca-info .pi-moeda img { width: 17px; height: 17px; object-fit: contain; margin-bottom: 1px; filter: drop-shadow(0 1px 1px #000); }
.mod-grid .slot .plus-icon {
    font-size: 36px; color: rgba(255, 166, 0, 0.25); transition: all 0.2s ease;
    pointer-events: none; z-index: 25; position: relative; line-height: 1;
}
.mod-grid .slot:hover .plus-icon { opacity: 0.6; transform: scale(1.1); }
.mod-grid .slot.has-card .plus-icon { display: none; }
@keyframes grid-slotPulse { 0%, 100% { border-color: rgba(255, 166, 0, 0.15); } 50% { border-color: rgba(255, 166, 0, 0.4); } }
.cena .deck-cartas { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 5; }
.cena .carta {
    position: absolute; left: var(--x, 874px); top: var(--y, 1080px);
    padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto;
    transform: rotate(var(--giro, 0deg)); transform-origin: 50% 100%;
    filter: drop-shadow(0 -4px 12px rgba(0, 0, 0, 0.65));
    transition: left 0.45s ease, top 0.45s ease, transform 0.3s ease, opacity 0.3s ease, filter 0.2s ease;
}
.cena .carta img { display: block; width: 100%; height: 100%; pointer-events: none; user-select: none; }
.cena .carta:hover { transform: translateY(-26px) rotate(var(--giro, 0deg)); }
.cena .carta.fora { transform: translateY(110%) rotate(var(--giro, 0deg)); opacity: 0; pointer-events: none; }
.cena .carta.sumida { opacity: 0; transition: none; pointer-events: none; }
.cena .carta.sem-vida { cursor: not-allowed; }
.cena .carta.sem-vida img { filter: grayscale(1) brightness(0.45); }
.cena .carta.sem-vida:hover { transform: rotate(var(--giro, 0deg)); }
.carta-voando { position: absolute; z-index: 60; pointer-events: none; filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.7)); }
```

### mesa.js

```js
(function () {
'use strict';

/* ================= ASSETS ================= */
const SUPA = 'https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/';
const PERSONAGENS = {
    chiharu: { nome: 'CHIHARU DORAGON',    icone: SUPA + 'tabuleiro/pecas-aliados/chiharu-not-speaking.png',     carta: 'imagens/cartas/chiharu.webp', vida: 110, sanidade: 100, moedas: 0 },
    edward:  { nome: 'EDWARD ELIAS',       icone: SUPA + 'tabuleiro/pecas-aliados/edward-not-speaking.png',      carta: 'imagens/cartas/edward.webp',  vida: 120, sanidade: 90,  moedas: 0 },
    kaio:    { nome: 'KAIO THAUAN',        icone: SUPA + 'tabuleiro/pecas-aliados/kaio-thauan-not-speaking.png', carta: 'imagens/cartas/kaio.webp',    vida: 140, sanidade: 80,  moedas: 7 },
    edgar:   { nome: 'EDGAR VANE',         icone: SUPA + 'tabuleiro/pecas-aliados/edgar-not-speaking.png',       carta: 'imagens/cartas/edgar.webp',   vida: 130, sanidade: 70,  moedas: 0 },
    kallias: { nome: 'KALLIAS KRISTALLOS', icone: SUPA + 'tabuleiro/pecas-aliados/kallias-not-speaking.png',     carta: 'imagens/cartas/kallias.webp', vida: 100, sanidade: 110, moedas: 0 }
};
const IMG = {
    ganchoEsq: 'imagens/corrente/gancho-esq.webp',
    ganchoDir: 'imagens/corrente/gancho-dir.webp',
    gancho:    'imagens/corrente/gancho.webp',
    gera:      'imagens/corrente/gera-corrente.webp',
    fecha:     'imagens/corrente/fecha-corrente.webp',
    moeda:     SUPA + 'combate/clash-coin/coroa.png'
};
const SOM = {
    tapClick:    SUPA + 'audios/efeitos/tabuleiro/tap-click.wav',
    quebraLinha: SUPA + 'audios/efeitos/tabuleiro/quebra-linha.wav',
    naoPode:     SUPA + 'audios/efeitos/tabuleiro/nao-pode-marcar.wav',
    turno:       SUPA + 'audios/efeitos/tabuleiro/boss-form.wav',
    makeChain:   'audios/makechain.wav',
    prender: [                                   // 1º, 2º, 3º, 4º e 5º personagem preso
        SUPA + 'audios/efeitos/tabuleiro/new-chain-2.wav',
        SUPA + 'audios/efeitos/tabuleiro/new-chain-3.wav',
        SUPA + 'audios/efeitos/tabuleiro/new-chain-4.wav',
        SUPA + 'audios/efeitos/tabuleiro/new-chain-5.wav',
        'audios/new-chain-6.wav'
    ]
};

/* ================= MEDIDAS (px do palco 1920×1080) ================= */
const MESA = { x: 325.5, y: 224.7, w: 1269, h: 682.6 };
const N_CASAS = 5;                               // A, B, C, D, E
const LADO = 123.9;                              // lado da casa (quadrada)
const PECA = { w: 279, h: 359 };                 // tamanho original dos ganchos / Gera / Fecha
const ESC = { gancho: 0.65, anel: 0.52, baixo: 0.4 };
const ENCAIXE = 12;                              // quanto a casa A/E entra na placa do gancho
const PLACA = 126 / 359;                         // altura do meio da placa do gancho lateral
const POS = {                                    // canto superior esquerdo de cada imagem, na TELA
    ganchoEsq: { x: 300,  y: 732 },
    ganchoDir: { x: 1435, y: 732 },
    gera:      { x: 328,  y: 612 },
    fecha:     { x: 1440, y: 608 },
    baixoY: 858
};
const ANEL = { gera: [189 / 279, 131.5 / 359], fecha: [89 / 279, 131.5 / 359], furo: 84 / 279 };   // centro e diâmetro do furo
const DECK = { escala: 0.42, passo: 125, giro: 7, arco: 10, ordem: ['chiharu', 'edward', 'kaio', 'edgar', 'kallias'] };

/* ================= PALCO ================= */
const palco = document.getElementById('palco');
const Palco = {
    W: 1920, H: 1080, s: 1, ox: 0, oy: 0,
    ajustar() {
        this.s = Math.min(innerWidth / this.W, innerHeight / this.H);
        this.ox = (innerWidth - this.W * this.s) / 2;
        this.oy = (innerHeight - this.H * this.s) / 2;
        palco.style.transform = `translate(${this.ox}px, ${this.oy}px) scale(${this.s})`;
    },
    ponto(e) { return { x: (e.clientX - this.ox) / this.s, y: (e.clientY - this.oy) / this.s }; }
};

/* ================= HTML ================= */
const px = (v) => v.toFixed(1) + 'px';
const caixa = (x, y, w, h) => `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}`;
function htmlMesa() {
    const naMesa = (p) => ({ x: p.x - MESA.x, y: p.y - MESA.y });
    const IW = PECA.w * ESC.gancho, IH = PECA.h * ESC.gancho;
    const AW = PECA.w * ESC.anel,   AH = PECA.h * ESC.anel;
    const BW = PECA.w * ESC.baixo,  BH = PECA.h * ESC.baixo;
    const gE = naMesa(POS.ganchoEsq), gD = naMesa(POS.ganchoDir), ge = naMesa(POS.gera), fe = naMesa(POS.fecha);
    const yBaixo = POS.baixoY - MESA.y;
    const cA = { x: gE.x + IW - ENCAIXE + LADO / 2, y: gE.y + PLACA * IH };
    const cE = { x: gD.x + ENCAIXE - LADO / 2,      y: gD.y + PLACA * IH };
    let casas = '', baixo = '';
    for (let i = 0; i < N_CASAS; i++) {
        const u = i / (N_CASAS - 1), cx = cA.x + (cE.x - cA.x) * u, cy = cA.y + (cE.y - cA.y) * u;
        casas += `<div class="slot fila-frente" data-index="${i}" style="${caixa(cx - LADO / 2, cy - LADO / 2, LADO, LADO)}"></div>`;
        if (i > 0 && i < N_CASAS - 1)
            baixo += `<img class="gancho gancho-baixo" data-index="${i}" src="${IMG.gancho}" alt="" draggable="false" style="${caixa(cx - BW / 2, yBaixo, BW, BH)}">`;
    }
    const furo = ANEL.furo * AW;
    const noAnel = (f, d) => caixa(f[0] * AW - d / 2, f[1] * AH - d / 2, d, d);
    const energia = (f) => `<span class="cp-energia" style="${noAnel(f, furo * 1.55)}"></span>`;
    const brilho  = (f) => `<span class="cp-brilho" style="${noAnel(f, furo * 2.3)}"></span>`;
    return `
<div class="cena">
  <div class="cena-efeito"></div>
  <div class="pos-tabuleiro">
    <div class="mod-grid" id="modGrid">
      <div class="mesa-tela" id="mesaTela">
        <div class="board">
          <div class="mesa-sombra"></div>
          ${casas}
          <div class="corrente-mascara">
            <div class="corrente-ponta gera-corrente" id="gera" data-anel="${ANEL.gera.join(',')}" style="${caixa(ge.x, ge.y, AW, AH)}">
              ${energia(ANEL.gera)}<canvas class="cp-raios" style="${noAnel(ANEL.gera, furo * 2.4)}"></canvas><img src="${IMG.gera}" alt="" draggable="false">${brilho(ANEL.gera)}
            </div>
            <div class="corrente-ponta fecha-corrente" id="fecha" data-anel="${ANEL.fecha.join(',')}" style="${caixa(fe.x, fe.y, AW, AH)}">
              ${energia(ANEL.fecha)}<img src="${IMG.fecha}" alt="" draggable="false">${brilho(ANEL.fecha)}
            </div>
            <img class="gancho" src="${IMG.ganchoEsq}" alt="" draggable="false" style="${caixa(gE.x, gE.y, IW, IH)}">
            <img class="gancho" src="${IMG.ganchoDir}" alt="" draggable="false" style="${caixa(gD.x, gD.y, IW, IH)}">
            ${baixo}
          </div>
          <canvas id="linesCanvas"></canvas>
        </div>
      </div>
    </div>
  </div>
  <div class="deck-cartas" id="deckCartas"></div>
</div>`;
}
palco.innerHTML = htmlMesa();
Palco.ajustar();

/* ================= ESTADO ================= */
const CHAVE = 'mesa-grid';
let casas = Array(N_CASAS).fill(null);           // id do personagem em cada casa
let corrente = [];                               // ['INICIO', 0, 1, 2, …, 'FIM']
let turno = false;
let puxando = null;                              // { recusou, recusouCasa, ultimo } enquanto o mouse puxa
let animacao = null;                             // requestAnimationFrame do estouro / recolhimento
const mortos = new Set(), saindo = new Set();
const voando = new Map();                        // carta voando: id → casa reservada

const raiz = document.getElementById('modGrid');
const mesaTela = document.getElementById('mesaTela');
const slots = [...raiz.querySelectorAll('.slot')];
const inicioEl = document.getElementById('gera');
const fimEl = document.getElementById('fecha');
const canvas = document.getElementById('linesCanvas');
const ctx = canvas.getContext('2d');
const deckEl = document.getElementById('deckCartas');

const canal = ('BroadcastChannel' in window) ? new BroadcastChannel(CHAVE) : null;
function aplicar(e) {
    if (!e || !Array.isArray(e.casas) || e.casas.length !== N_CASAS) return false;
    casas = e.casas; corrente = Array.isArray(e.corrente) ? e.corrente : []; turno = !!e.turno;
    return true;
}
function compartilhar() {
    const e = { casas, corrente, turno };
    try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch (_) {}
    if (canal) canal.postMessage(JSON.parse(JSON.stringify(e)));
}
try { aplicar(JSON.parse(localStorage.getItem(CHAVE))); } catch (_) {}
if (canal) canal.onmessage = (m) => { if (aplicar(m.data)) render(true); };

function tocar(url) {
    if (!url) return;
    try { const a = new Audio(url); a.volume = 0.6; a.play().catch(() => {}); } catch (_) {}
}
const somMake = new Audio(SOM.makeChain); somMake.preload = 'auto'; somMake.volume = 0.7;
function tocarMake() { try { somMake.currentTime = 0; somMake.play().catch(() => {}); } catch (_) {} }
function pararMake() { try { somMake.pause(); } catch (_) {} }

/* ================= DESENHO DA CORRENTE (canvas) ================= */
function centroDe(k) {                           // k = 'INICIO' | 'FIM' | índice da casa
    const el = k === 'INICIO' ? inicioEl : k === 'FIM' ? fimEl : slots[k];
    if (!el) return null;
    const r = el.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    const [fx, fy] = el.dataset.anel ? el.dataset.anel.split(',').map(Number) : [0.5, 0.5];
    return { x: (r.left + fx * r.width - c.left) / Palco.s, y: (r.top + fy * r.height - c.top) / Palco.s };
}
function pontoNoCanvas(e) {
    const c = canvas.getBoundingClientRect();
    return { x: (e.clientX - c.left) / Palco.s, y: (e.clientY - c.top) / Palco.s };
}
function prepararCanvas() {
    const k = Palco.s * (window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.offsetWidth * k));
    canvas.height = Math.max(1, Math.round(canvas.offsetHeight * k));
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
}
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
function desenharLinhas() {
    prepararCanvas();
    slots.forEach(s => s.classList.remove('dimmed'));
    if (corrente.length < 2) return;
    for (let i = 0; i + 1 < corrente.length; i++) {
        const a = centroDe(corrente[i]), b = centroDe(corrente[i + 1]);
        if (a && b) desenharCorrente(a.x, a.y, b.x, b.y);
    }
    slots.forEach((s, i) => { if (!corrente.includes(i)) s.classList.add('dimmed'); });   // quem ainda não foi preso escurece
}

/* ================= ENERGIA: correntes brigando dentro do anel do GeraCorrente ================= */
const Briga = (function () {
    const cv = inicioEl.querySelector('.cp-raios');
    if (!cv) return { ligar() {}, desligar() {} };
    const g = cv.getContext('2d');
    let raf = null, forca = 0, alvo = 0, W = 0, ult = 0;
    const faiscas = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    function medir() {
        W = cv.offsetWidth || 1;
        const k = Palco.s * (window.devicePixelRatio || 1);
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

/* ================= CORRENTE DO TURNO ================= */
const ocupadas = () => casas.map((id, i) => (id && !saindo.has(id)) ? i : -1).filter(i => i >= 0);
const presas = () => corrente.filter(k => typeof k === 'number');
const completa = () => { const o = ocupadas(); return o.length > 0 && o.every(i => corrente.includes(i)); };
function limparCorrente() { corrente = []; turno = false; }
function atualizarPontas() {
    inicioEl.classList.toggle('ligada', corrente.length > 1);
    inicioEl.classList.toggle('gerando', !!puxando || turno);
    fimEl.classList.toggle('ativo', turno);
    fimEl.classList.toggle('pronto', !turno && corrente.length > 1 && completa());
    raiz.classList.toggle('puxando-corrente', !!puxando);
    if (puxando || turno) Briga.ligar(); else Briga.desligar();
}
function comecarTurno() {
    if (corrente[corrente.length - 1] !== 'FIM') corrente.push('FIM');
    turno = true;
    render();
    tocar(SOM.turno);
    document.dispatchEvent(new CustomEvent('mesa:turno', { detail: { ordem: presas().map(i => casas[i]) } }));
}
function soltarCorrente() {                      // botão direito no GeraCorrente: sem animação
    const tinha = corrente.length > 1;
    limparCorrente(); render();
    if (tinha) tocar(SOM.quebraLinha);
}
function recusarFim() {
    tocar(SOM.naoPode);
    fimEl.classList.remove('recusa'); void fimEl.offsetWidth; fimEl.classList.add('recusa');
}
function recusarCasa(slot) {
    tocar(SOM.naoPode);
    const peca = slot.querySelector('.slot-card');
    if (!peca) return;
    peca.classList.remove('recusa'); void peca.offsetWidth; peca.classList.add('recusa');
    setTimeout(() => peca.classList.remove('recusa'), 500);
}
function animar(quadro) {                        // quadro(agora) devolve false quando acabou
    if (animacao) cancelAnimationFrame(animacao);
    const passo = (agora) => {
        if (corrente.length > 1 || puxando) { animacao = null; desenharLinhas(); return; }   // começou outra corrente
        ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
        if (quadro(agora) === false) { animacao = null; return; }
        animacao = requestAnimationFrame(passo);
    };
    animacao = requestAnimationFrame(passo);
}
/* ESTOURO: cada elo vira uma partícula que voa para o lado, gira, cai e some */
function estourarCorrente() {
    const elos = [];
    for (let i = 0; i + 1 < corrente.length; i++) {
        const a = centroDe(corrente[i]), b = centroDe(corrente[i + 1]);
        if (!a || !b) continue;
        const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
        if (dist < 1) continue;
        const ang = Math.atan2(dy, dx), ux = dx / dist, uy = dy / dist;
        const n = Math.max(2, Math.ceil((dist - ELO.L) / ELO.passo) + 1), passo = (dist - ELO.L) / (n - 1);
        for (let k = 0; k < n; k++) {
            const t = ELO.L / 2 + k * passo, lado = Math.random() < 0.5 ? -1 : 1, v = 120 + Math.random() * 260;
            elos.push({
                x: a.x + ux * t, y: a.y + uy * t, ang, deFrente: k % 2 === 0,
                vx: -uy * lado * v + (Math.random() - 0.5) * 160,
                vy: ux * lado * v - 80 - Math.random() * 160,
                va: (Math.random() - 0.5) * 18
            });
        }
    }
    pararDePuxar(); limparCorrente(); render();
    tocar(SOM.quebraLinha);
    if (!elos.length) return;
    const DUR = 750, t0 = performance.now();
    let ult = t0;
    animar((agora) => {
        const dt = Math.min(0.05, (agora - ult) / 1000), u = (agora - t0) / DUR; ult = agora;
        if (u >= 1) return false;
        ctx.save();
        ctx.globalAlpha = 1 - u * u;
        elos.forEach(p => {
            p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.ang += p.va * dt;
            elo(p.x, p.y, p.ang, p.deFrente);
        });
        ctx.restore();
    });
}
/* RECOLHIMENTO: soltou no meio → a ponta volta pelo mesmo caminho até o GeraCorrente */
function recolherCorrente(ultimo) {
    const pts = corrente.map(centroDe).filter(Boolean);
    if (ultimo) pts.push(ultimo);
    limparCorrente(); render();
    const segs = [];
    let total = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
        const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segs.push({ a: pts[i], b: pts[i + 1], d }); total += d;
    }
    if (total < 1) return;
    tocar(SOM.tapClick);
    const DUR = Math.min(700, 260 + total * 0.35), t0 = performance.now();
    animar((agora) => {
        const u = Math.min(1, Math.max(0, (agora - t0) / DUR));
        if (u >= 1) return false;
        let resta = total * (1 - u * u);         // acelera para dentro
        for (const sg of segs) {
            if (resta <= 0) break;
            const f = Math.min(1, resta / sg.d);
            desenharCorrente(sg.a.x, sg.a.y, sg.a.x + (sg.b.x - sg.a.x) * f, sg.a.y + (sg.b.y - sg.a.y) * f);
            resta -= sg.d;
        }
    });
}
function pararDePuxar() {
    if (!puxando) return;
    puxando = null;
    document.removeEventListener('mousemove', puxarMove);
    document.removeEventListener('mouseup', puxarFim);
    pararMake();
}
function puxarMove(e) {
    if (!puxando) return;
    const alvo = document.elementFromPoint(e.clientX, e.clientY);
    const slot = alvo && alvo.closest('.slot.has-card');
    if (slot) {
        const i = +slot.dataset.index, p = presas(), ultimo = p.length ? p[p.length - 1] : -1;
        const proxima = ocupadas().find(k => k > ultimo);
        if (i === proxima) {                     // só a PRÓXIMA casa ocupada pode ser presa
            corrente.push(i);
            render();
            tocar(SOM.prender[presas().length - 1]);
        } else if (i > ultimo && puxando.recusouCasa !== i) { puxando.recusouCasa = i; recusarCasa(slot); }
    } else puxando.recusouCasa = null;
    if (alvo && alvo.closest('#fecha')) {
        if (completa()) { pararDePuxar(); comecarTurno(); return; }
        if (!puxando.recusou) { puxando.recusou = true; recusarFim(); }
    } else puxando.recusou = false;
    const de = centroDe(corrente[corrente.length - 1]), p = pontoNoCanvas(e);
    puxando.ultimo = p;
    desenharLinhas();
    if (de) desenharCorrente(de.x, de.y, p.x, p.y, 0.9);      // trecho solto que segue o mouse
}
function puxarFim() {
    if (!puxando) return;
    const ultimo = puxando.ultimo;
    pararDePuxar();
    recolherCorrente(ultimo);
}
inicioEl.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    if (turno) { estourarCorrente(); return; }
    if (!corrente.length) corrente = ['INICIO'];
    puxando = { recusou: false, recusouCasa: null, ultimo: null };
    tocarMake();
    atualizarPontas();
    document.addEventListener('mousemove', puxarMove);
    document.addEventListener('mouseup', puxarFim);
    puxarMove(e);
});
inicioEl.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); if (corrente.length) soltarCorrente(); });
inicioEl.addEventListener('dragstart', (e) => e.preventDefault());
fimEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (turno) estourarCorrente();
    else if (corrente.length > 1 && completa()) comecarTurno();
    else recusarFim();
});

/* ================= PEÇAS: pôr, tirar, trocar, morrer ================= */
function mudarCasa(i, id) {                      // id = personagem que entra · null = tira quem está lá
    const tinha = corrente.length > 1;
    casas[i] = id;
    limparCorrente(); render();
    tocar(tinha ? SOM.quebraLinha : SOM.tapClick);
}
slots.forEach((slot, i) => {
    slot.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; slot.classList.add('drag-over'); });
    slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
    slot.addEventListener('drop', (e) => {
        e.preventDefault(); slot.classList.remove('drag-over');
        const de = parseInt(e.dataTransfer.getData('text/plain'));
        if (!(de >= 0) || de === i || !casas[de]) return;
        const outra = casas[i], tinha = corrente.length > 1;
        casas[i] = casas[de]; casas[de] = outra;               // casa ocupada → as duas peças trocam
        limparCorrente();
        if (tinha) tocar(SOM.quebraLinha); else if (outra) tocar(SOM.tapClick);
        raiz.classList.remove('arrastando');
        render();
    });
});
function definirMorto(id, morto) {
    if (!morto) { if (mortos.delete(id)) renderDeck(); return; }
    if (!mortos.has(id)) { mortos.add(id); renderDeck(); }
    if (!casas.includes(id) || saindo.has(id)) return;
    if (corrente.length > 1 || puxando) estourarCorrente();   // antes de marcar a peça (o estouro redesenha tudo)
    saindo.add(id);
    const el = raiz.querySelector(`.slot-card[data-id="${id}"]`);
    if (el) el.classList.add('morrendo');
    setTimeout(() => {
        saindo.delete(id);
        const i = casas.indexOf(id);
        if (i < 0) return;
        casas[i] = null;
        if (corrente.includes(i)) limparCorrente();
        render();
    }, 700);
}

/* ================= DECK DE CARTAS ================= */
const CW = 344 * DECK.escala, CH = 510 * DECK.escala;
const cartas = {};
DECK.ordem.forEach(id => {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'carta fora';
    el.style.width = CW + 'px'; el.style.height = CH + 'px';
    el.innerHTML = `<img src="${PERSONAGENS[id].carta}" alt="${PERSONAGENS[id].nome}" draggable="false">`;
    el.addEventListener('click', (e) => { e.stopPropagation(); jogarCarta(id); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    deckEl.appendChild(el);
    cartas[id] = el;
});
const naMao = (id) => !casas.includes(id) && !voando.has(id);
function renderDeck() {
    const mao = DECK.ordem.filter(naMao), meio = (mao.length - 1) / 2;
    DECK.ordem.forEach(id => {
        const el = cartas[id], i = mao.indexOf(id);
        if (i < 0) { el.classList.add('fora'); if (!voando.has(id)) el.classList.remove('sumida'); return; }
        const k = i - meio;                      // 0 = carta do meio
        el.classList.remove('fora', 'sumida');
        el.classList.toggle('sem-vida', mortos.has(id));
        el.title = PERSONAGENS[id].nome + (mortos.has(id) ? ' — sem vida' : '');
        el.style.setProperty('--x', px(Palco.W / 2 + k * DECK.passo - CW / 2));
        el.style.setProperty('--y', px(Palco.H - CH / 2 + DECK.arco * k * k));
        el.style.setProperty('--giro', (k * DECK.giro).toFixed(2) + 'deg');
        el.style.zIndex = String(20 - Math.round(Math.abs(k) * 2));   // a do meio por cima
    });
}
function jogarCarta(id) {
    if (!naMao(id)) return;
    if (mortos.has(id)) { tocar(SOM.naoPode); return; }
    const reservadas = [...voando.values()];
    const livre = casas.findIndex((c, i) => !c && !reservadas.includes(i));
    if (livre < 0) { tocar(SOM.naoPode); return; }
    const el = cartas[id], slot = slots[livre];
    const de = el.getBoundingClientRect(), para = slot.getBoundingClientRect();
    const a = Palco.ponto({ clientX: de.left + de.width / 2, clientY: de.top + de.height / 2 });
    const b = Palco.ponto({ clientX: para.left + para.width / 2, clientY: para.top + para.height / 2 });
    const giro = parseFloat(el.style.getPropertyValue('--giro')) || 0;
    voando.set(id, livre);
    el.classList.add('sumida');
    renderDeck();
    const img = document.createElement('img');
    img.src = PERSONAGENS[id].carta; img.alt = ''; img.className = 'carta-voando'; img.draggable = false;
    Object.assign(img.style, { left: a.x + 'px', top: a.y + 'px', width: CW + 'px', height: CH + 'px' });
    palco.appendChild(img);
    const k = (para.width / Palco.s) / CW, dx = b.x - a.x, dy = b.y - a.y;
    const anim = img.animate([
        { transform: `translate(-50%, -50%) rotate(${giro}deg) scale(1)`, opacity: 1 },
        { transform: `translate(-50%, -50%) translate(${dx * 0.45}px, ${dy * 0.55 - 70}px) rotate(${giro / 3}deg) scale(${(1 + k) / 2 * 1.08})`, opacity: 1, offset: 0.55 },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(0deg) scale(${k})`, opacity: 0 }
    ], { duration: 560, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    anim.onfinish = anim.oncancel = () => {
        img.remove();
        voando.delete(id);
        if (!casas[livre] && !casas.includes(id)) {
            mudarCasa(livre, id);
            const peca = slot.querySelector('.slot-card');
            if (peca) peca.classList.add('chegou');
        } else render();
    };
}

/* ================= RENDER ================= */
function htmlInfo(p) {
    return `<span class="pi-vida">${p.vida}</span><span class="pi-sep">/</span><span class="pi-san">${p.sanidade}</span>`
         + `<span class="pi-moeda"><img src="${IMG.moeda}" alt="">${p.moedas == null ? '—' : p.moedas}</span>`;
}
function render(semCompartilhar) {
    slots.forEach((slot, i) => {
        const id = casas[i];
        slot.innerHTML = '';
        slot.classList.toggle('has-card', !!id);
        if (!id) { slot.innerHTML = '<span class="plus-icon">+</span>'; return; }
        const peca = document.createElement('div');
        peca.className = 'slot-card';
        peca.dataset.id = id;
        peca.draggable = true;
        peca.style.backgroundImage = `url(${PERSONAGENS[id].icone})`;
        peca.innerHTML = `<div class="peca-info">${htmlInfo(PERSONAGENS[id])}</div>`;
        peca.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); mudarCasa(i, null); });
        peca.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move';
            peca.style.opacity = '0.5'; raiz.classList.add('arrastando');
        });
        peca.addEventListener('dragend', () => {
            peca.style.opacity = '1'; raiz.classList.remove('arrastando');
            slots.forEach(s => s.classList.remove('drag-over'));
        });
        slot.appendChild(peca);
    });
    atualizarPontas();
    desenharLinhas();
    raiz.querySelectorAll('.gancho-baixo').forEach(g => {
        const id = casas[+g.dataset.index];
        g.classList.toggle('segurando', !!id && !saindo.has(id));
    });
    renderDeck();
    if (!semCompartilhar) compartilhar();
}

/* ================= INÍCIO ================= */
mesaTela.addEventListener('mouseenter', () => raiz.classList.add('mouse-na-mesa'));
mesaTela.addEventListener('mouseleave', () => raiz.classList.remove('mouse-na-mesa'));
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());
let redesenho = null;
window.addEventListener('resize', () => { Palco.ajustar(); clearTimeout(redesenho); redesenho = setTimeout(desenharLinhas, 120); });

/* muda vida / sanidade / moedas de alguém; vida 0 → morre, vida > 0 → a carta volta a valer */
function atualizarPersonagem(id, dados) {
    Object.assign(PERSONAGENS[id], dados);
    const info = raiz.querySelector(`.slot-card[data-id="${id}"] .peca-info`);
    if (info) info.innerHTML = htmlInfo(PERSONAGENS[id]);
    definirMorto(id, PERSONAGENS[id].vida === 0);
}
window.MesaGrid = { atualizarPersonagem };
render(true);
})();
```
