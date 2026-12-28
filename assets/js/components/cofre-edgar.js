/**
 * O COFRE DE EDGAR (botão do cofre nas OPTIONS): 4 discos giratórios e VALIDAR.
 * A senha NÃO fica aqui: quem confere é o servidor (função abrir_cofre do Supabase, com limite de tentativas).
 * Girar um disco: arrastar, roda do mouse, setas ou digitar o número. Visual: css/screens/opcoes.css → "COFRE".
 */
import { tentarCofre } from '../services/api.js';
import { sfx } from '../core/audio.js';
import { CONFIG } from '../config.js';

const N = CONFIG.cofre.digitos;
const SENHA_CERTA = 'Apenas Edgar Vane pode abrir o Cofre';
const NUMEROS = Array.from({ length: 30 }, (_, k) => `<i>${k % 10}</i>`).join('');   // 0–9 três vezes: gira sem fim

export const htmlCofre = () => `
  <div class="cf-discos">
    ${Array.from({ length: N }, (_, k) => `
      <div class="cf-disco" role="spinbutton" tabindex="0" aria-label="Disco ${k + 1}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="0"><div class="cf-numeros">${NUMEROS}</div></div>`).join('')}
  </div>
  <div class="cf-lado">
    <button type="button" class="cf-cadeado" data-hover data-sfx="cadeado" aria-label="Cadeado">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 1.5a5.5 5.5 0 0 0-5.5 5.5v3H6a2 2 0 0 0-2 2v8.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-.5V7A5.5 5.5 0 0 0 12 1.5zM9.5 10V7a2.5 2.5 0 0 1 5 0v3zM12 13.5a1.8 1.8 0 0 1 1 3.3V19h-2v-2.200a1.8 1.8 0 0 1 1-3.3z"/></svg>
    </button>
    <p class="cf-estado">Cofre trancado</p>
    <button type="button" class="mm-config-op" data-cofre-validar data-hover data-sfx="tap">Validar</button>
    <button type="button" class="mm-config-op" data-config-op="retornar" data-hover data-sfx="tap">Retornar</button>
  </div>
  <p class="cf-aviso" role="status"></p>`;

const mod10 = (v) => ((v % 10) + 10) % 10;

/** @param {HTMLElement} vista onde htmlCofre foi colocado */
export function ligarCofre(vista) {
  const aviso = vista.querySelector('.cf-aviso');
  const botao = vista.querySelector('[data-cofre-validar]');
  let ocupado = false;

  const avisar = (texto, certo = false) => {
    aviso.textContent = texto;
    aviso.classList.toggle('is-certo', certo);
    vista.classList.remove('is-errado');
    if (texto && !certo) { void vista.offsetWidth; vista.classList.add('is-errado'); }
  };

  const discos = [...vista.querySelectorAll('.cf-disco')].map((el, k) => {
    const fita = el.firstElementChild;
    let pos = 10;       // número no centro, contado na fita (10–19 = volta do meio)
    let arrasto = null;
    let rodaEm = 0;
    const pintar = (animar) => {
      fita.classList.toggle('is-solto', !animar);
      fita.style.setProperty('--p', pos);
      el.setAttribute('aria-valuenow', mod10(Math.round(pos)));
    };
    // volta para o meio da fita sem ninguém ver
    const centrar = () => { pos = 10 + mod10(pos); pintar(false); void fita.offsetWidth; };
    const girar = (passos) => {
      if (ocupado) return;
      centrar();
      pos = Math.max(3, Math.min(27, Math.round(pos + passos)));
      pintar(true);
      avisar('');
    };
    el.addEventListener('pointerdown', (e) => {
      if (ocupado || e.button) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      centrar();
      arrasto = { y: e.clientY, de: pos, altura: fita.firstElementChild.getBoundingClientRect().height, ultY: e.clientY, ultT: e.timeStamp, vel: 0 };
    });
    el.addEventListener('pointermove', (e) => {
      if (!arrasto) return;
      pos = 10 + mod10(arrasto.de - (e.clientY - arrasto.y) / arrasto.altura);
      pintar(false);
      const dt = e.timeStamp - arrasto.ultT;
      if (dt > 15) Object.assign(arrasto, { vel: (e.clientY - arrasto.ultY) / arrasto.altura / dt, ultY: e.clientY, ultT: e.timeStamp });
    });
    const soltar = (e) => {
      if (!arrasto) return;
      const embalo = e.timeStamp - arrasto.ultT < 80 ? -arrasto.vel * 180 : 0;   // soltou girando: continua um pouco
      arrasto = null;
      girar(Math.abs(embalo) > 0.5 ? Math.max(-6, Math.min(6, embalo)) : 0);
    };
    el.addEventListener('pointerup', soltar);
    el.addEventListener('pointercancel', soltar);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (arrasto || e.timeStamp - rodaEm < 70) return;
      rodaEm = e.timeStamp;
      girar(Math.sign(e.deltaY));
    }, { passive: false });
    el.addEventListener('keydown', (e) => {
      if (/^\d$/.test(e.key)) { girar(Number(e.key) - mod10(Math.round(pos))); discos[k + 1]?.el.focus(); }
      else if (e.key === 'ArrowUp') girar(1);
      else if (e.key === 'ArrowDown') girar(-1);
      else if (e.key === 'ArrowRight') discos[k + 1]?.el.focus();
      else if (e.key === 'ArrowLeft' || e.key === 'Backspace') discos[k - 1]?.el.focus();
      else if (e.key === 'Enter') validar();
      else return;
      e.preventDefault();
    });
    return { el, valor: () => mod10(Math.round(pos)), zerar() { pos = 10; pintar(false); } };
  });

  async function validar() {
    if (ocupado) return;
    ocupado = true;
    botao.disabled = true;
    avisar('');
    aviso.textContent = 'Verificando…';
    try {
      const r = await tentarCofre(discos.map((d) => d.valor()).join(''));
      if (!r?.ok) { avisar('Senha incorreta.'); sfx('bloqueado'); }
      else { avisar(r.aberto ? r.conteudo || r.mensagem : SENHA_CERTA, true); sfx('cadeado'); }
    } catch (err) {
      console.warn('[cofre]', err);
      avisar(/travou/i.test(err.message) ? err.message : 'O cofre está sem sinal. Tente mais tarde.');
      sfx('bloqueado');
    } finally {
      ocupado = false;
      botao.disabled = false;
    }
  }
  botao.addEventListener('click', validar);

  return { abrir() { discos.forEach((d) => d.zerar()); avisar(''); } };
}
