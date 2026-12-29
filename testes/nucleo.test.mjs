import test from 'node:test';
import a from 'node:assert/strict';
import * as N from '../web/nucleo.js';
const m = (id, n = 3, x = {}) => ({
  id,
  nome: id,
  tipo: 'topicos',
  ativa: true,
  peso: 1,
  topicos: Array.from({ length: n }, (_, i) => ({ id: id + i, nome: id + i })),
  ...x,
});
const plantao = () =>
  N.novoPerfil({
    nome: 'T',
    materias: [m('mat'), m('por')],
    rotina: {
      feriados: true,
      semana: Array(7).fill({ min: 0, hora: '' }),
      ciclo: {
        inicio: '2026-09-03',
        cada: 2,
        util: { min: 15, hora: '12:30' },
        livre: { min: 50, hora: '09:30' },
        depois: { min: 0, hora: '' },
      },
    },
  });
test('datas e feriados', () => {
  a.equal(N.entre('2026-12-28', '2027-08-20'), 235);
  a.equal(N.diaSemana('2026-12-28'), 1);
  a.ok(N.feriado('2027-03-26'));
  a.ok(!N.feriado('2027-03-25'));
  a.ok(!N.dataValida('2027-02-30'));
});
test('escala de plantão', () => {
  const w = N.planejar(plantao(), '2026-12-28');
  a.deepEqual(
    w.map((d) => d.tipo),
    ['plantao', 'depois', 'plantao', 'depois', 'plantao', 'depois', 'plantao'],
  );
  a.deepEqual(
    w.map((d) => d.min),
    [15, 0, 15, 0, 50, 0, 50],
  );
  a.equal(w[4].blocos.length, 2);
});
test('escala antes da data inicial', () => a.equal(N.dia(plantao(), '2026-09-01').tipo, 'plantao'));
test('alterna matérias', () => {
  const b = N.planejar(plantao(), '2027-01-01', 1)[0].blocos;
  a.notEqual(b[0].materia, b[1].materia);
});
test('dia perdido não acumula', () => {
  const p = plantao();
  a.equal(
    N.planejar(p, '2026-12-30', 1)[0].blocos.reduce((s, b) => s + b.min, 0),
    15,
  );
});
test('estudo de hoje desconta e fecha o dia', () => {
  const p = plantao();
  N.registrar(p, { materia: 'mat', topico: 'mat0', min: 15, dia: '2026-12-28', concluiu: true });
  a.equal(N.agora(p, '2026-12-28').tipo, 'feito');
  a.equal(p.materias[0].topicos[0].feito, '2026-12-28');
  a.equal(N.agora(p, '2026-12-28', 'leve').tipo, 'relembrar');
});
test('pós-plantão é descanso, com opção pequena', () => {
  const x = N.agora(plantao(), '2026-12-29');
  a.equal(x.tipo, 'descanso');
  a.ok(x.nome && x.min <= 10);
});
test('aulas avançam em sequência e respeitam o total', () => {
  const p = plantao();
  p.materias = [
    { id: 'pos', nome: 'Pós', tipo: 'aulas', ativa: true, peso: 1, total: 3, feitas: 1, prazo: '2027-08-20' },
  ];
  a.deepEqual(
    N.planejar(p, '2027-01-01', 3).flatMap((d) => d.blocos.map((b) => b.topico)),
    ['2', '3'],
  );
  N.registrar(p, { materia: 'pos', topico: '2', min: 25, dia: '2027-01-01', concluiu: true });
  a.equal(p.materias[0].feitas, 2);
  a.equal(N.ritmo(p.materias[0], '2027-01-01').faltam, 1);
});
test('sem matérias', () => a.equal(N.agora(N.novoPerfil(), '2026-12-28').tipo, 'vazio'));

import fs from 'node:fs';
const base = JSON.parse(fs.readFileSync(new URL('../web/pratica.json', import.meta.url)));
const H = '2026-12-28';
const comMat = (feito) => {
  const p = plantao();
  p.materias = [
    m('mat', 0, {
      topicos: [
        { id: 'mat-1', nome: 'Contas', feito },
        { id: 'mat-2', nome: 'Frações' },
        { id: 'meu', nome: 'Meu assunto' },
      ],
    }),
  ];
  return p;
};
test('conteúdo pronto: ids únicos, assuntos existentes, opções sem repetição', () => {
  const tr = JSON.parse(fs.readFileSync(new URL('../web/trilhas.json', import.meta.url))).flatMap((t) =>
    t.topicos.map((x) => x.id),
  );
  const all = [...base.cartoes, ...base.questoes];
  a.equal(new Set(all.map((x) => x.id)).size, all.length);
  for (const x of all) a.ok(tr.includes(x.topico), x.id);
  for (const q of base.questoes) {
    a.equal(new Set(q.o).size, q.o.length);
    a.ok(q.o.length >= 3 && q.e, q.id);
  }
});
test('perfil antigo ganha os campos novos sem perder nada', () => {
  const p = N.completar({ nome: 'x', sessoes: [1] });
  a.deepEqual([p.sessoes, p.cartoes, p.treinos], [[1], [], []]);
});
test('cartões aparecem no dia seguinte ao estudo', () => {
  const p = comMat(H);
  a.equal(N.devidos(p, H, base).length, 0);
  a.equal(N.devidos(p, '2026-12-29', base).length, 5);
});
test('intervalos crescem (1, 3, 7, 30, 90); erro volta amanhã', () => {
  const p = comMat('2026-12-27');
  const id = 'mat-1-c1';
  const seq = [];
  let d = H;
  for (let i = 0; i < 4; i++) {
    N.responderCartao(p, id, 2, d);
    seq.push(N.entre(d, p.revisao[id].prox));
    d = p.revisao[id].prox;
  }
  a.deepEqual(seq, [3, 7, 30, 90]);
  N.responderCartao(p, id, 0, d);
  a.equal(N.entre(d, p.revisao[id].prox), 1);
  a.equal(p.revisao[id].nivel, 0);
});
test('revisão cabe no tempo do dia e não cobra no descanso', () => {
  const p = comMat('2026-12-20');
  const b = N.planejar(p, H, 1, base)[0].blocos;
  a.ok(b[0].revisar);
  a.equal(
    b.reduce((s, x) => s + x.min, 0),
    15,
  );
  a.equal(N.daVez(p, '2026-12-29', base).length, 0);
  a.equal(N.agora(p, H, 'normal', base).tipo, 'revisar');
  a.equal(N.agora(p, '2026-12-29', 'leve', base).n, 5);
  for (let i = 0; i < 9; i++) p.treinos.push([H, 'z', 1, 1]);
  a.equal(N.daVez(p, H, base).length, 0);
});
test('assunto próprio, sem cartão pronto, também volta', () => {
  const p = comMat();
  p.materias[0].topicos[2].feito = H;
  a.equal(N.devidos(p, '2026-12-29', base)[0].id, 'a:meu');
});
test('caderno de erros: entra ao errar, sai com 2 acertos em dias diferentes', () => {
  const p = comMat(H);
  const q = 'mat-1-q1';
  N.responderQuestao(p, q, false, H);
  a.equal(N.caderno(p, base).length, 1);
  N.responderQuestao(p, q, true, H);
  a.equal(p.erros[q].seguidas, 0);
  N.responderQuestao(p, q, true, '2026-12-29');
  a.equal(p.erros[q].seguidas, 1);
  N.responderQuestao(p, q, true, '2026-12-29');
  a.ok(p.erros[q]);
  a.equal(N.devidos(p, '2027-01-01', base)[0].id, q);
  N.responderQuestao(p, q, true, '2027-01-01');
  a.equal(N.caderno(p, base).length, 0);
});
test('questões inéditas vêm antes; pontos fracos aparecem', () => {
  const p = comMat(H);
  for (let i = 1; i < 8; i++) N.responderQuestao(p, 'mat-1-q' + i, i > 5, H);
  a.equal(N.escolher(p, base, ['mat-1'], 1)[0].id, 'mat-1-q8');
  const x = N.acertos(p, base, H);
  a.equal(x.pct, 29);
  a.equal(x.fracos[0].id, 'mat-1');
});
test('juntar dois aparelhos: nada se perde e o que foi tirado não volta', () => {
  const pc = N.completar(comMat());
  pc.id = 'x';
  pc.versao = 4;
  pc.config = 100;
  pc.cartoes = [
    { id: 'c1', p: 'a', r: 'b', dia: H },
    { id: 'c2', p: 'a', r: 'b', dia: H },
  ];
  const cel = structuredClone(pc);
  N.registrar(pc, { materia: 'mat', topico: 'mat-1', min: 10, dia: H, concluiu: true });
  N.registrar(cel, { materia: 'mat', topico: 'mat-2', min: 5, dia: H, concluiu: true });
  N.responderQuestao(pc, 'mat-1-q1', false, H);
  N.responderQuestao(cel, 'mat-2-q1', true, H);
  cel.config = 200;
  cel.bloco = 15;
  cel.tirados.push('c1');
  cel.cartoes = cel.cartoes.slice(1);
  pc.cartoes.push({ id: 'c3', p: 'x', r: 'y', dia: H });
  const j = N.juntar(pc, cel);
  a.equal(j.sessoes.length, 2);
  a.equal(j.treinos.length, 2);
  a.equal(j.bloco, 15);
  a.equal(j.versao, 4);
  a.deepEqual(j.cartoes.map((c) => c.id).sort(), ['c2', 'c3']);
  a.ok(j.materias[0].topicos[0].feito && j.materias[0].topicos[1].feito);
  a.ok(j.erros['mat-1-q1']);
  a.deepEqual(N.juntar(j, j).sessoes, j.sessoes);
  a.equal(N.juntar(cel, pc).sessoes.length, 2);
});
test('lembretes só em dia com estudo e hora', () => {
  const r = N.lembretes(plantao(), new Date('2026-12-28T13:00:00').getTime());
  a.equal(r.length, 3);
  a.equal(new Date(r[0].quando).getHours(), 12);
});
test('aula usa o título quando existe', () =>
  a.equal(N.proximo({ tipo: 'aulas', feitas: 1, total: 2, nomes: ['A', 'B'] }).nome, 'B'));
test('edital: maiúsculas, números, ponto e vírgula e linhas', () => {
  const r = N.lerEdital(
    `CONHECIMENTOS BÁSICOS\nLÍNGUA PORTUGUESA: 1 Compreensão de textos. 2 Ortografia oficial. 2.1 Acentuação. 3 Crase.\nRACIOCÍNIO LÓGICO: Proposições; conectivos; tabela-verdade.\nNoções de Informática:\nWindows 11\nPlanilhas`,
  );
  a.deepEqual(
    r.map((x) => x.nome),
    ['Língua portuguesa', 'Raciocínio lógico', 'Noções de Informática'],
  );
  a.deepEqual(r[0].topicos, ['Compreensão de textos', 'Ortografia oficial', 'Acentuação', 'Crase']);
  a.deepEqual(r[1].topicos, ['Proposições', 'conectivos', 'tabela-verdade']);
  a.deepEqual(r[2].topicos, ['Windows 11', 'Planilhas']);
  a.deepEqual(N.lerPlano(N.planoTexto(r)), r);
  a.equal(N.lerEdital('').length, 0);
});
test('importação: aceita texto em volta e recusa o que está incompleto', () => {
  const x = N.lerImportacao(
    'Claro!\n```json\n{"questoes":[{"p":"A?","o":["1","2","2"],"e":"x"},{"p":"","o":[]}],"cartoes":[{"p":"a","r":"b"}]}\n```',
  );
  a.deepEqual([x.questoes.length, x.cartoes.length, x.ruins], [1, 1, 1]);
  a.equal(N.lerImportacao('nada'), null);
  a.equal(N.lerImportacao('{"questoes":"x"}'), null);
});
test('simulado: divide por matéria, corrige e manda erro para o caderno', () => {
  const p = comMat(H);
  const g = [
    { nome: 'A', topicos: ['mat-1'] },
    { nome: 'B', topicos: ['mat-2'] },
  ];
  const it = N.montarSimulado(base, g, 10);
  a.equal(it.length, 10);
  a.equal(it.filter((x) => x.grupo === 'A').length, 5);
  a.equal(new Set(it.map((x) => x.id)).size, 10);
  const s = N.corrigirSimulado(p, { nome: 'S', itens: it, resp: [0, 1, null, 0] }, H, 20);
  a.deepEqual(N.totalSimulado(s), { ok: 2, n: 10, pct: 20 });
  a.equal(N.caderno(p, base).length, 1);
  a.equal(p.treinos.length, 3);
  a.equal(N.montarSimulado(base, g, 999).length, 17);
  a.deepEqual(N.lerPartes('Português: 8/10\nDireito - 5 de 20\nruim\nX: 9/3'), [
    { nome: 'Português', ok: 8, n: 10 },
    { nome: 'Direito', ok: 5, n: 20 },
  ]);
});
test('notas da faculdade', () => {
  const x = N.notas({
    media: 7,
    notas: [
      { peso: 4, nota: 5 },
      { peso: 6, nota: null },
    ],
  });
  a.equal(x.media, 5);
  a.ok(Math.abs(x.precisa - 50 / 6) < 1e-9);
  a.equal(N.notas({}).media, null);
});
test('perto da prova a matéria pesa o dobro', () => {
  const p = comMat();
  p.planos = [{ id: 'k', data: '2027-01-20' }];
  p.materias[0].plano = 'k';
  a.equal(N.pesoDe(p, p.materias[0], H), 2);
  a.equal(N.pesoDe(p, p.materias[0], '2027-02-01'), 1);
});
test('busca sem acento e junção das partes novas', () => {
  const p = N.completar(comMat());
  p.notas = [{ id: 'n', titulo: 'Resumo', texto: 'criptografia assimétrica', em: 1 }];
  a.equal(N.buscar(p, base, 'ASSIMETRICA').find((x) => x.tipo === 'Anotações').itens.length, 1);
  a.equal(N.buscar(p, base, 'a').length, 0);
  const o = structuredClone(p);
  o.notas[0] = { ...o.notas[0], texto: 'nova', em: 2 };
  a.equal(N.juntar(p, o).notas[0].texto, 'nova');
  o.tirados.push('n');
  a.equal(N.juntar(p, o).notas.length, 0);
});
test('semana e calor', () => {
  const p = plantao();
  p.sessoes = [{ dia: H, min: 15 }];
  a.deepEqual(N.semana(p, H), { meta: 130, feito: 15, pct: 12 });
  a.equal(N.calor(p, H, 2).length, 8);
});
test('domínio: última resposta, poucas questões e tempo parado', () => {
  const p = comMat();
  const d = () => N.dominio(p, base, H).get('mat-1');
  const qs = base.questoes.filter((q) => q.topico === 'mat-1');
  a.equal(d().nivel, 0);
  N.responderQuestao(p, qs[0].id, false, H);
  a.equal(d().nivel, 1);
  N.responderQuestao(p, qs[0].id, true, H);
  const um = d().pct;
  a.ok(um > 0 && um < 50);
  for (const q of qs) N.responderQuestao(p, q.id, true, H);
  a.equal(d().pct, 100);
  a.equal(d().nivel, 3);
  a.equal(N.dominio(p, base, N.somar(H, 60)).get('mat-1').pct, 70);
  a.ok(N.preparo(p.materias, N.dominio(p, base, H)).pct <= 100);
});
test('aula guiada: erro volta uma vez e placar conta só a primeira resposta', () => {
  const p = comMat();
  const g = { passos: [{}, {}], exemplo: {}, cuidado: 'x' };
  const s = N.montarSessao(p, base, g, { materia: 'mat', topico: 'mat-1', nome: 'x' }, H);
  a.equal(s.etapas.map((e) => e.k).join(''), 'ppxwqqqqqf');
  s.i = 4;
  const n = s.etapas.length;
  N.responderSessao(p, s, 1, H);
  a.equal(s.etapas.length, n + 1);
  N.responderSessao(p, s, 0, H);
  a.equal(s.etapas[4].resp, 1);
  s.i = 9;
  N.responderSessao(p, s, 0, H);
  a.equal(p.treinos.length, 1);
  a.deepEqual(N.placar(s), { n: 1, ok: 0, passou: false });
  a.equal(
    N.montarSessao(p, base, g, { topico: 'mat-1' }, H, true)
      .etapas.map((e) => e.k)
      .join(''),
    'ppwqqf',
  );
});
test('conferência da pós: palavras do ponto e pergunta certa por aula', () => {
  const pt = [{ ch: ['fisico', 'arp', 'ethern'] }, { ch: ['bootp', 'rarp'] }];
  a.deepEqual(N.lembrados('O ARP acha o endereço Físico', pt), [true, false]);
  a.deepEqual(N.lembrados('um protocolo com pacote e request', [{ ch: ['rarp', 'protoc', 'pacote'] }]), [false]);
  a.deepEqual(N.lembrados('', pt), [false, false]);
  a.equal(N.daPos({ 'Aula 4': 1, 'Aula 43 - X': 2 }, 'Aula 43 - X e Y'), 2);
  a.equal(N.daPos({ 'Aula 4 ': 1 }, 'Aula 5'), null);
});
test('conta do prazo: soma o que falta e a prioridade aumenta a reserva', () => {
  const p = comMat();
  p.materias.push({
    id: 'pos',
    nome: 'Pós',
    tipo: 'aulas',
    ativa: true,
    total: 100,
    feitas: 40,
    prazo: N.somar(H, 70),
  });
  const c = N.contaPrazo(p, p.materias, { pos: 1800 }, H);
  a.equal(c.faltam, 60);
  a.equal(c.horas, 30);
  a.equal(c.porSemana, 6);
  a.equal(c.jeitos[0].precisa, 180);
  a.equal(c.jeitos[1].precisa, 120);
  a.equal(c.jeitos[2].precisa, 60);
  a.ok(c.jeitos[3].tem > c.jeitos[2].tem);
  a.equal(N.contaPrazo(p, [p.materias[0]], {}, H), null);
  p.materias.at(-1).forca = true;
  a.equal(N.agora(p, H, 'bem').materia, 'pos');
  p.materias.at(-1).rapida = true;
  a.ok(
    N.planejar(p, H, 14)
      .flatMap((d) => d.blocos)
      .filter((b) => b.materia === 'pos')
      .every((b) => b.min < 18),
  );
});
test('provas: o que já sabe sai da fila e conta como feito', () => {
  const m = { id: 'p', tipo: 'aulas', ativa: true, total: 10, feitas: 2, sei: { 3: 's', 4: 'v', 5: 's', 1: 's' } };
  const p = { ...comMat(), materias: [m] };
  a.equal(N.andamento(m).feitos, 4);
  a.equal(N.proximo(m).id, '4');
  a.equal(N.proximo(m, 1).id, '6');
  N.registrar(p, { materia: 'p', topico: '8', min: 5, dia: H, concluiu: true });
  a.equal(m.sei[8], 's');
  a.equal(m.feitas, 2);
  N.registrar(p, { materia: 'p', topico: '4', min: 5, dia: H, concluiu: true });
  a.equal(m.feitas, 5);
  a.equal(N.andamento(m).feitos, 6);
  m.feitas = 9;
  m.sei[10] = 's';
  a.equal(N.proximo(m), null);
  a.equal(N.andamento(m).pct, 100);
  const l = N.disciplinas(
    { feitas: 2, sei: { 1: 'v', 4: 's' }, provas: { B: 'feita' } },
    ['A', 'A', 'B', 'C'].map((g) => ({ grupo: g, nome: g, arqs: [] })),
  );
  a.deepEqual(
    l.map((d) => [d.nome, d.prontas, d.rever, d.estado]),
    [
      ['A', 1, 1, ''],
      ['B', 0, 0, 'feita'],
      ['C', 1, 0, ''],
    ],
  );
  a.equal(N.proximaProva(l).nome, 'C');
  a.equal(
    N.proximaProva([
      { k: 0, nome: 'Ambientação', prontas: 5, total: 5 },
      { k: 1, nome: 'Redes', prontas: 1, total: 5 },
    ]).nome,
    'Redes',
  );
});
test('provas: juntar celular e computador mantém a triagem dos dois', () => {
  const f = (em, x) => ({
    ...plantao(),
    id: 'x',
    materias: [{ id: 'p', nome: 'P', tipo: 'aulas', ativa: true, total: 9, feitas: 1, em, ...x }],
  });
  const r = N.juntar(f(1, { sei: { 2: 's', 3: 's' }, provas: { A: 'feita' } }), f(2, { sei: { 3: '', 4: 'v' } }))
    .materias[0];
  a.deepEqual(r.sei, { 2: 's', 3: '', 4: 'v' });
  a.deepEqual(r.provas, { A: 'feita' });
});
test('foco: trocar pausa o resto, não apaga nada e volta igual', () => {
  let n = 0;
  const id = () => 'i' + ++n;
  const tri = [
    {
      id: 'x',
      nome: 'X',
      topicos: [
        { id: 'x-1', nome: 'um' },
        { id: 'x-2', nome: 'dois' },
      ],
    },
  ];
  const def = { id: 'enf', nome: 'Enf', materias: [{ trilha: 'x' }, { nome: 'Livre', topicos: ['a', 'b', 'c'] }] };
  const p = N.novoPerfil({
    materias: [
      {
        id: 'v',
        nome: 'Velha',
        tipo: 'topicos',
        ativa: true,
        peso: 1,
        topicos: [{ id: 'v1', nome: 'v', feito: '2026-01-01' }],
      },
      { id: 'w', nome: 'Já pausada', tipo: 'topicos', ativa: false, peso: 1, topicos: [{ id: 'w1', nome: 'w' }] },
    ],
  });
  const base = { cartoes: [{ id: 'cv', topico: 'v1', p: '?', r: '!' }], questoes: [] };
  a.equal(N.devidos(p, H, base).length, 1);
  const f = N.criarFoco(p, def, tri, id);
  a.equal(p.materias.length, 4);
  a.deepEqual(
    p.materias.map((m) => m.ativa),
    [false, false, true, true],
  );
  a.equal(N.devidos(p, H, base).length, 0, 'foco guardado não cobra revisão');
  p.materias[2].topicos[0].feito = H;
  N.trocarFoco(p, ['']);
  a.deepEqual(
    p.materias.map((m) => m.ativa),
    [true, false, false, false],
  );
  a.equal(N.devidos(p, H, base).length, 1);
  N.trocarFoco(p, ['', f.id]);
  a.deepEqual(
    p.materias.map((m) => m.ativa),
    [true, false, true, true],
  );
  a.equal(p.materias[2].topicos[0].feito, H);
  const g = N.criarFoco(p, { ...def, id: 'o', nome: 'Outro' }, tri, id);
  a.equal(p.materias.filter((m) => m.topicos.some((t) => t.id === 'x-1')).length, 1, 'não repete matéria pronta');
  a.ok(p.materias[2].ativa);
  a.equal(N.focos(p).find((y) => y.id === g.id).materias.length, 1);
});
test('rotina que muda: qualquer dia vale até cumprir a semana', () => {
  const p = {
    ...comMat(),
    rotina: {
      feriados: true,
      ciclo: null,
      semana: Array(7).fill({ min: 0, hora: '' }),
      livre: { vezes: 2, min: 30, hora: '' },
    },
  };
  const seg = '2026-12-28';
  a.equal(N.dia(p, seg).min, 30);
  a.equal(N.semana(p, seg).meta, 60);
  a.equal(N.planejar(p, seg, 7).filter((d) => d.min).length, 2);
  for (const d of [seg, '2026-12-30']) p.sessoes.push({ dia: d, min: 30, materia: p.materias[0].id });
  a.equal(N.dia(p, '2026-12-30').min, 30);
  a.equal(N.dia(p, '2026-12-31').min, 0);
  a.equal(N.planejar(p, '2026-12-31', 5).filter((d) => d.min).length, 1, 'a semana seguinte recomeça');
  a.equal(N.dia(p, '2027-01-04').min, 30);
});
test('achar material: corta o que só cita e prefere o que cabe no bloco', () => {
  const o = { assunto: 'Sinais vitais', contexto: 'Enfermagem Fundamentos', bloco: 15, tipo: 'audio' };
  const x = (t, min, autor = 'c') => ({ t, min, autor, d: '', u: 'https://x/' + t });
  a.deepEqual(
    N.ordenar(
      [x('Assassinato no Japão', 5), x('Sinais vitais longos', 60), x('Sinais vitais', 12), x('sinais vitais!', 12)],
      o,
    ).map((y) => y.min),
    [12, 60],
  );
  a.equal(N.ordenar([x('Sinais vitais', 12)], { ...o, fora: ['https://x/Sinais vitais'] }).length, 0);
  a.equal(
    N.ordenar([x('Sinais vitais', 12, 'ruim'), x('Aula sinais vitais', 12, 'bom')], {
      ...o,
      gosto: { bom: 3, ruim: -3 },
    })[0].autor,
    'bom',
  );
  a.equal(N.ordenar([x('Escala de trabalho', 5)], { assunto: 'Escalas', contexto: 'Música Teoria' }).length, 0);
  a.match(
    N.pesquisas('Aula 43 - Arquitetura TCP-IP - Camada de Rede - ARP e RARP', 'Segurança')[0],
    /^ARP e RARP arquitetura/,
  );
  a.equal(N.idVideo('https://youtu.be/aqzxYofJ_ck?t=3'), 'aqzxYofJ_ck');
  a.equal(N.idVideo('https://site.com/watch?v=aqzxYofJ_ck'), '');
});
import { aulaDeTexto, roteiro, frases } from '../web/montar.js';
import { PAGINA } from './fonte-falsa.mjs';
import ok from 'node:assert/strict';
test('monta aula só com frases do próprio texto', () => {
  const r = aulaDeTexto(PAGINA, { sorte: () => 0.5 });
  ok.ok(r.guia.passos.length >= 2 && r.questoes.length >= 3);
  const limpo = PAGINA.texto.replace(/\s+/g, ' ');
  for (const f of [...r.questoes.map((q) => q.e), ...r.cartoes.map((c) => c.r)]) ok.ok(limpo.includes(f), f);
  for (const q of r.questoes) {
    ok.equal(new Set(q.o).size, 4);
    for (const x of q.o.slice(1)) ok.ok(!q.e.toLowerCase().includes(x.toLowerCase()), x);
  }
  ok.ok(!JSON.stringify(r).includes('não deve virar'));
});
test('texto curto ou estranho não vira aula', () => {
  ok.equal(aulaDeTexto({ t: 'X', texto: 'Curto demais.', links: [] }), null);
  ok.equal(aulaDeTexto({ t: 'X', texto: '{\\displaystyle a}'.repeat(50), links: [] }), null);
  ok.deepEqual(roteiro({ t: 'X', texto: 'Nada.' }), []);
  ok.deepEqual(frases('O Dr. Silva chegou às 10h. Ele saiu.'), ['O Dr. Silva chegou às 10h.', 'Ele saiu.']);
});
import { serveDireto, mesmaArea } from '../web/nucleo.js';
test('verbete direto: aceita o nome inequívoco e recusa o ambíguo', () => {
  const p = (t, texto) => ({ t, texto });
  ok.equal(
    serveDireto(p('Bioquímica', 'Bioquímica é o estudo da vida, base da medicina.'), 'Bioquímica', 'Medicina'),
    true,
  );
  ok.equal(serveDireto(p('Escala', 'Escala é uma proporção em mapas.'), 'Escalas', 'Música Teoria musical'), false);
  ok.equal(serveDireto(p('Abertura', 'Abertura pode referir-se a: xadrez'), 'Abertura', 'Fotografia'), false);
});
test('nome igual de outra área é recusado', () =>
  ok.equal(
    serveDireto(
      { t: 'Agrupamento', texto: 'Agrupamento é uma unidade militar temporária.' },
      'Agrupamento',
      'Dados e inteligência artificial',
    ),
    false,
  ));
test('texto de outra área é recusado', () => {
  const p = { t: 'Agência de classificação de risco de crédito', texto: 'Avalia dívidas e empresas. '.repeat(20) };
  ok.equal(mesmaArea(p, 'Classificação de risco', 'Enfermagem Urgência'), false);
  ok.equal(mesmaArea(p, 'Classificação de risco', ''), true);
  ok.equal(
    mesmaArea(
      { t: 'Triagem', texto: 'Na enfermagem, a triagem. A enfermagem classifica.' },
      'Classificação de risco',
      'Enfermagem Urgência',
    ),
    true,
  );
});
import { comTermos, definir, juntarAulas } from '../web/montar.js';
import { VERBETES } from './fonte-falsa.mjs';
import { procurador } from '../web/montagem.js';
test('definições: só frases que definem mesmo', () => {
  ok.deepEqual(definir(VERBETES[0]), {
    termo: 'magma',
    d: 'Rocha derretida guardada no interior do planeta, sujeita a grande pressão',
  });
  ok.equal(definir({ t: 'Lava', x: 'Muitas ilhas surgiram depois de erupções no fundo do mar.' }), null);
  ok.equal(definir({ t: 'Basalto', x: 'O granito é uma rocha clara usada em construções e monumentos.' }), null);
});
test('questões de definição têm quatro opções de coisas diferentes', () => {
  const r = comTermos(aulaDeTexto(PAGINA, { sorte: () => 0.5 }), VERBETES, () => 0.5);
  const d = r.questoes.filter((q) => /^O que é|^Qual termo/.test(q.p));
  ok.ok(d.length >= 2);
  for (const q of r.questoes) {
    ok.equal(new Set(q.o).size, 4);
    ok.ok(q.e.length > 20);
  }
  const aula = r.guia.passos.at(-1).x;
  for (const q of d) ok.ok(aula.includes(q.e.split(': ')[1]), q.e);
  ok.equal(comTermos(aulaDeTexto(PAGINA), []).guia.fonte.verbetes, undefined);
});
test('assunto duplo vira uma aula só', async () => {
  const pg = (t) => ({ ...PAGINA, t, texto: PAGINA.texto.replaceAll('Vulcanologia', t) });
  const p = procurador(
    async (s, t) => {
      if (['Ossos', 'Articulações'].includes(t)) return pg(t);
      throw new Error('nada');
    },
    async () => ({ itens: [] }),
  );
  const c = await p.direto('Ossos e articulações', '');
  ok.equal(c.length, 1);
  ok.equal(c[0].com.t, 'Articulações');
  const r = await p.aula(pg('Ossos'), c[0], 'Ossos e articulações', '', async () => ({ itens: VERBETES }));
  ok.equal(r.guia.fonte.mais.t, 'Articulações');
  ok.ok(r.guia.passos.some((x) => x.t === 'Articulações'));
  ok.equal(typeof juntarAulas, 'function');
});
