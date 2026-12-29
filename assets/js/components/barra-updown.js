/* ==================================================================
   BARRA UPDOWN — a barra de SOBE e DESCE do site (no lugar da barra de rolagem do navegador).
   O asset UpDown é a peça do meio: clicar nele e PUXAR para baixo desce a lista; puxar para cima sobe.
   Clicar no trilho (fora da peça) pula uma página para aquele lado. Some quando não há o que rolar.

   Script comum (sem import/export): serve no site (index.html) e nas fichas da mesa.
     BarraUpDown.ligar(elementoQueRola, { largura: 26 })   → devolve { atualizar, desligar }
   O elemento continua rolando com a roda do mouse; só a barra nativa some.
   ================================================================== */
(function () {
  if (window.BarraUpDown) return;
  const IMG = 'https://ujhucofazdruqrkvjfwo.supabase.co/storage/v1/object/public/assets/interface/updown.webp';
  const PROPORCAO = 256 / 178;   // altura ÷ largura do asset

  const css = document.createElement('style');
  css.textContent = `
    .updown-rola { scrollbar-width: none; }
    .updown-rola::-webkit-scrollbar { display: none; }
    .updown-trilho { position: absolute; z-index: 5; touch-action: none; cursor: var(--cursor-on, pointer); }
    .updown-trilho[hidden] { display: none; }
    .updown-trilho::before {   /* o trilho: um sulco fino no meio */
      content: ''; position: absolute; left: 50%; top: 4px; bottom: 4px; width: 4px; margin-left: -2px; border-radius: 2px;
      background: rgba(0, 0, 0, 0.55); box-shadow: inset 0 1px 2px #000, 0 0 0 1px rgba(150, 100, 60, 0.25);
    }
    .updown-peca {
      position: absolute; left: 0; top: 0; width: 100%; display: block;
      background: url("${IMG}") center / 100% 100% no-repeat;
      filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.8)); transition: filter 0.15s;
    }
    .updown-trilho:hover .updown-peca { filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.8)) brightness(1.12); }
    .updown-peca.puxando { filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.8)) brightness(1.2); }
  `;
  (document.head || document.documentElement).appendChild(css);

  function ligar(el, { largura = 26, margem = 4 } = {}) {
    if (!el || el._updown) return el && el._updown;
    const altPeca = Math.round(largura * PROPORCAO);
    el.classList.add('updown-rola');
    const trilho = document.createElement('div');
    trilho.className = 'updown-trilho';
    trilho.setAttribute('aria-hidden', 'true');
    trilho.style.width = `${largura}px`;
    const peca = document.createElement('span');
    peca.className = 'updown-peca';
    peca.style.height = `${altPeca}px`;
    trilho.appendChild(peca);

    // o trilho fica no mesmo "pai posicionado" do elemento, colado na borda direita de dentro dele
    const colocar = () => {
      const pai = el.offsetParent;
      if (!pai) { trilho.hidden = true; return false; }
      if (trilho.parentNode !== pai) pai.appendChild(trilho);
      let x = 0, y = 0;
      for (let n = el; n && n !== pai; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      trilho.style.left = `${x + el.offsetWidth - largura - margem}px`;
      trilho.style.top = `${y + margem}px`;
      trilho.style.height = `${el.offsetHeight - margem * 2}px`;
      return true;
    };
    const maximo = () => el.scrollHeight - el.clientHeight;
    const atualizar = () => {
      if (!colocar()) return;
      const max = maximo();
      trilho.hidden = max <= 1;
      if (trilho.hidden) return;
      const curso = trilho.clientHeight - altPeca;
      peca.style.transform = `translateY(${Math.round((el.scrollTop / max) * curso)}px)`;
    };

    // PUXAR a peça
    let pega = null;
    peca.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      pega = e.clientY - peca.getBoundingClientRect().top;
      peca.classList.add('puxando');
      peca.setPointerCapture(e.pointerId);
    });
    peca.addEventListener('pointermove', (e) => {
      if (pega == null) return;
      const t = trilho.getBoundingClientRect(), p = peca.getBoundingClientRect();
      const curso = t.height - p.height;   // em px da tela: funciona com o palco escalado
      const r = Math.max(0, Math.min(1, (e.clientY - t.top - pega) / (curso || 1)));
      el.scrollTop = r * maximo();
    });
    const soltar = () => { pega = null; peca.classList.remove('puxando'); };
    peca.addEventListener('pointerup', soltar);
    peca.addEventListener('pointercancel', soltar);
    // clicar no trilho: uma página para aquele lado
    trilho.addEventListener('pointerdown', (e) => {
      if (e.target === peca || e.button !== 0) return;
      e.preventDefault();
      const desce = e.clientY > peca.getBoundingClientRect().top;
      el.scrollBy({ top: (desce ? 1 : -1) * el.clientHeight * 0.9, behavior: 'smooth' });
    });
    // roda do mouse em cima da barra rola a lista
    trilho.addEventListener('wheel', (e) => { el.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });

    el.addEventListener('scroll', atualizar, { passive: true });
    const ro = new ResizeObserver(atualizar);
    ro.observe(el);
    const mo = new MutationObserver(() => requestAnimationFrame(atualizar));
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    window.addEventListener('resize', atualizar);
    requestAnimationFrame(atualizar);

    const desligar = () => {
      ro.disconnect(); mo.disconnect();
      window.removeEventListener('resize', atualizar);
      el.removeEventListener('scroll', atualizar);
      el.classList.remove('updown-rola');
      trilho.remove();
      delete el._updown;
    };
    el._updown = { atualizar, desligar };
    return el._updown;
  }

  window.BarraUpDown = { ligar };
})();
