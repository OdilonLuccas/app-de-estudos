// node testes/telas.mjs [pasta das imagens]
import fs from 'node:fs';
import { usar } from './navegador.mjs';
import { somar } from '../web/nucleo.js';
const base = JSON.parse(fs.readFileSync(new URL('../web/pratica.json', import.meta.url)));
await usar('Uso do dia a dia', async ({ d, a, js, cmd, espera, ate, clicar, por, tem, tam, foto, gravado }) => {
  let p;
  await tem('Quem vai estudar?');
  await clicar('Criar perfil');
  await clicar('Continuar');
  await tem('Escreva um nome');
  await por('#n-nome', 'Teste <b>x</b>');
  await clicar('Continuar');
  await clicar('Concurso');
  await clicar('Continuar');
  await clicar('Plantão em escala');
  await por('[data-n=inicio]', await js('new Date().toLocaleDateString("sv")'));
  await foto('novo');
  await clicar('Continuar');
  await clicar('25 minutos');
  await clicar('Continuar');
  await clicar('Textos curtos');
  await clicar('Continuar');
  await clicar('Matemática básica');
  await por('[data-n=outras]', 'Direito');
  await clicar('Montar meu plano');
  await tem('Hoje tem plantão');
  await foto('hoje');
  await clicar('Cansado');
  await tem('Só o cronômetro, 10 min');
  await clicar('Normal');
  await clicar('Só o cronômetro, 15 min');
  await tem('Para lembrar');
  await foto('foco');
  await cmd('Page.reload');
  await tem('Parar aqui');
  await clicar('Pausar');
  await tem('Continuar');
  await clicar('Parar aqui');
  await foto('fim');
  await clicar('Sim, terminei');
  await tem('Estudo registrado');
  await foto('fixar');
  await clicar('Fazer 3 questões');
  const responder = async (certa) => {
    await ate('!!document.querySelector(".op:not([disabled])")');
    const txt = await js('document.querySelector("h2").textContent');
    const q = base.questoes.find((x) => x.p === txt);
    await js(
      `[...document.querySelectorAll('.op')].find(b=>(b.textContent===${JSON.stringify(q.o[0])})===${certa}).click()`,
    );
    await ate('!!document.querySelector("#prox")');
  };
  await responder(false);
  await tem('Foi para o caderno de erros');
  await foto('questao');
  await clicar('Próxima');
  await responder(true);
  await tem('Certo!');
  await clicar('Próxima');
  await responder(true);
  await clicar('Concluir');
  await tem('2 de 3 na memória');
  await clicar('Voltar para Hoje');
  await tem('Já estudado');
  await espera(300);
  p = await gravado();
  a.equal(p.sessoes.length, 2);
  a.equal(p.treinos.length, 3);
  a.equal(Object.keys(p.erros).length, 1);
  a.ok(p.materias[0].topicos[0].feito);
  // bloco que chega ao fim sozinho
  await clicar('Bem disposto');
  await js(`document.querySelector('[data-f=focar]').click()`);
  await js(
    `{const k=Object.keys(localStorage).find(x=>x.startsWith('foco-')),f=JSON.parse(localStorage[k]);f.dur=300;f.ini-=299000;localStorage[k]=JSON.stringify(f)}`,
  );
  await cmd('Page.reload');
  await tem('Tempo completo!');
  await clicar('Ainda falta');
  await espera(300);
  a.equal((await gravado()).sessoes[2].min, 5);
  // no dia seguinte os cartões vencem: adianta o que está gravado e reabre
  {
    const arq = d + '/perfis/' + fs.readdirSync(d + '/perfis').find((x) => x.endsWith('.json'));
    const g = await gravado();
    const on = (x) => somar(x, -1);
    g.materias[0].topicos[0].feito = on(g.materias[0].topicos[0].feito);
    for (const e of Object.values(g.erros)) e.prox = on(e.prox);
    g.sessoes.forEach((x) => (x.dia = on(x.dia)));
    fs.writeFileSync(arq, JSON.stringify(g));
  }
  await cmd('Page.reload');
  await tem('revisões rápidas');
  await foto('hoje-revisao');
  await clicar('Começar');
  await responder(true);
  await clicar('Próxima');
  await js('document.querySelector(".card").click()');
  await tem('Você lembrou?');
  await foto('cartao');
  await clicar('Sim: volta em 3 dias');
  await clicar('Parar aqui');
  await tem('Praticar');
  await clicar('Criar');
  await por('#c-p', 'O que é CIA?');
  await por('#c-r', 'Confidencialidade, integridade e disponibilidade.');
  await clicar('Criar cartão');
  await tem('O que é CIA?');
  await foto('criar');
  await clicar('Erros');
  await tem('Rever');
  await foto('erros');
  await clicar('Revisar');
  await foto('revisar');
  await espera(300);
  p = await gravado();
  a.equal(p.cartoes.length, 1);
  a.equal(Object.keys(p.revisao).length, 1);
  await clicar('Matérias');
  await foto('materias');
  await clicar('Matemática básica');
  await foto('materia');
  await js('document.querySelectorAll(".top1 .nome")[1].click()');
  await tem('Para lembrar');
  await foto('topico');
  await clicar('Matérias');
  await clicar('Adicionar matéria');
  await foto('adicionar');
  await por('#nm-nome', 'Pós');
  await por('#nm-tot', '10');
  await js('[...document.querySelectorAll("[data-f=maismateria]")][0].click()');
  await tem('0 de 10 aulas');
  await clicar('Progresso');
  await foto('painel');
  await clicar('Objetivos');
  await por('#d-nome', 'Prova');
  await por('#d-data', '2099-01-01');
  await clicar('Adicionar data');
  await tem('01/01/2099');
  await clicar('Perfil');
  await por('[data-c="cc:util:min"]', '30');
  await foto('perfil');
  await clicar('Foco e aparência');
  await clicar('Escuro');
  await clicar('Progresso');
  await foto('painel-escuro');
  await clicar('Hoje');
  await foto('hoje-escuro');
  await clicar('Perfil');
  await clicar('Conta');
  await por('#s-nova', 'segredo');
  await clicar('Salvar senha');
  await tem('Senha salva');
  await clicar('Foco e aparência');
  await clicar('Claro');
  await clicar('Conta');
  await espera(300);
  p = await gravado();
  a.equal(p.rotina.ciclo.util.min, 30);
  a.ok(p.senha && p.ajustes.tema === 'light');
  await clicar('Trocar de perfil');
  await clicar('Entrar');
  await por('#senha', 'errada');
  await clicar('Entrar');
  await tem('Senha incorreta');
  await por('#senha', 'segredo');
  await clicar('Entrar');
  await tem('Hoje tem plantão');
  await tam(390, 844);
  for (const [b, v] of [
    ['Hoje', 'hoje'],
    ['Matérias', 'materias'],
    ['Praticar', 'praticar'],
    ['Caderno', 'caderno'],
    ['Mais', 'mais'],
  ]) {
    await clicar(b);
    await foto('cel-' + v);
  }
  await clicar('Mais');
  await js("[...document.querySelectorAll('.blocos button')].find(b=>b.textContent==='Perfil').click()");
  await foto('cel-perfil');
  await clicar('Conta');
  await clicar('Apagar perfil');
  await clicar('Toque de novo para apagar');
  await tem('Quem vai estudar?');
});
