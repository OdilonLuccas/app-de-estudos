// Meu foco: escolher, criar, editar e trocar o que se estuda. A área não precisa ser a profissão.
import * as nucleo from './nucleo.js';
export const FOCOS = await (await fetch('focos.json')).json();
const CONCURSO = 'Concurso';
const ENEM = 'ENEM ou vestibular';
const ENSINO_MEDIO = 'Ensino médio';
const FACULDADE = 'Faculdade ou pós';
const POR_CONTA = 'Aprender por conta própria';
export const KITS = [
  {
    id: 'cz',
    nome: 'Concurso, começando do zero',
    d: 'Português, matemática, direito e informática',
    obj: [CONCURSO],
    foc: ['concurso'],
  },
  {
    id: 'cti',
    nome: 'Concurso de TI',
    d: 'Matérias comuns mais redes, segurança e suporte',
    obj: [CONCURSO],
    foc: ['concurso', 'redes'],
  },
  {
    id: 'cs',
    nome: 'Concurso de enfermagem',
    d: 'Matérias comuns mais enfermagem e SUS',
    obj: [CONCURSO],
    foc: ['concurso', 'enfermagem'],
  },
  { id: 'en', nome: 'ENEM completo', d: 'As quatro áreas e redação', obj: [ENEM, ENSINO_MEDIO], foc: ['enem'] },
  {
    id: 'em',
    nome: 'Reforço de matemática e português',
    d: 'A base, com calma',
    obj: [ENSINO_MEDIO, ENEM, POR_CONTA],
    foc: [],
    tri: ['mat', 'por'],
  },
  {
    id: 'tcc',
    nome: 'Trabalhos e TCC',
    d: 'Tema, citações, referências e apresentação',
    obj: [FACULDADE],
    foc: [],
    tri: ['fac'],
  },
  {
    id: 'prog',
    nome: 'Começar em programação',
    d: 'Lógica, web e inglês',
    obj: [POR_CONTA, FACULDADE],
    foc: ['programacao', 'ingles'],
  },
  { id: 'idi', nome: 'Falar inglês', d: 'Do básico às conversas do dia a dia', obj: [POR_CONTA], foc: ['ingles'] },
  {
    id: 'fin',
    nome: 'Cuidar do meu dinheiro',
    d: 'Contabilidade básica e finanças pessoais',
    obj: [POR_CONTA],
    foc: ['contabilidade'],
  },
  {
    id: 'arte',
    nome: 'Um hobby criativo',
    d: 'História da arte, desenho e fotografia',
    obj: [POR_CONTA],
    foc: ['artes', 'fotografia'],
  },
];
const plano = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const contar = (n, a, b) => `${n} ${n === 1 ? a : b}`;
export const pedidoFoco = (nome) => `Monte um roteiro de estudos em português do Brasil sobre: ${nome}.
Comece do básico e vá até o avançado. Use de 3 a 6 matérias, com 4 a 8 assuntos cada.
Responda só com a lista, neste formato:
# Nome da matéria
- Assunto
- Assunto`;
export function meuFoco(ctx) {
  const { escapar, barra, campo, novoId, irPara, avisar, mudou, desenhar, trilhas } = ctx;
  const materiaPorId = (i) => ctx.perfil.materias.find((m) => m.id === i);
  const focoPronto = (k) => FOCOS.find((f) => f.id === k);
  const volta = (x, t) => `<button class="volta" data-f="ir" data-x="${x}">← ${t}</button>`;
  const nomeDe = (d) => (d.trilha ? trilhas.find((t) => t.id === d.trilha).nome : d.nome);
  const assuntos = (d) => (d.trilha ? trilhas.find((t) => t.id === d.trilha).topicos.map((t) => t.nome) : d.topicos);
  const ligado = (f) =>
    `<article class="cx fc-meu"><button class="tit" data-f="ir" data-x="editarfoco:${f.id}">${escapar(f.nome)}</button><small>${contar(f.materias.length, 'matéria', 'matérias')}, ${f.pct}% concluído</small>${barra(f.pct)}<div class="row">${f.ativo ? '<button class="alt" data-f="fcpausar" data-x="' + f.id + '">Pausar</button>' : `<button class="go" data-f="fcso" data-x="${f.id}">Mudar para este</button><button class="alt" data-f="fcjunto" data-x="${f.id}">Estudar junto</button>`}<button data-f="ir" data-x="editarfoco:${f.id}">Editar</button></div></article>`;
  const telas = {
    meufoco() {
      const l = nucleo.focos(ctx.perfil);
      const on = l.filter((f) => f.ativo);
      const off = l.filter((f) => !f.ativo);
      return `<div><h1>Meu foco</h1><p>Escolha o que você quer estudar. Não precisa ser a sua profissão, e dá para trocar quando quiser.</p></div>
<section class="stackd"><h2>Estudando agora</h2>${on.length ? `<div class="grade">${on.map(ligado).join('')}</div>` : '<p>Nenhum foco ativo. Escolha um abaixo.</p>'}</section>
${off.length ? `<section class="stackd"><h2>Guardados</h2><p>Seu progresso continua salvo.</p><div class="grade">${off.map(ligado).join('')}</div></section>` : ''}
<section class="stackd"><h2>Novo foco</h2><label class="fc-busca">O que você quer estudar?<input id="fc-q" maxlength="60" autocomplete="off" placeholder="Ex.: enfermagem, violão, inglês"></label><div class="row" id="fc-criar" hidden><button class="go" data-f="fcvazio"></button></div><div class="grade fc-areas">${FOCOS.map(
        (f) => {
          const a = f.materias.filter((d) => d.trilha).length;
          return `<button class="cx fc-area" data-f="ir" data-x="novofoco:${f.id}" data-b="${plano([f.nome, f.busca, ...f.materias.flatMap((d) => [nomeDe(d), ...assuntos(d)])].join(' '))}"><b>${escapar(f.nome)}</b><small>${contar(f.materias.length, 'matéria', 'matérias')}${a ? `, ${contar(a, 'com aulas prontas', 'com aulas prontas')}` : ', em roteiro'}</small></button>`;
        },
      ).join('')}</div></section>
<label class="top1"><input type="checkbox" data-fe="lab" ${telas.vermenu() ? 'checked' : ''}><span>Mostrar o Laboratório de redes e suporte no menu</span></label>`;
    },
    novofoco(k) {
      const f = focoPronto(k);
      if (!f) return telas.meufoco();
      const tem = new Set(ctx.perfil.materias.flatMap((m) => (m.topicos || []).map((t) => t.id)));
      const outros = nucleo.focos(ctx.perfil).some((y) => y.ativo);
      return `${volta('meufoco', 'Meu foco')}<h1>${escapar(f.nome)}</h1><section class="stackd"><h2>O que entra</h2><p>Desmarque o que não quer. Depois dá para mudar tudo.</p><div>${f.materias
        .map((d, i) => {
          const ja = d.trilha && trilhas.find((t) => t.id === d.trilha).topicos.some((t) => tem.has(t.id));
          return `<div class="top1 alto"><input type="checkbox" class="fc-m" id="fm${i}" value="${i}" checked><label for="fm${i}"><b>${escapar(nomeDe(d))}</b><br><small>${d.trilha ? 'Com aulas e questões prontas. ' : ''}${ja ? 'Você já tem esta: o progresso continua. ' : ''}${escapar(assuntos(d).join(', '))}</small></label></div>`;
        })
        .join('')}</div></section>
<div class="fields"><label class="larga">Nome do foco<input id="fc-nome" maxlength="80" value="${escapar(f.nome)}"></label></div>${outros ? `<section class="stackd"><h2>E o que você já estuda?</h2><div class="row"><label class="radio"><input type="radio" name="fc-so" value="1" checked>Guardar e focar só neste</label><label class="radio"><input type="radio" name="fc-so" value="">Estudar junto</label></div></section>` : ''}<div><button class="go" data-f="fccriar" data-x="${k}">Começar este foco</button></div>`;
    },
    editarfoco(i = '') {
      const f = nucleo.focos(ctx.perfil).find((y) => y.id === i);
      if (!f) return `${volta('meufoco', 'Meu foco')}<h1>Este foco não existe mais</h1>`;
      return `${volta('meufoco', 'Meu foco')}<h1>${escapar(f.nome)}</h1>${i ? `<div class="fields">${campo('Nome do foco', `pl:${i}:nome`, 'text', f.nome, 'maxlength="80"')}</div>` : ''}
<section class="stackd"><h2>Matérias</h2>${f.materias.length ? '' : '<p>Ainda vazio. Escreva as matérias logo abaixo.</p>'}<div>${f.materias.map((m) => `<details data-id="fe-${m.id}" ${ctx.abertos.has('fe-' + m.id) ? 'open' : ''}><summary><h3>${escapar(m.nome)}${m.ativa ? '' : ' (em pausa)'}</h3><span>${m.tipo === 'aulas' ? contar(m.total, 'aula', 'aulas') : contar(m.topicos.length, 'assunto', 'assuntos')}</span></summary><div class="stackd"><div class="fields">${campo('Nome da matéria', `m:${m.id}:nome`, 'text', m.nome, 'maxlength="80"')}</div>${m.tipo === 'aulas' ? '' : `${ctx.temRede ? `<div><button class="alt" data-f="mtroteiro" data-x="${m.id}">Procurar assuntos na internet</button></div>` : ''}<div>${m.topicos.map((t, k) => `<div class="fc-linha"><input data-fe="nome" data-x="${m.id}:${t.id}" value="${escapar(t.nome)}" maxlength="200" aria-label="Nome do assunto ${k + 1}"><button data-f="fcsobe" data-x="${m.id}:${k}" ${k ? '' : 'disabled'} aria-label="Subir ${escapar(t.nome)}">↑</button><button data-f="fcsobe" data-x="${m.id}:${k + 1}" ${k + 1 < m.topicos.length ? '' : 'disabled'} aria-label="Descer ${escapar(t.nome)}">↓</button><button data-f="fctira" data-x="${m.id}:${t.id}" aria-label="Tirar ${escapar(t.nome)}">${ctx.certeza === t.id ? 'Tirar mesmo?' : 'Tirar'}</button></div>`).join('')}</div><div class="fields"><label class="larga">Novos assuntos, um por linha<textarea rows="2" id="na-${m.id}"></textarea></label><button class="alt" data-f="maistopicos" data-x="${m.id}">Adicionar assuntos</button></div>`}<div class="row"><button class="alt" data-f="ir" data-x="materia:${m.id}">Abrir matéria</button><button class="alt" data-f="pausar" data-x="${m.id}">${m.ativa ? 'Deixar em pausa' : 'Voltar a estudar'}</button></div></div></details>`).join('')}</div></section>
${
  i
    ? `<section class="stackd"><h2>Adicionar matérias</h2><p>Comece a matéria com <b>#</b> e escreva um assunto por linha.</p><textarea id="fc-lista" rows="7" aria-label="Matérias e assuntos" placeholder="# Anatomia&#10;- Ossos&#10;- Músculos"></textarea><div class="row"><button class="${f.materias.length ? 'alt' : 'go'}" data-f="fclista" data-x="${i}">Adicionar</button><button class="alt" data-f="fcpedido" data-x="${i}">Copiar pedido para uma IA</button></div><small>Não sabe por onde começar? Copie o pedido, cole na IA que você usa e traga a resposta para cá. Confira a lista, porque IA também erra.</small></section>
<div class="row"><button class="alt" data-f="ir" data-x="adicionar:${i}">Usar matéria pronta</button><button class="alt" data-f="ir" data-x="objetivo:${i}">Datas, tarefas e ajustes</button></div>`
    : ''
}`;
    },
    // Quem estuda outra área não precisa ver o laboratório de redes. A escolha da pessoa vale mais que a regra.
    vermenu() {
      const v = ctx.perfil.ajustes.lab;
      if (v != null) return v;
      const on = nucleo.focos(ctx.perfil).filter((f) => f.ativo && f.foco);
      return (
        !on.length ||
        on.some((f) => focoPronto(f.foco)?.lab) ||
        ctx.perfil.materias.some((m) => m.ativa && (m.pasta || m.topicos?.some((t) => /^ti-/.test(t.id))))
      );
    },
  };
  // Primeiro acesso: planos prontos conforme o objetivo, e busca por área, matéria ou assunto.
  const igual = (n, k) =>
    k.foc.length === n.foc.length &&
    k.foc.every((x) => n.foc.includes(x)) &&
    (k.tri || []).every((x) => n.tri.includes(x)) &&
    n.tri.length === (k.tri || []).length;
  const ordem = (n) => [
    ...KITS.filter((k) => k.obj.some((o) => n.obj.includes(o))),
    ...KITS.filter((k) => !k.obj.some((o) => n.obj.includes(o))),
  ];
  // Quem não escolheu nada recebe a oferta do primeiro plano pronto do seu objetivo.
  const sugerido = (n) => (n.foc.length || n.tri.length || linhas(n).length ? null : ordem(n)[0]);
  const prontos = (n) => {
    const l = ordem(n).slice(0, 6);
    return `<div class="grade fc-areas">${l.map((k) => `<button class="cx fc-area" data-f="nkit" data-x="${k.id}" aria-pressed="${igual(n, k)}"><b>${escapar(k.nome)}</b><small>${escapar(k.d)}</small></button>`).join('')}</div>`;
  };
  const linhas = (n) =>
    n.outras
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
  const escolhidos = (n) => {
    const l = [
      ...n.foc.map((k) => ['f:' + k, focoPronto(k).nome]),
      ...n.tri.map((k) => ['t:' + k, trilhas.find((t) => t.id === k).nome]),
      ...linhas(n).map((x) => ['o:' + x, x]),
    ];
    return l.length
      ? `<section class="fc-escolha"><b>Você escolheu</b><div class="row">${l.map(([k, t]) => `<button class="chip" data-f="ntira" data-x="${escapar(k)}" aria-label="Tirar ${escapar(t)}">${escapar(t)} ✕</button>`).join('')}</div></section>`
      : '';
  };
  const resultado = (q) => {
    const ps = plano(q).split(/\s+/).filter(Boolean);
    const bate = (t) => {
      const s = plano(t);
      return ps.every((p) => s.includes(p));
    };
    if (q.length < 2) return '';
    const r = FOCOS.map((f) => {
      if (bate(f.nome + ' ' + f.busca)) return { f, n: 3, por: `${f.materias.length} matérias` };
      for (const d of f.materias) {
        const m = nomeDe(d);
        if (bate(m)) return { f, n: 2, por: `tem a matéria ${m}` };
        const t = assuntos(d).find(bate);
        if (t) return { f, n: 1, por: `tem ${t}, em ${m}` };
      }
      return null;
    })
      .filter(Boolean)
      .sort((a, b) => b.n - a.n)
      .slice(0, 6);
    const ja = ctx.novo.foc;
    return `${r.map(({ f, por }) => `<button class="op" data-f="nfoco" data-x="${f.id}"><b>${escapar(f.nome)}</b> <small>${escapar(por)}${ja.includes(f.id) ? ', já escolhida' : ''}</small></button>`).join('')}<button class="op" data-f="noutra"><b>Adicionar "${escapar(q)}" do meu jeito</b> <small>você escreve os assuntos depois, ou pede a lista a uma IA</small></button>`;
  };
  const feito = (msg) => {
    mudou();
    avisar(msg);
  };
  const ativos = () =>
    nucleo
      .focos(ctx.perfil)
      .filter((f) => f.ativo)
      .map((f) => f.id);
  const nomeF = (i) => nucleo.focos(ctx.perfil).find((f) => f.id === i)?.nome;
  const entrar = (p) => {
    ctx.novasNoticias();
    ctx.perfil.config = Date.now();
    ctx.salvar();
    return p;
  };
  const volta6 = () => {
    desenhar();
  };
  const acoes = {
    ncomecar: () => {
      const k = sugerido(ctx.novo);
      if (k) {
        ctx.novo.foc = [...k.foc];
        ctx.novo.tri = [...(k.tri || [])];
      }
      return ctx.avancar();
    },
    nkit: (i) => {
      const k = KITS.find((y) => y.id === i);
      const n = ctx.novo;
      const ja = igual(n, k);
      n.foc = ja ? [] : [...k.foc];
      n.tri = ja ? [] : [...(k.tri || [])];
      volta6();
    },
    nfoco: (i) => {
      const n = ctx.novo;
      if (!n.foc.includes(i)) n.foc.push(i);
      volta6();
      avisar('Adicionado. Pode procurar outro ou montar o plano.');
    },
    noutra: () => {
      const n = ctx.novo;
      const q = document.querySelector('#n-busca').value.trim();
      if (q && !linhas(n).includes(q)) n.outras = [...linhas(n), q].join('\n');
      volta6();
    },
    ntira: (x) => {
      const [t, k] = x.split(/:(.*)/s);
      const n = ctx.novo;
      if (t === 'f') n.foc = n.foc.filter((y) => y !== k);
      else if (t === 't') n.tri = n.tri.filter((y) => y !== k);
      else
        n.outras = linhas(n)
          .filter((y) => y !== k)
          .join('\n');
      volta6();
    },
    fcso: (i) => {
      nucleo.trocarFoco(ctx.perfil, [i]);
      ctx.novasNoticias();
      feito(`Seu foco agora é ${nomeF(i)}.`);
      scrollTo(0, 0);
    },
    fcjunto: (i) => {
      nucleo.trocarFoco(ctx.perfil, [...ativos(), i]);
      ctx.novasNoticias();
      feito('Os dois vão dividir o seu tempo.');
    },
    fcpausar: (i) => {
      nucleo.trocarFoco(
        ctx.perfil,
        ativos().filter((y) => y !== i),
      );
      ctx.novasNoticias();
      feito('Guardado. Nada foi apagado.');
    },
    fccriar: (k) => {
      const quais = [...document.querySelectorAll('.fc-m:checked')].map((e) => +e.value);
      if (!quais.length) return avisar('Marque pelo menos uma matéria.');
      const so = document.querySelector('[name=fc-so]:checked');
      const p = entrar(
        nucleo.criarFoco(ctx.perfil, focoPronto(k), trilhas, novoId, {
          nome: document.querySelector('#fc-nome').value.trim() || focoPronto(k).nome,
          quais,
          so: !so || !!so.value,
        }),
      );
      irPara('hoje');
      avisar(`Pronto. Seu plano agora tem ${p.nome}.`);
    },
    fcvazio: () => {
      const nome = document.querySelector('#fc-q').value.trim();
      if (!nome) return;
      const p = entrar(nucleo.criarFoco(ctx.perfil, { nome, materias: [] }, trilhas, novoId, { so: false }));
      irPara('editarfoco:' + p.id);
    },
    fclista: (i) => {
      const f = ctx.perfil.planos.find((p) => p.id === i);
      const l = nucleo.lerPlano(document.querySelector('#fc-lista').value);
      if (!l.length) return avisar('Escreva a matéria com # e pelo menos um assunto embaixo.');
      for (const m of l)
        ctx.perfil.materias.push({
          id: novoId(),
          nome: m.nome,
          grupo: f.nome,
          plano: i,
          tipo: 'topicos',
          ativa: true,
          peso: 1,
          topicos: m.topicos.map((t) => ({ id: novoId(), nome: t })),
        });
      feito(contar(l.length, 'matéria adicionada.', 'matérias adicionadas.'));
    },
    fcpedido: async (i) => {
      const t = pedidoFoco(nomeF(i));
      try {
        await navigator.clipboard.writeText(t);
        avisar('Pedido copiado. Cole na IA e traga a resposta.');
      } catch {
        document.querySelector('#fc-lista').value = t;
        avisar('Copie o texto que apareceu na caixa.');
      }
    },
    fcsobe: (x) => {
      const [a, k] = x.split(':');
      const l = materiaPorId(a).topicos;
      [l[k - 1], l[k]] = [l[k], l[k - 1]];
      mudou();
    },
    fctira: (x) => {
      const [a, t] = x.split(':');
      const m = materiaPorId(a);
      if (ctx.certeza !== t) {
        ctx.certeza = t;
        return desenhar();
      }
      ctx.certeza = '';
      m.topicos = m.topicos.filter((y) => y.id !== t);
      ctx.tirar(t);
      mudou();
    },
  };
  document.addEventListener('keydown', (ev) => {
    if (ev.target.id === 'n-busca' && ev.key === 'Enter') {
      ev.preventDefault();
      document.querySelector('#n-res button')?.click();
    }
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'n-busca') {
      document.querySelector('#n-res').innerHTML = resultado(ev.target.value.trim());
      return;
    }
    if (ev.target.id !== 'fc-q') return;
    const q = ev.target.value.trim();
    const ps = plano(q).split(/\s+/).filter(Boolean);
    document.querySelectorAll('.fc-area').forEach((b) => (b.hidden = !ps.every((p) => b.dataset.b.includes(p))));
    const c = document.querySelector('#fc-criar');
    c.hidden = q.length < 2;
    c.firstElementChild.textContent = `Criar "${q}" do meu jeito`;
  });
  document.addEventListener('change', (ev) => {
    const e = ev.target;
    const k = e.dataset?.fe;
    if (!k || !ctx.perfil) return;
    if (k === 'lab') ctx.perfil.ajustes.lab = e.checked;
    else {
      const [a, b] = e.dataset.x.split(':');
      const t = materiaPorId(a)?.topicos.find((y) => y.id === b);
      const v = e.value.trim();
      if (!t || !v) {
        if (t) e.value = t.nome;
        return;
      }
      t.nome = v;
    }
    mudou();
  });
  return {
    telas: { meufoco: telas.meufoco, novofoco: telas.novofoco, editarfoco: telas.editarfoco },
    acoes,
    prontos,
    escolhidos,
    sugerido,
    menuLab: telas.vermenu,
    termos: () =>
      nucleo
        .focos(ctx.perfil)
        .filter((f) => f.ativo && f.id && (f.foco || ctx.perfil.planos.find((p) => p.id === f.id).tipo === 'livre'))
        .map((f) => focoPronto(f.foco)?.noticias || f.nome)
        .slice(0, 5),
  };
}
