# assets-supabase

Assets que vão para o **Supabase Storage**, no bucket público `assets`. A estrutura das pastas aqui é a mesma que fica no bucket. A lista completa, com descrição e uso de cada arquivo, está em [manifest.json](manifest.json).

```
assets-supabase/
├── marca/                         logos e ícone do site
│   ├── arc.ico                        ← ARC.ico (logo quadrada, favicon)
│   ├── archiridion-o-rpg-logo.png     ← ARCHIRIDION O RPG Logo.png (logo grande do centro)
│   └── mapleprojectseries-logo.png    ← MapleProjectSeries Logo.png
├── tela-inicial/
│   ├── botoes/                    tudo que é clicável
│   │   ├── botao-main-menu.png        ← Button Main Menu.png (fundo de JOGAR, CONTRATOS…)
│   │   ├── news-botao-esquerda.png    ← Left_Button.png (anúncio anterior)
│   │   └── news-botao-direita.png     ← Right_Button.png (próximo anúncio)
│   └── graficos/                  peças visuais (não clicáveis)
│       ├── gancho.png                 ← Gancho.png (segura o NEWS e a logo da Maple)
│       ├── news-borda-anuncios.png    ← Adverts_Border.png (borda dos anúncios)
│       ├── news-selo-novo.png         ← New_Info.png (balão NEW!)
│       ├── suporte-mac.png            ← SUPORTE MAC.png (suporte grande do topo)
│       └── suporte-fem.png            ← SUPORTE FEM.png (os 5 suportes dos botões)
└── audios/
    ├── musicas/                   trilhas (ex.: música do MAIN MENU)
    └── efeitos/                   sons de clique, hover, erro…
```

## Regras de nome

- Use letras minúsculas, sem acento e com hífen no lugar de espaço (`botao-main-menu.png`). Com espaço ou acento, a URL do Supabase vira `%20`/`%C3%A3` e quebra com facilidade.
- Pastas por **tela** (`tela-inicial/`, `contratos/`, `mercado/`…), separadas por **tipo** (`botoes/`, `graficos/`). Áudios ficam em `audios/`, porque várias telas usam os mesmos.
- O nome original do arquivo fica registrado em `manifest.json` (`nome_original`).

## URL pública de cada arquivo

```
https://<SEU-PROJETO>.supabase.co/storage/v1/object/public/assets/<caminho>
ex.: …/public/assets/tela-inicial/graficos/gancho.png
```

## Limites do plano grátis

1 GB de armazenamento no total, 50 MB por arquivo e 10 GB de tráfego por mês.

## Assets da MESA (vindos do Cloudinary)

Em 2026-12-05 todos os assets que a mesa usava no Cloudinary foram copiados para cá com `tools/migrar-cloudinary.py`. O código passou a usar `CATALOGO.A('pasta/arquivo')`. O mapa de cada URL antiga para a nova está em `tools/migracao-cloudinary.json`.

```
interface/    digitos/ niveis/ botoes/ paineis/ ganchos/ lifebar/ lunacy/ anotacoes/
combate/      dados/ clash-coin/ (contador/) efeitos/ tipos-de-dano/ moedas/ resultados/
pecados/      painel/ (ícones do painel lateral) · tabela/ (ícones da tabela de perícias)
itens/        ícones do catálogo de itens do inventário
tabuleiro/    pecas-aliados/ · pecas-inimigos/ · mesa/ (fundo-mesa.webp + grid.webp, da cena MESA do OBS)
personagens/<slug>/   retrato, dossie/, identidades/, armas/, reliquias/, itens/
audios/efeitos/       interface/ lifebar/ clash-coin/ dados/ dossie/ tabuleiro/ personagens/<slug>/
```
