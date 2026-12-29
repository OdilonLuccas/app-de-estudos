// Usa o APK de teste no celular simulado: cria perfil, estuda, junta com um computador de mentira e confere os avisos.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import a from 'node:assert/strict';
import { criar } from '../servidor.mjs';
import { novoPerfil } from '../web/nucleo.js';
const F = process.env.ANDROID_DEV || os.homedir() + '/.local/share/android-dev';
const ADB = F + '/sdk/platform-tools/adb';
const S = 'emulator-5580';
const PK = 'br.estudos.app';
const img = process.argv[2];
const adb = (...x) =>
  execFileSync(ADB, ['-s', S, ...x], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const espera = (t) => new Promise((r) => setTimeout(r, t));
const emu = spawn(
  F + '/sdk/emulator/emulator',
  [
    '-avd',
    'teste',
    '-port',
    '5580',
    '-no-window',
    '-no-audio',
    '-no-boot-anim',
    '-no-snapshot-save',
    '-gpu',
    'swiftshader_indirect',
    '-memory',
    '2048',
  ],
  { env: { ...process.env, ANDROID_SDK_ROOT: F + '/sdk', ANDROID_AVD_HOME: F + '/avd' }, stdio: 'ignore' },
);
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'estudos-cel-'));
let s;
let ws;
try {
  for (let i = 0; ; i++) {
    try {
      if (adb('shell', 'getprop', 'sys.boot_completed') === '1') break;
    } catch {
      // tenta de novo
    }
    if (i > 100) throw new Error('o celular simulado não ligou');
    await espera(1500);
  }
  console.log('ligou');
  try {
    adb('uninstall', PK);
  } catch {
    // tenta de novo
  }
  for (let i = 0; ; i++) {
    try {
      const apk = fs
        .readdirSync('dist/teste')
        .filter((x) => x.endsWith('.apk'))
        .sort()
        .at(-1);
      adb('install', '-r', '-g', 'dist/teste/' + apk);
      break;
    } catch (e) {
      if (i > 5) throw e;
      await espera(4000);
    }
  }
  adb('shell', 'am', 'start', '-W', '-n', PK + '/.Principal');
  let pg;
  for (let i = 0; i < 40 && !pg; i++) {
    await espera(1000);
    try {
      const pid = adb('shell', 'pidof', PK);
      adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
      pg = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.url.startsWith('https://estudos'));
    } catch {
      // tenta de novo
    }
  }
  a.ok(pg, 'a janela não abriu');
  ws = new WebSocket(pg.webSocketDebuggerUrl);
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = no;
  });
  let n = 0;
  const esp = new Map();
  const falhas = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) esp.get(m.id)(m.result || m.error);
    else if (m.method === 'Runtime.exceptionThrown') falhas.push(m.params.exceptionDetails.exception?.description);
  };
  const cmd = (method, params = {}) =>
    new Promise((ok) => {
      esp.set(++n, ok);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  await cmd('Runtime.enable');
  const js = async (e) => {
    const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(e + r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  const ate = async (e) => {
    for (let i = 0; i < 100; i++) {
      if (await js(e)) return;
      await espera(200);
    }
    throw new Error('Não aconteceu: ' + e + '\n' + (await js('document.body.innerText')));
  };
  const tem = (t) => ate(`document.body.innerText.includes(${JSON.stringify(t)})`);
  const clicar = async (t) => {
    const q = `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}&&b.offsetParent)`;
    await ate('!!' + q);
    await js(q + '.click()');
    await espera(250);
  };
  const por = (q, v) =>
    js(
      `{const e=document.querySelector(${JSON.stringify(q)});e.value=${JSON.stringify(v)};for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}`,
    );
  const foto = async (x) => {
    if (img)
      fs.writeFileSync(
        `${img}/apk-${x}.png`,
        execFileSync(ADB, ['-s', S, 'exec-out', 'screencap', '-p'], { maxBuffer: 3e7 }),
      );
  };
  await tem('Quem vai estudar?');
  console.log('abriu; navegador', (await js('navigator.userAgent')).match(/Chrome\/\d+/)?.[0]);
  // o computador tem um perfil com uma hora de estudo para daqui a pouco
  s = await criar({ porta: 0, dados: d, portaCelular: 8098 });
  const u = `http://localhost:${s.address().port}/api/`;
  const post = async (c, b, k) =>
    (
      await fetch(u + c, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-chave': k || '' },
        body: JSON.stringify(b),
      })
    ).json();
  const tr = JSON.parse(fs.readFileSync('web/trilhas.json'));
  const pc = await post(
    'perfis',
    novoPerfil({
      nome: 'Do computador',
      rotina: { feriados: false, ciclo: null, semana: Array(7).fill({ min: 30, hora: '23:59' }) },
      materias: [{ ...tr[0], grupo: 'Base', tipo: 'topicos', ativa: true, peso: 1 }],
    }),
  );
  const lig = await post(`perfil/${pc.perfil.id}/celular`, {}, pc.chave);
  await clicar('Trazer do computador');
  await por('#j-end', '10.0.2.2:8098');
  await por('#j-cod', 'AAAAA-AAAAA');
  await clicar('Juntar agora');
  await tem('Código incorreto');
  await por('#j-cod', lig.codigo);
  await clicar('Juntar agora');
  await tem('Pronto: tudo junto');
  await tem('Hoje cabem 30 min');
  await foto('hoje');
  console.log('perfil trazido do computador');
  await clicar('Começar 25 min');
  await tem('Para lembrar');
  a.match(adb('shell', 'dumpsys', 'alarm'), /br\.estudos\.app/);
  await foto('foco');
  adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
  await tem('Em foco');
  await clicar('Em foco');
  await clicar('Parar aqui');
  await clicar('Sim, terminei');
  await clicar('Fazer 3 questões');
  await foto('questao');
  await clicar('Parar aqui');
  await clicar('Mais');
  await clicar('Perfil');
  await clicar('Juntar com o computador');
  await por('#j-cod', lig.codigo);
  await clicar('Juntar agora');
  await tem('Pronto: tudo junto');
  const g = JSON.parse(fs.readFileSync(`${d}/perfis/${pc.perfil.id}.json`));
  a.equal(g.sessoes.length, 1);
  a.equal(g.materias[0].topicos[0].feito, await js('new Date().toLocaleDateString("sv")'));
  console.log('estudo do celular chegou ao computador');
  await por('#s-nova', 'segredo');
  await clicar('Salvar senha');
  await tem('Senha salva');
  adb('shell', 'am', 'broadcast', '-n', PK + '/.Aviso', '--es', 'titulo', 'Teste', '--es', 'texto', 'ok');
  await clicar('Mais');
  await clicar('Notícias');
  await ate('!document.body.innerText.includes("Buscando")');
  console.log('notícias no celular:', await js('document.querySelectorAll(".not a").length'), 'links');
  await foto('noticias');
  adb('shell', 'am', 'force-stop', PK);
  adb('shell', 'am', 'start', '-W', '-n', PK + '/.Principal');
  await espera(3000);
  await foto('senha');
  a.deepEqual(falhas, []);
  a.ok(JSON.parse(adb('shell', 'run-as', PK, 'sh', '-c', `'cat files/perfis/*.json'`)).senha);
  console.log('Celular: tudo certo');
} catch (e) {
  console.error('Celular FALHOU:', e.message);
  process.exitCode = 1;
} finally {
  ws?.close();
  s?.close();
  s?.closeAllConnections();
  try {
    adb('emu', 'kill');
  } catch {
    emu.kill();
  }
  fs.rmSync(d, { recursive: true, force: true });
  setTimeout(() => process.exit(), 1500);
}
