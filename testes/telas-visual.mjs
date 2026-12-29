// Mede o desenho de todas as telas, em 3 tamanhos: nada espremido, cortado, vazando ou sobreposto. node testes/telas-visual.mjs [pasta] [perfil.json]
import { usar } from './navegador.mjs';
const medir = `(()=>{const r=[],rola=(e)=>{for(let p=e.parentElement;p&&p.id!=='m';p=p.parentElement)if(/auto|scroll/.test(getComputedStyle(p).overflowX))return true;return false},vis=(e)=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>0&&b.height>0&&s.visibility!=='hidden'&&!e.closest('svg,.enderecos,.calor,.mapa-sei,.term,.abas,audio,#pdf,details:not([open])>:not(summary)')},nome=(e)=>e.tagName.toLowerCase()+'.'+(e.className||'')+' "'+(e.textContent||'').trim().slice(0,30)+'"';
if(document.documentElement.scrollWidth>innerWidth+1)r.push('a página vaza para o lado: '+document.documentElement.scrollWidth+' de '+innerWidth);
for(const e of document.querySelectorAll('#m *')){if(!vis(e)||rola(e))continue;const b=e.getBoundingClientRect(),proprio=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim().length>12);
if(proprio&&b.width<70&&b.height>90)r.push('texto espremido: '+nome(e));
if(b.right>innerWidth+2)r.push('passa da tela: '+nome(e));
if(/^(BUTTON|P|H1|H2|H3|B|SMALL|SPAN|DD)$/.test(e.tagName)&&e.scrollWidth>e.clientWidth+3&&e.clientWidth>0&&getComputedStyle(e).display!=='inline')r.push('texto maior que a caixa: '+nome(e));}
const bs=[...document.querySelectorAll('#m button,#m input,#m select,#m textarea')].filter(vis).filter(e=>!e.matches('.nome')).map(e=>[e,e.getBoundingClientRect()]);
for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const [a,x]=bs[i],[c,y]=bs[j];if(a.contains(c)||c.contains(a))continue;const w=Math.min(x.right,y.right)-Math.max(x.left,y.left),h=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top);if(w>4&&h>4&&!(a.closest('.cx')&&a.closest('.cx')===c.closest('.cx')))r.push('botões sobrepostos: '+nome(a)+' e '+nome(c));}
return [...new Set(r)].slice(0,6)})()`;
await usar('Desenho das telas', async ({ d, a, fs, js, cmd, clicar, por, tem, tam, espera, foto }) => {
  await tem('Quem vai estudar?');
  if (process.argv[3]) {
    const p = JSON.parse(fs.readFileSync(process.argv[3]));
    fs.writeFileSync(`${d}/perfis/${p.id}.json`, JSON.stringify(p));
    await cmd('Page.reload');
    await clicar('Entrar');
  } else {
    await clicar('Criar perfil');
    await por('#n-nome', 'Vis');
    await clicar('Continuar');
    await clicar('Concurso');
    for (let i = 0; i < 4; i++) await clicar('Continuar');
    await clicar('Tecnologia da Informação');
    await clicar('Direito Constitucional');
    await clicar('Montar meu plano');
  }
  await tem('Plano de hoje');
  const telas = [
    'hoje',
    'meufoco',
    'novofoco:enfermagem',
    'editarfoco:',
    'achar',
    'objetivos',
    'materias',
    'adicionar',
    'praticar',
    'praticar:questoes',
    'praticar:simulado',
    'praticar:erros',
    'praticar:criar',
    'laboratorio',
    'laboratorio:subredes',
    'laboratorio:chamados',
    'laboratorio:chamados:masc',
    'caderno',
    'painel',
    'noticias',
    'perfil',
    'buscar',
    'mais',
  ];
  const vai = async (t) => {
    await js(
      `{const b=document.createElement('button');b.dataset.f='ir';b.dataset.x=${JSON.stringify(t)};document.querySelector('#nav').append(b);b.click();b.remove()}`,
    );
    await espera(60);
  };
  for (const [t, q] of [
    ['materias', '[data-x^="materia:"]'],
    ['objetivos', '[data-x^="objetivo:"]'],
  ]) {
    await vai(t);
    for (const x of (await js(`[...new Set([...document.querySelectorAll('${q}')].map(e=>e.dataset.x))]`)).slice(
      0,
      3,
    )) {
      telas.push(x);
      if (t === 'materias') {
        if (process.argv[3]) telas.push(x.replace('materia:', 'provas:'), x.replace('materia:', 'triagem:') + ':0');
        await vai(x);
        const y = await js(`document.querySelector('[data-x^="topico:"]')?.dataset.x`);
        if (y) telas.push(y);
        await vai(t);
      }
    }
  }
  a.equal(await js('document.documentElement.dataset.repetidas'), '', 'nome de ação ou tela repetido');
  const ruins = [];
  for (const [w, h] of [
    [1280, 900],
    [900, 800],
    [390, 844],
  ]) {
    await tam(w, h);
    for (const t of telas) {
      await vai(t);
      if ((await js(`document.querySelector('#m').children.length`)) === 0) ruins.push(`${t}: vazia`);
      for (const x of await js(medir)) ruins.push(`${w}px ${t}: ${x}`);
      if (process.argv[2] && w === 1280 && /^(objetivos|materias|objetivo:)/.test(t))
        await foto('v-' + t.replace(/\W/g, '-'));
    }
  }
  console.log(telas.length, 'telas em 3 tamanhos');
  a.equal(ruins.length, 0, '\n' + ruins.join('\n'));
});
