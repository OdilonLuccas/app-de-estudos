// Um Chrome escondido com dados temporários, para usar o app como uma pessoa usaria.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import a from 'node:assert/strict';
import { criar } from '../servidor.mjs';
export async function usar(titulo, passos) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'estudos-telas-'));
  const img = process.argv[2];
  const s = await criar({ porta: 0, dados: d, portaCelular: 0 });
  const u = `http://localhost:${s.address().port}/`;
  const c = spawn(
    process.env.NAVEGADOR || 'google-chrome',
    ['--headless', '--disable-gpu', '--no-first-run', '--remote-debugging-pipe', '--user-data-dir=' + d + '/cr'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  let n = 0;
  let buf = '';
  const falhas = [];
  const esp = new Map();
  c.stdio[4].on('data', (x) => {
    buf += x;
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      if (m.id) {
        const [ok, no] = esp.get(m.id);
        m.error ? no(new Error(m.error.message)) : ok(m.result);
      } else if (m.method === 'Runtime.exceptionThrown')
        falhas.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    }
  });
  let sid;
  const cmd = (method, params = {}) =>
    new Promise((ok, no) => {
      esp.set(++n, [ok, no]);
      c.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId: sid }) + '\0');
    });
  const js = async (e) => {
    const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(e + ': ' + r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  const espera = (t) => new Promise((r) => setTimeout(r, t));
  const ate = async (e) => {
    for (let i = 0; i < 150; i++) {
      if (await js(e)) return;
      await espera(100);
    }
    throw new Error('Não aconteceu: ' + e + '\nTela: ' + (await js('document.body.innerText')));
  };
  const clicar = async (t) => {
    await ate(`!![...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)})`);
    await js(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}).click()`);
    await espera(120);
  };
  const por = (q, v) =>
    js(
      `{const e=document.querySelector(${JSON.stringify(q)});e.value=${JSON.stringify(v)};for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}`,
    );
  const tem = (t) => ate(`document.body?.innerText.includes(${JSON.stringify(t)})`);
  const tam = (w, h) =>
    cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  const foto = async (nome) => {
    const larg = await js('document.documentElement.scrollWidth-innerWidth');
    a.ok(larg <= 0, nome + ' passa da largura em ' + larg);
    if (img) fs.writeFileSync(`${img}/${nome}.png`, Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64'));
  };
  /** O perfil como está no disco, depois que o app termina de gravar. */
  const gravado = async () => {
    await ate('!document.documentElement.dataset.gravando');
    return JSON.parse(fs.readFileSync(d + '/perfis/' + fs.readdirSync(d + '/perfis').find((x) => x.endsWith('.json'))));
  };
  try {
    await (async () => {
      const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
      sid = (await cmd('Target.attachToTarget', { targetId, flatten: true })).sessionId;
      await cmd('Runtime.enable');
      await cmd('Page.enable');
      await tam(1280, 1000);
      await cmd('Page.navigate', { url: u });
    })();
    await passos({ d, u, a, fs, js, cmd, espera, ate, clicar, por, tem, tam, foto, gravado });
    a.deepEqual(falhas, []);
    console.log(titulo + ': tudo certo');
  } catch (e) {
    console.error(titulo + ' FALHOU:', e.message, falhas);
    process.exitCode = 1;
  } finally {
    // espera o navegador fechar de verdade; no Windows ele ainda segura arquivos por alguns instantes
    const fechou = new Promise((r) => c.once('exit', r));
    await Promise.race([cmd('Browser.close').catch(() => {}), espera(1500)]);
    await Promise.race([fechou, espera(3000)]);
    c.kill();
    s.close();
    s.closeAllConnections();
    await espera(300);
    try {
      fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch (e) {
      console.warn('Sobrou uma pasta temporária: ' + e.code);
    }
  }
}
