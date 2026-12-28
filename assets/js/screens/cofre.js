/**
 * O COFRE DE EDGAR (easter egg).
 * Online: a senha é conferida no servidor (RPC abrir_cofre), com limite de tentativas
 * e recompensa única em moedas. Offline: hash SHA-256 em CONFIG.cofre.
 */
import { tentarCofre } from '../services/api.js';
import { esc, wait, store } from '../core/dom.js';
import { sfx } from '../core/audio.js';
import { toast, hasModal } from '../core/ui.js';
import { reduzMovimento } from '../core/settings.js';
import { CONFIG } from '../config.js';
import { screenHeader } from '../components/header.js';

const KEY_BLOQ = 'archiridion.cofre.bloqueio';
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];

export default {
  id: 'cofre',
  title: 'O Cofre de Edgar',
  back: '/home',

  render() {
    const n = CONFIG.cofre.digitos;
    return `
      <div class="screen screen-wide">
        ${screenHeader({ titulo: 'O Cofre de Edgar', sub: "Edgar's Safe" })}
        <section class="vault-room">
          <div class="vault" data-vault>
            <div class="vault-inside" aria-hidden="true">
              <div class="vault-shelf"></div>
              <div class="vault-doc" data-doc></div>
            </div>
            <div class="vault-door">
              <div class="vault-ring">
                ${Array.from({ length: 12 }, (_, i) => `<i class="bolt" style="--a:${i * 30}deg"></i>`).join('')}
              </div>
              <div class="vault-wheel" data-wheel>
                <i></i><i></i><i></i>
                <span class="vault-hub">◈</span>
              </div>
              <span class="vault-plate">E · V</span>
            </div>
            <div class="vault-hinge" aria-hidden="true"></div>
            <div class="vault-recusa" data-recusa role="alert">
              <span class="vault-recusa-txt glitch" data-recusa-txt data-text="Você não é Edgar Vane">Você não é Edgar Vane</span>
            </div>
          </div>

          <div class="keypad panel">
            <div class="kp-display" data-display aria-live="polite">${'_'.repeat(n)}</div>
            <p class="kp-status" data-status>INSIRA O CÓDIGO</p>
            <div class="kp-keys">
              ${TECLAS.map((k) => `<button class="kp-key ${k === 'OK' ? 'is-ok' : ''} ${k === 'C' ? 'is-clear' : ''}" data-k="${k}" data-sfx="key">${k}</button>`).join('')}
            </div>
            <p class="kp-tries" data-tries></p>
          </div>
        </section>
      </div>`;
  },

  mount(root) {
    const n = CONFIG.cofre.digitos;
    const display = root.querySelector('[data-display]');
    const status = root.querySelector('[data-status]');
    const tries = root.querySelector('[data-tries]');
    const vault = root.querySelector('[data-vault]');
    const wheel = root.querySelector('[data-wheel]');
    const pad = root.querySelector('.keypad');
    const recusa = root.querySelector('[data-recusa]');
    let codigo = '';
    let erros = 0;
    let ocupado = false;
    let aberto = false;
    let giro = 0;
    let timerBloq = null;

    const mostrar = () => {
      display.textContent = codigo.padEnd(n, '_').replace(/\d/g, '•');
    };
    const setStatus = (txt, cls = '') => {
      status.textContent = txt;
      status.className = `kp-status ${cls}`;
    };

    const bloqueadoAte = () => store.get(KEY_BLOQ, 0);
    const checarBloqueio = () => {
      const resta = Math.ceil((bloqueadoAte() - Date.now()) / 1000);
      if (resta > 0) {
        setStatus(`TRAVADO · ${resta}s`, 'is-err');
        pad.classList.add('is-locked');
        return true;
      }
      pad.classList.remove('is-locked');
      return false;
    };
    timerBloq = setInterval(() => {
      if (!aberto && !ocupado && pad.classList.contains('is-locked') && !checarBloqueio()) setStatus('INSIRA O CÓDIGO');
    }, 500);
    checarBloqueio();

    const girar = (graus) => {
      giro += graus;
      wheel.style.transform = `rotate(${giro}deg)`;
    };

    const confirmar = async () => {
      if (codigo.length < n || ocupado || aberto || checarBloqueio()) return;
      ocupado = true;
      setStatus('VERIFICANDO…');
      girar(180);
      sfx('heavy');
      try {
        const [res] = await Promise.all([tentarCofre(codigo), wait(reduzMovimento() ? 0 : 700)]);
        if (res?.ok && !res.aberto) {
          // senha certa… mas o cofre reconhece quem está tentando
          const t = reduzMovimento() ? 0 : 1;
          setStatus('SENHA CORRETA', 'is-ok');
          sfx('unlock');
          girar(360);
          await wait(1100 * t);
          vault.classList.add('is-trava');           // o volante emperra
          sfx('heavy');
          girar(-40);
          await wait(500 * t);
          sfx('error');
          setStatus('IDENTIDADE RECUSADA', 'is-err');
          recusa.querySelector('[data-recusa-txt]').textContent = res.mensagem || 'Você não é Edgar Vane';
          recusa.classList.add('ver');
          await wait(4200 * t || 1500);
          recusa.classList.remove('ver');
          vault.classList.remove('is-trava');
          setStatus('INSIRA O CÓDIGO');
        } else if (res?.ok && res.aberto) {
          aberto = true;
          setStatus('ACESSO CONCEDIDO', 'is-ok');
          sfx('unlock');
          girar(720);
          root.querySelector('[data-doc]').innerHTML = `<p>${esc(res.conteudo || res.mensagem || '')}</p>`;
          await wait(reduzMovimento() ? 0 : 900);
          vault.classList.add('is-open');
        } else {
          erros++;
          sfx('error');
          setStatus('ACESSO NEGADO', 'is-err');
          pad.classList.remove('is-shake');
          void pad.offsetWidth;
          pad.classList.add('is-shake');
          girar(-180);
          if (!aberto && erros >= CONFIG.cofre.maxTentativas) {
            erros = 0;
            store.set(KEY_BLOQ, Date.now() + CONFIG.cofre.bloqueioSegundos * 1000);
            checarBloqueio();
          }
          tries.textContent = erros ? `Tentativas: ${erros}/${CONFIG.cofre.maxTentativas}` : '';
        }
      } catch (err) {
        setStatus('FALHA', 'is-err');
        toast(err.message, 'erro');
      } finally {
        codigo = '';
        mostrar();
        ocupado = false;
      }
    };

    const tecla = (k) => {
      if (aberto || ocupado || checarBloqueio()) return;
      if (k === 'C') { codigo = ''; setStatus('INSIRA O CÓDIGO'); }
      else if (k === 'OK') { confirmar(); return; }
      else if (codigo.length < n) { codigo += k; girar(12); }
      mostrar();
    };

    pad.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) tecla(b.dataset.k);
    });

    const onKey = (e) => {
      if (hasModal()) return;
      if (/^\d$/.test(e.key)) { sfx('key'); tecla(e.key); }
      else if (e.key === 'Backspace') { codigo = codigo.slice(0, -1); mostrar(); }
      else if (e.key === 'Enter') { e.preventDefault(); tecla('OK'); }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      clearInterval(timerBloq);
    };
  },
};
