import test from 'node:test';
import a from 'node:assert/strict';
import * as R from '../web/redes.js';
import * as N from '../web/nucleo.js';
test('sub-redes: contas conhecidas', () => {
  const s = R.sub('200.45.32.165', 28);
  a.deepEqual([s.rede, s.broadcast, s.mascara, s.uteis], ['200.45.32.160', '200.45.32.175', '255.255.255.240', 14]);
  a.equal(R.sub('172.16.37.9', 20).rede, '172.16.32.0');
  a.equal(R.prefixo('255.255.240.0'), 20);
  a.equal(R.prefixo('255.0.255.0'), null);
  a.equal(R.paraN('1.2.3.256'), null);
});
test('exercícios: 6000 contas conferidas por outro caminho', () => {
  for (let i = 0; i < 6000; i++) {
    const e = R.exercicio(1 + (i % 3));
    a.ok(R.confere(e, e.r));
    a.ok(!R.confere(e, ''));
    a.ok(!/NaN|undefined/.test(JSON.stringify(e)), e.p);
    const m = e.p.match(/([\d.]+)\/(\d+)/);
    if (e.tipo === 'rede' || e.tipo === 'broadcast') {
      const b = m[1]
        .split('.')
        .map((x) => (+x).toString(2).padStart(8, '0'))
        .join('')
        .slice(0, +m[2])
        .padEnd(32, e.tipo === 'rede' ? '0' : '1');
      a.equal(
        e.r,
        b
          .match(/.{8}/g)
          .map((x) => parseInt(x, 2))
          .join('.'),
      );
      a.ok(e.passos.at(-1).includes(e.r));
    }
    if (e.tipo === 'prefixo') {
      const n = +e.p.match(/\d+/)[0];
      const c = 2 ** (32 - +e.r.slice(1)) - 2;
      a.ok(c >= n && c / 2 - 1 < n);
    }
    if (e.tipo === 'mesma') {
      const [, x, y, p] = e.p.match(/^([\d.]+) e ([\d.]+), com máscara \/(\d+)/);
      const f = (z) =>
        z
          .split('.')
          .map((k) => (+k).toString(2).padStart(8, '0'))
          .join('')
          .slice(0, +p);
      a.equal(f(x) === f(y) ? 'sim' : 'não', e.r);
    }
  }
});
test('chamados: todos começam quebrados e só o conserto certo resolve', () => {
  for (const c of R.CHAMADOS) {
    const w = R.abrirChamado(c.id);
    a.ok(!R.abre(w, ...c.alvo), c.id);
    for (const [k, [, f]] of Object.entries(R.CONSERTOS))
      if (k !== c.certo) {
        const v = R.abrirChamado(c.id);
        f(v);
        a.ok(!R.abre(v, ...c.alvo), `${c.id} com ${k}`);
      }
    if (c.certo === 'flushdns') R.comando(w, 'ipconfig /flushdns');
    else R.CONSERTOS[c.certo][1](w);
    if (c.depois) {
      a.ok(!R.abre(w, ...c.alvo));
      R.comando(w, c.depois);
    }
    a.ok(R.abre(w, ...c.alvo), c.id + ' resolvido');
  }
});
test('terminal mostra a pista de cada chamado', () => {
  const r = (id, l) => R.comando(R.abrirChamado(id), l);
  a.match(r('cabo', 'ipconfig'), /desconectada/);
  a.match(r('dhcp', 'ipconfig'), /169\.254/);
  a.match(r('dhcp', 'ipconfig /renew'), /DHCP/);
  a.match(r('dns', 'ping 8.8.8.8'), /respondidos = 4/);
  a.match(r('dns', 'ping www.exemplo.com.br'), /encontrar o host/);
  a.match(r('gw', 'ping intranet.empresa.local'), /respondidos = 4/);
  a.match(r('gw', 'tracert 8.8.8.8'), /inacessível/);
  a.match(r('web', 'ping intranet.empresa.local'), /respondidos = 4/);
  a.match(r('web', 'tnc intranet.empresa.local 443'), /atendeu: +não/);
  a.match(r('prov', 'tracert 8.8.8.8'), /1 .*192\.168\.10\.1\n.*\*/);
  a.match(r('cache', 'ping intranet.empresa.local'), /\.15\]/);
  a.match(r('cache', 'nslookup intranet.empresa.local'), /\.20$/);
  a.match(r('masc', 'ping impressora.empresa.local'), /encontrar|respondidos/);
  a.match(r('masc', 'ping 192.168.10.50'), /respondidos = 4/);
  a.match(r('masc', 'ping 192.168.10.1'), /inacessível|geral/);
  for (const l of ['', 'xyz', 'ping', 'tnc a', 'ping <b>', 'arp -a', 'ajuda', 'ip a'])
    a.equal(typeof r('cabo', l), 'string');
  a.equal(r('cabo', 'cls'), null);
  console.log(r('dns', 'ping nada'));
});
test('laboratório: progresso sobrevive a completar e juntar', () => {
  const p = N.completar({
    id: 'x',
    nome: 'X',
    materias: [],
    sessoes: [],
    datas: [],
    lab: { chamados: { cabo: '2026-12-28' }, contas: [1, 2], viagens: {} },
  });
  a.equal(p.lab.contas[1], 2);
  const q = N.completar({ id: 'x', nome: 'X', materias: [], sessoes: [], datas: [] });
  a.ok(N.juntar(p, q).lab?.chamados.cabo);
  a.ok(N.juntar(q, p).lab?.chamados.cabo);
});
test('viagem: caminhos usam só fios que existem', () => {
  const f = new Set(R.FIOS.map((x) => [...x].sort().join()));
  for (const v of R.VIAGENS)
    for (const p of v.passos)
      for (const r of p.via) for (let i = 1; i < r.length; i++) a.ok(f.has([r[i - 1], r[i]].sort().join()), v.id + p.t);
});
