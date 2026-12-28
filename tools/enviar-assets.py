"""
Envia a pasta assets-supabase/ para o Supabase Storage (bucket do manifest.json).

Uso (na pasta do projeto):
    python tools/enviar-assets.py            envia tudo (substitui arquivos que já existem)
    python tools/enviar-assets.py --teste    só lista o que seria enviado
    python tools/enviar-assets.py tabuleiro/mesa   envia só essa pasta (ou arquivo)

Lê do arquivo .env (na raiz do projeto, NUNCA vai para o GitHub):
    SUPABASE_URL=https://xxxx.supabase.co
    SUPABASE_SECRET_KEY=...   (chave service_role / secret — Project Settings → API Keys)

Só usa a biblioteca padrão do Python (não precisa instalar nada).
"""
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTA = os.path.join(RAIZ, 'assets-supabase')
IGNORAR = {'manifest.json', 'README.md', '.gitkeep', 'desktop.ini', 'Thumbs.db'}

mimetypes.add_type('image/x-icon', '.ico')
mimetypes.add_type('image/webp', '.webp')
mimetypes.add_type('audio/mpeg', '.mp3')
mimetypes.add_type('audio/ogg', '.ogg')


def ler_env():
    env = {}
    caminho = os.path.join(RAIZ, '.env')
    if os.path.exists(caminho):
        with open(caminho, encoding='utf-8') as f:
            for linha in f:
                linha = linha.strip()
                if not linha or linha.startswith('#') or '=' not in linha:
                    continue
                k, v = linha.split('=', 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    env.update({k: v for k, v in os.environ.items() if k.startswith('SUPABASE_')})
    return env


def arquivos():
    for pasta, _, nomes in os.walk(PASTA):
        for nome in sorted(nomes):
            if nome in IGNORAR:
                continue
            completo = os.path.join(pasta, nome)
            yield completo, os.path.relpath(completo, PASTA).replace(os.sep, '/')


def pedir(metodo, url, chave, corpo=None, tipo=None, extra=None):
    cab = {'apikey': chave, 'Authorization': f'Bearer {chave}'}
    if tipo:
        cab['Content-Type'] = tipo
    cab.update(extra or {})
    req = urllib.request.Request(url, data=corpo, method=metodo, headers=cab)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8', 'replace')


def main():
    teste = '--teste' in sys.argv
    with open(os.path.join(PASTA, 'manifest.json'), encoding='utf-8') as f:
        bucket = json.load(f).get('bucket', 'assets')

    # caminhos/pastas passados na linha de comando → envia só eles
    filtros = [a.strip('/').replace('\\', '/') for a in sys.argv[1:] if not a.startswith('--')]
    lista = [(c, p) for c, p in arquivos()
             if not filtros or any(p == f or p.startswith(f + '/') for f in filtros)]
    total_kb = sum(os.path.getsize(a) for a, _ in lista) // 1024
    print(f'Bucket: {bucket} · {len(lista)} arquivos · {total_kb} KB')

    if teste:
        for completo, caminho in lista:
            print(f'  {os.path.getsize(completo) // 1024:>6} KB  {caminho}')
        return 0

    env = ler_env()
    # aceita tanto a Project URL quanto a URL da Data API (…/rest/v1/)
    url = env.get('SUPABASE_URL', '').strip().rstrip('/')
    for sufixo in ('/rest/v1', '/storage/v1', '/auth/v1'):
        if url.endswith(sufixo):
            url = url[: -len(sufixo)]
    chave = env.get('SUPABASE_SECRET_KEY') or env.get('SUPABASE_SERVICE_ROLE_KEY', '')
    if not url or not chave:
        print('ERRO: preencha SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env (veja .env.example).')
        return 1

    st, corpo = pedir('GET', f'{url}/storage/v1/bucket/{bucket}', chave)
    if st != 200:
        print(f'ERRO ao acessar o bucket "{bucket}" ({st}): {corpo}')
        return 1
    publico = json.loads(corpo).get('public')
    print(f'Bucket encontrado · {"PÚBLICO" if publico else "PRIVADO"}')

    erros = 0
    for completo, caminho in lista:
        tipo = mimetypes.guess_type(completo)[0] or 'application/octet-stream'
        with open(completo, 'rb') as f:
            dados = f.read()
        alvo = f'{url}/storage/v1/object/{bucket}/{urllib.parse.quote(caminho)}'
        st, corpo = pedir('POST', alvo, chave, dados, tipo, {'x-upsert': 'true', 'cache-control': '3600'})
        ok = st in (200, 201)
        erros += 0 if ok else 1
        print(f'  {"OK  " if ok else "ERRO"} {caminho}' + ('' if ok else f'  ({st}) {corpo[:160]}'))

    if publico:
        print(f'\nURL pública: {url}/storage/v1/object/public/{bucket}/<caminho>')
    print(f'\n{len(lista) - erros} enviados · {erros} com erro')
    return 1 if erros else 0


if __name__ == '__main__':
    sys.exit(main())
