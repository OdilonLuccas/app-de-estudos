// Grava os GIFs e as imagens da apresentação usando o app de verdade, com uma pessoa fictícia. node ferramentas/midia.mjs <pasta> [cena...]
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criar } from '../servidor.mjs';
import * as N from '../web/nucleo.js';
const saida = path.resolve(process.argv[2]);
const W = 1200;
const H = 760;
fs.mkdirSync(saida, { recursive: true });
const ler = (f) => JSON.parse(fs.readFileSync(new URL('../web/' + f, import.meta.url)));
const TRI = ler('trilhas.json');
const PR = ler('pratica.json');
const FOCOS = ler('focos.json');
let sem = 7;
const sorte = () => (sem = (sem * 48271) % 2147483647) / 2147483647;
const id = () =>
  Math.floor(sorte() * 2 ** 48)
    .toString(16)
    .padStart(12, '0');
const hoje = N.iso();
// Dez semanas de estudo inventadas, para o progresso ter o que mostrar.
function pessoa(nome, focos, ajustes = {}) {
  const p = N.novoPerfil({
    id: id(),
    nome,
    versao: 1,
    bloco: 25,
    jeito: ['Áudio para revisar', 'Fazer questões'],
    objetivos: ['Aprender por conta própria'],
    ajustes: { letra: 16, tema: 'light', ...ajustes },
    rotina: { feriados: false, ciclo: null, semana: Array(7).fill({ min: 50, hora: '19:00' }) },
  });
  focos.forEach((f) =>
    N.criarFoco(
      p,
      FOCOS.find((x) => x.id === f),
      TRI,
      id,
      { so: false },
    ),
  );
  const ms = p.materias;
  for (let d = 70; d > 0; d--) {
    const s = N.somar(hoje, -d);
    if (sorte() < 0.28) continue;
    for (let k = 0; k < 1 + (sorte() > 0.5); k++) {
      const m = ms[Math.floor(sorte() * ms.length)];
      const t = m.topicos.find((x) => !x.feito);
      if (!t) continue;
      const ok = sorte() < 0.35 && m.topicos.filter((x) => x.feito).length < m.topicos.length - 2;
      p.sessoes.push({ id: id(), dia: s, materia: m.id, topico: t.id, min: [15, 25, 25, 40][Math.floor(sorte() * 4)] });
      if (ok) t.feito = s;
      const qs = PR.questoes.filter((q) => q.topico === t.id);
      for (const q of qs) {
        const r = sorte() < 0.76;
        p.treinos.push([s, q.id, r ? 1 : 0, 0, id()]);
      }
    }
  }
  const e = PR.questoes.filter((q) => ms.some((m) => m.topicos.some((t) => t.id === q.topico && t.feito))).slice(2, 5);
  for (const q of e) p.erros[q.id] = { dia: N.somar(hoje, -2), seguidas: 0, prox: hoje, nota: '', em: 1 };
  p.planos[0].data = N.somar(hoje, 74);
  p.notas.push({
    id: id(),
    texto: 'Contar a respiração sem avisar.\nPor que não avisar? :: Porque a pessoa muda o ritmo sem querer.',
    materia: ms[0].id,
    topico: ms[0].topicos[0].id,
    dia: hoje,
    em: Date.now(),
  });
  return p;
}
async function gravar(nome, perfil, cena) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'midia-'));
  const s = await criar({ porta: 0, dados: d, portaCelular: 0 });
  const u = `http://localhost:${s.address().port}/`;
  if (perfil) fs.writeFileSync(`${d}/perfis/${perfil.id}.json`, JSON.stringify(perfil));
  const c = spawn(
    process.env.NAVEGADOR || 'google-chrome',
    [
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      '--mute-audio',
      '--hide-scrollbars',
      '--remote-debugging-pipe',
      '--user-data-dir=' + d + '/cr',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  let n = 0;
  let buf = '';
  let sid;
  const quadros = [];
  let fim = 0;
  const esp = new Map();
  const w = (t) => new Promise((r) => setTimeout(r, t));
  const cmd = (method, params = {}) =>
    new Promise((ok, no) => {
      esp.set(++n, [ok, no]);
      c.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId: sid }) + '\0');
    });
  c.stdio[4].on('data', (x) => {
    buf += x;
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      if (m.id) {
        const [ok, no] = esp.get(m.id);
        esp.delete(m.id);
        m.error ? no(new Error(m.error.message)) : ok(m.result);
      } else if (m.method === 'Page.screencastFrame') {
        quadros.push([m.params.metadata.timestamp, m.params.data]);
        cmd('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
      }
    }
  });
  const js = async (e) => {
    const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails)
      throw new Error(nome + ': ' + e.slice(0, 120) + ' ' + r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  const ate = async (e, v = 150) => {
    for (let i = 0; i < v; i++) {
      if (await js(e)) return;
      await w(100);
    }
    throw new Error(`${nome}: não aconteceu ${e}\n` + (await js('document.body.innerText')).slice(0, 500));
  };
  const alvo = (q) =>
    /^[.#[]/.test(q)
      ? `document.querySelector(${JSON.stringify(q)})`
      : `[...document.querySelectorAll('button,a,summary')].find(b=>b.getClientRects().length&&b.textContent.trim().startsWith(${JSON.stringify(q)}))`;
  const cursor = `if(!window.__c){window.__c=document.createElement('div');__c.style.cssText='position:fixed;z-index:99999;left:0;top:0;width:26px;height:26px;pointer-events:none;transition:transform .55s cubic-bezier(.3,.1,.2,1);transform:translate(620px,520px);filter:drop-shadow(0 2px 3px #0007)';__c.innerHTML='<svg viewBox="0 0 24 24" width="26"><path d="M4 2l15 12-7 .8 4 7-3 1.6-4-7.2L4 20z" fill="#fff" stroke="#10292f" stroke-width="1.6"/></svg>';document.body.append(__c)}`;
  const ir = async (q, espera = 900) => {
    await ate('!!' + alvo(q));
    await js(cursor);
    const p = await js(
      `(()=>{const e=${alvo(q)};let b=e.getBoundingClientRect();if(b.top<20||b.bottom>innerHeight-20){e.scrollIntoView({block:'center',behavior:'smooth'})}return 1})()`,
    );
    await w(p ? 350 : 0);
    await js(
      `(()=>{const b=${alvo(q)}.getBoundingClientRect();__c.style.transform='translate('+(b.left+Math.min(b.width*.6,b.width-14))+'px,'+(b.top+b.height*.55)+'px)'})()`,
    );
    await w(620);
    await js(
      `(()=>{const b=__c.getBoundingClientRect(),o=document.createElement('div');o.style.cssText='position:fixed;z-index:99998;pointer-events:none;border-radius:50%;border:4px solid #ff8a5c;width:44px;height:44px;left:'+(b.left-18)+'px;top:'+(b.top-18)+'px';document.body.append(o);o.animate([{transform:'scale(.3)',opacity:1},{transform:'scale(1.3)',opacity:0}],{duration:420}).onfinish=()=>o.remove();${alvo(q)}.click()})()`,
    );
    await w(espera);
  };
  const digitar = async (q, t, dps = 700) => {
    await ate('!!' + alvo(q));
    await js(`${alvo(q)}.focus()`);
    for (const k of t) {
      await cmd('Input.insertText', { text: k });
      await w(75);
    }
    await js(`${alvo(q)}.dispatchEvent(new Event('change',{bubbles:true}))`);
    await w(dps);
  };
  const rolar = async (y, t = 900) => {
    await js(`scrollTo({top:${y},behavior:'smooth'})`);
    await w(t);
  };
  const foto = async (f, o = {}) => {
    await cmd('Emulation.setDeviceMetricsOverride', {
      width: o.w || 1280,
      height: o.h || 820,
      deviceScaleFactor: 1.5,
      mobile: false,
    });
    await w(350);
    if (o.y) {
      await js(`scrollTo(0,${o.y})`);
      await w(150);
    }
    const b = Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64');
    const a = `${d}/f.png`;
    fs.writeFileSync(a, b);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', a, '-quality', '88', `${saida}/${f}.webp`]);
  };
  const tela = async (x) => {
    await js(
      `{const b=document.createElement('button');b.dataset.f='ir';b.dataset.x=${JSON.stringify(x)};document.querySelector('#nav').append(b);b.click();b.remove()}`,
    );
    await w(250);
  };
  try {
    const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
    sid = (await cmd('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await cmd('Page.enable');
    await cmd('Runtime.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await cmd('Page.navigate', { url: u });
    await ate(`document.body?.innerText.includes('Quem vai estudar?')`);
    if (perfil) {
      await js(`${alvo('Entrar')}.click()`);
      await ate(`document.body.innerText.includes('Plano de hoje')`);
    }
    const rec = async () => {
      await js(cursor);
      await w(200);
      await cmd('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
    };
    const corta = async () => {
      await w(1300);
      fim = Date.now() / 1000;
      await cmd('Page.stopScreencast');
    };
    await cena({ js, ate, ir, digitar, rolar, foto, tela, w, rec, corta, cmd });
    if (quadros.length) {
      let l = '';
      quadros.forEach(([t, b], i) => {
        fs.writeFileSync(`${d}/q${i}.jpg`, Buffer.from(b, 'base64'));
        const du = Math.max(0.01, (quadros[i + 1]?.[0] ?? fim) - t);
        l += `file 'q${i}.jpg'\nduration ${du.toFixed(3)}\n`;
      });
      l += `file 'q${quadros.length - 1}.jpg'\n`;
      fs.writeFileSync(`${d}/l.txt`, l);
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        `${d}/l.txt`,
        '-vf',
        'fps=12,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
        `${saida}/${nome}.gif`,
      ]);
      console.log(
        nome,
        (fs.statSync(`${saida}/${nome}.gif`).size / 1e6).toFixed(1) + ' MB',
        (fim - quadros[0][0]).toFixed(0) + ' s',
      );
    } else console.log(nome, 'imagens');
  } finally {
    c.kill();
    s.close();
    s.closeAllConnections();
    await w(400);
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
const CENAS = {
  'primeiro-acesso': [
    null,
    async ({ ir, digitar, rec, w, rolar }) => {
      await rec();
      await w(700);
      await ir('Criar perfil', 500);
      await digitar('#n-nome', 'Lia', 300);
      await ir('Continuar', 500);
      await ir('Aprender por conta própria', 500);
      await ir('Continuar', 600);
      await ir('Minha rotina muda', 900);
      await ir('Continuar', 500);
      await ir('15 minutos', 400);
      await ir('Continuar', 500);
      await ir('Áudio para revisar', 500);
      await ir('Me distraio fácil', 1300);
      await ir('Continuar', 600);
      await digitar('#n-busca', 'derivadas', 1300);
      await digitar('#n-busca', '', 0);
      await ir('#n-res button', 1300);
      await ir('Montar meu plano', 1200);
      await rolar(420, 1300);
    },
  ],
  'aula-guiada': [
    () => pessoa('Lia', ['enfermagem']),
    async ({ js, ir, rec, w, tela, ate }) => {
      await tela('materias');
      await ir('Fundamentos de enfermagem', 400);
      await js(`[...document.querySelectorAll('.top1 .nome')].find(x=>x.textContent.includes('Medicação')).click()`);
      await ate(`document.body.innerText.includes('Começar aula guiada')`);
      await rec();
      await w(600);
      await ir('Começar aula guiada', 1500);
      for (let i = 0; i < 16; i++) {
        const t = await js(`[...document.querySelectorAll('#m button.go')].map(b=>b.textContent.trim()).at(-1)||''`);
        const op = await js(`!!document.querySelector('#m .op:not([disabled])')`);
        if (op) break;
        await ir(t || 'Sim', 1250);
      }
      await ir('.op:not([data-x="0"])', 2300);
      await ir('Continuar', 900);
      await ir('.op[data-x="0"]', 2000);
    },
  ],
  'achar-material': [
    () => pessoa('Lia', ['enfermagem']),
    async ({ ir, rec, w, tela, ate, rolar, digitar }) => {
      await tela('achar');
      await ate(`document.querySelectorAll('.ac-item').length>3`);
      await rec();
      await w(1200);
      await digitar('#ac-q', 'sinais vitais', 300);
      await ir('Procurar', 300);
      await ate(`document.querySelectorAll('.ac-item').length>5`);
      await rolar(430, 2000);
      await ir('[data-f=acguardar]', 1600);
      await rolar(560, 1300);
      await rolar(1250, 1800);
    },
  ],
  'montar-aula': [
    () => {
      const p = pessoa('Lia', ['musica']);
      p.materias = [];
      p.planos = [];
      p.erros = {};
      N.criarFoco(
        p,
        { nome: 'Astronomia', materias: [{ nome: 'Astronomia', topicos: ['Primeiro assunto'] }] },
        TRI,
        id,
        { so: false },
      );
      return p;
    },
    async ({ ir, rec, w, ate, rolar }) => {
      await rec();
      await w(900);
      await ir('Montar os assuntos', 200);
      await ate(`document.body.innerText.includes('Adicionar assuntos')`);
      await w(1700);
      await ir('Adicionar assuntos', 1300);
      await ir('Hoje', 900);
      await ir('Montar aula', 200);
      await ate(`document.body.innerText.includes('Usar e começar')`);
      await w(1200);
      await rolar(330, 1700);
      await ir('Usar e começar', 1500);
      for (let i = 0; i < 5; i++) await ir('Continuar', 750);
      await ir('.op[data-x="0"]', 1800);
    },
  ],
  'trocar-foco': [
    () => pessoa('Lia', ['programacao']),
    async ({ ir, rec, w, digitar }) => {
      await rec();
      await w(900);
      await ir('Trocar', 900);
      await digitar('#fc-q', 'arte', 900);
      await ir('.fc-area:not([hidden])', 1100);
      await ir('Começar este foco', 1700);
      await ir('Trocar', 1200);
      await ir('Mudar para este', 1500);
    },
  ],
  laboratorio: [
    () => pessoa('Lia', ['redes']),
    async ({ ir, rec, w, tela, digitar, js }) => {
      await tela('laboratorio');
      await rec();
      await w(900);
      await ir('.palpite .op[data-x="0"]', 1200);
      await ir('Próximo passo', 1900);
      await ir('Próximo passo', 1900);
      await tela('laboratorio:chamados:dhcp');
      await w(1200);
      await digitar('#cmd', 'ipconfig', 300);
      await js(`document.querySelector('#cmd').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`);
      await w(2200);
    },
  ],
  imagens: [
    () => pessoa('Lia', ['enfermagem']),
    async ({ tela, foto, js }) => {
      await foto('hoje');
      await tela('meufoco');
      await foto('meu-foco');
      await tela('painel');
      await foto('progresso');
      const m = await js(
        `(()=>{const b=document.createElement('button');b.dataset.f='ir';b.dataset.x='materias';document.querySelector('#nav').append(b);b.click();b.remove();return document.querySelector('[data-x^="materia:"]').dataset.x})()`,
      );
      await foto('materias');
      await tela(m);
      await foto('mapa');
      await tela('objetivos');
      const o = await js(`document.querySelector('[data-x^="objetivo:"]').dataset.x`);
      await tela(o);
      await foto('objetivo');
      await tela('praticar');
      await foto('praticar');
      await tela('laboratorio:subredes');
      await foto('subredes');
      await tela('caderno');
      await foto('caderno');
      await tela('perfil:rotina');
      await foto('rotina');
    },
  ],
  escuro: [
    () => pessoa('Lia', ['artes'], { tema: 'dark' }),
    async ({ tela, foto }) => {
      await foto('hoje-escuro');
      await tela('painel');
      await foto('progresso-escuro');
      await tela('meufoco');
      await foto('foco-escuro');
    },
  ],
};
const quais = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(CENAS);
let ruim = 0;
const fila = [...quais];
await Promise.all(
  [1, 2, 3, 4].map(async () => {
    for (let k; (k = fila.shift());) {
      const [p, c] = CENAS[k];
      try {
        await gravar(k, p?.(), async (x) => {
          await c(x);
          if (!/^(imagens|escuro)$/.test(k)) await x.corta();
        });
      } catch (e) {
        ruim++;
        console.error('FALHOU', k, e.message);
      }
    }
  }),
);
process.exitCode = ruim ? 1 : 0;
