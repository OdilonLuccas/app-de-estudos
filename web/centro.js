// Telas do centro de estudos: objetivos, matéria, assunto, prática, simulado, caderno, redação, progresso e busca.
import * as nucleo from './nucleo.js';
export const TIPOS = {
  concurso: 'Concurso',
  enem: 'ENEM ou vestibular',
  escola: 'Ensino médio',
  faculdade: 'Faculdade ou pós',
  livre: 'Outro',
};
export const AREA = {
  concurso: 'Concurso',
  enem: 'Ensino médio e ENEM',
  escola: 'Ensino médio e ENEM',
  faculdade: 'Faculdade e pós',
};
const SUGESTAO = {
  concurso: [
    'Ler o edital inteiro',
    'Fazer a inscrição e pagar a taxa',
    'Fazer uma prova antiga da mesma banca',
    'Conferir o local de prova',
    'Separar documento e caneta',
  ],
  enem: ['Fazer a inscrição', 'Fazer uma prova antiga', 'Escrever uma redação por semana', 'Conferir o local de prova'],
  escola: ['Anotar as datas das provas', 'Separar os trabalhos do bimestre'],
  faculdade: [
    'Anotar as datas das provas',
    'Escolher o tema do trabalho final',
    'Conferir as regras de formatação',
    'Verificar as horas complementares',
  ],
  livre: ['Escolher o primeiro material'],
};
const COMPETENCIAS = [
  'Escrita formal da língua',
  'Entender o tema e usar repertório',
  'Organizar os argumentos',
  'Ligar bem as partes do texto',
  'Proposta de intervenção completa',
];
const CRITERIOS = {
  concurso: [
    'Respondi exatamente o que foi pedido',
    'A tese está na introdução',
    'Cada parágrafo tem uma ideia só',
    'Usei exemplo, dado ou lei',
    'Revisei vírgulas, crase e concordância',
  ],
  faculdade: [
    'A pergunta ou o problema está claro',
    'Dei crédito a todos os autores',
    'O texto segue uma ordem lógica',
    'A conclusão responde ao problema',
    'Conferi as regras de formatação',
  ],
};
const TIPOS_DE_REDACAO = { enem: 'ENEM', concurso: 'Concurso', faculdade: 'Faculdade' };
const TEMAS = {
  enem: [
    'Desafios para a inclusão digital de idosos no Brasil',
    'Caminhos para combater a evasão escolar no Brasil',
    'Os efeitos do uso excessivo de telas na infância',
    'A importância da doação de sangue no Brasil',
    'Desafios da mobilidade nas grandes cidades',
    'O combate à desinformação nas redes sociais',
    'Acesso à saúde mental no Brasil',
    'O desperdício de alimentos no Brasil',
  ],
  concurso: [
    'Proteção de dados pessoais no serviço público',
    'Ética e transparência na administração pública',
    'O papel da tecnologia na melhoria do atendimento ao cidadão',
    'Segurança da informação: responsabilidade de todos',
    'Os princípios do SUS e a redução das desigualdades',
    'Inteligência artificial no serviço público: ganhos e riscos',
  ],
  faculdade: [
    'Resuma um texto da semana e diga se concorda com o autor',
    'Compare duas teorias estudadas na disciplina',
    'Descreva um problema real da sua área e proponha uma solução',
    'Escreva a introdução do seu trabalho final',
  ],
};
export function centro(ctx) {
  const {
    escapar,
    dataBr,
    horasMinutos,
    chips,
    linhaDeLista,
    barra,
    campo,
    novoId,
    irPara,
    avisar,
    mudou,
    salvar,
    desenhar,
    trilhas,
    guia,
    diasCurtos,
    tirar,
    temPc,
    telasDeAula,
  } = ctx;
  let simulado = null;
  let opcoesDoSimulado = null;
  let edital = '';
  let importacao = { alvo: '', texto: '', assunto: '', n: 5, volta: 'praticar:criar' };
  let questoesLidas = null;
  let tempoDaRedacao = null;
  let busca = '';
  let esperaParaGravar;
  const hoje = () => nucleo.iso();
  const materiaPorId = (i) => ctx.perfil.materias.find((m) => m.id === i);
  const acha = (k, i) => ctx.perfil[k].find((x) => x.id === i);
  const confirma = (k) => {
    if (ctx.certeza !== k) {
      ctx.certeza = k;
      desenhar();
      return false;
    }
    ctx.certeza = '';
    return true;
  };
  const volta = (v, t = 'Voltar') => `<div><button class="volta" data-f="ir" data-x="${v}">← ${t}</button></div>`;
  const perdido = (v) => `${volta(v)}<h1>Isto não existe mais</h1><p>Pode ter sido apagado em outro aparelho.</p>`;
  const falta = (d) => {
    const n = nucleo.entre(hoje(), d);
    return n < 0 ? 'venceu' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `${n} dias`;
  };
  const abas = (v, l, at) =>
    `<div class="abas" role="group" aria-label="Partes desta tela">${l.map(([k, t]) => `<button data-f="ir" data-x="${v}:${k}" ${k === at ? 'aria-current="true"' : ''}>${t}</button>`).join('')}</div>`;
  const marcado = (o) => {
    o.em = Date.now();
    return o;
  };
  const logo = () => {
    clearTimeout(esperaParaGravar);
    esperaParaGravar = setTimeout(salvar, 800);
  };
  const opcoes = (l, at) =>
    l
      .map(([v, t]) => `<option value="${escapar(v)}" ${v === (at || '') ? 'selected' : ''}>${escapar(t)}</option>`)
      .join('');
  const selMat = (c, at, k = 'data-c') =>
    `<select ${k}="${c}">${opcoes([['', 'Nenhuma'], ...ctx.perfil.materias.map((m) => [m.id, m.nome])], at)}</select>`;
  const copiar = async (t, ok) => {
    try {
      await navigator.clipboard.writeText(t);
      avisar(ok);
    } catch {
      avisar('Não consegui copiar sozinho. Selecione o texto e copie.');
    }
  };
  const topicosDe = (m) => [...(m.topicos || []).map((t) => t.id), m.id];
  const tarefa = (t) =>
    `<div class="top1 ${t.feito ? 'ok' : ''}"><input type="checkbox" id="tf-${t.id}" data-c="tf:${t.id}" ${t.feito ? 'checked' : ''}><label for="tf-${t.id}">${escapar(t.nome)}</label><small class="${t.data && !t.feito && t.data < hoje() ? 'perigo' : ''}">${t.data ? (t.feito ? dataBr(t.data) : `${dataBr(t.data)}, ${falta(t.data)}`) : ''}</small><button data-f="tirartarefa" data-x="${t.id}" aria-label="Tirar ${escapar(t.nome)}">${ctx.certeza === t.id ? 'Confirmar' : 'Tirar'}</button></div>`;
  const novaTarefa = (dono, exemplo) =>
    `<div class="fields"><label class="larga">Nova tarefa<input id="tf-nome" maxlength="120" placeholder="${exemplo}"></label><label>Entrega<input type="date" id="tf-data"></label><button class="alt" data-f="maistarefa" data-x="${dono}">Adicionar tarefa</button></div>`;
  const blocoNotas = (l) =>
    l
      .map(
        (n) =>
          `<button class="linha" data-f="ir" data-x="nota:${n.id}"><b>${escapar(n.titulo || 'Sem título')}</b><small>${escapar((n.texto || '').slice(0, 110)) || 'Vazia'}</small></button>`,
      )
      .join('');
  const cartaoMateria = (m) => {
    const a = nucleo.andamento(m);
    const r = nucleo.ritmo(m, hoje());
    const p = nucleo.proximo(m);
    return `<article class="cx"><button class="tit" data-f="ir" data-x="materia:${m.id}">${escapar(m.nome)}${m.ativa ? '' : ' (em pausa)'}</button><small>${a.total ? `${a.feitos} de ${a.total} ${m.tipo === 'aulas' ? 'aulas' : 'assuntos'}` : 'Ainda sem assuntos'}${r ? (r.semana ? `. ${r.semana} por semana até ${dataBr(m.prazo)}` : '. O prazo já passou') : ''}</small>${barra(a.pct)}<div class="pe"><small>${p ? 'Próximo: ' + escapar(p.nome) : a.total ? 'Tudo concluído' : 'Abra para adicionar'}</small>${p && m.ativa ? `<button class="alt" data-f="estudarmateria" data-x="${m.id}">Estudar</button>` : ''}</div></article>`;
  };
  // simulado em andamento
  const chaveSim = () => 'sim-' + ctx.perfil.id;
  const guardaSim = () =>
    simulado ? localStorage.setItem(chaveSim(), JSON.stringify(simulado)) : localStorage.removeItem(chaveSim());
  const relS = () => {
    const s = simulado.lim ? Math.max(0, simulado.lim - simulado.seg) : simulado.seg;
    const h = Math.floor(s / 3600);
    const p = (n) => String(Math.floor(n)).padStart(2, '0');
    return `${h ? h + ':' : ''}${p((s % 3600) / 60)}:${p(s % 60)}`;
  };
  const gruposSim = () => {
    const q = ctx.base().questoes;
    const n = (t) => q.filter((x) => t.includes(x.topico)).length;
    const meus = ctx.perfil.materias.map((m) => ({ id: m.id, nome: m.nome, topicos: topicosDe(m), meu: true }));
    const tem = new Set(meus.flatMap((g) => g.topicos));
    return [
      ...meus,
      ...trilhas
        .filter((t) => !t.topicos.some((x) => tem.has(x.id)))
        .map((t) => ({
          id: 'tri-' + t.id,
          nome: t.nome,
          area: t.area,
          topicos: t.topicos.map((x) => x.id),
        })),
    ]
      .map((g) => ({ ...g, n: n(g.topicos) }))
      .filter((g) => g.n);
  };

  const pedacos = {
    revisar() {
      const h = hoje();
      const b = ctx.base();
      const dv = nucleo.devidos(ctx.perfil, h, b);
      const n = Math.min(10, dv.length);
      const prox = nucleo
        .baralho(ctx.perfil, b)
        .map((c) => ctx.perfil.revisao[c.id]?.prox || c.desde)
        .filter((d) => d > h)
        .sort()[0];
      return `<section class="now baixo"><div><h2>${dv.length ? `${dv.length} ${dv.length > 1 ? 'itens prontos' : 'item pronto'} para rever` : 'Nada para rever hoje'}</h2>${dv.length ? `<p>Tente lembrar antes de ver a resposta. O que ficar para depois não vira dívida.</p><div class="row"><button class="go" data-f="revisar" data-x="${n}">Revisar ${n}</button>${n > 7 ? '<button class="alt" data-f="revisar" data-x="5">Só 5</button>' : ''}</div>` : `<p>${prox ? `A próxima revisão é em ${dataBr(prox)}.` : 'Quando você estudar um assunto, os cartões dele aparecem aqui no dia seguinte.'}</p>`}</div></section>`;
    },
    questoes() {
      const b = ctx.base();
      const h = {};
      for (const [, q, ok] of ctx.perfil.treinos) h[q] = ok;
      const cont = {};
      for (const q of b.questoes) {
        const c = (cont[q.topico] ||= { n: 0, v: 0 });
        c.n++;
        if (q.id in h) c.v++;
      }
      const vistos = ctx.perfil.materias
        .flatMap((m) => m.topicos || [])
        .filter((t) => (t.feito || t.visto) && cont[t.id])
        .map((t) => t.id);
      const gs = gruposSim();
      const nomes = new Map(
        [...trilhas.flatMap((t) => t.topicos), ...ctx.perfil.materias.flatMap((m) => m.topicos || [])].map((t) => [
          t.id,
          t.nome,
        ]),
      );
      const det = (g) =>
        `<details data-id="q-${g.id}" ${ctx.abertos.has('q-' + g.id) ? 'open' : ''}><summary><h3>${escapar(g.nome)}</h3><span>${g.n} questões</span></summary><div class="stackd"><div class="row"><button class="go" data-f="praticar" data-x="${g.topicos.join(',')}:10">10 misturadas</button></div><div>${g.topicos
          .filter((t) => cont[t])
          .map(
            (t) =>
              `<div class="li"><div>${escapar(nomes.get(t) || 'Minhas questões')}<br><small>${cont[t].v} de ${cont[t].n} já respondidas</small></div><button class="alt" data-f="praticar" data-x="${t}">Praticar</button></div>`,
          )
          .join('')}</div></div></details>`;
      const fora = gs.filter((g) => !g.meu);
      return `${vistos.length ? `<div class="row"><button class="go" data-f="praticar" data-x="${vistos.join(',')}:10">10 do que já estudei</button></div>` : ''}<section class="stackd"><h2>Das suas matérias</h2><div>${
        gs
          .filter((g) => g.meu)
          .map(det)
          .join('') ||
        '<p>Suas matérias ainda não têm questões. Crie as suas na aba Criar, ou use as prontas abaixo.</p>'
      }</div></section>${fora.length ? `<section class="stackd"><h2>Outras prontas no app</h2><div>${fora.map(det).join('')}</div></section>` : ''}`;
    },
    simulado() {
      const gs = gruposSim();
      opcoesDoSimulado ||= { g: gs.filter((g) => g.meu).map((g) => g.id), n: 20, t: 2 };
      const esc_ = gs.filter((g) => opcoesDoSimulado.g.includes(g.id));
      const tot = esc_.reduce((a, g) => a + g.n, 0);
      const n = Math.min(opcoesDoSimulado.n, tot);
      const l = [...ctx.perfil.simulados].sort((a, b) => b.dia.localeCompare(a.dia) || b.em - a.em);
      return `${
        simulado
          ? `<section class="now baixo"><div><h2>Você tem um simulado em andamento</h2><p>${simulado.resp.filter((x) => x != null).length} de ${simulado.itens.length} respondidas.</p><div class="row"><button class="go" data-f="ir" data-x="prova">Continuar</button><button class="alt" data-f="largarprova">${ctx.certeza === 'largar' ? 'Toque de novo para descartar' : 'Descartar'}</button></div></div></section>`
          : `<section class="stackd"><h2>Montar um simulado</h2><p>Sem ver as respostas até o fim, como na prova.</p><div class="row"><span>Matérias</span>${[...new Set(gs.filter((g) => !g.meu).map((g) => g.area))].map((a) => `<button class="mini" data-f="simarea" data-x="${escapar(a)}">Marcar ${escapar(a)}</button>`).join('')}<button class="mini" data-f="simlimpar">Limpar</button></div>${chips(
              'simmat',
              gs.map((g) => [g.id, `${g.nome} (${g.n})`]),
              opcoesDoSimulado.g,
            )}<div class="row"><span>Questões</span>${chips(
              'simn',
              [10, 20, 30, 50, 80].map((x) => [x, x]),
              opcoesDoSimulado.n,
            )}</div><div class="row"><span>Tempo</span>${chips(
              'simt',
              [
                [0, 'Sem limite'],
                [2, '2 min por questão'],
                [3, '3 min por questão'],
              ],
              opcoesDoSimulado.t,
            )}</div><div class="row"><button class="go" data-f="comecarprova" ${n ? '' : 'disabled'}>Começar</button><small>${n ? `${n} questões${opcoesDoSimulado.t ? `, ${horasMinutos(n * opcoesDoSimulado.t)}` : ''}${n < opcoesDoSimulado.n ? '. É tudo que há nessas matérias' : ''}` : 'Marque pelo menos uma matéria.'}</small></div></section>`
      }
<section class="stackd"><h2>Resultados</h2><div>${
        l
          .map((s) => {
            const t = nucleo.totalSimulado(s);
            return `<button class="linha dupla" data-f="ir" data-x="resultado:${s.id}"><span><b>${escapar(s.nome)}</b><small>${dataBr(s.dia)}, ${t.ok} de ${t.n} certas${s.min ? `, ${horasMinutos(s.min)}` : ''}</small></span><b>${t.pct}%</b></button>`;
          })
          .join('') || '<p>Seus simulados aparecem aqui.</p>'
      }</div></section>
<details data-id="fora" ${ctx.abertos.has('fora') ? 'open' : ''}><summary><h3>Anotar uma prova feita fora do app</h3><span>Abrir</span></summary><div class="stackd"><div class="fields"><label class="larga">Nome da prova<input id="pf-nome" maxlength="80"></label><label>Dia<input type="date" id="pf-dia" value="${hoje()}"></label></div><label>Acertos por matéria, um por linha<textarea id="pf-partes" rows="4" placeholder="Português: 8/10&#10;Informática: 12/20"></textarea></label><div><button class="alt" data-f="provafora">Guardar resultado</button></div></div></details>`;
    },
    erros() {
      const h = hoje();
      const er = nucleo.caderno(ctx.perfil, ctx.base());
      const dv = er.filter((q) => q.erro.prox <= h);
      return `${er.length ? `<p>Cada questão sai daqui depois de 2 acertos em dias diferentes. Escrever por que errou ajuda a não repetir.</p>${dv.length ? `<div><button class="go" data-f="refazer">Refazer ${Math.min(10, dv.length)} de hoje</button></div>` : ''}<div>${er.map((q) => `<details data-id="e-${q.id}" ${ctx.abertos.has('e-' + q.id) ? 'open' : ''}><summary><h3>${escapar(q.p)}</h3><span>${q.erro.seguidas ? 'Falta 1 acerto' : 'Rever ' + (q.erro.prox <= h ? 'hoje' : dataBr(q.erro.prox))}</span></summary><div class="stackd">${q.texto ? `<p>${escapar(q.texto)}</p>` : ''}<p><b>${escapar(q.o[0])}</b>. ${escapar(q.e)}</p><label>Por que errei?<input data-c="nota:${q.id}" maxlength="200" value="${escapar(q.erro.nota)}"></label></div></details>`).join('')}</div>` : '<h2>Nenhum erro para rever</h2><p>O que você errar nas questões e nos simulados vem para cá sozinho.</p>'}`;
    },
    criar() {
      const alvos = [
        ['', 'Sem matéria'],
        ...ctx.perfil.materias.flatMap((m) => [
          [m.id, m.nome],
          ...(m.topicos || []).map((t) => [t.id, `${m.nome}: ${t.nome}`]),
        ]),
      ];
      return `<section class="now baixo"><div><h2>Questões do seu material, com ajuda de uma IA</h2><p>O app monta o pedido. Você cola em qualquer IA, traz a resposta e confere antes de guardar.</p><div><button class="go" data-f="abririmportar" data-x="">Criar com IA</button></div></div></section>
<div class="two igual"><section><h2>Novo cartão</h2><label>Pergunta<input id="c-p" maxlength="300"></label><label>Resposta<textarea id="c-r" rows="2" maxlength="1000"></textarea></label><label>Assunto<select id="c-t">${opcoes(alvos)}</select></label><div><button class="alt" data-f="maiscartao">Criar cartão</button></div></section>
<section><h2>Nova questão</h2><label>Pergunta<textarea id="qn-p" rows="2" maxlength="2000"></textarea></label><label>Resposta certa<input id="qn-c" maxlength="400"></label><label>Respostas erradas, uma por linha<textarea id="qn-e" rows="3"></textarea></label><label>Explicação<input id="qn-x" maxlength="1000"></label><label>Assunto<select id="qn-t">${opcoes(alvos.slice(1))}</select></label><div><button class="alt" data-f="maisquestao">Criar questão</button></div></section></div>
<details data-id="mc" ${ctx.abertos.has('mc') ? 'open' : ''}><summary><h3>Meus cartões</h3><span>${ctx.perfil.cartoes.length}</span></summary><div>${ctx.perfil.cartoes.map((c) => linhaDeLista(escapar(c.p), escapar(c.r), `<button class="${ctx.certeza === c.id ? 'perigo' : ''}" data-f="tirarcartao" data-x="${c.id}">${ctx.certeza === c.id ? 'Confirmar' : 'Tirar'}</button>`)).join('') || '<p>Nenhum ainda.</p>'}</div></details>
<details data-id="mq" ${ctx.abertos.has('mq') ? 'open' : ''}><summary><h3>Minhas questões</h3><span>${ctx.perfil.questoes.length}</span></summary><div>${ctx.perfil.questoes.map((c) => linhaDeLista(escapar(c.p), escapar(c.o[0]), `<button class="${ctx.certeza === c.id ? 'perigo' : ''}" data-f="tirarquestao" data-x="${c.id}">${ctx.certeza === c.id ? 'Confirmar' : 'Tirar'}</button>`)).join('') || '<p>Nenhuma ainda.</p>'}</div></details>`;
    },
  };
  const telas = {
    praticar: (a = 'revisar') =>
      `<h1>Praticar</h1>${abas(
        'praticar',
        [
          ['revisar', 'Revisar'],
          ['questoes', 'Questões'],
          ['simulado', 'Simulado'],
          ['erros', 'Erros'],
          ['criar', 'Criar'],
        ],
        a,
      )}${(pedacos[a] || pedacos.revisar)()}`,
    importar() {
      const alvos = [
        ['', 'Escolha'],
        ...ctx.perfil.materias.flatMap((m) => [
          [m.id, m.nome],
          ...(m.topicos || []).map((t) => [t.id, `${m.nome}: ${t.nome}`]),
        ]),
      ];
      return `${volta(importacao.volta)}<h1>Criar questões com IA</h1>
<section class="stackd passo"><h2>1. Diga o assunto</h2><div class="fields"><label class="larga">Assunto<input id="ia-a" data-g="ia:assunto" maxlength="160" value="${escapar(importacao.assunto)}"></label><label class="larga">Guardar em<select id="ia-t" data-c="ia:alvo">${opcoes(alvos, importacao.alvo)}</select></label></div><div class="row"><span>Quantidade</span>${chips(
        'ian',
        [5, 10, 15].map((x) => [x, x]),
        importacao.n,
      )}</div><label>Texto da aula ou do livro (opcional, deixa as questões mais fiéis)<textarea rows="5" data-g="ia:texto">${escapar(importacao.texto)}</textarea></label><small>O texto que você colar em uma IA sai do seu computador. Não coloque dados pessoais.</small></section>
<section class="stackd passo"><h2>2. Copie o pedido e cole em uma IA</h2><div><button class="go" data-f="copiarpedido">Copiar pedido</button></div></section>
<section class="stackd passo"><h2>3. Cole aqui a resposta dela</h2><textarea rows="5" id="ia-r" aria-label="Resposta da IA"></textarea><div><button class="alt" data-f="lerresposta">Conferir</button></div></section>
${questoesLidas ? `<section class="stackd passo"><h2>4. Confira antes de guardar</h2><p>IA também erra. Desmarque o que estiver errado ou estranho.${questoesLidas.ruins ? ` ${questoesLidas.ruins} vieram incompletas e ficaram de fora.` : ''}</p><div>${questoesLidas.questoes.map((q, i) => `<div class="top1 alto"><input type="checkbox" id="iq${i}" class="ia-q" value="${i}" checked><label for="iq${i}"><b>${escapar(q.p)}</b><br>Certa: ${escapar(q.o[0])}<br><small>${escapar(q.e)}</small></label></div>`).join('')}${questoesLidas.cartoes.map((q, i) => `<div class="top1 alto"><input type="checkbox" id="ic${i}" class="ia-c" value="${i}" checked><label for="ic${i}"><b>${escapar(q.p)}</b><br><small>${escapar(q.r)}</small></label></div>`).join('')}</div><div><button class="go" data-f="guardaria">Guardar os marcados</button></div></section>` : ''}`;
    },
    prova() {
      if (!simulado) return `${volta('praticar:simulado')}<h1>Nenhum simulado em andamento</h1>`;
      const it = simulado.itens[simulado.i];
      const q = ctx.base().questoes.find((x) => x.id === it.id);
      const r = simulado.resp[simulado.i];
      const f = simulado.resp.filter((x) => x != null).length;
      return `<div class="row entre"><div><b>${simulado.i + 1} de ${simulado.itens.length}</b> <small>${escapar(it.grupo)}</small></div><span class="tempo" id="ts" ${simulado.lim ? 'aria-label="Tempo que falta"' : ''}>${relS()}</span></div>${barra((f / simulado.itens.length) * 100)}${q ? `${q.texto ? `<p class="guia">${escapar(q.texto)}</p>` : ''}<h2 class="perg">${escapar(q.p)}</h2><div class="stackd">${it.ordem.map((k, j) => `<button class="op ${r === k ? 'sel' : ''}" aria-pressed="${r === k}" data-f="marcarprova" data-x="${k}"><b>${'ABCDE'[j]}</b> ${escapar(q.o[k])}</button>`).join('')}</div>` : '<p>Esta questão foi apagada. Pode seguir.</p>'}
<div class="row"><button class="alt" data-f="irprova" data-x="${simulado.i - 1}" ${simulado.i ? '' : 'disabled'}>Anterior</button>${simulado.i + 1 < simulado.itens.length ? `<button class="go" data-f="irprova" data-x="${simulado.i + 1}">Próxima</button>` : ''}<button class="${simulado.i + 1 < simulado.itens.length ? 'alt' : 'go'}" data-f="entregar">${ctx.certeza === 'entregar' ? (f < simulado.itens.length ? `Faltam ${simulado.itens.length - f}. Entregar mesmo assim?` : 'Confirmar entrega') : 'Entregar'}</button><button data-f="ir" data-x="praticar:simulado">Continuar depois</button></div>
<div class="mapa" role="group" aria-label="Ir para a questão">${simulado.resp.map((x, i) => `<button data-f="irprova" data-x="${i}" class="${x == null ? '' : 'feita'}" ${i === simulado.i ? 'aria-current="true"' : ''} aria-label="Questão ${i + 1}${x == null ? ', em branco' : ', respondida'}">${i + 1}</button>`).join('')}</div>`;
    },
    resultado(i) {
      const s = acha('simulados', i);
      if (!s) return perdido('praticar:simulado');
      const t = nucleo.totalSimulado(s);
      const b = new Map(ctx.base().questoes.map((q) => [q.id, q]));
      const er = (s.itens || []).filter(([q, r]) => r !== 0 && b.has(q));
      return `${volta('praticar:simulado', 'Simulados')}<h1>${t.ok} de ${t.n} certas, ${t.pct}%</h1><p>${escapar(s.nome)}, ${dataBr(s.dia)}${s.min ? `, em ${horasMinutos(s.min)}` : ''}</p>${s.diag ? ((l) => `<section class="now baixo"><div><h2>${l.length ? `Você já sabe ${l.length} ${l.length > 1 ? 'assuntos' : 'assunto'}` : 'Agora você sabe por onde começar'}</h2><p>${l.length ? 'Acertou as 2 questões de cada um. Marque como estudados para o plano pular direto para o que falta.' : 'O plano começa pelo primeiro assunto, do zero e com calma.'}</p>${l.length ? `<div><button class="go" data-f="marcarsabidos" data-x="${l.join(',')}">Marcar como já estudados</button></div>` : ''}</div></section>`)(telasDeAula.sabidos(s)) : ''}<section class="stackd"><h2>${s.diag ? 'Por assunto' : 'Por matéria'}</h2><div>${[
        ...s.partes,
      ]
        .sort((x, y) => x.ok / x.n - y.ok / y.n)
        .map(
          (x) =>
            `<div class="li"><h3>${escapar(x.nome)}</h3><span>${x.ok} de ${x.n}</span>${barra((x.ok / x.n) * 100)}</div>`,
        )
        .join('')}</div></section>${
        er.length
          ? `<section class="stackd"><h2>O que rever</h2><p>As erradas já foram para o caderno de erros.</p><div>${er
              .map(([q, r]) => {
                const x = b.get(q);
                return `<details data-id="r-${q}" ${ctx.abertos.has('r-' + q) ? 'open' : ''}><summary><h3>${escapar(x.p)}</h3><span>${r == null ? 'Em branco' : 'Errada'}</span></summary><div class="stackd">${r != null ? `<p>Você marcou: ${escapar(x.o[r])}</p>` : ''}<p>Certa: <b>${escapar(x.o[0])}</b>. ${escapar(x.e)}</p></div></details>`;
              })
              .join('')}</div></section>`
          : ''
      }<div class="row"><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button><button class="perigo" data-f="tirarsimulado" data-x="${s.id}">${ctx.certeza === s.id ? 'Toque de novo para apagar' : 'Apagar resultado'}</button></div>`;
    },

    materias() {
      const gs = [
        ...ctx.perfil.planos.map((p) => [p.nome, ctx.perfil.materias.filter((m) => m.plano === p.id), p.id]),
        ...[...new Set(ctx.perfil.materias.filter((m) => !acha('planos', m.plano)).map((m) => m.grupo))].map((g) => [
          g,
          ctx.perfil.materias.filter((m) => m.grupo === g && !acha('planos', m.plano)),
        ]),
      ].filter((g) => g[1].length);
      return `<div class="row entre"><h1>Matérias</h1><button class="go" data-f="ir" data-x="adicionar">Adicionar matéria</button></div>${gs.map(([g, l, p]) => `<section class="stackd"><div class="row entre"><h2>${escapar(g)}</h2>${p ? `<button class="mini" data-f="ir" data-x="objetivo:${p}">Ver objetivo</button>` : ''}</div><div class="grade">${l.map(cartaoMateria).join('')}</div></section>`).join('') || '<p>Nenhuma matéria ainda. Escolha uma pronta ou crie a sua.</p>'}`;
    },
    adicionar(p = '') {
      const tem = new Set(ctx.perfil.materias.flatMap((m) => (m.topicos || []).map((t) => t.id)));
      const fora = trilhas.filter((t) => !t.topicos.some((x) => tem.has(x.id)));
      const q = ctx.base().questoes;
      const pl = acha('planos', p);
      return `${volta(pl ? 'objetivo:' + p : 'materias')}<h1>Adicionar matéria</h1>${pl ? `<p>Vai entrar em ${escapar(pl.nome)}.</p>` : ''}${[
        ...new Set(fora.map((t) => t.area)),
      ]
        .map(
          (a) =>
            `<section class="stackd"><h2>${escapar(a)}</h2><div class="grade">${fora
              .filter((t) => t.area === a)
              .map(
                (t) =>
                  `<article class="cx"><h3>${escapar(t.nome)}</h3><small>${t.topicos.length} assuntos e ${q.filter((x) => t.topicos.some((y) => y.id === x.topico)).length} questões</small><div class="pe"><span></span><button class="alt" data-f="trilha" data-x="${t.id}:${p}" aria-label="Adicionar ${escapar(t.nome)}">Adicionar</button></div></article>`,
              )
              .join('')}</div></section>`,
        )
        .join('')}
<section class="stackd"><h2>Criar a minha</h2><div class="fields"><label class="larga">Nome<input id="nm-nome" maxlength="80"></label><label class="larga">Assuntos, um por linha<textarea id="nm-ass" rows="3"></textarea></label><label>Ou total de aulas<input type="number" id="nm-tot" min="1" max="5000"></label></div><div><button class="go" data-f="maismateria" data-x="${p}">Criar matéria</button></div></section>`;
    },
    materia(i) {
      const m = materiaPorId(i);
      if (!m) return perdido('materias');
      const a = nucleo.andamento(m);
      const r = nucleo.ritmo(m, hoje());
      const p = nucleo.proximo(m);
      const c = `m:${m.id}:`;
      const pl = acha('planos', m.plano);
      const fac = ['faculdade', 'escola'].includes(pl?.tipo) || m.notas?.length;
      const x = nucleo.notas(m);
      const n1 = (v) => v.toFixed(1).replace('.', ',');
      const qs = ctx.base().questoes.filter((q) => topicosDe(m).includes(q.topico)).length;
      const tn = ctx.perfil.notas.filter((n) => n.materia === m.id);
      const tf = ctx.perfil.tarefas.filter((t) => t.materia === m.id);
      return `${volta('materias', 'Matérias')}<div class="stackd"><h1>${escapar(m.nome)}</h1><p>${a.total ? `${a.feitos} de ${a.total} ${m.tipo === 'aulas' ? 'aulas' : 'assuntos'}` : 'Ainda sem assuntos'}${pl ? `, em ${escapar(pl.nome)}` : ''}${r?.semana ? `. Para terminar até ${dataBr(m.prazo)}, são ${r.semana} por semana` : ''}</p>${barra(a.pct)}<div class="row">${p ? `<button class="go" data-f="estudarmateria" data-x="${m.id}">Estudar: ${escapar(p.nome)}</button>` : ''}${qs ? `<button class="alt" data-f="praticar" data-x="${topicosDe(m).join(',')}:10">Praticar questões</button>` : ''}<button class="alt" data-f="novanota" data-x="${m.id}">Nova anotação</button>${m.pasta && temPc ? `<button class="alt" data-f="ir" data-x="provas:${m.id}">Provas</button><button class="alt" data-f="ir" data-x="biblioteca">Abrir os materiais</button>` : ''}</div></div>
${m.tipo === 'aulas' ? `<section class="stackd"><h2>Aulas</h2><div class="fields">${campo('Aulas feitas', c + 'feitas', 'number', m.feitas, `min="0" max="${m.total}"`)}${campo('Total', c + 'total', 'number', m.total, 'min="1" max="5000"')}</div></section>` : `${telasDeAula.mapa([m])}<section class="stackd"><h2>Assuntos</h2><div>${m.topicos.map((t) => `<div class="top1 ${t.feito ? 'ok' : ''}"><input type="checkbox" id="k-${t.id}" data-c="t:${m.id}:${t.id}" ${t.feito ? 'checked' : ''} aria-label="Já estudei ${escapar(t.nome)}"><button class="nome" data-f="ir" data-x="topico:${m.id}:${t.id}">${escapar(t.nome)}</button>${telasDeAula.selo(t.id)}</div>`).join('') || '<p>Adicione o primeiro assunto.</p>'}</div><div class="fields"><label class="larga">Novos assuntos, um por linha<textarea rows="2" id="na-${m.id}"></textarea></label><button class="alt" data-f="maistopicos" data-x="${m.id}">Adicionar assuntos</button>${ctx.temRede ? `<button class="alt" data-f="mtroteiro" data-x="${m.id}">Procurar assuntos na internet</button>` : ''}</div></section>`}
${fac ? `<section class="stackd"><h2>Notas e faltas</h2>${x.media != null ? `<p>Média até agora: <b>${n1(x.media)}</b>. ${x.precisa != null ? (x.precisa > 10 ? `Para chegar a ${n1(x.alvo)}, só com ponto extra ou recuperação.` : x.precisa === 0 ? `Você já garantiu ${n1(x.alvo)}.` : `Para chegar a ${n1(x.alvo)}, precisa de ${n1(Math.ceil(x.precisa * 10 - 1e-9) / 10)} no que falta.`) : ''}</p>` : '<p>Coloque as avaliações com o peso de cada uma. Deixe a nota vazia enquanto não sair.</p>'}<div>${(m.notas || []).map((n, k) => `<div class="fields nota">${campo('Avaliação', `g:${m.id}:${k}:nome`, 'text', n.nome, 'maxlength="60"')}${campo('Peso', `g:${m.id}:${k}:peso`, 'number', n.peso, 'min="0.1" max="100" step="any"')}${campo('Nota, de 0 a 10', `g:${m.id}:${k}:nota`, 'number', n.nota ?? '', 'min="0" max="10" step="any"')}<button data-f="tirarnotafac" data-x="${m.id}:${k}">Tirar</button></div>`).join('')}</div><div class="fields"><button class="alt" data-f="maisnotafac" data-x="${m.id}">Adicionar avaliação</button>${campo('Média para passar', c + 'media', 'number', m.media ?? 7, 'min="0" max="10" step="any"')}${campo('Faltas', c + 'faltas', 'number', m.faltas || 0, 'min="0"')}${campo('Limite de faltas', c + 'maxfaltas', 'number', m.maxfaltas || '', 'min="0"')}</div>${m.maxfaltas ? `<p class="${(m.faltas || 0) >= m.maxfaltas ? 'perigo' : ''}">${(m.faltas || 0) > m.maxfaltas ? 'Você passou do limite de faltas. Fale com a secretaria.' : `Ainda pode faltar ${m.maxfaltas - (m.faltas || 0)}.`}</p>` : ''}</section>` : ''}
<div class="two igual"><section><h2>Tarefas</h2><div>${tf.map(tarefa).join('') || '<p>Nenhuma tarefa.</p>'}</div>${novaTarefa('m:' + m.id, 'Ex.: entregar a lista')}</section><section><h2>Anotações</h2><div>${blocoNotas(tn) || '<p>Nenhuma anotação.</p>'}</div></section></div>
<details data-id="aj-${m.id}" ${ctx.abertos.has('aj-' + m.id) ? 'open' : ''}><summary><h3>Ajustes da matéria</h3><span>Abrir</span></summary><div class="stackd"><div class="fields">${campo('Nome', c + 'nome', 'text', m.nome, 'maxlength="80"')}${campo('Terminar até', c + 'prazo', 'date', m.prazo || '')}<label>Objetivo<select data-c="${c}plano">${opcoes([['', 'Nenhum'], ...ctx.perfil.planos.map((o) => [o.id, o.nome])], m.plano)}</select></label></div><div class="row"><span>Prioridade</span>${chips(
        'peso:' + m.id,
        [
          [1, 'Normal'],
          [2, 'Alta'],
        ],
        m.peso,
      )}</div><div class="row"><button class="alt" data-f="pausar" data-x="${m.id}">${m.ativa ? 'Deixar em pausa' : 'Voltar a estudar'}</button><button class="perigo" data-f="apagarmateria" data-x="${m.id}">${ctx.certeza === m.id ? 'Toque de novo para tirar' : 'Tirar matéria'}</button></div></div></details>`;
    },
    topico(a, b) {
      const m = materiaPorId(a);
      const t = m?.topicos?.find((x) => x.id === b);
      if (!t) return perdido('materias');
      const g = telasDeAula.guiaDe(b);
      const bs = ctx.base();
      const q = bs.questoes.filter((x) => x.topico === b).length;
      const cs = [...bs.cartoes, ...ctx.perfil.cartoes].filter((c) => c.topico === b);
      const ns = ctx.perfil.notas.filter((n) => n.topico === b);
      const k = m.topicos.indexOf(t);
      const px = m.topicos[k + 1];
      return `${volta('materia:' + a, escapar(m.nome))}<div class="stackd"><h1>${escapar(t.nome)}</h1><div>${telasDeAula.selo(b)}</div><div class="row"><button class="go" data-f="abrirtopico" data-x="${a}:${b}">${telasDeAula.temAula(b) ? 'Começar aula guiada' : `Estudar ${ctx.perfil.bloco} min`}</button>${{ 'ti-1': 1, 'ti-2': 1 }[b] ? `<button class="alt" data-f="lab" data-x="${b === 'ti-1' ? 'viagem:site' : 'chamados'}">Praticar no Laboratório</button>` : ''}${q ? `<button class="alt" data-f="praticar" data-x="${b}">Praticar 5 questões</button>` : ''}<button class="alt" data-f="novanota" data-x="${a}:${b}">Nova anotação</button><button class="alt" data-f="abririmportar" data-x="${b}">Criar questões com IA</button>${ctx.temRede ? `<button class="alt" data-f="mtabrir" data-x="${a}:${b}">${telasDeAula.temAula(b) ? (ctx.perfil.aulas[b] ? 'Montar com outro texto' : 'Montar outra aula com a internet') : 'Montar aula com a internet'}</button><button class="alt" data-f="acalvo" data-x="${a}:${b}">Achar material</button>` : ''}</div>${((l) => (l.length ? `<section class="stackd"><h2>Material guardado</h2><div>${l.map(ctx.telasDeMaterial.guardado).join('')}</div></section>` : ''))(ctx.telasDeMaterial.doTopico(a, b))}<label class="top1"><input type="checkbox" data-c="t:${a}:${b}" ${t.feito ? 'checked' : ''}><span>Já estudei${t.feito ? `, em ${dataBr(t.feito)}` : ''}</span></label></div>${g ? guia(g) : ''}${cs.length ? `<section class="stackd"><h2>Cartões</h2><div>${cs.map((c) => `<details><summary><h3>${escapar(c.p)}</h3><span>Ver</span></summary><p class="resp">${escapar(c.r)}</p></details>`).join('')}</div></section>` : ''}${temPc && ctx.perfil.biblioteca ? '<section class="stackd pdfs" id="nospdfs" role="status"></section>' : ''}<section class="stackd"><h2>Anotações</h2><div>${blocoNotas(ns) || '<p>Nenhuma anotação deste assunto.</p>'}</div></section><div class="row entre">${px ? `<button class="alt" data-f="ir" data-x="topico:${a}:${px.id}">Próximo: ${escapar(px.nome)}</button>` : '<span></span>'}<button class="perigo" data-f="tirartopico" data-x="${a}:${b}">${ctx.certeza === a + ':' + b ? 'Toque de novo para tirar' : 'Tirar assunto'}</button></div>`;
    },

    objetivos() {
      const l = [...ctx.perfil.planos].sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
      return `<h1>Objetivos</h1><p>Junte as matérias, o edital, as notas e os prazos de cada prova ou curso.</p>${
        l.length
          ? `<div class="grade">${l
              .map((p) => {
                const d = nucleo.doPlano(ctx.perfil, p.id);
                return `<article class="cx"><small>${TIPOS[p.tipo]}</small><button class="tit" data-f="ir" data-x="objetivo:${p.id}">${escapar(p.nome)}</button>${p.data ? `<p class="${p.data >= hoje() ? 'conta' : ''}">${p.data >= hoje() ? falta(p.data) : 'Aconteceu em ' + dataBr(p.data)}</p>` : '<small>Sem data</small>'}${barra(d.pct)}<small>${d.materias.length} ${d.materias.length === 1 ? 'matéria' : 'matérias'}, ${d.pct}% concluído</small></article>`;
              })
              .join('')}</div>`
          : ''
      }
<section class="stackd"><h2>Novo objetivo</h2><div class="row" id="pl-tipos">${Object.entries(TIPOS)
        .map(
          ([k, t]) =>
            `<label class="radio"><input type="radio" name="pl-tipo" value="${k}" ${k === 'concurso' ? 'checked' : ''}>${t}</label>`,
        )
        .join(
          '',
        )}</div><div class="fields"><label class="larga">Nome<input id="pl-nome" maxlength="80" placeholder="Ex.: concurso da prefeitura"></label><label>Dia da prova ou do fim<input type="date" id="pl-data"></label><button class="go" data-f="maisplano">Criar objetivo</button></div></section>
<section class="stackd"><h2>Outras datas</h2><div>${[...ctx.perfil.datas]
        .sort((a, b) => a.data.localeCompare(b.data))
        .map((x) =>
          linhaDeLista(
            escapar(x.nome),
            `${dataBr(x.data)}${x.data >= hoje() ? ', ' + falta(x.data) : ''}`,
            `<button data-f="tirardata" data-x="${x.id}">Tirar</button>`,
          ),
        )
        .join(
          '',
        )}</div><div class="fields"><label class="larga">Nome<input id="d-nome" maxlength="80"></label><label>Data<input type="date" id="d-data"></label><button class="alt" data-f="maisdata">Adicionar data</button></div></section>`;
    },
    objetivo(i) {
      const p = acha('planos', i);
      if (!p) return perdido('objetivos');
      const d = nucleo.doPlano(ctx.perfil, i);
      const livres = ctx.perfil.materias.filter((m) => m.plano !== i && !acha('planos', m.plano));
      const tf = ctx.perfil.tarefas.filter((t) => t.plano === i);
      const tem = new Set(ctx.perfil.materias.flatMap((m) => (m.topicos || []).map((t) => t.id)));
      const pr = trilhas.filter((t) => t.area === AREA[p.tipo] && !t.topicos.some((x) => tem.has(x.id)));
      const esc_ = ['faculdade', 'escola'].includes(p.tipo);
      const n1 = (v) => v.toFixed(1).replace('.', ',');
      return `${volta('objetivos', 'Objetivos')}<div class="stackd"><small>${TIPOS[p.tipo]}</small><h1>${escapar(p.nome)}</h1><p>${p.data ? (p.data >= hoje() ? (p.data === hoje() ? 'É hoje. Boa prova!' : `Falta${p.data === nucleo.somar(hoje(), 1) ? '' : 'm'} ${nucleo.entre(hoje(), p.data)} ${p.data === nucleo.somar(hoje(), 1) ? 'dia' : 'dias'}, em ${dataBr(p.data)}.`) : `Aconteceu em ${dataBr(p.data)}.`) : 'Sem data marcada.'} ${d.total ? `${d.feitos} de ${d.total} assuntos e aulas concluídos.` : ''}${p.data && nucleo.entre(hoje(), p.data) >= 0 && nucleo.entre(hoje(), p.data) <= 45 ? ' As matérias daqui já têm prioridade dobrada.' : ''}</p>${barra(d.pct)}</div>
<section class="stackd"><div class="row entre"><h2>Matérias</h2><button class="alt" data-f="ir" data-x="adicionar:${i}">Adicionar matéria</button></div>${d.materias.length ? `<div class="grade">${d.materias.map(cartaoMateria).join('')}</div>` : ''}${pr.length > 1 ? `<div><button class="${d.materias.length ? 'alt' : 'go'}" data-f="trilhas" data-x="${i}">Adicionar as ${pr.length} matérias prontas de ${escapar(AREA[p.tipo])}</button></div>` : ''}${livres.length ? `<div class="row"><span>Trazer para cá:</span>${livres.map((m) => `<button class="chip" data-f="ligarplano" data-x="${m.id}:${i}">${escapar(m.nome)}</button>`).join('')}</div>` : ''}</section>
${telasDeAula.prazo(d.materias, i)}
${telasDeAula.mapa(d.materias)}
${
  esc_ && d.materias.length
    ? `<section class="stackd"><h2>Situação</h2><div class="rola"><table><thead><tr><th>Disciplina</th><th>Média</th><th>Precisa de</th><th>Faltas</th></tr></thead><tbody>${d.materias
        .map((m) => {
          const x = nucleo.notas(m);
          return `<tr><td>${escapar(m.nome)}</td><td>${x.media == null ? 'Sem nota' : n1(x.media)}</td><td>${x.media == null || x.precisa == null ? '' : x.precisa > 10 ? 'Recuperação' : n1(Math.ceil(x.precisa * 10 - 1e-9) / 10)}</td><td>${m.faltas || 0}${m.maxfaltas ? ` de ${m.maxfaltas}` : ''}</td></tr>`;
        })
        .join('')}</tbody></table></div></section>`
    : ''
}
${esc_ ? `<section class="stackd"><h2>Adicionar disciplinas</h2><div class="fields"><label class="larga">Uma por linha<textarea id="dis" rows="3"></textarea></label><button class="alt" data-f="disciplinas" data-x="${i}">Adicionar disciplinas</button></div></section>` : `<section class="stackd"><h2>Trazer do edital</h2>${edital ? `<p>Confira antes de adicionar. Matéria começa com <b>#</b> e assunto com <b>-</b>. Apague o que não vai cair no seu cargo.</p><textarea id="ed-plano" rows="14" aria-label="Matérias e assuntos">${escapar(edital)}</textarea><div class="row"><button class="go" data-f="usaredital" data-x="${i}">Adicionar ao objetivo</button><button class="alt" data-f="largaredital">Cancelar</button></div>` : '<p>Copie do edital a parte "conteúdo programático" e cole aqui. O app separa as matérias e os assuntos.</p><textarea id="ed" rows="5" aria-label="Conteúdo programático"></textarea><div><button class="alt" data-f="lereditalf">Organizar</button></div>'}</section>`}
<section class="stackd"><h2>Tarefas</h2><div>${[...tf]
        .sort((a, b) => !!a.feito - !!b.feito || (a.data || '9').localeCompare(b.data || '9'))
        .map(tarefa)
        .join(
          '',
        )}</div>${tf.length ? '' : `<div><button class="alt" data-f="sugestoes" data-x="${i}">Usar uma lista pronta</button></div>`}${novaTarefa('p:' + i, 'Ex.: pagar a inscrição')}</section>
<details data-id="ap-${i}" ${ctx.abertos.has('ap-' + i) ? 'open' : ''}><summary><h3>Ajustes do objetivo</h3><span>Abrir</span></summary><div class="stackd"><div class="fields">${campo('Nome', `pl:${i}:nome`, 'text', p.nome, 'maxlength="80"')}${campo('Data', `pl:${i}:data`, 'date', p.data || '')}</div><div class="row"><button class="alt" data-f="pausarplano" data-x="${i}">${d.materias.some((m) => m.ativa) ? 'Deixar tudo em pausa' : 'Voltar a estudar tudo'}</button><button class="perigo" data-f="tirarplano" data-x="${i}">${ctx.certeza === i ? 'Toque de novo para tirar' : 'Tirar objetivo'}</button></div><small>Tirar o objetivo não apaga as matérias.</small></div></details>`;
    },

    caderno(a = 'notas') {
      const ns = [...ctx.perfil.notas].sort((x, y) => y.em - x.em);
      const rs = [...ctx.perfil.redacoes].sort((x, y) => y.em - x.em);
      return `<div class="row entre"><h1>Caderno</h1>${a === 'notas' ? '<button class="go" data-f="novanota" data-x="">Nova anotação</button>' : ''}</div>${abas(
        'caderno',
        [
          ['notas', 'Anotações'],
          ['redacoes', 'Redações'],
        ],
        a,
      )}${
        a === 'notas'
          ? `<div>${ns.map((n) => `<button class="linha" data-f="ir" data-x="nota:${n.id}"><b>${escapar(n.titulo || 'Sem título')}</b><small>${materiaPorId(n.materia) ? escapar(materiaPorId(n.materia).nome) + '. ' : ''}${escapar((n.texto || '').slice(0, 140))}</small></button>`).join('') || '<p>Escreva resumos curtos, com suas palavras. O app pode transformar em cartões de revisão.</p>'}</div>`
          : `<section class="stackd"><h2>Escrever</h2><div class="row">${Object.entries(TIPOS_DE_REDACAO)
              .map(([k, t]) => `<button class="alt" data-f="novaredacao" data-x="${k}">${t}</button>`)
              .join(
                '',
              )}</div></section><div>${rs.map((r) => `<button class="linha dupla" data-f="ir" data-x="redacao:${r.id}"><span><b>${escapar(r.tema || 'Sem tema')}</b><small>${TIPOS_DE_REDACAO[r.tipo]}, ${dataBr(r.dia)}, ${palavras(r.texto)} palavras</small></span><b>${r.tipo === 'enem' && r.comp?.some((x) => x != null) ? total(r) : ''}</b></button>`).join('') || '<p>Suas redações ficam guardadas aqui.</p>'}</div>`
      }`;
    },
    nota(i) {
      const n = acha('notas', i);
      if (!n) return perdido('caderno');
      return `${volta(n.topico && materiaPorId(n.materia)?.topicos?.some((t) => t.id === n.topico) ? `topico:${n.materia}:${n.topico}` : 'caderno')}<div class="stackd"><label>Título<input class="titulo" id="n-tit" data-g="nt:${i}:titulo" maxlength="120" value="${escapar(n.titulo)}"></label><label>Anotação<textarea class="papel" data-g="nt:${i}:texto" rows="16">${escapar(n.texto)}</textarea></label><small>Dica: escreva uma linha como <b>pergunta :: resposta</b> para virar cartão de revisão.</small><div class="fields"><label>Matéria${selMat(`nt:${i}:materia`, n.materia)}</label></div><div class="row"><button class="go" data-f="virarcartoes" data-x="${i}">Criar cartões das linhas com ::</button><button class="perigo" data-f="tirarnota" data-x="${i}">${ctx.certeza === i ? 'Toque de novo para apagar' : 'Apagar'}</button></div></div>`;
    },
    redacao(i) {
      const r = acha('redacoes', i);
      if (!r) return perdido('caderno:redacoes');
      return `${volta('caderno:redacoes', 'Redações')}<div class="stackd"><div class="row entre"><h1>Redação, ${TIPOS_DE_REDACAO[r.tipo]}</h1><button class="alt" data-f="sortear" data-x="${i}">Sortear tema</button></div><label>Tema<input class="titulo" data-g="rd:${i}:tema" maxlength="200" value="${escapar(r.tema)}"></label><label>Texto<textarea class="papel" data-g="rd:${i}:texto" rows="20" spellcheck="true">${escapar(r.texto)}</textarea></label><p id="conta">${conta(r)}</p></div>
<section class="stackd"><h2>${r.tipo === 'enem' ? 'Avaliar por competência' : 'Conferir antes de terminar'}</h2>${
        r.tipo === 'enem'
          ? `<p>Dê a nota de cada parte com sinceridade, ou anote a de um professor.</p>${COMPETENCIAS.map(
              (c, k) =>
                `<div class="comp"><span>${k + 1}. ${c}</span>${chips(
                  `comp:${i}-${k}`,
                  [0, 40, 80, 120, 160, 200].map((v) => [v, v]),
                  r.comp?.[k],
                )}</div>`,
            ).join('')}<p>Total: <b>${total(r)}</b> de 1.000</p>`
          : CRITERIOS[r.tipo]
              .map(
                (c, k) =>
                  `<label class="top1"><input type="checkbox" data-c="cr:${i}:${k}" ${r.crit?.[k] ? 'checked' : ''}><span>${c}</span></label>`,
              )
              .join('')
      }</section>
<div class="row"><button class="go" data-f="pedircorrecao" data-x="${i}">Copiar pedido de correção para uma IA</button><button class="perigo" data-f="tirarredacao" data-x="${i}">${ctx.certeza === i ? 'Toque de novo para apagar' : 'Apagar'}</button></div><small>A nota de uma IA serve só como treino.</small>`;
    },

    painel() {
      const h = hoje();
      const n = nucleo.numeros(ctx.perfil, h);
      const q = nucleo.acertos(ctx.perfil, ctx.base(), h);
      const w = nucleo.semana(ctx.perfil, h);
      const mx = Math.max(1, ...n.dias.map((x) => x.min));
      const cal = nucleo.calor(ctx.perfil, h, 16);
      const sims = [...ctx.perfil.simulados].sort((a, b) => a.dia.localeCompare(b.dia) || a.em - b.em).slice(-10);
      const nv = (m) => (m ? (m < 15 ? 1 : m < 40 ? 2 : m < 80 ? 3 : 4) : 0);
      return `<h1>${n.total ? `Você estudou em ${n.comEstudo} ${n.comEstudo === 1 ? 'dia' : 'dias'} dos últimos 7` : 'Seu progresso aparece aqui'}</h1><div class="nums"><div><b>${horasMinutos(w.feito)}</b>nesta semana${w.meta ? `, de ${horasMinutos(w.meta)} planejados` : ''}</div><div><b>${horasMinutos(ctx.perfil.sessoes.reduce((a, x) => a + x.min, 0))}</b>desde o começo</div><div><b>${ctx.perfil.materias.reduce((a, m) => a + nucleo.andamento(m).feitos, 0)}</b>assuntos e aulas concluídos</div>${q.n ? `<div><b>${q.pct}%</b>de acertos em ${q.n} ${q.n > 1 ? 'questões' : 'questão'}, 30 dias</div>` : ''}</div>
${
  q.fracos.length
    ? `<section class="stackd"><h2>Onde vale insistir</h2><div>${q.fracos
        .slice(0, 5)
        .map((x) =>
          linhaDeLista(
            escapar(x.nome),
            `${x.ok} de ${x.n} certas`,
            `<button class="alt" data-f="praticar" data-x="${x.id}">Treinar</button>`,
          ),
        )
        .join('')}</div></section>`
    : ''
}
<div class="two igual"><section><h2>Últimas 16 semanas</h2><div class="calor" role="img" aria-label="${cal.filter((x) => x.min).length} dias com estudo nas últimas 16 semanas">${cal.map((x) => `<i class="n${nv(x.min)}" title="${dataBr(x.dia)}: ${x.min ? horasMinutos(x.min) : 'sem estudo'}"></i>`).join('')}</div><small class="leg">Menos <i class="n0"></i><i class="n1"></i><i class="n2"></i><i class="n3"></i><i class="n4"></i> mais. Cada coluna é uma semana.</small></section><section><h2>Minutos por dia</h2><div class="cols">${n.dias.map((x) => `<div title="${dataBr(x.dia)}: ${horasMinutos(x.min)}">${x.min}<i style="height:${(x.min / mx) * 130 + 2}px"></i>${diasCurtos[nucleo.diaSemana(x.dia)]}</div>`).join('')}</div></section></div>
${
  sims.length
    ? `<section class="stackd"><h2>Simulados, em % de acertos</h2><div class="cols" style="grid-template-columns:repeat(${Math.max(sims.length, 5)},minmax(0,1fr))">${sims
        .map((s) => {
          const t = nucleo.totalSimulado(s);
          return `<div title="${escapar(s.nome)}, ${dataBr(s.dia)}: ${t.ok} de ${t.n}">${t.pct}<i style="height:${t.pct * 1.3 + 2}px"></i>${s.dia.slice(8)}/${s.dia.slice(5, 7)}</div>`;
        })
        .join('')}</div></section>`
    : ''
}
${n.porMateria.length ? `<section class="stackd"><h2>Por matéria, nos últimos 7 dias</h2><div>${n.porMateria.map((x) => `<div class="li"><h3>${escapar(x.nome)}</h3><span>${horasMinutos(x.min)}</span>${barra((x.min / n.porMateria[0].min) * 100)}</div>`).join('')}</div></section>` : ''}`;
    },
    buscar: () =>
      `<h1>Buscar</h1><label>Matéria, assunto, anotação, aula, cartão ou questão<input id="busca" data-g="busca" type="search" autocomplete="off" value="${escapar(busca)}"></label><div id="achados" class="stackd" role="status">${achados()}</div>${temPc && ctx.perfil.biblioteca ? '<section class="stackd pdfs" id="nospdfs" role="status"></section>' : ''}`,
  };
  const palavras = (t) => (String(t || '').match(/[\p{L}\d]+(?:-[\p{L}\d]+)*/gu) || []).length;
  const total = (r) => (r.comp || []).reduce((a, x) => a + (x || 0), 0);
  const conta = (r) => {
    const l = String(r.texto || '')
      .split('\n')
      .filter((x) => x.trim())
      .reduce((a, x) => a + Math.ceil(x.length / 70), 0);
    return `${palavras(r.texto)} palavras, cerca de ${l} linhas à mão${r.tipo === 'enem' && l > 30 ? '. Passou das 30 linhas do ENEM' : ''}`;
  };
  const DESTINO = {
    materia: ['ir', 'materia:'],
    topico: ['ir', 'topico:'],
    nota: ['ir', 'nota:'],
    aula: ['aula', ''],
    umaquestao: ['umaquestao', ''],
  };
  function achados() {
    if (busca.trim().length < 2) return '<p>Escreva pelo menos 2 letras.</p>';
    const r = nucleo.buscar(ctx.perfil, ctx.base(), busca, ctx.biblioteca?.cursos || []);
    return (
      r
        .map(
          (g) =>
            `<section><h2>${g.tipo}</h2><div>${g.itens
              .map((x) => {
                const d = DESTINO[x.f];
                const c = `<b>${escapar(x.t)}</b>${x.s ? `<small>${escapar(x.s)}</small>` : ''}`;
                return d
                  ? `<button class="linha" data-f="${d[0]}" data-x="${escapar(d[1] + x.x)}">${c}</button>`
                  : `<div class="linha">${c}</div>`;
              })
              .join('')}</div></section>`,
        )
        .join('') || '<p>Nada com essas palavras nas matérias, anotações e questões.</p>'
    );
  }
  const novaMateria = (nome, tp, plano, grupo) => ({
    id: novoId(),
    nome: nome.slice(0, 80),
    grupo,
    tipo: 'topicos',
    ativa: true,
    peso: 1,
    plano,
    topicos: tp.map((t) => ({ id: novoId(), nome: t.slice(0, 200) })),
  });
  const linhasDe = (q) =>
    document
      .querySelector(q)
      .value.split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
  const valorDe = (q) => document.querySelector(q).value.trim();
  const apagar = (k, x, para) => {
    if (!confirma(x)) return;
    ctx.perfil[k] = ctx.perfil[k].filter((y) => y.id !== x);
    tirar(x);
    salvar();
    para ? irPara(para) : mudou();
  };
  function entregar() {
    simulado.itens.forEach((x, i) => {
      if (!ctx.base().questoes.some((q) => q.id === x.id)) simulado.resp[i] = null;
    });
    const r = nucleo.corrigirSimulado(ctx.perfil, simulado, hoje(), Math.max(1, Math.round(simulado.seg / 60)));
    simulado = null;
    guardaSim();
    ctx.certeza = '';
    salvar();
    irPara('resultado:' + r.id);
  }
  const comecarSim = (nome, g, n, mais = {}) => {
    if (ctx.bloco?.ini) return avisar('Pause ou termine o bloco de foco antes.');
    if (simulado) {
      irPara('praticar:simulado');
      return avisar('Termine ou descarte o simulado em andamento antes.');
    }
    const itens = nucleo.montarSimulado(ctx.base(), g, n);
    if (!itens.length) return avisar('Marque pelo menos uma matéria.');
    simulado = { nome, itens, resp: itens.map(() => null), i: 0, seg: 0, lim: 0, ...mais };
    guardaSim();
    irPara('prova');
  };
  const acoes = {
    maisplano: () => {
      const nome = valorDe('#pl-nome');
      const data = valorDe('#pl-data');
      const tipo = document.querySelector('[name=pl-tipo]:checked').value;
      if (!nome) return avisar('Escreva o nome do objetivo.');
      const p = marcado({ id: novoId(), tipo, nome, data });
      ctx.perfil.planos.push(p);
      salvar();
      irPara('objetivo:' + p.id);
    },
    tirarplano: (x) => {
      if (!confirma(x)) return;
      ctx.perfil.planos = ctx.perfil.planos.filter((p) => p.id !== x);
      tirar(x);
      ctx.perfil.materias.forEach((m) => m.plano === x && delete m.plano);
      ctx.perfil.config = Date.now();
      salvar();
      irPara('objetivos');
    },
    pausarplano: (x) => {
      const l = ctx.perfil.materias.filter((m) => m.plano === x);
      const v = !l.some((m) => m.ativa);
      l.forEach((m) => (m.ativa = v));
      mudou();
    },
    ligarplano: (x) => {
      const [m, p] = x.split(':');
      materiaPorId(m).plano = p;
      mudou();
    },
    trilhas: (x) => {
      const p = acha('planos', x);
      const tem = new Set(ctx.perfil.materias.flatMap((m) => (m.topicos || []).map((t) => t.id)));
      for (const t of trilhas.filter((y) => y.area === AREA[p.tipo] && !y.topicos.some((z) => tem.has(z.id))))
        ctx.porTrilha(t, x);
      mudou();
      avisar('Matérias adicionadas.');
    },
    disciplinas: (x) => {
      const l = linhasDe('#dis');
      if (!l.length) return avisar('Escreva o nome de uma disciplina.');
      for (const n of l) ctx.perfil.materias.push(novaMateria(n, [], x, 'Disciplinas'));
      mudou();
      avisar('Abra cada disciplina para colocar os assuntos.');
    },
    lereditalf: () => {
      const r = nucleo.lerEdital(document.querySelector('#ed').value);
      if (!r.length) return avisar('Cole o texto do conteúdo programático.');
      edital = nucleo.planoTexto(r);
      desenhar();
    },
    largaredital: () => {
      edital = '';
      desenhar();
    },
    usaredital: (x) => {
      const l = nucleo.lerPlano(document.querySelector('#ed-plano').value);
      if (!l.length) return avisar('Não sobrou nenhuma matéria com assunto.');
      for (const m of l) ctx.perfil.materias.push(novaMateria(m.nome, m.topicos, x, 'Edital'));
      edital = '';
      mudou();
      avisar(`${l.length} ${l.length > 1 ? 'matérias adicionadas' : 'matéria adicionada'}.`);
    },
    maistarefa: (x) => {
      const nome = valorDe('#tf-nome');
      const [k, i] = x.split(':');
      if (!nome) return avisar('Escreva a tarefa.');
      ctx.perfil.tarefas.push(
        marcado({
          id: novoId(),
          nome,
          data: valorDe('#tf-data'),
          feito: '',
          ...(k === 'm' ? { materia: i, plano: materiaPorId(i).plano } : { plano: i }),
        }),
      );
      mudou();
    },
    sugestoes: (x) => {
      for (const nome of SUGESTAO[acha('planos', x).tipo])
        ctx.perfil.tarefas.push(marcado({ id: novoId(), nome, data: '', feito: '', plano: x }));
      mudou();
    },
    tirartarefa: (x) => apagar('tarefas', x),
    maisnotafac: (x) => {
      const m = materiaPorId(x);
      (m.notas ||= []).push({ nome: `Prova ${m.notas.length + 1}`, peso: 1, nota: null });
      mudou();
    },
    tirarnotafac: (x) => {
      const [m, k] = x.split(':');
      materiaPorId(m).notas.splice(+k, 1);
      mudou();
    },
    novanota: (x) => {
      const [m, t] = x.split(':');
      const tp = materiaPorId(m)?.topicos?.find((y) => y.id === t);
      const n = marcado({
        id: novoId(),
        titulo: tp?.nome || '',
        texto: '',
        materia: m || '',
        topico: t || '',
        dia: hoje(),
      });
      ctx.perfil.notas.push(n);
      salvar();
      irPara('nota:' + n.id);
      document.querySelector(tp ? '.papel' : '#n-tit').focus();
    },
    tirarnota: (x) => apagar('notas', x, 'caderno'),
    tirarredacao: (x) => apagar('redacoes', x, 'caderno:redacoes'),
    tirarsimulado: (x) => apagar('simulados', x, 'praticar:simulado'),
    tirarquestao: (x) => apagar('questoes', x),
    virarcartoes: (x) => {
      const n = acha('notas', x);
      const ja = new Set(ctx.perfil.cartoes.map((c) => c.p));
      let k = 0;
      for (const l of n.texto.split('\n')) {
        const [p, ...r] = l.split('::');
        const a = p.trim();
        const b = r.join('::').trim();
        if (a && b && !ja.has(a)) {
          ja.add(a);
          ctx.perfil.cartoes.push({
            id: 'm-' + novoId(),
            p: a.slice(0, 300),
            r: b.slice(0, 1000),
            dia: hoje(),
            topico: n.topico || n.materia || '',
          });
          k++;
        }
      }
      if (k) {
        ctx.perfil.config = Date.now();
        salvar();
      }
      avisar(
        k ? `${k} ${k > 1 ? 'cartões criados' : 'cartão criado'}.` : 'Nenhuma linha nova com "pergunta :: resposta".',
      );
    },
    novaredacao: (x) => {
      const r = marcado({ id: novoId(), tipo: x, tema: '', texto: '', dia: hoje(), comp: [], crit: [] });
      ctx.perfil.redacoes.push(r);
      salvar();
      irPara('redacao:' + r.id);
    },
    sortear: (x) => {
      const r = acha('redacoes', x);
      const l = TEMAS[r.tipo].filter((t) => t !== r.tema);
      r.tema = l[Math.floor(Math.random() * l.length)];
      marcado(r);
      salvar();
      desenhar();
    },
    pedircorrecao: (x) => {
      const r = acha('redacoes', x);
      if (palavras(r.texto) < 20) return avisar('Escreva um pouco mais antes de pedir a correção.');
      copiar(
        `Corrija minha redação para ${TIPOS_DE_REDACAO[r.tipo]}, em português do Brasil. ${r.tipo === 'enem' ? 'Dê uma nota de 0 a 200 para cada uma das 5 competências do ENEM e explique em uma frase.' : 'Diga se respondi ao tema e avalie estrutura, argumentos e gramática.'} Depois mostre, em frases curtas, os 3 pontos mais importantes para melhorar, com um exemplo de cada. Não reescreva o texto inteiro.\n\nTEMA: ${r.tema || 'livre'}\n\nTEXTO:\n${r.texto}`,
        'Pedido copiado. Cole em uma IA.',
      );
    },
    abririmportar: (x) => {
      questoesLidas = null;
      const m = ctx.perfil.materias.find((y) => y.id === x || y.topicos?.some((t) => t.id === x));
      const t = m?.topicos?.find((y) => y.id === x);
      importacao = {
        alvo: x,
        texto: '',
        assunto: t ? `${m.nome}: ${t.nome}` : m?.nome || '',
        n: 5,
        volta: t ? `topico:${m.id}:${x}` : 'praticar:criar',
      };
      irPara('importar');
    },
    copiarpedido: () => {
      if (!importacao.assunto.trim()) return avisar('Escreva o assunto primeiro.');
      copiar(
        nucleo.pedidoIA(importacao.assunto.trim(), importacao.texto.trim(), importacao.n),
        'Pedido copiado. Cole em uma IA e traga a resposta.',
      );
    },
    lerresposta: () => {
      const r = nucleo.lerImportacao(document.querySelector('#ia-r').value);
      if (!r) return avisar('Não entendi a resposta. Copie a resposta inteira da IA.');
      questoesLidas = r;
      desenhar();
    },
    ian: (x) => {
      importacao.n = +x;
      desenhar();
    },
    guardaria: () => {
      if (!importacao.alvo) return avisar('No passo 1, escolha onde guardar.');
      const pega = (c, l) => [...document.querySelectorAll(c + ':checked')].map((e) => l[+e.value]);
      const q = pega('.ia-q', questoesLidas.questoes);
      const c = pega('.ia-c', questoesLidas.cartoes);
      if (!q.length && !c.length) return avisar('Marque pelo menos uma.');
      for (const x of q) ctx.perfil.questoes.push(marcado({ id: 'q-' + novoId(), topico: importacao.alvo, ...x }));
      for (const x of c) ctx.perfil.cartoes.push({ id: 'm-' + novoId(), ...x, dia: hoje(), topico: importacao.alvo });
      questoesLidas = null;
      ctx.perfil.config = Date.now();
      salvar();
      irPara(importacao.volta);
      avisar(`Guardadas: ${q.length} questões e ${c.length} cartões.`);
    },
    maisquestao: () => {
      const p = valorDe('#qn-p');
      const c = valorDe('#qn-c');
      const e = linhasDe('#qn-e').filter((x) => x !== c);
      const t = valorDe('#qn-t');
      if (!p || !c || !e.length) return avisar('Preencha a pergunta, a certa e pelo menos uma errada.');
      if (!t) return avisar('Crie uma matéria antes, para guardar a questão nela.');
      ctx.perfil.questoes.push(
        marcado({ id: 'q-' + novoId(), topico: t, p, o: [c, ...new Set(e)].slice(0, 5), e: valorDe('#qn-x') }),
      );
      ctx.abertos.add('mq');
      mudou();
      avisar('Questão criada.');
    },
    maiscartao: () => {
      const p = valorDe('#c-p');
      const r = valorDe('#c-r');
      if (!p || !r) return avisar('Escreva a pergunta e a resposta.');
      ctx.perfil.cartoes.push({ id: 'm-' + novoId(), p, r, dia: hoje(), topico: valorDe('#c-t') });
      ctx.abertos.add('mc');
      mudou();
      avisar('Cartão criado.');
    },
    refazer: () =>
      ctx.rodada(
        nucleo
          .caderno(ctx.perfil, ctx.base())
          .filter((q) => q.erro.prox <= hoje())
          .slice(0, 10),
        true,
      ),
    umaquestao: (x) => ctx.rodada([{ ...ctx.base().questoes.find((q) => q.id === x), tipo: 'q' }], false),
    simmat: (x) => {
      opcoesDoSimulado.g = opcoesDoSimulado.g.includes(x)
        ? opcoesDoSimulado.g.filter((y) => y !== x)
        : [...opcoesDoSimulado.g, x];
      desenhar();
    },
    simn: (x) => {
      opcoesDoSimulado.n = +x;
      desenhar();
    },
    simt: (x) => {
      opcoesDoSimulado.t = +x;
      desenhar();
    },
    simlimpar: () => {
      opcoesDoSimulado.g = [];
      desenhar();
    },
    simarea: (x) => {
      opcoesDoSimulado.g = [
        ...new Set([
          ...opcoesDoSimulado.g,
          ...gruposSim()
            .filter((g) => g.area === x)
            .map((g) => g.id),
        ]),
      ];
      desenhar();
    },
    comecarprova: () => {
      const g = gruposSim().filter((y) => opcoesDoSimulado.g.includes(y.id));
      const n = Math.min(
        opcoesDoSimulado.n,
        g.reduce((a, y) => a + y.n, 0),
      );
      comecarSim(
        g.length > 2 ? `Simulado de ${g.length} matérias` : g.map((y) => y.nome).join(' e '),
        g,
        opcoesDoSimulado.n,
        {
          lim: opcoesDoSimulado.t * 60 * n,
        },
      );
    },
    marcarprova: (x) => {
      simulado.resp[simulado.i] = simulado.resp[simulado.i] === +x ? null : +x;
      ctx.certeza = '';
      guardaSim();
      desenhar();
    },
    irprova: (x) => {
      simulado.i = Math.min(simulado.itens.length - 1, Math.max(0, +x));
      ctx.certeza = '';
      guardaSim();
      desenhar();
      scrollTo(0, 0);
    },
    entregar: () => {
      if (confirma('entregar')) entregar();
    },
    largarprova: () => {
      if (!confirma('largar')) return;
      simulado = null;
      guardaSim();
      desenhar();
    },
    provafora: () => {
      const partes = nucleo.lerPartes(document.querySelector('#pf-partes').value);
      const nome = valorDe('#pf-nome');
      const dia = valorDe('#pf-dia');
      if (!nome || !nucleo.dataValida(dia) || !partes.length)
        return avisar('Preencha o nome, o dia e uma linha como "Português: 8/10".');
      ctx.perfil.simulados.push(marcado({ id: novoId(), nome, dia, min: 0, partes }));
      mudou();
      avisar('Resultado guardado.');
    },
    estudarmateria: (x) => {
      const m = materiaPorId(x);
      const t = nucleo.proximo(m);
      if (t && telasDeAula.temAula(t.id)) return telasDeAula.acoes.guiar(`${x}:${t.id}`);
      if (t) ctx.focar({ materia: x, topico: t.id, nome: t.nome }, ctx.perfil.bloco);
    },
  };
  // campos com data-c que são daqui; devolve true quando tratou
  function mudar(e) {
    const [a, b, c, d] = e.dataset.c.split(':');
    const v = e.value;
    const num = (ma) => (v === '' || isNaN(+v) ? null : Math.min(ma, Math.max(0, +v)));
    if (a === 'tf') {
      const t = acha('tarefas', b);
      t.feito = e.checked ? hoje() : '';
      marcado(t);
    } else if (a === 'pl') {
      const p = acha('planos', b);
      if (c === 'data') p.data = v;
      else if (v.trim()) p.nome = v.trim();
      marcado(p);
    } else if (a === 'g') {
      const n = materiaPorId(b).notas[+c];
      if (d === 'nome') n.nome = v.trim();
      else if (d === 'peso') n.peso = num(100) || 1;
      else n.nota = num(10);
    } else if (a === 'nt') {
      const n = acha('notas', b);
      n.materia = v;
      n.topico = '';
      marcado(n);
    } else if (a === 'cr') {
      const r = acha('redacoes', b);
      (r.crit ||= [])[+c] = e.checked;
      marcado(r);
    } else if (a === 'ia') {
      importacao.alvo = v;
      return true;
    } else if (a === 'm' && ['plano', 'media', 'faltas', 'maxfaltas'].includes(c)) {
      const m = materiaPorId(b);
      if (c === 'plano') v ? (m.plano = v) : delete m.plano;
      else m[c] = num(c === 'media' ? 10 : 999) ?? (c === 'media' ? 7 : 0);
    } else return false;
    mudou();
    return true;
  }
  function comp(k, x) {
    const [i, n] = k.split('-');
    const r = acha('redacoes', i);
    r.comp = COMPETENCIAS.map((_, j) => (j === +n ? +x : (r.comp?.[j] ?? null)));
    marcado(r);
    salvar();
    desenhar();
  }
  // campos com data-g: grava enquanto escreve, sem redesenhar a tela
  function digitar(e) {
    const [a, b, c] = e.dataset.g.split(':');
    const v = e.value;
    if (a === 'busca') {
      busca = v;
      document.querySelector('#achados').innerHTML = achados();
      telasDeAula.digitou(v);
    } else if (a === 'ia') importacao[b] = v;
    else if (a === 'nt') {
      const n = acha('notas', b);
      if (n) {
        n[c] = v;
        marcado(n);
        logo();
      }
    } else if (a === 'rd') {
      const r = acha('redacoes', b);
      if (!r) return;
      r[c] = v;
      marcado(r);
      logo();
      if (c === 'texto') {
        const t = Date.now();
        tempoDaRedacao ||= { seg: 0, ult: t };
        tempoDaRedacao.seg += Math.min(60, (t - tempoDaRedacao.ult) / 1000);
        tempoDaRedacao.ult = t;
        document.querySelector('#conta').textContent = conta(r);
      }
    } else if (a === 'nf') {
      const f = ctx.bloco;
      let n = ctx.perfil.notas.find((x) => x.materia === f.materia && x.topico === f.topico);
      if (!n)
        ctx.perfil.notas.push(
          (n = { id: novoId(), titulo: f.nome, texto: '', materia: f.materia, topico: f.topico, dia: hoje() }),
        );
      n.texto = v;
      marcado(n);
      logo();
    }
  }
  const saindo = () => {
    clearTimeout(esperaParaGravar);
    if (!ctx.perfil) return;
    let g = false;
    if (ctx.tela === 'nota') {
      const v = ctx.perfil.notas.filter((n) => !n.texto && !n.titulo);
      for (const n of v) {
        ctx.perfil.notas = ctx.perfil.notas.filter((y) => y !== n);
        tirar(n.id);
      }
    }
    if (['nota', 'redacao', 'foco'].includes(ctx.tela)) g = true;
    if (tempoDaRedacao?.seg >= 60) {
      nucleo.registrar(ctx.perfil, {
        materia: 'revisao',
        topico: 'redacao',
        min: tempoDaRedacao.seg / 60,
        dia: hoje(),
      });
      g = true;
    }
    tempoDaRedacao = null;
    if (simulado) guardaSim();
    if (g) salvar();
  };
  let ultimoPulso = Date.now();
  const pulso = () => {
    const t = Date.now();
    const d = (t - ultimoPulso) / 1000;
    ultimoPulso = t;
    if (!simulado || ctx.tela !== 'prova' || !ctx.perfil) return;
    simulado.seg += Math.min(5, d);
    if (simulado.lim && simulado.seg >= simulado.lim) {
      entregar();
      return avisar('O tempo acabou. Simulado entregue.');
    }
    const e = document.querySelector('#ts');
    if (e) e.textContent = relS();
    if (Math.round(simulado.seg) % 5 === 0) guardaSim();
  };
  const abrir = () => {
    opcoesDoSimulado = null;
    edital = '';
    questoesLidas = null;
    busca = '';
    tempoDaRedacao = null;
    try {
      simulado = JSON.parse(localStorage.getItem(chaveSim()));
    } catch {
      simulado = null;
    }
  };
  const material = (alvo, assunto, texto) => {
    questoesLidas = null;
    importacao = { alvo, assunto, texto, n: 10, volta: 'biblioteca' };
    irPara('importar');
  };
  const prazosHoje = () => {
    const l = nucleo.prazos(ctx.perfil, hoje()).slice(0, 6);
    const sem = ctx.perfil.tarefas.filter((t) => !t.feito && !t.data).slice(0, 3);
    return [...l, ...sem.map((t) => ({ ...t, tipo: 'tarefa' }))]
      .map((x) =>
        x.tipo === 'tarefa'
          ? tarefa(x)
          : linhaDeLista(
              x.tipo === 'plano'
                ? `<button class="nome" data-f="ir" data-x="objetivo:${x.id}">${escapar(x.nome)}</button>`
                : escapar(x.nome),
              dataBr(x.data),
              falta(x.data),
            ),
      )
      .join('');
  };
  return {
    telas,
    acoes,
    comecarSim,
    mudar,
    digitar,
    comp,
    saindo,
    pulso,
    abrir,
    material,
    prazosHoje,
    procurarPor: (x) => {
      busca = x;
    },
    achados,
    notaFoco: () =>
      ctx.perfil.notas.find((x) => x.materia === ctx.bloco.materia && x.topico === ctx.bloco.topico)?.texto || '',
  };
}
