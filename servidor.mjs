// Servidor local: mostra as telas e grava os perfis. Só atende este computador.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomBytes, scrypt as sc, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { indice, dentro, enviar, MIDIA, duracao } from './biblioteca.mjs';
import { abrirCelular } from './celular.mjs';
import { abrirTextos } from './textos.mjs';
import { responder, FONTES as MATERIAL } from './web/fontes.js';
import { juntar } from './web/nucleo.js';
const scrypt = promisify(sc), AQUI = path.dirname(fileURLToPath(import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mjs': 'text/javascript; charset=utf-8', '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.ttf': 'font/ttf' };
const VERSAO = JSON.parse(fs.readFileSync(path.join(AQUI, 'package.json'), 'utf8')).version, SITE = 'OdilonLuccas/app-de-estudos';
// Há versão mais nova publicada? Pergunta no máximo duas vezes por dia; sem internet, fica quieto.
export const maisNova = (a, b) => { const [x, y] = [a, b].map((v) => (/^v?(\d+)\.(\d+)\.(\d+)$/.exec(v) || []).slice(1).map(Number)); if (x.length < 3 || y.length < 3) return false; const i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
let ultima = { em: 0, v: null }; async function novidade() {
  if (Date.now() - ultima.em > 432e5) { ultima = { em: Date.now(), v: ultima.v }; try { const r = await fetch(`https://api.github.com/repos/${SITE}/releases/latest`, { signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'app-de-estudos' } }); if (r.ok) ultima.v = String((await r.json()).tag_name); } catch {} }
  return ultima.v && maisNova(ultima.v, VERSAO) ? { versao: ultima.v.replace(/^v/, ''), url: `https://github.com/${SITE}/releases/latest` } : null;
}
// Notícias: só estes endereços, nunca um escolhido pela página.
const FONTES = { google: (q) => 'https://news.google.com/rss/search?hl=pt-BR&gl=BR&ceid=BR:pt-419&q=' + encodeURIComponent(q), g1: () => 'https://g1.globo.com/rss/g1/concursos-e-emprego/', educacao: () => 'https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml', cert: () => 'https://www.cert.br/rss/certbr-rss.xml' };
const erro = (status, msg) => Object.assign(new Error(msg), { status });

export function criar({ porta = 8095, dados = process.platform === 'win32' ? path.join(process.env.APPDATA, 'AppEstudos') : path.join(os.homedir(), '.local/share/app-estudos'), portaCelular = 8096, escuta = '127.0.0.1', materiais = os.homedir() } = {}) { // escuta e materiais só mudam no Docker
  const pasta = path.join(dados, 'perfis'), copias = path.join(dados, 'copias'), lixeira = path.join(dados, 'lixeira');
  for (const p of [pasta, copias, lixeira]) fs.mkdirSync(p, { recursive: true, mode: 0o700 });
  const chaves = new Map(), bilhetes = new Map(), guardadas = new Map(); let celular = null;
  const arq = (id) => { if (!/^[a-f0-9]{12}$/.test(id)) throw erro(404, 'Perfil não encontrado'); return path.join(pasta, id + '.json'); };
  const ler = (id) => { try { return JSON.parse(fs.readFileSync(arq(id), 'utf8')); } catch (e) { throw e.status ? e : e.code === 'ENOENT' ? erro(404, 'Perfil não encontrado') : erro(500, 'Não consegui ler este perfil. Há cópias em ' + copias); } };
  const gravar = (x) => {
    const f = arq(x.id), c = path.join(copias, `${x.id}-${new Date().toISOString().slice(0, 10)}.json`);
    if (fs.existsSync(f) && !fs.existsSync(c)) { // uma cópia por dia, 14 guardadas
      fs.copyFileSync(f, c);
      fs.readdirSync(copias).filter((n) => n.startsWith(x.id)).sort().slice(0, -14).forEach((n) => fs.unlinkSync(path.join(copias, n)));
    }
    fs.writeFileSync(f + '.novo', JSON.stringify(x, null, 1), { mode: 0o600 }); fs.renameSync(f + '.novo', f);
  };
  const textos = abrirTextos(dados);
  const publico = ({ senha, ...x }) => ({ ...x, temSenha: !!senha });
  const cifrar = async (s) => { const sal = randomBytes(16).toString('hex'); return { sal, res: (await scrypt(s, sal, 32)).toString('hex') }; };
  const abrir = (id) => { const k = randomBytes(24).toString('hex'); chaves.set(k, id); return k; };
  const corpo = async (req) => {
    if (!(req.headers['content-type'] || '').startsWith('application/json')) throw erro(415, 'Formato não aceito');
    let t = '', n = 0; req.setEncoding('utf8');
    for await (const p of req) { n += p.length; if (n > 2e7) throw erro(413, 'Grande demais'); t += p; }
    try { const x = JSON.parse(t); if (x && typeof x === 'object' && !Array.isArray(x)) return x; } catch {}
    throw erro(400, 'Dados inválidos');
  };
  const conferir = (x) => {
    if (typeof x.nome !== 'string' || !x.nome.trim() || x.nome.length > 60) throw erro(400, 'O perfil precisa de um nome');
    if (![x.materias, x.sessoes, x.datas].every(Array.isArray) || !(x.bloco >= 5 && x.bloco <= 120) || x.rotina?.semana?.length !== 7) throw erro(400, 'Perfil incompleto');
  };
  async function noticias(fonte, termo) {
    if (!Object.hasOwn(FONTES, fonte)) throw erro(404, 'Fonte desconhecida');
    const k = fonte + ':' + String(termo || '').slice(0, 80), g = guardadas.get(k);
    if (g && Date.now() - g.em < 18e5) return g;
    try {
      const r = await fetch(FONTES[fonte](String(termo || '').slice(0, 80)), { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (leitor de noticias)' } });
      if (!r.ok) throw new Error('resposta ' + r.status);
      const xml = await r.text(); if (xml.length > 3e6) throw new Error('grande demais');
      const n = { xml, em: Date.now() }; guardadas.set(k, n); return n;
    } catch { if (g) return g; throw erro(502, 'Sem conexão com esta fonte agora'); }
  }
  async function api(req, partes, busca) {
    const [rec, id, sub] = partes, m = req.method;
    if (rec === 'versao' && m === 'GET') return { versao: VERSAO, sistema: `${{ win32: 'Windows', linux: 'Linux' }[process.platform] || process.platform} ${os.release()}`, nova: id === 'nova' ? await novidade() : null };
    if (rec === 'noticias' && m === 'GET') return noticias(id, sub);
    if (rec === 'achar' && m === 'GET') { if (!['video', 'pagina', 'termos'].includes(id) && !Object.hasOwn(MATERIAL, id)) throw erro(404, 'Fonte desconhecida'); try { return await responder(id, sub); } catch { throw erro(502, 'Sem conexão com esta fonte agora'); } }
    if (rec === 'perfis' && m === 'GET') return fs.readdirSync(pasta).filter((n) => /^[a-f0-9]{12}\.json$/.test(n)).flatMap((n) => { try { const x = ler(n.slice(0, -5)); return [{ id: x.id, nome: x.nome, temSenha: !!x.senha }]; } catch { return []; } }).sort((a, b) => a.nome.localeCompare(b.nome));
    if (rec === 'perfis' && m === 'POST') { const { senha, temSenha, ...x } = await corpo(req); conferir(x); x.id = randomBytes(6).toString('hex'); x.versao = 1; gravar(x); return { chave: abrir(x.id), perfil: publico(x) }; }
    if (rec === 'entrar' && m === 'POST') {
      const b = await corpo(req), x = ler(String(b.id));
      if (x.senha && !timingSafeEqual(await scrypt(String(b.senha || ''), x.senha.sal, 32), Buffer.from(x.senha.res, 'hex'))) throw erro(403, 'Senha incorreta');
      return { chave: abrir(x.id), perfil: publico(x) };
    }
    if (rec !== 'perfil') throw erro(404, 'Não encontrado');
    if (chaves.get(req.headers['x-chave']) !== id) throw erro(401, 'Entre no perfil de novo');
    if (sub === 'senha' && m === 'PUT') {
      const { nova } = await corpo(req), h = nova ? await cifrar(String(nova)) : null, x = ler(id);
      if (h) x.senha = h; else delete x.senha;
      x.versao++; gravar(x); return publico(x);
    }
    if (sub === 'pastas' && m === 'GET') { // para escolher a pasta dos materiais
      const p = path.resolve(busca.get('p') || materiais);
      try { return { pasta: p, acima: path.dirname(p), pastas: fs.readdirSync(p, { withFileTypes: true }).filter((x) => x.isDirectory() && !x.name.startsWith('.')).map((x) => x.name).sort((a, b) => a.localeCompare(b, 'pt', { numeric: true })) }; } catch { throw erro(404, 'Não consegui abrir esta pasta'); }
    }
    if (sub === 'biblioteca' && m === 'GET') {
      const raiz = ler(id).biblioteca; if (!raiz) return { cursos: [] };
      if (!fs.existsSync(raiz)) throw erro(404, 'A pasta dos materiais não está mais lá');
      const b = randomBytes(24).toString('hex'); for (const [k, v] of bilhetes) if (v.id === id) bilhetes.delete(k); bilhetes.set(b, { id, raiz });
      return { bilhete: b, cursos: await indice(raiz) };
    }
    if (sub === 'textos' && m === 'GET') { // pesquisa dentro dos PDFs
      const raiz = ler(id).biblioteca; if (!raiz || !fs.existsSync(raiz)) return { feitos: 0, total: 0, pronto: true, achados: [] };
      return textos.buscar(raiz, String(busca.get('q') || '').slice(0, 120));
    }
    if (sub === 'tempo' && m === 'GET') { // minutos de áudio que faltam em cada curso, a partir da aula onde a pessoa está
      const p = ler(id), raiz = p.biblioteca, r = {}; if (!raiz || !fs.existsSync(raiz)) return r; const cs = await indice(raiz);
      for (const x of p.materias.filter((y) => y.tipo === 'aulas' && y.pasta)) { const c = cs.find((k) => k.nome === x.pasta); if (!c) continue; const fila = c.aulas.filter((_, i) => i >= x.feitas && x.sei?.[i + 1] !== 's').map((y) => y.arqs.find((z) => z.t === 'audio')).filter(Boolean); let min = 0; await Promise.all(Array.from({ length: 8 }, async () => { for (let y; (y = fila.pop());) { const f = dentro(raiz, y.p); if (f) { const d = await duracao(f); min += d; } } })); r[x.id] = Math.round(min); }
      return r;
    }
    if (sub === 'pontos' && m === 'GET') { const raiz = ler(id).biblioteca; if (!raiz || !fs.existsSync(raiz)) return { pronto: true, pontos: [] }; return textos.pontos(raiz, busca.getAll('arq').slice(0, 6).map(String)); }
    if (sub === 'celular' && m === 'POST') {
      celular?.fechar();
      celular = await abrirCelular({ porta: portaCelular, ler: () => publico(ler(id)), juntar: (outro) => { const x = ler(id), { senha, temSenha, ...o } = outro; if (o.id !== id) throw erro(409, 'Este celular tem outro perfil'); conferir(o); const n = { ...juntar(x, o), id, versao: x.versao + 1, biblioteca: x.biblioteca }; delete n.senha; delete n.temSenha; if (x.senha) n.senha = x.senha; gravar(n); return publico(n); } }).catch(() => { throw erro(500, 'Não consegui abrir a conexão com o celular'); });
      return { codigo: celular.codigo, enderecos: celular.enderecos, ate: celular.ate };
    }
    if (sub === 'celular' && m === 'DELETE') { celular?.fechar(); celular = null; return { ok: true }; }
    if (m === 'GET') return publico(ler(id));
    if (m === 'PUT') {
      const { senha, temSenha, ...x } = await corpo(req), v = ler(id); conferir(x);
      if (x.versao !== v.versao) throw erro(409, 'Este perfil mudou em outra janela');
      const n = { ...x, id, versao: v.versao + 1 }; if (v.senha) n.senha = v.senha;
      gravar(n); return { versao: n.versao };
    }
    if (m === 'DELETE') { fs.renameSync(arq(id), path.join(lixeira, `${id}-${Date.now()}.json`)); for (const [k, v] of chaves) if (v === id) chaves.delete(k); return { ok: true }; }
    throw erro(405, 'Não permitido');
  }
  const srv = http.createServer(async (req, res) => {
    const cab = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data: blob:; img-src 'self' data: blob:; media-src 'self' blob: https:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" };
    const mandar = (s, c, t) => { res.writeHead(s, { ...cab, 'content-type': t }); res.end(c); };
    try {
      const n = srv.address().port, hosts = [`localhost:${n}`, `127.0.0.1:${n}`, `estudos.localhost:${n}`];
      // só este computador e só esta página: barra outros sites abertos no navegador
      if (!hosts.includes(req.headers.host) || (req.headers.origin && !hosts.includes(req.headers.origin.replace('http://', '')))) throw erro(403, 'Não permitido');
      const url = new URL(req.url, 'http://x'), u = decodeURIComponent(url.pathname);
      if (u.startsWith('/material/')) { // PDF e áudio: o bilhete vale para uma pasta e um perfil aberto
        const [, , b, ...r] = u.split('/'), x = bilhetes.get(b), f = x && dentro(x.raiz, r.join('/')); if (!f) throw erro(404, 'Não encontrado');
        return enviar(req, res, f, { ...cab, 'content-type': MIDIA[path.extname(f).toLowerCase()] });
      }
      if (u.startsWith('/api/')) return mandar(200, JSON.stringify(await api(req, url.pathname.slice(5).split('/').map(decodeURIComponent), url.searchParams)), TIPOS['.json']);
      const f = path.join(AQUI, 'web', u === '/' ? 'index.html' : path.normalize(u));
      if (!f.startsWith(path.join(AQUI, 'web') + path.sep) || !TIPOS[path.extname(f)] || !fs.existsSync(f)) throw erro(404, 'Não encontrado');
      mandar(200, fs.readFileSync(f), TIPOS[path.extname(f)]);
    } catch (e) { if (!e.status) console.error(e); mandar(e.status || 500, JSON.stringify({ erro: e.status ? e.message : 'Algo deu errado' }), TIPOS['.json']); }
  });
  srv.on('close', () => { celular?.fechar(); textos.fechar(); });
  return new Promise((ok, ruim) => srv.once('error', ruim).listen(porta, escuta, () => ok(srv)));
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await criar({ porta: +process.env.PORTA || 8095, ...(process.env.DADOS && { dados: process.env.DADOS }), ...(process.env.ESCUTA && { escuta: process.env.ESCUTA }), ...(process.env.MATERIAIS && { materiais: process.env.MATERIAIS }) });
  for (const x of ['SIGTERM', 'SIGINT']) process.once(x, () => { s.close(() => process.exit()); s.closeAllConnections(); setTimeout(() => process.exit(), 3000).unref(); });
  console.log('App de estudos em http://localhost:' + s.address().port);
}
