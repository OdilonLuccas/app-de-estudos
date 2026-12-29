// Servidor local: entrega as telas e atende /api. Só atende este computador.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { enviar, MIDIA } from './biblioteca.mjs';
import { abrirTextos } from './textos.mjs';
import { Api } from './servico/api.mjs';
import { ErroDoApp } from './servico/erros.mjs';
import { LeitorDeNoticias } from './servico/noticias.mjs';
import { RepositorioDePerfis } from './servico/perfis.mjs';
import { AvisoDeVersao } from './servico/versao.mjs';

export { maisNova } from './servico/versao.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(AQUI, 'web');
const VERSAO = JSON.parse(fs.readFileSync(path.join(AQUI, 'package.json'), 'utf8')).version;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
};
const CABECALHOS = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy': [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data: blob:",
    "img-src 'self' data: blob:",
    "media-src 'self' blob: https:",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; '),
};

const pastaPadrao = () =>
  process.platform === 'win32'
    ? path.join(process.env.APPDATA, 'AppEstudos')
    : path.join(os.homedir(), '.local/share/app-estudos');

const mandar = (res, status, corpo, tipo) => {
  res.writeHead(status, { ...CABECALHOS, 'content-type': tipo });
  res.end(corpo);
};

/** Só este computador e só esta página: barra outros sites abertos no navegador. */
function conferirOrigem({ headers }, porta) {
  const permitidos = [`localhost:${porta}`, `127.0.0.1:${porta}`, `estudos.localhost:${porta}`];
  const origemEstranha = headers.origin && !permitidos.includes(headers.origin.replace('http://', ''));
  if (!permitidos.includes(headers.host) || origemEstranha) throw new ErroDoApp(403, 'Não permitido');
}

function mandarTela(res, caminho) {
  const arquivo = path.join(WEB, caminho === '/' ? 'index.html' : path.normalize(caminho));
  const tipo = TIPOS[path.extname(arquivo)];
  if (!arquivo.startsWith(WEB + path.sep) || !tipo || !fs.existsSync(arquivo))
    throw new ErroDoApp(404, 'Não encontrado');
  mandar(res, 200, fs.readFileSync(arquivo), tipo);
}

/** PDF e áudio: /material/<bilhete>/<caminho do arquivo> */
function mandarMaterial(req, res, api, caminho) {
  const [, , bilhete, ...partes] = caminho.split('/');
  const arquivo = api.arquivoDoBilhete(bilhete, partes.join('/'));
  if (!arquivo) throw new ErroDoApp(404, 'Não encontrado');
  return enviar(req, res, arquivo, { ...CABECALHOS, 'content-type': MIDIA[path.extname(arquivo).toLowerCase()] });
}

async function atender(req, res, api, porta) {
  conferirOrigem(req, porta);
  const url = new URL(req.url, 'http://x');
  const caminho = decodeURIComponent(url.pathname);
  if (caminho.startsWith('/material/')) return mandarMaterial(req, res, api, caminho);
  if (!caminho.startsWith('/api/')) return mandarTela(res, caminho);
  const partes = url.pathname.slice('/api/'.length).split('/').map(decodeURIComponent);
  mandar(res, 200, JSON.stringify(await api.atender(req, partes, url.searchParams)), TIPOS['.json']);
}

function mandarErro(res, e) {
  if (!e.status) console.error(e);
  mandar(res, e.status || 500, JSON.stringify({ erro: e.status ? e.message : 'Algo deu errado' }), TIPOS['.json']);
}

/** Liga o servidor e devolve o http.Server pronto. escuta e materiais só mudam no Docker. */
export function criar({
  porta = 8095,
  dados = pastaPadrao(),
  portaCelular = 8096,
  escuta = '127.0.0.1',
  materiais = os.homedir(),
} = {}) {
  const textos = abrirTextos(dados);
  const api = new Api({
    perfis: new RepositorioDePerfis(dados),
    noticias: new LeitorDeNoticias(),
    aviso: new AvisoDeVersao(VERSAO),
    textos,
    opcoes: { portaCelular, materiais },
  });
  const servidor = http.createServer((req, res) =>
    atender(req, res, api, servidor.address().port).catch((e) => mandarErro(res, e)),
  );
  servidor.on('close', () => {
    api.fechar();
    textos.fechar();
  });
  return new Promise((pronto, falhou) => {
    servidor.once('error', falhou).listen(porta, escuta, () => pronto(servidor));
  });
}

function encerrarComCalma(servidor) {
  servidor.close(() => process.exit());
  servidor.closeAllConnections();
  setTimeout(() => process.exit(), 3000).unref();
}

const chamadoDireto = process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (chamadoDireto) {
  const { PORTA, DADOS, ESCUTA, MATERIAIS } = process.env;
  const servidor = await criar({
    porta: Number(PORTA) || undefined,
    dados: DADOS || undefined,
    escuta: ESCUTA || undefined,
    materiais: MATERIAIS || undefined,
  });
  for (const sinal of ['SIGTERM', 'SIGINT']) process.once(sinal, () => encerrarComCalma(servidor));
  console.log('App de estudos em http://localhost:' + servidor.address().port);
}
