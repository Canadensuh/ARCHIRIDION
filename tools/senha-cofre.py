"""
Define a senha do Cofre de Edgar direto no banco (função definir_senha_cofre).
A senha NÃO é gravada em nenhum arquivo: vai só para o Supabase, já criptografada lá.

Uso (na pasta do projeto):
    python tools/senha-cofre.py          pergunta a senha (não aparece na tela)
    python tools/senha-cofre.py 1234     usa a senha informada

Precisa do .env com SUPABASE_URL e SUPABASE_SECRET_KEY.
"""
import getpass
import json
import os
import sys
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

env = {}
with open(os.path.join(RAIZ, '.env'), encoding='utf-8') as f:
    for linha in f:
        linha = linha.strip()
        if linha and not linha.startswith('#') and '=' in linha:
            k, v = linha.split('=', 1)
            env[k.strip()] = v.strip().strip('"').strip("'")

url = env.get('SUPABASE_URL', '').rstrip('/')
for s in ('/rest/v1', '/storage/v1', '/auth/v1'):
    if url.endswith(s):
        url = url[: -len(s)]
chave = env.get('SUPABASE_SECRET_KEY') or env.get('SUPABASE_SERVICE_ROLE_KEY', '')

senha = sys.argv[1] if len(sys.argv) > 1 else getpass.getpass('Nova senha do cofre (4 dígitos): ')
if not (senha.isdigit() and len(senha) == 4):
    print('ERRO: a senha precisa ter exatamente 4 dígitos.')
    sys.exit(1)

req = urllib.request.Request(
    f'{url}/rest/v1/rpc/definir_senha_cofre',
    data=json.dumps({'p_senha': senha}).encode(),
    method='POST',
    headers={'apikey': chave, 'Authorization': f'Bearer {chave}', 'Content-Type': 'application/json'},
)
try:
    with urllib.request.urlopen(req, timeout=30) as r:
        print('Senha do cofre atualizada.' if r.status in (200, 204) else f'Resposta inesperada: {r.status}')
except urllib.error.HTTPError as e:
    corpo = e.read().decode('utf-8', 'replace')
    if 'definir_senha_cofre' in corpo and ('Could not find' in corpo or 'PGRST202' in corpo):
        print('ERRO: a função ainda não existe. Rode supabase/migracoes/002_cofre_edgar.sql no SQL Editor primeiro.')
    else:
        print(f'ERRO {e.code}: {corpo[:300]}')
    sys.exit(1)
