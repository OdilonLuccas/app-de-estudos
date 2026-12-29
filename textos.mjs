// Pesquisa dentro dos PDFs da biblioteca. Lê uma vez, em segundo plano, e guarda o texto só neste computador.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
const VAZIAS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'o',
  'a',
  'os',
  'as',
  'em',
  'no',
  'na',
  'um',
  'uma',
  'para',
  'por',
  'com',
  'que',
  'ou',
]);
export const plano = (t) =>
  String(t)
    .normalize('NFC')
    .replace(/./gsu, (c) => {
      const d = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return (d.length === c.length ? d : c).toLowerCase().slice(0, c.length);
    });
export const palavras = (q) =>
  [
    ...new Set(
      plano(q)
        .split(/[^\p{L}\p{N}]+/u)
        .filter((x) => x.length > 1 && !VAZIAS.has(x)),
    ),
  ].slice(0, 8);
const conta = (t, p) => {
  let n = 0;
  let i = -1;
  while (n < 6 && (i = t.indexOf(p, i + 1)) >= 0)
    if ((!i || !/[\p{L}\p{N}]/u.test(t[i - 1])) && (p.length > 3 || !/[\p{L}\p{N}]/u.test(t[i + p.length] || ' '))) n++;
  return n;
};
// livros: Map(caminho, { p: [texto de cada página], n: [o mesmo, sem acento] })
export function procurar(livros, q, limite = 12) {
  const ps = palavras(q);
  const frase = plano(q).trim();
  const r = [];
  if (!ps.length) return r;
  for (const [arq, l] of livros) {
    let m = null;
    const nome = plano(arq.split('/').at(-1));
    for (const [i, t] of l.n.entries()) {
      let v = 0;
      for (const p of ps) {
        const c = conta(t, p);
        if (!c) {
          v = 0;
          break;
        }
        v += c;
      }
      if (!v) continue;
      if (ps.length > 1 && t.includes(frase)) v += 10;
      v += ps.filter((p) => nome.includes(p)).length * 4;
      if (!m || v > m.v) m = { v, i };
    }
    if (m) r.push({ arq, pg: m.i + 1, v: m.v });
  }
  return r
    .sort((a, b) => b.v - a.v)
    .slice(0, limite)
    .map(({ arq, pg }) => {
      const l = livros.get(arq);
      const t = l.n[pg - 1];
      const i = Math.max(
        0,
        t.includes(frase) ? t.indexOf(frase) : Math.min(...ps.map((p) => t.indexOf(p)).filter((x) => x >= 0)),
      );
      const a = Math.max(0, i - 70);
      return { arq, pg, trecho: (a ? '…' : '') + l.p[pg - 1].slice(a, a + 230).replace(/ ?‖ ?/g, ' ') + '…' };
    });
}
// ---------- Pontos principais de uma aula: frases inteiras do material, para conferir o que a pessoa lembrou ----------
const COMUNS = new Set(
  'para como mais sera isso esta este essa esse pela pelo pelos pelas entre sobre cada todo toda todos todas pode podem deve devem quando onde qual quais tambem apenas seja sejam foram tenha exemplo aula slide sendo assim muito outro outra outros outras mesmo mesma atraves partir forma nesta neste'.split(
    ' ',
  ),
);
export const raizes = (x) => [
  ...new Set(
    plano(x)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 3 && !COMUNS.has(w))
      .map((w) => w.slice(0, 6)),
  ),
];
export function frequencias(livros) {
  const df = new Map();
  const ja = new Set();
  for (const l of livros.values()) {
    const j = l.p.join(' ');
    const k = j.slice(0, 2000);
    if (ja.has(k)) continue;
    ja.add(k);
    for (const r of raizes(j)) df.set(r, (df.get(r) || 0) + 1);
  }
  return { df, n: Math.max(1, ja.size) };
}
const RUIDO =
  /https?:|www\.|\.com|fonte:|dispon[ií]vel em|acesso em|professor|figura \d|tabela \d|nesta aula|nesse contexto|voc[eê] (ver|vi|apr)|considera[cç][oõ]es finais|refer[eê]ncias|cap[ií]tulo|editora|vejamos|vamos |\/\/|[{}]|\?$/i;
// Título curto seguido de texto vira "Título: texto". Título que se repete em várias páginas é cabeçalho e sai.
function pedacos(pag, titulos) {
  const r = [];
  const bl = pag
    .replace(/^slide \d+ /i, '')
    .split('‖')
    .map((x) => x.trim())
    .filter(Boolean);
  let tit = '';
  for (const b of bl) {
    if (b.length < 60 && !/[.;!?]$/.test(b) && !/[•✓➢▪]/.test(b)) {
      tit = (titulos.get(b) || 0) > 2 || !/\p{L}{3}/u.test(b) ? '' : b.replace(/[:\s]+$/, '');
      continue;
    }
    const l = b.split(/[•✓➢▪❖►●■]|\s–\s(?=[A-ZÀ-Ú])|\so\s(?=[A-ZÀ-Ú])|(?<=[.!?;])\s+(?=[A-ZÀ-Ú\d])/u);
    if (tit && l[0] && !/^[•✓➢▪]/.test(b) && l[0].length + tit.length < 230) l[0] = `${tit}: ${l[0].trim()}`;
    tit = '';
    r.push(...l);
  }
  return r;
}
export function pontos(livros, freq, arqs, max = 7) {
  const titulos = new Map();
  for (const arq of arqs)
    for (const pag of livros.get(arq)?.p || [])
      for (const b of new Set(pag.split('‖').map((x) => x.trim()))) titulos.set(b, (titulos.get(b) || 0) + 1);
  // central é a palavra que aparece várias vezes nesta aula e pouco nas outras
  const tf = new Map();
  for (const arq of arqs)
    for (const pag of livros.get(arq)?.p || [])
      for (const w of plano(pag).split(/[^\p{L}\p{N}]+/u))
        if (w.length > 3) tf.set(w.slice(0, 6), (tf.get(w.slice(0, 6)) || 0) + 1);
  const peso = (r) =>
    Math.log((freq.n + 1) / (freq.df.get(r) || 1)) * Math.min(1, Math.log(1 + (tf.get(r) || 1)) / Math.log(6));
  const l = [];
  for (const arq of arqs)
    for (const [i, pag] of (livros.get(arq)?.p || []).entries())
      for (const f of pedacos(pag, titulos)) {
        const x = f
          .replace(/\s+/g, ' ')
          .replace(/- (?=\p{Ll})/gu, '')
          .replace(/[;,:]$/, '')
          .trim();
        if (
          x.length < 50 ||
          /^(links?|obs|note|al[eé]m disso|ou seja)\b/i.test(x) ||
          x.length > 240 ||
          RUIDO.test(x) ||
          (x.match(/[()=<>;_|]/g) || []).length > 6 ||
          /^\p{Ll}/u.test(x)
        )
          continue;
        const rs = raizes(x)
          .map((r) => [r, peso(r)])
          .sort((a, b) => b[1] - a[1]);
        if (rs.length < 4) continue;
        const ch = rs.slice(0, 5);
        l.push({
          arq,
          pg: i + 1,
          x,
          ch: ch.map((c) => c[0]),
          v:
            ch.reduce((a, c) => a + c[1], 0) / ch.length +
            (/\b(é|são|permite|significa|serve|deve|utiliza|consiste|identifica|define|garante|não)\b/i.test(x)
              ? 1.2
              : 0) +
            (/^[^:]{3,45}:\s/.test(x) ? 0.8 : 0) +
            (/^Slides/.test(arq.split('/').at(-1)) || /\/Slides\//i.test(arq) ? 0.8 : 0),
        });
      }
  const r = [];
  for (const p of l.sort((a, b) => b.v - a.v)) {
    if (r.length >= max) break;
    if (
      r.filter((y) => y.arq === p.arq && y.pg === p.pg).length >= 2 ||
      r.some((y) => y.ch.filter((c) => p.ch.includes(c)).length >= 3)
    )
      continue;
    r.push(p);
  }
  return r.sort((a, b) => arqs.indexOf(a.arq) - arqs.indexOf(b.arq) || a.pg - b.pg).map(({ v, ...p }) => p);
}
// Junta o texto da página. Onde a letra muda de tamanho ou há um vão grande, põe ‖: é a fronteira entre título e texto.
export function emTexto(itens) {
  let r = '';
  let h = 0;
  let y = 0;
  for (const x of itens) {
    if (!x.str.trim()) {
      r += x.str || (x.hasEOL ? ' ' : '');
      continue;
    }
    const a = Math.hypot(x.transform[2], x.transform[3]) || x.height || 0;
    const b = x.transform[5];
    if (h && (Math.abs(a - h) > h * 0.12 || Math.abs(b - y) > Math.max(a, h) * 2)) r += ' ‖ ';
    r += x.str + (x.hasEOL ? ' ' : '');
    h = a;
    y = b;
  }
  return r;
}
export function abrirTextos(dados) {
  const ab = new Map();
  const pasta = path.join(dados, 'textos');
  let n = 0;
  const abrir = (raiz) => {
    if (ab.has(raiz)) return ab.get(raiz);
    fs.mkdirSync(pasta, { recursive: true, mode: 0o700 });
    const x = { feitos: 0, total: 0, pronto: false, esp: new Map() };
    ab.set(raiz, x);
    x.w = new Worker(fileURLToPath(import.meta.url), {
      workerData: {
        raiz,
        arq: path.join(pasta, createHash('sha256').update(raiz).digest('hex').slice(0, 16) + '.json'),
      },
    });
    x.w.unref();
    x.w.on('message', (m) => {
      if (m.id) {
        x.esp.get(m.id)?.(m.r);
        x.esp.delete(m.id);
      } else Object.assign(x, m);
    });
    x.w.on('error', (e) => {
      console.error('Pesquisa nos PDFs:', e.message);
      x.falhou = true;
      for (const f of x.esp.values()) f([]);
      ab.delete(raiz);
    });
    return x;
  };
  const pedir = (x, m) =>
    new Promise((ok) => {
      x.esp.set(++n, ok);
      x.w.postMessage({ id: n, ...m });
      setTimeout(() => ok([]), 15000).unref();
    });
  return {
    async pontos(raiz, arqs) {
      const x = abrir(raiz);
      return { pronto: x.pronto, feitos: x.feitos, total: x.total, pontos: x.pronto ? await pedir(x, { arqs }) : [] };
    },
    fechar: () => Promise.all([...ab.values()].map((x) => x.w.terminate())),
    async buscar(raiz, q) {
      const x = abrir(raiz);
      const achados = q
        ? await new Promise((ok) => {
            x.esp.set(++n, ok);
            x.w.postMessage({ id: n, q });
            setTimeout(() => ok([]), 15000).unref();
          })
        : [];
      return { feitos: x.feitos, total: x.total, pronto: x.pronto, achados };
    },
  };
}
if (!isMainThread && workerData?.raiz) {
  const { raiz, arq } = workerData;
  const livros = new Map();
  let freq = null;
  console.log = console.warn = () => {};
  parentPort.on('message', ({ id, q, arqs }) => {
    let r = [];
    try {
      r = arqs ? pontos(livros, (freq ||= frequencias(livros)), arqs) : procurar(livros, q);
    } catch {
      // pedido ruim: devolve vazio
    }
    parentPort.postMessage({ id, r });
  });
  const { indice, dentro } = await import('./biblioteca.mjs');
  const W = path.join(path.dirname(fileURLToPath(import.meta.url)), 'web', 'pdf');
  const L = await import(pathToFileURL(path.join(W, 'pdf.min.mjs')).href);
  L.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(W, 'pdf.worker.min.mjs')).href;
  let velho = {};
  try {
    velho = JSON.parse(fs.readFileSync(arq));
  } catch {
    // primeira vez, ou arquivo estragado: lê tudo de novo
  }
  const novo = {};
  const l = (await indice(raiz)).flatMap((c) =>
    c.aulas.flatMap((a) => a.arqs.filter((x) => x.t === 'pdf').map((x) => x.p)),
  );
  let feitos = 0;
  let mudou = Object.keys(velho).length !== l.length;
  const guardar = () => {
    fs.writeFileSync(arq + '.novo', JSON.stringify(novo), { mode: 0o600 });
    fs.renameSync(arq + '.novo', arq);
  };
  parentPort.postMessage({ total: l.length });
  for (const p of l) {
    const f = dentro(raiz, p);
    feitos++;
    if (!f) continue;
    const st = fs.statSync(f);
    const k = 'b' + st.size + ':' + Math.floor(st.mtimeMs);
    let x = velho[p];
    if (x?.k !== k) {
      mudou = true;
      x = { k, p: [] };
      try {
        const d = await L.getDocument({
          data: new Uint8Array(await fs.promises.readFile(f)),
          verbosity: 0,
          isEvalSupported: false,
        }).promise;
        for (let i = 1; i <= d.numPages; i++)
          x.p.push(
            emTexto((await (await d.getPage(i)).getTextContent()).items)
              .normalize('NFC')
              .replace(/\s+/g, ' ')
              .trim(),
          );
        await d.destroy();
      } catch {
        // PDF que não abre fica sem texto, e os outros seguem
      }
    }
    novo[p] = x;
    livros.set(p, { p: x.p, n: x.p.map(plano) });
    if (feitos % 15 === 0) {
      parentPort.postMessage({ feitos });
      await new Promise((r) => setImmediate(r));
    }
  }
  if (mudou) guardar();
  parentPort.postMessage({ feitos, pronto: true });
}
