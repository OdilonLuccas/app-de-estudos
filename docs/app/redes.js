// Regras do Laboratório: contas de sub-rede e uma rede simulada. Nada aqui toca a rede de verdade.
export const paraN = (ip) => {
  const p = String(ip).trim().split('.');
  return p.length === 4 && p.every((x) => /^\d{1,3}$/.test(x) && +x < 256) ? p.reduce((a, x) => a * 256 + +x, 0) : null;
};
export const paraIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
export function sub(ip, pref) {
  const t = 2 ** (32 - pref);
  const n = paraN(ip);
  const rede = Math.floor(n / t) * t;
  return {
    pref,
    total: t,
    uteis: Math.max(0, t - 2),
    rede: paraIp(rede),
    primeiro: paraIp(rede + 1),
    ultimo: paraIp(rede + t - 2),
    broadcast: paraIp(rede + t - 1),
    mascara: paraIp(2 ** 32 - t),
  };
}
export const prefixo = (masc) => {
  const b = paraN(masc)?.toString(2).padStart(32, '0');
  return b && /^1*0*$/.test(b) ? b.lastIndexOf('1') + 1 : null;
};

// ---------- Treino de sub-redes: contas sem fim, com a resolução ----------
export function exercicio(nivel, sorte = Math.random) {
  const e = (a, b) => a + Math.floor(sorte() * (b - a + 1));
  const de = (l) => l[e(0, l.length - 1)];
  const tipo = de(
    [
      ['mascara', 'uteis'],
      ['rede', 'broadcast', 'uteis'],
      ['prefixo', 'mesma', 'rede', 'broadcast'],
    ][nivel - 1],
  );
  const alto = nivel === 3 && sorte() < 0.4;
  const pref = alto ? e(20, 23) : e(25, nivel === 1 ? 28 : 29);
  const ip = `${de(['192.168', '10.0', '172.16'])}.${e(1, 250)}.${e(1, 254)}`;
  const s = sub(ip, pref);
  const oct = alto ? 2 : 3;
  const m = +s.mascara.split('.')[oct];
  const passo = 256 - m;
  const v = +ip.split('.')[oct];
  const ini = Math.floor(v / passo) * passo;
  const qual = alto ? 'terceiro' : 'último';
  const bloco = [
    `A máscara de /${pref} é ${s.mascara}. No ${qual} número, vale ${m}.`,
    `256 − ${m} = ${passo}. Então as sub-redes andam de ${passo} em ${passo} no ${qual} número.`,
    `${v} fica entre ${ini} e ${ini + passo - 1}.`,
  ];
  if (tipo === 'mascara')
    return {
      tipo,
      p: `Qual é a máscara de uma rede /${pref}?`,
      r: s.mascara,
      ex: '255.255.255.0',
      passos: [
        `/${pref} quer dizer ${pref} bits ligados. Os três primeiros números usam 24.`,
        `Sobram ${pref - 24} para o último: ${[128, 64, 32, 16, 8, 4].slice(0, pref - 24).join(' + ')} = ${m}.`,
        `Máscara: ${s.mascara}.`,
      ],
    };
  if (tipo === 'uteis')
    return {
      tipo,
      p: `Quantas máquinas cabem em uma rede /${pref}?`,
      r: String(s.uteis),
      ex: 'um número',
      passos: [
        `32 − ${pref} = ${32 - pref} bits para máquinas.`,
        `2 elevado a ${32 - pref} = ${s.total} endereços.`,
        `Tire 2, o da rede e o de broadcast: ${s.uteis}.`,
      ],
    };
  if (tipo === 'rede')
    return {
      tipo,
      p: `Em qual rede está ${ip}/${pref}?`,
      r: s.rede,
      ex: '192.168.0.0',
      passos: [...bloco, `A rede é o começo do bloco: ${s.rede}.`],
    };
  if (tipo === 'broadcast')
    return {
      tipo,
      p: `Qual é o broadcast de ${ip}/${pref}?`,
      r: s.broadcast,
      ex: '192.168.0.255',
      passos: [...bloco, `O broadcast é o fim do bloco: ${s.broadcast}.`],
    };
  if (tipo === 'prefixo') {
    const n = e(5, 120);
    const p = 32 - Math.ceil(Math.log2(n + 2));
    return {
      tipo,
      p: `Um setor tem ${n} máquinas. Qual é o menor bloco que serve? Responda com a barra.`,
      r: '/' + p,
      ex: '/24',
      passos: [
        `Some 2, rede e broadcast: ${n} + 2 = ${n + 2}.`,
        `A menor potência de 2 que cobre isso é ${2 ** (32 - p)}.`,
        `São ${32 - p} bits para máquinas: 32 − ${32 - p} = /${p}.`,
      ],
    };
  }
  const n = paraN(s.rede);
  const ok = sorte() < 0.5;
  const a = paraIp(n + e(1, s.uteis));
  const t = s.total;
  const b = ok ? paraIp(n + e(1, s.uteis)) : paraIp((n % (2 * t) ? n - t : n + t) + e(1, s.uteis));
  const sb = sub(b, pref);
  return {
    tipo,
    p: `${a} e ${b}, com máscara /${pref}, estão na mesma rede?`,
    r: ok ? 'sim' : 'não',
    op: ['sim', 'não'],
    passos: [
      `Calcule a rede de cada um, com blocos de ${passo} no ${qual} número.`,
      `${a} está em ${s.rede}.`,
      `${b} está em ${sb.rede}. ${ok ? 'É a mesma rede: falam direto.' : 'São redes diferentes: precisam do roteador.'}`,
    ],
  };
}
export function confere(ex, r) {
  const l = (x) => String(x).trim().toLowerCase().replace(/^\//, '').replace('nao', 'não');
  return !!l(r) && l(ex.r) === l(r);
}

// ---------- Chamados: um computador com defeito e um terminal ----------
const SITE = {
  'intranet.empresa.local': '192.168.10.20',
  'impressora.empresa.local': '192.168.10.30',
  'www.exemplo.com.br': '203.0.113.80',
};
const saudavel = () => ({
  pc: {
    nome: 'PC-07',
    cabo: true,
    dhcp: true,
    ip: '192.168.10.40',
    masc: '255.255.255.0',
    gw: '192.168.10.1',
    dns: '192.168.10.5',
  },
  dhcp: true,
  internet: true,
  lan: {
    '192.168.10.1': { n: 'roteador' },
    '192.168.10.5': { n: 'servidor de DNS e DHCP' },
    '192.168.10.20': { n: 'intranet', portas: [80, 443] },
    '192.168.10.30': { n: 'impressora', portas: [9100] },
  },
  fora: { '8.8.8.8': [53], '203.0.113.80': [80, 443] },
  cache: {},
});
const semIp = (w) => {
  w.pc.ip = '169.254.31.7';
  w.pc.masc = '255.255.0.0';
  w.pc.gw = w.pc.dns = '';
};
export const CONSERTOS = {
  cabo: [
    'Encaixar o cabo de rede',
    (w) => {
      w.pc.cabo = true;
    },
  ],
  dhcp: [
    'Ligar o serviço DHCP no servidor',
    (w) => {
      w.dhcp = true;
    },
  ],
  gw: [
    'Corrigir o gateway para 192.168.10.1',
    (w) => {
      if (w.pc.ip.startsWith('192')) w.pc.gw = '192.168.10.1';
    },
  ],
  dns: [
    'Corrigir o DNS para 192.168.10.5',
    (w) => {
      if (w.pc.ip.startsWith('192')) w.pc.dns = '192.168.10.5';
    },
  ],
  masc: [
    'Corrigir a máscara para 255.255.255.0',
    (w) => {
      if (w.pc.ip.startsWith('192')) w.pc.masc = '255.255.255.0';
    },
  ],
  web: [
    'Iniciar o site da intranet no servidor',
    (w) => {
      w.lan['192.168.10.20'].portas = [80, 443];
    },
  ],
  prov: [
    'Acionar o provedor de internet',
    (w) => {
      w.internet = true;
    },
  ],
};
export const CHAMADOS = [
  {
    id: 'cabo',
    nivel: 1,
    quem: 'Recepção',
    fala: 'Cheguei hoje e nada abre. Ontem à noite a limpeza passou por aqui.',
    alvo: ['www.exemplo.com.br', 443],
    q: (w) => {
      w.pc.cabo = false;
    },
    certo: 'cabo',
    dicas: [
      'Comece pelo mais simples: a placa de rede está ligada a alguma coisa?',
      'Digite ipconfig e leia a linha do estado da mídia.',
    ],
    licao: 'Comece sempre pela parte física. "Mídia desconectada" quer dizer que não há sinal no cabo.',
  },
  {
    id: 'dns',
    nivel: 1,
    quem: 'Financeiro',
    fala: 'Os sites não abrem, mas o rapaz do lado disse que a internet está normal.',
    alvo: ['www.exemplo.com.br', 443],
    q: (w) => {
      w.pc.dhcp = false;
      w.pc.dns = '192.168.10.55';
    },
    certo: 'dns',
    dicas: [
      'Separe os dois problemas: chega na internet? Consegue traduzir nomes?',
      'Compare ping 8.8.8.8 com ping www.exemplo.com.br.',
      'Veja o servidor DNS em ipconfig /all.',
    ],
    licao: 'Se o IP responde e o nome não, o problema é DNS. É um dos defeitos mais comuns no suporte.',
  },
  {
    id: 'dhcp',
    nivel: 2,
    quem: 'Almoxarifado',
    fala: 'Liguei o computador e aparece "sem internet". O colega que já estava com o dele ligado não sentiu nada.',
    alvo: ['www.exemplo.com.br', 443],
    q: (w) => {
      w.dhcp = false;
      semIp(w);
    },
    certo: 'dhcp',
    depois: 'ipconfig /renew',
    dicas: [
      'Olhe o endereço IP com ipconfig. Ele parece ser desta rede?',
      'IP que começa com 169.254 é o que a máquina escolhe sozinha, sem resposta do DHCP.',
      'Depois de ligar o DHCP, o computador precisa pedir o endereço: ipconfig /renew.',
    ],
    licao: '169.254 indica que o DHCP não respondeu. Quem já tinha endereço continua funcionando até ele vencer.',
  },
  {
    id: 'gw',
    nivel: 2,
    quem: 'Recursos Humanos',
    fala: 'A intranet abre, mas nenhum site de fora funciona.',
    alvo: ['www.exemplo.com.br', 443],
    q: (w) => {
      w.pc.dhcp = false;
      w.pc.gw = '192.168.10.254';
    },
    certo: 'gw',
    dicas: [
      'Dentro da rede funciona. O que é preciso para sair dela?',
      'Use tracert 8.8.8.8 e veja se passa do primeiro salto.',
      'Compare o gateway do ipconfig com o roteador, 192.168.10.1.',
    ],
    licao: 'Rede local funciona e internet não? Confira o gateway, a porta de saída da rede.',
  },
  {
    id: 'web',
    nivel: 2,
    quem: 'Diretoria',
    fala: 'A intranet caiu! A internet está normal.',
    alvo: ['intranet.empresa.local', 443],
    q: (w) => {
      w.lan['192.168.10.20'].portas = [];
    },
    certo: 'web',
    dicas: [
      'O servidor está ligado? Use ping intranet.empresa.local.',
      'Máquina que responde pode estar com o serviço parado. Teste a porta: tnc intranet.empresa.local 443.',
    ],
    licao:
      'Ping responde e porta fechada: a máquina está viva, mas o serviço não. Reiniciar o computador do usuário não ajudaria.',
  },
  {
    id: 'prov',
    nivel: 2,
    quem: 'Vários setores',
    fala: 'Ninguém consegue abrir site nenhum. A intranet e a impressora funcionam.',
    alvo: ['www.exemplo.com.br', 443],
    q: (w) => {
      w.internet = false;
    },
    certo: 'prov',
    dicas: [
      'Se é com todo mundo, o defeito dificilmente está neste computador.',
      'Use tracert 8.8.8.8: até onde o pacote chega?',
    ],
    licao:
      'Parou depois do nosso roteador e atinge todos: o defeito está fora. Leve o resultado do tracert ao provedor.',
  },
  {
    id: 'cache',
    nivel: 3,
    quem: 'Compras',
    fala: 'A intranet mudou de servidor no fim de semana. Todos entram, menos eu.',
    alvo: ['intranet.empresa.local', 443],
    q: (w) => {
      w.cache['intranet.empresa.local'] = '192.168.10.15';
    },
    certo: 'flushdns',
    dicas: [
      'Compare o IP que o ping mostra com o que o nslookup mostra.',
      'O nslookup pergunta ao servidor. O ping usa a memória do computador, que pode estar velha.',
      'Limpe essa memória com ipconfig /flushdns.',
    ],
    licao:
      'O computador guarda respostas do DNS. Depois de uma mudança, ele pode usar o endereço antigo. O ipconfig /flushdns apaga essa memória.',
  },
  {
    id: 'masc',
    nivel: 3,
    quem: 'Sala de reunião',
    fala: 'Configuraram este computador na mão. A impressora da sala responde, mas o resto não.',
    alvo: ['intranet.empresa.local', 443],
    q: (w) => {
      w.pc.dhcp = false;
      w.pc.masc = '255.255.255.224';
    },
    certo: 'masc',
    dicas: [
      'O gateway e o DNS estão certos? Olhe também a máscara.',
      'Com 255.255.255.224, os blocos andam de 32 em 32. Em qual bloco está o .40? E o .1?',
    ],
    licao:
      'Com a máscara errada, o computador acha que o gateway está em outra rede. O .40 fica no bloco de 32 a 63, e o .1, no de 0 a 31.',
  },
];
CHAMADOS.at(-1).q = (w) => {
  w.pc.dhcp = false;
  w.pc.masc = '255.255.255.224';
  w.lan['192.168.10.50'] = w.lan['192.168.10.30'];
  delete w.lan['192.168.10.30'];
  w.dnsMapa = { 'impressora.empresa.local': '192.168.10.50' };
};
export function abrirChamado(id) {
  const c = CHAMADOS.find((x) => x.id === id);
  const w = saudavel();
  c.q(w);
  return w;
}
const dentro = (w, ip) => {
  const p = prefixo(w.pc.masc);
  return p != null && sub(w.pc.ip, p).rede === sub(ip, p).rede;
};
const temRede = (w) => w.pc.cabo && !!w.pc.ip;
// ok, geral (sem rede), inacessivel (ninguém atende perto) ou esgotado (some no caminho)
export function alcanca(w, ip) {
  if (ip.startsWith('127.') || (ip === w.pc.ip && temRede(w))) return { r: 'ok', saltos: [], perto: true };
  if (!temRede(w)) return { r: 'geral', saltos: [] };
  if (dentro(w, ip)) return { r: w.lan[ip] ? 'ok' : 'inacessivel', saltos: w.lan[ip] ? [ip] : [], perto: true };
  if (!w.pc.gw) return { r: 'geral', saltos: [] };
  if (!dentro(w, w.pc.gw) || w.lan[w.pc.gw]?.n !== 'roteador') return { r: 'inacessivel', saltos: [] };
  if (w.lan[ip]) return { r: 'ok', saltos: [w.pc.gw, ip] };
  return w.internet && w.fora[ip]
    ? { r: 'ok', saltos: [w.pc.gw, '198.51.100.1', '198.51.100.9', ip] }
    : { r: 'esgotado', saltos: [w.pc.gw, ...(w.internet ? ['198.51.100.1'] : [])] };
}
export function resolver(w, nome, direto) {
  if (paraN(nome) != null) return { ip: nome };
  const n = nome.toLowerCase();
  if (n === 'localhost') return { ip: '127.0.0.1' };
  if (!direto && w.cache[n]) return { ip: w.cache[n], cache: true };
  if (!w.pc.dns || alcanca(w, w.pc.dns).r !== 'ok' || !/DNS/.test(w.lan[w.pc.dns]?.n)) return { erro: 'servidor' };
  const ip = w.dnsMapa?.[n] || SITE[n];
  return ip && (w.lan[ip] || w.internet) ? { ip } : { erro: 'nome' };
}
export function abre(w, nome, porta) {
  const a = resolver(w, nome);
  if (!a.ip || alcanca(w, a.ip).r !== 'ok') return false;
  return !!(w.lan[a.ip]?.portas || w.fora[a.ip] || []).includes(porta);
}
const APELIDOS = {
  ifconfig: 'ipconfig',
  ip: 'ipconfig',
  traceroute: 'tracert',
  dig: 'nslookup',
  host: 'nslookup',
  help: 'ajuda',
  '?': 'ajuda',
  telnet: 'tnc',
  'test-netconnection': 'tnc',
  clear: 'cls',
  limpar: 'cls',
};
export function comando(w, linha) {
  const ps = linha.trim().split(/\s+/);
  const c0 = (ps[0] || '').toLowerCase();
  const c = APELIDOS[c0] || c0;
  const op = c0 === 'ip' ? '' : (ps[1] || '').toLowerCase();
  const pc = w.pc;
  const falta = (ex) => `Faltou dizer o destino. Exemplo: ${ex}`;
  const acha = (x) => {
    const a = resolver(w, x);
    return a.ip ? a : { txt: `Não foi possível encontrar o host ${x}. Verifique o nome e tente de novo.` };
  };
  if (!c) return '';
  if (c === 'cls') return null;
  if (c === 'ajuda')
    return 'ipconfig            mostra IP, máscara e gateway\nipconfig /all       mostra também DNS e DHCP\nipconfig /renew     pede um novo endereço ao DHCP\nipconfig /flushdns  apaga a memória de nomes\nping destino        vê se responde\ntracert destino     mostra o caminho\nnslookup nome       pergunta ao servidor DNS\narp -a              mostra IP e MAC dos vizinhos\ntnc destino porta   testa se o serviço atende\ncls                 limpa a tela\n\nNomes desta rede: intranet.empresa.local, impressora.empresa.local, www.exemplo.com.br';
  if (c === 'ipconfig') {
    if (op === '/flushdns') {
      w.cache = {};
      return 'Liberação do cache do DNS Resolver bem-sucedida.';
    }
    if (op === '/renew' || op === '/release') {
      if (!pc.cabo) return 'Nenhuma operação pode ser feita em Ethernet enquanto a mídia estiver desconectada.';
      if (!pc.dhcp) return 'O endereço deste computador é fixo. O DHCP não está ativo nesta placa.';
      if (op === '/release') {
        pc.ip = pc.masc = pc.gw = pc.dns = '';
        return 'Endereço liberado. O computador está sem IP.';
      }
      if (!w.dhcp) {
        semIp(w);
        return 'Erro ao renovar a interface Ethernet: não foi possível contatar o servidor DHCP. O tempo de solicitação expirou.';
      }
      Object.assign(pc, saudavel().pc);
      return comando(w, 'ipconfig');
    }
    const l = (a, b) => `   ${(a + ' ').padEnd(36, '. ')}: ${b}`;
    if (!pc.cabo) return `Adaptador Ethernet:\n\n${l('Estado da mídia', 'mídia desconectada')}`;
    const tudo = op === '/all';
    return [
      'Adaptador Ethernet:',
      '',
      ...(tudo
        ? [
            l('Nome do host', pc.nome),
            l('Endereço físico', '02-00-5E-10-00-28'),
            l('DHCP habilitado', pc.dhcp ? 'Sim' : 'Não'),
          ]
        : []),
      l(pc.ip.startsWith('169.254') ? 'IPv4 de configuração automática' : 'Endereço IPv4', pc.ip),
      l('Máscara de sub-rede', pc.masc),
      l('Gateway padrão', pc.gw),
      ...(tudo ? [l('Servidores DNS', pc.dns)] : []),
    ].join('\n');
  }
  if (c === 'ping') {
    if (!op) return falta('ping 8.8.8.8');
    const a = acha(ps[1]);
    if (!a.ip)
      return `A solicitação ping n${a.txt.slice(1)}`
        .replace('ping não foi possível', 'ping não pôde')
        .replace('encontrar o host', 'encontrar o host');
    const z = alcanca(w, a.ip).r;
    const ms = w.fora[a.ip] ? 18 : 1;
    const t = {
      ok: `Resposta de ${a.ip}: bytes=32 tempo${ms > 1 ? '=' + ms : '<1'}ms TTL=${ms > 1 ? 117 : 64}`,
      geral: 'PING: falha na transmissão. Falha geral.',
      inacessivel: `Resposta de ${pc.ip}: Host de destino inacessível.`,
      esgotado: 'Esgotado o tempo limite do pedido.',
    }[z];
    return `Disparando ${ps[1]}${ps[1] === a.ip ? '' : ` [${a.ip}]`} com 32 bytes de dados:\n${[t, t, t, t].join('\n')}\n\nPacotes: enviados = 4, respondidos = ${z === 'ok' ? 4 : 0}.`;
  }
  if (c === 'tracert') {
    if (!op) return falta('tracert 8.8.8.8');
    const a = acha(ps[1]);
    if (!a.ip) return a.txt;
    const z = alcanca(w, a.ip);
    if (z.r === 'geral') return 'Falha geral. O computador está sem rede.';
    const l = z.saltos.map((x, i) => `  ${i + 1}    ${i ? 6 * i + ' ms' : '<1 ms'}    ${x}`);
    if (z.r === 'inacessivel') l.push(`  1    ${pc.ip} relata: Host de destino inacessível.`);
    if (z.r === 'esgotado')
      for (let i = 0; i < 3; i++) l.push(`  ${z.saltos.length + i + 1}    *    Esgotado o tempo limite do pedido.`);
    return `Rastreando a rota para ${ps[1]}:\n\n${l.join('\n') || '  1    <1 ms    ' + a.ip}\n\n${z.r === 'ok' ? 'Rastreamento concluído.' : 'O destino não foi alcançado.'}`;
  }
  if (c === 'nslookup') {
    if (!op) return falta('nslookup www.exemplo.com.br');
    const a = resolver(w, op, true);
    return a.erro === 'servidor'
      ? `Servidor: ${pc.dns || 'nenhum'}\n\nDNS request timed out. O servidor DNS não respondeu.`
      : `Servidor: ${pc.dns}\n\n${a.ip ? `Nome:     ${op}\nEndereço: ${a.ip}` : `*** ${pc.dns} não encontrou ${op}`}`;
  }
  if (c === 'arp') {
    if (!temRede(w)) return 'Nenhuma entrada ARP encontrada.';
    const v = Object.keys(w.lan).filter((x) => dentro(w, x));
    return v.length
      ? `Interface: ${pc.ip}\n  Endereço IP           Endereço físico\n${v.map((x) => `  ${x.padEnd(22)}02-00-5e-10-00-${(+x.split('.')[3]).toString(16).padStart(2, '0')}`).join('\n')}`
      : 'Nenhuma entrada ARP encontrada.';
  }
  if (c === 'tnc') {
    const porta = +ps.at(-1);
    if (!op || !porta || ps.length < 3) return falta('tnc intranet.empresa.local 443');
    const a = acha(ps[1]);
    if (!a.ip) return a.txt;
    const z = alcanca(w, a.ip).r === 'ok';
    return `Destino:             ${ps[1]} (${a.ip})\nPorta:               ${porta}\nMáquina respondeu:   ${z ? 'sim' : 'não'}\nPorta atendeu:       ${abre(w, ps[1], porta) ? 'sim' : 'não'}`;
  }
  return `"${ps[0]}" não existe neste terminal. Digite ajuda para ver os comandos.`;
}

// ---------- Viagem do pacote ----------
export const NOS = {
  pc: [90, 90, 'Seu computador', '192.168.10.40'],
  imp: [90, 272, 'Impressora', '192.168.10.30'],
  sw: [290, 190, 'Switch', ''],
  rot: [480, 190, 'Roteador', '192.168.10.1'],
  prov: [670, 190, 'Provedor', '198.51.100.1'],
  dns: [860, 90, 'DNS', '8.8.8.8'],
  site: [860, 272, 'Site', '203.0.113.80'],
};
export const FIOS = [
  ['pc', 'sw'],
  ['imp', 'sw'],
  ['sw', 'rot'],
  ['rot', 'prov'],
  ['prov', 'dns'],
  ['prov', 'site'],
];
const PC = '192.168.10.40';
const PUB = '198.51.100.7';
const env = (mo, md, io, id, o) => ({ mo, md, io, id, o });
const T = 'todos (FF-FF-FF-FF-FF-FF)';
const arpRot = [
  {
    t: 'Quem é o roteador?',
    x: 'O computador sabe o IP do roteador, mas não o MAC. Então pergunta para todos da rede local. Isso é o ARP.',
    via: [
      ['pc', 'sw'],
      ['sw', 'rot'],
      ['sw', 'imp'],
    ],
    e: env('PC', T, PC, '192.168.10.1', 'ARP: quem tem 192.168.10.1?'),
  },
  {
    t: 'O roteador responde',
    x: 'Só o dono do IP responde. A impressora ouviu e ignorou. O computador guarda o MAC na memória.',
    via: [['rot', 'sw', 'pc']],
    e: env('Roteador', 'PC', '192.168.10.1', PC, 'ARP: sou eu, este é meu MAC'),
  },
];
export const VIAGENS = [
  {
    id: 'site',
    nome: 'Abrir um site',
    passos: [
      {
        t: 'Você digita o endereço',
        x: 'O nome www.exemplo.com.br precisa virar um IP. Quem traduz é o DNS, 8.8.8.8, que está em outra rede.',
        via: [],
        e: null,
        q: [
          'O DNS está em outra rede. Para quem o computador entrega o primeiro pacote?',
          ['Para o roteador', 'Direto para o DNS', 'Para o site'],
          'O computador só fala direto com quem está na mesma rede. Para o resto, usa o gateway.',
        ],
      },
      ...arpRot,
      {
        t: 'Pergunta ao DNS',
        x: 'Repare no envelope: o IP de destino é o do DNS, mas o MAC é o do roteador. É ele quem leva adiante.',
        via: [['pc', 'sw', 'rot']],
        e: env('PC', 'Roteador', PC, '8.8.8.8', 'DNS: qual o IP de www.exemplo.com.br?'),
        q: [
          'O pacote vai sair do roteador para a internet. O que muda no envelope?',
          ['Os MACs e o IP de origem', 'O IP de destino', 'Nada muda'],
          'Cada trecho tem novos MACs. E o NAT troca o IP privado pelo público.',
        ],
      },
      {
        t: 'O roteador troca o envelope',
        x: 'O IP 192.168 não vale na internet. O NAT coloca o IP público no lugar, e os MACs passam a ser os do novo trecho.',
        via: [['rot', 'prov', 'dns']],
        e: env('Roteador', 'Provedor', PUB, '8.8.8.8', 'DNS: qual o IP de www.exemplo.com.br?'),
      },
      {
        t: 'O DNS responde',
        x: 'A resposta volta para o IP público. O roteador lembra quem perguntou e entrega ao seu computador.',
        via: [['dns', 'prov', 'rot', 'sw', 'pc']],
        e: env('Roteador', 'PC', '8.8.8.8', PC, 'DNS: é 203.0.113.80'),
      },
      {
        t: 'Aperto de mãos',
        x: 'Antes de pedir a página, os dois lados combinam a conexão TCP: SYN, SYN-ACK e ACK. Aqui vai o primeiro.',
        via: [['pc', 'sw', 'rot', 'prov', 'site']],
        e: env('PC', 'Roteador', PC, '203.0.113.80', 'TCP: SYN, porta 443'),
        q: [
          'O computador perguntou o MAC do roteador de novo?',
          ['Não, estava guardado', 'Sim, a cada pacote', 'Sim, mas para o DNS'],
          'Ele fica na tabela ARP por um tempo. É o que o comando arp -a mostra.',
        ],
      },
      {
        t: 'O site aceita',
        x: 'SYN-ACK: "recebi, pode falar". O computador confirma com ACK, e a conexão está aberta.',
        via: [['site', 'prov', 'rot', 'sw', 'pc']],
        e: env('Roteador', 'PC', '203.0.113.80', PC, 'TCP: SYN-ACK'),
      },
      {
        t: 'A página chega',
        x: 'Com a conexão aberta e a criptografia combinada (TLS), a página vem em vários pacotes. Tudo isso em uma fração de segundo.',
        via: [['site', 'prov', 'rot', 'sw', 'pc']],
        e: env('Roteador', 'PC', '203.0.113.80', PC, 'HTTPS: a página, criptografada'),
      },
    ],
  },
  {
    id: 'local',
    nome: 'Imprimir na rede local',
    passos: [
      {
        t: 'Mesma rede?',
        x: 'O computador compara os endereços usando a máscara /24. 192.168.10.40 e 192.168.10.30 estão na mesma rede.',
        via: [],
        e: null,
        q: [
          'O pacote para a impressora passa pelo roteador?',
          ['Não, vai direto', 'Sim, sempre passa', 'Só se ela estiver longe'],
          'Na mesma rede, basta o MAC do destino. O switch entrega.',
        ],
      },
      {
        t: 'Quem é 192.168.10.30?',
        x: 'Desta vez o ARP pergunta o MAC da própria impressora, porque ela está na mesma rede.',
        via: [
          ['pc', 'sw'],
          ['sw', 'imp'],
          ['sw', 'rot'],
        ],
        e: env('PC', T, PC, '192.168.10.30', 'ARP: quem tem 192.168.10.30?'),
      },
      {
        t: 'A impressora responde',
        x: 'Ela manda o próprio MAC, direto para o computador.',
        via: [['imp', 'sw', 'pc']],
        e: env('Impressora', 'PC', '192.168.10.30', PC, 'ARP: sou eu, este é meu MAC'),
      },
      {
        t: 'O documento vai direto',
        x: 'MAC e IP de destino são os dois da impressora. Por isso dá para imprimir mesmo sem internet.',
        via: [['pc', 'sw', 'imp']],
        e: env('PC', 'Impressora', PC, '192.168.10.30', 'Impressão, porta 9100'),
      },
    ],
  },
  {
    id: 'rota',
    nome: 'Como o tracert descobre o caminho',
    passos: [
      {
        t: 'O truque do TTL',
        x: 'Todo pacote tem um contador, o TTL. Cada roteador tira 1. Quando chega a zero, o pacote é descartado e o roteador avisa a origem.',
        via: [],
        e: null,
        q: [
          'Para descobrir o primeiro roteador, qual TTL usar?',
          ['1', '0', '255'],
          'Com TTL 1, o primeiro roteador zera a conta e se revela.',
        ],
      },
      {
        t: 'TTL 1',
        x: 'O pacote vai para o site, mas morre no primeiro roteador.',
        via: [['pc', 'sw', 'rot']],
        e: env('PC', 'Roteador', PC, '203.0.113.80', 'ICMP: eco, TTL 1'),
      },
      {
        t: 'Primeiro salto achado',
        x: 'O roteador avisa "tempo excedido". O tracert anota 192.168.10.1 como salto 1.',
        via: [['rot', 'sw', 'pc']],
        e: env('Roteador', 'PC', '192.168.10.1', PC, 'ICMP: tempo excedido'),
      },
      {
        t: 'TTL 2',
        x: 'Agora passa pelo primeiro e morre no segundo.',
        via: [['pc', 'sw', 'rot', 'prov']],
        e: env('PC', 'Roteador', PC, '203.0.113.80', 'ICMP: eco, TTL 2'),
      },
      {
        t: 'Segundo salto achado',
        x: 'O provedor se revela. Se um roteador não responde, aparece o asterisco, mas o caminho pode estar bom.',
        via: [['prov', 'rot', 'sw', 'pc']],
        e: env('Roteador', 'PC', '198.51.100.1', PC, 'ICMP: tempo excedido'),
      },
      {
        t: 'TTL 3: chegou',
        x: 'O site recebe e responde ao eco. O tracert para, com o caminho completo.',
        via: [
          ['pc', 'sw', 'rot', 'prov', 'site'],
          ['site', 'prov', 'rot', 'sw', 'pc'],
        ],
        seq: true,
        e: env('PC', 'Roteador', PC, '203.0.113.80', 'ICMP: eco, TTL 3'),
      },
    ],
  },
];
