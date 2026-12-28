// ARCHIRIDION — o chat do StreamKit mostra sempre a ÚLTIMA mensagem embaixo.
// Desce sozinho quando chega mensagem nova; se a pessoa rolar para cima com o mouse, fica onde ela deixou
// até voltar lá para baixo.
(() => {
  let lista = null;
  let grudado = true;
  const desce = () => { if (lista && grudado) lista.scrollTop = lista.scrollHeight; };
  const ligar = () => {
    const l = document.querySelector('[class*="Chat_messages__"]');
    if (!l || l === lista) return;
    lista = l;
    grudado = true;
    lista.addEventListener('scroll', () => {
      grudado = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 12;
    }, { passive: true });
    new MutationObserver(desce).observe(lista, { childList: true, subtree: true, characterData: true });
    lista.addEventListener('load', desce, true);            // avatares/imagens que terminam de carregar
    lista.addEventListener('transitionend', desce, true);   // mensagens que abrem com animação
    new ResizeObserver(desce).observe(lista);
    desce();
  };
  new MutationObserver(ligar).observe(document.documentElement, { childList: true, subtree: true });
  ligar();
})();
