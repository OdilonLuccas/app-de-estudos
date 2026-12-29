// Quando o app não tem aula de um assunto, monta uma com texto aberto da internet. A pessoa vê antes de usar.
import * as nucleo from './nucleo.js';
import { aulaDeTexto, comTermos, juntarAulas, roteiro } from './montar.js';
// Acha os textos para um assunto. ler(site, título) devolve a página; buscar(fonte, termo) devolve { itens }.
export function procurador(ler, buscar) {
  const siteDe = (x) => (x.autor === 'Wikilivros' ? 'wikibooks' : 'wikipedia');
  const um = async (nome, ctx) => {
    const p = await ler('wikipedia', nome).catch(() => null);
    return p && nucleo.serveDireto(p, nome, ctx) ? { site: 'wikipedia', t: p.t, autor: p.autor } : null;
  };
  // Um pedido só quando existe verbete com o nome do assunto. "Ossos e articulações" tenta os dois nomes.
  async function direto(nome, ctx) {
    const n = nucleo.assuntoLimpo(nome);
    const a = await um(n, ctx);
    if (a) return [a];
    const l = n
      .split(/\s+e\s+|,\s*/)
      .map((x) => x.trim())
      .filter((x) => x.length > 3);
    if (l.length < 2 || l.length > 3 || l.some((x) => x.split(' ').length > 3)) return [];
    const r = [];
    for (const x of l.slice(0, 2)) {
      const y = await um(x[0].toUpperCase() + x.slice(1), ctx);
      if (y && !r.some((z) => z.t === y.t)) r.push(y);
    }
    return r.length === 2 ? [{ ...r[0], com: r[1] }] : [];
  }
  async function candidatos(nome, ctx) {
    const cfg = { assunto: nome, contexto: ctx, tipo: 'ler' };
    const l = [];
    let falhas = 0;
    let n = 0;
    for (const f of ['wiki', 'livros'])
      for (const q of nucleo.pesquisas(nome, ctx)) {
        if (nucleo.ordenar(l, cfg, 6).length >= 2) break;
        n++;
        try {
          l.push(...(await buscar(f, q)).itens);
        } catch {
          falhas++;
        }
      }
    if (n && falhas === n) throw new Error('rede');
    return nucleo.ordenar(l, cfg, 6).map((x) => ({ site: siteDe(x), t: x.t, autor: x.autor }));
  }
  // A aula de um candidato, com as definições dos termos quando a fonte responder.
  async function aula(p, c, nome, ctx, termos) {
    if (c.parte == null && !c.com && !nucleo.mesmaArea(p, nome, ctx)) return null;
    let r = aulaDeTexto(p, { parte: c.parte || '' });
    if (c.com) {
      const o = await ler(c.com.site, c.com.t)
        .then((x) => aulaDeTexto(x))
        .catch(() => null);
      r = r && o ? juntarAulas(r, o) : r || o;
    }
    if (r?.pedir.length > 3) {
      try {
        r = comTermos(r, (await termos(r.pedir.join('|'))).itens);
      } catch {
        /* a aula vale sem as definições */
      }
    }
    return r?.questoes.length >= 2 ? r : null; // sem perguntas não é aula
  }
  return { direto, candidatos, aula };
}
export function montador(ctx) {
  const { escapar, rico, novoId, irPara, avisar, salvar, desenhar } = ctx;
  let pedido = null;
  let pedidoAtual = 0;
  const materiaPorId = (i) => ctx.perfil.materias.find((m) => m.id === i);
  const SEM_ASSUNTOS = 'Primeiro assunto';
  const contexto = (m) => {
    const p = ctx.perfil.planos.find((y) => y.id === m.plano && y.foco);
    return `${p ? p.nome.split(/[:,]/)[0] : ''} ${m.nome}`.trim();
  };
  const ler = async (site, t) => ctx.api('GET', `achar/pagina/${encodeURIComponent(site + ':' + t)}`);
  const { direto, candidatos, aula } = procurador(ler, (f, q) => ctx.api('GET', `achar/${f}/${encodeURIComponent(q)}`));
  // Tenta os textos do mais provável para o menos, até um render aula ou lista.
  async function tentar(serve, de = 0) {
    const e = pedido;
    const eu = ++pedidoAtual;
    e.fase = 'lendo';
    desenhar();
    for (let i = de; i < e.cand.length; i++) {
      let p;
      try {
        p = await ler(e.cand[i].site, e.cand[i].t);
      } catch {
        continue;
      }
      if (eu !== pedidoAtual || e !== pedido) return;
      const r = await serve(p, e.cand[i]);
      if (eu !== pedidoAtual || e !== pedido) return;
      if (r) {
        Object.assign(e, { fase: 'pronto', i, pagina: p, r });
        return desenha();
      }
    }
    if (eu !== pedidoAtual || e !== pedido) return;
    if (!e.pesquisou) {
      e.pesquisou = true;
      const ja = e.cand.length;
      try {
        const c = await candidatos(e.busca, e.buscaCtx);
        if (eu !== pedidoAtual || e !== pedido) return;
        e.cand.push(...c.filter((y) => !e.cand.some((z) => z.site === y.site && z.t === y.t)));
      } catch {
        /* fica com o que já tem */
      }
      if (e.cand.length > ja) return tentar(serve, ja);
    }
    if (eu !== pedidoAtual || e !== pedido) return;
    e.fase = 'nada';
    desenha();
  }
  const desenha = () => {
    if (['montar', 'roteiro'].includes(ctx.tela)) desenhar();
  };
  async function comecar(nome, area, serve, fixo) {
    const e = pedido;
    const eu = ++pedidoAtual;
    Object.assign(e, { fase: 'procurando', busca: nome, buscaCtx: area, serve, cand: [], pesquisou: false });
    desenhar();
    try {
      e.cand = fixo ? [fixo] : await direto(nome, area);
      if (e !== pedido || eu !== pedidoAtual) return;
      if (!e.cand.length) {
        e.pesquisou = true;
        const c = await candidatos(nome, area);
        if (e !== pedido || eu !== pedidoAtual) return;
        e.cand = c;
      }
    } catch {
      if (e !== pedido || eu !== pedidoAtual) return;
      e.fase = 'erro';
      return desenha();
    }
    if (!e.cand.length) {
      e.fase = 'nada';
      return desenha();
    }
    tentar(serve);
  }
  const serveAula = (p, c) =>
    aula(p, c, pedido.busca, pedido.buscaCtx, (l) => ctx.api('GET', `achar/termos/${encodeURIComponent(l)}`));
  const serveLista = (p) => {
    const l = roteiro(p);
    return l.length ? l : null;
  };
  const estado = () =>
    pedido.fase === 'procurando' || pedido.fase === 'lendo'
      ? `<p role="status">${pedido.fase === 'lendo' ? 'Lendo e montando…' : 'Procurando um bom texto…'}</p>`
      : pedido.fase === 'erro'
        ? '<p>Não consegui falar com a fonte agora. Confira a internet ou tente de novo em um minuto. O resto do app continua funcionando.</p><div><button class="go" data-f="mtdenovo">Tentar de novo</button></div>'
        : pedido.fase === 'nada'
          ? '<p>Não achei um texto aberto bom o bastante para isto. Tente outras palavras, de preferência o nome mais conhecido do assunto.</p>' +
            (pedido.topico
              ? `<div class="row"><button class="alt" data-f="acalvo" data-x="${pedido.materia}:${pedido.topico}">Achar vídeos e textos</button><button class="alt" data-f="abririmportar" data-x="${pedido.topico}">Criar questões com IA</button></div>`
              : '')
          : '';
  const outra = () =>
    ['procurando', 'lendo'].includes(pedido.fase)
      ? ''
      : `<section class="stackd"><h2>Procurar com outras palavras</h2><div class="fields"><label class="larga">Assunto<input id="mt-q" maxlength="90" value="${escapar(pedido.busca)}"></label><button class="alt" data-f="mtbuscar">Procurar</button></div></section>`;
  const credito = (f) =>
    `<small class="mt-cred">Texto de <a href="${escapar(f.u)}" target="_blank" rel="noopener noreferrer">${escapar(f.autor)}: ${escapar(f.t)}</a>${f.mais ? ` e <a href="${escapar(f.mais.u)}" target="_blank" rel="noopener noreferrer">${escapar(f.mais.t)}</a>` : ''}${f.verbetes ? ', com definições dos verbetes da Wikipédia' : ''}, licença CC BY-SA. O app escolheu e organizou as frases sozinho, e ninguém revisou. Confira antes de usar em prova, trabalho ou cuidado de saúde.</small>`;
  const telas = {
    montar(a, b) {
      const m = materiaPorId(a);
      const t = m?.topicos?.find((y) => y.id === b);
      if (!t || !ctx.temRede)
        return '<h1>Este assunto não está mais aqui</h1><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button>';
      if (!pedido || pedido.topico !== b)
        return `<h1>${escapar(t.nome)}</h1><button class="go" data-f="mtabrir" data-x="${a}:${b}">Montar aula com a internet</button>`;
      const g = pedido.fase === 'pronto' && pedido.r.guia;
      return `<button class="volta" data-f="ir" data-x="topico:${a}:${b}">← ${escapar(t.nome)}</button><h1>${g ? 'Sua aula está pronta' : 'Montando a aula'}</h1>${estado()}${g ? `<section class="stackd"><p>Feita com o texto <b>${escapar(g.fonte.t)}</b>${g.fonte.mais ? ` e <b>${escapar(g.fonte.mais.t)}</b>` : ''}${g.fonte.parte ? `, parte ${escapar(g.fonte.parte)}` : ''}. É sobre o que você quer estudar? Se não for, tente outro.</p><p>${g.passos.length} partes, ${pedido.r.questoes.length} questões e ${pedido.r.cartoes.length} cartões.</p><div class="row"><button class="go" data-f="mtusar" data-x="${a}:${b}">Usar e começar</button>${pedido.i + 1 < pedido.cand.length || !pedido.pesquisou ? '<button class="alt" data-f="mtoutro">Tentar outro texto</button>' : ''}<button class="alt" data-f="abririmportar" data-x="${b}">Criar questões com IA</button></div></section><article class="guia">${g.passos.map((p) => `<h3>${escapar(p.t)}</h3><p>${rico(p.x)}</p>`).join('')}</article>${credito(g.fonte)}` : ''}${outra()}`;
    },
    roteiro(a) {
      const m = materiaPorId(a);
      if (!m?.topicos || !ctx.temRede)
        return '<h1>Esta matéria não está mais aqui</h1><button class="go" data-f="ir" data-x="meufoco">Voltar para Meu foco</button>';
      if (!pedido || pedido.materia !== a || pedido.topico)
        return `<h1>${escapar(m.nome)}</h1><button class="go" data-f="mtroteiro" data-x="${a}">Montar a lista com a internet</button>`;
      const l = pedido.fase === 'pronto' && pedido.r;
      const tem = new Set(m.topicos.map((t) => nucleo.semAcento(t.nome)));
      return `<button class="volta" data-f="ir" data-x="materia:${a}">← ${escapar(m.nome)}</button><h1>${l ? 'O que estudar' : 'Montando a lista de assuntos'}</h1>${estado()}${l ? `<section class="stackd"><p>Achei ${l.length} assuntos de ${escapar(pedido.pagina.t)}. Desmarque o que não quer. Cada um vira uma aula quando você abrir.</p><div>${l.map((x, i) => `<label class="top1"><input type="checkbox" class="mt-p" value="${i}" ${tem.has(nucleo.semAcento(x.nome)) ? '' : 'checked'}><span>${escapar(x.nome)}</span></label>`).join('')}</div><div class="row"><button class="go" data-f="mtlista" data-x="${a}">Adicionar assuntos</button>${pedido.i + 1 < pedido.cand.length || !pedido.pesquisou ? '<button class="alt" data-f="mtoutro">Tentar outro texto</button>' : ''}</div></section>${credito({ ...pedido.pagina })}` : ''}${outra()}`;
    },
  };
  const acoes = {
    mtabrir: (x) => {
      const [a, b] = x.split(':');
      const m = materiaPorId(a);
      const t = m.topicos.find((y) => y.id === b);
      if (t.nome === SEM_ASSUNTOS) return acoes.mtroteiro(a);
      pedido = { materia: a, topico: b, ctx: contexto(m) };
      irPara(`montar:${x}`);
      comecar(t.nome, pedido.ctx, serveAula, t.de && !ctx.perfil.aulas[b] ? t.de : null);
    },
    mtroteiro: (a) => {
      pedido = { materia: a, topico: '', ctx: '' };
      irPara('roteiro:' + a);
      comecar(materiaPorId(a).nome, '', serveLista);
    },
    mtdenovo: () => comecar(pedido.busca, pedido.buscaCtx, pedido.serve),
    mtoutro: () => tentar(pedido.serve, pedido.i + 1),
    mtbuscar: () => {
      const q = document.querySelector('#mt-q').value.trim();
      if (q.length < 2) return avisar('Escreva um assunto.');
      comecar(q, '', pedido.serve);
    },
    mtusar: async (x) => {
      const [, b] = x.split(':');
      const r = pedido.r;
      const P = ctx.perfil;
      const velhas = P.questoes.filter((q) => q.auto && q.topico === b);
      const vc = P.cartoes.filter((c) => c.auto && c.topico === b);
      for (const q of [...velhas, ...vc]) ctx.tirar(q.id);
      P.questoes = [
        ...P.questoes.filter((q) => !velhas.includes(q)),
        ...r.questoes.map((q) => ({ id: 'q-' + novoId(), topico: b, ...q, auto: true, em: Date.now() })),
      ];
      P.cartoes = [
        ...P.cartoes.filter((c) => !vc.includes(c)),
        ...r.cartoes.map((c) => ({ id: 'm-' + novoId(), ...c, dia: ctx.hoje(), topico: b, auto: true })),
      ];
      P.aulas[b] = { guia: r.guia, em: Date.now() };
      P.config = Date.now();
      pedido = null;
      await salvar();
      ctx.guiar(x);
    },
    mtlista: (a) => {
      const m = materiaPorId(a);
      const ja = new Set(m.topicos.map((t) => nucleo.semAcento(t.nome)));
      const l = [...document.querySelectorAll('.mt-p:checked')]
        .map((e) => pedido.r[+e.value])
        .filter((y) => !ja.has(nucleo.semAcento(y.nome)));
      if (!l.length) return avisar('Marque pelo menos um assunto novo.');
      const de = { site: pedido.pagina.site, t: pedido.pagina.t, autor: pedido.pagina.autor };
      for (const t of m.topicos.filter((y) => y.nome === SEM_ASSUNTOS && !y.feito)) ctx.tirar(t.id);
      m.topicos = [
        ...m.topicos.filter((y) => y.nome !== SEM_ASSUNTOS || y.feito),
        ...l.map((y) => ({ id: novoId(), nome: y.nome, de: { ...de, parte: y.parte } })),
      ];
      pedido = null;
      ctx.perfil.config = Date.now();
      salvar();
      irPara('materia:' + a);
      avisar(`${l.length} assuntos adicionados.`);
    },
  };
  return {
    telas,
    acoes,
    credito,
    abrir: () => {
      pedido = null;
      pedidoAtual++;
    },
  };
}
