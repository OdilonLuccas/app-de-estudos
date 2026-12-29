// Um texto inventado no formato das fontes abertas, para testar sem depender da internet.
const f = (l) => l.join(' ');
const links = [
  'Magma',
  'Lava',
  'Cratera',
  'Erupção vulcânica',
  'Placa tectônica',
  'Câmara magmática',
  'Sismógrafo',
  'Geólogo',
  'Basalto',
  'Granito',
  'Enxofre',
  'Cinza vulcânica',
  'Gêiser',
  'Itália',
  'Islândia',
  'Japão',
  'Chile',
  'Vesúvio',
];
const texto = `${f(['Vulcanologia é a ciência que estuda os vulcões e os materiais que saem do interior da Terra.', 'O magma é a rocha derretida que fica guardada abaixo da superfície do planeta.', 'A lava é o material derretido que chega à superfície durante uma erupção vulcânica.', 'A câmara magmática é o espaço profundo onde o magma se acumula durante muitos anos.', 'Cada placa tectônica se move alguns centímetros por ano e pode abrir caminho para os vulcões.', 'O trabalho do geólogo combina visitas de campo, amostras de basalto e medições contínuas.'])}
== História ==
${f(['As primeiras descrições detalhadas de uma erupção foram feitas na Itália, perto do Vesúvio.', 'No século XIX, observatórios permanentes começaram a acompanhar as montanhas mais ativas.', 'A Islândia reúne vulcões, campos de lava e muitas nascentes de água quente em pouco espaço.', 'No Japão, as medições diárias ajudaram a criar avisos para as cidades próximas.', 'O Chile mantém uma rede de vigilância com estações espalhadas pela cordilheira.'])}
== Monitoramento ==
${f(['O sismógrafo registra os pequenos tremores que costumam aparecer antes de uma erupção.', 'A quantidade de enxofre liberada no ar indica mudanças dentro da câmara magmática.', 'Imagens de satélite mostram quando a cratera aumenta de tamanho ou muda de temperatura.', 'A cinza vulcânica pode interromper voos a centenas de quilômetros da montanha.', 'O gêiser é uma nascente que lança água quente e vapor em intervalos regulares.'])}
== Ver também ==
Lista que não deve virar aula.`;
export const PAGINA = {
  t: 'Vulcanologia',
  texto,
  links,
  u: 'https://pt.wikipedia.org/wiki/Vulcanologia',
  autor: 'Wikipédia',
  site: 'wikipedia',
};
// Definições curtas, como as que a Wikipédia devolve para os termos do texto.
export const VERBETES = [
  ['Magma', 'O magma (do grego) é a rocha derretida guardada no interior do planeta, sujeita a grande pressão.'],
  ['Sismógrafo', 'Um sismógrafo é um aparelho usado para registrar os movimentos do solo.'],
  ['Gêiser', 'Gêiser é uma nascente termal que lança água quente e vapor de tempos em tempos.'],
  ['Geólogo', 'O geólogo é o profissional que pesquisa a história e a composição da Terra.'],
  ['Cratera', 'Cratera é uma abertura larga formada por explosões ou impactos violentos.'],
  ['Enxofre', 'O enxofre é um elemento químico amarelo de cheiro forte e muito reativo.'],
  ['Cinza vulcânica', 'A cinza vulcânica é o pó fino lançado na atmosfera por erupções explosivas.'],
].map(([t, x]) => ({ t, x }));
const busca = {
  query: { search: [{ title: 'Vulcanologia', snippet: 'Vulcanologia é a ciência que estuda os vulcões.' }] },
};
const pagina = {
  query: {
    pages: {
      1: { title: 'Vulcanologia', extract: texto, links: links.map((title) => ({ title })), fullurl: PAGINA.u },
    },
  },
};
const nada = { query: { search: [], pages: { '-1': { missing: '' } } } };
// Troca o fetch da página. pc: o app pergunta ao próprio servidor; web: pergunta direto às fontes. window.semRede simula queda.
export const falsa = `(()=>{const F=window.fetch,J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}}),P=${JSON.stringify(PAGINA)};window.pedidos=[];window.fetch=async(u,o)=>{const s=decodeURIComponent(String(u.url||u));if(/api\\/achar\\//.test(s)||/^https:/.test(s)){window.pedidos.push(s);if(localStorage.getItem('semRede'))throw new TypeError('sem rede')}if(/api\\/achar\\/termos/.test(s))return J({itens:${JSON.stringify(VERBETES)}});if(/exintro/.test(s))return J({query:{pages:${JSON.stringify(Object.fromEntries(VERBETES.map((v, i) => [i + 1, { title: v.t, extract: v.x }])))}}});if(/api\\/achar\\/pagina\\//.test(s))return /vulc/i.test(s)?J(P):J({erro:'nada'},502);if(/api\\/achar\\//.test(s))return J({itens:/wiki/.test(s)&&/vulc/i.test(s)?[{t:P.t,d:'Vulcanologia é a ciência que estuda os vulcões.',u:P.u,autor:P.autor}]:[]});if(/^https:/.test(s))return J(/vulc/i.test(s)?(/titles=/.test(s)?${JSON.stringify(pagina)}:${JSON.stringify(busca)}):${JSON.stringify(nada)});return F(u,o)}})()`;
