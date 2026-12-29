// Telas do Laboratório: viagem do pacote, sub-redes e chamados.
import * as redes from './redes.js';
export function laboratorio(ctx) {
  const { escapar, avisar, salvar, desenhar, irPara: abrirTela } = ctx;
  let trajeto = { v: 0, i: 0, resp: null };
  const subrede = { pref: 26, n: 77 };
  let exercicio = null;
  let chamado = null;
  let animacoes = [];
  let ordem = null;
  const $ = (q) => document.querySelector(q);
  const registro = () => (ctx.perfil.lab ||= { chamados: {}, contas: [0, 0], viagens: {} });
  const ABAS = [
    ['viagem', 'Viagem do pacote'],
    ['subredes', 'Sub-redes'],
    ['chamados', 'Chamados de suporte'],
  ];
  const topo = (a) =>
    `<div><h1>Laboratório</h1><p>Uma rede de mentira para mexer sem medo. Nada aqui afeta o seu computador.</p></div><div class="abas">${ABAS.map(([k, n]) => `<button data-f="ir" data-x="laboratorio:${k}" ${k === a ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</div>`;
  // ----- viagem -----
  const FIGURAS = {
    pc: '<rect x="-24" y="-20" width="48" height="31" rx="4"/><path d="M-10 18h20M0 11v7"/>',
    imp: '<path d="M-13-9v-12h26v12M-13 9h-9V-9h44V9h-9M-13 3h26v16h-26z"/>',
    sw: '<rect x="-28" y="-13" width="56" height="26" rx="5"/><path d="M-17 0h.5M-6 0h.5M5 0h.5M16 0h.5"/>',
    rot: '<rect x="-26" y="-3" width="52" height="21" rx="5"/><path d="M-15-3v-17M15-3v-17M-14 8h.5M-4 8h.5"/>',
    prov: '<path d="M-17 15a11 11 0 0 1-1-22 15 15 0 0 1 28-4 12 12 0 0 1 8 26z"/>',
    dns: '<rect x="-19" y="-22" width="38" height="13" rx="3"/><rect x="-19" y="-6" width="38" height="13" rx="3"/><rect x="-19" y="10" width="38" height="13" rx="3"/>',
    site: '<circle r="22"/><path d="M-22 0h44M0-22c13 14 13 30 0 44M0-22c-13 14-13 30 0 44"/>',
  };
  function mapa(p) {
    const usa = new Set((p.via || []).flatMap((r) => r.slice(1).map((b, i) => [r[i], b].sort().join())));
    const toca = new Set((p.via || []).flat());
    return `<svg class="rede" viewBox="0 0 950 380" role="img" aria-label="Rede com computador, impressora, switch, roteador, provedor, DNS e site"><rect class="casa" x="14" y="20" width="560" height="345" rx="22"/><text class="rot2" x="34" y="48">Rede local, 192.168.10.0/24</text>${redes.FIOS.map(([a, b]) => `<line class="${usa.has([a, b].sort().join()) ? 'usa' : ''}" x1="${redes.NOS[a][0]}" y1="${redes.NOS[a][1]}" x2="${redes.NOS[b][0]}" y2="${redes.NOS[b][1]}"/>`).join('')}${Object.entries(
      redes.NOS,
    )
      .map(
        ([k, [x, y, n, ip]]) =>
          `<g class="lab-no ${toca.has(k) ? 'toca' : ''}" transform="translate(${x} ${y})"><circle class="fundo" r="38"/>${FIGURAS[k]}<text y="56">${n}</text><text class="ip" y="74">${ip}</text></g>`,
      )
      .join('')}<g id="pacotes"></g></svg>`;
  }
  const ROTULOS = [
    ['mo', 'MAC de origem'],
    ['md', 'MAC de destino'],
    ['io', 'IP de origem'],
    ['id', 'IP de destino'],
    ['o', 'Conteúdo'],
  ];
  function viagem() {
    const v = redes.VIAGENS[trajeto.v];
    const p = v.passos[trajeto.i];
    const ant = v.passos
      .slice(0, trajeto.i)
      .reverse()
      .find((y) => y.e)?.e;
    const fim = trajeto.i === v.passos.length - 1;
    ordem ||= p.q ? p.q[1].map((_, k) => k).sort(() => Math.random() - 0.5) : null;
    return `<div class="row">${redes.VIAGENS.map((y, i) => `<button class="chip" data-f="labviagem" data-x="${i}" aria-pressed="${i === trajeto.v}">${y.nome}${registro().viagens?.[y.id] ? ' ✓' : ''}</button>`).join('')}</div>${mapa(p)}<div class="duo"><section class="stackd"><small>Passo ${trajeto.i + 1} de ${v.passos.length}</small><h2>${p.t}</h2><p class="fala2" role="status">${p.x}</p>${p.q ? `<div class="stackd palpite"><b>${p.q[0]}</b>${ordem.map((k) => `<button class="op ${trajeto.resp == null ? '' : k === 0 ? 'ok' : k === trajeto.resp ? 'no' : ''}" data-f="labpalpite" data-x="${k}" ${trajeto.resp == null ? '' : 'disabled'}>${p.q[1][k]}</button>`).join('')}${trajeto.resp == null ? '' : `<p role="status"><b>${trajeto.resp === 0 ? 'Certo!' : 'Ainda não.'}</b> ${p.q[2]}</p>`}</div>` : ''}<div class="row">${fim ? `<button class="go" data-f="labviagem" data-x="${(trajeto.v + 1) % redes.VIAGENS.length}">Ver: ${redes.VIAGENS[(trajeto.v + 1) % redes.VIAGENS.length].nome}</button>` : p.q && trajeto.resp == null ? '' : '<button class="go" data-f="labpasso" data-x="1">Próximo passo</button>'}${trajeto.i ? '<button class="alt" data-f="labpasso" data-x="-1">Voltar</button>' : ''}${p.via.length ? '<button class="alt" data-f="labrever">Ver de novo</button>' : ''}</div></section><section class="envelope"><h3>Envelope do pacote</h3>${p.e ? `<dl>${ROTULOS.map(([k, n]) => `<div class="${ant && ant[k] !== p.e[k] ? 'mudou' : ''}"><dt>${n}</dt><dd>${escapar(p.e[k])}</dd></div>`).join('')}</dl>${ant ? '<small>Em laranja: o que mudou desde o passo anterior.</small>' : ''}` : '<p>Nenhum pacote saiu ainda.</p>'}</section></div>`;
  }
  function mover() {
    for (const a of animacoes) a.cancel();
    animacoes = [];
    const g = $('#pacotes');
    const p = redes.VIAGENS[trajeto.v].passos[trajeto.i];
    if (!g || !p.via.length) return;
    const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
    g.innerHTML = p.via
      .map(
        () => '<g class="pac"><rect x="-17" y="-12" width="34" height="24" rx="4"/><path d="M-17-10 0 3 17-10"/></g>',
      )
      .join('');
    let espera = 0;
    p.via.forEach((r, i) => {
      const el = g.children[i];
      const ks = r.map((n) => ({ transform: `translate(${redes.NOS[n][0]}px, ${redes.NOS[n][1]}px)` }));
      const dur = (r.length - 1) * 650;
      if (parado) {
        el.style.transform = ks.at(-1).transform;
        return;
      }
      el.style.transform = ks[0].transform;
      el.style.opacity = 0;
      const at = p.seq ? espera : r[0] === 'sw' ? 650 : 0;
      animacoes.push(
        el.animate(ks, { duration: dur, delay: at, easing: 'linear', fill: 'both' }),
        el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: dur, delay: at, fill: 'forwards' }),
      );
      espera += dur + 200;
    });
  }
  // ----- sub-redes -----
  function subredes() {
    const base = '192.168.10.';
    const s = redes.sub(base + subrede.n, subrede.pref);
    const ini = +s.rede.split('.')[3];
    const q = 256 / s.total;
    const [ok, n] = registro().contas;
    exercicio ||= nova();
    return `<section class="stackd"><h2>Veja a rede sendo cortada</h2><p>Arraste para dividir a rede 192.168.10.0. Toque em um endereço para ver em qual bloco ele cai.</p><label class="desliza"><span>Tamanho do prefixo: <b>/${subrede.pref}</b></span><input type="range" id="lab-pref" min="24" max="30" value="${subrede.pref}"></label><div class="duo"><div class="enderecos" role="group" aria-label="256 endereços, em ${q} ${q > 1 ? 'blocos' : 'bloco'}">${Array.from(
      { length: 256 },
      (_, i) => {
        const b = Math.floor(i / s.total);
        const meu = i >= ini && i < ini + s.total;
        return `<button tabindex="-1" data-f="labend" data-x="${i}" class="${meu ? 'meu' : b % 2 ? 'par' : ''} ${meu && (i === ini || i === ini + s.total - 1) ? 'ponta' : ''} ${i === subrede.n ? 'este' : ''}" title=".${i}"></button>`;
      },
    ).join(
      '',
    )}</div><dl class="ficha"><div><dt>Endereço</dt><dd>${base}${subrede.n}/${subrede.pref}</dd></div><div><dt>Máscara</dt><dd>${s.mascara}</dd></div><div><dt>Rede</dt><dd>${s.rede}</dd></div><div><dt>Máquinas</dt><dd>${s.primeiro} a ${s.ultimo}</dd></div><div><dt>Broadcast</dt><dd>${s.broadcast}</dd></div><div><dt>Blocos</dt><dd>${q}, com ${s.uteis} máquinas cada</dd></div></dl></div></section>
<section class="stackd treino"><div class="row entre"><h2>Treinar contas</h2><small>${n ? `${ok} de ${n} certas` : 'Exercícios sem fim, sempre diferentes'}</small></div><div class="row">${[
      [1, 'Começo'],
      [2, 'Médio'],
      [3, 'Prova'],
    ]
      .map(
        ([k, t]) =>
          `<button class="chip" data-f="labnivel" data-x="${k}" aria-pressed="${k === (subrede.nivel || 1)}">${t}</button>`,
      )
      .join(
        '',
      )}</div><h3 class="lab-conta">${exercicio.p}</h3>${exercicio.feito == null ? (exercicio.op ? `<div class="row">${exercicio.op.map((o) => `<button class="alt" data-f="labresp" data-x="${o}">${o === 'sim' ? 'Sim' : 'Não'}</button>`).join('')}</div>` : `<div class="row"><input id="lab-r" autocomplete="off" aria-label="Sua resposta" placeholder="${exercicio.ex}"><button class="go" data-f="labresp">Conferir</button><button class="alt" data-f="labresp" data-x="?">Não sei, me mostre</button></div>`) : `<div class="retorno" role="status"><h3>${exercicio.feito === 1 ? 'Certo!' : `A resposta é ${exercicio.r}`}</h3><ol>${exercicio.passos.map((p) => `<li>${p}</li>`).join('')}</ol></div><div class="row"><button class="go" data-f="labnova">Próxima conta</button></div>`}</section>`;
  }
  const nova = () => redes.exercicio(subrede.nivel || 1);
  // ----- chamados -----
  function chamados(id) {
    const feitos = registro().chamados;
    if (!id || !redes.CHAMADOS.some((c) => c.id === id)) {
      const n = Object.keys(feitos).length;
      return `<p>${n ? `Você resolveu ${n} de ${redes.CHAMADOS.length}.` : 'Você é o suporte. Leia o chamado, investigue no terminal e conserte.'}</p><div class="fila">${redes.CHAMADOS.map((c, i) => `<button class="chamado" data-f="ir" data-x="laboratorio:chamados:${c.id}"><small>Chamado ${i + 1}, ${['fácil', 'médio', 'difícil'][c.nivel - 1]}${feitos[c.id] ? ', resolvido' : ''}</small><b>${c.quem}</b><span>"${c.fala}"</span></button>`).join('')}</div>`;
    }
    const c = redes.CHAMADOS.find((y) => y.id === id);
    if (chamado?.id !== id)
      chamado = { id, w: redes.abrirChamado(id), log: [], hist: [], h: 0, dica: 0, cmds: 0, erros: 0, fim: false };
    const prox = redes.CHAMADOS.find((y) => !feitos[y.id] && y.id !== id);
    return `<div class="row entre"><button data-f="ir" data-x="laboratorio:chamados">← Todos os chamados</button><small>PC-07</small></div><div class="fala-ch"><small>${c.quem}</small><p>"${c.fala}"</p></div><div class="duo larga"><section class="term" id="term"><pre id="saida" role="log">${chamado.log.map((l) => `<b>C:\\&gt;${escapar(l.c)}</b>\n${escapar(l.r)}\n`).join('\n') || '<i>Digite ajuda para ver os comandos.</i>'}</pre><label><span>C:\\&gt;</span><input id="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Digite um comando"></label></section><section class="stackd">${
      chamado.fim
        ? `<div class="alerta bom"><h2>Chamado resolvido</h2><p>${c.licao}</p><p><small>${chamado.cmds} ${chamado.cmds === 1 ? 'comando' : 'comandos'}, ${chamado.erros} ${chamado.erros === 1 ? 'conserto errado' : 'consertos errados'}, ${chamado.dica} ${chamado.dica === 1 ? 'dica' : 'dicas'}.</small></p></div><div class="row">${prox ? `<button class="go" data-f="ir" data-x="laboratorio:chamados:${prox.id}">Próximo chamado</button>` : ''}<button class="alt" data-f="labdenovo">Refazer</button></div>`
        : `<h3>Atalhos</h3><div class="row">${['ipconfig /all', 'ping 8.8.8.8', 'ping intranet.empresa.local', 'tracert 8.8.8.8'].map((y) => `<button class="chip" data-f="labcmd" data-x="${y}">${y}</button>`).join('')}</div><h3>O que você vai fazer?</h3><div class="consertos">${Object.entries(
            redes.CONSERTOS,
          )
            .map(([k, [n]]) => `<button class="alt" data-f="labconserto" data-x="${k}">${n}</button>`)
            .join(
              '',
            )}</div>${chamado.msg ? `<p class="alerta" role="status">${chamado.msg}</p>` : ''}<div class="row"><button class="go" data-f="labtestar">Pedir para o usuário testar</button><button class="alt" data-f="labdica">Dica</button></div>${c.dicas
            .slice(0, chamado.dica)
            .map((d) => `<p class="guia">${d}</p>`)
            .join('')}`
    }</section></div>`;
  }
  const telas = {
    laboratorio: (a = 'viagem', b) =>
      topo(a) + (a === 'subredes' ? subredes() : a === 'chamados' ? chamados(b) : viagem()),
  };
  const rodar = (l) => {
    if (!chamado || !l.trim()) return;
    const r = redes.comando(chamado.w, l);
    chamado.cmds++;
    chamado.hist.push(l);
    chamado.h = chamado.hist.length;
    if (r === null) chamado.log = [];
    else chamado.log.push({ c: l, r });
    chamado.msg = '';
    desenhar();
  };
  const zera = () => {
    trajeto.resp = null;
    ordem = null;
  };
  const acoes = {
    labviagem: (x) => {
      trajeto = { v: +x, i: 0, resp: null };
      zera();
      desenhar();
      scrollTo(0, 0);
    },
    labpasso: (x) => {
      trajeto.i += +x;
      zera();
      const v = redes.VIAGENS[trajeto.v];
      if (trajeto.i === v.passos.length - 1 && !registro().viagens?.[v.id]) {
        (registro().viagens ||= {})[v.id] = ctx.hoje();
        ctx.perfil.config = Date.now();
        salvar();
      }
      desenhar();
      $('.go')?.focus({ preventScroll: true });
    },
    labrever: mover,
    labpalpite: (x) => {
      trajeto.resp = +x;
      desenhar();
    },
    labend: (x) => {
      subrede.n = +x;
      desenhar();
    },
    labnivel: (x) => {
      subrede.nivel = +x;
      exercicio = nova();
      desenhar();
    },
    labnova: () => {
      exercicio = nova();
      desenhar();
      $('#lab-r')?.focus({ preventScroll: true });
    },
    labresp: (x) => {
      const r = x || $('#lab-r')?.value || '';
      if (!r.trim()) return avisar('Escreva a resposta.');
      exercicio.feito = r !== '?' && redes.confere(exercicio, r) ? 1 : 0;
      const c = registro().contas;
      c[0] += exercicio.feito;
      c[1]++;
      ctx.perfil.config = Date.now();
      salvar();
      desenhar();
      $('.treino .go')?.focus({ preventScroll: true });
    },
    labcmd: rodar,
    labdica: () => {
      const n = redes.CHAMADOS.find((y) => y.id === chamado.id).dicas.length;
      if (chamado.dica >= n) return avisar('Não há mais dicas.');
      chamado.dica++;
      desenhar();
    },
    labconserto: (x) => {
      const c = redes.CHAMADOS.find((y) => y.id === chamado.id);
      const [n, f] = redes.CONSERTOS[x];
      if (x === c.certo) {
        f(chamado.w);
        chamado.msg = `Feito: ${n.toLowerCase()}. Confira no terminal e peça o teste.`;
      } else {
        chamado.erros++;
        chamado.msg =
          'Você verificou, e isso já estava certo ou não se aplica. Procure uma prova no terminal antes de mexer.';
      }
      desenhar();
    },
    labtestar: () => {
      const c = redes.CHAMADOS.find((y) => y.id === chamado.id);
      if (redes.abre(chamado.w, ...c.alvo)) {
        chamado.fim = true;
        registro().chamados[c.id] = ctx.hoje();
        ctx.perfil.config = Date.now();
        salvar();
      } else chamado.msg = `${c.quem}: "Ainda não funciona aqui."`;
      desenhar();
    },
    labdenovo: () => {
      chamado = null;
      desenhar();
    },
  };
  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'lab-pref') {
      subrede.pref = +ev.target.value;
      desenhar();
      $('#lab-pref').focus();
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.target.id === 'lab-r' && ev.key === 'Enter') {
      ev.preventDefault();
      acoes.labresp();
    }
    if (ev.target.id !== 'cmd') return;
    if (ev.key === 'Enter') {
      ev.preventDefault();
      rodar(ev.target.value);
    }
    if (/^Arrow(Up|Down)$/.test(ev.key) && chamado.hist.length) {
      ev.preventDefault();
      chamado.h = Math.max(0, Math.min(chamado.hist.length, chamado.h + (ev.key === 'ArrowUp' ? -1 : 1)));
      ev.target.value = chamado.hist[chamado.h] || '';
    }
  });
  let vista = '';
  const depois = (v, a) => {
    if (v !== 'laboratorio') {
      vista = '';
      return;
    }
    if (!a[0] || a[0] === 'viagem') {
      const k = trajeto.v + ':' + trajeto.i;
      if (k !== vista) mover();
      else
        for (const [i, r] of (redes.VIAGENS[trajeto.v].passos[trajeto.i].via || []).entries()) {
          const g = $('#pacotes');
          if (!i) g.innerHTML = '';
          g.insertAdjacentHTML(
            'beforeend',
            '<g class="pac"><rect x="-17" y="-12" width="34" height="24" rx="4"/><path d="M-17-10 0 3 17-10"/></g>',
          );
          g.lastChild.style.transform = `translate(${redes.NOS[r.at(-1)][0]}px, ${redes.NOS[r.at(-1)][1]}px)`;
        }
      vista = k;
    } else vista = '';
    const t = $('#term');
    if (t) {
      t.scrollTop = t.scrollHeight;
      if (matchMedia('(hover:hover)').matches) $('#cmd').focus({ preventScroll: true });
    }
  };
  const abrir = () => {
    exercicio = chamado = null;
    trajeto = { v: 0, i: 0, resp: null };
    ordem = null;
  };
  const irPara = (x) => {
    const [a, b] = x.split(':');
    if (a === 'viagem') {
      trajeto = {
        v: Math.max(
          0,
          redes.VIAGENS.findIndex((y) => y.id === b),
        ),
        i: 0,
        resp: null,
      };
      ordem = null;
    }
    abrirTela('laboratorio:' + a);
  };
  acoes.lab = irPara;
  return { telas, acoes, depois, abrir };
}
