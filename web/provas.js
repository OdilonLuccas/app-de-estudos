// Pós e cursos por prova: uma lista de disciplinas e uma triagem que separa o que já sabe do que precisa rever.
import * as nucleo from './nucleo.js';
export function provas(ctx) {
  const { escapar, desenhar, irPara, avisar, salvar, barra, dataBr } = ctx;
  const hoje = () => nucleo.iso();
  const materiaPorId = (i) => ctx.perfil.materias.find((m) => m.id === i);
  let pontosPorAula = {};
  let chamada = 0;
  let espera = null; // pontos já buscados nesta sessão
  const curso = (m) => ctx.biblioteca?.cursos?.find((c) => c.nome === m.pasta);
  const lista = (m) => nucleo.disciplinas(m, curso(m)?.aulas || []);
  const curto = (g) => g.split(' › ').at(-1);
  const banco = (d) => {
    const k = Object.keys(ctx.perguntasDeProva).find((x) => curto(d.nome).startsWith(x));
    return k ? ctx.perguntasDeProva[k] : [];
  };
  const treinar = (i, d) =>
    banco(d).length
      ? `<button class="alt" data-f="pvtreinar" data-x="${i}:${d.k}">Treinar ${banco(d).length} questões</button>`
      : '';
  const pede = (m, volta) => {
    if (ctx.biblioteca) return '';
    ctx.carregarBib().then(() => desenhar());
    return `${volta}<p role="status">Abrindo seus materiais…</p>`;
  };
  const volta = (x, t) => `<button class="volta" data-f="ir" data-x="${x}">← ${t}</button>`;
  const arqs = (a) => a.arqs.filter((x) => x.t === 'pdf').map((x) => x.p);
  async function pontos(a) {
    const k = a.grupo + a.nome;
    if (pontosPorAula[k]) return pontosPorAula[k];
    if (!arqs(a).length) return (pontosPorAula[k] = []);
    const r = await ctx.api(
      'GET',
      `perfil/${ctx.perfil.id}/pontos?${arqs(a)
        .slice(0, 6)
        .map((y) => 'arq=' + encodeURIComponent(y))
        .join('&')}`,
    );
    if (!r.pronto) return null;
    return (pontosPorAula[k] = r.pontos.slice(0, 4));
  }
  const telas = {
    provas(i) {
      const m = materiaPorId(i);
      if (!m?.pasta || !ctx.temPc)
        return '<h1>Provas</h1><p>Ligue esta matéria a uma pasta em Biblioteca para ver as disciplinas.</p>';
      const v = volta('materia:' + i, escapar(m.nome));
      const e = pede(m, v);
      if (e) return e;
      const l = lista(m);
      const falta = l.filter((d) => !d.estado);
      const prox = nucleo.proximaProva(l);
      const dias = m.prazo > hoje() ? nucleo.entre(hoje(), m.prazo) : 0;
      if (!l.length) return `${v}<h1>Provas</h1><p>Não achei a pasta deste curso na Biblioteca.</p>`;
      const linha = (d) =>
        `<div class="pv-linha ${d.estado ? 'pv-ok' : ''}"><div><b>${escapar(curto(d.nome))}</b><small>${d.estado === 'feita' ? 'Prova feita' : d.estado === 'sem' ? 'Sem prova' : `${d.prontas} de ${d.total} aulas prontas${d.rever ? `, ${d.rever} para rever` : ''}`}</small>${d.estado ? '' : barra((d.prontas / d.total) * 100)}</div><div class="row">${d.estado ? `<button data-f="pvestado" data-x="${i}:${d.k}:">Desfazer</button>` : `<button class="alt" data-f="ir" data-x="triagem:${i}:${d.k}">Preparar</button>${treinar(i, d)}<button data-f="pvestado" data-x="${i}:${d.k}:feita">Já fiz a prova</button><button data-f="pvestado" data-x="${i}:${d.k}:sem">Não tem prova</button>`}</div></div>`;
      return `${v}<div><h1>Provas</h1><p>${falta.length ? `${falta.length === 1 ? 'Falta 1 disciplina' : `Faltam ${falta.length} disciplinas`}${dias ? ` até ${dataBr(m.prazo)}: uma a cada ${Math.max(1, Math.floor(dias / falta.length))} dias` : ''}. Marque as que já fez para a conta ficar certa.` : 'Todas as provas estão resolvidas. Parabéns!'}</p></div>${prox ? `<section class="now baixo"><div><p>${prox.prontas === prox.total ? 'Você já viu todas as aulas desta' : 'A próxima'}</p><h2>${escapar(curto(prox.nome))}</h2><p>Veja os pontos de cada aula e separe o que já sabe do que precisa rever.</p><div class="row"><button class="go" data-f="ir" data-x="triagem:${i}:${prox.k}">Preparar esta prova</button>${treinar(i, prox)}</div></div></section>` : ''}<section><h2>Disciplinas</h2>${l.map(linha).join('')}</section>`;
    },
    triagem(i, k, lis) {
      const m = materiaPorId(i);
      if (!m || !ctx.temPc) return '<h1>Prova</h1>';
      const v = volta('provas:' + i, 'Provas');
      const e = pede(m, v);
      if (e) return e;
      const d = lista(m)[+k];
      if (!d) return `${v}<h1>Não achei esta disciplina</h1>`;
      const pos = d.aulas.findIndex((a) => !m.sei?.[a.n]);
      const n = d.aulas.filter((a) => m.sei?.[a.n]).length;
      const a = d.aulas[pos];
      if (!a || lis) {
        const rv = d.aulas.filter((y) => m.sei[y.n] === 'v');
        return `${v}<section class="stackd estreita"><small>${escapar(curto(d.nome))}</small><h1>${rv.length ? `${rv.length} ${rv.length > 1 ? 'aulas' : 'aula'} para rever` : a ? 'Nada para rever por enquanto' : 'Você marcou que sabe tudo'}</h1><p>${a ? `Ainda há ${d.total - n} ${d.total - n > 1 ? 'aulas' : 'aula'} para separar.` : rv.length ? `De ${d.total}, você já sabe ${d.total - rv.length}. Estude só estas antes da prova.` : 'Faça a prova quando se sentir pronto.'}</p><div>${rv.map((y) => `<div class="pv-linha"><div><b>${escapar(y.nome)}</b></div><div class="row"><button class="alt" data-f="pvabrir" data-x="${i}:${y.n}">Estudar</button><button data-f="pvsei" data-x="${i}:${y.n}:s">Agora já sei</button></div></div>`).join('')}</div><div class="row">${a ? `<button class="go" data-f="ir" data-x="triagem:${i}:${k}">Continuar a separação</button>` : ''}<button class="${rv.length || a ? 'alt' : 'go'}" data-f="pvestado" data-x="${i}:${d.k}:feita">Já fiz a prova</button><button class="alt" data-f="pvzerar" data-x="${i}:${d.k}">Refazer a separação</button>${treinar(i, d)}</div></section>`;
      }
      const pt = pontosPorAula[a.grupo + a.nome];
      return `${v}<section class="stackd estreita"><div class="row entre"><small>${escapar(curto(d.nome))}</small><small>${n + 1} de ${d.total}</small></div>${barra((n / d.total) * 100)}<h1 class="pv-aula">${escapar(a.nome)}</h1>${pt ? (pt.length ? `<p>Você saberia explicar estes pontos sem olhar?</p><ul class="pontos">${pt.map((p) => `<li><span>${escapar(p.x)}</span></li>`).join('')}</ul>` : '<p>Não há texto para mostrar desta aula. Decida pelo nome.</p>') : `<p role="status" id="pv-espera">Lendo esta aula…</p>`}<div class="row pv-pe"><button class="go" data-f="pvsei" data-x="${i}:${a.n}:s">Já sei</button><button class="alt" data-f="pvsei" data-x="${i}:${a.n}:v">Quero rever</button>${n ? `<button data-f="pvdesfaz" data-x="${i}:${d.k}">Voltar uma</button>` : ''}</div><small>Teclado: 1 para já sei, 2 para quero rever. Pode parar quando quiser, fica guardado.</small></section>`;
    },
  };
  const grava = (m) => {
    m.em = Date.now();
    salvar();
    desenhar();
  };
  const pilha = [];
  const acoes = {
    pvsei: (x) => {
      const [i, n, s] = x.split(':');
      const m = materiaPorId(i);
      (m.sei ||= {})[n] = s;
      pilha.push(i + ':' + n);
      grava(m);
      scrollTo(0, 0);
    },
    pvdesfaz: (x) => {
      const [i, k] = x.split(':');
      const m = materiaPorId(i);
      const d = lista(m)[+k];
      const u = pilha.pop();
      const n =
        u?.startsWith(i + ':') && d.aulas.some((a) => String(a.n) === u.split(':')[1])
          ? u.split(':')[1]
          : d.aulas.filter((a) => m.sei?.[a.n]).at(-1)?.n;
      if (n) m.sei[n] = '';
      grava(m);
    },
    pvzerar: (x) => {
      const [i, k] = x.split(':');
      const m = materiaPorId(i);
      for (const a of lista(m)[+k].aulas) m.sei[a.n] = '';
      grava(m);
    },
    pvestado: (x) => {
      const [i, k, s] = x.split(':');
      const m = materiaPorId(i);
      const d = lista(m)[+k];
      (m.provas ||= {})[d.nome] = s;
      grava(m);
      if (s) {
        avisar(s === 'feita' ? 'Prova marcada como feita.' : 'Marcada como sem prova.');
        if (ctx.tela === 'triagem') irPara('provas:' + i);
      }
    },
    // Errar marca a aula da questão para rever; a triagem passa a se apoiar em resposta, não só em opinião.
    pvtreinar: (x) => {
      const [i, k] = x.split(':');
      const m = materiaPorId(i);
      const d = lista(m)[+k];
      const mix = (l) =>
        l
          .map((y) => [Math.random(), y])
          .sort((a, b) => a[0] - b[0])
          .map((y) => y[1]);
      ctx.lembra = {
        materia: i,
        topico: '',
        nome: `Treino: ${curto(d.nome)}`,
        fase: 'q',
        i: 0,
        certas: 0,
        novos: 0,
        resp: null,
        arqs: [],
        pts: [],
        volta: `triagem:${i}:${k}:rever`,
        q: mix(banco(d)).map((y) => ({
          ...y,
          n: d.aulas.find((a) => +/^Aula (\d+)/i.exec(a.nome)?.[1] === y.a)?.n,
          ordem: mix([0, 1, 2, 3]),
        })),
      };
      irPara('recordar');
      scrollTo(0, 0);
    },
    pvabrir: (x) => {
      const [i, n] = x.split(':');
      ctx.abrirAula(ctx.biblioteca.cursos.indexOf(curso(materiaPorId(i))), +n - 1);
    },
  };
  document.addEventListener('keydown', (ev) => {
    if (ctx.tela !== 'triagem' || ev.ctrlKey || ev.metaKey || ev.altKey || !/^[12]$/.test(ev.key)) return;
    const b = document.querySelectorAll('.pv-pe button')[+ev.key - 1];
    if (b) {
      ev.preventDefault();
      b.click();
    }
  });
  async function depois(v, a) {
    clearTimeout(espera);
    if (v !== 'triagem' || !ctx.biblioteca) return;
    const m = materiaPorId(a[0]);
    const d = m && lista(m)[+a[1]];
    if (!d) return;
    const l = d.aulas.filter((y) => !m.sei?.[y.n]);
    const eu = ++chamada;
    if (!l.length) return;
    if (!pontosPorAula[l[0].grupo + l[0].nome]) {
      let r;
      try {
        r = await pontos(l[0]);
      } catch {
        pontosPorAula[l[0].grupo + l[0].nome] = r = [];
      }
      if (eu !== chamada || ctx.tela !== 'triagem') return;
      if (r) return desenhar();
      const y = document.querySelector('#pv-espera');
      if (y) y.textContent = 'Lendo seus PDFs pela primeira vez. Leva cerca de um minuto.';
      espera = setTimeout(desenhar, 2500);
      return;
    }
    if (l[1]) pontos(l[1]).catch(() => {});
  }
  return {
    telas,
    acoes,
    depois,
    abrir: () => {
      pontosPorAula = {};
      pilha.length = 0;
    },
  };
}
