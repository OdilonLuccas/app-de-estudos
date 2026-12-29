// Abre alguns arquivos de verdade no leitor. node testes/leitor-real.mjs <pasta dos materiais> [pasta das imagens]. Usa um perfil temporário e só lê a pasta.
import { usar } from './navegador.mjs';
import { indice } from '../biblioteca.mjs';
const raiz = process.argv[2];
const img = process.argv[3];
const cs = await indice(raiz);
process.argv[2] = img;
await usar('Leitor com arquivos reais', async ({ js, clicar, por, tem, ate, a, foto }) => {
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await por('#n-nome', 'Real');
  for (let i = 0; i < 5; i++) await clicar('Continuar');
  await clicar('Decidir depois');
  await clicar('Biblioteca');
  await clicar('Escolher pasta');
  await tem('Usar esta pasta');
  await js(
    `{const b=document.createElement('button');b.dataset.f='pasta';b.dataset.x=${JSON.stringify(raiz)};document.querySelector('#m').append(b);b.click()}`,
  );
  await tem(cs[0].nome);
  await clicar('Usar esta pasta');
  await tem(cs[0].aulas.length + ' aulas');
  let n = 0;
  for (const [c, k] of cs.entries())
    for (const i of [
      3,
      Math.floor(k.aulas.length / 2),
      k.aulas.findIndex((x) => x.arqs.some((y) => /aac$/.test(y.p))),
    ]) {
      const x = k.aulas[i];
      if (!x) continue;
      await js(
        `{const b=document.createElement('button');b.dataset.f='aula';b.dataset.x='${c}:${i}';document.querySelector('#m').append(b);b.click()}`,
      );
      await tem(x.nome);
      if (x.arqs.some((y) => y.t === 'pdf')) {
        await ate(`!!document.querySelector('canvas')?.dataset.pronta`);
        const cor = await js(
          `(()=>{const c=document.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=new Set();for(let i=0;i<d.length;i+=4001*4)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size})()`,
        );
        a.ok(cor > 1, 'página em branco: ' + x.nome);
      }
      if (x.arqs.some((y) => y.t === 'audio')) {
        await ate(`document.querySelector('audio').readyState>0`);
        await js(`document.querySelector('audio').currentTime=60`);
        await ate(`!document.querySelector('audio').seeking&&document.querySelector('audio').readyState>=2`);
        console.log(
          x.nome,
          '| áudio',
          x.arqs.find((y) => y.t === 'audio').p.slice(-3),
          Math.round((await js(`document.querySelector('audio').duration`)) / 60) + ' min',
        );
      }
      n++;
      if (n === 2) await foto('real');
      await clicar('Biblioteca');
    }
});
