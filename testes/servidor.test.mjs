import test, { before, after } from 'node:test';
import a from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { criar } from '../servidor.mjs';
import { novoPerfil } from '../web/nucleo.js';
let s;
let u;
let d;
before(async () => {
  d = fs.mkdtempSync(path.join(os.tmpdir(), 'estudos-'));
  s = await criar({ porta: 0, dados: d, portaCelular: 8097 });
  u = `http://localhost:${s.address().port}`;
});
after(() => {
  s.close();
  s.closeAllConnections();
  fs.rmSync(d, { recursive: true });
});
const f = async (m, c, b, k, h = {}) => {
  const r = await fetch(u + c, {
    method: m,
    headers: { ...(b && { 'content-type': 'application/json' }), ...(k && { 'x-chave': k }), ...h },
    body: b && JSON.stringify(b),
  });
  return { s: r.status, j: await r.json().catch(() => null) };
};
test('criar, gravar, conflito, senha e lixeira', async () => {
  const c = (await f('POST', '/api/perfis', novoPerfil({ nome: 'Ana' }))).j;
  const id = c.perfil.id;
  const r = '/api/perfil/' + id;
  a.equal((await f('GET', r)).s, 401);
  a.equal((await f('PUT', r, { ...c.perfil, bloco: 15 }, c.chave)).j.versao, 2);
  a.equal((await f('PUT', r, c.perfil, c.chave)).s, 409);
  const comSenha = (await f('PUT', r + '/senha', { nova: 'abc123' }, c.chave)).j;
  a.ok(comSenha.temSenha && !comSenha.senha);
  a.equal((await f('POST', '/api/entrar', { id, senha: 'x' })).s, 403);
  const e = await f('POST', '/api/entrar', { id, senha: 'abc123' });
  a.equal(e.s, 200);
  a.equal(e.j.perfil.bloco, 15);
  a.ok(!e.j.perfil.senha);
  await f('PUT', r, { ...e.j.perfil, bloco: 20 }, e.j.chave);
  a.equal((await f('POST', '/api/entrar', { id })).s, 403);
  const outro = (await f('POST', '/api/perfis', novoPerfil({ nome: 'Bia' }))).j;
  a.equal((await f('GET', r, null, outro.chave)).s, 401);
  a.equal((await f('DELETE', r, null, c.chave)).s, 200);
  a.equal(fs.readdirSync(path.join(d, 'lixeira')).length, 1);
});
test('recusa outros sites, dados ruins e arquivos de fora', async () => {
  a.equal((await f('GET', '/api/perfis', null, null, { origin: 'http://mau.com' })).s, 403);
  const host = await new Promise((ok) =>
    http.get({ port: s.address().port, host: '127.0.0.1', path: '/api/perfis', headers: { host: 'mau.com' } }, (r) => {
      r.resume();
      ok(r.statusCode);
    }),
  );
  a.equal(host, 403);
  a.equal((await f('POST', '/api/perfis', { nome: '' })).s, 400);
  a.equal((await f('GET', '/..%2fservidor.mjs')).s, 404);
  a.equal((await fetch(u)).status, 200);
});
import { cifrar, decifrar } from '../web/cofre.js';
test('biblioteca: monta as aulas, envia pedaços e não sai da pasta', async () => {
  const b = path.join(d, 'mat');
  const g = b + '/Curso/01 - Mod/02 - Disc';
  for (const x of ['Slides', 'Audios']) fs.mkdirSync(g + '/' + x, { recursive: true });
  fs.writeFileSync(g + '/Slides/Aula 02 - Dois.pdf', '0123456789');
  fs.writeFileSync(g + '/Audios/Aula 01 - Um.mp3', 'x');
  fs.writeFileSync(g + '/Audios/Aula 02 - Dois.mp3', 'x');
  fs.writeFileSync(d + '/fora.pdf', 'segredo');
  fs.symlinkSync(d + '/fora.pdf', b + '/atalho.pdf');
  const c = (await f('POST', '/api/perfis', novoPerfil({ nome: 'Bib', biblioteca: b }))).j;
  const r = await f('GET', `/api/perfil/${c.perfil.id}/biblioteca`, null, c.chave);
  const aulas = r.j.cursos.find((x) => x.nome === 'Curso').aulas;
  a.deepEqual(
    aulas.map((x) => x.nome),
    ['Aula 01 - Um', 'Aula 02 - Dois'],
  );
  a.equal(aulas[1].arqs.length, 2);
  a.equal(aulas[0].grupo, 'Mod › Disc');
  const l = `${u}/material/${r.j.bilhete}/`;
  const p = await fetch(
    l + encodeURIComponent('Curso/01 - Mod/02 - Disc/Slides/Aula 02 - Dois.pdf').replaceAll('%2F', '/'),
    { headers: { range: 'bytes=2-4' } },
  );
  a.equal(p.status, 206);
  a.equal(await p.text(), '234');
  a.equal((await fetch(l + '..%2ffora.pdf')).status, 404);
  a.equal((await fetch(l + 'atalho.pdf')).status, 404);
  a.equal((await fetch(`${u}/material/errado/x.pdf`)).status, 404);
  a.equal((await f('GET', `/api/perfil/${c.perfil.id}/pastas`, null, 'x')).s, 401);
  a.equal((await f('GET', '/api/noticias/outra')).s, 404);
});
test('celular: código certo junta, errado recusa e fecha', async () => {
  const c = (await f('POST', '/api/perfis', novoPerfil({ nome: 'Cel' }))).j;
  const r = (await f('POST', `/api/perfil/${c.perfil.id}/celular`, {}, c.chave)).j;
  const mandar = async (cod, x) => {
    const q = await fetch('http://127.0.0.1:8097/juntar', {
      method: 'POST',
      body: JSON.stringify(await cifrar(cod, x)),
    });
    return { s: q.status, j: await q.json() };
  };
  const um = await mandar(r.codigo.toLowerCase(), { perfil: null });
  a.equal(um.s, 200);
  const p = (await decifrar(r.codigo, um.j)).perfil;
  a.equal(p.nome, 'Cel');
  p.sessoes.push({ id: 's1', dia: '2026-12-28', materia: 'x', topico: '', min: 9 });
  const dois = (await decifrar(r.codigo, (await mandar(r.codigo, { perfil: p })).j)).perfil;
  a.equal(dois.sessoes.length, 1);
  a.equal((await f('GET', '/api/perfil/' + p.id, null, c.chave)).j.sessoes[0].min, 9);
  a.equal((await mandar(r.codigo, { perfil: { ...p, id: 'outro' } })).s, 409);
  for (let i = 0; i < 5; i++) a.equal((await mandar('AAAAA-AAAAA', { perfil: null })).s, 403);
  await new Promise((ok) => setTimeout(ok, 400));
  await a.rejects(mandar(r.codigo, { perfil: null }));
});
import { procurar, plano } from '../textos.mjs';
test('pesquisa nos PDFs: sem acento, todas as palavras e página certa', () => {
  const L = new Map(
    [
      ['C/Aula 1.pdf', ['nada aqui', 'A criptografia assimétrica usa chave pública']],
      ['C/Aula 2.pdf', ['criptografia simples']],
    ].map(([k, p]) => [k, { p, n: p.map(plano) }]),
  );
  const r = procurar(L, 'Criptografia ASSIMETRICA');
  a.equal(r.length, 1);
  a.equal(r[0].pg, 2);
  a.match(r[0].trecho, /assimétrica/);
  a.equal(procurar(L, 'grafia').length, 0);
  a.equal(procurar(L, 'de').length, 0);
  a.equal(plano('Ação ﬁm').length, 'Ação ﬁm'.length);
});
import { frequencias, pontos } from '../textos.mjs';
test('pontos da aula: frases inteiras, sem rodapé nem código', () => {
  const p = [
    'slide 3 • O protocolo ARP permite descobrir o endereço físico na rede local • Fonte: https://exemplo.org/uma/pagina/qualquer/de/teste',
    'function soma(uint a) { return a + b; } // isso é um código de exemplo grande',
    'O roteador consulta a tabela de rotas antes de enviar cada pacote adiante.',
  ];
  const L = new Map([
    ['A/PDF/x.pdf', { p, n: p.map(plano) }],
    ['A/PDF/y.pdf', { p: ['Outra aula sobre finanças'], n: [''] }],
  ]);
  const r = pontos(L, frequencias(L), ['A/PDF/x.pdf']);
  a.equal(r.length, 2);
  a.match(r[0].x, /^O protocolo ARP.*local$/);
  a.equal(r[1].pg, 3);
  a.deepEqual(pontos(L, frequencias(L), ['nada.pdf']), []);
});

test('versão nova só quando é maior', async () => {
  const { maisNova } = await import('../servidor.mjs');
  for (const [a, b, c] of [
    ['v0.12.0', '0.11.0', true],
    ['0.11.0', '0.11.0', false],
    ['0.9.9', '0.11.0', false],
    ['1.0.0', '0.99.9', true],
    ['lixo', '0.1.0', false],
  ])
    (await import('node:assert/strict')).default.equal(maisNova(a, b), c, a + ' ' + b);
});
