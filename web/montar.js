// Transforma um texto aberto (Wikipédia, Wikilivros) em aula guiada, cartões e questões. Regras puras, sem rede e sem IA: só usa frases do próprio texto.
import { semAcento, palavras } from './nucleo.js';
const SECOES_FORA =
  /^(ver também|refer[êe]ncias|liga[çc][õo]es externas|bibliografia|notas|leitura adicional|galeria|fontes|leituras?|nota|cita[çc][õo]es|etimologia|v[ií]deos?|exerc[ií]cios|[ií]ndice|discografia|filmografia|premia[çc][õo]es)/i;
const ABREVIACAO =
  /\b(dr|dra|sr|sra|prof|séc|sec|ex|art|arts|fig|cap|vol|ed|etc|aprox|gen|cel|sto|sta|av|núm|nº|p|pp|pág|inc|ltda|cia|vs|cf|ca|c|d|lat|gr|ing|fr|al)\.$/i;
export function frases(t) {
  const r = [];
  for (const par of String(t || '').split('\n')) {
    let a = '';
    const x = par
      .replace(
        /\s*\((?:[^()]*(?:latim|grego|inglês|francês|alemão|italiano|espanhol|árabe|AFI|pronúncia|lit\.|do lat|do gr)[^()]*)\)/gi,
        '',
      )
      .replace(/\[[^\]]{0,30}\]/g, '')
      .replace(/\(\s*[,;]?\s*\)/g, '')
      .replace(/\s+([,.;:])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    for (const p of x.split(/(?<=[.!?]["”»]?)\s+(?=["“«]?[A-ZÀ-Ý0-9])/)) {
      a = a ? a + ' ' + p : p;
      if (ABREVIACAO.test(a) || /\b[A-ZÀ-Ý]\.$/.test(a)) continue;
      r.push(a);
      a = '';
    }
    if (a) r.push(a);
  }
  return r;
}
const abre = (f) =>
  (f.match(/\(/g) || []).length === (f.match(/\)/g) || []).length && (f.match(/["“”]/g) || []).length % 2 === 0;
// Frases que dependem da anterior ("Este", "Isso", "No entanto") não funcionam sozinhas.
const FRASE_DEPENDENTE =
  /^(est[ea]s?|iss?to|isso|ess[ea]s?|ele|ela|eles|elas|seus?|suas?|no entanto|porém|contudo|entretanto|todavia|além d|também|por exemplo|assim|portanto|dess[ea]|dest[ea]|ness[ea]|nest[ea]|tal|tais|entre (ele|ela)s|mas |e |ou |já |aquel|outr[oa]s?|o mesmo|a mesma|ambos|ambas|daí|então|por isso|segundo ele|logo|mas\b|posteriormente|nel[ea]s?\b|del[ea]s?\b|dentre|entre seus|à priori|afinal|a outra|usa |a partir d|em seguida|depois diss|durante ess|a ideia foi|qual |quais )/i;
export const fraseBoa = (f) =>
  f.length >= 45 &&
  f.length <= 300 &&
  /[.!?]["”»]?$/.test(f) &&
  /^["“«]?[A-ZÀ-Ý0-9]/.test(f) &&
  !/[{}\\=|<>]|displaystyle|https?:|ISBN|\b(adiante|a seguir|em debate|recém-descrit|repeti-l)|\b(acima|abaixo)(?! d)|\b(ver|veja) (também|artigo)/i.test(
    f,
  ) &&
  abre(f);
export function secoes(texto) {
  const r = [{ t: '', n: 1, x: '' }];
  for (const l of String(texto || '').split('\n')) {
    const m = /^(=+)\s*(.+?)\s*\1$/.exec(l.trim());
    if (m) r.push({ t: m[2], n: m[1].length, x: '' });
    else r.at(-1).x += l + '\n';
  }
  // As partes menores entram na parte maior a que pertencem.
  const g = [];
  let fora = false;
  for (const s of r) {
    if (s.n <= 2) {
      fora = SECOES_FORA.test(s.t);
      if (!fora) g.push({ t: s.t, x: s.x, sub: [] });
    } else if (!fora && !SECOES_FORA.test(s.t)) {
      g.at(-1).x += s.x;
      g.at(-1).sub.push(s.t);
    }
  }
  return g;
}
const limpaT = (t) => t.replace(/\s*\([^)]*\)$/, '').trim();
function pesos(todas) {
  const c = new Map();
  for (const f of todas) for (const p of new Set(palavras(f))) c.set(p, (c.get(p) || 0) + 1);
  return c;
}
function melhores(fs, n, w, alvo) {
  const l = fs
    .map((f, i) => {
      if (!fraseBoa(f) || (FRASE_DEPENDENTE.test(f) && i)) return null;
      const p = palavras(f);
      return {
        f,
        i,
        v:
          p.reduce((a, x) => a + Math.min(6, w.get(x) || 0), 0) / Math.sqrt(p.length || 1) +
          (p.some((x) => alvo.has(x)) ? 4 : 0) +
          (/\b(é|são|consiste|significa|chama-se|divide-se|caracteriza|ocorre|serve|permite)\b/.test(f) ? 3 : 0) +
          (i < 2 ? 3 : 0) -
          (f.length > 220 ? 2 : 0),
      };
    })
    .filter(Boolean);
  return l
    .sort((a, b) => b.v - a.v)
    .slice(0, n)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.f);
}
const escapa = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const acha = (f, t) => new RegExp(`(?<![\\p{L}\\d-])${escapa(t)}(?![\\p{L}\\d-])`, 'iu').exec(f);
// Termos importantes: as ligações do próprio texto que aparecem escritas nele.
function termos(links, texto, titulo) {
  const t0 = new Set(palavras(titulo));
  const v = new Map();
  for (const l of links || []) {
    const n = limpaT(l);
    if (
      n.length < 4 ||
      n.length > 40 ||
      /^\d|:|\bde \d{4}$|^(século|década|lista|anos?|língua)\b/i.test(n) ||
      palavras(n).every((p) => t0.has(p))
    )
      continue;
    const m = acha(texto, n);
    if (m) v.set(semAcento(n).toLowerCase(), m[0]);
  }
  return [...v.values()];
}
const maiuscula = (x) => /^[A-ZÀ-Ý]/.test(x);
const plural = (x) => /s$/i.test(x.split(' ')[0]);
const fimG = (x) => (/(a|ã|ção|dade|ência|ância)s?$/i.test(x.split(' ')[0]) ? 'f' : 'm');
const jeitoDe = (t) => `${maiuscula(t) ? 'M' : 'm'}${plural(t) ? 'p' : 's'}${fimG(t)}`;
// Sigla só concorre com sigla, e nome composto com nome composto: senão a resposta se entrega.
const feitio = (x) => (/^[A-Z0-9-]{2,}$/.test(x) ? 's' : /\s/.test(x) ? 'c' : 'n');
function erradas(certa, todos, frase, sorte) {
  const c = jeitoDe(certa);
  const ok = todos.filter(
    (x) =>
      semAcento(x).toLowerCase() !== semAcento(certa).toLowerCase() &&
      !acha(frase, x) &&
      !palavras(x).some((p) => palavras(certa).includes(p)) &&
      maiuscula(x) === maiuscula(certa) &&
      plural(x) === plural(certa) &&
      (!maiuscula(x) || feitio(x) === feitio(certa)),
  );
  const l = ok
    .map((x) => [
      (jeitoDe(x) === c ? 0 : 2) +
        Math.abs(x.length - certa.length) / 8 +
        (x.split(' ').length === certa.split(' ').length ? 0 : 1) +
        sorte() * 0.8,
      x,
    ])
    .sort((a, b) => a[0] - b[0]);
  const r = [];
  for (const [, x] of l) {
    if (!r.some((y) => palavras(y).some((p) => palavras(x).includes(p)))) r.push(x);
    if (r.length === 3) break;
  }
  return r;
}
function lacunas(fs, todos, n, sorte) {
  const r = [];
  const usados = new Set();
  for (const f of fs) {
    if (r.length >= n) break;
    if (!fraseBoa(f) || FRASE_DEPENDENTE.test(f) || f.length > 240) continue;
    const c = todos
      .filter((t) => !usados.has(t))
      .map((t) => [t, acha(f, t)])
      .filter(([, m]) => m && m.index > 0)
      .sort((a, b) => b[0].length - a[0].length)[0];
    if (!c) continue;
    const certa = c[1][0];
    const er = erradas(certa, todos, f, sorte);
    if (er.length < 3) continue;
    usados.add(c[0]);
    r.push({
      p: `Complete: ${f.slice(0, c[1].index)}_____${f.slice(c[1].index + certa.length)}`,
      o: [certa, ...er],
      e: f,
    });
  }
  return r;
}
// "Tríade é um acorde de três sons." vira "O que é tríade?"
function definicoes(fs, n, ts, titulo) {
  const conhece = new Set([titulo, ...ts].map((x) => semAcento(x)));
  const r = [];
  const ja = new Set();
  for (const f of fs) {
    if (r.length >= n || !fraseBoa(f) || FRASE_DEPENDENTE.test(f)) continue;
    const m =
      /^(?:Na |No |Em |Nas |Nos )?(?:[^,]{3,40}, )?((?:O|A|Os|As|Um|Uma) )?([^,.;:()]{3,45}?) (?:é|são) ((?:um|uma|uns|umas|o|a|os|as) .{20,})$/.exec(
        f,
      );
    if (
      !m ||
      /\b(que|quando|onde|não|foi|como|se|do|da|dos|das|também|maior|principal)$/i.test(m[2]) ||
      m[2].split(' ').length > 5 ||
      !conhece.has(semAcento(m[2])) ||
      ja.has(semAcento(m[2]).slice(0, 6))
    )
      continue;
    ja.add(semAcento(m[2]).slice(0, 6));
    const s = / (são) /.test(f.slice(m[0].indexOf(m[2]) + m[2].length, m[0].indexOf(m[2]) + m[2].length + 5));
    r.push({
      p: `O que ${s ? 'são' : 'é'} ${maiuscula(m[2].slice(1)) || (!m[1] && /[A-ZÀ-Ý]/.test(m[2].slice(1))) ? m[2] : m[2][0].toLowerCase() + m[2].slice(1)}?`,
      r: f,
    });
  }
  return r;
}
const marca = (f, ts) => {
  let r = f;
  let n = 0;
  for (const t of [...ts].sort((a, b) => b.length - a.length)) {
    if (n >= 2) break;
    const m = acha(r, t);
    if (m && !/<b>/.test(r.slice(Math.max(0, m.index - 40), m.index + 40))) {
      r = r.slice(0, m.index) + '<b>' + m[0] + '</b>' + r.slice(m.index + m[0].length);
      n++;
    }
  }
  return r;
};
const nomeParte = (t) => t.replace(/\s*-\s.*$/, '').slice(0, 70);
// Só uma parte do texto (parte) ou o texto todo. Devolve null quando não há material suficiente para uma aula honesta.
export function aulaDeTexto({ t, texto, links, u, autor }, { parte = '', sorte = Math.random } = {}) {
  const todas = secoes(texto);
  const so = parte && todas.find((s) => s.t === parte);
  const usa = so ? [so] : todas;
  const limpo = usa.map((s) => ({ ...s, f: frases(s.x) }));
  const fs = limpo.flatMap((s) => s.f);
  const uteis = fs.filter(fraseBoa);
  if (uteis.length < 5) return null;
  const w = pesos(uteis);
  const alvo = new Set(palavras(parte && !/^hist/i.test(parte) ? parte : t));
  const tudo = frases(todas.map((s) => s.x).join('\n'));
  const ts = termos(links, tudo.join('\n'), t);
  const passos = [];
  const usadas = new Set();
  const poe = (nome, l) => {
    l = l.filter((f) => !usadas.has(f));
    if (!l.length) return;
    l.forEach((f) => usadas.add(f));
    passos.push({ t: nome, x: l.map((f) => marca(f, ts)).join(' ') });
  };
  if (so || limpo.length === 1 || !limpo.slice(1).some((s) => melhores(s.f, 2, w, alvo).length)) {
    const b = melhores(fs, 8, w, alvo);
    poe('A ideia', b.slice(0, 2));
    poe('Como funciona', b.slice(2, 4));
    poe('Mais um passo', b.slice(4, 6));
    poe('Para completar', b.slice(6, 8));
  } else {
    poe('A ideia', melhores(limpo[0].f, 2, w, alvo));
    const l = limpo
      .slice(1)
      .map((s, i) => ({ s, i, v: melhores(s.f, 2, w, alvo), n: s.f.filter(fraseBoa).length }))
      .filter((x) => x.v.length);
    for (const x of l
      .sort((a, b) => Math.min(b.n, 12) - (b.i > 5 ? 4 : 0) - (Math.min(a.n, 12) - (a.i > 5 ? 4 : 0)))
      .slice(0, 4)
      .sort((a, b) => a.i - b.i))
      poe(nomeParte(x.s.t), x.v);
  }
  if (passos.length < 2) return null;
  const ordem = [...usadas, ...melhores(fs, 30, w, alvo).filter((f) => !usadas.has(f))];
  const q = lacunas(ordem, ts, 6, sorte);
  const c = definicoes([...ordem, ...tudo], 4, ts, t);
  const ideia = [...usadas][0];
  return {
    guia: {
      ideia,
      passos,
      exemplo: null,
      termos: ts.slice(0, 6).join('; '),
      auto: true,
      fonte: { t, u, autor, parte: so ? parte : '' },
    },
    questoes: q,
    cartoes: c,
    pedir: pedirTermos(links, [...usadas].join('\n'), tudo.join('\n'), t),
  };
}
// Tira os parênteses, mesmo um dentro do outro.
const semPar = (x) => {
  let r = '';
  let n = 0;
  for (const c of x) {
    if (c === '(') n++;
    else if (c === ')') {
      if (n) n--;
    } else if (!n) r += c;
  }
  return r
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
};
const raizes = (x) => palavras(x).map((p) => p.slice(0, Math.max(4, p.length - 2)));
// "Magma é a rocha derretida que..." vira { termo: 'magma', d: 'Rocha derretida que...' }. Devolve null se a frase não define.
export function definir({ t, x }) {
  const termo = limpaT(t);
  const f = frases(
    semPar(
      String(x || '')
        .split('\n')
        .find((l) => l.trim().length > 30) || '',
    ),
  )[0];
  if (!f || (!fraseBoa(f + (/[.!?]$/.test(f) ? '' : '.')) && f.length < 300)) return null;
  const m =
    /^(.{2,90}?),? (?:é|são) (?:(?:a|o) (?:designação|nome|termo|denominação)(?: \w+)? (?:a|à|ao|aos|às) )?((?:um|uma|uns|umas|o|a|os|as|qualquer|todo|toda|cada|parte|conjunto|tipo) .{18,})$/.exec(
      f,
    );
  if (!m) return null;
  const rt = raizes(termo);
  if (!rt.length || !raizes(m[1]).some((p) => rt.includes(p))) return null;
  let d = m[2].replace(/[.;]\s*$/, '');
  if (d.length > 150) {
    const c = Math.max(d.lastIndexOf(', ', 150), d.lastIndexOf('; ', 150));
    if (c < 35) return null;
    d = d.slice(0, c);
  }
  if (
    /^((um|uma|o|a) )?(que|termos?|palavras?|express[ãõ]\w+|nomes?|designa\w+|vocábulo|conceito|assunto|tema)\b/i.test(
      d,
    ) ||
    /\b(que|de|do|da|e|ou|como|com|em|por|para|um|uma)$/i.test(d) ||
    abre(d) === false ||
    /[{}\\=|<>]/.test(d)
  )
    return null;
  if (!/^(um|uma|o|a|os|as) (dos|das|mais|maior|menor|principal|seu|sua)\b/i.test(d))
    d = d.replace(/^(um|uma|uns|umas|o|a|os|as) /i, '');
  return {
    termo: /^[A-ZÀ-Ý][^A-ZÀ-Ý]*$/.test(termo) ? termo[0].toLowerCase() + termo.slice(1) : termo,
    d: d[0].toUpperCase() + d.slice(1),
  };
}
// Os títulos que valem definição: termos comuns ou siglas que aparecem no texto da aula, primeiro os que a aula mostra.
function pedirTermos(links, mostrado, texto, titulo) {
  const v = [];
  const t0 = semAcento(titulo);
  for (const l of links || []) {
    const n = limpaT(l);
    if (
      n.length < 3 ||
      n.length > 45 ||
      /\d{3}|:|^(lista|século|década|anos?|língua)\b/i.test(n) ||
      semAcento(n) === t0
    )
      continue;
    const a = acha(mostrado, n);
    const b = a || acha(texto, n);
    if (!b || (maiuscula(b[0]) && !/^[A-Z0-9-]{2,}$/.test(b[0]) && !a)) continue;
    if (
      maiuscula(b[0]) &&
      !/^[A-Z0-9-]{2,}$/.test(b[0]) &&
      !/^(?:.*[.!?]\s)?$/.test((a ? mostrado : texto).slice(Math.max(0, b.index - 3), b.index))
    )
      continue;
    v.push([(a ? 3 : 0) + Math.min(12, texto.split(b[0]).length - 1), l]);
  }
  return v
    .filter((x) => x[0] > 1)
    .sort((x, y) => y[0] - x[0])
    .slice(0, 19)
    .map((x) => x[1]);
}
const nucleoDe = (d) => raizes(d)[0];
// Junta à aula as definições dos termos: uma parte "Palavras importantes", questões e cartões. As opções erradas são definições reais de outros termos, sempre de outro tipo de coisa.
export function comTermos(r, itens, sorte = Math.random) {
  const defs = [];
  const ja = new Set();
  for (const i of itens || []) {
    const d = definir(i);
    if (!d || ja.has(semAcento(d.termo))) continue;
    ja.add(semAcento(d.termo));
    defs.push(d);
  }
  const peca = new Map(r.pedir.map((l, i) => [semAcento(limpaT(l)), i]));
  defs.sort((a, b) => (peca.get(semAcento(a.termo)) ?? 99) - (peca.get(semAcento(b.termo)) ?? 99));
  const conta = (d) => raizes(d.termo).some((p) => raizes(d.d).includes(p));
  const parecidas = (a, b) => {
    const x = new Set(raizes(a.d));
    const y = raizes(b.d);
    const n = y.filter((p) => x.has(p)).length;
    return (
      nucleoDe(a.d) === nucleoDe(b.d) ||
      n / Math.min(x.size, y.length) > 0.34 ||
      raizes(a.termo).some((p) => raizes(b.termo).includes(p)) ||
      raizes(a.termo).some((p) => y.includes(p)) ||
      raizes(b.termo).some((p) => x.has(p))
    );
  };
  const q = [];
  const usa = [];
  for (const c of defs) {
    if (q.length >= 4) break;
    if (conta(c)) continue;
    const o = [];
    for (const x of defs
      .filter((y) => y !== c && !conta(y) && !parecidas(c, y))
      .map((y) => [Math.abs(y.d.length - c.d.length) / 40 + sorte(), y])
      .sort((a, b) => a[0] - b[0])) {
      if (!o.some((y) => parecidas(y, x[1]))) o.push(x[1]);
      if (o.length === 3) break;
    }
    if (o.length < 3) continue;
    usa.push(c);
    const e = `${c.termo[0].toUpperCase() + c.termo.slice(1)}: ${c.d[0].toLowerCase() + c.d.slice(1)}.`;
    q.push(
      q.length % 2
        ? { p: `Qual termo combina com esta definição? "${c.d}."`, o: [c.termo, ...o.map((x) => x.termo)], e }
        : { p: `O que é "${c.termo}"?`, o: [c.d, ...o.map((x) => x.d)], e },
    );
  }
  if (!usa.length) return r;
  const passos = [
    ...r.guia.passos,
    {
      t: 'Palavras importantes',
      x: usa
        .map((c) => `<b>${c.termo[0].toUpperCase() + c.termo.slice(1)}</b>: ${c.d[0].toLowerCase() + c.d.slice(1)}.`)
        .join(' '),
    },
  ];
  const cs = new Set(r.cartoes.map((c) => semAcento(c.p)));
  return {
    ...r,
    guia: { ...r.guia, passos, fonte: { ...r.guia.fonte, verbetes: true } },
    questoes: [...q, ...r.questoes.slice(0, Math.max(2, 6 - q.length))],
    cartoes: [
      ...r.cartoes,
      ...usa.map((c) => ({ p: `O que é "${c.termo}"?`, r: c.d + '.' })).filter((c) => !cs.has(semAcento(c.p))),
    ].slice(0, 6),
  };
}
// "Ossos e articulações": uma aula só, com o melhor de cada texto.
export function juntarAulas(a, b) {
  const p = (r) =>
    r.guia.passos.slice(0, 3).map((x, i) => ({
      t: i ? `${r.guia.fonte.t}: ${x.t[0].toLowerCase() + x.t.slice(1)}` : r.guia.fonte.t,
      x: x.x,
    }));
  const troca = (x, y) => x.flatMap((v, i) => (y[i] ? [v, y[i]] : [v])).concat(y.slice(x.length));
  return {
    guia: {
      ...a.guia,
      passos: [...p(a), ...p(b)],
      termos: [a.guia.termos, b.guia.termos].filter(Boolean).join('; '),
      fonte: { ...a.guia.fonte, mais: b.guia.fonte },
    },
    questoes: troca(a.questoes, b.questoes).slice(0, 6),
    cartoes: troca(a.cartoes, b.cartoes).slice(0, 4),
    pedir: troca(a.pedir, b.pedir).slice(0, 19),
  };
}
// As partes de um texto grande viram os assuntos de uma matéria nova.
export function roteiro({ t, texto }, n = 10) {
  const s = secoes(texto).map((x) => ({ ...x, n: frases(x.x).filter(fraseBoa).length }));
  const l = s.slice(1).filter((x) => x.n >= 5);
  if (l.length < 2) return [];
  return [
    ...(s[0].n >= 5 ? [{ nome: `${t}: visão geral`, parte: '' }] : []),
    ...l.slice(0, n - 1).map((x) => ({
      nome:
        palavras(x.t).length < 2 && !palavras(x.t).some((p) => palavras(t).includes(p))
          ? `${t}: ${x.t.toLowerCase()}`
          : nomeParte(x.t),
      parte: x.t,
    })),
  ];
}
