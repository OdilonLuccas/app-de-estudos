// Regras do app: datas, rotina, plano e números. Sem tela e sem gravação, para servir ao PC e ao celular.
const p2 = (n) => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const utc = (s) => Date.parse(s + 'T12:00:00Z');
export const somar = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
export const entre = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const diaSemana = (s) => new Date(utc(s)).getUTCDay();
export const dataValida = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(utc(s)) && somar(s, 0) === s;

function pascoa(a) {
  const c = a % 19;
  const s = Math.floor(a / 100);
  const r = a % 100;
  const h = (19 * c + s - (s >> 2) - Math.floor((s - Math.floor((s + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (s % 4) + 2 * (r >> 2) - h - (r % 4)) % 7;
  const m = Math.floor((c + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${a}-${p2(Math.floor(n / 31))}-${p2((n % 31) + 1)}`;
}
const FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
export const feriado = (s) => FIXOS.includes(s.slice(5)) || s === somar(pascoa(+s.slice(0, 4)), -2);

export const segunda = (s) => somar(s, -((diaSemana(s) + 6) % 7));
export const diasEstudados = (perfil, s) => {
  const a = segunda(s);
  const z = somar(a, 6);
  return [...new Set(perfil.sessoes.filter((x) => x.dia >= a && x.dia <= z).map((x) => x.dia))];
};
// Quanto tempo existe num dia, conforme a rotina do perfil.
export function dia(perfil, s) {
  const { semana: dias, ciclo, feriados, livre } = perfil.rotina;
  const d = diaSemana(s);
  // Rotina que muda: vale qualquer dia, até cumprir os dias combinados para a semana.
  if (livre)
    return diasEstudados(perfil, s).filter((x) => x !== s).length < livre.vezes
      ? { tipo: 'normal', nome: 'Dia possível', min: livre.min, hora: livre.hora || '' }
      : { tipo: 'descanso', nome: 'Semana cumprida', min: 0, hora: '' };
  const folga = d === 0 || d === 6 || (feriados && feriado(s));
  if (ciclo && dataValida(ciclo.inicio)) {
    const cada = Math.max(2, ciclo.cada || 2);
    const r = ((entre(ciclo.inicio, s) % cada) + cada) % cada;
    if (r === 0)
      return {
        tipo: 'plantao',
        nome: folga ? 'Plantão em dia livre' : 'Plantão',
        ...(folga ? ciclo.livre : ciclo.util),
      };
    if (r === 1) return { tipo: 'depois', nome: 'Pós-plantão', ...ciclo.depois };
  }
  const x = feriados && feriado(s) ? dias[0] : dias[d];
  return {
    tipo: x.min ? 'normal' : 'descanso',
    nome: feriados && feriado(s) ? 'Feriado' : x.min ? 'Estudo' : 'Folga',
    ...x,
  };
}

export function proximo(m, pular = 0) {
  if (m.tipo === 'aulas') {
    let n = m.feitas;
    for (let k = 0; k <= pular; k++)
      do n++;
      while (m.sei?.[n] === 's');
    return n <= m.total ? { id: String(n), nome: m.nomes?.[n - 1] || `Aula ${n}` } : null;
  }
  return m.topicos.filter((t) => !t.feito)[pular] || null;
}
// m.sei guarda a triagem: 's' já sei, 'v' quero rever. Aulas que já sabe contam como feitas e saem da fila.
export const sabidas = (m) =>
  Object.entries(m.sei || {}).filter(([n, s]) => s === 's' && +n > m.feitas && +n <= m.total).length;
export const andamento = (m) => {
  const [f, t] =
    m.tipo === 'aulas'
      ? [Math.min(m.total, m.feitas + sabidas(m)), m.total]
      : [m.topicos.filter((x) => x.feito).length, m.topicos.length];
  return { feitos: f, total: t, pct: t ? Math.round((f / t) * 100) : 0 };
};
export function ritmo(m, hoje) {
  if (!dataValida(m.prazo)) return null;
  const { feitos, total } = andamento(m);
  const dias = entre(hoje, m.prazo);
  if (feitos >= total) return null;
  return {
    faltam: total - feitos,
    dias,
    semana: dias > 0 ? Math.ceil((total - feitos) / Math.max(1, dias / 7)) : null,
  };
}
export const minutosDo = (perfil, s) => perfil.sessoes.filter((x) => x.dia === s).reduce((a, x) => a + x.min, 0);

// Prioridade da matéria. Dobra nos 45 dias antes da prova do objetivo dela.
function pesoBase(perfil, m, hoje) {
  const d = perfil.planos?.find((x) => x.id === m.plano)?.data;
  const falta = dataValida(d) ? entre(hoje, d) : 999;
  return (m.peso || 1) * (falta >= 0 && falta <= 45 ? 2 : 1);
}
// "Dar prioridade" triplica a vez da matéria até o prazo dela.
export const pesoDe = (perfil, m, hoje) =>
  pesoBase(perfil, m, hoje) * (m.forca && (!m.prazo || m.prazo >= hoje) ? 3 : 1);
// O plano é sempre refeito a partir de hoje: o que não foi feito volta sozinho para a fila, sem dívida acumulada.
export function planejar(perfil, hoje, dias = 7, base = null) {
  const ativas = perfil.materias.filter((m) => m.ativa);
  const carga = {};
  const usadas = {};
  const desde = somar(hoje, -13);
  for (const m of ativas)
    carga[m.id] =
      perfil.sessoes
        .filter((x) => x.materia === m.id && x.dia >= desde && x.dia <= hoje)
        .reduce((a, x) => a + x.min, 0) / pesoDe(perfil, m, hoje);
  let ultima = null;
  const lv = perfil.rotina.livre;
  const cont = {};
  return Array.from({ length: dias }, (_, i) => {
    const s = somar(hoje, i);
    const blocos = [];
    let d = dia(perfil, s);
    if (lv && d.min) {
      const w = segunda(s);
      cont[w] ??= diasEstudados(perfil, s).filter((x) => x < hoje).length;
      if (cont[w] >= lv.vezes) d = { tipo: 'descanso', nome: 'Livre', min: 0, hora: '' };
      else cont[w]++;
    }
    let resta = d.min - (i ? 0 : minutosDo(perfil, s));
    // a revisão de hoje sai do tempo que já existe, não soma mais trabalho
    const rev = base && !i && resta >= 5 ? daVez(perfil, s, base).length : 0;
    if (rev) {
      const min = Math.min(resta, Math.ceil(rev / 2));
      blocos.push({ revisar: rev, nome: `Revisar ${rev} ${rev > 1 ? 'itens' : 'item'}`, min });
      resta -= min;
    }
    while (resta >= 5) {
      const op = ativas.filter((m) => proximo(m, usadas[m.id] || 0));
      if (!op.length) break;
      op.sort(
        (a, b) =>
          carga[a.id] - carga[b.id] ||
          pesoDe(perfil, b, hoje) - pesoDe(perfil, a, hoje) ||
          (a.id === ultima) - (b.id === ultima),
      );
      const m = op[0];
      const t = proximo(m, usadas[m.id] || 0);
      const min = Math.min(m.rapida ? (resta - RAPIDA < 8 ? resta : RAPIDA) : perfil.bloco, resta); // sobra curta fica na mesma aula
      blocos.push({ materia: m.id, topico: t.id, nome: t.nome, min });
      usadas[m.id] = (usadas[m.id] || 0) + 1;
      carga[m.id] += min / pesoDe(perfil, m, hoje);
      ultima = m.id;
      resta -= min;
    }
    return { dia: s, ...d, blocos };
  });
}

// Uma tarefa só, conforme a energia: 'leve', 'normal' ou 'bem'.
export function agora(perfil, hoje, energia = 'normal', base = null) {
  const ativas = perfil.materias.filter((m) => m.ativa && proximo(m));
  const feito = minutosDo(perfil, hoje);
  const d = dia(perfil, hoje);
  if (base && energia === 'leve') {
    const n = Math.min(5, devidos(perfil, hoje, base).length);
    if (n) return { tipo: 'revisar', n, min: Math.ceil(n / 2) };
  }
  if (base && energia === 'normal') {
    const b = planejar(perfil, hoje, 1, base)[0].blocos[0];
    if (b?.revisar) return { tipo: 'revisar', n: b.revisar, min: b.min };
  }
  if (energia === 'leve') {
    const vistos = perfil.materias
      .flatMap((m) => (m.topicos || []).filter((t) => t.feito).map((t) => ({ m, t })))
      .sort((a, b) => (a.t.visto || a.t.feito).localeCompare(b.t.visto || b.t.feito));
    if (vistos.length)
      return {
        tipo: 'relembrar',
        materia: vistos[0].m.id,
        topico: vistos[0].t.id,
        nome: vistos[0].t.nome,
        min: Math.min(10, perfil.bloco),
      };
  }
  if (!ativas.length) return { tipo: 'vazio' };
  // com o dia fechado, a sugestão opcional sai do mesmo cálculo, como se houvesse mais um bloco
  const extra = { ...perfil, rotina: { semana: Array(7).fill({ min: feito + perfil.bloco, hora: '' }), ciclo: null } };
  const doDia = planejar(perfil, hoje, 1)[0].blocos[0];
  const b = doDia || planejar(extra, hoje, 1)[0].blocos[0];
  if (energia === 'leve') return { tipo: 'estudar', ...b, min: Math.min(10, perfil.bloco) };
  if (energia === 'bem') return { tipo: 'estudar', ...b, min: perfil.bloco };
  if (!doDia) return { tipo: d.min && feito ? 'feito' : 'descanso', ...b, min: Math.min(10, perfil.bloco) };
  return { tipo: 'estudar', ...b };
}

export const novoId = () => Math.random().toString(36).slice(2, 12);
export function registrar(perfil, { materia, topico, min, dia: s, concluiu }) {
  const m = perfil.materias.find((x) => x.id === materia);
  min = Math.max(1, Math.min(240, Math.round(min) || 1));
  perfil.sessoes.push({ id: novoId(), dia: s, materia, topico, min });
  if (!m) return perfil;
  if (m.tipo === 'aulas') {
    const n = +topico;
    if (concluiu && n <= m.total) {
      if (n === +proximo(m)?.id) {
        m.feitas = n;
        while (m.sei?.[m.feitas + 1] === 's') m.feitas++;
        m.em = Date.now();
      } else if (n > m.feitas) {
        (m.sei ||= {})[n] = 's';
        m.em = Date.now();
      }
      if (m.sei?.[n] === 'v') {
        m.sei[n] = 's';
        m.em = Date.now();
      }
    }
    return perfil;
  }
  const t = m.topicos.find((x) => x.id === topico);
  if (t) {
    t.visto = s;
    t.em = Date.now();
    if (concluiu && !t.feito) t.feito = s;
  }
  return perfil;
}

export function numeros(perfil, hoje) {
  const dias = Array.from({ length: 7 }, (_, i) => {
    const s = somar(hoje, i - 6);
    return { dia: s, min: minutosDo(perfil, s) };
  });
  const porMateria = [...perfil.materias, { id: 'revisao', nome: 'Revisão e prática' }]
    .map((m) => ({
      nome: m.nome,
      min: perfil.sessoes
        .filter((x) => x.materia === m.id && x.dia >= dias[0].dia && x.dia <= hoje)
        .reduce((a, x) => a + x.min, 0),
    }))
    .filter((x) => x.min)
    .sort((a, b) => b.min - a.min);
  return { dias, porMateria, total: dias.reduce((a, x) => a + x.min, 0), comEstudo: dias.filter((x) => x.min).length };
}

export const novoPerfil = (x = {}) => ({
  nome: '',
  objetivos: [],
  bloco: 25,
  jeito: [],
  materias: [],
  datas: [],
  sessoes: [],
  ...PRATICA(),
  ajustes: { letra: 16, tema: '' },
  rotina: { feriados: true, ciclo: null, semana: Array.from({ length: 7 }, () => ({ min: 0, hora: '' })) },
  ...x,
});

// ---------- Prática: revisões espaçadas, questões e caderno de erros ----------
// revisao[id] = { nivel, prox } · erros[id] = { dia, seguidas, prox, nota } · treinos = [[dia, id, acertou]]
function PRATICA() {
  return {
    cartoes: [],
    revisao: {},
    erros: {},
    treinos: [],
    onde: {},
    tirados: [],
    biblioteca: '',
    noticias: null,
    planos: [],
    notas: [],
    questoes: [],
    simulados: [],
    redacoes: [],
    tarefas: [],
    guardados: [],
    aulas: {},
  };
}
export const completar = (p) => {
  for (const [k, v] of Object.entries(PRATICA())) p[k] ??= v;
  return p;
}; // perfis de versões anteriores
export const ESPERA = [1, 3, 7, 30, 90];
const topicosDe = (p) => p.materias.flatMap((m) => (m.topicos || []).map((t) => ({ ...t, materia: m })));

// Tudo que pode ser revisado: cartões prontos do assunto, um lembrete para assunto sem cartão e os cartões da pessoa.
export function baralho(perfil, base) {
  const porTopico = {};
  for (const c of base.cartoes) (porTopico[c.topico] ||= []).push(c);
  const prontos = topicosDe(perfil)
    .filter((t) => t.feito || t.visto)
    .flatMap((t) =>
      (
        porTopico[t.id] || [
          {
            id: 'a:' + t.id,
            p: `O que você lembra sobre "${t.nome}"?`,
            r: 'Confira nas suas anotações. O que faltou é o que vale rever.',
          },
        ]
      ).map((c) => ({ ...c, topico: t.id, tipo: 'c', nome: t.nome, desde: somar(t.feito || t.visto, 1) })),
    );
  return [
    ...prontos,
    ...perfil.cartoes.map((c) => ({
      ...c,
      tipo: 'c',
      nome: [...topicosDe(perfil), ...perfil.materias].find((t) => t.id === c.topico)?.nome || 'Meu cartão',
      desde: c.dia,
    })),
  ];
}
const errosAtivos = (perfil, base) => {
  const fora = new Set(perfil.tirados);
  return base.questoes
    .filter((q) => perfil.erros[q.id] && !perfil.erros[q.id].fora && !fora.has(q.topico))
    .map((q) => ({ ...q, tipo: 'q', erro: perfil.erros[q.id] }));
};
export const caderno = (perfil, base) => errosAtivos(perfil, base).sort((a, b) => b.erro.dia.localeCompare(a.erro.dia));

// O que venceu, com os erros na frente e depois o que está há menos tempo na memória.
export function devidos(perfil, hoje, base) {
  // matéria em pausa não cobra revisão
  const de = (m) => [m.id, ...(m.topicos || []).map((t) => t.id)];
  const on = new Set(perfil.materias.filter((m) => m.ativa).flatMap(de));
  const par = new Set(
    perfil.materias
      .filter((m) => !m.ativa)
      .flatMap(de)
      .filter((x) => !on.has(x)),
  );
  const vale = (x) => !par.has(x.topico);
  const e = errosAtivos(perfil, base)
    .filter((q) => q.erro.prox <= hoje && vale(q))
    .map((q) => ({ ...q, ordem: -1, prox: q.erro.prox }));
  const c = baralho(perfil, base)
    .map((x) => ({ ...x, ordem: perfil.revisao[x.id]?.nivel ?? 0, prox: perfil.revisao[x.id]?.prox || x.desde }))
    .filter((x) => x.prox <= hoje && vale(x));
  return [...e, ...c].sort((a, b) => a.ordem - b.ordem || a.prox.localeCompare(b.prox));
}
// Limite do dia: cerca de um terço do tempo, meio minuto por item. Dia de descanso não cobra revisão.
export function daVez(perfil, hoje, base) {
  const min = dia(perfil, hoje).min;
  if (min < 5) return [];
  const limite = Math.max(4, Math.min(20, Math.round(min * 0.6)));
  const feitas = perfil.treinos.filter((x) => x[0] === hoje && x[3]).length;
  return devidos(perfil, hoje, base).slice(0, Math.max(0, limite - feitas));
}
const anotar = (perfil, hoje, id, ok, rev) => {
  perfil.treinos.push([hoje, id, ok ? 1 : 0, rev ? 1 : 0, novoId()]);
  if (perfil.treinos.length > 5000) perfil.treinos.splice(0, perfil.treinos.length - 5000);
};
// nota: 0 errei, 1 quase, 2 lembrei
export function depois(perfil, id, nota) {
  const n = perfil.revisao[id]?.nivel ?? 0;
  if (nota === 0) return { nivel: 0, dias: 1 };
  if (nota === 1) return { nivel: n, dias: ESPERA[Math.max(0, n - 1)] };
  const nivel = Math.min(n + 1, ESPERA.length - 1);
  return { nivel, dias: ESPERA[nivel] };
}
export function responderCartao(perfil, id, nota, hoje) {
  const { nivel, dias } = depois(perfil, id, nota);
  perfil.revisao[id] = { nivel, prox: somar(hoje, dias), em: Date.now() };
  anotar(perfil, hoje, id, nota > 0, true);
}
// Errou: entra no caderno. Sai depois de 2 acertos em dias diferentes.
export function responderQuestao(perfil, id, ok, hoje, rev = false) {
  anotar(perfil, hoje, id, ok, rev);
  const e = perfil.erros[id]?.fora ? null : perfil.erros[id];
  const em = Date.now(); // "fora" avisa o outro aparelho que saiu
  if (!ok) perfil.erros[id] = { ...e, dia: hoje, seguidas: 0, prox: somar(hoje, 1), em };
  else if (e && e.dia !== hoje && e.certo !== hoje)
    perfil.erros[id] =
      e.seguidas >= 1 ? { fora: true, em } : { ...e, seguidas: 1, certo: hoje, prox: somar(hoje, 3), em };
}
const historico = (perfil) => {
  const h = {};
  perfil.treinos.forEach(([, id, ok], i) => {
    const x = (h[id] ||= { n: 0, ok: 0 });
    x.n++;
    x.ok += ok;
    x.ult = i;
  });
  return h;
};
// Questões para treinar: primeiro as inéditas, depois as de pior resultado, depois as mais antigas.
export function escolher(perfil, base, topicos, n = 5, sorte = Math.random) {
  const h = historico(perfil);
  return base.questoes
    .filter((q) => topicos.includes(q.topico))
    .map((q) => ({ q, x: h[q.id], s: sorte() }))
    .sort(
      (a, b) =>
        (a.x ? 1 : 0) - (b.x ? 1 : 0) || (a.x ? a.x.ok / a.x.n - b.x.ok / b.x.n || a.x.ult - b.x.ult : a.s - b.s),
    )
    .slice(0, n)
    .map(({ q }) => ({ ...q, tipo: 'q' }));
}
export function acertos(perfil, base, hoje, dias = 30) {
  const desde = somar(hoje, 1 - dias);
  const qs = new Map(base.questoes.map((q) => [q.id, q.topico]));
  const t = {};
  let n = 0;
  let ok = 0;
  for (const [d, id, c] of perfil.treinos)
    if (d >= desde && qs.has(id)) {
      n++;
      ok += c;
      const x = (t[qs.get(id)] ||= { n: 0, ok: 0 });
      x.n++;
      x.ok += c;
    }
  const nomes = new Map([...perfil.materias, ...topicosDe(perfil)].map((x) => [x.id, x.nome]));
  return {
    n,
    ok,
    pct: n ? Math.round((ok / n) * 100) : 0,
    fracos: Object.entries(t)
      .filter(([id, x]) => nomes.has(id) && x.n >= 4 && x.ok / x.n < 0.7)
      .map(([id, x]) => ({ id, nome: nomes.get(id), ...x }))
      .sort((a, b) => a.ok / a.n - b.ok / b.n),
  };
}

// ---------- Juntar o mesmo perfil de dois aparelhos ----------
// Estudos e respostas dos dois lados ficam; em cada assunto vale a mudança mais nova; o que foi tirado continua tirado.
export function juntar(a, b) {
  a = completar(structuredClone(a));
  b = completar(structuredClone(b));
  const [n, o] = (b.config || 0) > (a.config || 0) ? [b, a] : [a, b];
  const tirados = new Set([...a.tirados, ...b.tirados]);
  const unir = (x, y, k) => {
    const v = new Map(x.map((i) => [k(i), i]));
    for (const i of y) if (!v.has(k(i))) v.set(k(i), i);
    return [...v.values()];
  };
  const porId = (x, y) => unir(x, y, (i) => i.id).filter((i) => !tirados.has(i.id));
  const novos = (x, y) => {
    const r = { ...x };
    for (const [k, v] of Object.entries(y)) if (!r[k] || (v.em || 0) > (r[k].em || 0)) r[k] = v;
    return r;
  };
  const r = { ...n, id: a.id, versao: a.versao, tirados: [...tirados] };
  r.sessoes = unir(n.sessoes, o.sessoes, (x) => x.id || JSON.stringify(x)).sort((x, y) => x.dia.localeCompare(y.dia));
  r.treinos = unir(n.treinos, o.treinos, (x) => x[4] || JSON.stringify(x)).sort((x, y) => x[0].localeCompare(y[0]));
  const maisNovo = (x, y) => {
    const v = new Map(x.map((i) => [i.id, i]));
    for (const i of y) if (!v.has(i.id) || (i.em || 0) > (v.get(i.id).em || 0)) v.set(i.id, i);
    return [...v.values()].filter((i) => !tirados.has(i.id));
  };
  for (const k of ['planos', 'notas', 'questoes', 'simulados', 'redacoes', 'tarefas', 'guardados'])
    r[k] = maisNovo(n[k], o[k]);
  r.cartoes = porId(n.cartoes, o.cartoes);
  r.datas = porId(n.datas, o.datas);
  if (n.lab || o.lab) {
    const x = n.lab || {};
    const y = o.lab || {};
    r.lab = {
      chamados: { ...y.chamados, ...x.chamados },
      viagens: { ...y.viagens, ...x.viagens },
      contas: (x.contas?.[1] || 0) >= (y.contas?.[1] || 0) ? x.contas || [0, 0] : y.contas,
    };
  }
  r.revisao = novos(n.revisao, o.revisao);
  r.erros = novos(n.erros, o.erros);
  r.onde = novos(n.onde, o.onde);
  r.aulas = novos(n.aulas, o.aulas);
  r.materias = porId(n.materias, o.materias).map((m) => {
    const y = o.materias.find((x) => x.id === m.id);
    if (!y || y === m) return m;
    if (m.tipo === 'aulas') {
      const novo = (y.em || 0) > (m.em || 0);
      const une = (k) => ({ ...(novo ? m : y)[k], ...(novo ? y : m)[k] });
      return {
        ...m,
        ...(novo && { feitas: Math.min(y.feitas, m.total), em: y.em }),
        ...((m.sei || y.sei) && { sei: une('sei') }),
        ...((m.provas || y.provas) && { provas: une('provas') }),
      };
    }
    return {
      ...m,
      topicos: porId(m.topicos, y.topicos || []).map((t) => {
        const u = y.topicos?.find((x) => x.id === t.id);
        return u && (u.em || 0) > (t.em || 0) ? { ...t, feito: u.feito, visto: u.visto, em: u.em } : t;
      }),
    };
  });
  return r;
}
// Lembretes dos próximos dias, para o celular avisar na hora marcada.
export function lembretes(perfil, agoraMs, dias = 7) {
  const hoje = iso(new Date(agoraMs));
  const r = [];
  for (const d of planejar(perfil, hoje, dias))
    if (/^\d\d:\d\d$/.test(d.hora || '') && d.min >= 5 && d.blocos.length) {
      const q = new Date(d.dia + 'T' + d.hora + ':00').getTime();
      if (q > agoraMs) r.push({ quando: q, texto: `${d.min} min: ${d.blocos[0].nome}` });
    }
  return r;
}

// ---------- Centro de estudos ----------
export const baseDe = (perfil, base) => ({
  cartoes: base.cartoes,
  questoes: [...base.questoes, ...perfil.questoes.map((q) => ({ ...q, propria: true }))],
});

// Lê o conteúdo programático colado do edital. Matéria em maiúsculas ou terminada em dois-pontos; assuntos numerados, com ponto e vírgula ou um por linha.
export function lerEdital(texto) {
  const r = [];
  let m = null;
  const lim = (x) =>
    x
      .replace(/\s+/g, ' ')
      .replace(/^[\s.;:,–•*-]+|[\s.;:,–-]+$/g, '')
      .trim();
  const nova = (nome) => {
    nome = lim(nome.replace(/^\d+(\.\d+)*[.)]?\s+/, ''));
    m = { nome: nome === nome.toUpperCase() ? nome[0] + nome.slice(1).toLowerCase() : nome, corpo: '' };
    r.push(m);
  };
  const maiusc = (x) => {
    const l = x.replace(/[^\p{L}]/gu, '');
    return l.length >= 4 && l === l.toUpperCase();
  };
  for (const l0 of String(texto).split(/\r?\n/)) {
    const l = l0.trim();
    if (!l) continue;
    const c = /^([^:]{4,90}?):\s*(.*)$/.exec(l);
    if (c && maiusc(c[1])) {
      nova(c[1]);
      m.corpo = c[2];
    } else if (maiusc(l) && l.length < 90) nova(l);
    else if (/:$/.test(l) && l.length < 70 && !/^\d+\.\d/.test(l)) nova(l);
    else {
      if (!m) nova('Conteúdo do edital');
      m.corpo += '\n' + l;
    }
  }
  return r
    .map(({ nome, corpo }) => {
      const num = corpo.split(/(?:^|[\s.;])\d{1,2}(?:\.\d{1,2})*[.)]?\s+(?=[\p{Lu}"“])/u);
      const linhas = corpo.split('\n').filter((x) => x.trim());
      const partes =
        num.length > 2
          ? num
          : corpo.includes(';')
            ? corpo.split(';')
            : linhas.length > 1
              ? linhas
              : corpo.split(/\.\s+/);
      return { nome, topicos: [...new Set(partes.map(lim).filter((x) => x.length > 2))].map((x) => x.slice(0, 200)) };
    })
    .filter((x) => x.topicos.length);
}
export const planoTexto = (l) => l.map((m) => `# ${m.nome}\n${m.topicos.map((t) => '- ' + t).join('\n')}`).join('\n\n');
export function lerPlano(texto) {
  const r = [];
  for (const l of String(texto)
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)) {
    if (l.startsWith('#')) r.push({ nome: l.replace(/^#+\s*/, '').slice(0, 80), topicos: [] });
    else {
      if (!r.length) r.push({ nome: 'Conteúdo', topicos: [] });
      r.at(-1).topicos.push(l.replace(/^[-•*]\s*/, '').slice(0, 200));
    }
  }
  return r.filter((x) => x.nome && x.topicos.length);
}

// Pedido pronto para uma IA e leitura da resposta dela.
export const pedidoIA = (
  assunto,
  texto = '',
  n = 5,
) => `Crie ${n} questões de múltipla escolha e ${n} cartões de revisão em português do Brasil sobre: ${assunto}.
Use frases curtas e claras. Confira cada resposta antes de escrever. Cada questão tem 4 opções, a certa em primeiro lugar, e uma explicação curta.${texto ? ' Use só as informações do texto abaixo.' : ''}
Responda só com este formato JSON, sem mais nada:
{"questoes":[{"p":"pergunta","o":["certa","errada","errada","errada"],"e":"explicação"}],"cartoes":[{"p":"pergunta","r":"resposta"}]}${texto ? '\n\nTEXTO:\n' + texto : ''}`;
export function lerImportacao(texto) {
  const i = texto.indexOf('{');
  const j = texto.lastIndexOf('}');
  let x;
  try {
    x = JSON.parse(texto.slice(i, j + 1));
  } catch {
    return null;
  }
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const q = [];
  const c = [];
  let ruins = 0;
  for (const y of Array.isArray(x.questoes) ? x.questoes : []) {
    const o = [...new Set((Array.isArray(y?.o) ? y.o : []).map((v) => s(String(v), 400)).filter(Boolean))].slice(0, 5);
    s(y?.p, 2000) && o.length >= 2 ? q.push({ p: s(y.p, 2000), o, e: s(y.e, 1500) }) : ruins++;
  }
  for (const y of Array.isArray(x.cartoes) ? x.cartoes : [])
    s(y?.p, 500) && s(y?.r, 1000) ? c.push({ p: s(y.p, 500), r: s(y.r, 1000) }) : ruins++;
  return q.length + c.length ? { questoes: q, cartoes: c, ruins } : null;
}

// Simulado: questões divididas por igual entre as matérias escolhidas. grupos = [{ nome, topicos }]
export function montarSimulado(base, grupos, n, sorte = Math.random) {
  const f = grupos.map((g) => ({
    nome: g.nome,
    q: base.questoes
      .filter((q) => g.topicos.includes(q.topico))
      .map((q) => [sorte(), q])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]),
    sai: [],
  }));
  let k = 0;
  while (k < n && f.some((g) => g.q.length))
    for (const g of f)
      if (k < n && g.q.length) {
        g.sai.push(g.q.pop());
        k++;
      }
  return f.flatMap((g) =>
    g.sai.map((q) => ({
      id: q.id,
      grupo: g.nome,
      ordem: q.o
        .map((_, i) => [sorte(), i])
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]),
    })),
  );
}
export function corrigirSimulado(perfil, sim, hoje, min) {
  const partes = [];
  for (const [i, q] of sim.itens.entries()) {
    const r = sim.resp[i];
    let g = partes.find((x) => x.nome === q.grupo);
    if (!g) partes.push((g = { nome: q.grupo, ok: 0, n: 0 }));
    g.n++;
    if (r === 0) g.ok++;
    if (r != null) responderQuestao(perfil, q.id, r === 0, hoje);
  }
  const x = {
    id: novoId(),
    dia: hoje,
    nome: sim.nome,
    min,
    partes,
    ...(sim.diag && { diag: true }),
    itens: sim.itens.map((q, i) => [q.id, sim.resp[i] ?? null]),
    em: Date.now(),
  };
  perfil.simulados.push(x);
  registrar(perfil, { materia: 'revisao', topico: 'simulado', min, dia: hoje });
  return x;
}
export const totalSimulado = (s) => {
  const ok = s.partes.reduce((a, x) => a + x.ok, 0);
  const n = s.partes.reduce((a, x) => a + x.n, 0);
  return { ok, n, pct: n ? Math.round((ok / n) * 100) : 0 };
};
export const lerPartes = (texto) =>
  String(texto)
    .split('\n')
    .map((l) => /^\s*(.+?)\s*[:=-]\s*(\d+)\s*(?:\/|de)\s*(\d+)\s*$/i.exec(l))
    .filter((m) => m && +m[3] > 0 && +m[2] <= +m[3])
    .map((m) => ({ nome: m[1].slice(0, 80), ok: +m[2], n: +m[3] }));

// Notas da faculdade: média até agora e quanto falta tirar no que ainda não tem nota.
export function notas(m) {
  const l = m.notas || [];
  const alvo = m.media ?? 7;
  const dadas = l.filter((x) => x.nota != null);
  const pd = dadas.reduce((a, x) => a + x.peso, 0);
  const pf = l.filter((x) => x.nota == null).reduce((a, x) => a + x.peso, 0);
  const soma = dadas.reduce((a, x) => a + x.nota * x.peso, 0);
  return { media: pd ? soma / pd : null, precisa: pf ? Math.max(0, (alvo * (pd + pf) - soma) / pf) : null, alvo };
}
export function semana(perfil, hoje) {
  const ini = somar(hoje, -((diaSemana(hoje) + 6) % 7));
  let meta = 0;
  let feito = 0;
  for (let i = 0; i < 7; i++) {
    const s = somar(ini, i);
    meta += dia(perfil, s).min;
    feito += minutosDo(perfil, s);
  }
  if (perfil.rotina.livre) meta = perfil.rotina.livre.vezes * perfil.rotina.livre.min;
  return { meta, feito, pct: meta ? Math.min(100, Math.round((feito / meta) * 100)) : 0 };
}
export const calor = (perfil, hoje, semanas = 12) => {
  const ini = somar(hoje, -((diaSemana(hoje) + 6) % 7) - 7 * (semanas - 1));
  const v = {};
  for (const x of perfil.sessoes) v[x.dia] = (v[x.dia] || 0) + x.min;
  return Array.from({ length: entre(ini, hoje) + 1 }, (_, i) => {
    const s = somar(ini, i);
    return { dia: s, min: v[s] || 0 };
  });
};
export const doPlano = (perfil, id) => {
  const ms = perfil.materias.filter((m) => m.plano === id);
  const a = ms.map(andamento);
  const f = a.reduce((x, y) => x + y.feitos, 0);
  const t = a.reduce((x, y) => x + y.total, 0);
  return { materias: ms, feitos: f, total: t, pct: t ? Math.round((f / t) * 100) : 0 };
};

export const semAcento = (x) =>
  String(x || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function buscar(perfil, base, termo, cursos = [], limite = 8) {
  const ps = semAcento(termo).split(/\s+/).filter(Boolean);
  if (!ps.length || ps.join('').length < 2) return [];
  const tem = (...x) => {
    const t = semAcento(x.join(' '));
    return ps.every((p) => t.includes(p));
  };
  const r = [];
  const por = (tipo, l) => l.length && r.push({ tipo, itens: l.slice(0, limite) });
  por(
    'Matérias',
    perfil.materias.filter((m) => tem(m.nome)).map((m) => ({ t: m.nome, f: 'materia', x: m.id })),
  );
  por(
    'Assuntos',
    topicosDe(perfil)
      .filter((t) => tem(t.nome, t.materia.nome))
      .map((t) => ({ t: t.nome, s: t.materia.nome, f: 'topico', x: `${t.materia.id}:${t.id}` })),
  );
  por(
    'Anotações',
    perfil.notas
      .filter((n) => tem(n.titulo, n.texto))
      .map((n) => ({ t: n.titulo, s: n.texto.slice(0, 90), f: 'nota', x: n.id })),
  );
  por(
    'Aulas',
    cursos
      .flatMap((c, ci) => c.aulas.map((a, i) => ({ t: a.nome, s: a.grupo, f: 'aula', x: `${ci}:${i}` })))
      .filter((a) => tem(a.t, a.s)),
  );
  por(
    'Cartões',
    [...base.cartoes, ...perfil.cartoes].filter((c) => tem(c.p, c.r)).map((c) => ({ t: c.p, s: c.r })),
  );
  por(
    'Questões',
    base.questoes
      .filter((q) => tem(q.p, q.o[0]))
      .map((q) => ({ t: q.p, s: 'Praticar esta questão', f: 'umaquestao', x: q.id })),
  );
  return r;
}

// Tudo que tem data, do mais perto para o mais longe. Tarefa vencida continua na lista até ser feita.
export const prazos = (perfil, hoje) =>
  [
    ...perfil.datas.map((x) => ({ ...x, tipo: 'data' })),
    ...perfil.planos.filter((x) => x.data).map((x) => ({ ...x, tipo: 'plano' })),
    ...perfil.tarefas.filter((x) => !x.feito && x.data).map((x) => ({ ...x, tipo: 'tarefa' })),
  ]
    .filter((x) => x.tipo === 'tarefa' || x.data >= hoje)
    .sort((a, b) => a.data.localeCompare(b.data));

// ---------- Domínio: o que a pessoa mostrou saber, não o que marcou ----------
// Vale a última resposta de cada questão. Poucas questões ou muito tempo sem treinar baixam a conta.
export const NIVEIS = ['Ainda não vi', 'Começando', 'Quase lá', 'Sei bem'];
export function dominio(perfil, base, hoje) {
  const ult = {};
  const tot = {};
  const r = new Map();
  for (const [d, id, ok] of perfil.treinos) ult[id] = { d, ok };
  for (const q of base.questoes) {
    const x = (tot[q.topico] ||= { total: 0, n: 0, ok: 0, dia: '' });
    const u = ult[q.id];
    x.total++;
    if (u) {
      x.n++;
      x.ok += u.ok;
      if (u.d > x.dia) x.dia = u.d;
    }
  }
  for (const t of topicosDe(perfil)) {
    const x = tot[t.id] || { total: 0, n: 0, ok: 0 };
    const faz = x.n ? entre(x.dia, hoje) : 0;
    const pct = x.n
      ? Math.round(
          (x.ok / x.n) * Math.min(1, x.n / Math.min(5, x.total)) * (faz > 45 ? 0.7 : faz > 14 ? 0.85 : 1) * 100,
        )
      : 0;
    r.set(t.id, { ...x, pct, nivel: x.n ? (pct >= 80 ? 3 : pct >= 50 ? 2 : 1) : t.feito || t.visto ? 1 : 0 });
  }
  return r;
}
export function preparo(materias, dom) {
  const l = materias.flatMap((m) => (m.topicos || []).map((t) => dom.get(t.id))).filter((x) => x?.total);
  return l.length && l.some((x) => x.n)
    ? {
        pct: Math.round(l.reduce((a, x) => a + x.pct, 0) / l.length),
        vistos: l.filter((x) => x.n).length,
        total: l.length,
      }
    : null;
}
// Diagnóstico: 2 questões por assunto, começando pelos que ainda não têm resposta.
export function gruposDiagnostico(materias, base, dom, max = 12) {
  return materias
    .flatMap((m) =>
      (m.topicos || []).map((t) => ({
        nome: t.nome,
        topicos: [t.id],
        n: base.questoes.filter((q) => q.topico === t.id).length,
        feito: !!t.feito,
        v: dom.get(t.id)?.n || 0,
      })),
    )
    .filter((g) => g.n >= 2 && !g.feito)
    .sort((a, b) => a.v - b.v)
    .slice(0, max);
}
// ---------- Aula guiada: aquecer, aprender, ver um exemplo, praticar e fechar ----------
export function montarSessao(perfil, base, guia, { materia, topico, nome }, hoje, curta = false, sorte = Math.random) {
  const mist = (q) =>
    q.o
      .map((_, i) => [sorte(), i])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]);
  const etapas = [
    ...(curta
      ? []
      : devidos(perfil, hoje, base)
          .filter((x) => x.tipo === 'c' && !x.id.startsWith('a:') && x.topico !== topico)
          .slice(0, 3)
          .map((x) => ({ k: 'c', id: x.id }))),
  ];
  (guia?.passos || []).forEach((_, n) => etapas.push({ k: 'p', n }));
  if (guia?.exemplo && !curta) etapas.push({ k: 'x' });
  if (guia?.cuidado) etapas.push({ k: 'w' });
  for (const q of escolher(perfil, base, [topico], curta ? 2 : 5, sorte))
    etapas.push({ k: 'q', id: q.id, ordem: mist(q) });
  etapas.push({ k: 'f' });
  return { materia, topico, nome, etapas, i: 0, seg: 0, rev: 0, dia: hoje };
}
export const FASES = { c: 'Aquecer', p: 'Aprender', x: 'Exemplo', w: 'Cuidado', q: 'Praticar', f: 'Fechar' };
// Errou: a mesma questão volta uma vez, no fim da prática.
export function responderSessao(perfil, s, k, hoje, sorte = Math.random) {
  const e = s.etapas[s.i];
  if (e.k !== 'q' || e.resp != null) return;
  e.resp = k;
  const ok = k === 0;
  if (e.rep) return;
  responderQuestao(perfil, e.id, ok, hoje);
  if (!ok)
    s.etapas.splice(s.etapas.length - 1, 0, {
      k: 'q',
      id: e.id,
      rep: true,
      ordem: e.ordem
        .map((i) => [sorte(), i])
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]),
    });
}
export function placar(s) {
  const q = s.etapas.filter((e) => e.k === 'q' && !e.rep && e.resp != null);
  const ok = q.filter((e) => e.resp === 0).length;
  return { n: q.length, ok, passou: !q.length || ok / q.length >= 0.6 };
}

// ---------- Conferência da aula: o que a pessoa escreveu, comparado com frases do material ----------
// Conta como lembrado se citou a palavra mais marcante do ponto e mais uma, ou três quaisquer.
export function lembrados(texto, pontos) {
  const ws = semAcento(texto).split(/[^\p{L}\p{N}]+/u);
  return pontos.map((p) => {
    const t = p.ch.map((c) => ws.some((w) => w.startsWith(c)));
    const n = t.filter(Boolean).length;
    return n >= 3 || (t[0] && n >= 2);
  });
}
export function daPos(pos, nome) {
  const k = Object.keys(pos)
    .filter((x) => nome.startsWith(x))
    .sort((a, b) => b.length - a.length)[0];
  return k ? pos[k] : null;
}

// ---------- A conta do prazo: o que falta de aulas cabe no tempo que a pessoa tem? ----------
export const RAPIDA = 10; // minutos de uma aula pelos slides, com a conferência no fim
export function contaPrazo(perfil, materias, audio, hoje) {
  const l = materias.filter((m) => m.tipo === 'aulas' && m.prazo > hoje && andamento(m).feitos < m.total);
  if (!l.length) return null;
  const faltam = l.reduce((a, m) => a + m.total - andamento(m).feitos, 0);
  const min = l.reduce((a, m) => a + (audio[m.id] || 0), 0);
  const prazo = l.map((m) => m.prazo).sort()[0];
  const semanas = entre(hoje, prazo) / 7;
  const ids = new Set(l.map((m) => m.id));
  // tempo que o plano reserva para estas matérias, na média das próximas 4 semanas
  const reserva = (muda) => {
    const p = structuredClone(perfil);
    for (const m of p.materias) if (ids.has(m.id)) Object.assign(m, muda);
    return (
      planejar(p, hoje, 28)
        .flatMap((d) => d.blocos)
        .filter((b) => ids.has(b.materia))
        .reduce((a, b) => a + b.min, 0) / 4
    );
  };
  const jeito = (id, nome, total, muda) => {
    const precisa = total / semanas;
    const tem = reserva(muda);
    return { id, nome, precisa: Math.ceil(precisa), tem: Math.round(tem), cabe: tem >= precisa };
  };
  const r = [];
  if (min)
    r.push(
      jeito('normal', 'Ouvir tudo, na velocidade normal', min, { rapida: false, forca: false }),
      jeito('veloz', 'Ouvir tudo em 1,5×', min / 1.5, { rapida: false, forca: false }),
    );
  r.push(
    jeito('rapida', `Aula rápida: slides e conferência, ${RAPIDA} min`, faltam * RAPIDA, {
      rapida: true,
      forca: false,
    }),
  );
  r.push(jeito('forca', 'Aula rápida, com prioridade no plano', faltam * RAPIDA, { rapida: true, forca: true }));
  return {
    faltam,
    horas: Math.round(min / 60),
    prazo,
    semanas: Math.floor(semanas),
    porSemana: Math.ceil(faltam / semanas),
    jeitos: r,
    atual: l.every((m) => m.rapida)
      ? l.every((m) => m.forca)
        ? 'forca'
        : 'rapida'
      : perfil.ajustes?.veloz === 1.5
        ? 'veloz'
        : 'normal',
  };
}

// ---------- Provas: as disciplinas de um curso, na ordem das pastas ----------
export function disciplinas(m, aulas) {
  const v = new Map();
  aulas.forEach((a, i) => {
    if (!v.has(a.grupo)) v.set(a.grupo, []);
    v.get(a.grupo).push({ ...a, n: i + 1 });
  });
  return [...v].map(([nome, l], k) => ({
    k,
    nome,
    aulas: l,
    total: l.length,
    estado: m.provas?.[nome] || '',
    rever: l.filter((a) => m.sei?.[a.n] === 'v').length,
    prontas: l.filter((a) => m.sei?.[a.n] === 's' || (a.n <= m.feitas && m.sei?.[a.n] !== 'v')).length,
  }));
}
// Primeiro a que está mais perto de ficar pronta: rende uma prova feita mais cedo.
// Ambientação, aulas interativas e afins costumam não ter prova: ficam para o fim, mas quem decide é a pessoa.
const EXTRA = /ambienta[cç]|interativ|metodologia|desafio/i;
export const proximaProva = (l) =>
  l
    .filter((d) => !d.estado)
    .sort(
      (a, b) => EXTRA.test(a.nome) - EXTRA.test(b.nome) || b.prontas / b.total - a.prontas / a.total || a.k - b.k,
    )[0] || null;
// ---------- Foco de estudo: um objetivo com matérias. Trocar pausa o resto e não apaga nada ----------
// Matérias sem objetivo formam o grupo '' (soltas).
export function focos(perfil) {
  const g = (p) => {
    const ms = perfil.materias.filter((m) => (p ? m.plano === p.id : !perfil.planos.some((y) => y.id === m.plano)));
    const a = ms.map(andamento);
    const t = a.reduce((x, y) => x + y.total, 0);
    const f = a.reduce((x, y) => x + y.feitos, 0);
    return {
      id: p?.id || '',
      nome: p?.nome || 'Matérias sem objetivo',
      foco: p?.foco || '',
      materias: ms,
      ativo: ms.some((m) => m.ativa),
      feitos: f,
      total: t,
      pct: t ? Math.round((f / t) * 100) : 0,
    };
  };
  return [...perfil.planos.map(g), g(null)].filter((x) => x.id || x.materias.length);
}
export function trocarFoco(perfil, ids, momento = Date.now()) {
  for (const g of focos(perfil)) {
    const quer = ids.includes(g.id);
    const p = perfil.planos.find((x) => x.id === g.id);
    const onde = p || perfil.ajustes;
    if (quer === g.ativo) continue;
    // guarda o que a pessoa já tinha deixado em pausa, para voltar igual
    if (!quer) {
      onde.pausadas = g.materias.filter((m) => !m.ativa).map((m) => m.id);
      g.materias.forEach((m) => (m.ativa = false));
    } else {
      const f = new Set(onde.pausadas || []);
      const todas = g.materias.every((m) => f.has(m.id));
      g.materias.forEach((m) => (m.ativa = todas || !f.has(m.id)));
    }
    if (p) p.em = momento;
  }
  return perfil;
}
// Cria o foco a partir da lista pronta. Matéria que a pessoa já tem não é repetida: volta a ficar ativa e guarda o progresso.
export function criarFoco(perfil, def, trilhas, id, { nome = def.nome, quais = null, so = true } = {}) {
  const p = { id: id(), tipo: 'livre', foco: def.id || '', nome: nome.slice(0, 80), data: '', em: Date.now() };
  if (so) trocarFoco(perfil, []);
  perfil.planos.push(p);
  def.materias.forEach((d, i) => {
    if (quais && !quais.includes(i)) return;
    const t = d.trilha && trilhas.find((x) => x.id === d.trilha);
    const tem = t && perfil.materias.find((m) => m.topicos?.some((x) => t.topicos.some((y) => y.id === x.id)));
    if (tem) {
      tem.ativa = true;
      if (!perfil.planos.some((x) => x.id === tem.plano)) tem.plano = p.id;
      return;
    }
    const tp = t ? t.topicos.map((x) => ({ id: x.id, nome: x.nome })) : d.topicos.map((x) => ({ id: id(), nome: x }));
    perfil.tirados = perfil.tirados.filter((x) => !tp.some((y) => y.id === x));
    perfil.materias.push({
      id: id(),
      nome: t ? t.nome : d.nome,
      grupo: def.nome,
      plano: p.id,
      tipo: 'topicos',
      ativa: true,
      peso: 1,
      topicos: tp,
    });
  });
  return p;
}
// ---------- Achar material: monta a pesquisa e ordena pelo que serve para esta pessoa ----------
const VAZIAS = new Set(
  'a o as os de da do das dos e em no na nos nas para por com sem um uma ao aos ou que como sua seu ate sobre entre conceitos introducao aula parte'.split(
    ' ',
  ),
);
export const palavras = (t) =>
  semAcento(t)
    .split(/[^a-z0-9]+/)
    .filter((x) => (x.length > 2 || /^(ip|ia|c)$/.test(x)) && !VAZIAS.has(x));
export const assuntoLimpo = (t) =>
  String(t || '')
    .replace(/^aula\s*\d+\s*[-–:]\s*/i, '')
    .replace(/\([^)]*\)/g, ' ')
    .trim()
    .replace(/\s[IVX]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
// "Arquitetura TCP-IP - Camada de Rede - ARP e RARP": o último pedaço é o assunto, e o começo ajuda no contexto.
const partes = (t) => {
  const l = assuntoLimpo(t)
    .split(/\s+[-–]\s+/)
    .filter((x) => palavras(x).length);
  return { a: l.at(-1) || assuntoLimpo(t), antes: l.slice(0, -1).join(' ') };
};
const GENERICAS = new Set(
  'teoria base basica basico bases fundamentos geral gerais pratica praticar ciencia ciencias materias comuns'.split(
    ' ',
  ),
);
// Da pesquisa mais exata para a mais aberta. O contexto evita confundir "Escalas" de música com escala de trabalho.
export function pesquisas(assunto, contexto = '') {
  const { a, antes } = partes(assunto);
  const p = palavras(a);
  const c = [...new Set(palavras(`${p.length < 3 ? antes : ''} ${contexto}`))]
    .filter((x) => !p.includes(x) && !GENERICAS.has(x))
    .slice(0, 2)
    .join(' ');
  const curto = p.slice(0, 3).join(' ');
  const v = new Set();
  return [`${a} ${c}`, `${curto} ${c}`, a]
    .map((x) => x.trim())
    .filter((x) => {
      const k = palavras(x).join(' ');
      return k && !v.has(k) && v.add(k);
    });
}
const raiz = (x) => x.slice(0, Math.max(4, x.length - 2));
export function ordenar(itens, { assunto, contexto = '', bloco = 25, tipo = '', gosto = {}, fora = [] }, n = 5) {
  const pt = partes(assunto);
  const p = [...new Set(palavras(pt.a).map(raiz))];
  const c = [
    ...new Set(
      palavras(`${pt.antes} ${contexto}`)
        .filter((x) => !GENERICAS.has(x))
        .map(raiz),
    ),
  ].filter((x) => !p.includes(x));
  const vistos = new Set();
  const r = [];
  const conta = (l, ps) => l.filter((x) => ps.some((y) => y.startsWith(x))).length;
  for (const x of itens) {
    const t = palavras(x.t);
    const tudo = [...t, ...palavras(x.d), ...palavras(x.autor)];
    const chave = semAcento(x.t).replace(/[^a-z0-9]/g, '');
    if (!p.length || vistos.has(chave) || fora.includes(x.u)) continue;
    vistos.add(chave);
    const noTitulo = conta(p, t) / p.length;
    const noTodo = conta(p, tudo) / p.length;
    const ctx = c.length ? conta(c, tudo) > 0 : true;
    // Corta o que só cita o assunto de passagem. Assunto de uma palavra precisa também do contexto.
    // Verbete com o nome por extenso: "Address Resolution Protocol" serve para ARP.
    const extenso =
      tipo === 'ler' &&
      /^[A-Z0-9]{2,6}([\s/,-]+(e\s+)?[A-Z0-9]{2,6})*$/.test(pt.a.trim()) &&
      noTitulo < 0.5 &&
      noTodo >= 0.5 &&
      ctx &&
      conta(p, palavras(x.d.slice(0, 120))) > 0;
    if (!extenso && (noTitulo < 0.5 || noTodo < 0.6 || (!ctx && (p.length === 1 || noTitulo < 1)))) continue;
    let nota =
      noTitulo * 5 +
      noTodo * 2 +
      (ctx ? 2 : 0) -
      Math.min(2, Math.max(0, t.length - p.length - 4) * 0.2) +
      Math.max(-3, Math.min(3, gosto[x.autor] || 0)) +
      (x.cit ? Math.min(1, Math.log10(x.cit + 1) / 2) : 0);
    const por = [];
    if (tipo === 'audio') {
      if (!x.min || x.min > bloco * 5) nota -= 3;
      else if (x.min <= bloco) {
        nota += 2;
        por.push(`${x.min} min, cabe no seu bloco`);
      } else {
        nota -= 1;
        por.push(`${x.min} min, dá para ouvir em ${Math.ceil(x.min / bloco)} partes`);
      }
    }
    if ((gosto[x.autor] || 0) > 0) por.push('você gostou desta fonte');
    r.push({ ...x, nota, por: por.join(', ') });
  }
  return r.sort((a, b) => b.nota - a.nota).slice(0, n);
}
export const idVideo = (l) =>
  /(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(String(l))?.[1] ||
  '';
// Pesquisa pronta no YouTube, com a duração que combina com o tamanho do bloco.
export const buscaVideo = (assunto, contexto, bloco) =>
  'https://www.youtube.com/results?search_query=' +
  encodeURIComponent(pesquisas(assunto, contexto)[0] + ' aula') +
  '&sp=' +
  (bloco >= 40 ? 'EgIYAg%3D%3D' : 'EgIYAw%3D%3D');
// O que mais precisa de reforço: assuntos com erro em aberto, depois os próximos do plano.
export function pedeReforco(perfil, hoje, base, n = 6) {
  const ativos = new Map(
    perfil.materias.filter((m) => m.ativa).flatMap((m) => (m.topicos || []).map((t) => [t.id, { m, t }])),
  );
  const r = new Map();
  const poe = (m, t, nome, por) => {
    const k = `${m.id}:${t}`;
    if (!r.has(k)) r.set(k, { materia: m.id, topico: String(t), nome, por });
  };
  for (const b of planejar(perfil, hoje, 1, base)[0].blocos)
    if (!b.revisar) {
      const m = perfil.materias.find((x) => x.id === b.materia);
      if (m) poe(m, b.topico, b.nome, 'no plano de hoje');
    }
  const erros = new Map();
  for (const q of errosAtivos(perfil, base))
    if (ativos.has(q.topico)) erros.set(q.topico, (erros.get(q.topico) || 0) + 1);
  for (const [k, q] of [...erros].sort((a, b) => b[1] - a[1]))
    poe(ativos.get(k).m, k, ativos.get(k).t.nome, `${q} ${q > 1 ? 'erros' : 'erro'} para vencer`);
  for (const m of perfil.materias.filter((x) => x.ativa)) {
    const p = proximo(m);
    if (p) poe(m, p.id, p.nome, 'próximo da matéria');
  }
  return [...r.values()].slice(0, n);
}
// O verbete com o nome exato fala mesmo do assunto? O contexto separa "Escalas" de música de outras escalas.
export function serveDireto(pagina, assunto, contexto = '') {
  const { a } = partes(assunto);
  const p = palavras(a).map(raiz);
  const t = palavras(pagina.t);
  const x = palavras(pagina.texto.slice(0, 6000));
  const c = [
    ...new Set(
      palavras(contexto)
        .filter((y) => !GENERICAS.has(y))
        .map(raiz),
    ),
  ].filter((y) => !p.includes(y));
  if (
    !p.length ||
    /desambigua|pode referir-se a|pode se referir a/i.test(pagina.texto.slice(0, 400)) ||
    !p.some((y) => [...t, ...x.slice(0, 60)].some((z) => z.startsWith(y)))
  )
    return false;
  // Nome próprio do assunto, sem outros significados: "Bioquímica" e "Processo penal" servem mesmo sem citar o contexto.
  // Nome de uma palavra só precisa ao menos citar a área em algum lugar: "Agrupamento" de dados não é o militar.
  const cita = () => !c.length || palavras(pagina.texto).some((z) => c.some((y) => z.startsWith(y)));
  if (
    t.map(raiz).join() === p.join() &&
    (p.length > 1 || (a.length >= 8 && cita())) &&
    !/outros significados/i.test(pagina.texto.slice(0, 300))
  )
    return true;
  return !c.length || c.some((y) => x.filter((z) => z.startsWith(y)).length >= 2);
}
// O texto achado pela pesquisa é da mesma área? "Classificação de risco" de enfermagem não é a de crédito.
export function mesmaArea(pagina, assunto, contexto = '') {
  const p = palavras(partes(assunto).a).map(raiz);
  const c = [
    ...new Set(
      palavras(contexto)
        .filter((y) => !GENERICAS.has(y))
        .map(raiz),
    ),
  ].filter((y) => !p.includes(y));
  if (!c.length || serveDireto(pagina, assunto, contexto)) return true;
  const x = palavras(pagina.t + ' ' + pagina.texto);
  return c.some((y) => x.filter((z) => z.startsWith(y)).length >= 2);
}
