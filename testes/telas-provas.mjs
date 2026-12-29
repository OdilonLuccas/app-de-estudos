// Provas da pós: triagem, treino com erro proposital e leitura das cores nos dois temas. node testes/telas-provas.mjs [pasta]
import { usar } from './navegador.mjs';
const claro = `(()=>{const rgb=(s)=>{const m=s.match(/[\\d.]+/g).map(Number);if(s.startsWith('color(srgb'))return [m[0]*255,m[1]*255,m[2]*255,m[3]??1];return [m[0],m[1],m[2],m[3]??1]},L=(c)=>{const f=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]},fundo=(e)=>{for(;e;e=e.parentElement){const c=rgb(getComputedStyle(e).backgroundColor);if(c[3]>.9)return c}return [255,255,255]};const r={};for(const e of document.querySelectorAll('body *')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;const b=e.getBoundingClientRect(),s=getComputedStyle(e);if(!b.width||s.visibility==='hidden'||e.disabled||e.closest('svg,.calor'))continue;const a=L(rgb(s.color)),z=L(fundo(e)),k=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(k<(parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.6&&+s.fontWeight>=700)?3:4.5))r[e.tagName+'.'+e.className+' '+s.color+' '+k.toFixed(1)]=e.textContent.trim().slice(0,25)}return r})()`;
await usar('Provas e cores', async ({ d, a, fs, js, cmd, espera, clicar, tem, por, foto, gravado }) => {
  const g = d + '/mat/Curso X/01 - Módulo/01 - Fundamentos de Sistemas Operacionais/PDF';
  fs.mkdirSync(g, { recursive: true });
  await tem('Quem vai estudar?');
  await js(
    'document.body.innerHTML="<h1>Processo</h1><p>Um processo é um programa em execução, com memória e estado próprios.</p>"',
  );
  const pdf = Buffer.from((await cmd('Page.printToPDF')).data, 'base64');
  await cmd('Page.reload');
  for (const n of [1, 5, 12, 13, 15, 18, 27, 34])
    fs.writeFileSync(`${g}/Aula ${String(n).padStart(2, '0')} - Tema ${n}.pdf`, pdf);
  await clicar('Criar perfil');
  await por('#n-nome', 'Prova');
  await clicar('Continuar');
  await clicar('Concurso');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await clicar('Decidir depois');
  await clicar('Biblioteca');
  await clicar('Escolher pasta');
  await tem('Usar esta pasta');
  const ir = async (f, x) => {
    await js(
      `{const b=document.createElement('button');b.dataset.f=${JSON.stringify(f)};b.dataset.x=${JSON.stringify(x)};document.querySelector('#nav').append(b);b.click();b.remove()}`,
    );
    await espera(150);
  };
  await ir('pasta', d + '/mat');
  await tem('Curso X');
  await clicar('Usar esta pasta');
  await tem('8 aulas');
  await clicar('Criar matéria');
  await tem('0 de 8 feitas');
  await clicar('Matérias');
  await clicar('Curso X');
  await clicar('Provas');
  await tem('Falta 1 disciplina');
  await clicar('Treinar 8 questões');
  let errada;
  for (let i = 1; i <= 8; i++) {
    await tem(`Pergunta ${i} de 8`);
    if (i === 1) errada = await js('document.querySelector(".perg").textContent');
    await js(`document.querySelector('[data-f=posresp][data-x="${i === 1 ? 1 : 0}"]').click()`);
    await espera(80);
    await js(`[...document.querySelectorAll('#m button.go')].at(-1).click()`);
  }
  await tem('marcadas para rever');
  await foto('pv-treino');
  await espera(400);
  const p = await gravado();
  const m = p.materias.find((x) => x.tipo === 'aulas');
  a.deepEqual(Object.values(m.sei), ['v']);
  a.ok(
    p.cartoes.some((c) => c.p === errada),
    'o erro vira cartão',
  );
  const banco = JSON.parse(fs.readFileSync(new URL('../web/provas.json', import.meta.url)))[
    'Fundamentos de Sistemas Operacionais'
  ];
  const q = banco.find((x) => x.p === errada);
  const aulas = [1, 5, 12, 13, 15, 18, 27, 34];
  a.equal(+Object.keys(m.sei)[0], aulas.indexOf(q.a) + 1, 'marca a aula certa');
  await clicar('Ver o que rever');
  await tem('1 aula para rever');
  await tem('Ainda há 7 aulas');
  await foto('pv-rever');
  await clicar('Continuar a separação');
  await tem('2 de 8');
  const ruins = {};
  for (const tema of ['light', 'dark']) {
    await ir('tema', tema);
    for (const t of [
      'hoje',
      'objetivos',
      'materias',
      'materia:' + m.id,
      'provas:' + m.id,
      'triagem:' + m.id + ':0',
      'biblioteca',
      'praticar',
      'laboratorio',
      'laboratorio:subredes',
      'caderno',
      'painel',
      'noticias',
      'perfil',
      'buscar',
      'mais',
    ]) {
      await ir('ir', t);
      const r = await js(claro);
      for (const k in r) ruins[`${tema} ${t} ${k}`] = r[k];
    }
  }
  a.deepEqual(ruins, {}, JSON.stringify(ruins, null, 1));
});
