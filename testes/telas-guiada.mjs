// Aula guiada do começo ao fim, retomada, diagnóstico e mapa.
import { usar } from './navegador.mjs';
await usar('Aula guiada', async ({ a, js, cmd, espera, clicar, por, tem, tam, foto, gravado }) => {
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await por('#n-nome', 'Ana');
  await clicar('Continuar');
  await clicar('Concurso');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await clicar('Tecnologia da Informação');
  await clicar('Montar meu plano');
  await tem('Começar aula guiada');
  await foto('g-hoje');
  // Em dia de descanso ou feriado o botão principal abre a aula curta: aqui interessa a completa.
  await clicar(
    (await js(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Aula completa')`))
      ? 'Aula completa'
      : 'Começar aula guiada',
  );
  await tem('Por que camadas');
  await foto('g-passo');
  await clicar('Continuar');
  await tem('O caminho do dado');
  await clicar('Voltar');
  await tem('Por que camadas');
  await cmd('Page.reload');
  await tem('Você parou no meio desta aula');
  await foto('g-retomar');
  await clicar('Continuar a aula');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await clicar('Ver o primeiro passo');
  await clicar('Próximo passo');
  await foto('g-exemplo');
  await clicar('Próximo passo');
  await clicar('Próximo passo');
  await clicar('Continuar');
  await tem('Cuidado na prova');
  await foto('g-cuidado');
  await clicar('Continuar');
  await js('document.body.focus()');
  await js(
    `document.querySelectorAll('.op')[[...document.querySelectorAll('.op')].findIndex(b=>b.dataset.x!=='0')].click()`,
  );
  await tem('Ainda não.');
  await foto('g-errou');
  await clicar('Continuar');
  for (let i = 0; i < 4; i++) {
    await js(`document.querySelector('.op[data-x="0"]').click()`);
    await tem('Certo!');
    await clicar('Continuar');
  }
  await tem('Mais uma chance');
  await js(`document.querySelector('.op[data-x="0"]').click()`);
  await clicar('Continuar');
  await tem('Diga com suas palavras');
  await por('#g-frase', 'Cada camada faz uma parte.');
  await foto('g-fechar');
  await clicar('Concluir aula');
  await tem('4 de 5 certas');
  await tem('80%');
  await foto('g-fim');
  await espera(300);
  const p = await gravado();
  a.equal(p.treinos.length, 5);
  a.ok(p.materias[0].topicos[0].feito);
  a.equal(p.notas[0].texto, 'Cada camada faz uma parte.');
  a.equal(p.sessoes.length, 1);
  await clicar('Parar por aqui');
  await clicar('Matérias');
  await clicar('Tecnologia da Informação');
  await tem('O que você já sabe');
  await tem('Sei bem, 80%');
  await foto('g-mapa');
  await js(`document.querySelectorAll('.top1 .nome')[3].click()`);
  await tem('Exemplo resolvido');
  await foto('g-topico');
  await clicar('Matérias');
  await clicar('Tecnologia da Informação');
  await clicar('Descobrir o que já sei');
  await tem('1 de 20');
  for (let i = 0; i < 20; i++) {
    if (i % 10 < 3) await js(`document.querySelector('.op[data-x="0"]').click()`);
    if (i < 19) await js(`document.querySelector('[data-f=irprova].go').click()`);
  }
  await clicar('Entregar');
  await js(`document.querySelector('[data-f=entregar]').click()`);
  await tem('Por assunto');
  await foto('g-diag');
  await js(`document.querySelector('[data-f=marcarsabidos]')?.click()`);
  await espera(300);
  await clicar('Objetivos');
  await clicar('Concurso');
  await tem('O que você já sabe');
  await foto('g-objetivo');
  await tam(390, 844);
  await clicar('Hoje');
  await foto('g-cel-hoje');
  await js(`document.querySelector('[data-f=guiar]').click()`);
  await espera(300);
  await foto('g-cel-aula');
});
