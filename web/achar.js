// Achar material: procura áudio, leitura e artigos do assunto, e guarda o que a pessoa escolher.
import * as nucleo from './nucleo.js';
const NOMES = { audio: 'Para ouvir', video: 'Para assistir', ler: 'Para ler', artigos: 'Para aprofundar' };
export function achador(ctx) {
  const { escapar, novoId, irPara, avisar, desenhar, salvar } = ctx;
  let alvo = null;
  let resultados = {};
  let buscaAtual = 0;
  const materiaPorId = (i) => ctx.perfil.materias.find((m) => m.id === i);
  const contexto = (m) => {
    if (!m) return '';
    const p = ctx.perfil.planos.find((y) => y.id === m.plano && y.foco);
    return `${p ? p.nome.split(/[:,]/)[0] : ''} ${m.nome}`.trim();
  };
  const nomeAlvo = (x) => {
    const [m, t] = x.split(':');
    const q = materiaPorId(m);
    return (
      q && {
        materia: m,
        topico: t,
        nome:
          nucleo.pedeReforco(ctx.perfil, ctx.hoje(), ctx.base(), 99).find((y) => y.materia === m && y.topico === t)
            ?.nome ||
          q.topicos?.find((y) => y.id === t)?.nome ||
          nucleo.proximo(q)?.nome ||
          q.nome,
        ctx: contexto(q),
      }
    );
  };
  const configuracao = (tipo) => ({
    assunto: alvo.nome,
    contexto: alvo.ctx,
    bloco: ctx.perfil.bloco,
    tipo,
    gosto: ctx.perfil.gosto || {},
    fora: ctx.perfil.foraMat || [],
  });
  const externo = (u, t, k = 'alt') =>
    `<a class="${k} bt" href="${escapar(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  // A ordem segue o jeito de aprender que a pessoa marcou no perfil.
  const ordem = () => {
    const j = ctx.perfil.jeito;
    const v = {
      video: j.includes('Vídeos'),
      audio: j.includes('Áudio para revisar'),
      ler: j.includes('Textos curtos'),
      artigos: false,
    };
    const l = ['video', 'ler', 'audio', 'artigos'];
    return [...l.filter((k) => v[k]), ...l.filter((k) => !v[k])];
  };
  const daqui = () =>
    ctx.perfil.guardados.filter(
      (g) => alvo && (alvo.topico ? g.materia === alvo.materia && g.topico === alvo.topico : g.nome === alvo.nome),
    );
  const item = (tipo, x, k) =>
    `<div class="ac-item"><div><b>${escapar(x.t)}</b><small>${escapar([x.autor, x.ano, tipo === 'audio' && !x.por && x.min ? x.min + ' min' : '', x.por].filter(Boolean).join(' · '))}</small>${x.d && tipo === 'ler' ? `<p>${escapar(x.d.slice(0, 180))}${x.d.length > 180 ? '…' : ''}</p>` : ''}</div><div class="row">${x.som ? `<button class="alt" data-f="actocar" data-x="${tipo}:${k}">Ouvir aqui</button>` : externo(x.u, 'Abrir')}<button data-f="acguardar" data-x="${tipo}:${k}">Guardar</button><button data-f="acfora" data-x="${tipo}:${k}">Não serve</button></div></div>`;
  const guardado = (g) =>
    `<div class="ac-item ${g.visto ? 'pv-ok' : ''}"><div><b>${escapar(g.t)}</b><small>${escapar([NOMES[g.tipo], g.autor, g.min ? g.min + ' min' : ''].filter(Boolean).join(' · '))}</small></div><div class="row">${g.som ? `<button class="alt" data-f="actocar" data-x="g:${g.id}">Ouvir aqui</button>` : externo(g.u, 'Abrir')}<button data-f="acvisto" data-x="${g.id}">${g.visto ? 'Já vi ✓' : 'Já vi'}</button><button data-f="actirar" data-x="${g.id}">Tirar</button></div></div>`;
  const secao = (tipo) => {
    if (tipo === 'video')
      return `<section class="stackd"><h2>${NOMES.video}</h2><p>O app abre o YouTube já com a pesquisa certa e vídeos ${ctx.perfil.bloco >= 40 ? 'longos' : 'curtos'}, como o seu tempo de estudo pede. Gostou de um? Cole o link aqui para guardar.</p><div class="row">${externo(nucleo.buscaVideo(alvo.nome, alvo.ctx, ctx.perfil.bloco), 'Procurar vídeos', 'go')}</div><div class="fields"><label class="larga">Link do vídeo<input id="ac-link" maxlength="300" placeholder="https://www.youtube.com/watch?v=…"></label><button class="alt" data-f="aclink">Guardar vídeo</button></div></section>`;
    const r = resultados[tipo];
    return `<section class="stackd"><h2>${NOMES[tipo]}</h2>${!r ? '<p role="status">Procurando…</p>' : r.erro ? '<p>Não consegui procurar agora. Confira a internet.</p><div><button class="alt" data-f="acdenovo">Tentar de novo</button></div>' : r.l.length ? `<div>${r.l.map((x, k) => item(tipo, x, k)).join('')}</div>` : `<p>Não achei nada bom o bastante sobre este assunto.</p>${tipo === 'audio' ? '' : `<div class="row">${externo('https://www.google.com/search?hl=pt-BR&q=' + encodeURIComponent(nucleo.pesquisas(alvo.nome, alvo.ctx)[0] + (tipo === 'artigos' ? ' artigo pdf' : ' resumo')), 'Procurar no Google')}</div>`}`}</section>`;
  };
  const telas = {
    achar() {
      if (!ctx.temRede) return '<h1>Achar material</h1><p>Por enquanto, só no computador.</p>';
      const l = nucleo.pedeReforco(ctx.perfil, ctx.hoje(), ctx.base());
      if (!alvo && l.length) alvo = nomeAlvo(`${l[0].materia}:${l[0].topico}`);
      const g = daqui();
      const todos = ctx.perfil.guardados.filter((y) => !g.includes(y));
      return `<div><h1>Achar material</h1><p>O app procura pelo seu assunto e coloca na frente o que combina com o seu tempo e o seu jeito de aprender.</p></div>
${l.length ? `<section class="stackd"><h2>Sugestões para você</h2><div class="row">${l.map((y) => `<button class="chip ac-chip" data-f="acalvo" data-x="${y.materia}:${y.topico}" aria-pressed="${alvo?.materia === y.materia && alvo?.topico === y.topico}">${escapar(nucleo.assuntoLimpo(y.nome))}<small>${escapar(y.por)}</small></button>`).join('')}</div></section>` : ''}
<div class="fields"><label class="larga">Ou procure outro assunto<input id="ac-q" maxlength="90" placeholder="Ex.: regra de três"></label><button class="alt" data-f="acbuscar">Procurar</button></div>
${alvo ? `<div><h2 class="ac-alvo">${escapar(nucleo.assuntoLimpo(alvo.nome))}</h2>${alvo.ctx ? `<small>${escapar(alvo.ctx)}</small>` : ''}</div>${g.length ? `<section class="stackd"><h2>Guardados deste assunto</h2><div>${g.map(guardado).join('')}</div></section>` : ''}${ordem().map(secao).join('')}${alvo.topico && materiaPorId(alvo.materia)?.topicos ? `<section class="stackd"><h2>Para testar o que aprendeu</h2><div class="row"><button class="alt" data-f="ir" data-x="topico:${alvo.materia}:${alvo.topico}">Questões e anotações deste assunto</button></div></section>` : ''}` : '<p>Escolha um foco ou escreva um assunto.</p>'}
${todos.length ? `<details data-id="ac-todos" ${ctx.abertos.has('ac-todos') ? 'open' : ''}><summary><h3>Guardados de outros assuntos</h3><span>${todos.length}</span></summary><div>${todos.map(guardado).join('')}</div></details>` : ''}
<small>Fontes: Wikipédia, Wikilivros, podcasts do catálogo da Apple e artigos abertos do OpenAlex. Só o nome do assunto sai do computador. O app escolhe pelo título e não confere se o conteúdo está certo.</small>`;
    },
  };
  // Tenta da pesquisa mais exata para a mais aberta e para quando tem bastante coisa boa.
  async function procurar(fontes, tipo) {
    const l = [];
    let falhas = 0;
    let n = 0;
    const de = alvo;
    for (const q of nucleo.pesquisas(de.nome, de.ctx)) {
      for (const f of fontes) {
        n++;
        try {
          l.push(...(await ctx.api('GET', `achar/${f}/${encodeURIComponent(q)}`)).itens);
        } catch {
          falhas++;
        }
      }
      if (de !== alvo) return;
      if (nucleo.ordenar(l, configuracao(tipo)).length >= 4) break;
    }
    resultados[tipo] =
      falhas === n ? { erro: true, bruto: [], l: [] } : { bruto: l, l: nucleo.ordenar(l, configuracao(tipo)) };
  }
  const refaz = () => {
    for (const [k, r] of Object.entries(resultados)) if (r && !r.erro) r.l = nucleo.ordenar(r.bruto, configuracao(k));
  };
  const desenha = () => {
    const e = document.activeElement;
    const q = e && /^ac-(q|link)$/.test(e.id) ? [e.id, e.value] : null;
    const w = ['ac-q', 'ac-link'].map((k) => [k, document.getElementById(k)?.value]);
    desenhar();
    for (const [k, v] of w) {
      const y = document.getElementById(k);
      if (y && v) y.value = v;
    }
    if (q) document.getElementById(q[0])?.focus();
  };
  function depois(v) {
    if (v !== 'achar' || !ctx.temRede || !alvo || alvo.pedido) return;
    alvo.pedido = true;
    resultados = {};
    const eu = ++buscaAtual;
    for (const [f, t] of [
      [['audio'], 'audio'],
      [['wiki', 'livros'], 'ler'],
      [['artigos'], 'artigos'],
    ])
      procurar(f, t).then(() => {
        if (eu === buscaAtual && ctx.tela === 'achar') desenha();
      });
  }
  const pega = (x) => {
    const [t, k] = x.split(/:(.*)/s);
    return t === 'g' ? ctx.perfil.guardados.find((y) => y.id === k) : { ...resultados[t].l[+k], tipo: t };
  };
  const voto = (f, n) => {
    if (f) {
      ctx.perfil.gosto ||= {};
      ctx.perfil.gosto[f] = Math.max(-3, Math.min(3, (ctx.perfil.gosto[f] || 0) + n));
    }
  };
  const guarda = (o) => {
    if (ctx.perfil.guardados.some((g) => g.u === o.u && g.topico === alvo.topico && g.nome === alvo.nome))
      return avisar('Este já está guardado.');
    ctx.perfil.guardados.push({
      id: novoId(),
      materia: alvo.materia || '',
      topico: alvo.topico || '',
      nome: alvo.nome,
      dia: ctx.hoje(),
      em: Date.now(),
      ...o,
    });
    ctx.perfil.config = Date.now();
    salvar();
    desenha();
    avisar('Guardado neste assunto.');
  };
  const acoes = {
    acalvo: (x) => {
      alvo = nomeAlvo(x);
      if (ctx.tela === 'achar') desenhar();
      else irPara('achar');
      scrollTo(0, 0);
    },
    acbuscar: () => {
      const q = document.querySelector('#ac-q').value.trim();
      if (q.length < 2) return avisar('Escreva um assunto.');
      alvo = { nome: q, ctx: '', materia: '', topico: '' };
      desenhar();
    },
    acdenovo: () => {
      alvo.pedido = false;
      desenhar();
    },
    acguardar: (x) => {
      const { nota, por, d, cit, ano, ...o } = pega(x);
      voto(o.autor, 1);
      refaz();
      guarda(o);
    },
    acfora: (x) => {
      const o = pega(x);
      (ctx.perfil.foraMat ||= []).push(o.u);
      ctx.perfil.foraMat = ctx.perfil.foraMat.slice(-300);
      voto(o.autor, /^Wiki/.test(o.autor) ? 0 : -1);
      refaz();
      ctx.perfil.config = Date.now();
      salvar();
      desenha();
      avisar('Tirado. As próximas sugestões levam isso em conta.');
    },
    aclink: async () => {
      const e = document.querySelector('#ac-link');
      const v = nucleo.idVideo(e.value);
      if (!v) return avisar('Cole o link de um vídeo do YouTube.');
      const de = alvo;
      let o;
      try {
        o = await ctx.api('GET', 'achar/video/' + v);
      } catch {
        o = { t: 'Vídeo do YouTube', autor: '' };
      }
      if (de !== alvo) return;
      const y = document.querySelector('#ac-link');
      if (y) y.value = '';
      guarda({ ...o, tipo: 'video', u: 'https://www.youtube.com/watch?v=' + v });
    },
    acvisto: (i) => {
      const g = ctx.perfil.guardados.find((y) => y.id === i);
      g.visto = g.visto ? '' : ctx.hoje();
      g.em = Date.now();
      ctx.perfil.config = Date.now();
      salvar();
      desenha();
    },
    actirar: (i) => {
      ctx.perfil.guardados = ctx.perfil.guardados.filter((g) => g.id !== i);
      ctx.tirar(i);
      ctx.perfil.config = Date.now();
      salvar();
      desenha();
    },
    // O tocador fica fora da tela principal: continua enquanto a pessoa navega ou anota.
    actocar: (x) => {
      const o = pega(x);
      acoes.acparar();
      const b = document.createElement('div');
      b.id = 'tocador';
      b.innerHTML = `<div><b>${escapar(o.t)}</b><small>${escapar(o.autor)}</small></div><audio controls autoplay src="${escapar(o.som)}"></audio><button data-f="acparar">Fechar</button>`;
      b.querySelector('audio').addEventListener('error', () => avisar('Este áudio não abriu. Tente outro.'));
      document.body.append(b);
      document.body.classList.add('tocando');
    },
    acparar: () => {
      document.querySelector('#tocador')?.remove();
      document.body.classList.remove('tocando');
    },
  };
  return {
    telas,
    acoes,
    depois,
    abrir: () => {
      alvo = null;
      resultados = {};
      acoes.acparar();
    },
    doTopico: (m, t) => ctx.perfil.guardados.filter((g) => g.materia === m && g.topico === t),
    guardado,
  };
}
