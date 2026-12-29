// Meu foco: três pessoas com estudos diferentes, foco próprio, edição e troca. node testes/telas-foco.mjs [pasta]
import { usar } from './navegador.mjs';
await usar('Meu foco', async ({ a, fs, d, js, espera, clicar, tem, por, tam, foto }) => {
  const perfil = (nome) =>
    fs
      .readdirSync(d + '/perfis')
      .filter((x) => x.endsWith('.json'))
      .map((x) => JSON.parse(fs.readFileSync(`${d}/perfis/${x}`)))
      .find((p) => p.nome === nome);
  const menu = () => js('document.querySelector("#nav").innerText');
  const toque = (q) => js(`document.querySelector(${JSON.stringify(q)}).click()`);
  const nova = async (nome, focos, outra) => {
    await clicar('Criar perfil');
    await por('#n-nome', nome);
    for (let i = 0; i < 5; i++) await clicar('Continuar');
    await tem('Não precisa ser a sua profissão');
    for (const f of focos) await clicar(f);
    if (outra) await por('[data-n=outras]', outra);
    await foto('fc-perfil');
    await clicar('Montar meu plano');
    await tem('Plano de hoje');
  };
  const sair = async () => {
    await espera(300);
    await js(
      `{const b=document.createElement('button');b.dataset.f='sair';document.querySelector('#nav').append(b);b.click()}`,
    );
    await tem('Quem vai estudar?');
  };
  await tem('Quem vai estudar?');
  await tam(1280, 1000);
  // enfermeira que estuda enfermagem: aula pronta já no primeiro dia e nada de redes no menu
  await nova('Ana', ['Enfermagem']);
  await tem('Foco: Enfermagem');
  await tem('Sinais vitais');
  a.ok(!(await menu()).includes('Laboratório'));
  await foto('fc-hoje');
  await clicar('Começar aula guiada');
  await espera(300);
  a.ok(!(await js('document.querySelector("#m").innerText')).includes('undefined'));
  await clicar('Hoje');
  await clicar('Trocar');
  await tem('Estudando agora');
  await foto('fc-meu');
  await sair();
  // da Física, mas estuda arte
  await nova('Bia', ['Artes visuais e história da arte']);
  await tem('Ler uma imagem');
  await sair();
  // programador que troca de foco e volta
  await nova('Caio', ['Programação']);
  await tem('Variáveis e tipos');
  a.ok((await menu()).includes('Laboratório'));
  await clicar('Meu foco');
  await por('#fc-q', 'violao');
  await js('document.querySelector("#fc-q").dispatchEvent(new Event("input",{bubbles:true}))');
  a.equal(
    await js('[...document.querySelectorAll(".fc-area")].filter(b=>!b.hidden).map(b=>b.dataset.x).join()'),
    'novofoco:musica',
  );
  await foto('fc-busca');
  await toque('.fc-area:not([hidden])');
  await tem('O que entra');
  await toque('#fm1');
  await foto('fc-novo');
  await clicar('Começar este foco');
  await tem('Foco: Música');
  await tem('Notas e pauta');
  a.ok(!(await menu()).includes('Laboratório'));
  await espera(300);
  let p = perfil('Caio');
  a.deepEqual(
    p.materias.filter((m) => m.ativa).map((m) => m.nome),
    ['Teoria musical'],
  );
  a.equal(p.materias.length, 5);
  await clicar('Trocar');
  await tem('Guardados');
  await clicar('Mudar para este');
  await tem('Seu foco agora é Programação');
  await espera(300);
  p = perfil('Caio');
  a.equal(p.materias.filter((m) => m.ativa).length, 4);
  await clicar('Estudar junto');
  await espera(300);
  a.equal(perfil('Caio').materias.filter((m) => m.ativa).length, 5);
  // foco que não existe na lista, com edição
  await por('#fc-q', 'Oceanografia');
  await js('document.querySelector("#fc-q").dispatchEvent(new Event("input",{bubbles:true}))');
  await clicar('Criar "Oceanografia" do meu jeito');
  await tem('Ainda vazio');
  await por('#fc-lista', '# Mar\n- Ondas\n- Marés\n- Correntes');
  await clicar('Adicionar');
  await tem('1 matéria adicionada');
  await toque('details summary');
  await espera(100);
  await js(
    `{const e=document.querySelector('.fc-linha input');e.value='Ondas do mar';e.dispatchEvent(new Event('change',{bubbles:true}))}`,
  );
  await espera(100);
  await toque('[aria-label="Descer Ondas do mar"]');
  await espera(100);
  await toque('[aria-label="Tirar Correntes"]');
  await clicar('Tirar mesmo?');
  await espera(400);
  await foto('fc-editar');
  p = perfil('Caio');
  a.deepEqual(
    p.materias.at(-1).topicos.map((t) => t.nome),
    ['Marés', 'Ondas do mar'],
  );
  await clicar('Meu foco');
  await toque('[data-fe=lab]');
  await espera(300);
  a.equal(perfil('Caio').ajustes.lab, false);
  a.ok(!(await menu()).includes('Laboratório'));
  await sair();
  // só escreveu o próprio assunto
  await nova('Davi', [], 'Astronomia');
  await tem('Primeiro assunto');
  await tem('Foco: Astronomia');
  await clicar('Trocar');
  await clicar('Editar');
  await tem('Copiar pedido para uma IA');
});
