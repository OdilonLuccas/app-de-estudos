// Objetivos, edital, faculdade, simulado, questões com IA, caderno, redação e busca.
import { usar } from './navegador.mjs';
await usar('Centro de estudos', async ({ a, js, cmd, espera, clicar, por, tem, tam, foto, gravado }) => {
  const f = (x) => js(`document.querySelector(${JSON.stringify(x)}).click()`);
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await por('#n-nome', 'Ana');
  await clicar('Continuar');
  await clicar('Concurso');
  await clicar('Faculdade ou pós');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await clicar('Direito Constitucional');
  await foto('novo-fim');
  await clicar('Montar meu plano');
  // objetivo com edital
  await clicar('Objetivos');
  await tem('Novo objetivo');
  await clicar('Concurso');
  await tem('Trazer do edital');
  await por('#ed', 'LÍNGUA PORTUGUESA: 1 Textos. 2 Crase. 3 Ortografia.\nINFORMÁTICA: Redes; Segurança; Linux.');
  await clicar('Organizar');
  await tem('Confira antes de adicionar');
  await foto('edital');
  await clicar('Adicionar ao objetivo');
  await tem('2 matérias adicionadas');
  await clicar('Usar uma lista pronta');
  await tem('Ler o edital inteiro');
  await por('#tf-nome', 'Pagar taxa <i>');
  await por('#tf-data', '2020-01-01');
  await clicar('Adicionar tarefa');
  await tem('venceu');
  await js(`document.querySelector('details[data-id^=ap]').open=true`);
  await por('[data-c$=":data"]', '2099-05-05');
  await tem('Faltam');
  await foto('objetivo');
  await clicar('Hoje');
  await tem('Pagar taxa <i>');
  await foto('hoje-prazos');
  await js(`[...document.querySelectorAll('[data-c^=tf]')].at(0).click()`);
  await espera(300);
  let p = await gravado();
  a.equal(p.planos.length, 2);
  a.ok(p.tarefas.some((t) => t.feito));
  a.equal(p.materias.filter((m) => m.plano === p.planos[0].id).length, 3);
  a.equal(p.planos[0].data, '2099-05-05');
  // faculdade
  await clicar('Objetivos');
  await clicar('Faculdade ou pós');
  await por('#dis', 'Cálculo\nFísica');
  await clicar('Adicionar disciplinas');
  await tem('Situação');
  await clicar('Cálculo');
  await clicar('Adicionar avaliação');
  await clicar('Adicionar avaliação');
  await por('[data-c$=":0:peso"]', '4');
  await por('[data-c$=":1:peso"]', '6');
  await por('[data-c$=":0:nota"]', '5');
  await tem('precisa de 8,4');
  await por('[data-c$=":maxfaltas"]', '10');
  await por('[data-c$=":faltas"]', '4');
  await tem('Ainda pode faltar 6');
  await foto('disciplina');
  // questões com IA
  await clicar('Praticar');
  await clicar('Criar');
  await clicar('Criar com IA');
  await por('#ia-a', 'Limites');
  const alvo = p.materias.find((m) => m.nome === 'Direito Constitucional').topicos[0].id;
  await por('#ia-t', alvo);
  await por('#ia-r', 'xx');
  await clicar('Conferir');
  await tem('Não entendi a resposta');
  await por(
    '#ia-r',
    JSON.stringify({
      questoes: [
        { p: 'Nova <b>1</b>?', o: ['sim', 'não'], e: 'ok' },
        { p: 'Ruim?', o: ['a', 'b'], e: '' },
      ],
      cartoes: [{ p: 'cp', r: 'cr' }],
    }),
  );
  await clicar('Conferir');
  await tem('Nova <b>1</b>?');
  await f('#iq1');
  await foto('ia');
  await clicar('Guardar os marcados');
  await tem('Guardadas: 1 questões e 1 cartões');
  await espera(200);
  p = await gravado();
  a.equal(p.questoes.length, 1);
  a.equal(p.questoes[0].topico, alvo);
  a.equal(p.cartoes.length, 1);
  // questões e simulado, com uma recarga no meio
  await clicar('Questões');
  await foto('questoes');
  await clicar('Simulado');
  await clicar('10');
  await clicar('Começar');
  await tem('1 de 10');
  await foto('prova');
  const marca = (certa) => js(`[...document.querySelectorAll('.op')].find(b=>(b.dataset.x==='0')===${certa}).click()`);
  await marca(true);
  await clicar('Próxima');
  await marca(false);
  await clicar('Próxima');
  await cmd('Page.reload');
  await clicar('Praticar');
  await clicar('Simulado');
  await tem('2 de 10 respondidas');
  await clicar('Continuar');
  await clicar('Entregar');
  await clicar('Faltam 8. Entregar mesmo assim?');
  await tem('1 de 10 certas, 10%');
  await tem('O que rever');
  await foto('resultado');
  await espera(300);
  p = await gravado();
  a.equal(p.simulados.length, 1);
  a.equal(Object.keys(p.erros).length, 1);
  a.equal(p.treinos.length, 2);
  await clicar('Praticar');
  await clicar('Simulado');
  await js(`document.querySelector('[data-id=fora]').open=true`);
  await por('#pf-nome', 'Prova 2024');
  await por('#pf-partes', 'Português: 8/10');
  await clicar('Guardar resultado');
  await tem('80%');
  await foto('simulado');
  // caderno: grava enquanto escreve e vira cartão
  await clicar('Caderno');
  await clicar('Nova anotação');
  await por('#n-tit', 'Redes');
  await por('[data-g$=":texto"]', 'O que é IP? :: Endereço\nlinha comum');
  await clicar('Criar cartões das linhas com ::');
  await tem('1 cartão criado');
  await foto('nota');
  await espera(1000);
  p = await gravado();
  a.equal(p.notas[0].titulo, 'Redes');
  a.equal(p.cartoes.length, 2);
  await clicar('Caderno');
  await clicar('Nova anotação');
  await clicar('Caderno');
  a.equal(await js(`document.querySelectorAll('.linha').length`), 1);
  await clicar('Redações');
  await clicar('ENEM');
  await clicar('Sortear tema');
  await por('[data-g$=":texto"]', 'Uma frase com cinco palavras. '.repeat(10));
  await tem('50 palavras');
  await clicar('160');
  await tem('Total: 160');
  await foto('redacao');
  await clicar('Caderno');
  await clicar('Redações');
  await foto('caderno');
  // foco com anotação, busca, progresso e tema escuro
  await clicar('Hoje');
  await clicar('Bem disposto');
  await f('[data-f=focar]');
  await por('[data-g=nf]', 'anotei no foco');
  await clicar('Parar aqui');
  await clicar('Não contar');
  await clicar('Buscar');
  await por('#busca', 'ANOTEI');
  await tem('anotei no foco');
  await por('#busca', 'constituicao');
  await tem('Questões');
  await foto('buscar');
  await clicar('Progresso');
  await foto('progresso');
  await clicar('Objetivos');
  await foto('objetivos');
  await tam(390, 844);
  for (const b of ['Hoje', 'Matérias', 'Praticar', 'Caderno', 'Mais']) {
    await clicar(b);
    await foto('c-cel-' + b);
  }
  await clicar('Objetivos');
  await foto('c-cel-objetivos');
  await clicar('Concurso');
  await foto('c-cel-objetivo');
  await clicar('Praticar');
  for (const b of ['Questões', 'Simulado', 'Erros', 'Criar']) {
    await clicar(b);
    await foto('c-cel-p-' + b);
  }
});
