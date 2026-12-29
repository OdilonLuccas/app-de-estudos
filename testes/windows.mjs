// Usa o app já instalado e ligado no Windows, pelo Edge. Chamado por windows.ps1.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const [passo, fotos] = process.argv.slice(2);
const d = path.join(os.tmpdir(), 'edge-app-estudos'); /* a mesma janela em todas as etapas */
const edge = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find((x) => fs.existsSync(x));
const w = (t) => new Promise((r) => setTimeout(r, t));
const c = spawn(
  edge,
  [
    '--headless',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=9333',
    '--user-data-dir=' + d,
    'about:blank',
  ],
  { stdio: 'ignore' },
);
let codigo = 1;
try {
  let t;
  for (let i = 0; i < 60 && !t; i++) {
    await w(500);
    t = await fetch('http://127.0.0.1:9333/json')
      .then((r) => r.json())
      .then((x) => x.find((y) => y.type === 'page'))
      .catch(() => 0);
  }
  if (!t) throw new Error('o Edge não respondeu');
  const s = new WebSocket(t.webSocketDebuggerUrl);
  const esp = new Map();
  let n = 0;
  await new Promise((r) => (s.onopen = r));
  s.onmessage = (m) => {
    m = JSON.parse(m.data);
    if (m.id) esp.get(m.id)(m);
  };
  const cmd = (method, params = {}) =>
    new Promise((r) => {
      esp.set(++n, r);
      s.send(JSON.stringify({ id: n, method, params }));
    });
  const js = async (e) => {
    const r = (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result;
    if (r.exceptionDetails) throw new Error(e + ' ' + r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  const ate = async (e) => {
    for (let i = 0; i < 100; i++) {
      if (await js(e).catch(() => 0)) return;
      await w(150);
    }
    throw new Error('Não aconteceu: ' + e + '\n' + (await js('document.body.innerText')));
  };
  const tem = (x) => ate(`document.body.innerText.includes(${JSON.stringify(x)})`);
  const clicar = async (x) => {
    const b = `[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(${JSON.stringify(x)}))`;
    await ate('!!' + b);
    await js(b + '.click()');
    await w(250);
  };
  const foto = async (nome) =>
    fs.writeFileSync(`${fotos}/${nome}.png`, Buffer.from((await cmd('Page.captureScreenshot')).result.data, 'base64'));
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false });
  await cmd('Page.navigate', { url: 'http://estudos.localhost:8095/' });
  if (passo === 'primeiro') {
    await tem('Quem vai estudar?');
    await clicar('Criar perfil');
    await ate(`!!document.querySelector('#n-nome')`);
    await js(
      `{const e=document.querySelector('#n-nome');e.value='Zoé';for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}`,
    );
    await clicar('Continuar');
    await clicar('Concurso');
    await clicar('Continuar');
    await clicar('Minha rotina muda');
    for (let i = 0; i < 3; i++) await clicar('Continuar');
    await clicar('Começar com');
    await tem('Plano de hoje');
    await foto('hoje');
    await clicar('Começar aula guiada');
    await clicar('Continuar');
    await foto('aula');
    await clicar('Parar e continuar depois');
    await clicar('Praticar');
    await clicar('Questões');
    await foto('praticar');
    await clicar('Achar material');
    await w(4000);
    await foto('achar');
    await w(700);
  } else {
    await tem('Plano de hoje');
    if (!(await js(`fetch('/api/perfis').then(r=>r.text())`)).includes('Zoé')) throw new Error('o perfil sumiu');
    await tem('Você parou no meio desta aula');
    await foto('reaberto');
  }
  codigo = 0;
  cmd('Browser.close');
  await w(2500);
} catch (e) {
  console.error(e.message);
} finally {
  c.kill();
  await w(500);
  process.exit(codigo);
}
