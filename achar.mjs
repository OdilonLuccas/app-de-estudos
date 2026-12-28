// Procura material de estudo em fontes abertas, sem cadastro. Só o assunto sai do computador: nada do perfil é enviado.
const limpo = (x) => String(x || '').replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;|&gt;|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const e = encodeURIComponent, wiki = (site, extra) => (q) => `https://pt.${site}.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${e(q)}&gsrlimit=8&prop=extracts%7Cinfo&exintro=1&explaintext=1&exlimit=8&inprop=url${extra}`;
const lerWiki = (autor) => (j) => Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).map((p) => ({ t: p.title, d: limpo(p.extract).slice(0, 260), u: p.fullurl, autor }));
export const FONTES = {
  wiki: { url: wiki('wikipedia', ''), ler: lerWiki('Wikipédia') },
  livros: { url: wiki('wikibooks', ''), ler: lerWiki('Wikilivros') },
  audio: { url: (q) => `https://itunes.apple.com/search?term=${e(q)}&country=BR&media=podcast&entity=podcastEpisode&limit=40`, ler: (j) => (j.results || []).map((r) => ({ t: r.trackName, d: limpo(r.description || r.shortDescription).slice(0, 260), u: r.trackViewUrl, som: /^https:/.test(r.episodeUrl || '') ? r.episodeUrl : '', min: Math.round((r.trackTimeMillis || 0) / 60000), autor: r.collectionName, ano: +String(r.releaseDate).slice(0, 4) })) },
  artigos: { url: (q) => `https://api.openalex.org/works?search=${e(q)}&filter=language:pt,is_oa:true&per-page=20&select=title,publication_year,primary_location,open_access,type,cited_by_count`, ler: (j) => (j.results || []).map((r) => ({ t: limpo(r.title), d: '', u: r.open_access?.oa_url || r.primary_location?.landing_page_url, autor: r.primary_location?.source?.display_name || 'Artigo', ano: r.publication_year, cit: r.cited_by_count || 0 })) },
};
const guardado = new Map();
// Um pedido por vez em cada site, com pausa. Se o site pedir calma, espera e tenta mais uma vez.
const filas = new Map(), calma = new Map(), dorme = (t) => new Promise((r) => setTimeout(r, t));
function pegar(url) { const h = new URL(url).host.split('.').slice(-2).join('.'), p = (filas.get(h) || Promise.resolve()).then(() => { if (calma.get(h) > Date.now()) throw new Error('em pausa'); return buscar(url, h); }); filas.set(h, p.catch(() => {}).then(() => dorme(250))); return p; }
async function buscar(url, h, de_novo = true) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (app de estudos pessoal)' } }); if (r.status === 429 && de_novo) { await dorme(1500); return buscar(url, h, false); } if (r.status === 429) calma.set(h, Date.now() + 6e4); if (!r.ok) throw new Error('resposta ' + r.status);
  const t = await r.text(); if (t.length > 4e6) throw new Error('grande demais'); return JSON.parse(t);
}
export async function achar(fonte, termo) {
  const q = String(termo || '').replace(/\s+/g, ' ').trim().slice(0, 100), k = fonte + ':' + q, g = guardado.get(k); if (!q) return { itens: [] };
  if (g && Date.now() - g.em < 6 * 36e5) return g;
  const itens = FONTES[fonte].ler(await pegar(FONTES[fonte].url(q))).filter((x) => x.t && /^https?:\/\//.test(x.u || '')).map((x) => ({ ...x, t: String(x.t).slice(0, 200), autor: String(x.autor || '').slice(0, 100) }));
  const n = { itens, em: Date.now() }; if (guardado.size > 200) guardado.clear(); guardado.set(k, n); return n;
}
// Nome e canal de um vídeo do YouTube que a pessoa colou, pelo serviço oficial de incorporação.
export async function video(id) { if (!/^[\w-]{11}$/.test(id)) throw new Error('vídeo'); const j = await pegar('https://www.youtube.com/oembed?format=json&url=' + e('https://www.youtube.com/watch?v=' + id)); return { t: String(j.title).slice(0, 200), autor: String(j.author_name || '').slice(0, 100) }; }
