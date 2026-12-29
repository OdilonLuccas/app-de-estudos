// Primeiro acesso (rotina que muda, travas, busca e planos prontos) e Achar material com fontes simuladas. node testes/telas-achar.mjs [pasta]
import { usar } from './navegador.mjs';
const real = globalThis.fetch;
const pedidos = [];
let caiu = false;
const J = (x) => new Response(JSON.stringify(x));
const ep = (t, min, c) => ({
  trackName: t,
  trackTimeMillis: min * 6e4,
  collectionName: c,
  trackViewUrl: 'https://podcasts.apple.com/x' + min,
  episodeUrl: 'https://audio.exemplo/' + min + '.mp3',
  releaseDate: '2024-01-01',
});
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (/localhost|127\.0\.0\.1/.test(u)) return real(u, o);
  pedidos.push(decodeURIComponent(u));
  if (caiu) throw new Error('sem rede');
  if (u.includes('itunes'))
    return J({
      results: [
        ep('Sinais vitais na prática', 70, 'Longo'),
        ep('Sinais vitais em enfermagem', 9, 'PodEnf'),
        ep('Futebol de domingo', 5, 'Bola'),
      ],
    });
  if (u.includes('wikipedia'))
    return J({ query: { search: [{ title: 'Sinais vitais', snippet: 'Medidas <b>do corpo</b>, em enfermagem.' }] } });
  if (u.includes('openalex'))
    return J({
      results: [
        {
          title: 'Ensino de sinais vitais em enfermagem',
          publication_year: 2020,
          open_access: { oa_url: 'https://revista.exemplo/a' },
          cited_by_count: 9,
        },
        { title: 'Ruim', open_access: { oa_url: 'javascript:alert(1)' } },
      ],
    });
  if (u.includes('oembed')) return J({ title: 'Aula de sinais <vitais>', author_name: 'Canal' });
  return J({});
};
await usar('Primeiro acesso e material', async ({ a, js, espera, clicar, tem, por, tam, foto, gravado }) => {
  const digita = async (q, v) => {
    await por(q, v);
    await espera(80);
  };
  const texto = () => js('document.querySelector("#m").innerText');
  await tem('Quem vai estudar?');
  await tam(1280, 1100);
  await clicar('Criar perfil');
  await por('#n-nome', 'Eva');
  await clicar('Continuar');
  await clicar('Concurso');
  await clicar('Continuar');
  await clicar('Só fim de semana');
  a.deepEqual(
    await js('[...document.querySelectorAll(\'[data-f="nm:dias"][aria-pressed=true]\')].map(b=>b.textContent.trim())'),
    ['dom', 'sáb'],
  );
  await clicar('Plantão em escala');
  await clicar('24x72');
  a.equal(await js('document.querySelector("[data-n=cada]").value'), '4');
  await foto('q3-plantao');
  await clicar('Minha rotina muda');
  await clicar('2 dias');
  await foto('q3');
  await clicar('Continuar');
  await clicar('25 minutos');
  await clicar('Continuar');
  await clicar('Áudio para revisar');
  await clicar('Me distraio fácil');
  await tem('Como o app vai ajudar');
  await foto('q5');
  await clicar('Continuar');
  a.ok((await texto()).indexOf('Concurso') < (await texto()).indexOf('ENEM completo'));
  await digita('#n-busca', 'gotejamento xyz');
  await tem('do meu jeito');
  await digita('#n-busca', 'derivada');
  await tem('tem Derivadas, em Cálculo');
  await digita('#n-busca', 'enfermeira');
  await foto('q6');
  await js('document.querySelector("#n-res button").click()');
  await tem('Você escolheu');
  await digita('#n-busca', 'Vela');
  await js('[...document.querySelectorAll("#n-res button")].at(-1).click()');
  await tem('Vela');
  await foto('q6-escolha');
  await js('document.querySelector(\'[data-x="o:Vela"]\').click()');
  await clicar('Montar meu plano');
  await tem('hoje?');
  await espera(300);
  let p = await gravado();
  a.deepEqual([p.rotina.livre.vezes, p.bloco, p.trava[0]], [2, 15, 'Me distraio fácil']);
  a.ok(!p.materias.some((m) => m.nome === 'Vela'));
  await clicar('Achar vídeos, áudios e textos');
  await tem('PodEnf');
  const t = await texto();
  a.ok(t.indexOf('Para ouvir') < t.indexOf('Para assistir'), 'áudio primeiro');
  a.ok(!t.includes('Futebol') && !t.includes('Ruim'));
  await tem('cabe no seu bloco');
  await foto('ac');
  a.ok(pedidos.length && pedidos.every((u) => !u.includes('Eva')), 'nada do perfil sai');
  a.match(
    await js('[...document.querySelectorAll("a.bt")].find(x=>x.textContent==="Procurar vídeos").href'),
    /youtube\.com\/results\?search_query=Sinais%20vitais/,
  );
  await clicar('Ouvir aqui');
  await tem('Fechar');
  a.equal(await js('document.querySelector("#tocador audio").src'), 'https://audio.exemplo/9.mp3');
  await js('document.querySelector("[data-f=acguardar][data-x=\\"audio:0\\"]").click()');
  await tem('Guardados deste assunto');
  a.ok(await js('!!document.querySelector("#tocador")'), 'o áudio continua');
  await clicar('Fechar');
  await por('#ac-link', 'https://exemplo.com');
  await clicar('Guardar vídeo');
  await tem('Cole o link de um vídeo');
  await por('#ac-link', 'https://youtu.be/aqzxYofJ_ck');
  await clicar('Guardar vídeo');
  await tem('Aula de sinais <vitais>');
  await js('document.querySelector("[data-f=acfora][data-x=\\"audio:0\\"]").click()');
  await espera(400);
  p = await gravado();
  a.equal(p.guardados.length, 2);
  a.equal(p.foraMat.length, 1);
  a.equal(p.guardados[0].topico, 'enf-1');
  await clicar('Matérias');
  await clicar('Fundamentos de enfermagem');
  await clicar('Sinais vitais');
  await tem('Material guardado');
  await foto('ac-topico');
  caiu = true;
  await clicar('Achar material');
  await por('#ac-q', 'Barroco');
  await clicar('Procurar');
  await tem('Não consegui procurar agora');
  await clicar('Perfil');
  await tem('Dias por semana');
  await foto('perfil-livre');
  await clicar('Dias certos na semana');
  await espera(300);
  a.ok(!(await gravado()).rotina.livre);
});
