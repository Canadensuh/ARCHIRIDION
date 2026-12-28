"""
Assets das fichas de Edward, Chiharu, Edgar e Kallias (2026-12-20).

  1. Baixa do Cloudinary os assets que ainda não estavam no Supabase
     (retratos, selos, relíquias, armas e sons) para assets-supabase/.
  2. Converte os assets novos da pasta Desktop/Claude (Shift_Button, Position,
     SkipTurn, Turno) para webp em assets-supabase/interface/.
  3. Acrescenta tudo em tools/migracao-cloudinary.json.

Uso (na pasta do projeto):
    python tools/migrar-personagens.py
Depois: python tools/enviar-assets.py personagens interface/turno interface/armas combate/efeitos/afundado.png interface/icones audios/efeitos/personagens
"""
import json
import os
import sys
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, 'assets-supabase')
CDN = 'https://res.cloudinary.com/ddzhvrcai/'
SUPA = 'https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/'
CLAUDE = os.path.join(os.path.dirname(RAIZ), 'Claude')

BAIXAR = {
    # retratos (canto superior esquerdo da ficha)
    'image/upload/v1785646761/EDWARD_SQUARE_vgqjvg.png':   'personagens/edward-elias/edward-square.png',
    'image/upload/v1785646770/CHIHARU_SQUARE_ytpu0f.png':  'personagens/chiharu-doragon/chiharu-square.png',
    'image/upload/v1785646782/EDGAR_SQUARE_kbrwit.png':    'personagens/edgar-vane/edgar-square.png',
    'image/upload/v1785646792/KALLIAS_SQUARE_tbwvwy.png':  'personagens/kallias-kristallos/kallias-square.png',
    # selos (1º item fixo do inventário)
    'image/upload/v1791413582/29-Astaroth_seal_hxtpgp.png': 'personagens/edward-elias/itens/29-astaroth-seal.png',
    'image/upload/v1791413582/70-Seere_seal01_xw8wwg.png':  'personagens/chiharu-doragon/itens/70-seere-seal.png',
    'image/upload/v1791413582/30-Forneus_seal_fqywtn.png':  'personagens/edgar-vane/itens/30-forneus-seal.png',
    'image/upload/v1791413582/05-Marbas_seal_ns75hj.png':   'personagens/kallias-kristallos/itens/05-marbas-seal.png',
    # relíquias e armas
    'image/upload/v1790038023/Compulsive_Knot_ioxevr.png': 'personagens/edward-elias/reliquias/no-compulsivo.png',
    'image/upload/v1788037099/Portrait_xfdf89.png':        'personagens/edgar-vane/reliquias/retrato-sem-cabeca.png',
    'image/upload/v1784942768/ARMA1_gwogtf.png':           'personagens/edgar-vane/armas/arma1.png',
    'image/upload/v1784942768/ARMA2_psja2a.png':           'personagens/edgar-vane/armas/arma2.png',
    # ícones dos textos das relíquias
    'image/upload/v1778890149/Afundado_ca8vtv.png':        'combate/efeitos/afundado.png',
    'image/upload/v1768954652/SANITY_spfg8q.png':          'interface/icones/sanidade.png',
    # sons
    'video/upload/v1790038761/compulsive_knot_cg1rq2.wav': 'audios/efeitos/personagens/edward-elias/no-compulsivo.wav',
    'video/upload/v1778894324/picture_real_die_v5paxs.wav': 'audios/efeitos/personagens/edgar-vane/retrato-sem-cabeca.wav',
    'video/upload/v1778894459/036_meursault_base_skill3-4_a_v1_pkquhb.wav': 'audios/efeitos/personagens/edgar-vane/bastiao-1.wav',
    'video/upload/v1778894450/036_meursault_base_skill3-1_a_v1_gqhnvj.wav': 'audios/efeitos/personagens/edgar-vane/bastiao-2.wav',
    'video/upload/v1784942778/aa_fire_05_kbexgf.wav':      'audios/efeitos/personagens/edgar-vane/parabellum-1.wav',
    'video/upload/v1784942778/aa_fire_big_01_gddlis.wav':  'audios/efeitos/personagens/edgar-vane/parabellum-2.wav',
}

NOVOS = {   # Desktop/Claude/<nome>.png → webp
    'Shift_Button': 'interface/armas/shift-button.webp',
    'Position':     'interface/turno/position.webp',
    'SkipTurn':     'interface/turno/skip-turn.webp',
    'Turno':        'interface/turno/turno.webp',
}


def main():
    mapa_arq = os.path.join(RAIZ, 'tools', 'migracao-cloudinary.json')
    with open(mapa_arq, encoding='utf-8') as f:
        mapa = json.load(f)
    erros = 0
    for origem, caminho in BAIXAR.items():
        alvo = os.path.join(DESTINO, *caminho.split('/'))
        os.makedirs(os.path.dirname(alvo), exist_ok=True)
        if not os.path.exists(alvo):
            try:
                req = urllib.request.Request(CDN + origem, headers={'User-Agent': 'archiridion-migracao'})
                with urllib.request.urlopen(req, timeout=60) as r, open(alvo, 'wb') as f:
                    f.write(r.read())
            except Exception as e:
                print(f'  ERRO {caminho}: {e}')
                erros += 1
                continue
        print(f'  ok   {caminho}  ({os.path.getsize(alvo) // 1024} KB)')
        mapa[CDN + origem] = SUPA + caminho

    from PIL import Image
    for nome, caminho in NOVOS.items():
        alvo = os.path.join(DESTINO, *caminho.split('/'))
        os.makedirs(os.path.dirname(alvo), exist_ok=True)
        Image.open(os.path.join(CLAUDE, nome + '.png')).convert('RGBA').save(alvo, 'WEBP', quality=92, method=6)
        print(f'  ok   {caminho}  ({os.path.getsize(alvo) // 1024} KB)')

    with open(mapa_arq, 'w', encoding='utf-8') as f:
        json.dump(mapa, f, ensure_ascii=False, indent=2)
    return 1 if erros else 0


if __name__ == '__main__':
    sys.exit(main())
