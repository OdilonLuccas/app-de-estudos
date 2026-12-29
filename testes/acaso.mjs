// Clica e escreve ao acaso em todas as telas, como uma pessoa curiosa (ou uma criança), e para no primeiro erro. node testes/acaso.mjs "" [semente] [segundos] [cópia de perfil.json]
import fsn from 'node:fs';
import { usar } from './navegador.mjs';
import { falsa } from './fonte-falsa.mjs';
let sem = +process.argv[3] || 1;
const semente = sem;
const seg = +process.argv[4] || 40;
const copia = process.argv[5];
const ac = () => {
  sem = (sem * 16807) % 2147483647;
  return sem / 2147483647;
};
const um = (l) => l[Math.floor(ac() * l.length)];
const TEXTOS = [
  'Anatomia',
  '<b>x</b><img src=x onerror=window.furou=1>',
  '',
  '   ',
  '0',
  '-5',
  '999999',
  'á'.repeat(300),
  'aspas \' " ` ${x}',
  '2027-02-30',
  '10:75',
  '7,5',
  '😀 emoji',
];
const ESPIA = `(()=>{window.__e=[];addEventListener('error',e=>window.__e.push(String(e.error?.stack||e.message)));addEventListener('unhandledrejection',e=>window.__e.push('promessa: '+String(e.reason?.stack||e.reason)));window.open=()=>null;HTMLAnchorElement.prototype.click=function(){};addEventListener('click',e=>{const a=e.target.closest?.('a');if(a&&a.target==='_blank')e.preventDefault()},true);const F=window.fetch;window.fetch=(u,o)=>/api\\/noticias/.test(u)?Promise.resolve(new Response('{"erro":"sem rede"}',{status:502})):F(u,o)})()`;
await usar(`Ao acaso ${semente}`, async ({ ate, a, u: local, js, cmd, espera, tam, tem, clicar, por }) => {
  const u = process.env.ALVO || local; // ALVO: endereço da versão do navegador
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: falsa });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ESPIA });
  const cel = semente % 2 === 0;
  await tam(cel ? 390 : 1280, cel ? 844 : 900);
  const criarPerfil = async () => {
    if (copia) {
      const t = fsn.readFileSync(copia, 'utf8');
      const p = JSON.parse(t);
      const { id, versao, senha, temSenha, ...x } = p.perfil || p;
      await fetch(u + 'api/perfis', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(x),
      });
      await cmd('Page.navigate', { url: u });
      await clicar('Entrar');
    } else {
      await cmd('Page.navigate', { url: u });
      await tem('Quem vai estudar?');
      await clicar('Criar perfil');
      await por('#n-nome', 'Lia ' + Math.floor(ac() * 1e6));
      await clicar('Continuar');
      await js(`document.querySelectorAll('#m [data-f="nm:objetivos"]')[${Math.floor(ac() * 5)}]?.click()`);
      for (let i = 0; i < 4; i++) await clicar('Continuar');
      await js(`[...document.querySelectorAll('.go')].at(-1).click()`);
      await espera(400);
    }
  };
  await criarPerfil();
  const trilha = [];
  const usados = new Map();
  const telas = new Set();
  const fim = Date.now() + seg * 1000;
  let n = 0;
  while (Date.now() < fim) {
    const e = await js(
      `(()=>{const vis=(b)=>b.offsetParent&&!b.disabled;return{fora:!document.querySelector('#m'),b:[...document.querySelectorAll('button[data-f],summary,input,textarea,select')].map((b,i)=>vis(b)?{i,k:b.dataset.f?b.dataset.f+'|'+(b.dataset.x||'').replace(/[0-9a-f]{8,}/g,'#'):b.tagName+(b.id||b.dataset.c||b.dataset.n||b.type)}:null).filter(Boolean),t:document.querySelector('h1,h2')?.innerText||''}})()`,
    ).catch(() => ({ fora: true, b: [] }));
    if (e.fora) {
      await cmd('Page.navigate', { url: u });
      await espera(500);
      continue;
    }
    telas.add(e.t);
    if (!e.b.length) {
      // Página ainda abrindo não é erro. Só reclama se continuar vazia.
      const abriu = await ate(`!!document.querySelector('button[data-f]')`).catch(() => false);
      if (abriu !== false) continue;
    }
    if (!e.b.length) throw new Error('tela sem saída: ' + e.t + ' | ' + trilha.slice(-8).join(' > '));
    // Prefere o que ainda não foi tocado, e mexe pouco no que apaga o perfil.
    const l = e.b.filter((x) => !/^(sair|apagarperfil|senha|ligarcel)\|/.test(x.k) || ac() < 0.03);
    const menor = Math.min(...l.map((x) => usados.get(x.k) || 0));
    const x = ac() < 0.7 ? um(l.filter((y) => (usados.get(y.k) || 0) === menor)) : um(l);
    if (!x) {
      await cmd('Page.navigate', { url: u });
      await espera(400);
      continue;
    }
    usados.set(x.k, (usados.get(x.k) || 0) + 1);
    trilha.push(x.k);
    n++;
    await js(
      `(()=>{const b=document.querySelectorAll('button[data-f],summary,input,textarea,select')[${x.i}];if(!b)return;if(/INPUT|TEXTAREA|SELECT/.test(b.tagName)&&!/checkbox|radio|file/.test(b.type)){if(b.tagName==='SELECT')b.selectedIndex=${Math.floor(ac() * 9)}%b.options.length;else b.value=${JSON.stringify(um(TEXTOS))};for(const t of['input','change'])b.dispatchEvent(new Event(t,{bubbles:true}))}else if(b.type!=='file')b.click()})()`,
    ).catch(() => {});
    await espera(35);
    const r = await js(
      `({e:window.__e||[],f:window.furou,l:document.documentElement.scrollWidth-innerWidth,t:document.body.innerText,m:!!document.querySelector('#m'),h:document.querySelector('#m h1')?.innerText||''})`,
    ).catch(() => null);
    if (!r?.m) continue;
    const onde = ' | caminho: ' + trilha.slice(-9).join(' > ') + ' | tela: ' + r.t.slice(0, 160).replace(/\n/g, ' / ');
    a.deepEqual(r.e, [], 'erro' + onde + ' ' + r.e[0]);
    a.ok(!r.f, 'texto virou código' + onde);
    a.ok(r.l <= 0, `passa da largura em ${r.l}` + onde);
    const m = /\b(undefined|NaN|Infinity|Invalid Date)\b|\[object |Não consegui salvar|parou de responder/.exec(r.t);
    a.ok(!m, `apareceu "${m?.[0]}"` + onde);
    if (r.h === 'Quem vai estudar?' && ac() < 0.5) {
      const ok = await js(`(()=>{const b=document.querySelector('[data-f=entrar]');if(b)b.click();return!!b})()`);
      if (!ok) await criarPerfil();
      await espera(200);
    }
  }
  console.log(`semente ${semente}: ${n} toques, ${usados.size} botões e campos diferentes, ${telas.size} telas`);
});
