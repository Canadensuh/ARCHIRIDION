"""
Confere se o projeto Supabase está pronto para o ARCHIRIDION.
Uso:  python tools/verificar-supabase.py
Lê SUPABASE_URL e SUPABASE_SECRET_KEY do .env (não mostra a chave).
"""
import json
import os
import sys
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def ler_env():
    env = {}
    with open(os.path.join(RAIZ, '.env'), encoding='utf-8') as f:
        for linha in f:
            linha = linha.strip()
            if linha and not linha.startswith('#') and '=' in linha:
                k, v = linha.split('=', 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    return env


env = ler_env()
URL = env.get('SUPABASE_URL', '').strip().rstrip('/')
for s in ('/rest/v1', '/storage/v1', '/auth/v1'):
    if URL.endswith(s):
        URL = URL[: -len(s)]
CHAVE = env.get('SUPABASE_SECRET_KEY') or env.get('SUPABASE_SERVICE_ROLE_KEY', '')


def pedir(metodo, caminho, corpo=None, cab=None):
    h = {'apikey': CHAVE, 'Authorization': f'Bearer {CHAVE}', 'Content-Type': 'application/json'}
    h.update(cab or {})
    dados = json.dumps(corpo).encode() if corpo is not None else None
    req = urllib.request.Request(URL + caminho, data=dados, method=metodo, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            txt = r.read().decode('utf-8', 'replace')
            return r.status, txt, dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8', 'replace'), dict(e.headers)
    except Exception as e:  # noqa: BLE001
        return 0, str(e), {}


ok_total = True


def linha(ok, texto, detalhe=''):
    global ok_total
    ok_total &= ok
    print(f'  {"✔" if ok else "✘"} {texto}' + (f'  — {detalhe}' if detalhe else ''))


print(f'Projeto: {URL}')

print('\nConexão')
st, txt, _ = pedir('GET', '/rest/v1/')
linha(st == 200, 'Chave secreta aceita pela API', f'HTTP {st}' if st != 200 else '')

print('\nTabelas')
for t in ['profiles', 'itens_loja', 'inventario', 'transacoes', 'rolagens', 'inscricoes', 'cofre_config', 'cofre_tentativas']:
    st, txt, h = pedir('GET', f'/rest/v1/{t}?select=*&limit=1', cab={'Prefer': 'count=exact'})
    total = (h.get('Content-Range') or h.get('content-range') or '*/?').split('/')[-1]
    ok = st in (200, 206)  # 206 = resposta parcial (pedimos só 1 linha) — normal
    linha(ok, t, f'{total} linha(s)' if ok else f'HTTP {st}: {txt[:120]}')

print('\nFunções (RPC)')
for fn, args in [('comprar_item', {'p_item_id': 'x'}), ('rolar_dados', {'p_mesa': 'teste', 'p_quantidade': 1, 'p_lados': 20}),
                 ('abrir_cofre', {'p_senha': 'x'}), ('conceder_moedas', {'p_user': '00000000-0000-0000-0000-000000000000', 'p_valor': 0}),
                 ('eh_mestre', {}), ('definir_senha_cofre', {'p_senha': 'x'})]:
    st, txt, _ = pedir('POST', f'/rest/v1/rpc/{fn}', args)
    existe = not (st == 404 or 'Could not find the function' in txt or 'PGRST202' in txt)
    linha(existe, fn, 'existe' if existe else f'NÃO encontrada ({st})')

print('\nConteúdo inicial')
st, txt, _ = pedir('GET', '/rest/v1/itens_loja?select=id')
n = len(json.loads(txt)) if st == 200 else 0
linha(n >= 8, 'Catálogo do Mercado Negro', f'{n} itens')
st, txt, _ = pedir('GET', '/rest/v1/cofre_config?select=recompensa')
linha(st == 200 and txt.strip() not in ('[]', ''), 'Cofre de Edgar configurado')

print('\nStorage')
st, txt, _ = pedir('GET', '/storage/v1/bucket/assets')
if st == 200:
    b = json.loads(txt)
    linha(True, 'Bucket "assets" existe')
    linha(bool(b.get('public')), 'Bucket "assets" é público', '' if b.get('public') else 'está PRIVADO — o site não vai conseguir mostrar as imagens')
else:
    linha(False, 'Bucket "assets"', f'HTTP {st}: {txt[:120]}')

print('\nLogin (Auth)')
st, txt, _ = pedir('GET', '/auth/v1/settings')
if st == 200:
    s = json.loads(txt)
    linha(bool(s.get('external', {}).get('email')), 'Login por e-mail ligado')
    auto = s.get('mailer_autoconfirm')
    print(f'  • Confirmação de e-mail: {"DESLIGADA (contas entram direto)" if auto else "LIGADA (precisa confirmar pelo e-mail)"}')
    linha(not s.get('disable_signup'), 'Cadastro de novos usuários permitido')
else:
    linha(False, 'Configurações do Auth', f'HTTP {st}')

print('\n' + ('TUDO CERTO ✔' if ok_total else 'Há itens para corrigir (✘ acima).'))
sys.exit(0 if ok_total else 1)
