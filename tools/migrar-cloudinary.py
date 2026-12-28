"""
Migra para o Supabase todos os assets do Cloudinary usados pela MESA.

  1. Acha cada asset do Cloudinary em mesa/ (I('...'), S('...') e URLs inteiras).
  2. Decide a pasta pelo lugar onde ele aparece no código (ex.: CATALOGO.DICE → combate/dados/).
  3. Baixa para assets-supabase/<pasta>/<nome-limpo>.<ext>  (nomes sem acento e sem o sufixo do Cloudinary).
  4. Com --reescrever, troca no código I('...')/S('...') por A('<caminho>') e as URLs inteiras pela do Supabase.
  5. Grava tools/migracao-cloudinary.json (de → para) e acrescenta os arquivos ao manifest.json.

Uso (na pasta do projeto):
    python tools/migrar-cloudinary.py --teste        só mostra o plano
    python tools/migrar-cloudinary.py                baixa
    python tools/migrar-cloudinary.py --reescrever   baixa e troca as URLs no código
Depois: python tools/enviar-assets.py
"""
import json
import os
import re
import sys
import unicodedata
import urllib.parse
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, 'assets-supabase')
CDN = 'https://res.cloudinary.com/ddzhvrcai/'
SUPA = 'https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/'
ARQUIVOS = ['mesa/ficha/catalogo.js', 'mesa/ficha/ficha.js', 'mesa/ficha/ficha.css']
ARQUIVOS += ['mesa/' + n for n in sorted(os.listdir(os.path.join(RAIZ, 'mesa'))) if n.endswith('.html')]

# caminho de chaves no código → pasta no bucket (o prefixo mais longo vence)
PASTAS = [
    ('IMG.DIGITOS',            'interface/digitos'),
    ('IMG.X',                  'interface/digitos'),
    ('IMG.NIVEL',              'interface/niveis'),
    ('IMG.DANO',               'combate/tipos-de-dano'),
    ('IMG.CLASH.CONTADOR',     'combate/clash-coin/contador'),
    ('IMG.CLASH',              'combate/clash-coin'),
    ('IMG.CRITICO',            'combate/resultados'),
    ('IMG.EVADE',              'combate/resultados'),
    ('IMG.SEM',                'combate/resultados'),
    ('IMG.ARC_COIN',           'combate/moedas'),
    ('IMG.COIN_PRESET',        'combate/moedas'),
    ('IMG.BARRAS',             'interface/lifebar'),
    ('IMG.TV_BG',              'interface/paineis'),
    ('IMG.DADOS_FUNDO',        'combate/dados'),
    ('IMG.LUNACY',             'interface/lunacy'),
    ('IMG.PAPEL',              'interface/anotacoes'),
    ('IMG.GANCHO',             'interface/ganchos'),
    ('GRID.ALIADOS',           'tabuleiro/pecas-aliados'),
    ('GRID.INIMIGOS',          'tabuleiro/pecas-inimigos'),
    ('GRID.SONS',              'audios/efeitos/tabuleiro'),
    ('GRID.NUMEROS',           'interface/digitos'),
    ('GRID.COIN_ICON',         'combate/moedas'),
    ('GRID.X_ICON',            'interface/digitos'),
    ('GRID.SHIELD_ICON',       'combate/tipos-de-dano'),
    ('GRID',                   'interface/botoes'),
    ('SONS.clash',             'audios/efeitos/clash-coin'),
    ('SONS.coin',              'audios/efeitos/clash-coin'),
    ('SONS.dossie',            'audios/efeitos/dossie'),
    ('SONS.dado',              'audios/efeitos/dados'),
    ('SONS.vida',              'audios/efeitos/lifebar'),
    ('SONS.sanidade',          'audios/efeitos/lifebar'),
    ('SONS.escudo',            'audios/efeitos/lifebar'),
    ('SONS.stagger',           'audios/efeitos/lifebar'),
    ('SONS.reliquia',          'audios/efeitos/lifebar'),
    ('SONS.critical',          'audios/efeitos/lifebar'),
    ('SONS.reset',             'audios/efeitos/lifebar'),
    ('SONS',                   'audios/efeitos/interface'),
    ('ASSETS.EFFECT',          'combate/efeitos'),
    ('ASSETS.SIN_PANEL_ICON',  'pecados/painel'),
    ('ASSETS.SIN_TABLE_ICON',  'pecados/tabela'),
    ('ASSETS.MAIN_BG',         'interface/paineis'),
    ('ASSETS.SLOT_BG',         'interface/paineis'),
    ('ASSETS.CARD_BG',         'interface/paineis'),
    ('ASSETS.SKILL_BADGE_BG',  'interface/paineis'),
    ('ASSETS.CONFIRM_DIALOG_BG', 'interface/paineis'),
    ('ASSETS',                 'interface/botoes'),
    ('DICE',                   'combate/dados'),
    ('ITEMS_CATALOG',          'itens'),
]


def pasta_para(caminho_chaves, arquivo):
    if arquivo.endswith('.html'):                       # dados de um personagem
        slug = os.path.basename(arquivo)[:-5]
        base = f'personagens/{slug}'
        if re.search(r'Sound|SOM_|som|switch', caminho_chaves):
            return f'audios/efeitos/personagens/{slug}'
        for chave, sub in (('dossie.identidades', 'identidades'), ('dossie', 'dossie'),
                           ('armas', 'armas'), ('reliquias', 'reliquias'), ('itensFixos', 'itens')):
            if chave in caminho_chaves:
                return f'{base}/{sub}'
        return base
    if arquivo.endswith('.css'):
        return 'interface/paineis'
    melhor = None
    for prefixo, pasta in PASTAS:
        if caminho_chaves == prefixo or caminho_chaves.startswith(prefixo):
            if not melhor or len(prefixo) > len(melhor[0]):
                melhor = (prefixo, pasta)
    return melhor[1] if melhor else 'outros'


def caminhos_de_chaves(src):
    """Para cada posição do texto, a pilha de chaves ({ e [) onde ela está."""
    pilha, resultado, i, n = [], {}, 0, len(src)
    while i < n:
        c = src[i]
        if c in '\'"':
            j = i + 1
            while j < n and src[j] != c:
                j += 2 if src[j] == '\\' else 1
            resultado[i] = list(pilha)
            i = j + 1
            continue
        if src.startswith('//', i):
            i = src.find('\n', i)
            i = n if i < 0 else i
            continue
        if src.startswith('/*', i):
            i = src.find('*/', i) + 2
            continue
        if c in '{[':
            antes = src[max(0, i - 80):i]
            m = re.search(r'([A-Za-z_$][\w$]*|\d+)\s*[:=]\s*$', antes)
            pilha.append(m.group(1) if m else '')
        elif c in '}]':
            if pilha:
                pilha.pop()
        i += 1
    return resultado


# chaves que não descrevem o arquivo (aí vale o nome original do Cloudinary)
CHAVES_GENERICAS = {'image', 'imagem', 'icon', 'icone', 'fundo', 'som', 'attackSound', 'dodgeSound',
                    'shiftSound', 'switchSound', 'audioUse'}


def limpar_nome(publico, chave):
    base, ext = os.path.splitext(urllib.parse.unquote(publico.split('/')[-1]))
    base = re.sub(r'(_[a-z0-9]{6})+$', '', base)       # sufixos aleatórios do Cloudinary
    if chave and not chave.isdigit() and chave not in CHAVES_GENERICAS:
        base = chave                                     # ex.: AUMENTO_CURA_GRUPO, vidaMais, COROA
    base = unicodedata.normalize('NFKD', base).encode('ascii', 'ignore').decode()
    base = re.sub(r'([a-z0-9])([A-Z])', r'\1-\2', base)
    base = re.sub(r'[^A-Za-z0-9]+', '-', base).strip('-').lower() or 'asset'
    return base, ext.lower()


def achar_ocorrencias():
    """Lista (arquivo, início, fim, tipo, publico, caminho_chaves, chave)."""
    achados = []
    for rel in ARQUIVOS:
        src = open(os.path.join(RAIZ, rel), encoding='utf-8').read()
        chaves = caminhos_de_chaves(src) if not rel.endswith('.css') else {}
        for m in re.finditer(r"\b([IS])\('(v\d+/[^']+)'\)", src):
            tipo = 'image' if m.group(1) == 'I' else 'video'
            pilha = chaves.get(m.start() + 2, [])
            antes = src[max(0, m.start() - 60):m.start()]
            k = re.search(r'([A-Za-z_$][\w$]*|\d+)\s*[:=]\s*$', antes)
            chave = k.group(1) if k else ''
            caminho = '.'.join([p for p in pilha if p and not p.isdigit() or p.isdigit()] + ([chave] if chave else []))
            caminho = re.sub(r'^(CATALOGO|FICHA)\.', '', caminho)
            achados.append((rel, m.start(), m.end(), tipo, m.group(2), caminho, chave))
        for m in re.finditer(re.escape(CDN) + r"(image|video)/upload/(v\d+/[^'\"\)\s`]+)", src):
            achados.append((rel, m.start(), m.end(), m.group(1), m.group(2), 'css', ''))
    return achados


def main():
    teste = '--teste' in sys.argv
    reescrever = '--reescrever' in sys.argv
    achados = achar_ocorrencias()

    plano, usados = {}, set()                  # (tipo, publico) → caminho no bucket
    for rel, _, _, tipo, publico, caminho, chave in achados:
        if (tipo, publico) in plano:
            continue
        pasta = pasta_para(caminho, rel)
        if pasta.startswith('personagens/') and tipo == 'video':
            pasta = 'audios/efeitos/personagens/' + pasta.split('/')[1]
        base, ext = limpar_nome(publico, chave)
        destino, k = f'{pasta}/{base}{ext}', 2
        while destino in usados:
            destino, k = f'{pasta}/{base}-{k}{ext}', k + 1
        usados.add(destino)
        plano[(tipo, publico)] = destino

    print(f'{len(achados)} ocorrências · {len(plano)} arquivos diferentes')
    if teste:
        for (tipo, publico), destino in sorted(plano.items(), key=lambda x: x[1]):
            print(f'  {destino:<62} ← {publico}')
        return 0

    erros = 0
    for (tipo, publico), destino in plano.items():
        alvo = os.path.join(DESTINO, *destino.split('/'))
        if os.path.exists(alvo) and os.path.getsize(alvo) > 0:
            continue
        os.makedirs(os.path.dirname(alvo), exist_ok=True)
        url = f'{CDN}{tipo}/upload/{publico}'
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=60) as r:
                dados = r.read()
            with open(alvo, 'wb') as f:
                f.write(dados)
            print(f'  OK   {destino}  ({len(dados) // 1024} KB)')
        except Exception as e:                     # noqa: BLE001
            erros += 1
            print(f'  ERRO {destino}  ← {url}  ({e})')

    mapa = {f'{CDN}{t}/upload/{p}': SUPA + urllib.parse.quote(d) for (t, p), d in plano.items()}
    with open(os.path.join(RAIZ, 'tools', 'migracao-cloudinary.json'), 'w', encoding='utf-8') as f:
        json.dump(mapa, f, ensure_ascii=False, indent=1)

    man_path = os.path.join(DESTINO, 'manifest.json')
    man = json.load(open(man_path, encoding='utf-8'))
    ja = {a['caminho'] for a in man['assets']}
    for (t, p), d in sorted(plano.items(), key=lambda x: x[1]):
        if d not in ja:
            man['assets'].append({'id': d.rsplit('.', 1)[0].replace('/', '-'), 'caminho': d,
                                  'nome_original': urllib.parse.unquote(p.split('/')[-1]),
                                  'tipo': 'audio' if t == 'video' else 'imagem',
                                  'origem': f'{CDN}{t}/upload/{p}', 'uso': ['mesa']})
    with open(man_path, 'w', encoding='utf-8') as f:
        json.dump(man, f, ensure_ascii=False, indent=2)
        f.write('\n')

    if reescrever and not erros:
        por_arquivo = {}
        for oc in achados:
            por_arquivo.setdefault(oc[0], []).append(oc)
        for rel, ocs in por_arquivo.items():
            caminho = os.path.join(RAIZ, rel)
            src = open(caminho, encoding='utf-8').read()
            for _, ini, fim, tipo, publico, onde, _ in sorted(ocs, key=lambda o: -o[1]):
                d = plano[(tipo, publico)]
                novo = SUPA + urllib.parse.quote(d) if onde == 'css' else f"A('{d}')"
                src = src[:ini] + novo + src[fim:]
            with open(caminho, 'w', encoding='utf-8', newline='') as f:
                f.write(src)
            print(f'  reescrito {rel} ({len(ocs)} trocas)')
    print(f'\n{len(plano) - erros} prontos · {erros} com erro')
    return 1 if erros else 0


if __name__ == '__main__':
    sys.exit(main())
