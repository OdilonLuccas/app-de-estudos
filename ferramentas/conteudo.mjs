// Junta conteudo/*.txt ao que vem do site de estudos e grava web/trilhas.json e web/pratica.json. Rode depois de ferramentas/pratica.mjs.
// Formato: "# id | nome | área", "## assunto", "> ideia", "* para lembrar", "C pergunta :: resposta", "Q pergunta | certa | erradas... :: explicação"
import fs from 'node:fs';
const base = JSON.parse(fs.readFileSync('web/trilhas.json'))
  .filter((t) => ['mat', 'por'].includes(t.id))
  .map((t) => ({ id: t.id, nome: t.nome, area: 'Base para tudo', topicos: t.topicos }));
const pr = JSON.parse(fs.readFileSync('web/pratica.json'));
const daBase = (x) => /^(mat|por)-/.test(x.id);
const cartoes = pr.cartoes.filter(daBase);
const questoes = pr.questoes.filter(daBase);
const trilhas = [...base];
let t;
let k;
let nc;
let nq;
for (const arq of ['concurso', 'enem', 'faculdade', 'focos'])
  for (const [i, l] of fs.readFileSync(`conteudo/${arq}.txt`, 'utf8').split('\n').entries()) {
    const ruim = (m) => {
      throw new Error(`${arq}.txt:${i + 1} ${m}: ${l}`);
    };
    if (!l.trim()) continue;
    if (l.startsWith('# ')) {
      const [id, nome, area] = l.slice(2).split(' | ');
      if (!area) ruim('trilha');
      t = { id, nome, area, topicos: [] };
      trilhas.push(t);
    } else if (l.startsWith('## ')) {
      k = { id: `${t.id}-${t.topicos.length + 1}`, nome: l.slice(3).trim(), guia: {} };
      t.topicos.push(k);
      nc = nq = 0;
    } else if (l.startsWith('> ')) k.guia.ideia = l.slice(2);
    else if (l.startsWith('* ')) k.guia.macete = l.slice(2);
    else if (l.startsWith('C ')) {
      const [p, r] = l.slice(2).split(' :: ');
      if (!r) ruim('cartão');
      cartoes.push({ id: `${k.id}-c${++nc}`, topico: k.id, p, r });
    } else if (l.startsWith('Q ')) {
      const [a, e] = l.slice(2).split(' :: ');
      const [p, ...o] = a.split(' | ');
      if (!e || o.length < 3 || new Set(o).size !== o.length) ruim('questão');
      questoes.push({ id: `${k.id}-q${++nq}`, topico: k.id, p, o, e });
    } else ruim('linha');
  }
// Aulas completas: "## id do assunto", "= título :: texto", "E enunciado :: passo | passo | Resposta", "! cuidado", "~ termos para achar nos PDFs", "@ fonte | link | dia da conferência"
const porId = new Map(trilhas.flatMap((x) => x.topicos).map((x) => [x.id, x]));
for (const arq of fs.readdirSync('conteudo').filter((x) => x.startsWith('aulas-')))
  for (const [i, l] of fs
    .readFileSync('conteudo/' + arq, 'utf8')
    .split('\n')
    .entries()) {
    const ruim = (m) => {
      throw new Error(`${arq}:${i + 1} ${m}: ${l}`);
    };
    const r = l.slice(2).trim();
    if (!l.trim()) continue;
    const g = () => k.guia;
    if (l.startsWith('## ')) {
      k = porId.get(l.slice(3).trim());
      if (!k) ruim('assunto');
      g().passos = [];
      nq = questoes.filter((q) => q.topico === k.id).length;
    } else if (l.startsWith('= ')) {
      const [a, b] = r.split(' :: ');
      if (!b) ruim('passo');
      g().passos.push({ t: a, x: b });
    } else if (l.startsWith('E ')) {
      const [a, b] = r.split(' :: ');
      const ps = b.split(' | ');
      if (ps.length < 3) ruim('exemplo');
      g().exemplo = { p: a, passos: ps };
    } else if (l.startsWith('! ')) g().cuidado = r;
    else if (l.startsWith('~ ')) g().termos = r;
    else if (l.startsWith('@ ')) {
      const [n, link, dia] = r.split(' | ');
      g().fonte = { n, link, dia };
    } else if (l.startsWith('Q ')) {
      const [a, e] = r.split(' :: ');
      const [p, ...o] = a.split(' | ');
      if (!e || o.length !== 4 || new Set(o).size !== 4) ruim('questão');
      questoes.push({ id: `${k.id}-q${++nq}`, topico: k.id, p, o, e });
    } else ruim('linha');
  }
// Matemática básica e Português já tinham exemplo e exercícios: viram passos da mesma aula.
for (const y of porId.values())
  if (y.guia?.exs) {
    const [p, ...ps] = y.guia.ex.split('<br>');
    y.guia.passos = [
      { t: 'A ideia', x: y.guia.ideia },
      { t: 'Para lembrar', x: y.guia.macete },
    ];
    y.guia.exemplo = { p, passos: ps.length ? ps : ['Leia de novo com calma.'] };
  }
for (const y of porId.values())
  if (y.guia && (!y.guia.passos?.length || !y.guia.exemplo)) throw new Error('Sem aula: ' + y.id);
for (const x of trilhas)
  for (const y of x.topicos) if (y.guia && !(y.guia.ideia && y.guia.macete)) throw new Error('Sem guia: ' + y.id);
fs.writeFileSync('web/trilhas.json', JSON.stringify(trilhas, null, 1));
fs.writeFileSync('web/pratica.json', JSON.stringify({ cartoes, questoes }, null, 1));
console.log(
  trilhas.length,
  'matérias,',
  trilhas.reduce((a, x) => a + x.topicos.length, 0),
  'assuntos,',
  cartoes.length,
  'cartões,',
  questoes.length,
  'questões',
);

// Perguntas das aulas da pós: achadas pelo começo do nome da aula.
{
  const pos = {};
  let k;
  for (const [i, l] of fs.readFileSync('conteudo/pos.txt', 'utf8').split('\n').entries()) {
    if (!l.trim() || l.startsWith('//')) continue;
    const r = l.slice(2).trim();
    if (l.startsWith('## ')) {
      k = l.slice(3).trim();
      if (pos[k]) throw new Error('Aula repetida: ' + k);
      pos[k] = { q: [] };
    } else if (l.startsWith('! ')) pos[k].erro = r;
    else if (l.startsWith('~ ')) pos[k].lab = r;
    else {
      const [a, e] = r.split(' :: ');
      const [p, ...o] = a.split(' | ');
      if (!l.startsWith('Q ') || !e || o.length !== 4 || new Set(o).size !== 4)
        throw new Error(`pos.txt:${i + 1}: ${l}`);
      pos[k].q.push({ p, o, e });
    }
  }
  fs.writeFileSync('web/pos.json', JSON.stringify(pos));
  console.log(
    Object.keys(pos).length,
    'aulas da pós,',
    Object.values(pos).reduce((a, x) => a + x.q.length, 0),
    'questões',
  );
}

// Treino das provas da pós: por disciplina, com o número da aula que explica cada questão.
{
  const pv = {};
  let k;
  for (const [i, l] of fs.readFileSync('conteudo/provas.txt', 'utf8').split('\n').entries()) {
    if (!l.trim() || l.startsWith('//')) continue;
    if (l.startsWith('## ')) {
      pv[(k = l.slice(3).trim())] = [];
      continue;
    }
    const [a, e] = l.slice(2).split(' :: ');
    const [n, p, ...o] = a.split(' | ').map((x) => x.trim());
    if (!l.startsWith('Q ') || !+n || !e || o.length !== 4 || new Set(o).size !== 4)
      throw new Error(`provas.txt:${i + 1}: ${l}`);
    const mx = Math.max(...o.slice(1).map((x) => x.length));
    if (o[0].length > mx * 1.3 && o[0].length - mx > 6)
      throw new Error(`provas.txt:${i + 1}: a certa é bem mais longa que as outras e entrega a resposta`);
    pv[k].push({ a: +n, p, o, e });
  }
  const t = Object.values(pv).flat();
  const longa = t.filter((q) => q.o.slice(1).every((x) => x.length < q.o[0].length)).length;
  fs.writeFileSync('web/provas.json', JSON.stringify(pv));
  console.log(
    Object.keys(pv).length,
    'disciplinas,',
    t.length,
    'questões de prova; certa é a mais longa em',
    Math.round((longa / t.length) * 100) + '%',
  );
}

// Focos de estudo prontos: áreas com matérias em aula (@ id) ou em roteiro de assuntos.
{
  const fs_ = [];
  let f;
  for (const [i, l] of fs.readFileSync('conteudo/focos-lista.txt', 'utf8').split('\n').entries()) {
    const ruim = () => {
      throw new Error(`focos-lista.txt:${i + 1}: ${l}`);
    };
    if (!l.trim() || l.startsWith('//')) continue;
    if (l.startsWith('# ')) {
      const [id, nome, busca, noticias, lab] = l.slice(2).split(' | ');
      if (!noticias || fs_.some((x) => x.id === id)) ruim();
      fs_.push((f = { id, nome, busca, noticias, ...(lab && { lab: true }), materias: [] }));
    } else if (l.startsWith('@ ')) {
      const t = trilhas.find((x) => x.id === l.slice(2).trim());
      if (!t) ruim();
      f.materias.push({ trilha: t.id });
    } else {
      const [nome, r] = l.split(/: (.*)/s);
      const topicos = r?.split('; ').map((x) => x.trim());
      if (!topicos || topicos.length < 3 || new Set(topicos).size !== topicos.length) ruim();
      f.materias.push({ nome, topicos });
    }
  }
  if (fs_.some((x) => x.materias.length < 2)) throw new Error('foco com menos de 2 matérias');
  fs.writeFileSync('web/focos.json', JSON.stringify(fs_));
  console.log(fs_.length, 'focos prontos');
}
