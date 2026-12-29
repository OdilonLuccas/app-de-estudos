// Refaz as imagens do manual (só dados de exemplo) e o PDF em dist/Manual-App-de-estudos.pdf. node ferramentas/manual.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { usar } from '../testes/navegador.mjs';
import { novoPerfil, iso, somar } from '../web/nucleo.js';
await usar('Manual', async ({ d, u, a, js, cmd, tem, clicar, ate, tam, espera, fs: _ }) => {
  const h = iso();
  const T = JSON.parse(fs.readFileSync('web/trilhas.json'));
  const g = d + '/m/Curso de exemplo/01 - Módulo I/01 - Redes';
  await tem('Quem vai estudar?');
  await js(
    `document.body.innerHTML='<div style="font:20px Atk;padding:20px"><h1>Endereços e máscaras</h1><p>Todo aparelho em uma rede precisa de um endereço. Ele funciona como o número de uma casa.</p><h2>Exemplo</h2><p>192.168.0.10 é um endereço usado dentro de casa.</p></div>'`,
  );
  const pdf = Buffer.from((await cmd('Page.printToPDF')).data, 'base64');
  for (const n of ['Aula 01 - O que é uma rede', 'Aula 02 - Endereços e máscaras', 'Aula 03 - Protocolos']) {
    fs.mkdirSync(g + '/PDF', { recursive: true });
    fs.mkdirSync(g + '/Audios', { recursive: true });
    fs.writeFileSync(`${g}/PDF/${n}.pdf`, pdf);
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'anullsrc=r=16000:cl=mono',
      '-t',
      '600',
      '-b:a',
      '16k',
      `${g}/Audios/${n}.mp3`,
    ]);
  }
  const ms = T.filter((t) => ['mat', 'por', 'con', 'adm', 'ti'].includes(t.id)).map((t) => ({
    id: t.id,
    nome: t.nome,
    grupo: t.area,
    ...(t.area === 'Concurso' && { plano: 'c1' }),
    tipo: 'topicos',
    ativa: true,
    peso: 1,
    topicos: t.topicos.map((x, i) => ({ id: x.id, nome: x.nome, ...(i < 2 && { feito: somar(h, -4 - i) }) })),
  }));
  ms.push({
    id: 'curso',
    nome: 'Curso de exemplo',
    grupo: 'Cursos',
    tipo: 'aulas',
    ativa: true,
    peso: 1,
    feitas: 1,
    total: 3,
    pasta: 'Curso de exemplo',
    nomes: ['Aula 01 - O que é uma rede', 'Aula 02 - Endereços e máscaras', 'Aula 03 - Protocolos'],
  });
  const p = novoPerfil({
    nome: 'Marina',
    bloco: 25,
    jeito: ['Textos curtos'],
    materias: ms,
    biblioteca: d + '/m',
    rotina: {
      feriados: false,
      ciclo: null,
      semana: Array.from({ length: 7 }, (_, i) => ({ min: i ? 50 : 0, hora: '14:00' })),
    },
    planos: [{ id: 'c1', tipo: 'concurso', nome: 'Concurso de exemplo', data: somar(h, 60), em: 1 }],
    notas: [
      {
        id: 'n1',
        titulo: 'Redes',
        texto:
          'O que faz o DNS? :: Troca o nome do site pelo endereço IP.\nQual é a porta do HTTPS? :: 443\n\nRever amanhã: máscara de rede.',
        materia: 'ti',
        topico: '',
        dia: h,
        em: 1,
      },
    ],
    simulados: [
      {
        id: 's1',
        dia: somar(h, -7),
        nome: 'Simulado de 3 matérias',
        min: 38,
        partes: [{ nome: 'Tecnologia da Informação', ok: 13, n: 20 }],
        em: 1,
      },
    ],
    erros: { 'mat-1-q7': { dia: somar(h, -2), seguidas: 0, prox: h, nota: 'Somei antes de dividir' } },
  });
  p.rotina.semana[new Date().getDay()].min = 50;
  const r = await (
    await fetch(u + 'api/perfis', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(p),
    })
  ).json();
  a.ok(r.perfil);
  await tam(1180, 860);
  await cmd('Page.reload');
  await clicar('Entrar');
  const tirar = async (n) => {
    await js("document.querySelector('#aviso').textContent=''");
    await espera(200);
    fs.writeFileSync(`${d}/${n}.png`, Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64'));
    execFileSync('convert', [`${d}/${n}.png`, '-quality', '82', `web/manual/${n}.webp`]);
  };
  await tem('Prazos');
  await clicar('Bem disposto');
  await tirar('hoje');
  await clicar('Matérias');
  await tirar('materias');
  await clicar('Objetivos');
  await clicar('Concurso de exemplo');
  await tirar('objetivo');
  await clicar('Praticar');
  await clicar('Simulado');
  await tirar('simulado');
  await clicar('Caderno');
  await js('document.querySelector(".linha").click()');
  await tirar('nota');
  await clicar('Matérias');
  await clicar('Matemática básica');
  await js('[...document.querySelectorAll("[data-f=estudarmateria]")][0].click()');
  await tem('Parar e continuar depois');
  for (let i = 0; i < 12 && !(await js('!!document.querySelector("[data-f=grev]")')); i++)
    await js(
      '(document.querySelector("[data-f=gvira].go")||document.querySelector("[data-f=gnota]")||document.querySelector(".go")).click()',
    );
  await clicar('Ver o primeiro passo');
  await clicar('Próximo passo');
  await espera(400);
  await tirar('guiada');
  await clicar('Parar e continuar depois');
  await clicar('Escolher outra coisa');
  await js('document.querySelector("[data-f=focar]").click()');
  await tem('Para lembrar');
  await tirar('foco');
  await clicar('Parar aqui');
  await clicar('Não contar');
  await clicar('Biblioteca');
  await tem('Curso de exemplo');
  await js('document.querySelector("summary").click();document.querySelectorAll("[data-f=aula]")[1].click()');
  await ate("!!document.querySelector('canvas')?.dataset.pronta");
  await tirar('aula');
  await clicar('Perfil');
  await clicar('Celular e cópia');
  await clicar('Conectar celular');
  await tem('Vale por');
  await js(
    `{const c=document.querySelectorAll('.codigo');c[0].textContent='192.168.0.10';c[1].textContent='ABCDE-23456';[...document.querySelectorAll('h2')].find(x=>x.textContent==='Celular').scrollIntoView()}`,
  );
  await tirar('conectar');
  await clicar('Já terminei');
  await cmd('Page.navigate', { url: u + 'manual.html' });
  await tem('Se algo der errado');
  await ate('[...document.images].every(i=>i.complete&&i.naturalWidth)');
  a.ok(await js("[...document.querySelectorAll('nav a')].every(x=>document.querySelector(x.getAttribute('href')))"));
  await tam(390, 844);
  a.ok((await js('document.documentElement.scrollWidth-innerWidth')) <= 0, 'largura no celular');
  await tam(1180, 860);
  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync(
    'dist/Manual-App-de-estudos.pdf',
    Buffer.from(
      (
        await cmd('Page.printToPDF', {
          paperWidth: 8.27,
          paperHeight: 11.69,
          marginTop: 0.6,
          marginBottom: 0.6,
          marginLeft: 0.7,
          marginRight: 0.7,
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate:
            '<div style="font-size:9px;width:100%;text-align:center"><span class="pageNumber"></span></div>',
        })
      ).data,
      'base64',
    ),
  );
});
