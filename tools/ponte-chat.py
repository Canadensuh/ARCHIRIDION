"""
PONTE DO CHAT — chat do Discord (StreamKit) dentro da TV da tela inicial
--------------------------------------------------------------------------
Trazido do projeto "ARCHIRIDION O RPG" (tools/ponte.py), onde já funcionava.

Por que existe:
  • O StreamKit (streamkit.discord.com/overlay/chat/...) NÃO deixa ser aberto dentro de
    outro site (manda X-Frame-Options: SAMEORIGIN).
  • Ele conecta direto no Discord do PC (ws://127.0.0.1:6463…) e o Discord só aceita se a
    conexão vier "de dentro" do streamkit.discord.com.

O que a ponte faz: entrega o StreamKit como se fosse DAQUI (http://localhost:8772), sem a
trava de iframe, e passa a conexão com o Discord do PC por /__rpc/<porta>/, apresentando-se
como streamkit.discord.com.

COMO USAR (no PC de quem transmite, com o Discord aberto):
  1. Dê dois cliques em tools/INICIAR-CHAT.bat (ou: python tools/ponte-chat.py) e deixe a janela aberta.
  2. Abra o site pelo Live Server (http://127.0.0.1:5500/...) ou por localhost.
  3. Na 1ª vez o Discord pede autorização: aceite no aplicativo do Discord.
Fora do PC com a ponte (ex.: site publicado), o chat não aparece — é limitação do StreamKit.
"""
import http.client
import os
import re
import socket
import ssl
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# porta local → site de verdade (mesma porta em assets/js/screens/home.js → PONTE_CHAT)
PONTES = {
    8772: 'streamkit.discord.com',
}

SALTO = {'host', 'connection', 'keep-alive', 'proxy-connection', 'proxy-authorization', 'te',
         'trailer', 'transfer-encoding', 'upgrade', 'accept-encoding', 'content-length'}
TIRAR_RESPOSTA = {'connection', 'keep-alive', 'transfer-encoding', 'content-length', 'content-encoding',
                  'content-security-policy', 'content-security-policy-report-only', 'x-frame-options',
                  'strict-transport-security', 'alt-svc', 'report-to', 'nel', 'cross-origin-opener-policy',
                  'cross-origin-embedder-policy', 'cross-origin-resource-policy'}
TEXTO = re.compile(r'text/|javascript|json|xml', re.I)

# Onde o código dos sites abre a conexão com o Discord do PC → passa a ir pela ponte
# (/__rpc/<porta>/), que se apresenta ao Discord com a origem do site de verdade.
# `self.location` funciona tanto na página quanto dentro de um worker (o Fugi usa worker).
TROCAS_DISCORD = [
    # StreamKit (chat):  "ws://127.0.0.1:".concat(porta, …)
    ('"ws://127.0.0.1:"', '"ws://"+self.location.host+"/__rpc/"'),
    # Fugi (avatares, no worker):  `ws://127.0.0.1:${porta}/?v=1&client_id=…`
    ('`ws://127.0.0.1:${', '`ws://${self.location.host}/__rpc/${'),
    # Fugi: "teste" de permissão de rede local → não dispara o aviso do Chrome
    ('fetch("http://127.0.0.1:6463")', 'fetch(self.location.origin+"/__rpc/6463/")'),
    # o Fugi manda os scripts com cache de 1 ano: muda o endereço para o Chrome
    # buscar a versão corrigida (suba o número se mudar alguma troca acima)
    ('?vsn=d', '?vsn=d&ponte=2'),
]
TLS = ssl.create_default_context()

_AQUI = os.path.dirname(os.path.abspath(__file__))
try:
    with open(os.path.join(_AQUI, 'extensao-chrome', 'streamkit-rolagem.js'), encoding='utf-8') as _f:
        JS_ROLAGEM = _f.read()
except OSError:
    JS_ROLAGEM = ''

CSS_OBS = ('<style>body{background-color:rgba(0,0,0,0)!important;margin:0 auto!important;overflow:hidden!important}'
           '*{scrollbar-width:none!important}::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}'
           '[class*="Chat_chatContainer__"]{width:100vw!important;height:100vh!important;display:flex!important;flex-direction:column!important;border-radius:0!important;overflow:hidden!important}'
           '[class*="Chat_messages__"]{flex:1 1 auto!important;height:auto!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain;margin-right:-40px!important;padding-right:60px!important}'
           '</style>')


def _log(msg):
    sys.stderr.write('[ponte] %s\n' % msg)


def _encanar(a, b):
    """Copia bytes de a → b até alguém fechar (usado no websocket)."""
    try:
        while True:
            dados = a.recv(65536)
            if not dados:
                break
            b.sendall(dados)
    except OSError:
        pass
    finally:
        for s in (a, b):
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass


def criar_handler(porta, site):
    origem_site = 'https://' + site

    class Ponte(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.0'

        def log_message(self, fmt, *args):
            pass

        @property
        def origem_local(self):
            return 'http://' + (self.headers.get('Host') or 'localhost:%d' % porta)

        def _para_site(self, valor):
            return valor.replace(self.origem_local, origem_site) if valor else valor

        def _cabecalhos_ida(self):
            hs = []
            for k, v in self.headers.items():
                kl = k.lower()
                if kl in SALTO:
                    continue
                if kl in ('origin', 'referer'):
                    v = self._para_site(v)
                hs.append((k, v))
            return hs

        # ── websocket: Fugi (/live/websocket) e Discord do PC (/__rpc/6463/…) ──
        def _websocket(self):
            m = re.match(r'^/__rpc/(\d{4})(/.*)$', self.path)
            try:
                if m:
                    p = int(m.group(1))
                    if not 6463 <= p <= 6472:
                        self.send_error(403); return
                    destino = socket.create_connection(('127.0.0.1', p), timeout=10)
                    host, caminho = '127.0.0.1:%d' % p, m.group(2)
                else:
                    cru = socket.create_connection((site, 443), timeout=15)
                    destino = TLS.wrap_socket(cru, server_hostname=site)
                    host, caminho = site, self.path
            except OSError as e:
                # Discord do PC: o chat/avatar testa as portas 6463…6472 até achar — recusa é normal
                if not (m and isinstance(e, ConnectionRefusedError)):
                    _log('websocket %s falhou: %s' % (self.path[:60], e))
                try:
                    self.send_error(502)
                except OSError:
                    pass
                self.close_connection = True
                return
            destino.settimeout(None)
            linhas = ['GET %s HTTP/1.1' % caminho, 'Host: %s' % host, 'Origin: %s' % origem_site]
            for k, v in self.headers.items():
                if k.lower() in ('host', 'origin'):
                    continue
                linhas.append('%s: %s' % (k, self._para_site(v) if k.lower() == 'referer' else v))
            destino.sendall(('\r\n'.join(linhas) + '\r\n\r\n').encode('latin-1', 'replace'))
            cliente = self.connection
            cliente.settimeout(None)
            volta = threading.Thread(target=_encanar, args=(destino, cliente), daemon=True)
            volta.start()
            _encanar(cliente, destino)
            volta.join()
            self.close_connection = True

        # ── HTTP normal ──
        def _repassar(self):
            if self.headers.get('Upgrade', '').lower() == 'websocket':
                return self._websocket()
            tam = int(self.headers.get('Content-Length') or 0)
            corpo = self.rfile.read(tam) if tam else None
            hs = dict(self._cabecalhos_ida())
            hs['Host'] = site
            hs['Accept-Encoding'] = 'identity'
            try:
                c = http.client.HTTPSConnection(site, timeout=30, context=TLS)
                c.request(self.command, self.path, body=corpo, headers=hs)
                r = c.getresponse()
                dados = r.read()
            except (OSError, http.client.HTTPException) as e:
                _log('%s %s falhou: %s' % (self.command, self.path[:80], e))
                self.send_error(502, 'Sem internet / site fora do ar'); return
            tipo = r.getheader('Content-Type', '')
            alterado = bool(TEXTO.search(tipo))
            if alterado:
                txt = dados.decode('utf-8', 'replace')
                txt = txt.replace(origem_site, self.origem_local).replace('wss://' + site, 'ws://' + self.origem_local[7:])
                # a conexão com o Discord do PC passa por aqui (com a origem certa) — ver TROCAS_DISCORD
                for de, para in TROCAS_DISCORD:
                    txt = txt.replace(de, para)
                # mesmo CSS do OBS (sem fundo, sem barras de rolagem) — igual tools/extensao-chrome/streamkit.css
                if 'text/html' in tipo.lower() and '</head>' in txt:
                    txt = txt.replace('</head>', CSS_OBS + '</head>', 1)
                # chat sempre mostrando a ÚLTIMA mensagem embaixo — igual tools/extensao-chrome/streamkit-rolagem.js
                if 'text/html' in tipo.lower() and '</body>' in txt:
                    txt = txt.replace('</body>', '<script>' + JS_ROLAGEM + '</script></body>', 1)
                dados = txt.encode('utf-8')
            self.send_response(r.status, r.reason)
            for k, v in r.getheaders():
                kl = k.lower()
                if kl in TIRAR_RESPOSTA or kl in ('date', 'server'):
                    continue
                # arquivo que a ponte alterou: nada de cache longo (senão o Chrome guarda a versão velha)
                if alterado and kl in ('cache-control', 'expires', 'etag', 'last-modified', 'age'):
                    continue
                if kl == 'set-cookie':
                    v = re.sub(r';\s*domain=[^;]*', '', v, flags=re.I)
                elif kl == 'location':
                    v = v.replace(origem_site, self.origem_local)
                self.send_header(k, v)
            if alterado:
                self.send_header('Cache-Control', 'no-cache')
            self.send_header('Content-Length', str(len(dados)))
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(dados)

        do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = do_HEAD = do_OPTIONS = _repassar

    return Ponte


def iniciar_pontes():
    """Liga uma ponte por site, cada uma numa porta (em segundo plano)."""
    ligadas = []
    for porta, site in PONTES.items():
        try:
            srv = ThreadingHTTPServer(('127.0.0.1', porta), criar_handler(porta, site))
        except OSError as e:
            _log('porta %d ocupada (%s) — %s não vai aparecer' % (porta, e, site))
            continue
        srv.daemon_threads = True
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        ligadas.append('%s -> localhost:%d' % (site, porta))
    return ligadas


if __name__ == '__main__':
    import time
    ligadas = iniciar_pontes()
    print('=' * 60)
    for p in ligadas:
        print('  ponte do chat: ' + p)
    if not ligadas:
        print('  nenhuma ponte ligada (porta ocupada?)')
    print('  NÃO FECHE esta janela enquanto o site estiver aberto.')
    print('  (para encerrar: feche a janela ou aperte CTRL+C)')
    print('=' * 60)
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        pass
