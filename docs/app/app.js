// Telas do app. As contas ficam em nucleo.js; a gravação, no servidor.
import * as nucleo from './nucleo.js';
import { abrirPdf, fecharPdf, textoPdf } from './aula.js';
import { centro, TIPOS, AREA } from './centro.js';
import { guiada } from './guiada.js';
import { laboratorio } from './laboratorio.js';
import { provas } from './provas.js';
import { achador } from './achar.js';
import { montador } from './montagem.js';
import { meuFoco, FOCOS } from './foco.js';
import { leitorDeNoticias } from './noticias.js';
import { copias } from './copias.js';
import { cifrar, decifrar } from './cofre.js';
import { NO_ANDROID, NO_SITE, SEM_SERVIDOR } from './ambiente.js';
import { menu, TELA_ACIMA, telaMais } from './menu.js';
import { aplicarConforto, conforto, confortoGuardado } from './conforto.js';
import { atalhos } from './atalhos.js';
import { ouvir } from './ouvir.js';
import { sons } from './sons.js';
import {
  $,
  alterna,
  barra,
  campo,
  chips,
  dataBr,
  DIAS_CURTOS,
  DIAS_DA_SEMANA,
  escapar,
  horasMinutos,
  iguais,
  linhaDeLista,
  LUMINARIA,
  novoId,
  rico,
} from './html.js';
const { local, pedirRede } = SEM_SERVIDOR ? await import('./local.js') : {};
if (NO_ANDROID) document.documentElement.classList.add('app');
const TRILHAS = await (await fetch('trilhas.json')).json();
const PERGUNTAS_PRONTAS = await (await fetch('pratica.json')).json();
const PERGUNTAS_DA_POS = await (await fetch('pos.json')).json();
const PERGUNTAS_DE_PROVA = await (await fetch('provas.json')).json();
const bancoDeQuestoes = () => nucleo.baseDe(perfil, PERGUNTAS_PRONTAS);
const DICA_DO_JEITO = {
  'Textos curtos': 'Leia uma parte por vez e diga com suas palavras o que entendeu.',
  Vídeos: 'Veja com legenda e pause para anotar uma frase.',
  'Áudio para revisar': 'Ouça só o que você já leu antes.',
  'Fazer questões': 'Comece por uma questão, mesmo sem saber. Errar aqui ajuda a lembrar.',
  'Exemplos resolvidos': 'Veja o exemplo, cubra a resposta e refaça sozinho.',
  'Escrever com minhas palavras': 'Use a caixa de anotação durante o bloco. Uma frase por ideia já basta.',
  'Explicar em voz alta': 'Feche o material e explique como se fosse para um amigo. Onde travar, volte.',
};
const DICA_DA_TRAVA = {
  'Chego cansado': 'Na tela Hoje, toque em Cansado: o app mostra só algo leve.',
  'Me distraio fácil': 'Os blocos ficam em até 15 minutos. Deixe o celular em outro cômodo.',
  'Esqueço rápido': 'O que você estuda volta no dia seguinte e em prazos cada vez maiores.',
  'Não sei por onde começar': 'A tela Hoje mostra uma tarefa só. Toque no botão laranja e pronto.',
  'Tenho pouco tempo': 'Cinco minutos contam. Dia perdido não vira dívida.',
};
const ROTINAS = [
  ['semana', 'Dias certos na semana'],
  ['plantao', 'Plantão em escala'],
  ['livre', 'Minha rotina muda'],
];
const OBJETIVOS = ['Concurso', 'ENEM ou vestibular', 'Ensino médio', 'Faculdade ou pós', 'Aprender por conta própria'];
let perfil = null;
let chave = '';
let tela = 'entrada';
let argumentos = [];
let lembra = null;
let energia = 'normal';
let bloco = null;
let lista = [];
let pedir = null;
let novo = null;
let passo = 0;
let certeza = '';
let rodadaAtual = null;
let fixar = null;
let biblioteca = null;
let aulaNoLeitor = null;
let pastaAberta = null;
let conexaoDoCelular = null;
const abertos = new Set();
// Botões do primeiro acesso. Sem nada escolhido na última pergunta, oferece um plano pronto.
const fimNovo = () => {
  const s = PASSOS();
  return `${passo === s.length - 1 && telasDeFoco.sugerido(novo) ? `<button class="go" data-f="ncomecar">Começar com "${escapar(telasDeFoco.sugerido(novo).nome)}"</button><button class="alt" data-f="avancar">Decidir depois</button>` : `<button class="go" data-f="avancar">${passo === s.length - 1 ? 'Montar meu plano' : 'Continuar'}</button>`}<button class="alt" data-f="recuar">${passo ? 'Voltar' : 'Cancelar'}</button>`;
};
let versaoNova = null; // versão nova publicada
// Guarda os últimos erros neste computador, para a pessoa copiar em Ajuda se quiser. Nada é enviado.
const anotarErro = (e) => {
  try {
    const l = JSON.parse(localStorage.getItem('erros') || '[]');
    l.push(`${new Date().toLocaleString('pt-BR')} | ${tela} | ${String(e?.stack || e?.message || e).slice(0, 300)}`);
    localStorage.setItem('erros', JSON.stringify(l.slice(-5)));
  } catch {
    // sem espaço para anotar: não vale atrapalhar a pessoa por isso
  }
};
addEventListener('error', (e) => anotarErro(e.error || e.message));
addEventListener('unhandledrejection', (e) => anotarErro(e.reason));
let esperaDoAviso;
const avisar = (t) => {
  $('#aviso').textContent = t;
  clearTimeout(esperaDoAviso);
  esperaDoAviso = setTimeout(() => ($('#aviso').textContent = ''), 5000);
};
async function api(m, c, b) {
  if (SEM_SERVIDOR) return local(m, c, b, chave);
  let r;
  try {
    r = await fetch('/api/' + c, {
      method: m,
      headers: { ...(b && { 'content-type': 'application/json' }), ...(chave && { 'x-chave': chave }) },
      body: b && JSON.stringify(b),
    });
  } catch {
    throw Object.assign(new Error('O app parou de responder. Feche e abra de novo.'), { status: 0 });
  }
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.erro), { status: r.status });
  return j;
}
// No celular, agenda os avisos dos próximos dias e o do fim do bloco.
function lembrar() {
  if (!NO_ANDROID || !perfil) return;
  const l = perfil.ajustes.lembrete === false ? [] : nucleo.lembretes(perfil, Date.now());
  for (let i = 0; i < 7; i++)
    l[i] ? Android.avisar(10 + i, l[i].quando, 'Hora de estudar', l[i].texto) : Android.cancelar(10 + i);
}
function avisoFim() {
  if (!NO_ANDROID) return;
  bloco?.ini && !bloco.fim
    ? Android.avisar(1, Date.now() + (bloco.dur - decorrido()) * 1000, 'Tempo completo!', bloco.nome)
    : Android.cancelar(1);
}
// Gravação: uma por vez, sempre com o estado mais novo.
let gravando = false;
let sujo = false;
async function salvar() {
  lembrar();
  sujo = true;
  if (gravando) return;
  gravando = true;
  document.documentElement.dataset.gravando = 'sim'; // os testes esperam isto sumir para ler o arquivo
  while (sujo && perfil) {
    sujo = false;
    const alvo = perfil;
    try {
      alvo.versao = (await api('PUT', 'perfil/' + alvo.id, alvo)).versao;
    } catch (e) {
      if (e.status === 409) {
        perfil = nucleo.completar(await api('GET', 'perfil/' + alvo.id));
        avisar('O perfil mudou em outra janela. Mostrei a versão mais nova; repita a última mudança.');
        desenhar();
      } else if (e.status === 401 && !alvo.temSenha) {
        try {
          const r = await api('POST', 'entrar', { id: alvo.id });
          chave = r.chave;
          alvo.versao = r.perfil.versao;
          sujo = true;
        } catch (x) {
          avisar('Não consegui salvar. ' + x.message);
        }
      } else avisar('Não consegui salvar. ' + e.message);
    }
  }
  gravando = false;
  delete document.documentElement.dataset.gravando;
}
const guardarFoco = () => {
  avisoFim();
  if (perfil)
    bloco
      ? localStorage.setItem('foco-' + perfil.id, JSON.stringify(bloco))
      : localStorage.removeItem('foco-' + perfil.id);
};
function entrar({ chave: c, perfil: recebido }) {
  chave = c;
  perfil = nucleo.completar(recebido);
  telasDoCentro.abrir();
  telasDeAula.abrir();
  telasDoLaboratorio.abrir();
  telasDeProvas.abrir();
  telasDeMaterial.abrir();
  telasDeMontagem.abrir();
  rodadaAtual = null;
  biblioteca = null;
  telasDeNoticias.limpar();
  conexaoDoCelular = null;
  lembrar();
  pedir = null;
  novo = null;
  energia = 'normal';
  localStorage.setItem('ultimo', perfil.id);
  try {
    bloco = JSON.parse(localStorage.getItem('foco-' + perfil.id));
  } catch {
    bloco = null;
  }
  aparencia();
  irPara(bloco ? 'foco' : 'hoje');
}
function aparencia() {
  aplicarConforto(perfil?.ajustes);
}
const irPara = (v) => {
  const [n, ...a] = v.split(':');
  telasDoCentro.saindo();
  if (rodadaAtual && n !== 'rodada') fecharRodada();
  if (tela === 'aula') sairAula();
  tela = n;
  argumentos = a;
  certeza = '';
  $('#aviso').textContent = '';
  desenhar();
  scrollTo(0, 0);
  if (n === 'buscar') $('#busca').focus();
};
async function sair() {
  telasDoCentro.saindo();
  if (rodadaAtual) fecharRodada();
  for (let i = 0; gravando && i < 100; i++) await new Promise((r) => setTimeout(r, 50));
  if (tela === 'aula') sairAula();
  if (conexaoDoCelular) {
    api('DELETE', `perfil/${perfil.id}/celular`).catch(() => {});
    conexaoDoCelular = null;
  }
  perfil = null;
  bloco = null;
  chave = '';
  localStorage.removeItem('ultimo');
  aparencia();
  lista = await api('GET', 'perfis');
  irPara('entrada');
}

const materiaPorId = (i) => perfil.materias.find((m) => m.id === i);
const decorrido = () => Math.min(bloco.dur, bloco.acum + (bloco.ini ? (Date.now() - bloco.ini) / 1000 : 0));
const relogio = () => {
  const s = Math.ceil(bloco.dur - decorrido());
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
// Quanto do anel do cronômetro já passou, de 0 a 100.
const anel = () => ((decorrido() / bloco.dur) * 100).toFixed(1);
const minutos = 'min="0" max="600" step="5"';

function guia(g) {
  if (!g) return '';
  if (g.auto)
    return `${telasDeOuvir.botoes()}<article class="guia" data-ouvir>${g.passos.map((p) => `<h3>${escapar(p.t)}</h3><p>${rico(p.x)}</p>`).join('')}${telasDeMontagem.credito(g.fonte)}</article>`;
  if (g.passos)
    return `${telasDeOuvir.botoes()}<article class="guia" data-ouvir>${g.exs ? '' : `<p>${rico(g.ideia)}</p>`}${g.passos.map((p) => `<h3>${escapar(p.t)}</h3><p>${rico(p.x)}</p>`).join('')}${g.exs ? '' : `<section><h3>Para lembrar</h3><p>${rico(g.macete)}</p></section>`}<section><h3>Exemplo resolvido</h3><p>${rico(g.exemplo.p)}</p><ol>${g.exemplo.passos.map((x) => `<li>${rico(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol></section>${g.cuidado ? `<section class="alerta"><h3>Cuidado na prova</h3><p>${rico(g.cuidado)}</p></section>` : ''}${g.exs ? `<section><h3>Agora você</h3><ol>${g.exs.map((x) => `<li>${rico(x)}</li>`).join('')}</ol><details><summary>Ver respostas</summary><ol>${g.resp.map((x) => `<li>${rico(x)}</li>`).join('')}</ol></details></section>` : ''}${g.fonte ? `<small>Conferido em ${g.fonte.dia} com o texto oficial: <a href="${escapar(g.fonte.link)}" target="_blank" rel="noopener noreferrer">${escapar(g.fonte.n)}</a>. Lei muda: antes da prova, confira de novo.</small>` : ''}</article>`;
  return `${telasDeOuvir.botoes()}<article class="guia" data-ouvir><p>${rico(g.ideia)}</p><section><h3>Para lembrar</h3><p>${rico(g.macete)}</p></section></article>`;
}
const PASSOS = () => [
  [
    'Como você se chama?',
    `<label>Nome<input id="n-nome" data-n="nome" maxlength="60" value="${escapar(novo.nome)}"></label>`,
    () => novo.nome.trim() || 'Escreva um nome para continuar.',
  ],
  [
    'O que você quer alcançar?',
    chips('nm:obj', iguais(OBJETIVOS), novo.obj) + '<small>Pode marcar mais de um.</small>',
  ],
  [
    'Como é a sua rotina?',
    chips('n1:tipo', ROTINAS, novo.tipo) +
      (novo.tipo === 'semana'
        ? `<p>Em quais dias dá para estudar?</p><div class="row">${[
            ['12345', 'Segunda a sexta'],
            ['0123456', 'Todos os dias'],
            ['06', 'Só fim de semana'],
          ]
            .map(([v, t]) => `<button class="mini" data-f="ndias" data-x="${v}">${t}</button>`)
            .join('')}</div>${chips(
            'nm:dias',
            DIAS_CURTOS.map((x, i) => [String(i), x]),
            novo.dias,
          )}`
        : novo.tipo === 'livre'
          ? `<p>Você combina quantos dias por semana, sem marcar quais. Se um dia não der, vale o outro.</p><p>Quantos dias por semana?</p>${chips(
              'n1:vezes',
              [1, 2, 3, 4, 5].map((x) => [x, x > 1 ? `${x} dias` : '1 dia']),
              novo.vezes,
            )}`
          : `<p>Qual é a sua escala?</p>${chips(
              'n1:cada',
              [
                [2, '12x36'],
                [3, '24x48'],
                [4, '24x72'],
              ],
              novo.cada,
            )}<div class="fields"><label>Um dia em que você tem plantão<input type="date" data-n="inicio" value="${novo.inicio}"></label><label>Outra escala: plantão a cada quantos dias?<input type="number" min="2" max="14" data-n="cada" value="${novo.cada}"></label></div><p>Tempo de estudo no dia de plantão</p>${chips(
              'n1:pmin',
              [0, 15, 30, 60].map((x) => [x, x ? horasMinutos(x) : 'Nada']),
              novo.pmin,
            )}`) +
      `<p>${novo.tipo === 'plantao' ? 'E nas folgas?' : 'Quanto tempo por dia, sem apertar?'}</p>${chips(
        'n1:min',
        [15, 30, 60, 120].map((x) => [x, horasMinutos(x)]),
        novo.min,
      )}` +
      (novo.tipo === 'plantao'
        ? '<small>O dia seguinte ao plantão começa como descanso. Dá para mudar depois.</small>'
        : `<label>${novo.tipo === 'livre' ? 'Horário que costuma dar certo' : 'A partir de que horas?'}<input type="time" data-n="hora" value="${novo.hora}"></label>`),
    () =>
      novo.tipo === 'semana'
        ? novo.dias.length > 0 || 'Marque pelo menos um dia.'
        : novo.tipo === 'livre' || nucleo.dataValida(novo.inicio) || 'Informe um dia de plantão.',
  ],
  [
    'Quanto tempo você consegue manter o foco?',
    chips(
      'n1:bloco',
      [10, 15, 25, 40].map((x) => [x, x + ' minutos']),
      novo.bloco,
    ),
  ],
  [
    'Como você gosta de estudar?',
    `<p>Marque quantos quiser. Dá para mudar depois.</p>${chips('nm:jeito', iguais(Object.keys(DICA_DO_JEITO)), novo.jeito)}<h2>E o que mais atrapalha?</h2>${chips('nm:trava', iguais(Object.keys(DICA_DA_TRAVA)), novo.trava)}${novo.jeito.length + novo.trava.length ? `<section class="guia"><h3>Como o app vai ajudar</h3><ul>${[...novo.jeito.map((x) => DICA_DO_JEITO[x]), ...novo.trava.map((x) => DICA_DA_TRAVA[x])].map((x) => `<li>${x}</li>`).join('')}</ul></section>` : ''}`,
  ],
  [
    'O que você quer estudar?',
    `<p>Não precisa ser a sua profissão. Pode escolher mais de um e trocar depois.</p>${telasDeFoco.escolhidos(novo)}
<label class="fc-busca">Procure o que você quer<input id="n-busca" maxlength="60" autocomplete="off" placeholder="Ex.: violão, derivadas, primeiros socorros"></label><div id="n-res" class="stackd"></div>
<h2>Comece com um plano pronto</h2>${telasDeFoco.prontos(novo)}
<details data-id="n-foc" ${abertos.has('n-foc') ? 'open' : ''}><summary><h3>Ver todas as ${FOCOS.length} áreas</h3><span>Abrir</span></summary>${chips(
      'nm:foc',
      FOCOS.map((f) => [f.id, f.nome]),
      novo.foc,
    )}</details><details data-id="n-tri" ${abertos.has('n-tri') ? 'open' : ''}><summary><h3>Escolher matéria por matéria</h3><span>Abrir</span></summary><div class="stackd"><label>Outras matérias, uma por linha<textarea rows="2" data-n="outras">${escapar(novo.outras)}</textarea></label>${[
      ...new Set(TRILHAS.map((t) => t.area)),
    ]
      .map(
        (a) =>
          `<small>${escapar(a)}</small>${chips(
            'nm:tri',
            TRILHAS.filter((t) => t.area === a).map((t) => [t.id, t.nome]),
            novo.tri,
          )}`,
      )
      .join('')}</div></details>`,
  ],
];
const daTrilha = (t, plano) => ({
  id: novoId(),
  nome: t.nome,
  grupo: t.area,
  ...(plano && { plano }),
  tipo: 'topicos',
  ativa: true,
  peso: 1,
  topicos: t.topicos.map((x) => ({ id: x.id, nome: x.nome })),
});
function montar() {
  const x = novo;
  const sem = Array.from({ length: 7 }, (_, i) => ({
    min: x.tipo !== 'semana' || x.dias.includes(String(i)) ? +x.min : 0,
    hora: x.hora,
  }));
  const pl = { min: +x.pmin, hora: '' };
  // cada objetivo marcado vira um plano, com as matérias prontas daquela área dentro
  const planos = Object.entries(TIPOS)
    .filter(([, t]) => x.obj.includes(t))
    .map(([tipo, nome]) => ({ id: novoId(), tipo, nome, data: '', em: Date.now() }));
  const dono = (t) => planos.find((y) => AREA[y.tipo] === t.area)?.id;
  const pf = nucleo.novoPerfil({
    planos,
    nome: x.nome.trim(),
    ajustes: { letra: 16, tema: '', ...confortoGuardado() },
    objetivos: x.obj,
    bloco: x.trava.includes('Me distraio fácil') ? Math.min(15, +x.bloco) : +x.bloco,
    jeito: x.jeito,
    trava: x.trava,
    rotina: {
      feriados: true,
      ...(x.tipo === 'livre' && { livre: { vezes: +x.vezes, min: +x.min, hora: x.hora } }),
      semana: sem,
      ciclo:
        x.tipo === 'plantao'
          ? {
              inicio: x.inicio,
              cada: Math.min(14, Math.max(2, +x.cada || 2)),
              util: pl,
              livre: { ...pl },
              depois: { min: 0, hora: '' },
            }
          : null,
    },
    materias: [...TRILHAS.filter((t) => x.tri.includes(t.id)).map((t) => daTrilha(t, dono(t)))],
  });
  for (const nome of x.outras
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean))
    nucleo.criarFoco(
      pf,
      { nome, materias: [{ nome: nome.slice(0, 80), topicos: ['Primeiro assunto'] }] },
      TRILHAS,
      novoId,
      {
        so: false,
      },
    );
  for (const k of x.foc)
    nucleo.criarFoco(
      pf,
      FOCOS.find((f) => f.id === k),
      TRILHAS,
      novoId,
      { so: false },
    );
  return pf;
}

const telas = {
  entrada: () =>
    pedir
      ? `<h1>${escapar(pedir.nome)}</h1><label>Senha<input type="password" id="senha" autocomplete="off"></label><div class="row"><button class="go" data-f="senhaok">Entrar</button><button class="alt" data-f="voltarlista">Voltar</button></div>`
      : `<h1>Quem vai estudar?</h1>${lista.length ? `<div>${lista.map((p) => `<div class="li"><h3>${escapar(p.nome)}</h3><button class="go" data-f="entrar" data-x="${p.id}">Entrar</button></div>`).join('')}</div>` : '<p>Crie o primeiro perfil. São seis perguntas rápidas, e tudo pode mudar depois.</p>'}${NO_SITE ? '<p>É grátis e não pede cadastro. O que você escreve fica só neste navegador.</p>' : ''}<button class="${lista.length ? 'alt' : 'go'}" data-f="novo">Criar perfil</button><button class="alt" data-f="conforto">Conforto de leitura</button>${NO_ANDROID ? '<button class="alt" data-f="ir" data-x="juntar">Trazer do computador</button>' : ''}<div class="fields"><label>Trazer de uma cópia guardada<input type="file" id="trazer" accept=".json,.txt,application/json,text/plain"></label></div>`,
  juntar: () =>
    `<h1>Conectar ao computador</h1><p>No computador, abra o app em Perfil e toque em <b>Conectar celular</b>. Os dois precisam estar no mesmo Wi-Fi.</p><div class="stackd"><label>Endereço<input id="j-end" inputmode="decimal" autocomplete="off" placeholder="192.168.0.10" value="${escapar(localStorage.getItem('pc') || '')}"></label><label>Código<input id="j-cod" autocapitalize="characters" autocomplete="off" maxlength="12"></label></div><div class="row"><button class="go" data-f="juntarok">Juntar agora</button><button class="alt" data-f="ir" data-x="${perfil ? 'perfil:aparelhos' : 'entrada'}">Voltar</button></div>`,
  mais: () => telaMais(telasDeFoco.menuLab()),
  biblioteca() {
    if (pastaAberta)
      return `<h1>Escolha a pasta</h1><p>${escapar(pastaAberta.pasta)}</p><div class="row"><button class="go" data-f="usarpasta">Usar esta pasta</button><button class="alt" data-f="pasta" data-x="${escapar(pastaAberta.acima)}">Subir</button><button class="alt" data-f="fecharpasta">Cancelar</button></div><div class="stackd">${pastaAberta.pastas.map((x) => `<button class="op" data-f="subpasta" data-x="${escapar(x)}">${escapar(x)}</button>`).join('')}</div>`;
    if (!perfil.biblioteca)
      return `<h1>Seus materiais, dentro do app</h1><p>Escolha a pasta onde ficam seus PDFs e áudios. O app só lê os arquivos, não muda nada.</p><button class="go" data-f="pasta" data-x="">Escolher pasta</button>`;
    if (!biblioteca) return '<h1>Biblioteca</h1><p role="status">Lendo os materiais…</p>';
    if (biblioteca.erro)
      return `<h1>Biblioteca</h1><p>${escapar(biblioteca.erro)}</p><button class="go" data-f="pasta" data-x="">Escolher pasta</button>`;
    const ult = Object.entries(perfil.onde)
      .sort((a, b) => (b[1].em || 0) - (a[1].em || 0))
      .map(([k]) => achar(k))
      .find(Boolean);
    return `<h1>Biblioteca</h1>${ult ? `<section class="stackd"><h2>Continuar</h2><div class="row"><button class="go" data-f="aula" data-x="${ult.c}:${ult.i}">${escapar(ult.a.nome)}</button></div></section>` : ''}
${biblioteca.cursos
  .map((c, ci) => {
    const m = perfil.materias.find((x) => x.pasta === c.nome);
    const gs = [...new Set(c.aulas.map((x) => x.grupo))];
    const livres = perfil.materias.filter((x) => x.tipo === 'aulas' && !x.pasta);
    return `<section class="stackd"><h2>${escapar(c.nome)}</h2><small>${c.aulas.length} aulas${m ? `. Ligada a ${escapar(m.nome)}: ${nucleo.andamento(m).feitos} de ${m.total} feitas` : ''}</small>${m ? '' : `<div class="row"><span>Ligar a uma matéria:</span>${livres.map((x) => `<button class="chip" data-f="ligar" data-x="${ci}:${x.id}">${escapar(x.nome)}</button>`).join('')}<button class="chip" data-f="ligar" data-x="${ci}:">Criar matéria</button></div>`}<div>${gs
      .map((g, gi) => {
        const as = c.aulas.map((a, i) => ({ a, i })).filter((x) => x.a.grupo === g);
        const k = `b-${ci}-${gi}`;
        const ok = m ? as.filter((x) => x.i < m.feitas).length : 0;
        return `<details data-id="${k}" ${abertos.has(k) ? 'open' : ''}><summary><h3>${escapar(g || c.nome)}</h3><span>${m ? `${ok} de ` : ''}${as.length}</span>${m ? barra((ok / as.length) * 100) : ''}</summary><div>${as.map(({ a, i }) => `<div class="aulas ${m && i < m.feitas ? 'ok' : ''}"><span>${escapar(a.nome)}${m && i < m.feitas ? ' (feita)' : ''}</span><button class="alt" data-f="aula" data-x="${ci}:${i}">Abrir</button>${m ? `<button data-f="parei" data-x="${m.id}:${i + 1}">Parei aqui</button>` : ''}</div>`).join('')}</div></details>`;
      })
      .join('')}</div></section>`;
  })
  .join('')}<button class="alt" data-f="pasta" data-x="${escapar(perfil.biblioteca)}">Trocar a pasta</button>`;
  },
  aula() {
    const a = aulaNoLeitor.a;
    const pdfs = a.arqs.filter((x) => x.t === 'pdf');
    const au = a.arqs.filter((x) => x.t === 'audio');
    const m = perfil.materias.find((x) => x.pasta === biblioteca.cursos[aulaNoLeitor.c].nome);
    return `<div class="row"><button class="alt" data-f="ir" data-x="biblioteca">Voltar</button>${aulaNoLeitor.i ? `<button class="alt" data-f="aula" data-x="${aulaNoLeitor.c}:${aulaNoLeitor.i - 1}">Aula anterior</button>` : ''}${aulaNoLeitor.i + 1 < biblioteca.cursos[aulaNoLeitor.c].aulas.length ? `<button class="alt" data-f="aula" data-x="${aulaNoLeitor.c}:${aulaNoLeitor.i + 1}">Próxima aula</button>` : ''}</div>
<div><small>${escapar(a.grupo)}</small><h1 style="font-size:1.8rem">${escapar(a.nome)}</h1></div><div class="row">${bloco ? `<span class="tempo" id="t">${relogio()}</span><button class="go" data-f="parar">Terminar bloco</button>` : m ? `<button class="go" data-f="focaraula" data-x="${m.id}">Começar ${perfil.bloco} min</button>` : ''}${m ? `<button class="alt" data-f="novanota" data-x="${m.id}:${aulaNoLeitor.i + 1}">Anotar</button>${pdfs.length ? '<button class="alt" data-f="iaaula">Criar questões desta aula</button>' : ''}<button class="alt" data-f="testaraula" data-x="${m.id}:${aulaNoLeitor.i + 1}">Conferir o que lembro</button>` : ''}</div>
<section id="antes" class="stackd"></section>
${au.map((x, i) => `<section class="stackd"><h3>${escapar(x.rot)}</h3><audio controls preload="metadata" id="som${i}" data-p="${escapar(x.p)}" src="${enderecoDoMaterial(x.p)}"></audio><div class="row"><button class="alt" data-f="voltar15" data-x="${i}">Voltar 15 s</button>${[1, 1.25, 1.5].map((v) => `<button class="chip" data-f="veloz" data-x="${i}:${v}" aria-pressed="${v === (perfil.ajustes.veloz || 1)}">${String(v).replace('.', ',')}×</button>`).join('')}</div></section>`).join('')}
${pdfs.length > 1 ? `<div class="row">${pdfs.map((x, i) => `<button class="chip" data-f="qualpdf" data-x="${i}" aria-pressed="${i === aulaNoLeitor.pdf}">${escapar(x.rot)}</button>`).join('')}</div>` : ''}<section id="pdf"></section>`;
  },
  novo() {
    const s = PASSOS();
    const q = s[passo];
    return `<p>Pergunta ${passo + 1} de ${s.length}</p>${barra(((passo + 1) / s.length) * 100)}<h1>${q[0]}</h1><div class="stackd">${q[1]}</div><div class="row" id="n-fim">${fimNovo()}</div>`;
  },
  hoje() {
    const h = nucleo.iso();
    const d = nucleo.dia(perfil, h);
    const t = nucleo.agora(perfil, h, energia, bancoDeQuestoes());
    const sem = nucleo.planejar(perfil, h, 7, bancoDeQuestoes());
    const m = t.materia && materiaPorId(t.materia);
    const feito = nucleo.minutosDo(perfil, h);
    const frase =
      t.tipo === 'vazio'
        ? 'Vamos escolher o que estudar'
        : feito && !sem[0].blocos.length
          ? 'Por hoje está feito. Bom descanso.'
          : !d.min
            ? 'Hoje é dia de descansar.'
            : perfil.rotina.livre
              ? `Dá para estudar ${horasMinutos(d.min)} hoje?`
              : d.tipo === 'plantao'
                ? 'Hoje tem plantão. Pouco e bem feito já conta.'
                : `Hoje cabem ${horasMinutos(d.min)} de estudo.`;
    const parado = t.tipo === 'descanso' || t.tipo === 'feito';
    const cartao =
      t.tipo === 'vazio'
        ? `<h2 class="tit">Nenhuma matéria com assunto pendente</h2><div class="row"><button class="go" data-f="ir" data-x="meufoco">Escolher um foco</button><button class="alt" data-f="ir" data-x="adicionar">Adicionar matéria</button></div>`
        : t.tipo === 'revisar'
          ? `<p>${energia === 'leve' ? 'Algo leve, que você já viu' : 'Comece relembrando'}</p><h2 class="tit">${t.n} ${t.n > 1 ? 'revisões rápidas' : 'revisão rápida'}</h2><p>Cerca de ${t.min} min. Tente lembrar antes de ver a resposta.</p><div class="row"><button class="go" data-f="revisar" data-x="${t.n}">Começar</button><button class="alt" data-f="energia" data-x="bem">Prefiro matéria nova</button></div>`
          : `<p>${parado ? 'Nada obrigatório agora. Se quiser:' : t.tipo === 'relembrar' ? 'Algo leve, que você já viu' : 'O que estudo agora?'}</p><h2 class="tit">${escapar(t.nome)}</h2><p>${escapar(m.nome)}</p><div class="row">${telasDeAula.temAula(t.topico) ? `<button class="${parado ? 'alt' : 'go'}" data-f="guiar" data-x="${t.materia}:${t.topico}${t.min <= 10 ? ':curta' : ''}">Começar aula guiada</button>${t.min > 10 ? `<button class="alt" data-f="guiar" data-x="${t.materia}:${t.topico}:curta">Versão curta</button>` : `<button class="alt" data-f="guiar" data-x="${t.materia}:${t.topico}">Aula completa</button>`}<button class="alt" data-f="focar" data-x="${t.min}">Só o cronômetro, ${t.min} min</button>` : `${m.pasta && !SEM_SERVIDOR && perfil.biblioteca ? `<button class="${parado ? 'alt' : 'go'}" data-f="aulaja" data-x="${t.min}">Abrir a aula e começar</button><button class="alt" data-f="focar" data-x="${t.min}">Só o cronômetro, ${t.min} min</button>` : `${NO_ANDROID ? '' : `<button class="${parado ? 'alt' : 'go'}" data-f="mtabrir" data-x="${t.materia}:${t.topico}">${t.nome === 'Primeiro assunto' ? 'Montar os assuntos' : 'Montar aula'} com a internet</button>`}<button class="${parado || !NO_ANDROID ? 'alt' : 'go'}" data-f="focar" data-x="${t.min}">${NO_ANDROID ? 'Começar' : 'Só o cronômetro,'} ${t.min} min</button>`}${t.min > 5 ? '<button class="alt" data-f="focar" data-x="5">Só 5 minutos</button>' : ''}`}</div>`;
    const w = nucleo.semana(perfil, h);
    const pz = telasDoCentro.prazosHoje();
    const G = [telasDeAula.aberta()].find((x) => x && (!materiaPorId(x.materia) || materiaPorId(x.materia).ativa));
    const on = nucleo.focos(perfil).filter((f) => f.ativo && f.id);
    const aberta = G
      ? `<p>Você parou no meio desta aula</p><h2 class="tit">${escapar(G.nome)}</h2><p>Faltam ${G.etapas.length - G.i} passos.</p><div class="row"><button class="go" data-f="continuaraula">Continuar a aula</button><button class="alt" data-f="largaraula">Escolher outra coisa</button></div>`
      : '';
    return `<div class="stackd"><h1>${frase}</h1><div class="row"><span>Como você está agora?</span>${chips(
      'energia',
      [
        ['leve', 'Cansado'],
        ['normal', 'Normal'],
        ['bem', 'Bem disposto'],
      ],
      energia,
    )}</div>${on.length ? `<div class="fc-agora"><span>Foco: <b>${escapar(on.map((f) => f.nome).join(', '))}</b></span><button class="mini" data-f="ir" data-x="meufoco">Trocar</button>${!NO_ANDROID && t.materia ? `<button class="mini" data-f="acalvo" data-x="${t.materia}:${t.topico}">Achar vídeos, áudios e textos</button>` : ''}</div>` : ''}</div>
${versaoNova ? `<div class="row"><span>Saiu a versão ${escapar(versaoNova.versao)} do app.</span><a class="mini" href="${escapar(versaoNova.url)}" target="_blank" rel="noopener noreferrer">Ver e baixar</a><button class="mini" data-f="depoisversao">Agora não</button></div>` : ''}${copiasDoPerfil.precisaLembrar() ? '<div class="row"><span>Seus estudos estão só neste navegador.</span><button class="mini" data-f="copia">Guardar uma cópia</button><button class="mini" data-f="depoiscopia">Agora não</button></div>' : ''}<section class="now"><div>${aberta || cartao}</div>${LUMINARIA}</section>
<div class="two"><section><h2>Plano de hoje</h2><div>${feito ? linhaDeLista('Já estudado', 'Blocos e revisões de hoje', horasMinutos(feito)) : ''}${sem[0].blocos.map((b) => linhaDeLista(escapar(b.nome), b.revisar ? 'Cartões e erros que venceram' : escapar(materiaPorId(b.materia).nome), b.min + ' min')).join('') || (feito ? '' : '<p>Sem blocos para hoje.</p>')}</div>${w.meta ? `<div class="meta"><small>Nesta semana: ${horasMinutos(w.feito)} de ${horasMinutos(w.meta)}</small>${barra(w.pct)}</div>` : ''}</section><section><h2>Prazos</h2><div>${pz || '<p>Coloque provas e prazos em Objetivos.</p>'}</div></section></div>
<section class="stackd"><h2>Seus próximos 7 dias</h2><div class="week">${sem.map((x, i) => `<div class="day ${i ? '' : 'on'}"><small>${DIAS_CURTOS[nucleo.diaSemana(x.dia)]} ${+x.dia.slice(8)}${i ? '' : ', hoje'}</small><b>${x.nome}</b><span>${x.min ? `${horasMinutos(x.min)}${x.hora ? ', ' + x.hora : ''}` : 'Descanso'}</span>${[...new Set(x.blocos.map((b) => (b.revisar ? 'Revisão' : materiaPorId(b.materia).nome)))].map((n) => `<small>${escapar(n)}</small>`).join('')}</div>`).join('')}</div><small>Se um dia não der certo, o plano se refaz sozinho. Nada fica acumulado.</small></section>`;
  },
  foco() {
    const m = materiaPorId(bloco.materia);
    const tp = m?.topicos?.find((t) => t.id === bloco.topico);
    const g = telasDeAula.guiaDe(bloco.topico);
    const dicas = [
      ...perfil.jeito.map((j) => DICA_DO_JEITO[j]),
      ...(perfil.trava || []).map((j) => DICA_DA_TRAVA[j]),
    ].filter(Boolean);
    const cx = bloco.fim
      ? `<h1>${decorrido() >= bloco.dur ? 'Tempo completo!' : 'Boa, isso já conta.'}</h1><p>Foram ${Math.max(1, Math.round(decorrido() / 60))} min. ${tp?.feito ? 'Você relembrou este assunto.' : m?.tipo === 'aulas' ? 'Terminou esta aula?' : 'Já dá para passar ao próximo assunto?'}</p><div class="row">${tp?.feito ? '<button class="go" data-f="registrar">Salvar</button>' : '<button class="go" data-f="registrar" data-x="1">Sim, terminei</button><button class="alt" data-f="registrar">Ainda falta</button>'}<button class="alt" data-f="descartar">Não contar</button></div>`
      : `<p>${escapar(m?.nome)}</p><h2>${escapar(bloco.nome)}</h2><div class="anel"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/><circle id="anel" cx="60" cy="60" r="56" pathLength="100" stroke-dashoffset="${anel()}"/></svg><div class="t" id="t" role="timer">${relogio()}</div></div><div class="row"><button class="go" data-f="pausa">${bloco.ini ? 'Pausar' : 'Continuar'}</button><button class="alt" data-f="parar">Parar aqui</button>${document.fullscreenEnabled ? `<button class="alt" data-f="cheia">${document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'}</button>` : ''}</div>${telasDeSons.controles()}${arqAula() ? '<button class="alt" data-f="aulafoco">Abrir o material</button>' : ''}<p>Parar antes também conta.</p>`;
    return `<section class="focus lado">${cx}</section><label>Anotação deste assunto<textarea class="papel" rows="4" data-g="nf" placeholder="Escreva com suas palavras. Linha com pergunta :: resposta pode virar cartão.">${escapar(telasDoCentro.notaFoco())}</textarea></label>${g ? guia(g) : dicas.length ? `<section class="stackd"><h2>Como fazer</h2>${dicas.map((x) => `<p>${x}</p>`).join('')}</section>` : ''}`;
  },
  rodada() {
    const x = rodadaAtual.fila[rodadaAtual.i];
    if (!x)
      return `<section class="focus"><h1>${rodadaAtual.fila.length ? 'Pronto!' : 'Nada para treinar aqui'}</h1><p>${rodadaAtual.certos} de ${rodadaAtual.fila.length} na memória. ${rodadaAtual.certos < rodadaAtual.fila.length ? 'O que faltou volta em breve.' : 'Muito bem.'}</p><div class="row"><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button><button class="alt" data-f="ir" data-x="praticar">Ver revisões</button></div></section>`;
    const topo = `<div class="row"><span>${rodadaAtual.i + 1} de ${rodadaAtual.fila.length}</span><button data-f="ir" data-x="praticar">Parar aqui</button></div>${barra((rodadaAtual.i / rodadaAtual.fila.length) * 100)}`;
    if (x.tipo === 'c') {
      const d = (n) => {
        const k = nucleo.depois(perfil, x.id, n).dias;
        return k === 1 ? 'amanhã' : `em ${k} dias`;
      };
      return `${topo}<small>${escapar(x.nome)}</small><button class="card" id="cartao" data-f="virar">${escapar(rodadaAtual.vira ? x.r : x.p)}<small>${rodadaAtual.vira ? escapar(x.p) : 'Pense na resposta e toque para ver'}</small></button>${rodadaAtual.vira ? `<p>Você lembrou?</p><div class="row"><button class="chip" data-f="nota" data-x="0">Não: volta ${d(0)}</button><button class="chip" data-f="nota" data-x="1">Quase: volta ${d(1)}</button><button class="chip" data-f="nota" data-x="2">Sim: volta ${d(2)}</button></div>` : ''}`;
    }
    return `${topo}${x.texto ? `<p class="guia">${escapar(x.texto)}</p>` : ''}<h2 class="perg">${escapar(x.p)}</h2><div class="stackd letras">${rodadaAtual.ordem.map((k) => `<button class="op ${rodadaAtual.resp == null ? '' : k === 0 ? 'ok' : k === rodadaAtual.resp ? 'no' : ''}" data-f="responder" data-x="${k}" ${rodadaAtual.resp == null ? '' : 'disabled'}>${escapar(x.o[k])}</button>`).join('')}</div>${rodadaAtual.resp == null ? '' : `<div class="stackd" role="status"><h3>${rodadaAtual.resp === 0 ? 'Certo!' : 'Ainda não. Foi para o caderno de erros.'}</h3><p>${escapar(x.e)}</p></div><button class="go" id="prox" data-f="seguir">${rodadaAtual.i + 1 < rodadaAtual.fila.length ? 'Próxima' : 'Concluir'}</button>${ruim(x)}`}`;
  },
  fixar: () =>
    `<section class="focus"><h1>Estudo registrado</h1><p>Quer fixar com 3 questões de ${escapar(fixar.nome)}? Leva uns 2 minutos.</p><div class="row"><button class="go" data-f="praticar" data-x="${fixar.id}:3">Fazer 3 questões</button><button class="alt" data-f="ir" data-x="hoje">Agora não</button></div></section>`,
  perfil(aba = 'rotina') {
    const r = perfil.rotina;
    const c = r.ciclo;
    const par = (t, k, x) =>
      `<span>${t}</span><input type="number" aria-label="Minutos, ${t}" data-c="${k}:min" value="${x.min}" ${minutos}><input type="time" aria-label="Hora, ${t}" data-c="${k}:hora" value="${escapar(x.hora)}">`;
    const partes = {
      rotina:
        () => `<section class="stackd"><h2>Rotina</h2>${chips('rotina', ROTINAS, r.livre ? 'livre' : c ? 'plantao' : 'semana')}${r.livre ? `<p>Vale qualquer dia. Cumpriu a semana, o app para de cobrar.</p><div class="fields">${campo('Dias por semana', 'lv:vezes', 'number', r.livre.vezes, 'min="1" max="7"')}${campo('Minutos por dia', 'lv:min', 'number', r.livre.min, minutos)}${campo('Horário', 'lv:hora', 'time', r.livre.hora || '')}</div>` : ''}
${c ? `<div class="fields">${campo('Um dia de plantão', 'c:inicio', 'date', c.inicio)}${campo('A cada quantos dias', 'c:cada', 'number', c.cada, 'min="2" max="14"')}</div><div class="sem"><small></small><small>Minutos</small><small>Horário</small>${par('Plantão', 'cc:util', c.util)}${par('Plantão em dia livre', 'cc:livre', c.livre)}${par('Pós-plantão', 'cc:depois', c.depois)}</div>${c.cada > 2 ? '<h3>Outros dias</h3>' : ''}` : ''}
${!r.livre && (!c || c.cada > 2) ? `<div class="sem"><small></small><small>Minutos</small><small>Horário</small>${[1, 2, 3, 4, 5, 6, 0].map((i) => par(DIAS_DA_SEMANA[i], 's:' + i, r.semana[i])).join('')}</div>` : ''}<label class="top1"><input type="checkbox" data-c="feriados" ${r.feriados ? 'checked' : ''}><span>Feriado nacional conta como dia livre</span></label></section>`,
      estudo: () =>
        `<section class="stackd"><h2>Foco</h2><small>Tamanho do bloco</small>${chips(
          'bloco',
          [10, 15, 25, 40, 50].map((x) => [x, x + ' min']),
          perfil.bloco,
        )}<small>Jeito de aprender</small>${chips('jeito', iguais(Object.keys(DICA_DO_JEITO)), perfil.jeito)}<small>O que mais atrapalha</small>${chips('trava', iguais(Object.keys(DICA_DA_TRAVA)), perfil.trava || [])}</section><section class="stackd"><h2>Aparência</h2>${telasDeConforto.pecas()}</section>`,
      aparelhos: () =>
        `${NO_SITE ? '<section class="stackd"><h2>Onde ficam seus dados</h2><p>Só neste navegador, neste aparelho. Se você limpar os dados do navegador, eles somem: guarde uma cópia de vez em quando.</p><p>Para abrir como aplicativo, use no menu do navegador a opção <b>Instalar</b> ou <b>Adicionar à tela inicial</b>.</p></section>' : `<section class="stackd"><h2>${NO_ANDROID ? 'Computador e celular' : 'Celular'}</h2>${NO_ANDROID ? '<p>Junta os estudos feitos aqui e no computador. Nada se perde.</p><button class="go" data-f="ir" data-x="juntar">Juntar com o computador</button>' : conexaoDoCelular ? `<p>No celular, toque em <b>Trazer do computador</b> ou <b>Juntar com o computador</b> e digite:</p><p>Endereço</p><p class="codigo">${conexaoDoCelular.enderecos.map(escapar).join(' ou ') || 'Sem rede: ligue o Wi-Fi'}</p><p>Código</p><p class="codigo">${escapar(conexaoDoCelular.codigo)}</p><small>Vale por 10 minutos, e só na sua rede.</small><div><button class="alt" data-f="desligarcel">Já terminei</button></div>` : '<p>Leva este perfil para o celular e junta o que você estudou nos dois.</p><button class="go" data-f="ligarcel">Conectar celular</button>'}${NO_ANDROID ? `<label class="top1"><input type="checkbox" data-c="lembrete" ${perfil.ajustes.lembrete === false ? '' : 'checked'}><span>Avisar na hora de estudar</span></label>` : ''}</section>`}<section class="stackd"><h2>Cópia de segurança</h2><p>Guarda tudo deste perfil em um arquivo. Para usar, escolha o arquivo na tela "Quem vai estudar?".</p><div><button class="alt" data-f="copia">Guardar uma cópia</button></div></section>${NO_ANDROID ? '' : '<section class="stackd"><h2>Usar em dois aparelhos</h2><ol><li>No primeiro aparelho, toque em <b>Guardar uma cópia</b> e mande o arquivo para o outro.</li><li>No outro, abra o app e escolha o arquivo em "Quem vai estudar?".</li><li>Depois, para juntar o que estudou nos dois, traga a cópia mais nova aqui embaixo.</li></ol><label>Juntar com uma cópia<input type="file" id="juntarcopia" accept=".json,.txt,application/json,text/plain"></label></section>'}`,
      conta: () =>
        `<section class="stackd"><h2>Este perfil</h2><div class="fields">${campo('Nome', 'nome', 'text', perfil.nome, 'maxlength="60"')}<label>${perfil.temSenha ? 'Nova senha' : 'Criar senha'}<input type="password" id="s-nova" autocomplete="new-password"></label><button class="alt" data-f="senha">Salvar senha</button>${perfil.temSenha ? '<button data-f="semsenha">Tirar senha</button>' : ''}</div><small>A senha evita que outra pessoa abra seu perfil no app. Ela não embaralha o arquivo no computador, e não há como recuperá-la.</small><div class="row"><button class="go" data-f="sair">Trocar de perfil</button><button class="perigo" data-f="apagarperfil">${certeza === 'perfil' ? 'Toque de novo para apagar' : 'Apagar perfil'}</button></div></section>`,
    };
    return `<h1>${escapar(perfil.nome)}</h1><div class="abas" role="group" aria-label="Partes do perfil">${[
      ['rotina', 'Rotina'],
      ['estudo', 'Foco e aparência'],
      ['aparelhos', NO_SITE ? 'Dados e cópia' : 'Celular e cópia'],
      ['conta', 'Conta'],
    ]
      .map(
        ([k, x]) => `<button data-f="ir" data-x="perfil:${k}" ${k === aba ? 'aria-current="true"' : ''}>${x}</button>`,
      )
      .join('')}</div>${(partes[aba] || partes.rotina)()}`;
  },
};

// Redesenhar troca os botões por outros iguais. Sem isto, quem usa o teclado voltaria ao começo da página a cada toque.
const focoAtual = () => {
  const e = document.activeElement;
  const dentro = e?.closest?.('#nav') ? '#nav' : e?.closest?.('#m') ? '#m' : '';
  return dentro && e.dataset.f ? { dentro, f: e.dataset.f, x: e.dataset.x, tela: document.body.dataset.tela } : null;
};
function devolverFoco(antes) {
  if (!antes) return;
  const igual = [...document.querySelectorAll(`${antes.dentro} [data-f="${antes.f}"]`)].find(
    (b) => b.dataset.x === antes.x && !b.disabled,
  );
  if (igual) return igual.focus({ preventScroll: true });
  // A tela mudou: o foco vai para o título dela, e o leitor de tela diz onde a pessoa está.
  if (antes.tela === tela) return;
  const titulo = $('#m h1') || $('#m h2');
  if (!titulo) return;
  titulo.tabIndex = -1;
  titulo.focus({ preventScroll: true });
}
const nomeDaTela = () => {
  const titulo = perfil && $('#m h1')?.textContent.trim();
  return titulo ? `${titulo.slice(0, 60)} · App de estudos` : 'App de estudos';
};
function desenhar() {
  const antes = focoAtual();
  const nav = $('#nav');
  const fora = !perfil;
  nav.classList.toggle('fora', fora);
  if (!fora) nav.innerHTML = menu({ tela, emFoco: !!bloco, comLaboratorio: telasDeFoco.menuLab() });
  $('#m').innerHTML = telas[tela](...argumentos);
  document.body.dataset.tela = tela;
  document.title = nomeDaTela();
  devolverFoco(antes);
  telasDeSons.acertar();
  telasDeOuvir.depois(tela);
  telasDeAula.depois(tela, argumentos);
  telasDoLaboratorio.depois(tela, argumentos);
  telasDeProvas.depois(tela, argumentos);
  telasDeMaterial.depois(tela);
  if (tela === 'aula') montarAula();
  telasDeNoticias.depois(tela);
  if (!SEM_SERVIDOR && (tela === 'biblioteca' || tela === 'buscar') && perfil.biblioteca && !biblioteca) carregarBib();
}
// Liga as telas de centro.js a este arquivo.
const contexto = {
  get perfil() {
    return perfil;
  },
  set perfil(novoPerfil) {
    perfil = novoPerfil;
  },
  entrar: (resposta) => entrar(resposta),
  termosDoFoco: () => telasDeFoco.termos(),
  get tela() {
    return tela;
  },
  get bloco() {
    return bloco;
  },
  get biblioteca() {
    return biblioteca;
  },
  get certeza() {
    return certeza;
  },
  set certeza(x) {
    certeza = x;
  },
  base: () => bancoDeQuestoes(),
  novasNoticias: () => {
    telasDeNoticias.limpar();
  },
  get novo() {
    return novo;
  },
  temPc: !SEM_SERVIDOR,
  temRede: !NO_ANDROID,
  paraRever: () => nucleo.devidos(perfil, nucleo.iso(), bancoDeQuestoes()).length,
  comLaboratorio: () => telasDeFoco.menuLab(),
  hoje: () => nucleo.iso(),
  abertos,
  escapar,
  dataBr,
  horasMinutos,
  chips,
  linhaDeLista,
  barra,
  campo,
  novoId,
  irPara,
  avisar,
  salvar,
  desenhar,
  trilhas: TRILHAS,
  guia,
  diasCurtos: DIAS_CURTOS,
  mudou: () => mudou(),
  tirar: (x) => tirar(x),
  ruim: (q) => ruim(q),
  focar: (a, b) => focar(a, b),
  rodada: (a, b) => rodada(a, b),
  porTrilha: (t, p) => porTrilha(t, p),
  rico,
  api: (...x) => api(...x),
  carregarBib: () => carregarBib(),
  achar: (p) => achar(p),
  abrirAula: (...x) => abrirAula(...x),
  get lembra() {
    return lembra;
  },
  set lembra(x) {
    lembra = x;
  },
  perguntasDaPos: PERGUNTAS_DA_POS,
  perguntasDeProva: PERGUNTAS_DE_PROVA,
  aulaAberta: () => aulaNoLeitor?.a,
  pastaAberta: () => biblioteca?.cursos?.[aulaNoLeitor?.c]?.nome,
  comecarSim: (...x) => telasDoCentro.comecarSim(...x),
  avancar: () => acoes.avancar(),
  guiar: (x) => acoes.guiar(x),
};
const telasDeAula = guiada(contexto);
contexto.telasDeAula = telasDeAula;
const telasDoCentro = centro(contexto);
const telasDoLaboratorio = laboratorio(contexto);
const telasDeProvas = provas(contexto);
const telasDeFoco = meuFoco(contexto);
const telasDeMaterial = achador(contexto);
const telasDeMontagem = montador(contexto);
const telasDeNoticias = leitorDeNoticias(contexto);
const copiasDoPerfil = copias(contexto);
const telasDeConforto = conforto(contexto);
const telasDeAtalhos = atalhos(contexto);
const telasDeOuvir = ouvir(contexto);
const telasDeSons = sons(contexto);
contexto.ouvir = telasDeOuvir;
contexto.telasDeMaterial = telasDeMaterial;
contexto.telasDeMontagem = telasDeMontagem;
// Cada módulo devolve { telas, acoes }. Os nomes não podem se repetir entre eles.
const MODULOS = [
  telasDoCentro,
  telasDeAula,
  telasDoLaboratorio,
  telasDeProvas,
  telasDeFoco,
  telasDeMaterial,
  telasDeMontagem,
  telasDeNoticias,
  copiasDoPerfil,
  telasDeConforto,
  telasDeAtalhos,
  telasDeOuvir,
  telasDeSons,
];
Object.assign(telas, ...MODULOS.map((modulo) => modulo.telas));
const porTrilha = (t, plano) => {
  const n = daTrilha(t, plano);
  perfil.tirados = perfil.tirados.filter((i) => !n.topicos.some((x) => x.id === i));
  perfil.materias.push(n);
};
const mudou = () => {
  perfil.config = Date.now();
  salvar();
  desenhar();
};
const tirar = (x) => perfil.tirados.push(x);
// Só questões que o app montou ou a pessoa trouxe podem sair por aqui.
const ruim = (q) =>
  perfil.questoes.some((x) => x.id === q.id)
    ? `<button class="lk" data-f="questaoruim" data-x="${q.id}">Questão ruim, tirar</button>`
    : '';
const linhas = (q) =>
  $(q)
    .value.split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((nome) => ({ id: novoId(), nome: nome.slice(0, 160) }));
function focar(t, min) {
  if (bloco) {
    irPara('foco');
    return avisar('Já existe um bloco em andamento.');
  }
  bloco = {
    materia: t.materia,
    topico: t.topico,
    nome: t.nome,
    dur: min * 60,
    acum: 0,
    ini: Date.now(),
    dia: nucleo.iso(),
  };
  guardarFoco();
  irPara('foco');
}
const tocar = () => {
  try {
    const c = new AudioContext();
    [0, 0.35].forEach((t) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = 660;
      g.gain.setValueAtTime(0.15, c.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.3);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + 0.3);
    });
  } catch {
    // navegador sem som: o aviso na tela basta
  }
};
const encerrar = () => {
  bloco.acum = decorrido();
  bloco.ini = null;
  bloco.fim = true;
  guardarFoco();
  if (document.fullscreenElement) document.exitFullscreen();
  irPara('foco');
};

// ---------- Biblioteca ----------
const enderecoDoMaterial = (p) => `/material/${biblioteca.bilhete}/${p.split('/').map(encodeURIComponent).join('/')}`;
const achar = (p) => {
  for (const [c, k] of (biblioteca?.cursos || []).entries()) {
    const i = k.aulas.findIndex((a) => a.arqs.some((x) => x.p === p));
    if (i >= 0) return { c, i, a: k.aulas[i] };
  }
  return null;
};
async function carregarBib() {
  try {
    biblioteca = await api('GET', `perfil/${perfil.id}/biblioteca`);
  } catch (e) {
    biblioteca = { erro: e.message, cursos: [] };
  }
  if (tela === 'biblioteca') desenhar();
  if (tela === 'buscar') $('#achados').innerHTML = telasDoCentro.achados();
}
function arqAula() {
  const m = bloco && materiaPorId(bloco.materia);
  return !SEM_SERVIDOR && m?.pasta && perfil.biblioteca ? m.pasta : null;
}
function marcar(p, x) {
  perfil.onde[p] = { ...perfil.onde[p], ...x, em: Date.now() };
  clearTimeout(marcar.t);
  marcar.t = setTimeout(salvar, 1500);
}
function montarAula() {
  document.querySelectorAll('audio').forEach((s) => {
    const p = s.dataset.p;
    const o = perfil.onde[p];
    s.onloadedmetadata = () => {
      if (o?.s && o.s < s.duration - 10) s.currentTime = o.s;
      s.playbackRate = perfil.ajustes.veloz || 1;
    };
    let u = 0;
    s.ontimeupdate = () => {
      if (Math.abs(s.currentTime - u) > 10) {
        u = s.currentTime;
        marcar(p, { s: Math.floor(u) });
      }
    };
    s.onpause = () => marcar(p, { s: Math.floor(s.currentTime) });
    s.onplay = () => document.querySelectorAll('audio').forEach((x) => x !== s && x.pause());
    s.onerror = () => avisar('Não consegui tocar este áudio.');
  });
  const x = aulaNoLeitor.a.arqs.filter((y) => y.t === 'pdf')[aulaNoLeitor.pdf];
  if (x)
    abrirPdf($('#pdf'), enderecoDoMaterial(x.p), {
      pagina: perfil.onde[x.p]?.pg,
      zoom: perfil.onde[x.p]?.z,
      aoMudar: (k) => marcar(x.p, k),
    }).catch((e) => {
      console.error(e);
      if ($('#pdf')) $('#pdf').textContent = 'Não consegui abrir este PDF.';
    });
}
function sairAula() {
  document.querySelectorAll('audio').forEach((s) => {
    if (!s.paused) marcar(s.dataset.p, { s: Math.floor(s.currentTime) });
    s.onpause = null;
    s.pause();
  });
  fecharPdf();
}
const abrirAula = (c, i, arq) => {
  const a = biblioteca.cursos[c].aulas[i];
  const ps = a.arqs.filter((x) => x.t === 'pdf');
  const j = ps.findIndex((x) => (arq ? x.p === arq : perfil.onde[x.p]));
  irPara('espera');
  aulaNoLeitor = { c, i, a, pdf: Math.max(0, j) };
  irPara('aula');
};
telas.espera = () => '';
// ---------- Cópia e celular ----------
async function juntarComPc() {
  const end = $('#j-end')
    .value.trim()
    .replace(/^https?:\/\//, '');
  const cod = $('#j-cod').value;
  if (!/^[\d.]+(:\d+)?$/.test(end) || cod.replace(/[^a-z0-9]/gi, '').length !== 10)
    return avisar('Confira o endereço e o código.');
  avisar('Juntando…');
  const corpo = JSON.stringify(await cifrar(cod, { perfil }));
  const r = JSON.parse(await pedirRede('POST', `http://${end.includes(':') ? end : end + ':8096'}/juntar`, corpo));
  if (r.erro) return avisar(r.erro === 'rede' ? 'Não achei o computador. Os dois estão no mesmo Wi-Fi?' : r.erro);
  const doComputador = (await decifrar(cod, JSON.parse(r.corpo))).perfil;
  localStorage.setItem('pc', end);
  delete doComputador.temSenha;
  if (perfil) {
    perfil = { ...nucleo.completar(doComputador), versao: perfil.versao, temSenha: perfil.temSenha };
    await salvar();
    lembrar();
    aparencia();
    irPara('perfil:aparelhos');
  } else {
    if (lista.some((x) => x.id === doComputador.id))
      return avisar('Este perfil já está no celular. Entre nele e use Juntar.');
    entrar(await api('POST', 'perfis', { ...doComputador, manterId: true }));
  }
  avisar('Pronto: tudo junto.');
}
window.voltar = () => {
  if (!perfil ? tela !== 'entrada' : tela !== 'hoje') {
    irPara(!perfil ? 'entrada' : tela === 'foco' || !TELA_ACIMA[tela] ? 'hoje' : TELA_ACIMA[tela]);
    return true;
  }
  return false;
};

// Rodada de revisão ou de questões. O tempo conta no dia, com no máximo 1 min por item.
function rodada(fila, rev) {
  if (bloco?.ini) return avisar('Pause ou termine o bloco de foco antes.');
  rodadaAtual = { fila, rev, i: 0, certos: 0, seg: 0 };
  preparar();
  irPara('rodada');
}
function preparar() {
  rodadaAtual.vira = false;
  rodadaAtual.resp = null;
  rodadaAtual.desde = Date.now();
  rodadaAtual.ordem = (rodadaAtual.fila[rodadaAtual.i]?.o || [])
    .map((_, i) => i)
    .map((i) => [Math.random(), i])
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1]);
}
const contar = (ok) => {
  rodadaAtual.seg += Math.min(60, (Date.now() - rodadaAtual.desde) / 1000);
  rodadaAtual.feitos = (rodadaAtual.feitos || 0) + 1;
  if (ok) rodadaAtual.certos++;
};
function fecharRodada() {
  const r = rodadaAtual;
  rodadaAtual = null;
  if (r.feitos && perfil) {
    nucleo.registrar(perfil, { materia: 'revisao', topico: '', min: r.seg / 60, dia: nucleo.iso() });
    salvar();
  }
}

const acoes = {
  ...Object.assign({}, ...MODULOS.map((modulo) => modulo.acoes)),
  iaaula: async () => {
    const m = perfil.materias.find((x) => x.pasta === biblioteca.cursos[aulaNoLeitor.c].nome);
    const a = aulaNoLeitor.a;
    avisar('Lendo o PDF…');
    const x = await textoPdf();
    if (x.length < 100) avisar('Este PDF é só imagem. Cole o texto se tiver.');
    telasDoCentro.material(m.id, `${m.nome}: ${a.nome}`, x.length < 100 ? '' : x);
  },
  pasta: async (x) => {
    pastaAberta = await api('GET', `perfil/${perfil.id}/pastas?p=${encodeURIComponent(x)}`);
    desenhar();
    scrollTo(0, 0);
  },
  subpasta: (x) =>
    acoes.pasta(pastaAberta.pasta.replace(/[\\/]$/, '') + (pastaAberta.pasta.includes('\\') ? '\\' : '/') + x),
  fecharpasta: () => {
    pastaAberta = null;
    desenhar();
  },
  usarpasta: () => {
    perfil.biblioteca = pastaAberta.pasta;
    pastaAberta = null;
    biblioteca = null;
    mudou();
  },
  ligar: (x) => {
    const [c, i] = x.split(':');
    const k = biblioteca.cursos[+c];
    let m = materiaPorId(i);
    if (!m)
      perfil.materias.push(
        (m = { id: novoId(), nome: k.nome, grupo: 'Cursos', tipo: 'aulas', ativa: true, peso: 1, feitas: 0 }),
      );
    m.pasta = k.nome;
    m.nomes = k.aulas.map((a) => a.nome);
    m.total = m.nomes.length;
    m.feitas = Math.min(m.feitas, m.total);
    m.em = Date.now();
    mudou();
    avisar('Ligada. Use "Parei aqui" para marcar até onde você já viu.');
  },
  parei: (x) => {
    const [a, n] = x.split(':');
    const m = materiaPorId(a);
    m.feitas = +n;
    m.em = Date.now();
    mudou();
    avisar(+n === 1 ? 'Marcada 1 aula como feita.' : `Marcadas ${n} aulas como feitas.`);
  },
  aula: (x) => {
    const [c, i] = x.split(':').map(Number);
    abrirAula(c, i);
  },
  aulafoco: async () => {
    if (!biblioteca || biblioteca.erro) await carregarBib();
    const c = biblioteca.cursos.findIndex((k) => k.nome === materiaPorId(bloco.materia).pasta);
    const i = +bloco.topico - 1;
    if (c < 0 || !biblioteca.cursos[c].aulas[i]) return avisar('Não achei o material desta aula.');
    abrirAula(c, i);
  },
  focaraula: (x) => {
    const t = { materia: x, topico: String(aulaNoLeitor.i + 1), nome: aulaNoLeitor.a.nome };
    bloco = { ...t, dur: perfil.bloco * 60, acum: 0, ini: Date.now(), dia: nucleo.iso() };
    guardarFoco();
    $('[data-f=focaraula]').outerHTML =
      `<span class="tempo" id="t">${relogio()}</span><button class="go" data-f="parar">Terminar bloco</button>`;
  },
  voltar15: (x) => {
    const s = $('#som' + x);
    s.currentTime = Math.max(0, s.currentTime - 15);
  },
  veloz: (x, b) => {
    const [i, v] = x.split(':');
    perfil.ajustes.veloz = +v;
    $('#som' + i).playbackRate = +v;
    b.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
    salvar();
  },
  qualpdf: (x) => {
    aulaNoLeitor.pdf = +x;
    sairAula();
    desenhar();
  },
  questaoruim: (x) => {
    perfil.questoes = perfil.questoes.filter((q) => q.id !== x);
    tirar(x);
    delete perfil.erros[x];
    delete perfil.revisao[x];
    perfil.config = Date.now();
    salvar();
    avisar('Questão tirada.');
    (tela === 'sessao' ? acoes.gprox : acoes.seguir)();
  },
  ligarcel: async () => {
    conexaoDoCelular = await api('POST', `perfil/${perfil.id}/celular`, {});
    desenhar();
  },
  desligarcel: async () => {
    await api('DELETE', `perfil/${perfil.id}/celular`);
    conexaoDoCelular = null;
    perfil = nucleo.completar(await api('GET', 'perfil/' + perfil.id));
    desenhar();
  },
  juntarok: juntarComPc,
  revisar: (n) => {
    const h = nucleo.iso();
    rodada(nucleo.devidos(perfil, h, bancoDeQuestoes()).slice(0, +n), true);
  },
  praticar: (x) => {
    const [t, n] = x.split(':');
    rodada(nucleo.escolher(perfil, bancoDeQuestoes(), t.split(','), +n || 5), false);
  },
  virar: () => {
    rodadaAtual.vira = !rodadaAtual.vira;
    desenhar();
  },
  nota: (x) => {
    nucleo.responderCartao(perfil, rodadaAtual.fila[rodadaAtual.i].id, +x, nucleo.iso());
    contar(+x > 0);
    rodadaAtual.i++;
    preparar();
    salvar();
    desenhar();
    $('#cartao')?.focus();
  },
  responder: (x) => {
    if (rodadaAtual.resp != null) return;
    rodadaAtual.resp = +x;
    nucleo.responderQuestao(perfil, rodadaAtual.fila[rodadaAtual.i].id, +x === 0, nucleo.iso(), rodadaAtual.rev);
    contar(+x === 0);
    salvar();
    desenhar();
    $('#prox').focus();
  },
  seguir: () => {
    rodadaAtual.i++;
    preparar();
    desenhar();
    scrollTo(0, 0);
  },
  tirarcartao: (x) => {
    if (certeza !== x) {
      certeza = x;
      return desenhar();
    }
    certeza = '';
    perfil.cartoes = perfil.cartoes.filter((c) => c.id !== x);
    tirar(x);
    delete perfil.revisao[x];
    mudou();
  },
  depoisversao: () => {
    localStorage.setItem('pular', versaoNova.versao);
    versaoNova = null;
    desenhar();
  },
  ajuda: async () => {
    if (tela === 'aula') sairAula();
    if (rodadaAtual) fecharRodada();
    await salvar();
    location.href = 'manual.html';
  },
  ir: irPara,
  buscartudo: (x) => {
    telasDoCentro.procurarPor(x);
    irPara('buscar');
  },
  cheia: async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    desenhar();
  },
  energia: (x) => {
    energia = x;
    desenhar();
  },
  sair,
  entrar: async (x) => {
    const p = lista.find((y) => y.id === x);
    if (p.temSenha) {
      pedir = p;
      desenhar();
      $('#senha').focus();
    } else entrar(await api('POST', 'entrar', { id: x }));
  },
  senhaok: async () => entrar(await api('POST', 'entrar', { id: pedir.id, senha: $('#senha').value })),
  voltarlista: () => {
    pedir = null;
    desenhar();
  },
  novo: () => {
    novo = {
      nome: '',
      obj: [],
      tipo: 'semana',
      dias: ['1', '2', '3', '4', '5'],
      min: 30,
      hora: '19:00',
      inicio: '',
      cada: 2,
      pmin: 15,
      bloco: 25,
      jeito: [],
      trava: [],
      vezes: 3,
      foc: [],
      tri: [],
      outras: '',
    };
    passo = 0;
    irPara('novo');
    $('#n-nome').focus();
  },
  avancar: async () => {
    const s = PASSOS();
    const ok = s[passo][2]?.() ?? true;
    if (typeof ok === 'string' && s[passo][2] && (passo || !novo.nome.trim())) return avisar(ok);
    if (passo < s.length - 1) {
      passo++;
      irPara('novo');
    } else {
      entrar(await api('POST', 'perfis', montar()));
      copiasDoPerfil.pedirPermanencia();
    }
  },
  recuar: () => {
    if (passo) {
      passo--;
      irPara('novo');
    } else {
      novo = null;
      irPara('entrada');
    }
  },
  aulaja: async (x) => {
    focar(nucleo.agora(perfil, nucleo.iso(), energia, bancoDeQuestoes()), +x);
    if (bloco) await acoes.aulafoco();
  },
  focar: (x) => focar(nucleo.agora(perfil, nucleo.iso(), energia, bancoDeQuestoes()), +x),
  abrirtopico: (x) => {
    if (telasDeAula.temAula(x.split(':')[1])) return telasDeAula.acoes.guiar(x);
    const [a, b] = x.split(':');
    const t = materiaPorId(a).topicos.find((y) => y.id === b);
    focar({ materia: a, topico: b, nome: t.nome }, perfil.bloco);
  },
  pausa: () => {
    if (bloco.ini) {
      bloco.acum = decorrido();
      bloco.ini = null;
    } else bloco.ini = Date.now();
    guardarFoco();
    desenhar();
  },
  parar: encerrar,
  registrar: (x) => {
    const aula = materiaPorId(bloco.materia)?.tipo === 'aulas' ? { ...bloco } : null;
    nucleo.registrar(perfil, {
      materia: bloco.materia,
      topico: bloco.topico,
      min: decorrido() / 60,
      dia: bloco.dia,
      concluiu: !!x,
    });
    const tp = { id: bloco.topico, nome: bloco.nome };
    bloco = null;
    guardarFoco();
    salvar();
    energia = 'normal';
    if (bancoDeQuestoes().questoes.some((q) => q.topico === tp.id)) {
      fixar = tp;
      return irPara('fixar');
    }
    if (aula) {
      lembra = aula;
      return irPara('recordar');
    }
    irPara('hoje');
    avisar('Estudo registrado.');
  },
  descartar: () => {
    bloco = null;
    guardarFoco();
    irPara('hoje');
  },
  trilha: (x) => {
    const [a, p] = x.split(':');
    porTrilha(
      TRILHAS.find((y) => y.id === a),
      p,
    );
    mudou();
    avisar('Matéria adicionada.');
  },
  maismateria: (pl) => {
    const nome = $('#nm-nome').value.trim();
    const tot = Math.floor(+$('#nm-tot').value);
    const tp = linhas('#nm-ass');
    if (!nome) return avisar('Escreva o nome da matéria.');
    if (!tp.length && !(tot > 0)) return avisar('Coloque os assuntos ou o total de aulas.');
    perfil.materias.push({
      id: novoId(),
      nome,
      grupo: 'Minhas matérias',
      ativa: true,
      peso: 1,
      ...(pl && { plano: pl }),
      ...(tp.length ? { tipo: 'topicos', topicos: tp } : { tipo: 'aulas', total: tot, feitas: 0 }),
    });
    mudou();
    irPara('materia:' + perfil.materias.at(-1).id);
  },
  maistopicos: (x) => {
    materiaPorId(x).topicos.push(...linhas('#na-' + x));
    mudou();
  },
  tirartopico: (x) => {
    if (certeza !== x) {
      certeza = x;
      return desenhar();
    }
    certeza = '';
    const [a, b] = x.split(':');
    const m = materiaPorId(a);
    m.topicos = m.topicos.filter((t) => t.id !== b);
    tirar(b);
    delete perfil.aulas[b];
    mudou();
    irPara('materia:' + a);
  },
  pausar: (x) => {
    materiaPorId(x).ativa = !materiaPorId(x).ativa;
    mudou();
  },
  apagarmateria: (x) => {
    if (certeza !== x) {
      certeza = x;
      return desenhar();
    }
    if (bloco?.materia === x) {
      bloco = null;
      guardarFoco();
    }
    perfil.materias = perfil.materias.filter((m) => m.id !== x);
    tirar(x);
    certeza = '';
    perfil.config = Date.now();
    salvar();
    irPara('materias');
  },
  ndias: (x) => {
    novo.dias = [...x];
    desenhar();
  },
  trava: (x) => {
    perfil.trava = alterna(perfil.trava || [], x);
    mudou();
  },
  rotina: (x) => {
    if (x === 'livre') perfil.rotina.livre ||= { vezes: 3, min: 30, hora: '' };
    else delete perfil.rotina.livre;
    const v = { min: 15, hora: '' };
    perfil.rotina.ciclo =
      x === 'plantao'
        ? perfil.rotina.ciclo || {
            inicio: nucleo.iso(),
            cada: 2,
            util: v,
            livre: { min: 30, hora: '' },
            depois: { min: 0, hora: '' },
          }
        : null;
    mudou();
  },
  bloco: (x) => {
    perfil.bloco = +x;
    mudou();
  },
  jeito: (x) => {
    perfil.jeito = alterna(perfil.jeito, x);
    mudou();
  },
  maisdata: () => {
    const nome = $('#d-nome').value.trim();
    const data = $('#d-data').value;
    if (!nome || !nucleo.dataValida(data)) return avisar('Preencha o nome e a data.');
    perfil.datas.push({ id: novoId(), nome, data });
    mudou();
  },
  tirardata: (x) => {
    perfil.datas = perfil.datas.filter((d) => d.id !== x);
    tirar(x);
    mudou();
  },
  senha: async () => {
    const nova = $('#s-nova').value;
    if (nova.length < 4) return avisar('Use pelo menos 4 caracteres.');
    const r = await api('PUT', `perfil/${perfil.id}/senha`, { nova });
    perfil.versao = r.versao;
    perfil.temSenha = true;
    desenhar();
    avisar('Senha salva.');
  },
  semsenha: async () => {
    const r = await api('PUT', `perfil/${perfil.id}/senha`, {});
    perfil.versao = r.versao;
    perfil.temSenha = false;
    desenhar();
    avisar('Senha retirada.');
  },
  apagarperfil: async () => {
    if (certeza !== 'perfil') {
      certeza = 'perfil';
      return desenhar();
    }
    await api('DELETE', 'perfil/' + perfil.id);
    bloco = null;
    guardarFoco();
    await sair();
    avisar('Perfil enviado para a lixeira do app.');
  },
};
// Ação ou tela com nome repetido entre os arquivos some sem aviso: o teste visual confere esta lista.
document.documentElement.dataset.repetidas = MODULOS.flatMap((modulo) => [
  ...Object.keys(modulo.acoes).filter((k) => acoes[k] !== modulo.acoes[k]),
  ...Object.keys(modulo.telas).filter((k) => telas[k] !== modulo.telas[k]),
]).join();
document.addEventListener('click', async (ev) => {
  const s = ev.target.closest('summary');
  if (s?.parentElement.dataset.id) {
    const i = s.parentElement.dataset.id;
    abertos.has(i) ? abertos.delete(i) : abertos.add(i);
  }
  const b = ev.target.closest('[data-f]');
  if (!b) return;
  const [f, k] = b.dataset.f.split(':');
  const x = b.dataset.x;
  try {
    if (f === 'nm') {
      novo[k] = alterna(novo[k], x);
      desenhar();
    } else if (f === 'n1') {
      novo[k] = x;
      desenhar();
    } else if (f === 'peso') {
      materiaPorId(k).peso = +x;
      mudou();
    } else if (f === 'comp') telasDoCentro.comp(k, x);
    else await acoes[f](x, b);
  } catch (e) {
    avisar(e.message);
  }
});
document.addEventListener('input', (ev) => {
  const k = ev.target.dataset.n;
  if (k) novo[k] = ev.target.value;
  if (k === 'outras') $('#n-fim').innerHTML = fimNovo();
  if ('volume' in ev.target.dataset) telasDeSons.volume(ev.target.value);
  if (ev.target.dataset.g) telasDoCentro.digitar(ev.target);
});
document.addEventListener('keydown', (ev) => {
  if (perfil && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
    ev.preventDefault();
    return acoes.irfazer();
  }
  const escrevendo = /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName);
  const comTecla = ev.ctrlKey || ev.metaKey || ev.altKey;
  if (document.querySelector('dialog[open]') || comTecla) return;
  if (perfil && ev.key === '?' && !escrevendo) return acoes.verteclas();
  if (perfil && ev.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|AUDIO/.test(ev.target.tagName)) {
    const b = tela === 'foco' && !bloco?.fim ? $('[data-f=pausa]') : $('#m .card');
    if (b) {
      ev.preventDefault();
      return b.click();
    }
  }
  // No cartão virado, 1, 2 e 3 dizem se lembrou.
  const lembrou =
    /^[123]$/.test(ev.key) && !escrevendo && $(`#m :is([data-f=nota],[data-f=gnota])[data-x="${ev.key - 1}"]`);
  if (lembrou) return lembrou.click();
  if (
    (perfil &&
      ['sessao', 'rodada', 'prova', 'recordar'].includes(tela) &&
      !/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(ev.target.tagName)) ||
    (perfil &&
      ['sessao', 'rodada', 'prova', 'recordar'].includes(tela) &&
      /^[1-5]$/.test(ev.key) &&
      ev.target.tagName !== 'TEXTAREA')
  ) {
    const n = +ev.key;
    const b = n ? document.querySelectorAll('.op')[n - 1] : ev.key === 'Enter' ? $('.go') : null;
    if (b && !b.disabled) {
      ev.preventDefault();
      b.click();
      return;
    }
  }
  if (tela === 'aula' && !/INPUT|TEXTAREA|AUDIO/.test(ev.target.tagName) && /^Arrow(Left|Right)$/.test(ev.key))
    $('#pdf').mover?.(ev.key === 'ArrowRight' ? 1 : -1);
  if (ev.key === 'Enter' && (ev.target.id === 'senha' || ev.target.id === 'n-nome')) $('.go').click();
});
document.addEventListener('change', (ev) => {
  const e = ev.target;
  if (e.id === 'trazer') return copiasDoPerfil.trazer(e.files[0]);
  if (e.id === 'juntarcopia') return e.files[0] && copiasDoPerfil.juntar(e.files[0]);
  if (!e.dataset.c) return;
  const focado = document.activeElement?.dataset?.c;
  const volta = () => focado && document.querySelector(`[data-c="${CSS.escape(focado)}"]`)?.focus();
  if (telasDoCentro.mudar(e)) return volta();
  const [a, b, c] = e.dataset.c.split(':');
  const v = e.value;
  const num = (mi, ma) => Math.min(ma, Math.max(mi, Math.round(+v) || 0));
  const slot = (o, k) => {
    o[k] = k === 'min' ? num(0, 600) : v;
  };
  if (a === 't') {
    const t = materiaPorId(b).topicos.find((x) => x.id === c);
    if (e.checked) t.feito = nucleo.iso();
    else {
      delete t.feito;
      delete t.visto;
    }
    t.em = Date.now();
  } else if (a === 'm') {
    const m = materiaPorId(b);
    if (c === 'total') {
      m.total = num(1, 5000);
      m.feitas = Math.min(m.feitas, m.total);
      m.em = Date.now();
    } else if (c === 'feitas') {
      m.feitas = num(0, m.total);
      m.em = Date.now();
    } else if (c === 'prazo') m.prazo = v;
    else if (v.trim()) m.nome = v.trim();
  } else if (a === 'c') {
    if (b === 'cada') perfil.rotina.ciclo.cada = num(2, 14);
    else if (nucleo.dataValida(v)) perfil.rotina.ciclo.inicio = v;
  } else if (a === 'lv') perfil.rotina.livre[b] = b === 'hora' ? v : b === 'vezes' ? num(1, 7) : num(5, 600);
  else if (a === 'cc') slot(perfil.rotina.ciclo[b], c);
  else if (a === 's') slot(perfil.rotina.semana[+b], c);
  else if (a === 'nota') {
    if (perfil.erros[b]) {
      perfil.erros[b].nota = v.trim();
      perfil.erros[b].em = Date.now();
    }
  } else if (a === 'lembrete') perfil.ajustes.lembrete = e.checked;
  else if (a === 'termos') telasDeNoticias.mudarTermos(v);
  else if (a === 'feriados') perfil.rotina.feriados = e.checked;
  else if (a === 'nome' && v.trim()) perfil.nome = v.trim();
  mudou();
  volta();
});
setInterval(() => {
  telasDoCentro.pulso();
  telasDeAula.pulso();
  if (!bloco?.ini || bloco.fim) return;
  if (decorrido() >= bloco.dur) {
    if (!NO_ANDROID) tocar();
    return encerrar();
  }
  if ($('#t')) $('#t').textContent = relogio();
  $('#anel')?.setAttribute('stroke-dashoffset', anel());
  document.title = `${relogio()} · ${bloco.nome}`;
}, 500);
let hojeVisto = nucleo.iso();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) telasDoCentro.saindo();
  if (!document.hidden && nucleo.iso() !== hojeVisto) {
    hojeVisto = nucleo.iso();
    if (tela === 'hoje' || tela === 'painel') desenhar();
  }
});

try {
  lista = await api('GET', 'perfis');
  const u = lista.find((p) => p.id === localStorage.getItem('ultimo'));
  if (u && !u.temSenha) entrar(await api('POST', 'entrar', { id: u.id }));
  else {
    if (u) pedir = u;
    desenhar();
  }
} catch (e) {
  desenhar();
  avisar(e.message);
}
if (!SEM_SERVIDOR)
  api('GET', 'versao/nova')
    .then(({ nova }) => {
      if (nova && localStorage.getItem('pular') !== nova.versao) {
        versaoNova = nova;
        if (perfil && tela === 'hoje') desenhar();
      }
    })
    .catch(() => {});
if (NO_SITE) {
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}
