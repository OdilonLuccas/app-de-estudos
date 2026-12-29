// Procura material de estudo em fontes abertas, sem cadastro. Só o assunto sai do computador: nada do perfil é enviado.
const limpo = (x) => String(x || '').replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;|&gt;|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const e = encodeURIComponent, wiki = (site) => (q) => `https://pt.${site}.org/w/api.php?action=query&format=json&origin=*&list=search&srsearch=${e(q)}&srlimit=8&srprop=snippet`;
const lerWiki = (autor, site) => (j) => (j.query?.search || []).map((p) => ({ t: p.title, d: limpo(p.snippet).replace(/^Nota: Para outros significados, veja [^.]*\.\s*/, '').slice(0, 260), u: `https://pt.${site}.org/wiki/${e(p.title.replace(/ /g, '_')).replace(/%2F/g, '/')}`, autor }));
export const FONTES = {
  wiki: { url: wiki('wikipedia'), ler: lerWiki('Wikipédia', 'wikipedia') },
  livros: { url: wiki('wikibooks'), ler: lerWiki('Wikilivros', 'wikibooks') },
  audio: { url: (q) => `https://itunes.apple.com/search?term=${e(q)}&country=BR&media=podcast&entity=podcastEpisode&limit=40`, ler: (j) => (j.results || []).map((r) => ({ t: r.trackName, d: limpo(r.description || r.shortDescription).slice(0, 260), u: r.trackViewUrl, som: /^https:/.test(r.episodeUrl || '') ? r.episodeUrl : '', min: Math.round((r.trackTimeMillis || 0) / 60000), autor: r.collectionName, ano: +String(r.releaseDate).slice(0, 4) })) },
  artigos: { url: (q) => `https://api.openalex.org/works?search=${e(q)}&filter=language:pt,is_oa:true&per-page=20&select=title,publication_year,primary_location,open_access,type,cited_by_count`, ler: (j) => (j.results || []).map((r) => ({ t: limpo(r.title), d: '', u: r.open_access?.oa_url || r.primary_location?.landing_page_url, autor: r.primary_location?.source?.display_name || 'Artigo', ano: r.publication_year, cit: r.cited_by_count || 0 })) },
};
const guardado = new Map();
// Um pedido por vez em cada site, com pausa. Se o site pedir calma, espera e tenta mais uma vez.
const filas = new Map(), calma = new Map(), dorme = (t) => new Promise((r) => setTimeout(r, t));
function pegar(url) { const h = new URL(url).host.split('.').slice(-2).join('.'), p = (filas.get(h) || Promise.resolve()).then(() => { if (calma.get(h) > Date.now()) throw new Error('em pausa'); return buscar(url, h); }); filas.set(h, p.catch(() => {}).then(() => dorme(/^wiki/.test(h) ? 800 : 250))); return p; }
async function buscar(url, h, de_novo = true) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), ...(typeof window === 'undefined' && { headers: { 'user-agent': 'app-de-estudos/1.0 (aplicativo de estudos)' } }) }); if (r.status === 429) { const seg = Math.max(1, +r.headers.get('retry-after') || 20); if (de_novo && seg <= 8) { await dorme(seg * 1000 + 300); return buscar(url, h, false); } calma.set(h, Date.now() + Math.min(120, seg) * 1000); } if (!r.ok) throw new Error('resposta ' + r.status);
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
// O texto inteiro de uma página, para montar a aula. site: wikipedia ou wikibooks.
export async function pagina(site, titulo) {
  if (!/^(wikipedia|wikibooks)$/.test(site)) throw new Error('site'); const t = String(titulo || '').trim().slice(0, 200), k = 'pagina:' + site + ':' + t, g = guardado.get(k); if (g) return g;
  const j = await pegar(`https://pt.${site}.org/w/api.php?action=query&format=json&origin=*&prop=extracts%7Clinks%7Cinfo&inprop=url&explaintext=1&exsectionformat=wiki&plnamespace=0&pllimit=500&redirects=1&titles=${e(t)}`), p = Object.values(j.query?.pages || {})[0];
  if (!p?.extract) throw new Error('sem texto'); const n = { t: p.title, texto: p.extract.slice(0, 200000), links: (p.links || []).map((x) => x.title), u: p.fullurl, autor: site === 'wikipedia' ? 'Wikipédia' : 'Wikilivros', site, em: Date.now() }; guardado.set(k, n); return n;
}
// O começo do verbete de até 20 termos, em um pedido só. Vira as definições das questões. Páginas de "outros significados" ficam de fora.
export async function termos(lista) {
  const l = [...new Set(String(lista || '').split('|').map((x) => x.trim().slice(0, 80)).filter(Boolean))].slice(0, 20), k = 'termos:' + l.join('|'), g = guardado.get(k); if (g) return g; if (!l.length) return { itens: [] };
  const j = await pegar(`https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts%7Cpageprops&ppprop=disambiguation&exintro=1&explaintext=1&exlimit=20&redirects=1&titles=${e(l.join('|'))}`);
  const n = { itens: Object.values(j.query?.pages || {}).filter((p) => p.extract && !p.pageprops).map((p) => ({ t: p.title, x: p.extract.slice(0, 900) })), em: Date.now() }; guardado.set(k, n); return n;
}
// As respostas de api/achar, iguais no servidor e na versão do navegador.
export const responder = (id, sub) => { if (id === 'video') return video(sub); if (id === 'termos') return termos(sub); if (id === 'pagina') { const [s, ...t] = String(sub).split(':'); return pagina(s, t.join(':')); } return achar(id, sub); };
