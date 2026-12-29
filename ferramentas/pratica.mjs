// Monta web/pratica.json (cartões e questões prontos). As contas são calculadas aqui, para o gabarito nunca depender de digitação.
//   node ferramentas/pratica.mjs [pasta do site de estudos]
import fs from 'node:fs';
import vm from 'node:vm';
import os from 'node:os';
const site = process.argv[2] || os.homedir() + '/Projetos/estudos';
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(site + '/dados.js', 'utf8') + ';C=CARTOES', c);
vm.runInContext(fs.readFileSync(site + '/dados2.js', 'utf8') + ';L=LEITURA;T=LETRAS', c);
const questoes = [];
const conta = {};
const f = (n, casas) =>
  n.toLocaleString(
    'pt-BR',
    casas == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: casas, maximumFractionDigits: casas },
  );
const rs = (n) => 'R$ ' + (Number.isInteger(n) ? f(n) : f(n, 2));
// opções: a primeira é sempre a certa; o app embaralha ao mostrar
const q = (t, p, certa, erradas, e, texto) => {
  const o = [...new Set([certa, ...erradas].map(String))];
  if (o.length < 3) throw new Error('Poucas opções: ' + p);
  conta[t] = (conta[t] || 0) + 1;
  questoes.push({ id: `${t}-q${conta[t]}`, topico: t, p, o: o.slice(0, 4), e, ...(texto && { texto }) });
};
const mdc = (a, b) => (b ? mdc(b, a % b) : a);
const mmc = (a, b) => (a * b) / mdc(a, b);
const fr = (a, b) => {
  const d = mdc(a, b);
  return b / d === 1 ? String(a / d) : `${a / d}/${b / d}`;
};

for (const [a, b, d] of [
  [2, 3, 4],
  [10, 4, 2],
  [7, 5, 3],
  [20, 2, 6],
])
  q(
    'mat-1',
    `Quanto é ${a} + ${b} × ${d}?`,
    f(a + b * d),
    [f((a + b) * d), f(a + b + d), f(a * b + d)],
    `Multiplica antes: ${b} × ${d} = ${b * d}. Depois soma: ${a} + ${b * d} = ${a + b * d}.`,
  );
for (const [a, b, d] of [
  [6, 2, 3],
  [9, 4, 2],
])
  q(
    'mat-1',
    `Quanto é (${a} + ${b}) × ${d}?`,
    f((a + b) * d),
    [f(a + b * d), f(a * b + d), f(a + b + d)],
    `Parênteses primeiro: ${a} + ${b} = ${a + b}. Depois ${a + b} × ${d} = ${(a + b) * d}.`,
  );
for (const [a, b, d] of [
  [20, 15, 3],
  [30, 12, 6],
])
  q(
    'mat-1',
    `Quanto é ${a} − ${b} ÷ ${d}?`,
    f(a - b / d),
    [f((a - b) / d), f(a - b - d), f(a + b / d)],
    `Divide antes: ${b} ÷ ${d} = ${b / d}. Depois ${a} − ${b / d} = ${a - b / d}.`,
  );

for (const [a, b, d] of [
  [1, 4, 7],
  [2, 5, 9],
])
  q(
    'mat-2',
    `Quanto é ${a}/${d} + ${b}/${d}?`,
    fr(a + b, d),
    [`${a + b}/${d * 2}`, `${a * b}/${d}`, `${b - a}/${d}`],
    `O número de baixo é igual: some só os de cima. ${a} + ${b} = ${a + b}.`,
  );
for (const [a, b, d, g] of [
  [1, 2, 1, 4],
  [1, 3, 1, 6],
])
  q(
    'mat-2',
    `Quanto é ${a}/${b} + ${d}/${g}?`,
    fr(a * g + d * b, b * g),
    [`${a + d}/${b + g}`, `${a * d}/${b * g}`, fr(a, g)],
    `Deixe os números de baixo iguais: ${a}/${b} = ${(a * g) / b}/${g}. Depois ${(a * g) / b}/${g} + ${d}/${g} = ${fr(a * g + d * b, b * g)}.`,
  );
for (const [a, b, d, g] of [
  [1, 3, 2, 5],
  [3, 4, 1, 2],
])
  q(
    'mat-2',
    `Quanto é ${a}/${b} × ${d}/${g}?`,
    fr(a * d, b * g),
    [`${a + d}/${b + g}`, `${a * g}/${b * d}`, `${a * d}/${b + g}`],
    `Multiplique reto: cima ${a} × ${d} = ${a * d}; baixo ${b} × ${g} = ${b * g}.`,
  );
q(
  'mat-2',
  'Quanto é 1/2 ÷ 1/4?',
  '2',
  ['1/8', '1/2', '4'],
  'Mantém a primeira, vira a segunda e multiplica: 1/2 × 4/1 = 4/2 = 2.',
);
for (const [a, b, n] of [
  [2, 3, 30],
  [3, 4, 20],
])
  q(
    'mat-2',
    `Quanto é ${a}/${b} de ${n}?`,
    f((n / b) * a),
    [f(n / b), f(n / a), f(n - b)],
    `Divida pelo de baixo: ${n} ÷ ${b} = ${n / b}. Multiplique pelo de cima: ${n / b} × ${a} = ${(n / b) * a}.`,
  );

for (const [a, b] of [
  [2.5, 1.25],
  [5.2, 2.35],
]) {
  const r = Math.round((a + b) * 100) / 100;
  q(
    'mat-3',
    `Quanto é ${f(a)} + ${f(b)}?`,
    f(r),
    [f(r - 0.27), f(r + 1), f(r / 10, 3)],
    `Alinhe as vírgulas: ${f(a, 2)} + ${f(b, 2)} = ${f(r, 2)}.`,
  );
}
for (const [a, b] of [
  [10, 4.5],
  [7.3, 2.15],
]) {
  const r = Math.round((a - b) * 100) / 100;
  q(
    'mat-3',
    `Quanto é ${f(a)} − ${f(b)}?`,
    f(r),
    [f(r + 1), f(r - 0.3), f(a + b)],
    `Alinhe as vírgulas e complete com zero: ${f(a, 2)} − ${f(b, 2)} = ${f(r, 2)}.`,
  );
}
for (const [a, b] of [
  [2.5, 4],
  [1.2, 0.5],
]) {
  const r = Math.round(a * b * 1000) / 1000;
  q(
    'mat-3',
    `Quanto é ${f(a)} × ${f(b)}?`,
    f(r),
    [f(r * 10), f(r / 10), f(Math.round((a + b) * 10) / 10)],
    `Faça a conta e confira o tamanho: ${f(a)} × ${f(b)} = ${f(r)}.`,
  );
}
q(
  'mat-3',
  'Como se escreve 5/100 com vírgula?',
  '0,05',
  ['0,5', '5,00', '0,005'],
  'Dividir por 100 anda a vírgula 2 casas para a esquerda: 0,05.',
);
q(
  'mat-3',
  'Qual número é maior?',
  '0,5',
  ['0,45', '0,05', '0,405'],
  'Complete com zeros: 0,500 é maior que 0,450, 0,405 e 0,050.',
);

for (const [p, n] of [
  [10, 250],
  [5, 80],
  [25, 60],
  [30, 200],
])
  q(
    'mat-4',
    `Quanto é ${p}% de ${n}?`,
    f((n * p) / 100),
    [f(n / p), f((n * p) / 1000), f(n - p)],
    `${p}% é ${p}/100. ${n} × ${p} ÷ 100 = ${f((n * p) / 100)}.`,
  );
for (const [n, p] of [
  [200, 15],
  [80, 25],
])
  q(
    'mat-4',
    `Um produto de ${rs(n)} teve ${p}% de desconto. Qual é o preço final?`,
    rs(n - (n * p) / 100),
    [rs((n * p) / 100), rs(n - p), rs(n + (n * p) / 100)],
    `O desconto é ${rs((n * p) / 100)}. Então ${f(n)} − ${f((n * p) / 100)} = ${f(n - (n * p) / 100)}.`,
  );
q(
  'mat-4',
  'Um salário de R$ 1.000 teve aumento de 20%. Quanto ficou?',
  rs(1200),
  [rs(1020), rs(200), rs(800)],
  'O aumento é de R$ 200. Então 1.000 + 200 = 1.200.',
);
q('mat-4', '30 é quantos por cento de 120?', '25%', ['30%', '40%', '4%'], '30 ÷ 120 = 0,25, que é 25%.');

q(
  'mat-5',
  'Qual é a razão entre 40 e 20?',
  '2',
  ['1/2', '20', '60'],
  'Razão é divisão, na ordem do enunciado: 40 ÷ 20 = 2.',
);
for (const [a, v, b, n] of [
  [2, 6, 4, 'canetas'],
  [3, 24, 5, 'cadernos'],
])
  q(
    'mat-5',
    `${a} ${n} custam ${rs(v)}. Quanto custam ${b}?`,
    rs((v / a) * b),
    [rs(v + b), rs(v * b), rs(v / a)],
    `Cada item custa ${rs(v / a)}. ${b} × ${f(v / a)} = ${f((v / a) * b)}.`,
  );
for (const [p, d, x, n] of [
  [4, 6, 8, 'pedreiros'],
  [6, 10, 3, 'máquinas'],
])
  q(
    'mat-5',
    `${p} ${n} fazem um serviço em ${d} dias. No mesmo ritmo, em quantos dias ${x} ${n} fazem?`,
    f((p * d) / x),
    [f((d * x) / p), f(d), f(p * d)],
    `É inversa. O serviço todo são ${p} × ${d} = ${p * d}. Dividido por ${x}: ${(p * d) / x} dias.`,
  );
q(
  'mat-5',
  'Uma viagem dura 3 h a 80 km/h. A 120 km/h, quanto dura?',
  '2 h',
  ['4 h 30 min', '3 h', '2 h 30 min'],
  'A distância é 3 × 80 = 240 km. A 120 km/h: 240 ÷ 120 = 2 h.',
);

for (const [a, r] of [
  [3, 9],
  [7, 10],
])
  q(
    'mat-6',
    `Se x − ${a} = ${r}, quanto vale x?`,
    f(r + a),
    [f(r - a), f(r * a), f(r)],
    `O ${a} passa somando: x = ${r} + ${a} = ${r + a}.`,
  );
for (const [a, r] of [
  [2, 10],
  [3, 12],
])
  q(
    'mat-6',
    `Se ${a}x = ${r}, quanto vale x?`,
    f(r / a),
    [f(r - a), f(r * a), f(r + a)],
    `O ${a} multiplica, então passa dividindo: ${r} ÷ ${a} = ${r / a}.`,
  );
for (const [a, b, r] of [
  [2, 3, 11],
  [4, 5, 25],
])
  q(
    'mat-6',
    `Se ${a}x + ${b} = ${r}, quanto vale x?`,
    f((r - b) / a),
    [f(r - b), f((r + b) / a), f(r / a)],
    `Tire ${b}: ${a}x = ${r - b}. Divida por ${a}: x = ${(r - b) / a}.`,
  );
q(
  'mat-6',
  'Natália tem o triplo da idade de Ana. Natália tem 12 anos. Qual é a idade de Ana?',
  '4 anos',
  ['36 anos', '9 anos', '15 anos'],
  '3x = 12, então x = 12 ÷ 3 = 4.',
);

for (const [a, b] of [
  [4, 6],
  [6, 8],
  [5, 10],
])
  q(
    'mat-7',
    `Qual é o MMC de ${a} e ${b}?`,
    f(mmc(a, b)),
    [f(a * b * 2), f(mdc(a, b)), f(a + b)],
    `É o menor número que está na tabuada dos dois: ${mmc(a, b)}.`,
  );
for (const [a, b] of [
  [12, 18],
  [10, 15],
  [16, 24],
])
  q(
    'mat-7',
    `Qual é o MDC de ${a} e ${b}?`,
    f(mdc(a, b)),
    [f(mmc(a, b)), f(b - a + 1), '1'],
    `É o maior número que divide os dois sem sobra: ${mdc(a, b)}.`,
  );
q(
  'mat-7',
  'Um remédio é tomado de 6 em 6 horas e outro de 8 em 8. Tomados juntos agora, em quantas horas coincidem de novo?',
  f(mmc(6, 8)),
  ['14', '48', '2'],
  'Quando algo se repete e queremos o próximo encontro, usamos o MMC. MMC de 6 e 8 = 24.',
);

q('mat-8', 'Quantos minutos há em 2 horas e meia?', '150', ['120', '230', '250'], '2 × 60 = 120, mais 30 = 150.');
q('mat-8', 'Quantos gramas há em 1,5 kg?', '1.500', ['150', '15', '15.000'], '1 kg = 1.000 g. 1,5 × 1.000 = 1.500.');
q('mat-8', 'Quantos metros há em 3,2 km?', '3.200', ['320', '32', '32.000'], '1 km = 1.000 m. 3,2 × 1.000 = 3.200.');
q(
  'mat-8',
  'Para terminar o mesmo trabalho em menos dias, as horas por dia:',
  'aumentam',
  ['diminuem', 'ficam iguais'],
  'Menos dias pedem mais horas por dia. São grandezas inversas.',
);
for (const [m, h, p, m2, h2] of [
  [2, 3, 60, 4, 5],
  [3, 4, 120, 5, 6],
]) {
  const r = (p / (m * h)) * m2 * h2;
  q(
    'mat-8',
    `${m} máquinas em ${h} horas fazem ${p} peças. Quantas peças ${m2} máquinas fazem em ${h2} horas?`,
    f(r),
    [f((p / m) * m2), f((p / h) * h2), f(p * m2)],
    `Uma máquina faz ${p} ÷ ${m} ÷ ${h} = ${p / (m * h)} por hora. ${p / (m * h)} × ${m2} × ${h2} = ${r}.`,
  );
}

for (const [C, i, t] of [
  [200, 2, 1],
  [1000, 3, 4],
  [500, 2, 6],
])
  q(
    'mat-9',
    `Qual é o juro simples de ${rs(C)} a ${i}% ao mês por ${t} ${t > 1 ? 'meses' : 'mês'}?`,
    rs((C * i * t) / 100),
    [rs(C + (C * i * t) / 100), rs((C * i * t) / 10), rs(C * i * t)],
    `J = C × i × t = ${f(C)} × ${f(i / 100)} × ${t} = ${f((C * i * t) / 100)}.`,
  );
for (const [C, i, t] of [
  [1000, 5, 2],
  [400, 10, 3],
])
  q(
    'mat-9',
    `Você aplicou ${rs(C)} a ${i}% ao mês, juros simples, por ${t} meses. Qual é o montante?`,
    rs(C + (C * i * t) / 100),
    [rs((C * i * t) / 100), rs(C + (C * i) / 100), rs(C * t)],
    `Juros: ${f((C * i * t) / 100)}. Montante é o capital mais os juros: ${f(C + (C * i * t) / 100)}.`,
  );
q('mat-9', 'Como se escreve 5% em decimal?', '0,05', ['0,5', '5,0', '0,005'], '5% = 5 ÷ 100 = 0,05.');

q(
  'mat-10',
  '"O Brasil está na América do Sul OU a Terra é plana." Essa frase é:',
  'Verdadeira',
  ['Falsa', 'Impossível de saber'],
  'No "ou", basta uma parte verdadeira.',
);
q(
  'mat-10',
  '"2 + 2 = 4 E 5 é par." Essa frase é:',
  'Falsa',
  ['Verdadeira', 'Impossível de saber'],
  'No "e", todas as partes precisam ser verdadeiras, e 5 não é par.',
);
q(
  'mat-10',
  '"Se P, então Q" só é falsa quando:',
  'P é verdadeira e Q é falsa',
  ['P é falsa e Q é verdadeira', 'as duas são falsas', 'as duas são verdadeiras'],
  'A promessa só é quebrada quando a condição acontece e o resultado não.',
);
q(
  'mat-10',
  'Qual é a negação de "Todo servidor é pontual"?',
  'Algum servidor não é pontual',
  ['Nenhum servidor é pontual', 'Todo servidor é atrasado', 'Algum servidor é pontual'],
  'Para negar "todo", basta um caso contrário.',
);
q(
  'mat-10',
  'Qual é a negação de "Estudo e trabalho"?',
  'Não estudo ou não trabalho',
  ['Não estudo e não trabalho', 'Estudo ou trabalho', 'Se estudo, então trabalho'],
  'Negue as duas partes e troque o "e" por "ou".',
);
q(
  'mat-10',
  '"Se chove, a rua molha" equivale a:',
  'Se a rua não molha, não chove',
  ['Se a rua molha, chove', 'Se não chove, a rua não molha', 'Chove e a rua não molha'],
  'Inverta a ordem e negue as duas partes.',
);

for (const [i, [texto, p, o, k, e]] of c.L.entries())
  q(
    i === 1 || i === 2 || i === 7 ? 'por-3' : 'por-1',
    p,
    o[k],
    o.filter((_, j) => j !== k),
    e,
    texto,
  );
const pt = [
  [
    'por-1',
    'Onde costuma ficar a ideia principal do parágrafo?',
    ['Na primeira frase', 'Na última palavra', 'Nos exemplos'],
    'Em geral, a primeira frase apresenta a ideia e as outras explicam.',
  ],
  [
    'por-1',
    'Qual é um bom jeito de achar a ideia principal?',
    ['Dizer em uma frase do que o texto fala', 'Decorar os números', 'Ler só o final'],
    'Pergunte: fala de quê? E o que diz sobre isso?',
  ],
  [
    'por-2',
    'Em "O guarda atencioso ajudou o pedestre", a palavra "atencioso" é:',
    ['adjetivo', 'verbo', 'substantivo'],
    'Ela diz como é o guarda: é uma característica.',
  ],
  [
    'por-2',
    'Em "O guarda atencioso ajudou o pedestre", a palavra "ajudou" é:',
    ['verbo', 'adjetivo', 'substantivo'],
    'Indica uma ação: ajudar.',
  ],
  [
    'por-2',
    'Qual destas palavras indica ação?',
    ['escrever', 'felicidade', 'azul'],
    '"Escrever" é verbo. "Felicidade" é substantivo e "azul" dá característica.',
  ],
  [
    'por-2',
    'Qual destas palavras é um substantivo?',
    ['beleza', 'bonito', 'embelezar'],
    '"Beleza" é nome: a beleza. "Bonito" é adjetivo e "embelezar" é verbo.',
  ],
  [
    'por-2',
    'Em "O jantar estava ótimo", a palavra "jantar" é:',
    ['substantivo', 'verbo', 'adjetivo'],
    'O artigo "o" transforma a palavra em nome: o jantar.',
  ],
  [
    'por-3',
    '"De acordo com o texto" pede:',
    ['a informação que está no texto', 'a sua opinião', 'o que você viu no jornal'],
    'Só vale o que o texto permite provar.',
  ],
  [
    'por-3',
    '"O atendimento funciona das 8h às 14h." O que se entende?',
    ['Não há atendimento às 15h', 'Trabalham mal à tarde', 'O público prefere ir cedo'],
    'As outras opções são opinião. A frase só informa o horário.',
  ],
  [
    'por-3',
    '"Ele parou de fumar." O que se entende?',
    ['Ele fumava antes', 'Ele está doente', 'Ele nunca fumou'],
    'Só para de fumar quem fumava. O motivo não foi dito.',
  ],
  [
    'por-4',
    'Qual palavra leva acento por ser proparoxítona?',
    ['lâmpada', 'café', 'também'],
    'A sílaba forte é a antepenúltima: LÂM-pa-da. Toda proparoxítona leva acento.',
  ],
  [
    'por-4',
    'Qual frase está certa?',
    ['Não fui porque choveu.', 'Porque você não atendeu?', 'Ele está sério porque?'],
    '"Porque" junto explica. Em pergunta, use "por que" no início e "por quê" no fim.',
  ],
  [
    'por-4',
    '"Quero entender o ___ da confusão."',
    ['porquê', 'por que', 'por quê', 'porque'],
    'Com "o" antes, é nome: o porquê, o motivo.',
  ],
  [
    'por-4',
    '"Quero ir, ___ estou cansado."',
    ['mas', 'mais'],
    '"Mas" indica oposição, como "porém". "Mais" indica quantidade.',
    'más',
  ],
  [
    'por-5',
    'Qual frase está certa?',
    [
      'O funcionário público assinou o documento.',
      'O funcionário público, assinou o documento.',
      'O funcionário, público assinou o documento.',
    ],
    'Não se separa o sujeito do verbo com vírgula.',
  ],
  [
    'por-5',
    'Em qual frase a vírgula separa um chamado?',
    ['Maria, venha cá.', 'Comprei caneta, lápis e borracha.', 'Aracaju, 28 de dezembro.'],
    'Maria é a pessoa com quem se fala.',
  ],
  [
    'por-5',
    'Qual frase está certa?',
    [
      'Brasília, capital do Brasil, é planejada.',
      'Brasília, capital do Brasil é planejada.',
      'Brasília capital do Brasil, é planejada.',
    ],
    'A explicação no meio da frase fica entre duas vírgulas.',
  ],
  [
    'por-5',
    'Qual frase está certa?',
    ['Estudei muito, mas não terminei.', 'Estudei muito mas, não terminei.', 'Estudei, muito mas não terminei.'],
    'A vírgula vem antes do "mas".',
  ],
  [
    'por-6',
    'Qual frase está certa?',
    ['Os candidatos fizeram a prova.', 'Os candidatos fez a prova.', 'O candidato fizeram a prova.'],
    'Sujeito no plural pede verbo no plural.',
  ],
  [
    'por-6',
    '"___ muitos recursos contra a prova."',
    ['Houve', 'Houveram', 'Haviam'],
    '"Haver" com sentido de existir fica no singular.',
  ],
  [
    'por-6',
    'Qual frase está certa?',
    ['Faz cinco meses que estudo.', 'Fazem cinco meses que estudo.', 'Fizeram cinco meses que estudo.'],
    '"Fazer" indicando tempo fica no singular.',
  ],
  [
    'por-6',
    '"___ dois candidatos na sala."',
    ['Existem', 'Existe', 'Haviam'],
    '"Existir" concorda normalmente: dois candidatos existem.',
  ],
  [
    'por-7',
    'Qual está certa?',
    ['menos pessoas', 'menas pessoas', 'menos pessoa'],
    '"Menas" não existe. "Menos" nunca muda.',
  ],
  [
    'por-7',
    '"Seguem ___ os documentos."',
    ['anexos', 'anexo', 'anexas'],
    '"Anexo" concorda com o nome: documentos anexos.',
  ],
  ['por-7', '"Ela está ___ cansada."', ['meio', 'meia', 'meios'], 'Com sentido de "um pouco", "meio" não muda.'],
  [
    'por-7',
    '"Ela disse: muito ___."',
    ['obrigada', 'obrigado', 'obrigados'],
    'A palavra concorda com quem agradece: ela, obrigada.',
  ],
  [
    'por-8',
    'Qual frase está certa?',
    ['Fui à biblioteca.', 'Começou à estudar.', 'Entreguei à ele.'],
    'Troque por masculino: fui ao museu. Apareceu "ao", então há crase.',
  ],
  [
    'por-8',
    'Antes de qual palavra a crase é proibida?',
    ['verbo', 'nome feminino', 'hora exata'],
    'Verbo não aceita o artigo "a": começou a estudar.',
  ],
  [
    'por-8',
    '"Refiro-me ___ candidata."',
    ['à', 'a', 'há'],
    'Quem se refere, se refere a algo. Troque: refiro-me ao candidato.',
  ],
  ['por-8', '"A reunião começa ___ 14 horas."', ['às', 'as', 'ás'], 'Hora exata leva crase: às 14 horas.'],
  [
    'por-9',
    'Com sentido de ver, qual está certa na norma-padrão?',
    ['Assisti ao filme.', 'Assisti o filme.', 'Assisti no filme.'],
    '"Assistir", quando é ver, pede "a".',
  ],
  [
    'por-9',
    'Qual frase está certa na norma-padrão?',
    ['Prefiro ler a ver TV.', 'Prefiro ler do que ver TV.', 'Prefiro mais ler do que ver TV.'],
    'Quem prefere, prefere uma coisa a outra.',
  ],
  [
    'por-9',
    'Qual frase está certa na norma-padrão?',
    ['Obedeça ao regulamento.', 'Obedeça o regulamento.', 'Obedeça no regulamento.'],
    '"Obedecer" pede "a": obedecer ao regulamento.',
  ],
  [
    'por-9',
    'Qual frase está certa na norma-padrão?',
    ['Cheguei ao trabalho.', 'Cheguei no trabalho.', 'Cheguei em o trabalho.'],
    'Quem chega, chega a algum lugar.',
  ],
  [
    'por-10',
    '"Estudou, contudo não passou." A palavra "contudo" indica:',
    ['oposição', 'adição', 'causa'],
    'Tem o mesmo sentido de "porém".',
  ],
  [
    'por-10',
    'Qual palavra indica conclusão?',
    ['portanto', 'embora', 'porque'],
    '"Portanto" tem o sentido de "por isso".',
  ],
  [
    'por-10',
    '"Comprei o livro. Lerei o livro amanhã." Qual é a melhor forma de evitar a repetição?',
    ['Comprei o livro e o lerei amanhã.', 'Comprei o livro e lerei ele amanhã.', 'Comprei o livro e lhe lerei amanhã.'],
    'Na norma-padrão, "o" substitui "o livro".',
  ],
  [
    'por-10',
    '"Não saiu, já que chovia." A expressão "já que" indica:',
    ['causa', 'oposição', 'conclusão'],
    'Diz o motivo de não ter saído.',
  ],
];
for (const [t, p, [certa, ...er], e, extra] of pt) q(t, p, certa, extra ? [...er, extra] : er, e);
for (const [p, o, k, e] of c.T)
  if (!p.includes('bebe leite'))
    q(
      'por-4',
      p,
      o[k],
      o.filter((_, j) => j !== k),
      e,
    ); // "gado" também caberia nessa frase
const n = {};
const cartoes = c.C.map(([p, r, sem, m]) => {
  const t = `${m}-${sem}`;
  n[t] = (n[t] || 0) + 1;
  return { id: `${t}-c${n[t]}`, topico: t, p, r };
});
fs.writeFileSync('web/pratica.json', JSON.stringify({ cartoes, questoes }, null, 1));
console.log(cartoes.length, 'cartões,', questoes.length, 'questões', JSON.stringify(conta));
