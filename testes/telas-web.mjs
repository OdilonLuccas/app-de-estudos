// A versão que abre direto do site, no tamanho de um celular: sem servidor, gravando no navegador e funcionando sem internet. node testes/telas-web.mjs [pasta]
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { usar } from './navegador.mjs';
import { falsa } from './fonte-falsa.mjs';
import fsn from 'node:fs';
const casa = path.resolve(import.meta.dirname, '..');
const script = path.join(casa, 'publico/montar-web.sh');
const pronta = path.join(casa, 'docs/app');
const d = fsn.existsSync(script) ? path.join(fsn.mkdtempSync(path.join(os.tmpdir(), 'web-')), 'app') : pronta;
if (d !== pronta) execFileSync('bash', [script, casa, d]);
const TIPOS = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
let ligado = true;
const s = http.createServer((q, r) => {
  if (!ligado) return q.socket.destroy();
  let u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!u.startsWith('/projeto/app/')) return r.writeHead(404).end();
  u = u.slice(13) || 'index.html';
  const f = path.join(d, u);
  if (!f.startsWith(d) || !fsn.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }).end(fsn.readFileSync(f));
});
await new Promise((r) => s.listen(0, '127.0.0.1', r));
const u = `http://localhost:${s.address().port}/projeto/app/`;
await usar('Direto no navegador', async ({ a, js, cmd, espera, ate, clicar, por, tem, tam, foto }) => {
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: falsa });
  await tam(390, 844);
  await cmd('Page.navigate', { url: u });
  await tem('Quem vai estudar?');
  await foto('web-entrada');
  await clicar('Criar perfil');
  await por('#n-nome', 'Lia');
  await clicar('Continuar');
  await clicar('Aprender por conta própria');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await js(`document.querySelector('[data-id=n-tri]').open=true`);
  await por('[data-n=outras]', 'Vulcanologia');
  await clicar('Montar meu plano');
  await tem('Plano de hoje');
  await foto('web-hoje');
  await clicar('Montar os assuntos com a internet');
  await tem('Achei 3 assuntos');
  await clicar('Adicionar assuntos');
  await clicar('Hoje');
  await clicar('Montar aula com a internet');
  await tem('Sua aula está pronta');
  await clicar('Usar e começar');
  await tem('A ideia');
  await foto('web-aula');
  await clicar('Parar e continuar depois');
  await clicar('Mais');
  a.equal(await js(`/Biblioteca|Notícias/.test(document.querySelector('#m').innerText)`), false);
  await foto('web-mais');
  await clicar('Achar material');
  await tem('Para assistir');
  await clicar('Mais');
  await clicar('Perfil');
  await clicar('Dados e cópia');
  await tem('Só neste navegador');
  await foto('web-dados');
  // Cópia: o lembrete aparece depois de dois dias de estudo, e a cópia de outro aparelho se junta sem duplicar.
  const chaveP = `Object.keys(localStorage).find(k=>k.startsWith('estudos-perfil-'))`;
  const perfil = async () => JSON.parse(await js(`localStorage.getItem(${chaveP})`));
  await js(
    `(()=>{const k=${chaveP},p=JSON.parse(localStorage.getItem(k));p.sessoes.push({id:'s1',dia:'2026-01-05',min:20,materia:p.materias[0].id},{id:'s2',dia:'2026-01-06',min:20,materia:p.materias[0].id});localStorage.setItem(k,JSON.stringify(p))})()`,
  );
  await cmd('Page.navigate', { url: 'about:blank' });
  await cmd('Page.navigate', { url: u });
  await tem('Seus estudos estão só neste navegador');
  await foto('web-lembrete');
  await js(
    `window.baixou=[];HTMLAnchorElement.prototype.click=function(){window.baixou.push(this.download)};navigator.canShare=undefined`,
  );
  await clicar('Guardar uma cópia');
  await tem('Cópia guardada');
  await espera(300);
  let q = await perfil();
  a.ok(q.copiaEm && q.origem === q.id);
  a.equal((await js('window.baixou')).length, 1);
  a.equal(await js(`document.body.innerText.includes('Seus estudos estão só')`), false);
  const traz = (p) =>
    js(
      `(()=>{const i=document.querySelector('#juntarcopia'),d=new DataTransfer();d.items.add(new File([${JSON.stringify(JSON.stringify({ tipo: 'copia-app-estudos', perfil: p }))}],'c.txt'));i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`,
    );
  await clicar('Mais');
  await clicar('Perfil');
  await clicar('Dados e cópia');
  const outro = structuredClone(q);
  outro.id = 'abcabcabcabc';
  outro.sessoes.push({ id: 's3', dia: '2026-01-07', min: 30, materia: q.materias[0].id });
  await traz(outro);
  await tem('1 estudo do outro aparelho entrou aqui');
  await espera(300);
  q = await perfil();
  a.equal(q.sessoes.filter((x) => /^s[123]$/.test(x.id)).length, 3);
  a.notEqual(q.id, outro.id);
  await traz(outro);
  await tem('estava tudo em dia');
  await traz({ ...outro, origem: 'zzz' });
  await tem('Esta cópia é de outro perfil');
  await espera(200);
  a.equal((await perfil()).sessoes.length, q.sessoes.length);
  await ate(`navigator.serviceWorker.ready.then(()=>caches.keys()).then((k)=>k.length>0)`);
  await espera(500);
  ligado = false;
  await cmd('Page.navigate', { url: 'about:blank' });
  await cmd('Page.navigate', { url: u });
  await tem('Você parou no meio desta aula');
  await foto('web-sem-internet');
  await clicar('Continuar a aula');
  await tem('Continuar');
  ligado = true;
  a.equal(
    await js(
      `JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('estudos-perfil-')))).nome`,
    ),
    'Lia',
  );
});
s.close();
s.closeAllConnections();
if (d !== pronta) fsn.rmSync(path.dirname(d), { recursive: true, force: true });
