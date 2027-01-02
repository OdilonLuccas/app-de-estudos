// Aula guiada, mapa de domínio, diagnóstico e pesquisa dentro dos PDFs.
import * as nucleo from './nucleo.js';
export function guiada(ctx) {
  const { escapar, rico, dataBr, horasMinutos, novoId, irPara, avisar, salvar, desenhar, trilhas, barra } = ctx;
  let visto = -1;
  let aulaAtual = null;
  let resumoFinal = null;
  let ultimoPulso = Date.now();
  let mexeu = Date.now();
  let dominioGuardado = null;
  let dominioDe = '';
  const pesquisa = { q: '', r: null, n: 0 };
  let esperaDaPesquisa;
  const hoje = () => nucleo.iso();
  const chave = () => 'aula-' + ctx.perfil.id;
  const guarda = () =>
    aulaAtual ? localStorage.setItem(chave(), JSON.stringify(aulaAtual)) : localStorage.removeItem(chave());
  const nomes = new Map(trilhas.flatMap((t) => t.topicos).map((t) => [t.id, t]));
  const guiaDe = (t) => ctx.perfil.aulas[t]?.guia || nomes.get(t)?.guia;
  const temAula = (t) => !!guiaDe(t)?.passos;
  const dominio = () => {
    const k = `${ctx.perfil.treinos.length}:${ctx.perfil.treinos.at(-1)?.[4]}:${ctx.perfil.config}:${ctx.perfil.sessoes.length}:${ctx.perfil.questoes.length}:${hoje()}:${ctx.perfil.id}`;
    if (k !== dominioDe || !dominioGuardado) {
      dominioGuardado = nucleo.dominio(ctx.perfil, ctx.base(), hoje());
      dominioDe = k;
    }
    return dominioGuardado;
  };
  const selo = (t) => {
    const d = dominio().get(t);
    return d?.total ? `<span class="selo s${d.nivel}">${nucleo.NIVEIS[d.nivel]}${d.n ? `, ${d.pct}%` : ''}</span>` : '';
  };
  const legenda = `<small class="leg">${nucleo.NIVEIS.map((x, i) => `<span><i class="n${i}"></i> ${x}</span>`).join('')}</small>`;
  const linhaMapa = (m) => {
    const d = dominio();
    return `<div class="mapa-sei">${(m.topicos || [])
      .map((t) => {
        const x = d.get(t.id);
        const r = `${t.nome}: ${nucleo.NIVEIS[x?.nivel || 0]}${x?.n ? `, ${x.pct}%` : ''}`;
        return `<button class="n${x?.nivel || 0}" data-f="ir" data-x="topico:${m.id}:${t.id}" title="${escapar(r)}" aria-label="${escapar(r)}"></button>`;
      })
      .join('')}</div>`;
  };
  function mapa(ms) {
    ms = ms.filter((m) => m.topicos?.length);
    if (!ms.length) return '';
    const p = nucleo.preparo(ms, dominio());
    const g = nucleo.gruposDiagnostico(ms, ctx.base(), dominio());
    return `<section class="stackd saber"><div class="row entre"><h2>O que você já sabe</h2>${g.length ? `<button class="alt" data-f="diagnostico" data-x="${ms.map((m) => m.id).join(',')}">Descobrir o que já sei</button>` : ''}</div>${p ? `<p><b class="grande">${p.pct}%</b> de domínio, medido em ${p.vistos} de ${p.total} assuntos. Vem das suas respostas, não do que foi marcado.</p>` : '<p>Responda questões ou faça o teste para ver o mapa se colorir.</p>'}<div>${ms.map((m) => `<div class="lm">${ms.length > 1 ? `<small>${escapar(m.nome)}</small>` : ''}${linhaMapa(m)}</div>`).join('')}</div>${legenda}</section>`;
  }
  // A conta do prazo: mostra se as aulas cabem no tempo e deixa escolher o jeito de estudar.
  let tempo = null;
  let tempoDe = '';
  const emHoras = (m) =>
    m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
  function prazo(ms, plano) {
    if (!ctx.temPc || !ms.some((m) => m.tipo === 'aulas' && m.pasta)) return '';
    const k = ctx.perfil.id + ms.map((m) => m.id + m.feitas + ':' + nucleo.sabidas(m)).join();
    if (k !== tempoDe) {
      tempoDe = k;
      tempo = null;
      ctx
        .api('GET', `perfil/${ctx.perfil.id}/tempo`)
        .then((r) => {
          tempo = r;
          if (ctx.tela === 'objetivo') desenhar();
        })
        .catch(() => {
          tempo = {};
        });
    }
    if (!tempo)
      return '<section class="stackd"><h2>A conta do prazo</h2><p role="status">Medindo quanto falta…</p></section>';
    const c = nucleo.contaPrazo(ctx.perfil, ms, tempo, hoje());
    if (!c) return '';
    const bom = c.jeitos.find((j) => j.cabe);
    const melhor = c.jeitos.at(-1);
    return `<section class="stackd prazo"><div class="guia pv-chama"><b>Comece pelas provas.</b> Separe em minutos o que já sabe do que precisa rever. Cada "já sei" diminui a conta abaixo.<div class="row">${ms
      .filter((m) => m.pasta)
      .map((m) => `<button class="go" data-f="ir" data-x="provas:${m.id}">Provas de ${escapar(m.nome)}</button>`)
      .join(
        '',
      )}</div></div><h2>A conta do prazo</h2><p>Faltam <b>${c.faltam} aulas</b>${c.horas ? `, com cerca de <b>${c.horas} horas</b> de áudio` : ''}. Até ${dataBr(c.prazo)} são ${c.semanas} semanas: <b>${c.porSemana} aulas por semana</b>.</p><div class="jeitos">${c.jeitos.map((j) => `<button class="jeito ${j.cabe ? 'cabe' : ''}" data-f="ritmopos" data-x="${plano}:${j.id}" aria-pressed="${c.atual === j.id}"><b>${j.nome}</b><span>Precisa de ${emHoras(j.precisa)} por semana. Seu plano reserva ${emHoras(j.tem)}.</span>${barra(Math.min(100, (j.tem / j.precisa) * 100))}<small>${j.cabe ? 'Cabe no prazo' : `Faltam ${emHoras(j.precisa - j.tem)} por semana`}${c.atual === j.id ? '. Jeito atual' : ''}</small></button>`).join('')}</div>${bom ? '' : `<p>Nenhum jeito fecha a conta sozinho. Com ${melhor.nome.toLowerCase()}, faltam ${emHoras(melhor.precisa - melhor.tem)} por semana. Dá para somar tempo nos <button class="lk" data-f="ir" data-x="perfil">horários do Perfil</button> ou adiar o prazo, se o curso deixar.</p>`}<small>Na aula rápida, você passa os slides e faz a conferência. O áudio fica para o que não entendeu.</small></section>`;
  }
  const etapa = () => aulaAtual.etapas[aulaAtual.i];
  const questaoPorId = (i) => ctx.base().questoes.find((x) => x.id === i);
  const nomeDoCartao = (c) => nomes.get(c.topico)?.nome || 'Meu cartão';
  const passo = {
    c() {
      const c = [...ctx.base().cartoes, ...ctx.perfil.cartoes].find((y) => y.id === etapa().id);
      if (!c) return ['<h2>Este cartão foi apagado</h2>', prox()];
      return [
        `<small>De outro assunto: ${escapar(nomeDoCartao(c))}</small><button class="card" data-f="gvira">${escapar(aulaAtual.vira ? c.r : c.p)}<small>${aulaAtual.vira ? escapar(c.p) : 'Pense na resposta e toque para ver'}</small></button>`,
        aulaAtual.vira
          ? `<span>Você lembrou?</span>${[
              ['0', 'Não'],
              ['1', 'Quase'],
              ['2', 'Sim'],
            ]
              .map(([k, t]) => `<button class="alt" data-f="gnota" data-x="${k}">${t}</button>`)
              .join('')}`
          : '<button class="go" data-f="gvira">Ver resposta</button>',
      ];
    },
    p() {
      const p = guiaDe(aulaAtual.topico).passos[etapa().n];
      return [`<h1>${escapar(p.t)}</h1><p class="fala">${rico(p.x)}</p>`, prox()];
    },
    x() {
      const x = guiaDe(aulaAtual.topico).exemplo;
      const n = aulaAtual.rev || 0;
      return [
        `<h2>${rico(x.p)}</h2><ol class="resolve">${x.passos
          .slice(0, n)
          .map((y) => `<li>${rico(y.replace(/^\d+\. /, ''))}</li>`)
          .join('')}</ol>${n ? '' : '<p>Tente resolver de cabeça antes de abrir os passos.</p>'}`,
        n < x.passos.length
          ? `<button class="go" data-f="grev">${n ? 'Próximo passo' : 'Ver o primeiro passo'}</button>`
          : prox(),
      ];
    },
    w: () => [
      `<div class="alerta"><h2>Cuidado na prova</h2><p class="fala">${rico(guiaDe(aulaAtual.topico).cuidado)}</p></div>`,
      prox(),
    ],
    q() {
      const y = questaoPorId(etapa().id);
      const r = etapa().resp;
      const g = guiaDe(aulaAtual.topico);
      if (!y) return ['<h2>Esta questão foi apagada</h2>', prox()];
      return [
        `${etapa().rep ? '<small>Mais uma chance: esta você errou agora há pouco</small>' : ''}${y.texto ? `<p class="guia">${escapar(y.texto)}</p>` : ''}<h2 class="perg">${escapar(y.p)}</h2><div class="stackd">${etapa()
          .ordem.map(
            (k, j) =>
              `<button class="op ${r == null ? '' : k === 0 ? 'ok' : k === r ? 'no' : ''}" data-f="gresp" data-x="${k}" ${r == null ? '' : 'disabled'}><b>${'ABCDE'[j]}</b> ${escapar(y.o[k])}</button>`,
          )
          .join(
            '',
          )}</div>${r == null ? '' : `<div class="retorno" role="status"><h3>${r === 0 ? 'Certo!' : 'Ainda não.'}</h3><p>${escapar(y.e)}</p>${r && g ? `<details><summary><b>Rever a explicação</b><span>Abrir</span></summary>${g.passos.map((p) => `<p><b>${escapar(p.t)}.</b> ${rico(p.x)}</p>`).join('')}</details>` : ''}</div>`}`,
        r == null ? '' : prox() + ctx.ruim(y),
      ];
    },
    f: () => [
      `<h1>Diga com suas palavras</h1><p class="fala">Se você fosse explicar "${escapar(aulaAtual.nome)}" para um amigo, em uma frase, o que diria?</p><textarea class="papel" id="g-frase" rows="4" aria-label="Sua explicação"></textarea><small>Fica guardado no Caderno. Pode deixar em branco.</small>`,
      '<button class="go" data-f="gfim">Concluir aula</button>',
    ],
  };
  const prox = () => '<button class="go" data-f="gprox">Continuar</button>';
  const telas = {
    sessao() {
      if (!aulaAtual)
        return '<h1>Nenhuma aula aberta</h1><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button>';
      const [corpo, pe] = passo[etapa().k]();
      const fases = [...new Set(aulaAtual.etapas.map((y) => y.k))];
      const at = fases.indexOf(etapa().k);
      return `<div class="aula-topo"><div class="row entre"><b>${escapar(aulaAtual.nome)}</b><button data-f="ir" data-x="hoje">Parar e continuar depois</button></div><div class="trilho" role="img" aria-label="Parte ${at + 1} de ${fases.length}: ${nucleo.FASES[etapa().k]}">${fases
        .map((k, i) => {
          const l = aulaAtual.etapas.map((y, j) => [y, j]).filter(([y]) => y.k === k);
          const f = l.filter(([, j]) => j < aulaAtual.i).length;
          return `<div class="${i === at ? 'at' : ''}"><i><b style="width:${i < at ? 100 : (f / l.length) * 100}%"></b></i><small>${nucleo.FASES[k]}</small></div>`;
        })
        .join(
          '',
        )}</div>${ctx.ouvir.botoes(true)}</div><section class="etapa ${visto === aulaAtual.i ? '' : 'nova'}" id="etapa" data-ouvir>${corpo}</section><div class="row etapa-pe">${pe}${aulaAtual.i && etapa().k !== 'q' && etapa().k !== 'c' && !'qc'.includes(aulaAtual.etapas[aulaAtual.i - 1].k) ? '<button class="alt" data-f="gvolta">Voltar</button>' : ''}</div>`;
    },
    fimaula() {
      if (!resumoFinal)
        return '<h1>Aula concluída</h1><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button>';
      const f = resumoFinal;
      const d = dominio().get(f.topico);
      return `<section class="focus fim-aula"><small>${escapar(f.nome)}</small><h1>${f.passou ? 'Aula concluída' : 'Bom começo. Este assunto volta amanhã.'}</h1>${f.n ? `<p class="placar"><b>${f.ok}</b> de ${f.n} certas de primeira, em ${horasMinutos(Math.max(1, Math.round(f.seg / 60)))}</p>` : ''}${d?.total ? `<div class="sobe"><span>Seu domínio: ${f.antes}% → <b>${d.pct}%</b></span>${barra(d.pct)}<small>${nucleo.NIVEIS[d.nivel]}${d.pct < 80 ? '. Mais questões certas fazem subir' : ''}</small></div>` : ''}<div class="row">${f.prox ? `<button class="go" data-f="guiar" data-x="${f.materia}:${f.prox.id}">Próxima: ${escapar(f.prox.nome)}</button>` : ''}<button class="${f.prox ? 'alt' : 'go'}" data-f="ir" data-x="hoje">Parar por aqui</button>${f.passou || !ctx.temRede ? '' : `<button class="alt" data-f="acalvo" data-x="${f.materia}:${f.topico}">Ver de outro jeito</button>`}${f.passou ? '' : `<button class="alt" data-f="concluirassunto" data-x="${f.materia}:${f.topico}">Já sei, pode concluir</button>`}</div></section>`;
    },
    recordar() {
      const r = ctx.lembra;
      if (!r) return '<h1>Estudo registrado</h1><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button>';
      const cab = (n) =>
        `<div class="row entre"><small>${escapar(r.nome)}</small><button data-f="ir" data-x="${r.volta || 'hoje'}">Sair</button></div>${n ? `<small>${n}</small>` : ''}`;
      const qs = r.q || [];
      if (r.fase === 'pontos') {
        const ok = nucleo.lembrados(r.texto, r.pts);
        const n = ok.filter(Boolean).length;
        const l = (v) =>
          r.pts
            .map((p, i) =>
              ok[i] === v
                ? `<li class="${v ? 'tem' : 'falta'}"><span>${escapar(p.x)}</span><button data-f="abrirpg" data-x="${p.pg}|${escapar(p.arq)}">Ver na página ${p.pg}</button></li>`
                : '',
            )
            .join('');
        return `<section class="stackd estreita">${cab()}<h1>${n ? `Você tocou em ${n} de ${r.pts.length} pontos` : 'Veja o que vale guardar desta aula'}</h1><p>O app compara palavras, então pode errar. Use como lembrete, não como nota.</p>${n < r.pts.length ? `<h2>${n ? 'O que faltou' : 'Pontos da aula'}</h2><ul class="pontos">${l(false)}</ul>` : ''}${n ? `<h2>O que você lembrou</h2><ul class="pontos">${l(true)}</ul>` : ''}<div class="row"><button class="go" data-f="posseguir">${qs.length ? `Responder ${qs.length} perguntas` : 'Concluir'}</button></div></section>`;
      }
      if (r.fase === 'q') {
        const y = qs[r.i];
        const v = r.resp;
        return `<section class="stackd estreita">${cab(`Pergunta ${r.i + 1} de ${qs.length}`)}<h2 class="perg">${escapar(y.p)}</h2><div class="stackd">${y.ordem.map((k, j) => `<button class="op ${v == null ? '' : k === 0 ? 'ok' : k === v ? 'no' : ''}" data-f="posresp" data-x="${k}" ${v == null ? '' : 'disabled'}><b>${'ABCD'[j]}</b> ${escapar(y.o[k])}</button>`).join('')}</div>${v == null ? '' : `<div class="retorno" role="status"><h3>${v === 0 ? 'Certo!' : 'Ainda não.'}</h3><p>${escapar(y.e)}</p>${v ? '<p><small>Virou um cartão. Ele volta nas suas revisões.</small></p>' : ''}</div><div class="row"><button class="go" data-f="posseguir">${r.i + 1 < qs.length ? 'Próxima' : 'Ver resultado'}</button></div>`}</section>`;
      }
      if (r.fase === 'fim')
        return `<section class="focus fim-aula"><small>${escapar(r.nome)}</small><h1>${r.certas === qs.length ? (r.volta ? 'Mandou bem' : 'Aula bem guardada') : r.volta ? 'Treino concluído' : 'Aula conferida'}</h1>${qs.length ? `<p class="placar"><b>${r.certas}</b> de ${qs.length} certas</p>` : ''}<p>${r.novos ? `${r.novos} ${r.novos > 1 ? 'cartões entraram' : 'cartão entrou'} nas suas revisões.` : 'Suas palavras ficam no Caderno.'}</p>${r.volta && r.rever ? '<p>As aulas das questões erradas foram marcadas para rever.</p>' : ''}<div class="row">${r.volta ? `<button class="go" data-f="ir" data-x="${r.volta}">Ver o que rever</button>` : ''}<button class="${r.volta ? 'alt' : 'go'}" data-f="ir" data-x="hoje">Voltar para Hoje</button></div></section>`;
      return `<section class="stackd estreita">${cab()}<h1>O que ficou desta aula?</h1><p class="fala">Feche o material e escreva o que lembrar. Lembrar sem olhar fixa mais do que reler.</p><textarea class="papel" id="r-txt" rows="6" aria-label="O que você lembra" placeholder="Pode ser em tópicos, do seu jeito">${escapar(r.texto ?? ctx.perfil.notas.find((n) => n.materia === r.materia && n.topico === r.topico)?.texto ?? '')}</textarea><div class="row"><button class="go" data-f="conferir">Conferir</button><button class="alt" data-f="ir" data-x="hoje">Agora não</button></div></section>`;
    },
  };
  const marca = (t) => {
    const ps = pesquisa.q
      .split(/\s+/)
      .filter((x) => x.length > 2)
      .map((x) =>
        x
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase(),
      );
    return t
      .split(/(\s+)/)
      .map((w) =>
        ps.some((p) =>
          w
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .includes(p),
        )
          ? `<mark>${escapar(w)}</mark>`
          : escapar(w),
      )
      .join('');
  };
  function pdfs(r, titulo, max = 8) {
    const v = new Set();
    const l = r.achados
      .map((a) => ({ ...a, o: ctx.achar(a.arq) }))
      .filter((a) => a.o && !v.has(`${a.o.c}:${a.o.i}`) && v.add(`${a.o.c}:${a.o.i}`))
      .slice(0, max);
    return `${l.length ? `<h2>${titulo}</h2><div>${l.map((a) => `<button class="linha" data-f="abrirpg" data-x="${a.pg}|${escapar(a.arq)}"><b>${escapar(a.o.a.nome)}</b><small>${escapar(a.o.a.grupo)}, página ${a.pg}</small><span>${marca(a.trecho)}</span></button>`).join('')}</div>` : ''}${r.pronto ? '' : `<small>Lendo seus PDFs pela primeira vez: ${r.feitos} de ${r.total || '…'}. Leva cerca de um minuto.</small>`}`;
  }
  // procura e mostra; enquanto a primeira leitura não acaba, tenta de novo
  async function procurar(termo, onde, titulo, max) {
    if (!ctx.temPc || !ctx.perfil.biblioteca) return;
    const n = ++pesquisa.n;
    pesquisa.q = termo;
    clearTimeout(esperaDaPesquisa);
    if (termo.trim().length < 2) {
      const y = document.querySelector(onde);
      if (y) y.innerHTML = '';
      return;
    }
    if (!ctx.biblioteca) await ctx.carregarBib();
    let r;
    try {
      r = await ctx.api('GET', `perfil/${ctx.perfil.id}/textos?q=${encodeURIComponent(termo)}`);
    } catch {
      return;
    }
    const y = document.querySelector(onde);
    if (!y || n !== pesquisa.n || !ctx.biblioteca?.cursos) return;
    y.innerHTML = pdfs(r, titulo, max);
    if (!r.pronto) esperaDaPesquisa = setTimeout(() => procurar(termo, onde, titulo, max), 2500);
  }
  const buscarPontos = async (arqs) => {
    if (!arqs.length || !ctx.temPc) return { pronto: true, pontos: [] };
    try {
      return await ctx.api(
        'GET',
        `perfil/${ctx.perfil.id}/pontos?${arqs.map((y) => 'arq=' + encodeURIComponent(y)).join('&')}`,
      );
    } catch {
      return { pronto: true, pontos: [] };
    }
  };
  async function preparar(r) {
    if (!r.arqs) {
      if (!ctx.biblioteca || ctx.biblioteca.erro) await ctx.carregarBib();
      const c = ctx.biblioteca?.cursos?.find(
        (k) => k.nome === ctx.perfil.materias.find((m) => m.id === r.materia)?.pasta,
      );
      r.arqs = (c?.aulas[+r.topico - 1]?.arqs || []).filter((y) => y.t === 'pdf').map((y) => y.p);
    }
    r.pts = (await buscarPontos(r.arqs)).pontos;
    r.q = (nucleo.daPos(ctx.perguntasDaPos, r.nome)?.q || []).map((y) => ({
      ...y,
      ordem: [0, 1, 2, 3]
        .map((k) => [Math.random(), k])
        .sort((a, b) => a[0] - b[0])
        .map((z) => z[1]),
    }));
  }
  let pedidoDosPontos = 0;
  let esperaDosPontos;
  async function antes() {
    const o = ctx.aulaAberta();
    const n = ++pedidoDosPontos;
    clearTimeout(esperaDosPontos);
    if (!o) return;
    const pos = nucleo.daPos(ctx.perguntasDaPos, o.nome);
    const r = await buscarPontos(o.arqs.filter((y) => y.t === 'pdf').map((y) => y.p));
    const y = document.querySelector('#antes');
    if (!y || n !== pedidoDosPontos) return;
    const l = ctx.lembra?.fase === 'pontos' && ctx.lembra.nome === o.nome;
    y.innerHTML = `${!l && ctx.perfil.materias.some((m) => m.rapida && m.pasta === ctx.pastaAberta()) ? '<div class="guia"><b>Aula rápida:</b> passe os slides, depois toque em <b>Conferir o que lembro</b>. Ouça o áudio só do que não entendeu.</div>' : ''}${l ? '<div><button class="go" data-f="ir" data-x="recordar">Voltar para a conferência</button></div>' : ''}${pos?.erro ? `<div class="alerta"><h3>Atenção a este material</h3><p>${rico(pos.erro)}</p></div>` : ''}${pos?.lab ? `<div class="row"><button class="alt" data-f="lab" data-x="${pos.lab}">Ver isto funcionando no Laboratório</button></div>` : ''}${r.pontos.length ? `<details><summary><b>Repare nisto durante a aula</b><span>${r.pontos.length} pontos</span></summary><ul class="pontos">${r.pontos.map((p) => `<li><span>${escapar(p.x)}</span><button data-f="abrirpg" data-x="${p.pg}|${escapar(p.arq)}">Página ${p.pg}</button></li>`).join('')}</ul></details>` : r.pronto ? '' : '<small>Preparando os pontos desta aula. Na primeira vez, leva cerca de um minuto.</small>'}`;
    if (!r.pronto) esperaDosPontos = setTimeout(antes, 2500);
  }
  let esperaDaDigitacao;
  const digitou = (v) => {
    clearTimeout(esperaDaDigitacao);
    esperaDaDigitacao = setTimeout(() => procurar(v, '#nospdfs', 'Dentro dos seus PDFs'), 250);
  };
  const depois = (V, ARG) => {
    visto = V === 'sessao' && aulaAtual ? aulaAtual.i : -1;
    document.body.classList.toggle('imersa', V === 'sessao');
    if (V === 'aula') antes();
    if (V === 'topico' && document.querySelector('#nospdfs')) {
      const t = nomes.get(ARG[1]);
      procurar(
        t?.guia?.termos ||
          ctx.perfil.materias.find((m) => m.id === ARG[0])?.topicos?.find((y) => y.id === ARG[1])?.nome ||
          '',
        '#nospdfs',
        'Nos seus PDFs',
        4,
      );
    }
    if (V === 'buscar') digitou(document.querySelector('#busca').value);
  };
  const andar = () => {
    aulaAtual.i++;
    aulaAtual.vira = false;
    aulaAtual.rev = 0;
    guarda();
    desenhar();
    scrollTo(0, 0);
    document.querySelector('.go')?.focus({ preventScroll: true });
  };
  const acoes = {
    guiar: (x) => {
      if (ctx.bloco) return avisar('Termine o bloco de foco antes.');
      const [m, t, c] = x.split(':');
      const nome = ctx.perfil.materias.find((y) => y.id === m).topicos.find((y) => y.id === t).nome;
      if (!aulaAtual || aulaAtual.topico !== t || aulaAtual.dia !== hoje())
        aulaAtual = {
          ...nucleo.montarSessao(ctx.perfil, ctx.base(), guiaDe(t), { materia: m, topico: t, nome }, hoje(), !!c),
          antes: dominio().get(t)?.pct || 0,
        };
      mexeu = Date.now();
      guarda();
      irPara('sessao');
    },
    continuaraula: () => irPara('sessao'),
    largaraula: () => {
      aulaAtual = null;
      guarda();
      desenhar();
    },
    gprox: andar,
    gvolta: () => {
      aulaAtual.i--;
      aulaAtual.rev = 0;
      guarda();
      desenhar();
    },
    gvira: () => {
      aulaAtual.vira = !aulaAtual.vira;
      desenhar();
    },
    grev: () => {
      aulaAtual.rev = (aulaAtual.rev || 0) + 1;
      guarda();
      desenhar();
    },
    gnota: (x) => {
      nucleo.responderCartao(ctx.perfil, etapa().id, +x, hoje());
      salvar();
      andar();
    },
    gresp: (x) => {
      nucleo.responderSessao(ctx.perfil, aulaAtual, +x, hoje());
      guarda();
      salvar();
      desenhar();
      document.querySelector('.go')?.focus({ preventScroll: true });
    },
    gfim: () => {
      const t = document.querySelector('#g-frase').value.trim();
      const s = nucleo.placar(aulaAtual);
      const m = ctx.perfil.materias.find((y) => y.id === aulaAtual.materia);
      if (!m) {
        aulaAtual = null;
        guarda();
        return irPara('hoje');
      }
      if (t) {
        let n = ctx.perfil.notas.find((y) => y.topico === aulaAtual.topico && y.materia === aulaAtual.materia);
        if (!n)
          ctx.perfil.notas.push(
            (n = {
              id: novoId(),
              titulo: aulaAtual.nome,
              texto: '',
              materia: aulaAtual.materia,
              topico: aulaAtual.topico,
              dia: hoje(),
            }),
          );
        n.texto += (n.texto ? '\n' : '') + t;
        n.em = Date.now();
      }
      nucleo.registrar(ctx.perfil, {
        materia: aulaAtual.materia,
        topico: aulaAtual.topico,
        min: aulaAtual.seg / 60,
        dia: aulaAtual.dia,
        concluiu: s.passou,
      });
      const pr = nucleo.proximo(m);
      resumoFinal = {
        ...s,
        nome: aulaAtual.nome,
        materia: aulaAtual.materia,
        topico: aulaAtual.topico,
        seg: aulaAtual.seg,
        antes: aulaAtual.antes,
        prox: pr && pr.id !== aulaAtual.topico && temAula(pr.id) ? { id: pr.id, nome: pr.nome } : null,
      };
      aulaAtual = null;
      guarda();
      salvar();
      irPara('fimaula');
    },
    concluirassunto: (x) => {
      const [m, t] = x.split(':');
      const y = ctx.perfil.materias.find((z) => z.id === m).topicos.find((z) => z.id === t);
      y.feito = hoje();
      y.em = Date.now();
      salvar();
      irPara('hoje');
      avisar('Assunto concluído.');
    },
    // Conferência: escrever, comparar com o material, responder. O que errar vira cartão.
    testaraula: (x) => {
      const [m, i] = x.split(':');
      const o = ctx.aulaAberta();
      ctx.lembra = { materia: m, topico: i, nome: o.nome, arqs: o.arqs.filter((y) => y.t === 'pdf').map((y) => y.p) };
      irPara('recordar');
    },
    conferir: async () => {
      const r = ctx.lembra;
      const t = document.querySelector('#r-txt').value.trim();
      r.texto = t;
      if (t) {
        let n = ctx.perfil.notas.find((y) => y.topico === r.topico && y.materia === r.materia);
        if (!n)
          ctx.perfil.notas.push(
            (n = { id: novoId(), titulo: r.nome, materia: r.materia, topico: r.topico, dia: hoje() }),
          );
        n.texto = t;
        n.em = Date.now();
        salvar();
      }
      await preparar(r);
      if (ctx.lembra !== r || ctx.tela !== 'recordar') return;
      if (r.pts.length) {
        r.fase = 'pontos';
        desenhar();
        scrollTo(0, 0);
      } else {
        r.fase = 'pontos';
        acoes.posseguir();
      }
    },
    posseguir: () => {
      const r = ctx.lembra;
      if (r.fase === 'pontos') {
        r.i = 0;
        r.certas = r.novos = 0;
        r.fase = r.q.length ? 'q' : 'fim';
      } else if (++r.i >= r.q.length) r.fase = 'fim';
      r.resp = null;
      desenhar();
      scrollTo(0, 0);
    },
    posresp: (x) => {
      const r = ctx.lembra;
      const y = r.q[r.i];
      if (r.resp != null) return;
      r.resp = +x;
      if (r.resp === 0) r.certas++;
      else if (!ctx.perfil.cartoes.some((c) => c.p === y.p)) {
        ctx.perfil.cartoes.push({
          id: 'm-' + novoId(),
          p: y.p,
          r: `${y.o[0]}. ${y.e}`,
          dia: hoje(),
          topico: r.materia,
        });
        r.novos++;
        ctx.perfil.config = Date.now();
        salvar();
      } else r.novos++;
      if (r.resp && y.n) {
        const m = ctx.perfil.materias.find((z) => z.id === r.materia);
        (m.sei ||= {})[y.n] = 'v';
        m.em = Date.now();
        r.rever = (r.rever || 0) + 1;
        salvar();
      }
      desenhar();
      document.querySelector('.go')?.focus({ preventScroll: true });
    },
    diagnostico: (x) => {
      const ms = x
        .split(',')
        .map((i) => ctx.perfil.materias.find((m) => m.id === i))
        .filter(Boolean);
      const g = nucleo.gruposDiagnostico(ms, ctx.base(), dominio());
      if (!g.length) return avisar('Não há assunto novo para testar aqui.');
      ctx.comecarSim(`Teste: ${ms.length > 1 ? 'o que já sei' : ms[0].nome}`, g, g.length * 2, { diag: true });
    },
    marcarsabidos: (x) => {
      let n = 0;
      for (const t of x.split(','))
        for (const m of ctx.perfil.materias) {
          const y = m.topicos?.find((z) => z.id === t);
          if (y && !y.feito) {
            y.feito = hoje();
            y.em = Date.now();
            n++;
          }
        }
      ctx.perfil.config = Date.now();
      salvar();
      desenhar();
      avisar(`${n} ${n === 1 ? 'assunto marcado' : 'assuntos marcados'} como já estudado${n === 1 ? '' : 's'}.`);
    },
    ritmopos: (x) => {
      const [pl, j] = x.split(':');
      for (const m of ctx.perfil.materias.filter((y) => y.plano === pl && y.tipo === 'aulas')) {
        m.rapida = j === 'rapida' || j === 'forca';
        m.forca = j === 'forca';
        m.em = Date.now();
      }
      if (j === 'veloz') ctx.perfil.ajustes.veloz = 1.5;
      if (j === 'normal') ctx.perfil.ajustes.veloz = 1;
      ctx.perfil.config = Date.now();
      salvar();
      desenhar();
      avisar('Plano refeito com este jeito.');
    },
    abrirpg: (x) => {
      const k = x.indexOf('|');
      const pg = +x.slice(0, k);
      const p = x.slice(k + 1);
      const o = ctx.achar(p);
      if (!o) return avisar('Não achei este arquivo.');
      ctx.perfil.onde[p] = { ...ctx.perfil.onde[p], pg, em: Date.now() };
      ctx.abrirAula(o.c, o.i, p);
    },
  };
  const sabidos = (s) => {
    const b = new Map(ctx.base().questoes.map((y) => [y.id, y.topico]));
    const t = {};
    for (const [y, r] of s.itens) {
      const z = (t[b.get(y)] ||= [0, 0]);
      z[0]++;
      if (r === 0) z[1]++;
    }
    const nf = new Set(
      ctx.perfil.materias
        .flatMap((m) => m.topicos || [])
        .filter((y) => !y.feito)
        .map((y) => y.id),
    );
    return Object.entries(t)
      .filter(([k, [n, ok]]) => n >= 2 && n === ok && nf.has(k))
      .map(([k]) => k);
  };
  const pulso = () => {
    const t = Date.now();
    const d = (t - ultimoPulso) / 1000;
    ultimoPulso = t;
    if (aulaAtual && ctx.perfil && ctx.tela === 'sessao' && !document.hidden && t - mexeu < 18e4) {
      aulaAtual.seg += Math.min(5, d);
      if (Math.round(aulaAtual.seg) % 5 === 0) guarda();
    }
  };
  addEventListener('pointerdown', () => (mexeu = Date.now()));
  addEventListener('keydown', () => (mexeu = Date.now()));
  const abrir = () => {
    resumoFinal = null;
    dominioGuardado = null;
    try {
      aulaAtual = JSON.parse(localStorage.getItem(chave()));
    } catch {
      aulaAtual = null;
    }
    if (
      aulaAtual &&
      !ctx.perfil.materias.some(
        (m) =>
          m.id === aulaAtual.materia && m.topicos?.some((t) => t.id === aulaAtual.topico) && temAula(aulaAtual.topico),
      )
    ) {
      aulaAtual = null;
      guarda();
    }
  };
  return {
    telas,
    acoes,
    prazo,
    mapa,
    selo,
    temAula,
    guiaDe,
    sabidos,
    depois,
    digitou,
    pulso,
    abrir,
    aberta: () => aulaAtual,
  };
}
