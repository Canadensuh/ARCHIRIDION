/** Barramento de eventos minimalista. */
const listeners = new Map();

export function on(evento, fn) {
  if (!listeners.has(evento)) listeners.set(evento, new Set());
  listeners.get(evento).add(fn);
  return () => listeners.get(evento)?.delete(fn);
}

export function emit(evento, dados) {
  listeners.get(evento)?.forEach((fn) => {
    try {
      fn(dados);
    } catch (err) {
      console.error(`[events] erro em "${evento}"`, err);
    }
  });
}
