/** Modais de Login / Cadastro / Conta. */
import { openModal, toast } from '../core/ui.js';
import { esc, fmtNum } from '../core/dom.js';
import { state } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { isConfigured } from '../services/supabase.js';
import { entrar, cadastrar, sair, contasAtivas } from '../services/auth.js';
import { meuInventario } from '../services/api.js';
import { CONFIG } from '../config.js';

export function abrirLogin() {
  if (isConfigured() && !contasAtivas()) {
    openModal({
      title: 'Contas — em breve',
      body: `<p>As contas de jogador ainda não foram abertas.</p>
             <p class="dim">Por enquanto você explora o ARCHIRIDION como visitante. Login, ${esc(CONFIG.moeda.nome.toLowerCase())} e compras chegam numa próxima atualização.</p>`,
      actions: [{ label: 'Entendido', primary: true }],
    });
    return;
  }
  if (!isConfigured()) {
    openModal({
      title: 'Modo Offline',
      body: `<p>O servidor do ARCHIRIDION ainda não está conectado.</p>
             <p class="dim">Você pode explorar todas as áreas, mas login, ${esc(CONFIG.moeda.nome.toLowerCase())}, compras e mesa compartilhada ficam indisponíveis.</p>`,
      actions: [{ label: 'Entendido', primary: true }],
    });
    return;
  }

  openModal({
    title: 'Identificação',
    className: 'modal-login',
    body: `
      <div class="tabs" role="tablist">
        <button class="tab is-active" data-modo="entrar" role="tab">Entrar</button>
        <button class="tab" data-modo="cadastrar" role="tab">Criar conta</button>
      </div>
      <form class="form" novalidate>
        <label class="field field-username" hidden>
          <span>Nome de jogador</span>
          <input name="username" autocomplete="nickname" minlength="3" maxlength="24" pattern="[A-Za-z0-9_.\\-]{3,24}" placeholder="ex.: edgar_vane">
        </label>
        <label class="field">
          <span>E-mail</span>
          <input name="email" type="email" autocomplete="email" required autofocus>
        </label>
        <label class="field">
          <span>Senha</span>
          <input name="senha" type="password" autocomplete="current-password" minlength="6" required>
        </label>
        <p class="form-erro" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">Entrar</button>
      </form>`,
    onMount(api) {
      const el = api.el;
      const form = el.querySelector('form');
      const erro = el.querySelector('.form-erro');
      const submit = form.querySelector('[type=submit]');
      const campoUser = el.querySelector('.field-username');
      let modo = 'entrar';

      el.querySelector('.tabs').addEventListener('click', (e) => {
        const t = e.target.closest('[data-modo]');
        if (!t) return;
        modo = t.dataset.modo;
        el.querySelectorAll('.tab').forEach((b) => b.classList.toggle('is-active', b === t));
        campoUser.hidden = modo !== 'cadastrar';
        form.senha.autocomplete = modo === 'cadastrar' ? 'new-password' : 'current-password';
        submit.textContent = modo === 'cadastrar' ? 'Assinar contrato' : 'Entrar';
        erro.textContent = '';
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        erro.textContent = '';
        const email = form.email.value.trim();
        const senha = form.senha.value;
        const username = form.username.value.trim();
        if (!email || senha.length < 6) {
          erro.textContent = 'Informe e-mail e uma senha com pelo menos 6 caracteres.';
          sfx('error');
          return;
        }
        if (modo === 'cadastrar' && !/^[A-Za-z0-9_.-]{3,24}$/.test(username)) {
          erro.textContent = 'Nome de jogador: 3 a 24 caracteres (letras, números, _ . -).';
          sfx('error');
          return;
        }
        submit.disabled = true;
        try {
          if (modo === 'entrar') {
            await entrar(email, senha);
            toast('Acesso concedido.', 'sucesso');
            sfx('success');
          } else {
            const precisaConfirmar = await cadastrar(email, senha, username);
            toast(precisaConfirmar ? 'Conta criada! Confirme pelo link enviado ao seu e-mail.' : 'Conta criada. Bem-vindo.', 'sucesso', 6000);
            sfx('success');
          }
          api.close();
        } catch (err) {
          erro.textContent = err.message;
          sfx('error');
        } finally {
          submit.disabled = false;
        }
      });
    },
  });
}

export async function abrirConta() {
  const p = state.profile;
  const modal = openModal({
    title: 'Minha Conta',
    body: `
      <dl class="dl">
        <dt>Jogador</dt><dd>${esc(p?.username || '—')}</dd>
        <dt>E-mail</dt><dd>${esc(state.session?.user?.email || '—')}</dd>
        <dt>Papel</dt><dd class="cap">${esc(p?.papel || 'jogador')}</dd>
        <dt>Contrato</dt><dd>${esc(p?.personagem_slug || 'Nenhum vinculado')}</dd>
        <dt>${esc(CONFIG.moeda.nome)}</dt><dd class="gold">${fmtNum(p?.moedas ?? 0)}</dd>
      </dl>
      <h3 class="subhead">Inventário</h3>
      <ul class="inv-lista" data-inv><li class="dim">Carregando…</li></ul>`,
    actions: [
      { label: 'Sair da conta', danger: true, onClick: () => { sair().then(() => toast('Sessão encerrada.')); } },
      { label: 'Fechar', primary: true },
    ],
  });

  try {
    const inv = await meuInventario();
    const ul = modal.el.querySelector('[data-inv]');
    if (!ul) return;
    ul.innerHTML = inv.length
      ? inv.map((i) => `<li><span class="rar rar-${esc(i.item?.raridade)}">${esc(i.item?.nome || i.item?.id)}</span><b>×${i.quantidade}</b></li>`).join('')
      : '<li class="dim">Vazio. Visite o Mercado Negro.</li>';
  } catch (err) {
    const ul = modal.el.querySelector('[data-inv]');
    if (ul) ul.innerHTML = `<li class="dim">${esc(err.message)}</li>`;
  }
}
