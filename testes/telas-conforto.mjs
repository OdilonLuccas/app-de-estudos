// Ir ou fazer, conforto de leitura, ouvir, som de fundo e uso só pelo teclado. node testes/telas-conforto.mjs [pasta]
import { usar } from './navegador.mjs';

await usar('Conforto e atalhos', async ({ d, a, fs, js, cmd, clicar, por, tem, ate, tam, espera, foto }) => {
  const perfil = () => JSON.parse(fs.readFileSync(`${d}/perfis/${fs.readdirSync(d + '/perfis')[0]}`));
  const tecla = async (key, mais = {}) => {
    const code = { ' ': 'Space' }[key] || key;
    const text = { ' ': ' ', Enter: '\r' }[key] || (key.length === 1 && !mais.modifiers ? key : undefined);
    const windowsVirtualKeyCode = { ' ': 32, Enter: 13, Escape: 27, Tab: 9, ArrowDown: 40, k: 75 }[key];
    await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode, ...mais });
    await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode, ...mais });
    await espera(120);
  };
  const escrever = async (t) => {
    await cmd('Input.insertText', { text: t });
    await espera(80);
  };
  const raiz = (x) => js(`document.documentElement.${x}`);
  const ctrlK = () => tecla('k', { modifiers: 2 });
  // As vozes do computador mudam de um para outro: aqui há sempre uma, que anota o que leria.
  await cmd('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.lido=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'pt-BR',name:'Teste'}],speak:(f)=>lido.push(f.text),cancel(){},addEventListener(){}}});window.SpeechSynthesisUtterance=function(t){this.text=t}`,
  });
  await cmd('Page.reload');
  await tem('Quem vai estudar?');

  // Antes de haver perfil: o que se escolhe vale e passa para o perfil novo.
  await clicar('Conforto de leitura');
  await clicar('Grande');
  a.equal(await raiz('style.fontSize'), '18px');
  await js('document.querySelector("[data-f=cfchave][data-x=calma]").click()');
  await clicar('Fechar');
  await clicar('Criar perfil');
  await por('#n-nome', 'Léo');
  await clicar('Continuar');
  await clicar('Concurso');
  for (let i = 0; i < 4; i++) await clicar('Continuar');
  await clicar('Tecnologia da Informação');
  await clicar('Montar meu plano');
  await tem('Plano de hoje');
  await ate('!document.documentElement.dataset.gravando');
  a.equal(perfil().ajustes.letra, 18);
  a.equal(perfil().ajustes.calma, true);
  a.equal(await raiz('hasAttribute("data-calma")'), true);

  // O painel, por cima da tela, e o foco do teclado que não se perde a cada escolha.
  await clicar('Conforto');
  await js('document.querySelector("[data-f=cfchave][data-x=contraste]").focus()');
  await tecla('Enter');
  a.equal(await raiz('hasAttribute("data-contraste")'), true);
  a.equal(await js('document.activeElement.dataset.x'), 'contraste');
  a.equal(await js('document.activeElement.getAttribute("aria-checked")'), 'true');
  await foto('cf-painel');
  await tecla('Escape');
  a.equal(await js('!!document.querySelector("dialog[open]")'), false);
  await foto('cf-contraste');
  await clicar('Conforto');
  await js('document.querySelector("[data-f=cfchave][data-x=contraste]").click()');
  await clicar('Normal');
  await js('document.querySelector("dialog[open] [data-f=cffechar]").click()');

  // Ir ou fazer: sem acento, com as setas e o Enter, e a busca completa no fim da lista.
  await ctrlK();
  await foto('ir-aberto');
  await escrever('progr');
  a.match(await js('document.querySelector(".ir-item[aria-selected=true]").textContent'), /^Progresso/);
  await tecla('Enter');
  await tem('Últimas 16 semanas');
  await ctrlK();
  await escrever('anotacao');
  a.match(await js('document.querySelector(".ir-item").textContent'), /^Nova anotação/);
  await js('document.querySelector("dialog.ir input").select()');
  await escrever('osi');
  a.match(await js('document.querySelector(".ir-item").textContent'), /OSI/);
  await foto('ir-osi');
  await tam(390, 844);
  await foto('cel-ir');
  await tam(1280, 900);
  await js('document.querySelector("dialog.ir [data-f=buscartudo]").click()');
  a.equal(await js('document.querySelector("#busca").value'), 'osi');
  await tem('Assuntos');
  await js('document.activeElement.blur()');
  await tecla('?');
  await tem('Atalhos do teclado');
  await foto('ir-teclas');
  await tecla('Escape');

  // Trocar de tela pelo menu não joga o teclado de volta ao começo da página.
  await js('document.querySelector("#nav [data-x=materias]").focus()');
  await tecla('Enter');
  a.equal(await js('document.activeElement.dataset.x'), 'materias');
  a.match(await js('document.title'), /^Matérias · /);

  // Cronômetro: espaço pausa, o som é guardado e só toca com o tempo correndo.
  await js('document.activeElement.blur()');
  await ctrlK();
  await escrever('cronometro');
  await tecla('Enter');
  await tem('Som de fundo');
  await clicar('Chuva');
  await tem('Volume');
  a.equal(await js('JSON.parse(localStorage.getItem("som-de-fundo")).som'), 'chuva');
  await foto('foco-som');
  await js('document.activeElement.blur()');
  await tecla(' ');
  await tem('Continuar');
  await clicar('Silêncio');
  await tam(390, 844);
  await foto('cel-foco-som');
  await tam(1280, 900);
  await js(
    `{const b=document.createElement('button');b.dataset.f='parar';document.body.append(b);b.click();b.remove()}`,
  );
  await tem('Boa, isso já conta.');
  await clicar('Ainda falta');

  // Ouvir: lê o passo da aula; com "Ler cada passo", o próximo começa sozinho.
  await ctrlK();
  await escrever('modelo osi');
  await tecla('Enter');
  await clicar('Começar aula guiada');
  await tem('Por que camadas');
  await clicar('Ouvir');
  a.match((await js('lido')).join(' '), /Por que camadas.*Dividir facilita/);
  await clicar('Ler cada passo');
  await js('lido.length=0');
  await clicar('Continuar');
  a.match((await js('lido')).join(' '), /O caminho do dado/);
  await foto('g-ouvir');

  // As contas, sem tela.
  const conta = (arquivo, e) => js(`import('/${arquivo}').then((m)=>${e})`);
  a.deepEqual(await conta('ouvir.js', 'm.pedacos("Um. Dois!\\n\\n Três")'), ['Um. Dois! Três']);
  a.ok(
    (await conta('ouvir.js', 'm.pedacos("Frase de teste com algum tamanho. ".repeat(40))')).every(
      (x) => x.length < 260,
    ),
  );
  a.deepEqual(
    await conta('atalhos.js', 'm.combinar([{nome:"Ver ação"},{nome:"Ação"},{nome:"Outra"}],"acao").map((i)=>i.nome)'),
    ['Ação', 'Ver ação'],
  );
  a.ok(
    await conta('sons.js', '[false,true].every((g)=>m.ruido(8000,g).every((x)=>Number.isFinite(x)&&Math.abs(x)<1.5))'),
  );
});
