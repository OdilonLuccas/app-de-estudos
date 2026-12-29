// Montar lista e aula com texto da internet. node testes/telas-montar.mjs [pasta]
import { usar } from './navegador.mjs';
import { falsa } from './fonte-falsa.mjs';
await usar('Montar com a internet', async ({ a, js, cmd, espera, clicar, por, tem, tam, foto, gravado }) => {
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: falsa });
  await cmd('Page.reload');
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await por('#n-nome', 'Segredo da Lia');
  await clicar('Continuar');
  await clicar('Aprender por conta própria');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await js(`document.querySelector('[data-id=n-tri]').open=true`);
  await por('[data-n=outras]', 'Vulcanologia');
  await clicar('Montar meu plano');
  await clicar('Montar os assuntos com a internet');
  await tem('Achei 3 assuntos');
  await foto('mt-lista');
  await js(`document.querySelectorAll('.mt-p')[1].click()`);
  await clicar('Adicionar assuntos');
  await tem('2 assuntos adicionados');
  await espera(300);
  let p = await gravado();
  a.deepEqual(
    p.materias[0].topicos.map((t) => t.nome),
    ['Vulcanologia: visão geral', 'Vulcanologia: monitoramento'],
  );
  await clicar('Hoje');
  await clicar('Montar aula com a internet');
  await tem('Sua aula está pronta');
  await tem('ninguém revisou');
  await foto('mt-aula');
  await tam(390, 844);
  await foto('mt-aula-cel');
  await tam(1280, 1000);
  await clicar('Usar e começar');
  await tem('A ideia');
  await espera(300);
  p = await gravado();
  const t = p.materias[0].topicos[0].id;
  a.ok(p.aulas[t].guia.passos.length >= 2);
  a.ok(p.questoes.length >= 3, 'questões ' + p.questoes.length);
  for (const q of p.questoes) {
    a.equal(new Set(q.o).size, 4);
    a.ok(q.o.every((x) => x.length > 2) && q.e.length > 20);
  }
  a.ok(p.questoes.filter((q) => /^O que é|^Qual termo/.test(q.p)).length >= 2, 'faltam questões de definição');
  a.ok(p.aulas[t].guia.passos.some((x) => x.t === 'Palavras importantes'));
  a.ok(p.cartoes.length >= 1);
  // Questão ruim: sai na hora, não volta e a aula segue.
  for (let i = 0; i < 12 && !(await js(`!!document.querySelector('.op')`)); i++) await clicar('Continuar');
  await js(`document.querySelector('.op').click()`);
  await tem('Questão ruim, tirar');
  await foto('mt-questao');
  const eram = p.questoes.length;
  const idq = await js(`document.querySelector('[data-f=questaoruim]').dataset.x`);
  await clicar('Questão ruim, tirar');
  await tem('Questão tirada');
  await espera(300);
  p = await gravado();
  a.equal(p.questoes.length, eram - 1);
  a.ok(p.tirados.includes(idq) && !p.erros[idq]);
  await clicar('Parar e continuar depois');
  await clicar('Matérias');
  await clicar('Vulcanologia');
  await clicar('Vulcanologia: visão geral');
  await tem('Montar com outro texto');
  await tem('CC BY-SA');
  const antes = p.questoes.length;
  await clicar('Montar com outro texto');
  await tem('Sua aula está pronta');
  await clicar('Usar e começar');
  await espera(400);
  p = await gravado();
  a.ok(p.questoes.length <= antes + 2, 'não duplica');
  a.ok(p.tirados.length >= antes);
  // Só o assunto sai do computador, e a queda da internet não trava nada.
  a.ok(!(await js(`JSON.stringify(window.pedidos)`)).includes('Segredo'));
  await js(`localStorage.setItem('semRede','1')`);
  await clicar('Parar e continuar depois');
  await clicar('Matérias');
  await clicar('Vulcanologia');
  await clicar('Vulcanologia: monitoramento');
  await clicar('Montar aula com a internet');
  await tem('Não');
  await foto('mt-sem-rede');
  await clicar('Hoje');
  await tem('Plano de hoje');
});
