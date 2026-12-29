// Lê uma pasta de materiais (PDF e áudio) e monta cursos, disciplinas e aulas. Só leitura: nunca muda os arquivos.
import fs from 'node:fs';
import path from 'node:path';
export const MIDIA = {
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg',
  '.aac': 'audio/aac',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};
const TIPO = /^(pdfs?|slides?|[aá]udios?|apostilas?|materia(l|is)|resumos?)$/i;
const ordem = (a, b) => a.localeCompare(b, 'pt', { numeric: true });
export async function indice(raiz) {
  const arqs = [];
  async function andar(d, nivel) {
    let e;
    try {
      e = await fs.promises.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const x of e.sort((a, b) => ordem(a.name, b.name))) {
      if (arqs.length >= 20000) return;
      if (x.name.startsWith('.') || x.name.startsWith('_')) continue;
      const p = path.join(d, x.name);
      if (x.isDirectory() && nivel < 8) await andar(p, nivel + 1);
      else if (x.isFile() && MIDIA[path.extname(x.name).toLowerCase()])
        arqs.push(path.relative(raiz, p).split(path.sep));
    }
  }
  await andar(raiz, 0);
  const cursos = new Map();
  for (const p of arqs) {
    const arq = p.at(-1);
    const ext = path.extname(arq).toLowerCase();
    const nome = arq.slice(0, -ext.length);
    const dirs = p.slice(0, -1);
    const rot =
      dirs.length && TIPO.test(dirs.at(-1))
        ? dirs.pop().replace(/^[aá]udios?$/i, 'Áudio')
        : ext === '.pdf'
          ? 'PDF'
          : 'Áudio';
    const curso = dirs.shift() || path.basename(raiz);
    const grupo = dirs
      .map((x) => x.replace(/^\d+ - /, ''))
      .filter((x, i, a) => x !== a[i - 1])
      .join(' › ');
    const chave = dirs.join('/') + '|' + (/^aula \d+/i.exec(nome)?.[0].toLowerCase() || nome);
    if (!cursos.has(curso)) cursos.set(curso, new Map());
    const c = cursos.get(curso);
    if (!c.has(chave)) c.set(chave, { grupo, nome, arqs: [] });
    c.get(chave).arqs.push({ t: ext === '.pdf' ? 'pdf' : 'audio', rot, p: p.join('/') });
  }
  // a ordem das aulas segue as pastas e o número da aula, não o tipo de arquivo que apareceu primeiro
  return [...cursos].map(([nome, c]) => ({ nome, aulas: [...c].sort((a, b) => ordem(a[0], b[0])).map((x) => x[1]) }));
}
export function dentro(raiz, rel) {
  try {
    const r = fs.realpathSync(raiz);
    const f = fs.realpathSync(path.join(r, rel));
    return f.startsWith(r + path.sep) && MIDIA[path.extname(f).toLowerCase()] && fs.statSync(f).isFile() ? f : null;
  } catch {
    return null;
  }
}
export function enviar(req, res, f, cab) {
  const t = fs.statSync(f).size;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let i = 0;
  let j = t - 1;
  if (m && (m[1] || m[2])) {
    if (m[1]) {
      i = +m[1];
      if (m[2]) j = Math.min(j, +m[2]);
    } else i = Math.max(0, t - +m[2]);
    if (i > j) {
      res.writeHead(416, { 'content-range': `bytes */${t}` });
      return res.end();
    }
  }
  res.writeHead(m ? 206 : 200, {
    ...cab,
    'accept-ranges': 'bytes',
    'content-length': j - i + 1,
    ...(m && { 'content-range': `bytes ${i}-${j}/${t}` }),
  });
  const s = fs.createReadStream(f, { start: i, end: j });
  s.on('error', () => res.destroy());
  res.on('close', () => s.destroy());
  s.pipe(res);
}
// Duração em minutos, lendo só o cabeçalho. Muitos áudios de curso são MP4 com nome de .mp3 ou .aac.
export async function duracao(f) {
  const h = await fs.promises.open(f);
  try {
    const t = (await h.stat()).size;
    const ler = async (n, i) => {
      const b = Buffer.alloc(Math.min(n, Math.max(0, t - i)));
      await h.read(b, 0, b.length, i);
      return b;
    };
    const ini = await ler(64 * 1024, 0);
    if (ini.toString('latin1', 4, 8) === 'ftyp') {
      for (let i = 0, fim = t, n = 0; i + 8 <= fim && n < 200; n++) {
        const b = await ler(16, i);
        let k = b.readUInt32BE(0);
        const nome = b.toString('latin1', 4, 8);
        if (k === 1) k = Number(b.readBigUInt64BE(8));
        if (k < 8) break;
        if (nome === 'moov') {
          fim = i + k;
          i += 8;
          continue;
        }
        if (nome === 'mvhd') {
          const m = await ler(44, i);
          const v1 = m[8] === 1;
          return (
            (v1 ? Number(m.readBigUInt64BE(32)) / m.readUInt32BE(28) : m.readUInt32BE(24) / m.readUInt32BE(20)) / 60
          );
        }
        i += k;
      }
    }
    if (ini.toString('latin1', 0, 4) === 'RIFF' && ini.readUInt32LE(28)) return t / ini.readUInt32LE(28) / 60;
    const id3 =
      ini.toString('latin1', 0, 3) === 'ID3' ? 10 + ((ini[6] << 21) | (ini[7] << 14) | (ini[8] << 7) | ini[9]) : 0;
    const q = id3 < ini.length - 4 ? ini.subarray(id3) : await ler(4, id3);
    const kb =
      q[0] === 0xff && (q[1] & 0xe0) === 0xe0
        ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][q[2] >> 4]
        : 0;
    return (t * 8) / ((kb || 128) * 1000) / 60;
  } catch {
    return 0;
  } finally {
    await h.close();
  }
}
