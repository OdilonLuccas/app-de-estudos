// Situações fora do comum: textos enormes, anos de uso, cópias estragadas, duas janelas e uso sem mouse. node testes/telas-extremos.mjs [pasta]
import { usar } from './navegador.mjs';
import { falsa } from './fonte-falsa.mjs';
const TELAS = [
  'hoje',
  'meufoco',
  'objetivos',
  'materias',
  'biblioteca',
  'achar',
  'praticar',
  'caderno',
  'painel',
  'noticias',
  'perfil',
  'mais',
  'buscar',
];
await usar('Casos extremos', async ({ a, d, u, fs, js, cmd, espera, ate, clicar, por, tem, tam, foto, gravado }) => {
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: falsa });
  await cmd('Page.reload');
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await por('#n-nome', 'Lia');
  await clicar('Continuar');
  await clicar('Concurso');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await js(`[...document.querySelectorAll('.go')].at(-1).click()`);
  await tem('Plano de hoje');
  await espera(300);
  const ir = (x) =>
    js(
      `(()=>{const b=document.createElement('button');b.dataset.f='ir';b.dataset.x=${JSON.stringify(x)};document.body.append(b);b.click();b.remove()})()`,
    );
  const limpo = async (onde) => {
    const r = await js(`({l:document.documentElement.scrollWidth-innerWidth,t:document.body.innerText})`);
    a.ok(r.l <= 0, `${onde} passa da largura em ${r.l}`);
    const m = /\b(undefined|NaN|Infinity|Invalid Date)\b|\[object /.exec(r.t);
    a.ok(!m, `${onde}: ${m?.[0]}`);
  };
  // Sem mouse e com leitor de tela: todo botão e campo tem nome, e nenhum id se repete.
  const nomes = `(()=>{const r=[];for(const e of document.querySelectorAll('button,a[href],input,textarea,select')){if(!e.offsetParent)continue;const n=(e.getAttribute('aria-label')||e.innerText||e.title||[...(e.labels||[])].map(l=>l.innerText).join('')||'').trim();if(!n&&e.type!=='hidden')r.push(e.outerHTML.slice(0,120))}const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);for(const i of ids)if(ids.indexOf(i)!==ids.lastIndexOf(i))r.push('id repetido '+i);if(document.querySelectorAll('main h1').length!==1)r.push('títulos: '+document.querySelectorAll('main h1').length);return[...new Set(r)]})()`;
  const semNome = [];
  for (const t of TELAS) {
    await ir(t);
    await espera(60);
    for (const x of await js(nomes)) semNome.push(t + ': ' + x);
  }
  a.deepEqual(semNome, []);
  // Palavras enormes em tudo o que a pessoa escreve, e três anos de estudo.
  const p = await gravado();
  const W = 'Ã'.repeat(60);
  const hoje = Date.now();
  const dia = (n) => new Date(hoje - n * 864e5).toISOString().slice(0, 10);
  p.nome = W;
  p.materias.forEach((m) => {
    if (!m.topicos) return;
    m.nome = 'M' + W;
    m.topicos.forEach((t) => (t.nome = 'T' + W));
  });
  p.planos.forEach((x) => (x.nome = 'P' + W));
  p.datas.push({ id: 'dt1', nome: 'D' + W, dia: dia(-20), tipo: 'Prova' });
  const ms = p.materias.map((m) => m.id);
  for (let i = 0; i < 1100; i++)
    for (let j = 0; j < 2; j++)
      p.sessoes.push({ id: `s${i}-${j}`, dia: dia(i), min: 25, materia: ms[(i + j) % ms.length] });
  p.sessoes.sort((x, y) => x.dia.localeCompare(y.dia));
  for (let i = 0; i < 400; i++) {
    p.notas.push({ id: 'n' + i, titulo: 'N' + W, texto: (W + ' ').repeat(10), em: hoje - i * 1e6 });
    p.cartoes.push({ id: 'c' + i, p: 'C' + W, r: W, dia: dia(i % 9) });
  }
  const arq = `${d}/perfis/${p.id}.json`;
  fs.writeFileSync(arq, JSON.stringify(p));
  let pior = [0, ''];
  await cmd('Page.navigate', { url: 'about:blank' });
  await cmd('Page.navigate', { url: u });
  await ate(`!!document.querySelector('[data-f=entrar],#nav')`);
  await js(`document.querySelector('[data-f=entrar]')?.click()`);
  await ate(`!!document.querySelector('#nav button')`);
  await espera(300);
  const LIMITE_MS = 700;
  const medir = async (tela) => {
    const inicio = await js('performance.now()');
    await ir(tela);
    return (await js('performance.now()')) - inicio;
  };
  for (const [w, h] of [
    [1280, 900],
    [390, 844],
    [320, 640],
  ]) {
    await tam(w, h);
    for (const t of [...TELAS, 'materia:' + ms[0], `topico:${ms[0]}:${p.materias[0].topicos?.[0]?.id}`]) {
      let g = await medir(t);
      // Com o computador ocupado, uma medida só engana. Tela lenta de verdade continua lenta nas outras.
      for (let i = 0; i < 3 && g >= LIMITE_MS; i++) {
        await espera(500);
        await ir('hoje');
        g = Math.min(g, await medir(t));
      }
      if (g > pior[0]) pior = [Math.round(g), t];
      await espera(40);
      await limpo(`${t} em ${w}`);
    }
    await ir('hoje');
    await foto('ex-' + w);
  }
  a.ok(pior[0] < LIMITE_MS, 'tela lenta: ' + pior);
  console.log(`  tela mais lenta com 3 anos de uso: ${pior[1]}, ${pior[0]} ms`);
  // Outra janela mudou o perfil: avisa e fica com a versão mais nova, sem apagar nada.
  await tam(1280, 900);
  await espera(400);
  const v = JSON.parse(fs.readFileSync(arq));
  v.versao++;
  v.nome = 'Outra janela';
  fs.writeFileSync(arq, JSON.stringify(v));
  await ir('perfil');
  await js(`document.querySelector('[data-c="feriados"]').click()`);
  await tem('O perfil mudou em outra janela');
  await espera(200);
  a.equal((await gravado()).nome, 'Outra janela');
  a.equal((await gravado()).sessoes.length, v.sessoes.length);
  // Cópias estragadas ou de outra coisa não quebram nem criam perfil pela metade.
  await js(`document.querySelector('#nav [data-x=perfil]').click()`);
  await espera(100);
  await js(`document.querySelector('[data-f=sair]')?.click()`);
  if (!(await js(`!!document.querySelector('#trazer')`))) {
    await clicar('Conta');
    await clicar('Trocar de perfil');
  }
  await ate(`!!document.querySelector('#trazer')`);
  const antes = fs.readdirSync(d + '/perfis').length;
  for (const t of [
    '',
    '{',
    '[]',
    'null',
    '{"tipo":"copia-app-estudos"}',
    '{"tipo":"copia-app-estudos","perfil":{}}',
    '{"tipo":"copia-app-estudos","perfil":{"nome":"X","materias":7}}',
    '{"tipo":"copia-app-estudos","perfil":{"nome":"X","materias":[],"sessoes":[],"datas":[],"bloco":25}}',
  ]) {
    await js(
      `(()=>{const i=document.querySelector('#trazer'),d=new DataTransfer();d.items.add(new File([${JSON.stringify(t)}],'c.json'));i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`,
    );
    await espera(150);
    a.ok(await js(`!!document.querySelector('#trazer')`), 'saiu da tela com ' + t);
    a.equal(fs.readdirSync(d + '/perfis').length, antes, t);
  }
});
