// Procura material de estudo em fontes abertas, sem cadastro. Só o assunto sai do computador: nada do perfil é enviado.
const limpo = (x) =>
  String(x || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;|&gt;|&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const codificar = encodeURIComponent;
const dormir = (ms) => new Promise((pronto) => setTimeout(pronto, ms));
// O navegador não deixa mudar a identificação; no servidor, dizemos quem está pedindo.
const IDENTIFICACAO =
  typeof window === 'undefined' ? { headers: { 'user-agent': 'app-de-estudos/1.0 (aplicativo de estudos)' } } : {};
const wiki = (site) => (q) =>
  `https://pt.${site}.org/w/api.php?action=query&format=json&origin=*&list=search&srsearch=${codificar(q)}&srlimit=8&srprop=snippet`;
const lerWiki = (autor, site) => (j) =>
  (j.query?.search || []).map((p) => ({
    t: p.title,
    d: limpo(p.snippet)
      .replace(/^Nota: Para outros significados, veja [^.]*\.\s*/, '')
      .slice(0, 260),
    u: `https://pt.${site}.org/wiki/${codificar(p.title.replace(/ /g, '_')).replace(/%2F/g, '/')}`,
    autor,
  }));
export const FONTES = {
  wiki: { url: wiki('wikipedia'), ler: lerWiki('Wikipédia', 'wikipedia') },
  livros: { url: wiki('wikibooks'), ler: lerWiki('Wikilivros', 'wikibooks') },
  audio: {
    url: (q) =>
      `https://itunes.apple.com/search?term=${codificar(q)}&country=BR&media=podcast&entity=podcastEpisode&limit=40`,
    ler: (j) =>
      (j.results || []).map((r) => ({
        t: r.trackName,
        d: limpo(r.description || r.shortDescription).slice(0, 260),
        u: r.trackViewUrl,
        som: /^https:/.test(r.episodeUrl || '') ? r.episodeUrl : '',
        min: Math.round((r.trackTimeMillis || 0) / 60000),
        autor: r.collectionName,
        ano: +String(r.releaseDate).slice(0, 4),
      })),
  },
  artigos: {
    url: (q) =>
      `https://api.openalex.org/works?search=${codificar(q)}&filter=language:pt,is_oa:true&per-page=20&select=title,publication_year,primary_location,open_access,type,cited_by_count`,
    ler: (j) =>
      (j.results || []).map((r) => ({
        t: limpo(r.title),
        d: '',
        u: r.open_access?.oa_url || r.primary_location?.landing_page_url,
        autor: r.primary_location?.source?.display_name || 'Artigo',
        ano: r.publication_year,
        cit: r.cited_by_count || 0,
      })),
  },
};
/** Um pedido por vez em cada site, com pausa entre eles. Se o site pedir calma, espera e tenta mais uma vez. */
class FilaPorSite {
  static #ESPERA_MAXIMA_S = 8;
  static #PAUSA_MAXIMA_S = 120;
  static #TAMANHO_MAXIMO = 4e6;
  #filas = new Map(); // site → último pedido
  #pausas = new Map(); // site → até quando não pedir

  /** Baixa um endereço e devolve o JSON. */
  pedir(endereco) {
    const site = new URL(endereco).host.split('.').slice(-2).join('.');
    const anterior = this.#filas.get(site) || Promise.resolve();
    const pedido = anterior.then(() => {
      if (this.#pausas.get(site) > Date.now()) throw new Error('em pausa');
      return this.#baixar(endereco, site);
    });
    const intervalo = site.startsWith('wiki') ? 800 : 250;
    this.#filas.set(
      site,
      pedido.catch(() => {}).then(() => dormir(intervalo)),
    );
    return pedido;
  }

  async #baixar(endereco, site, podeRepetir = true) {
    const resposta = await fetch(endereco, { signal: AbortSignal.timeout(12_000), ...IDENTIFICACAO });
    if (resposta.status === 429) {
      const segundos = Math.max(1, +resposta.headers.get('retry-after') || 20);
      if (podeRepetir && segundos <= FilaPorSite.#ESPERA_MAXIMA_S) {
        await dormir(segundos * 1000 + 300);
        return this.#baixar(endereco, site, false);
      }
      this.#pausas.set(site, Date.now() + Math.min(FilaPorSite.#PAUSA_MAXIMA_S, segundos) * 1000);
    }
    if (!resposta.ok) throw new Error('resposta ' + resposta.status);
    const texto = await resposta.text();
    if (texto.length > FilaPorSite.#TAMANHO_MAXIMO) throw new Error('grande demais');
    return JSON.parse(texto);
  }
}

/** Respostas já recebidas, para não pedir de novo. */
class Memoria {
  static #VALIDADE_MS = 6 * 60 * 60_000;
  static #MAXIMO = 200;
  #itens = new Map();

  /** O que está guardado, ou o que buscar() devolver. Erros não ficam guardados. */
  async lembrar(chave, buscar) {
    const guardado = this.#itens.get(chave);
    if (guardado && Date.now() - guardado.em < Memoria.#VALIDADE_MS) return guardado;
    const novo = { ...(await buscar()), em: Date.now() };
    if (this.#itens.size > Memoria.#MAXIMO) this.#itens.clear();
    this.#itens.set(chave, novo);
    return novo;
  }
}

const fila = new FilaPorSite();
const memoria = new Memoria();
const WIKIS = { wikipedia: 'Wikipédia', wikibooks: 'Wikilivros' };
const TERMOS_POR_PEDIDO = 20; // limite da própria Wikipédia
const semEspacosSobrando = (texto) =>
  String(texto || '')
    .replace(/\s+/g, ' ')
    .trim();

/** Procura em uma das FONTES e devolve { itens }. */
export async function achar(fonte, termo) {
  const busca = semEspacosSobrando(termo).slice(0, 100);
  if (!busca) return { itens: [] };
  return memoria.lembrar(`${fonte}:${busca}`, async () => {
    const { url, ler } = FONTES[fonte];
    const itens = ler(await fila.pedir(url(busca)))
      .filter((item) => item.t && /^https?:\/\//.test(item.u || ''))
      .map((item) => ({ ...item, t: String(item.t).slice(0, 200), autor: String(item.autor || '').slice(0, 100) }));
    return { itens };
  });
}

/** Nome e canal de um vídeo do YouTube que a pessoa colou, pelo serviço oficial de incorporação. */
export async function video(id) {
  if (!/^[\w-]{11}$/.test(id)) throw new Error('vídeo');
  const endereco = codificar('https://www.youtube.com/watch?v=' + id);
  const dados = await fila.pedir('https://www.youtube.com/oembed?format=json&url=' + endereco);
  return { t: String(dados.title).slice(0, 200), autor: String(dados.author_name || '').slice(0, 100) };
}

const consultarWiki = async (site, parametros) => {
  const comuns = { action: 'query', format: 'json', origin: '*', explaintext: 1, redirects: 1 };
  const dados = await fila.pedir(
    `https://pt.${site}.org/w/api.php?${new URLSearchParams({ ...comuns, ...parametros })}`,
  );
  return Object.values(dados.query?.pages || {});
};

/** O texto inteiro de uma página, para montar a aula. site: wikipedia ou wikibooks. */
export async function pagina(site, titulo) {
  if (!Object.hasOwn(WIKIS, site)) throw new Error('site');
  const pedido = String(titulo || '')
    .trim()
    .slice(0, 200);
  return memoria.lembrar(`pagina:${site}:${pedido}`, async () => {
    const [achada] = await consultarWiki(site, {
      prop: 'extracts|links|info',
      inprop: 'url',
      exsectionformat: 'wiki',
      plnamespace: 0,
      pllimit: 500,
      titles: pedido,
    });
    if (!achada?.extract) throw new Error('sem texto');
    return {
      t: achada.title,
      texto: achada.extract.slice(0, 200_000),
      links: (achada.links || []).map((link) => link.title),
      u: achada.fullurl,
      autor: WIKIS[site],
      site,
    };
  });
}

/** O começo do verbete de cada termo ("Magma|Lava"), em um pedido só. Páginas de "outros significados" ficam de fora. */
export async function termos(lista) {
  const nomes = String(lista || '')
    .split('|')
    .map((nome) => nome.trim().slice(0, 80))
    .filter(Boolean);
  const titulos = [...new Set(nomes)].slice(0, TERMOS_POR_PEDIDO).join('|');
  if (!titulos) return { itens: [] };
  return memoria.lembrar('termos:' + titulos, async () => {
    const paginas = await consultarWiki('wikipedia', {
      prop: 'extracts|pageprops',
      ppprop: 'disambiguation',
      exintro: 1,
      exlimit: TERMOS_POR_PEDIDO,
      titles: titulos,
    });
    return {
      itens: paginas
        .filter((verbete) => verbete.extract && !verbete.pageprops)
        .map((verbete) => ({ t: verbete.title, x: verbete.extract.slice(0, 900) })),
    };
  });
}

/** As respostas de /api/achar, iguais no servidor e na versão do navegador. */
export function responder(fonte, termo) {
  if (fonte === 'video') return video(termo);
  if (fonte === 'termos') return termos(termo);
  if (fonte === 'pagina') {
    const [site, ...titulo] = String(termo).split(':');
    return pagina(site, titulo.join(':'));
  }
  return achar(fonte, termo);
}
