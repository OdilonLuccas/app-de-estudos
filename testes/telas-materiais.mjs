// Biblioteca, leitor, notícias (respostas de exemplo), cópia de segurança e conexão com o celular.
import { usar } from './navegador.mjs';
import { cifrar, decifrar } from '../web/cofre.js';
const fetchReal = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.includes('g1.globo')) throw new Error('fora do ar');
  if (u.includes('google'))
    return new Response(
      `<rss><channel>${[
        ['Edital de TI &lt;b&gt;aberto&lt;/b&gt; - Jornal A', 'https://exemplo.org/1', new Date()],
        ['Link ruim', 'javascript:alert(1)', new Date()],
        ['Muito antiga', 'https://exemplo.org/2', new Date('2020-01-01')],
      ]
        .map(
          ([t, l, d]) =>
            `<item><title>${t}</title><link>${l}</link><pubDate>${d.toUTCString()}</pubDate><source>Jornal A</source></item>`,
        )
        .join('')}</channel></rss>`,
    );
  return fetchReal(u, o);
};
await usar(
  'Materiais, notícias e cópia',
  async ({ d, a, fs, js, cmd, espera, ate, clicar, por, tem, tam, foto, gravado }) => {
    const clicar2 = (q) => js(`document.querySelector(${JSON.stringify(q)}).click()`);
    const g = d + '/mat/Curso X/01 - Módulo/01 - Redes';
    for (const x of ['PDF', 'Audios']) fs.mkdirSync(`${g}/${x}`, { recursive: true });
    await tem('Quem vai estudar?');
    await js(
      'document.body.innerHTML="<h1>Um</h1><h1 style=\'break-before:page\'>Dois</h1><p>"+"Texto de exemplo da aula. ".repeat(9)+"</p>"',
    );
    const pdf = Buffer.from((await cmd('Page.printToPDF')).data, 'base64');
    await cmd('Page.reload');
    const wav = Buffer.alloc(44 + 8000 * 60, 128);
    wav.write('RIFF', 0);
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(8000 * 60, 40);
    for (const n of ['Aula 01 - Início', 'Aula 02 - Cabos & redes #1', 'Aula 43 - Arquitetura TCP-IP - ARP']) {
      fs.writeFileSync(`${g}/PDF/${n}.pdf`, pdf);
      fs.writeFileSync(`${g}/Audios/${n}.wav`, wav);
    }
    await tem('Quem vai estudar?');
    await clicar('Criar perfil');
    await por('#n-nome', 'Mat');
    await clicar('Continuar');
    await clicar('Concurso');
    for (let i = 0; i < 4; i++) await clicar('Continuar');
    await clicar('Decidir depois');
    await clicar('Biblioteca');
    await clicar('Escolher pasta');
    await tem('Usar esta pasta');
    await js(`fetch('/').then(()=>0)`);
    await js(
      `{const b=document.createElement('button');b.dataset.f='pasta';b.dataset.x=${JSON.stringify(d + '/mat')};document.querySelector('#m').append(b);b.click()}`,
    );
    await tem('Curso X');
    await clicar('Usar esta pasta');
    await tem('3 aulas');
    await clicar('Criar matéria');
    await tem('0 de 3 feitas');
    await js('document.querySelector("summary").click()');
    await clicar('Parei aqui');
    await tem('1 de 3 feitas');
    await foto('biblioteca');
    await espera(300);
    await js(`{const f=window.fetch;window.fetch=(u,o)=>{if(o?.headers)window.__h=o.headers;return f(u,o)}}`);
    await clicar('Hoje');
    await clicar('Biblioteca');
    await js(
      `{const b=document.createElement('button');b.dataset.f='parei';b.dataset.x=document.querySelector('[data-f=parei]').dataset.x;document.querySelector('#m').append(b);b.click()}`,
    );
    await ate('!!window.__h');
    await espera(300);
    a.deepEqual(
      Object.values(
        await js(
          `fetch('/api/perfil/'+localStorage.getItem('ultimo')+'/tempo',{headers:window.__h}).then(r=>r.json())`,
        ),
      ),
      [2],
    );
    await espera(200);
    a.deepEqual((await gravado()).materias[0].nomes, [
      'Aula 01 - Início',
      'Aula 02 - Cabos & redes #1',
      'Aula 43 - Arquitetura TCP-IP - ARP',
    ]);
    await clicar('Hoje');
    await clicar('Abrir a aula e começar');
    await tem('Página 1 de 2');
    await clicar('Próxima página');
    await tem('Página 2 de 2');
    await foto('aula');
    await ate('document.querySelector("audio").readyState>0');
    await js('document.querySelector("audio").currentTime=30');
    await clicar('1,25×');
    await js('document.querySelector("audio").dispatchEvent(new Event("pause"))');
    await clicar('Terminar bloco');
    await clicar('Sim, terminei');
    await tem('O que ficou desta aula?');
    await por('#r-txt', 'cabo de rede');
    await foto('recordar');
    await clicar('Conferir');
    await tem('Aula');
    await espera(1800);
    a.equal((await gravado()).notas[0].texto, 'cabo de rede');
    const p = await gravado();
    a.equal(p.materias[0].feitas, 2);
    a.equal(Object.values(p.onde).find((x) => x.pg).pg, 2);
    a.equal(Object.values(p.onde).find((x) => x.s).s, 30);
    await clicar('Biblioteca');
    await clicar('Aula 02 - Cabos & redes #1');
    await tem('Página 2 de 2');
    await ate('Math.round(document.querySelector("audio").currentTime)===30');
    a.equal(await js('document.querySelector("audio").playbackRate'), 1.25);
    await tam(390, 844);
    await foto('cel-aula');
    await tam(1280, 1000);
    await clicar('Criar questões desta aula');
    await tem('1. Diga o assunto');
    a.match(await js('document.querySelector("[data-g=\\"ia:texto\\"]").value'), /Um\s+Dois/);
    await js('document.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true}))');
    await por('dialog.ir input', 'cabos');
    await js('document.querySelector("dialog.ir [data-f=buscartudo]").click()');
    await tem('Aulas');
    await por('#busca', 'texto exemplo');
    await tem('Dentro dos seus PDFs');
    await tem('página 2');
    await foto('nos-pdfs');
    await clicar2('[data-f=abrirpg]');
    await tem('Página 2 de 2');
    await clicar('Biblioteca');
    await js(`document.querySelector('[data-f=aula][data-x="0:2"]').click()`);
    await tem('Atenção a este material');
    await foto('pos-aula');
    await clicar('Conferir o que lembro');
    await por('#r-txt', 'O ARP acha o endereço físico');
    await clicar('Conferir');
    await ate(`!!document.querySelector('[data-f=posseguir],.op')`);
    await js(`document.querySelector('[data-f=posseguir]')?.click()`);
    await tem('Pergunta 1 de 3');
    await js(`document.querySelector('.op[data-x="1"]').click()`);
    await tem('Virou um cartão');
    await foto('pos-q');
    await clicar('Próxima');
    for (let i = 0; i < 2; i++) {
      await js(`document.querySelector('.op[data-x="0"]').click()`);
      await tem('Certo!');
      await clicar(i ? 'Ver resultado' : 'Próxima');
    }
    await tem('2 de 3 certas');
    await foto('pos-fim');
    await espera(300);
    a.equal((await gravado()).cartoes.length, 1);
    await clicar('Matérias');
    await clicar('Curso X');
    await clicar('Provas');
    await tem('Falta 1 disciplina');
    await clicar('Preparar esta prova');
    await tem('1 de 3');
    await ate(`!!document.querySelector('.pontos li')||document.body.innerText.includes('Decida pelo nome')`);
    await foto('pv-triagem');
    await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'2',bubbles:true}))`);
    await tem('2 de 3');
    await clicar('Já sei');
    await tem('3 de 3');
    await clicar('Voltar uma');
    await tem('2 de 3');
    await clicar('Já sei');
    await clicar('Já sei');
    await tem('1 aula para rever');
    await espera(300);
    a.deepEqual((await gravado()).materias[0].sei, { 1: 'v', 2: 's', 3: 's' });
    await clicar('Agora já sei');
    await tem('sabe tudo');
    await clicar('Já fiz a prova');
    await tem('Todas as provas estão resolvidas');
    await clicar('Notícias');
    await tem('Edital de TI <b>aberto</b>');
    await tem('Sem resposta agora: g1 Concursos');
    a.ok(!(await js('document.body.innerText')).match(/Link ruim|Muito antiga/));
    await foto('noticias');
    await clicar('CERT.br, segurança');
    await espera(300);
    a.ok((await gravado()).noticias.fontes.includes('cert'));
    await clicar('Perfil');
    await cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: d }).catch(() => {});
    await js('window.__b=null;const o=URL.createObjectURL;URL.createObjectURL=(b)=>(window.__b=b,o.call(URL,b))');
    await clicar('Celular e cópia');
    await clicar('Guardar uma cópia');
    const copia = await js('window.__b.text()');
    a.equal(JSON.parse(copia).perfil.nome, 'Mat');
    await clicar('Conectar celular');
    await tem('Vale por 10 minutos');
    await foto('conectar');
    const [end, cod] = await js('[...document.querySelectorAll(".codigo")].map(x=>x.textContent)');
    if (end.includes(':')) {
      const f = await fetchReal(`http://${end.split(' ou ')[0]}/juntar`, {
        method: 'POST',
        body: JSON.stringify(await cifrar(cod, { perfil: null })),
      });
      a.equal((await decifrar(cod, await f.json())).perfil.nome, 'Mat');
    }
    await clicar('Já terminei');
    await clicar('Conta');
    await clicar('Trocar de perfil');
    await tem('Quem vai estudar?');
    await js(
      `{const t=new DataTransfer();t.items.add(new File([${JSON.stringify(copia)}],'c.json'));const e=document.querySelector('#trazer');e.files=t.files;e.dispatchEvent(new Event('change',{bubbles:true}))}`,
    );
    await tem('Cópia trazida');
    a.equal(fs.readdirSync(d + '/perfis').length, 2);
  },
);
