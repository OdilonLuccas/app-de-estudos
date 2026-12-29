// Transforma um texto aberto (Wikipédia, Wikilivros) em aula guiada, cartões e questões. Regras puras, sem rede e sem IA: só usa frases do próprio texto.
import { semAcento, palavras } from './nucleo.js';
const PULA = /^(ver também|refer[êe]ncias|liga[çc][õo]es externas|bibliografia|notas|leitura adicional|galeria|fontes|leituras?|nota|cita[çc][õo]es|etimologia|v[ií]deos?|exerc[ií]cios|[ií]ndice|discografia|filmografia|premia[çc][õo]es)/i;
const ABREV = /\b(dr|dra|sr|sra|prof|séc|sec|ex|art|arts|fig|cap|vol|ed|etc|aprox|gen|cel|sto|sta|av|núm|nº|p|pp|pág|inc|ltda|cia|vs|cf|ca|c|d|lat|gr|ing|fr|al)\.$/i;
export function frases(t) {
  const r = []; for (const par of String(t || '').split('\n')) { let a = ''; const x = par.replace(/\s*\((?:[^()]*(?:latim|grego|inglês|francês|alemão|italiano|espanhol|árabe|AFI|pronúncia|lit\.|do lat|do gr)[^()]*)\)/gi, '').replace(/\[[^\]]{0,30}\]/g, '').replace(/\(\s*[,;]?\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim();
    for (const p of x.split(/(?<=[.!?]["”»]?)\s+(?=["“«]?[A-ZÀ-Ý0-9])/)) { a = a ? a + ' ' + p : p; if (ABREV.test(a) || /\b[A-ZÀ-Ý]\.$/.test(a)) continue; r.push(a); a = ''; } if (a) r.push(a); } return r;
}
const abre = (f) => (f.match(/\(/g) || []).length === (f.match(/\)/g) || []).length && (f.match(/["“”]/g) || []).length % 2 === 0;
// Frases que dependem da anterior ("Este", "Isso", "No entanto") não funcionam sozinhas.
const SOLTA = /^(est[ea]s?|iss?to|isso|ess[ea]s?|ele|ela|eles|elas|seus?|suas?|no entanto|porém|contudo|entretanto|todavia|além d|também|por exemplo|assim|portanto|dess[ea]|dest[ea]|ness[ea]|nest[ea]|tal|tais|entre (ele|ela)s|mas |e |ou |já |aquel|outr[oa]s?|o mesmo|a mesma|ambos|ambas|daí|então|por isso|segundo ele|logo|mas\b|posteriormente|nel[ea]s?\b|del[ea]s?\b|dentre|entre seus|à priori|afinal|a outra|usa |a partir d|em seguida|depois diss|durante ess|a ideia foi|qual |quais )/i;
export const boa = (f) => f.length >= 45 && f.length <= 300 && /[.!?]["”»]?$/.test(f) && /^["“«]?[A-ZÀ-Ý0-9]/.test(f) && !/[{}\\=|<>]|displaystyle|https?:|ISBN|\b(adiante|a seguir|em debate|recém-descrit|repeti-l)|\b(acima|abaixo)(?! d)|\b(ver|veja) (também|artigo)/i.test(f) && abre(f);
export function secoes(texto) {
  const r = [{ t: '', n: 1, x: '' }]; for (const l of String(texto || '').split('\n')) { const m = /^(=+)\s*(.+?)\s*\1$/.exec(l.trim()); if (m) r.push({ t: m[2], n: m[1].length, x: '' }); else r.at(-1).x += l + '\n'; }
  // As partes menores entram na parte maior a que pertencem.
  const g = []; let fora = false; for (const s of r) { if (s.n <= 2) { fora = PULA.test(s.t); if (!fora) g.push({ t: s.t, x: s.x, sub: [] }); } else if (!fora && !PULA.test(s.t)) { g.at(-1).x += s.x; g.at(-1).sub.push(s.t); } } return g;
}
const limpaT = (t) => t.replace(/\s*\([^)]*\)$/, '').trim();
function pesos(todas) { const c = new Map(); for (const f of todas) for (const p of new Set(palavras(f))) c.set(p, (c.get(p) || 0) + 1); return c; }
function melhores(fs, n, w, alvo) {
  const l = fs.map((f, i) => { if (!boa(f) || (SOLTA.test(f) && i)) return null; const p = palavras(f); return { f, i, v: p.reduce((a, x) => a + Math.min(6, w.get(x) || 0), 0) / Math.sqrt(p.length || 1) + (p.some((x) => alvo.has(x)) ? 4 : 0) + (/\b(é|são|consiste|significa|chama-se|divide-se|caracteriza|ocorre|serve|permite)\b/.test(f) ? 3 : 0) + (i < 2 ? 3 : 0) - (f.length > 220 ? 2 : 0) }; }).filter(Boolean);
  return l.sort((a, b) => b.v - a.v).slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.f);
}
const escapa = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), acha = (f, t) => new RegExp(`(?<![\\p{L}\\d-])${escapa(t)}(?![\\p{L}\\d-])`, 'iu').exec(f);
// Termos importantes: as ligações do próprio texto que aparecem escritas nele.
function termos(links, texto, titulo) { const t0 = new Set(palavras(titulo)), v = new Map(); for (const l of links || []) { const n = limpaT(l); if (n.length < 4 || n.length > 40 || /^\d|:|\bde \d{4}$|^(século|década|lista|anos?|língua)\b/i.test(n) || palavras(n).every((p) => t0.has(p))) continue; const m = acha(texto, n); if (m) v.set(semAcento(n).toLowerCase(), m[0]); } return [...v.values()]; }
const maiuscula = (x) => /^[A-ZÀ-Ý]/.test(x), plural = (x) => /s$/i.test(x.split(' ')[0]), fimG = (x) => (/(a|ã|ção|dade|ência|ância)s?$/i.test(x.split(' ')[0]) ? 'f' : 'm');
const jeitoDe = (t) => `${maiuscula(t) ? 'M' : 'm'}${plural(t) ? 'p' : 's'}${fimG(t)}`;
function erradas(certa, todos, frase, sorte) {
  const c = jeitoDe(certa), ok = todos.filter((x) => semAcento(x).toLowerCase() !== semAcento(certa).toLowerCase() && !acha(frase, x) && !palavras(x).some((p) => palavras(certa).includes(p)) && maiuscula(x) === maiuscula(certa) && plural(x) === plural(certa));
  const l = ok.map((x) => [(jeitoDe(x) === c ? 0 : 2) + Math.abs(x.length - certa.length) / 8 + (x.split(' ').length === certa.split(' ').length ? 0 : 1) + sorte() * 0.8, x]).sort((a, b) => a[0] - b[0]), r = []; for (const [, x] of l) { if (!r.some((y) => palavras(y).some((p) => palavras(x).includes(p)))) r.push(x); if (r.length === 3) break; } return r;
}
function lacunas(fs, todos, n, sorte) {
  const r = [], usados = new Set(); for (const f of fs) { if (r.length >= n) break; if (!boa(f) || SOLTA.test(f) || f.length > 240) continue;
    const c = todos.filter((t) => !usados.has(t)).map((t) => [t, acha(f, t)]).filter(([, m]) => m && m.index > 0).sort((a, b) => b[0].length - a[0].length)[0]; if (!c) continue;
    const certa = c[1][0], er = erradas(certa, todos, f, sorte); if (er.length < 3) continue; usados.add(c[0]); r.push({ p: `Complete: ${f.slice(0, c[1].index)}_____${f.slice(c[1].index + certa.length)}`, o: [certa, ...er], e: f }); } return r;
}
// "Tríade é um acorde de três sons." vira "O que é tríade?"
function definicoes(fs, n, ts, titulo) { const conhece = new Set([titulo, ...ts].map((x) => semAcento(x))); const r = [], ja = new Set(); for (const f of fs) { if (r.length >= n || !boa(f) || SOLTA.test(f)) continue; const m = /^(?:Na |No |Em |Nas |Nos )?(?:[^,]{3,40}, )?((?:O|A|Os|As|Um|Uma) )?([^,.;:()]{3,45}?) (?:é|são) ((?:um|uma|uns|umas|o|a|os|as) .{20,})$/.exec(f); if (!m || /\b(que|quando|onde|não|foi|como|se|do|da|dos|das|também|maior|principal)$/i.test(m[2]) || m[2].split(' ').length > 5 || !conhece.has(semAcento(m[2])) || ja.has(semAcento(m[2]).slice(0, 6))) continue; ja.add(semAcento(m[2]).slice(0, 6)); const s = / (são) /.test(f.slice(m[0].indexOf(m[2]) + m[2].length, m[0].indexOf(m[2]) + m[2].length + 5)); r.push({ p: `O que ${s ? 'são' : 'é'} ${maiuscula(m[2].slice(1)) || (!m[1] && /[A-ZÀ-Ý]/.test(m[2].slice(1))) ? m[2] : m[2][0].toLowerCase() + m[2].slice(1)}?`, r: f }); } return r; }
const marca = (f, ts) => { let r = f, n = 0; for (const t of [...ts].sort((a, b) => b.length - a.length)) { if (n >= 2) break; const m = acha(r, t); if (m && !/<b>/.test(r.slice(Math.max(0, m.index - 40), m.index + 40))) { r = r.slice(0, m.index) + '<b>' + m[0] + '</b>' + r.slice(m.index + m[0].length); n++; } } return r; };
const nomeParte = (t) => t.replace(/\s*-\s.*$/, '').slice(0, 70);
// Só uma parte do texto (parte) ou o texto todo. Devolve null quando não há material suficiente para uma aula honesta.
export function aulaDeTexto({ t, texto, links, u, autor }, { parte = '', sorte = Math.random } = {}) {
  const todas = secoes(texto), so = parte && todas.find((s) => s.t === parte), usa = so ? [so] : todas, limpo = usa.map((s) => ({ ...s, f: frases(s.x) })), fs = limpo.flatMap((s) => s.f), uteis = fs.filter(boa); if (uteis.length < 5) return null;
  const w = pesos(uteis), alvo = new Set(palavras(parte && !/^hist/i.test(parte) ? parte : t)), tudo = frases(todas.map((s) => s.x).join('\n')), ts = termos(links, tudo.join('\n'), t), passos = [], usadas = new Set(), poe = (nome, l) => { l = l.filter((f) => !usadas.has(f)); if (!l.length) return; l.forEach((f) => usadas.add(f)); passos.push({ t: nome, x: l.map((f) => marca(f, ts)).join(' ') }); };
  if (so || limpo.length === 1 || !limpo.slice(1).some((s) => melhores(s.f, 2, w, alvo).length)) { const b = melhores(fs, 8, w, alvo); poe('A ideia', b.slice(0, 2)); poe('Como funciona', b.slice(2, 4)); poe('Mais um passo', b.slice(4, 6)); poe('Para completar', b.slice(6, 8)); }
  else { poe('A ideia', melhores(limpo[0].f, 2, w, alvo)); const l = limpo.slice(1).map((s, i) => ({ s, i, v: melhores(s.f, 2, w, alvo), n: s.f.filter(boa).length })).filter((x) => x.v.length); for (const x of l.sort((a, b) => Math.min(b.n, 12) - (b.i > 5 ? 4 : 0) - (Math.min(a.n, 12) - (a.i > 5 ? 4 : 0))).slice(0, 4).sort((a, b) => a.i - b.i)) poe(nomeParte(x.s.t), x.v); }
  if (passos.length < 2) return null; const ordem = [...usadas, ...melhores(fs, 30, w, alvo).filter((f) => !usadas.has(f))];
  const q = lacunas(ordem, ts, 6, sorte), c = definicoes([...ordem, ...tudo], 4, ts, t), ideia = [...usadas][0];
  return { guia: { ideia, passos, exemplo: null, termos: ts.slice(0, 6).join('; '), auto: true, fonte: { t, u, autor, parte: so ? parte : '' } }, questoes: q, cartoes: c };
}
// As partes de um texto grande viram os assuntos de uma matéria nova.
export function roteiro({ t, texto }, n = 10) { const s = secoes(texto).map((x) => ({ ...x, n: frases(x.x).filter(boa).length })), l = s.slice(1).filter((x) => x.n >= 5); if (l.length < 2) return []; return [...(s[0].n >= 5 ? [{ nome: `${t}: visão geral`, parte: '' }] : []), ...l.slice(0, n - 1).map((x) => ({ nome: palavras(x.t).length < 2 && !palavras(x.t).some((p) => palavras(t).includes(p)) ? `${t}: ${x.t.toLowerCase()}` : nomeParte(x.t), parte: x.t }))]; }
