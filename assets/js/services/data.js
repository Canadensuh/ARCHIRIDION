/** Carrega os arquivos de conteúdo em /data (com cache). */
const cache = new Map();

export function loadJSON(nome) {
  if (!cache.has(nome)) {
    const url = new URL(`../../../data/${nome}.json`, import.meta.url);
    cache.set(
      nome,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} ao carregar ${nome}.json`);
          return r.json();
        })
        .catch((err) => {
          cache.delete(nome);
          throw err;
        }),
    );
  }
  return cache.get(nome);
}

export async function getPersonagens() {
  return loadJSON('personagens');
}

export async function getPersonagem(slug) {
  const dados = await getPersonagens();
  const i = dados.personagens.findIndex((p) => p.slug === slug);
  return i < 0 ? null : { ...dados, personagem: dados.personagens[i], indice: i };
}
