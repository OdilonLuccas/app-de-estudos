// Telas do app. As contas ficam em nucleo.js; a gravação, no servidor.
import * as N from './nucleo.js';
import { abrirPdf, fecharPdf, textoPdf } from './aula.js';
import { centro, TIPOS, AREA } from './centro.js';
import { guiada } from './guiada.js';
import { laboratorio } from './laboratorio.js';
import { provas } from './provas.js';
import { achador } from './achar.js';
import { montador } from './montagem.js';
import { meuFoco, FOCOS } from './foco.js';
import { cifrar, decifrar } from './cofre.js';
// CEL: aplicativo Android. WEB: aberto direto do site, sem instalar. Nos dois casos não há servidor (SOLO).
const CEL = !!window.Android, WEB = !CEL && !!document.querySelector('meta[name=modo][content=web]'), SOLO = CEL || WEB, { local, pedirRede } = SOLO ? await import('./local.js') : {};
if (CEL) document.documentElement.classList.add('app');
const $ = (q) => document.querySelector(q);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rico = (t) => esc(t).replace(/&lt;(\/?b|br)&gt;/g, '<$1>');
const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const br = (s) => (N.dataValida(s) ? s.split('-').reverse().join('/') : 'sem data');
const hm = (n) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, '0') : ''}`);
const id = () => Math.random().toString(36).slice(2, 10);
const TRI = await (await fetch('trilhas.json')).json(), PRONTAS = await (await fetch('pratica.json')).json(), POS = await (await fetch('pos.json')).json(), PROVAS = await (await fetch('provas.json')).json(), BQ = () => N.baseDe(P, PRONTAS);
const DICA = { 'Textos curtos': 'Leia uma parte por vez e diga com suas palavras o que entendeu.', 'Vídeos': 'Veja com legenda e pause para anotar uma frase.', 'Áudio para revisar': 'Ouça só o que você já leu antes.', 'Fazer questões': 'Comece por uma questão, mesmo sem saber. Errar aqui ajuda a lembrar.', 'Exemplos resolvidos': 'Veja o exemplo, cubra a resposta e refaça sozinho.', 'Escrever com minhas palavras': 'Use a caixa de anotação durante o bloco. Uma frase por ideia já basta.', 'Explicar em voz alta': 'Feche o material e explique como se fosse para um amigo. Onde travar, volte.' };
const TRAVA = { 'Chego cansado': 'Na tela Hoje, toque em Cansado: o app mostra só algo leve.', 'Me distraio fácil': 'Os blocos ficam em até 15 minutos. Deixe o celular em outro cômodo.', 'Esqueço rápido': 'O que você estuda volta no dia seguinte e em prazos cada vez maiores.', 'Não sei por onde começar': 'A tela Hoje mostra uma tarefa só. Toque no botão laranja e pronto.', 'Tenho pouco tempo': 'Cinco minutos contam. Dia perdido não vira dívida.' };
const ROTINAS = [['semana', 'Dias certos na semana'], ['plantao', 'Plantão em escala'], ['livre', 'Minha rotina muda']];
const OBJ = ['Concurso', 'ENEM ou vestibular', 'Ensino médio', 'Faculdade ou pós', 'Aprender por conta própria'];
let P = null, chave = '', V = 'entrada', ARG = [], lembra = null, E = 'normal', F = null, lista = [], pedir = null, novo = null, passo = 0, certeza = '', R = null, fixar = null, BIB = null, AU = null, NOT = null, PASTA = null, LIG = null;
const abertos = new Set();
// Botões do primeiro acesso. Sem nada escolhido na última pergunta, oferece um plano pronto.
const fimNovo = () => { const s = PASSOS(); return `${passo === s.length - 1 && FC.sugerido(novo) ? `<button class="go" data-f="ncomecar">Começar com "${esc(FC.sugerido(novo).nome)}"</button><button class="alt" data-f="avancar">Decidir depois</button>` : `<button class="go" data-f="avancar">${passo === s.length - 1 ? 'Montar meu plano' : 'Continuar'}</button>`}<button class="alt" data-f="recuar">${passo ? 'Voltar' : 'Cancelar'}</button>`; };
let NOVA = null; // versão nova publicada
// Guarda os últimos erros neste computador, para a pessoa copiar em Ajuda se quiser. Nada é enviado.
const anotarErro = (e) => { try { const l = JSON.parse(localStorage.getItem('erros') || '[]'); l.push(`${new Date().toLocaleString('pt-BR')} | ${V} | ${String(e?.stack || e?.message || e).slice(0, 300)}`); localStorage.setItem('erros', JSON.stringify(l.slice(-5))); } catch {} };
addEventListener('error', (e) => anotarErro(e.error || e.message)); addEventListener('unhandledrejection', (e) => anotarErro(e.reason));
const LAMP=`<svg viewBox="0 0 420 360" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#ffc79f" stop-opacity=".75"/><stop offset="1" stop-color="#ffc79f" stop-opacity=".12"/></linearGradient></defs><path d="M176 128 60 312H372L262 104Z" fill="url(#g)"/><path d="M-1600 312H420V360H-1600Z" fill="#08303a"/><ellipse cx="216" cy="313" rx="150" ry="9" fill="#ffc79f" opacity=".5"/><path d="M356 306 384 178 262 62" fill="none" stroke="#e8f3f1" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="384" cy="178" r="11" fill="#ff8a5c"/><path d="M312 312q0-20 44-20t44 20Z" fill="#ff8a5c"/><path d="M168 126Q170 48 238 44 276 60 270 104Z" fill="#ff8a5c"/><path d="M168 126Q170 48 238 44 200 64 196 120Z" fill="#ffb08e"/><path d="M168 126 270 104 266 116 176 136Z" fill="#fff1e4"/><rect x="104" y="284" width="188" height="28" rx="5" fill="#c2371d"/><path d="M118 289H292V307H118Z" fill="#fff1e4"/><rect x="122" y="258" width="160" height="26" rx="5" fill="#5fa8ad"/><path d="M122 263H268V279H122Z" fill="#fff"/><path d="M112 256Q156 232 200 252 244 232 288 256L282 260Q244 242 200 260 156 242 118 260Z" fill="#fff"/><path d="M200 252Q244 232 288 256L282 260Q244 242 200 260Z" fill="#d5e8e8"/></svg>`;
let tAviso; const avisar = (t) => { $('#aviso').textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => ($('#aviso').textContent = ''), 5000); };
async function api(m, c, b) {
  if (SOLO) return local(m, c, b, chave);
  let r; try { r = await fetch('/api/' + c, { method: m, headers: { ...(b && { 'content-type': 'application/json' }), ...(chave && { 'x-chave': chave }) }, body: b && JSON.stringify(b) }); } catch { throw Object.assign(new Error('O app parou de responder. Feche e abra de novo.'), { status: 0 }); }
  const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.erro), { status: r.status }); return j;
}
// No celular, agenda os avisos dos próximos dias e o do fim do bloco.
function lembrar() { if (!CEL || !P) return; const l = P.ajustes.lembrete === false ? [] : N.lembretes(P, Date.now()); for (let i = 0; i < 7; i++) l[i] ? Android.avisar(10 + i, l[i].quando, 'Hora de estudar', l[i].texto) : Android.cancelar(10 + i); }
function avisoFim() { if (!CEL) return; F?.ini && !F.fim ? Android.avisar(1, Date.now() + (F.dur - decorrido()) * 1000, 'Tempo completo!', F.nome) : Android.cancelar(1); }
// Gravação: uma por vez, sempre com o estado mais novo.
let gravando = false, sujo = false;
async function salvar() {
  lembrar(); sujo = true; if (gravando) return; gravando = true;
  while (sujo && P) {
    sujo = false; const alvo = P;
    try { alvo.versao = (await api('PUT', 'perfil/' + alvo.id, alvo)).versao; }
    catch (e) {
      if (e.status === 409) { P = N.completar(await api('GET', 'perfil/' + alvo.id)); avisar('O perfil mudou em outra janela. Mostrei a versão mais nova; repita a última mudança.'); draw(); }
      else if (e.status === 401 && !alvo.temSenha) { try { const r = await api('POST', 'entrar', { id: alvo.id }); chave = r.chave; alvo.versao = r.perfil.versao; sujo = true; } catch (x) { avisar('Não consegui salvar. ' + x.message); } }
      else avisar('Não consegui salvar. ' + e.message);
    }
  }
  gravando = false;
}
const guardarFoco = () => { avisoFim(); if (P) F ? localStorage.setItem('foco-' + P.id, JSON.stringify(F)) : localStorage.removeItem('foco-' + P.id); };
function entrar({ chave: c, perfil }) {
  chave = c; P = N.completar(perfil); C.abrir(); D.abrir(); LB.abrir(); PV.abrir(); AC.abrir(); MT.abrir(); R = null; BIB = null; NOT = null; LIG = null; lembrar(); pedir = null; novo = null; E = 'normal'; localStorage.setItem('ultimo', P.id);
  try { F = JSON.parse(localStorage.getItem('foco-' + P.id)); } catch { F = null; }
  aparencia(); ir(F ? 'foco' : 'hoje');
}
function aparencia() { const a = P?.ajustes || {}, h = document.documentElement; h.style.fontSize = (a.letra || 16) + 'px'; a.tema ? (h.dataset.theme = a.tema) : delete h.dataset.theme; }
const ir = (v) => { const [n, ...a] = v.split(':'); C.saindo(); if (R && n !== 'rodada') fecharRodada(); if (V === 'aula') sairAula(); V = n; ARG = a; certeza = ''; $('#aviso').textContent = ''; draw(); scrollTo(0, 0); if (n === 'buscar') $('#busca').focus(); };
async function sair() { C.saindo(); if (R) fecharRodada(); for (let i = 0; gravando && i < 100; i++) await new Promise((r) => setTimeout(r, 50)); if (V === 'aula') sairAula(); if (LIG) { api('DELETE', `perfil/${P.id}/celular`).catch(() => {}); LIG = null; } P = null; F = null; chave = ''; localStorage.removeItem('ultimo'); aparencia(); lista = await api('GET', 'perfis'); ir('entrada'); }

const chips = (f, o, at) => `<div class="row">${o.map(([v, t]) => `<button class="chip" data-f="${f}" data-x="${esc(v)}" aria-pressed="${Array.isArray(at) ? at.includes(v) : String(v) === String(at)}">${esc(t)}</button>`).join('')}</div>`;
const iguais = (a) => a.map((x) => [x, x]);
const li = (t, s, d = '') => `<div class="li"><div><h3>${t}</h3><small>${s}</small></div><span>${d}</span></div>`;
const bar = (n) => `<div class="bar"><i style="width:${n}%"></i></div>`;
const mat = (i) => P.materias.find((m) => m.id === i);
const campo = (t, c, tipo, v, x = '') => `<label>${t}<input type="${tipo}" data-c="${c}" value="${esc(v)}" ${x}></label>`;
const decorrido = () => Math.min(F.dur, F.acum + (F.ini ? (Date.now() - F.ini) / 1000 : 0));
const relogio = () => { const s = Math.ceil(F.dur - decorrido()); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const minutos = 'min="0" max="600" step="5"';

function guia(g) {
  if (!g) return '';
  if (g.auto) return `<article class="guia">${g.passos.map((p) => `<h3>${esc(p.t)}</h3><p>${rico(p.x)}</p>`).join('')}${MT.credito(g.fonte)}</article>`;
  if (g.passos) return `<article class="guia">${g.exs ? '' : `<p>${rico(g.ideia)}</p>`}${g.passos.map((p) => `<h3>${esc(p.t)}</h3><p>${rico(p.x)}</p>`).join('')}${g.exs ? '' : `<section><h3>Para lembrar</h3><p>${rico(g.macete)}</p></section>`}<section><h3>Exemplo resolvido</h3><p>${rico(g.exemplo.p)}</p><ol>${g.exemplo.passos.map((x) => `<li>${rico(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol></section>${g.cuidado ? `<section class="alerta"><h3>Cuidado na prova</h3><p>${rico(g.cuidado)}</p></section>` : ''}${g.exs ? `<section><h3>Agora você</h3><ol>${g.exs.map((x) => `<li>${rico(x)}</li>`).join('')}</ol><details><summary>Ver respostas</summary><ol>${g.resp.map((x) => `<li>${rico(x)}</li>`).join('')}</ol></details></section>` : ''}${g.fonte ? `<small>Conferido em ${g.fonte.dia} com o texto oficial: <a href="${esc(g.fonte.link)}" target="_blank" rel="noopener noreferrer">${esc(g.fonte.n)}</a>. Lei muda: antes da prova, confira de novo.</small>` : ''}</article>`;
  return `<article class="guia"><p>${rico(g.ideia)}</p><section><h3>Para lembrar</h3><p>${rico(g.macete)}</p></section></article>`;
}
const PASSOS = () => [
  ['Como você se chama?', `<label>Nome<input id="n-nome" data-n="nome" maxlength="60" value="${esc(novo.nome)}"></label>`, () => novo.nome.trim() || 'Escreva um nome para continuar.'],
  ['O que você quer alcançar?', chips('nm:obj', iguais(OBJ), novo.obj) + '<small>Pode marcar mais de um.</small>'],
  ['Como é a sua rotina?', chips('n1:tipo', ROTINAS, novo.tipo) + (novo.tipo === 'semana'
    ? `<p>Em quais dias dá para estudar?</p><div class="row">${[['12345', 'Segunda a sexta'], ['0123456', 'Todos os dias'], ['06', 'Só fim de semana']].map(([v, t]) => `<button class="mini" data-f="ndias" data-x="${v}">${t}</button>`).join('')}</div>${chips('nm:dias', SEM.map((x, i) => [String(i), x]), novo.dias)}`
    : novo.tipo === 'livre' ? `<p>Você combina quantos dias por semana, sem marcar quais. Se um dia não der, vale o outro.</p><p>Quantos dias por semana?</p>${chips('n1:vezes', [1, 2, 3, 4, 5].map((x) => [x, x > 1 ? `${x} dias` : '1 dia']), novo.vezes)}`
    : `<p>Qual é a sua escala?</p>${chips('n1:cada', [[2, '12x36'], [3, '24x48'], [4, '24x72']], novo.cada)}<div class="fields"><label>Um dia em que você tem plantão<input type="date" data-n="inicio" value="${novo.inicio}"></label><label>Outra escala: plantão a cada quantos dias?<input type="number" min="2" max="14" data-n="cada" value="${novo.cada}"></label></div><p>Tempo de estudo no dia de plantão</p>${chips('n1:pmin', [0, 15, 30, 60].map((x) => [x, x ? hm(x) : 'Nada']), novo.pmin)}`)
    + `<p>${novo.tipo === 'plantao' ? 'E nas folgas?' : 'Quanto tempo por dia, sem apertar?'}</p>${chips('n1:min', [15, 30, 60, 120].map((x) => [x, hm(x)]), novo.min)}` + (novo.tipo === 'plantao' ? '<small>O dia seguinte ao plantão começa como descanso. Dá para mudar depois.</small>' : `<label>${novo.tipo === 'livre' ? 'Horário que costuma dar certo' : 'A partir de que horas?'}<input type="time" data-n="hora" value="${novo.hora}"></label>`),
    () => (novo.tipo === 'semana' ? novo.dias.length > 0 || 'Marque pelo menos um dia.' : novo.tipo === 'livre' || N.dataValida(novo.inicio) || 'Informe um dia de plantão.')],
  ['Quanto tempo você consegue manter o foco?', chips('n1:bloco', [10, 15, 25, 40].map((x) => [x, x + ' minutos']), novo.bloco)],
  ['Como você gosta de estudar?', `<p>Marque quantos quiser. Dá para mudar depois.</p>${chips('nm:jeito', iguais(Object.keys(DICA)), novo.jeito)}<h2>E o que mais atrapalha?</h2>${chips('nm:trava', iguais(Object.keys(TRAVA)), novo.trava)}${novo.jeito.length + novo.trava.length ? `<section class="guia"><h3>Como o app vai ajudar</h3><ul>${[...novo.jeito.map((x) => DICA[x]), ...novo.trava.map((x) => TRAVA[x])].map((x) => `<li>${x}</li>`).join('')}</ul></section>` : ''}`],
  ['O que você quer estudar?', `<p>Não precisa ser a sua profissão. Pode escolher mais de um e trocar depois.</p>${FC.escolhidos(novo)}
<label class="fc-busca">Procure o que você quer<input id="n-busca" maxlength="60" autocomplete="off" placeholder="Ex.: violão, derivadas, primeiros socorros"></label><div id="n-res" class="stackd"></div>
<h2>Comece com um plano pronto</h2>${FC.prontos(novo)}
<details data-id="n-foc" ${abertos.has('n-foc') ? 'open' : ''}><summary><h3>Ver todas as ${FOCOS.length} áreas</h3><span>Abrir</span></summary>${chips('nm:foc', FOCOS.map((f) => [f.id, f.nome]), novo.foc)}</details><details data-id="n-tri" ${abertos.has('n-tri') ? 'open' : ''}><summary><h3>Escolher matéria por matéria</h3><span>Abrir</span></summary><div class="stackd"><label>Outras matérias, uma por linha<textarea rows="2" data-n="outras">${esc(novo.outras)}</textarea></label>${[...new Set(TRI.map((t) => t.area))].map((a) => `<small>${esc(a)}</small>${chips('nm:tri', TRI.filter((t) => t.area === a).map((t) => [t.id, t.nome]), novo.tri)}`).join('')}</div></details>`],
];
const daTrilha = (t, plano) => ({ id: id(), nome: t.nome, grupo: t.area, ...(plano && { plano }), tipo: 'topicos', ativa: true, peso: 1, topicos: t.topicos.map((x) => ({ id: x.id, nome: x.nome })) });
function montar() {
  const x = novo, sem = Array.from({ length: 7 }, (_, i) => ({ min: x.tipo !== 'semana' || x.dias.includes(String(i)) ? +x.min : 0, hora: x.hora }));
  const pl = { min: +x.pmin, hora: '' };
  // cada objetivo marcado vira um plano, com as matérias prontas daquela área dentro
  const planos = Object.entries(TIPOS).filter(([, t]) => x.obj.includes(t)).map(([tipo, nome]) => ({ id: id(), tipo, nome, data: '', em: Date.now() })), dono = (t) => planos.find((y) => AREA[y.tipo] === t.area)?.id;
  const pf = N.novoPerfil({ planos, nome: x.nome.trim(), objetivos: x.obj, bloco: x.trava.includes('Me distraio fácil') ? Math.min(15, +x.bloco) : +x.bloco, jeito: x.jeito, trava: x.trava,
    rotina: { feriados: true, ...(x.tipo === 'livre' && { livre: { vezes: +x.vezes, min: +x.min, hora: x.hora } }), semana: sem, ciclo: x.tipo === 'plantao' ? { inicio: x.inicio, cada: Math.min(14, Math.max(2, +x.cada || 2)), util: pl, livre: { ...pl }, depois: { min: 0, hora: '' } } : null },
    materias: [...TRI.filter((t) => x.tri.includes(t.id)).map((t) => daTrilha(t, dono(t)))] });
  for (const nome of x.outras.split('\n').map((s) => s.trim()).filter(Boolean)) N.criarFoco(pf, { nome, materias: [{ nome: nome.slice(0, 80), topicos: ['Primeiro assunto'] }] }, TRI, id, { so: false });
  for (const k of x.foc) N.criarFoco(pf, FOCOS.find((f) => f.id === k), TRI, id, { so: false });
  return pf;
}

const T = {
entrada: () => pedir ? `<h1>${esc(pedir.nome)}</h1><label>Senha<input type="password" id="senha" autocomplete="off"></label><div class="row"><button class="go" data-f="senhaok">Entrar</button><button class="alt" data-f="voltarlista">Voltar</button></div>`
  : `<h1>Quem vai estudar?</h1>${lista.length ? `<div>${lista.map((p) => `<div class="li"><h3>${esc(p.nome)}</h3><button class="go" data-f="entrar" data-x="${p.id}">Entrar</button></div>`).join('')}</div>` : '<p>Crie o primeiro perfil. São seis perguntas rápidas, e tudo pode mudar depois.</p>'}${WEB ? '<p>É grátis e não pede cadastro. O que você escreve fica só neste navegador.</p>' : ''}<button class="${lista.length ? 'alt' : 'go'}" data-f="novo">Criar perfil</button>${CEL ? '<button class="alt" data-f="ir" data-x="juntar">Trazer do computador</button>' : ''}<div class="fields"><label>Trazer de uma cópia guardada<input type="file" id="trazer" accept=".json,.txt,application/json,text/plain"></label></div>`,
juntar: () => `<h1>Conectar ao computador</h1><p>No computador, abra o app em Perfil e toque em <b>Conectar celular</b>. Os dois precisam estar no mesmo Wi-Fi.</p><div class="stackd"><label>Endereço<input id="j-end" inputmode="decimal" autocomplete="off" placeholder="192.168.0.10" value="${esc(localStorage.getItem('pc') || '')}"></label><label>Código<input id="j-cod" autocapitalize="characters" autocomplete="off" maxlength="12"></label></div><div class="row"><button class="go" data-f="juntarok">Juntar agora</button><button class="alt" data-f="ir" data-x="${P ? 'perfil:aparelhos' : 'entrada'}">Voltar</button></div>`,
mais: () => `<h1>Mais</h1><div class="stackd">${[['buscar', 'Buscar'], ['meufoco', 'Meu foco'], ['objetivos', 'Objetivos'], ...(SOLO ? [] : [['biblioteca', 'Biblioteca']]), ...(CEL ? [] : [['achar', 'Achar material']]), ...(FC.menuLab() ? [['laboratorio', 'Laboratório']] : []), ['painel', 'Progresso'], ...(WEB ? [] : [['noticias', 'Notícias']]), ['perfil', 'Perfil']].map(([v, x]) => `<button class="op" data-f="ir" data-x="${v}">${x}</button>`).join('')}<button class="op" data-f="ajuda">Ajuda e manual</button></div>`,
biblioteca() {
  if (PASTA) return `<h1>Escolha a pasta</h1><p>${esc(PASTA.pasta)}</p><div class="row"><button class="go" data-f="usarpasta">Usar esta pasta</button><button class="alt" data-f="pasta" data-x="${esc(PASTA.acima)}">Subir</button><button class="alt" data-f="fecharpasta">Cancelar</button></div><div class="stackd">${PASTA.pastas.map((x) => `<button class="op" data-f="subpasta" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  if (!P.biblioteca) return `<h1>Seus materiais, dentro do app</h1><p>Escolha a pasta onde ficam seus PDFs e áudios. O app só lê os arquivos, não muda nada.</p><button class="go" data-f="pasta" data-x="">Escolher pasta</button>`;
  if (!BIB) return '<h1>Biblioteca</h1><p role="status">Lendo os materiais…</p>';
  if (BIB.erro) return `<h1>Biblioteca</h1><p>${esc(BIB.erro)}</p><button class="go" data-f="pasta" data-x="">Escolher pasta</button>`;
  const ult = Object.entries(P.onde).sort((a, b) => (b[1].em || 0) - (a[1].em || 0)).map(([k]) => achar(k)).find(Boolean);
  return `<h1>Biblioteca</h1>${ult ? `<section class="stackd"><h2>Continuar</h2><div class="row"><button class="go" data-f="aula" data-x="${ult.c}:${ult.i}">${esc(ult.a.nome)}</button></div></section>` : ''}
${BIB.cursos.map((c, ci) => { const m = P.materias.find((x) => x.pasta === c.nome), gs = [...new Set(c.aulas.map((x) => x.grupo))], livres = P.materias.filter((x) => x.tipo === 'aulas' && !x.pasta);
    return `<section class="stackd"><h2>${esc(c.nome)}</h2><small>${c.aulas.length} aulas${m ? `. Ligada a ${esc(m.nome)}: ${N.andamento(m).feitos} de ${m.total} feitas` : ''}</small>${m ? '' : `<div class="row"><span>Ligar a uma matéria:</span>${livres.map((x) => `<button class="chip" data-f="ligar" data-x="${ci}:${x.id}">${esc(x.nome)}</button>`).join('')}<button class="chip" data-f="ligar" data-x="${ci}:">Criar matéria</button></div>`}<div>${gs.map((g, gi) => { const as = c.aulas.map((a, i) => ({ a, i })).filter((x) => x.a.grupo === g), k = `b-${ci}-${gi}`, ok = m ? as.filter((x) => x.i < m.feitas).length : 0;
      return `<details data-id="${k}" ${abertos.has(k) ? 'open' : ''}><summary><h3>${esc(g || c.nome)}</h3><span>${m ? `${ok} de ` : ''}${as.length}</span>${m ? bar((ok / as.length) * 100) : ''}</summary><div>${as.map(({ a, i }) => `<div class="aulas ${m && i < m.feitas ? 'ok' : ''}"><span>${esc(a.nome)}${m && i < m.feitas ? ' (feita)' : ''}</span><button class="alt" data-f="aula" data-x="${ci}:${i}">Abrir</button>${m ? `<button data-f="parei" data-x="${m.id}:${i + 1}">Parei aqui</button>` : ''}</div>`).join('')}</div></details>`; }).join('')}</div></section>`; }).join('')}<button class="alt" data-f="pasta" data-x="${esc(P.biblioteca)}">Trocar a pasta</button>`; },
aula() { const a = AU.a, pdfs = a.arqs.filter((x) => x.t === 'pdf'), au = a.arqs.filter((x) => x.t === 'audio'), m = P.materias.find((x) => x.pasta === BIB.cursos[AU.c].nome);
  return `<div class="row"><button class="alt" data-f="ir" data-x="biblioteca">Voltar</button>${AU.i ? `<button class="alt" data-f="aula" data-x="${AU.c}:${AU.i - 1}">Aula anterior</button>` : ''}${AU.i + 1 < BIB.cursos[AU.c].aulas.length ? `<button class="alt" data-f="aula" data-x="${AU.c}:${AU.i + 1}">Próxima aula</button>` : ''}</div>
<div><small>${esc(a.grupo)}</small><h1 style="font-size:1.8rem">${esc(a.nome)}</h1></div><div class="row">${F ? `<span class="tempo" id="t">${relogio()}</span><button class="go" data-f="parar">Terminar bloco</button>` : m ? `<button class="go" data-f="focaraula" data-x="${m.id}">Começar ${P.bloco} min</button>` : ''}${m ? `<button class="alt" data-f="novanota" data-x="${m.id}:${AU.i + 1}">Anotar</button>${pdfs.length ? '<button class="alt" data-f="iaaula">Criar questões desta aula</button>' : ''}<button class="alt" data-f="testaraula" data-x="${m.id}:${AU.i + 1}">Conferir o que lembro</button>` : ''}</div>
<section id="antes" class="stackd"></section>
${au.map((x, i) => `<section class="stackd"><h3>${esc(x.rot)}</h3><audio controls preload="metadata" id="som${i}" data-p="${esc(x.p)}" src="${url(x.p)}"></audio><div class="row"><button class="alt" data-f="voltar15" data-x="${i}">Voltar 15 s</button>${[1, 1.25, 1.5].map((v) => `<button class="chip" data-f="veloz" data-x="${i}:${v}" aria-pressed="${v === (P.ajustes.veloz || 1)}">${String(v).replace('.', ',')}×</button>`).join('')}</div></section>`).join('')}
${pdfs.length > 1 ? `<div class="row">${pdfs.map((x, i) => `<button class="chip" data-f="qualpdf" data-x="${i}" aria-pressed="${i === AU.pdf}">${esc(x.rot)}</button>`).join('')}</div>` : ''}<section id="pdf"></section>`; },
noticias() {
  const c = noticiaCfg(), h = N.iso(), ps = N.prazos(P, h).filter((x) => x.tipo !== 'tarefa').slice(0, 6);
  return `<h1>Notícias e editais</h1><section class="stackd"><div class="row"><button class="go" data-f="atualizar">Atualizar</button><span class="sub" role="status">${!NOT || NOT.busca ? 'Buscando…' : NOT.erros.length ? 'Sem resposta agora: ' + NOT.erros.map(esc).join(', ') : ''}</span></div><div>${(NOT?.itens || []).map((x) => `<div class="li not"><div><a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">${esc(x.titulo)}</a><br><small>${esc(x.fonte)}, ${x.data ? x.data.toLocaleDateString('pt-BR') : 'sem data'}</small></div><span></span></div>`).join('') || (NOT && !NOT.busca ? '<p>Nada para mostrar. Confira a internet ou mude os assuntos.</p>' : '')}</div></section>
<div class="two"><section><h2>Páginas oficiais</h2><p>Notícia avisa, mas o que vale é o edital. Confira sempre na página oficial.</p><div>${OFICIAIS.map(([n, l]) => `<div class="li not"><a href="${l}" target="_blank" rel="noopener noreferrer">${n}</a><span></span></div>`).join('')}</div></section><section><h2>Suas datas</h2><div>${ps.map((x) => li(esc(x.nome), br(x.data), x.data === h ? 'hoje' : N.entre(h, x.data) + ' dias')).join('') || '<p>Coloque provas e prazos em Objetivos.</p>'}</div></section></div>
<section class="stackd"><h2>O que acompanhar</h2><div class="fields"><label class="larga">Assuntos para buscar, um por linha<textarea rows="3" data-c="termos">${esc(c.termos.join('\n'))}</textarea></label></div>${chips('fonte', Object.entries(FONTES), c.fontes)}<small>Os assuntos são pesquisados no Google Notícias. Não coloque dados pessoais.</small></section>`; },
novo() { const s = PASSOS(), q = s[passo]; return `<p>Pergunta ${passo + 1} de ${s.length}</p>${bar(((passo + 1) / s.length) * 100)}<h1>${q[0]}</h1><div class="stackd">${q[1]}</div><div class="row" id="n-fim">${fimNovo()}</div>`; },
hoje() {
  const h = N.iso(), d = N.dia(P, h), t = N.agora(P, h, E, BQ()), sem = N.planejar(P, h, 7, BQ()), m = t.materia && mat(t.materia), feito = N.minutosDo(P, h);
  const frase = t.tipo === 'vazio' ? 'Vamos escolher o que estudar' : feito && !sem[0].blocos.length ? 'Por hoje está feito. Bom descanso.' : !d.min ? 'Hoje é dia de descansar.' : P.rotina.livre ? `Dá para estudar ${hm(d.min)} hoje?` : d.tipo === 'plantao' ? 'Hoje tem plantão. Pouco e bem feito já conta.' : `Hoje cabem ${hm(d.min)} de estudo.`;
  const parado = t.tipo === 'descanso' || t.tipo === 'feito';
  const cartao = t.tipo === 'vazio' ? `<h2 class="tit">Nenhuma matéria com assunto pendente</h2><div class="row"><button class="go" data-f="ir" data-x="meufoco">Escolher um foco</button><button class="alt" data-f="ir" data-x="adicionar">Adicionar matéria</button></div>`
    : t.tipo === 'revisar' ? `<p>${E === 'leve' ? 'Algo leve, que você já viu' : 'Comece relembrando'}</p><h2 class="tit">${t.n} ${t.n > 1 ? 'revisões rápidas' : 'revisão rápida'}</h2><p>Cerca de ${t.min} min. Tente lembrar antes de ver a resposta.</p><div class="row"><button class="go" data-f="revisar" data-x="${t.n}">Começar</button><button class="alt" data-f="energia" data-x="bem">Prefiro matéria nova</button></div>`
    : `<p>${parado ? 'Nada obrigatório agora. Se quiser:' : t.tipo === 'relembrar' ? 'Algo leve, que você já viu' : 'O que estudo agora?'}</p><h2 class="tit">${esc(t.nome)}</h2><p>${esc(m.nome)}</p><div class="row">${D.tem(t.topico) ? `<button class="${parado ? 'alt' : 'go'}" data-f="guiar" data-x="${t.materia}:${t.topico}${t.min <= 10 ? ':curta' : ''}">Começar aula guiada</button>${t.min > 10 ? `<button class="alt" data-f="guiar" data-x="${t.materia}:${t.topico}:curta">Versão curta</button>` : ''}<button class="alt" data-f="focar" data-x="${t.min}">Só o cronômetro, ${t.min} min</button>` : `${m.pasta && !SOLO && P.biblioteca ? `<button class="${parado ? 'alt' : 'go'}" data-f="aulaja" data-x="${t.min}">Abrir a aula e começar</button><button class="alt" data-f="focar" data-x="${t.min}">Só o cronômetro, ${t.min} min</button>` : `${CEL ? '' : `<button class="${parado ? 'alt' : 'go'}" data-f="mtabrir" data-x="${t.materia}:${t.topico}">${t.nome === 'Primeiro assunto' ? 'Montar os assuntos' : 'Montar aula'} com a internet</button>`}<button class="${parado || !CEL ? 'alt' : 'go'}" data-f="focar" data-x="${t.min}">${CEL ? 'Começar' : 'Só o cronômetro,'} ${t.min} min</button>`}${t.min > 5 ? '<button class="alt" data-f="focar" data-x="5">Só 5 minutos</button>' : ''}`}</div>`;
  const w = N.semana(P, h), pz = C.prazosHoje(), G = [D.aberta()].find((x) => x && (!mat(x.materia) || mat(x.materia).ativa)), on = N.focos(P).filter((f) => f.ativo && f.id), aberta = G ? `<p>Você parou no meio desta aula</p><h2 class="tit">${esc(G.nome)}</h2><p>Faltam ${G.etapas.length - G.i} passos.</p><div class="row"><button class="go" data-f="continuaraula">Continuar a aula</button><button class="alt" data-f="largaraula">Escolher outra coisa</button></div>` : '';
  return `<div class="stackd"><h1>${frase}</h1><div class="row"><span>Como você está agora?</span>${chips('energia', [['leve', 'Cansado'], ['normal', 'Normal'], ['bem', 'Bem disposto']], E)}</div>${on.length ? `<div class="fc-agora"><span>Foco: <b>${esc(on.map((f) => f.nome).join(', '))}</b></span><button class="mini" data-f="ir" data-x="meufoco">Trocar</button>${!CEL && t.materia ? `<button class="mini" data-f="acalvo" data-x="${t.materia}:${t.topico}">Achar vídeos, áudios e textos</button>` : ''}</div>` : ''}</div>
${NOVA ? `<div class="row"><span>Saiu a versão ${esc(NOVA.versao)} do app.</span><a class="mini" href="${esc(NOVA.url)}" target="_blank" rel="noopener noreferrer">Ver e baixar</a><button class="mini" data-f="depoisversao">Agora não</button></div>` : ''}${pedeCopia() ? '<div class="row"><span>Seus estudos estão só neste navegador.</span><button class="mini" data-f="copia">Guardar uma cópia</button><button class="mini" data-f="depoiscopia">Agora não</button></div>' : ''}<section class="now"><div>${aberta || cartao}</div>${LAMP}</section>
<div class="two"><section><h2>Plano de hoje</h2><div>${feito ? li('Já estudado', 'Blocos e revisões de hoje', hm(feito)) : ''}${sem[0].blocos.map((b) => li(esc(b.nome), b.revisar ? 'Cartões e erros que venceram' : esc(mat(b.materia).nome), b.min + ' min')).join('') || (feito ? '' : '<p>Sem blocos para hoje.</p>')}</div>${w.meta ? `<div class="meta"><small>Nesta semana: ${hm(w.feito)} de ${hm(w.meta)}</small>${bar(w.pct)}</div>` : ''}</section><section><h2>Prazos</h2><div>${pz || '<p>Coloque provas e prazos em Objetivos.</p>'}</div></section></div>
<section class="stackd"><h2>Seus próximos 7 dias</h2><div class="week">${sem.map((x, i) => `<div class="day ${i ? '' : 'on'}"><small>${SEM[N.diaSemana(x.dia)]} ${+x.dia.slice(8)}${i ? '' : ', hoje'}</small><b>${x.nome}</b><span>${x.min ? `${hm(x.min)}${x.hora ? ', ' + x.hora : ''}` : 'Descanso'}</span>${[...new Set(x.blocos.map((b) => (b.revisar ? 'Revisão' : mat(b.materia).nome)))].map((n) => `<small>${esc(n)}</small>`).join('')}</div>`).join('')}</div><small>Se um dia não der certo, o plano se refaz sozinho. Nada fica acumulado.</small></section>`; },
foco() {
  const m = mat(F.materia), tp = m?.topicos?.find((t) => t.id === F.topico), g = D.guiaDe(F.topico);
  const dicas = [...P.jeito.map((j) => DICA[j]), ...(P.trava || []).map((j) => TRAVA[j])].filter(Boolean);
  const cx = F.fim ? `<h1>${decorrido() >= F.dur ? 'Tempo completo!' : 'Boa, isso já conta.'}</h1><p>Foram ${Math.max(1, Math.round(decorrido() / 60))} min. ${tp?.feito ? 'Você relembrou este assunto.' : m?.tipo === 'aulas' ? 'Terminou esta aula?' : 'Já dá para passar ao próximo assunto?'}</p><div class="row">${tp?.feito ? '<button class="go" data-f="registrar">Salvar</button>' : '<button class="go" data-f="registrar" data-x="1">Sim, terminei</button><button class="alt" data-f="registrar">Ainda falta</button>'}<button class="alt" data-f="descartar">Não contar</button></div>`
    : `<p>${esc(m?.nome)}</p><h2>${esc(F.nome)}</h2><div class="t" id="t">${relogio()}</div><div class="row"><button class="go" data-f="pausa">${F.ini ? 'Pausar' : 'Continuar'}</button><button class="alt" data-f="parar">Parar aqui</button></div>${arqAula() ? '<button class="alt" data-f="aulafoco">Abrir o material</button>' : ''}<p>Parar antes também conta.</p>`;
  return `<section class="focus lado">${cx}</section><label>Anotação deste assunto<textarea class="papel" rows="4" data-g="nf" placeholder="Escreva com suas palavras. Linha com pergunta :: resposta pode virar cartão.">${esc(C.notaFoco())}</textarea></label>${g ? guia(g) : dicas.length ? `<section class="stackd"><h2>Como fazer</h2>${dicas.map((x) => `<p>${x}</p>`).join('')}</section>` : ''}`; },
rodada() {
  const x = R.fila[R.i];
  if (!x) return `<section class="focus"><h1>${R.fila.length ? 'Pronto!' : 'Nada para treinar aqui'}</h1><p>${R.certos} de ${R.fila.length} na memória. ${R.certos < R.fila.length ? 'O que faltou volta em breve.' : 'Muito bem.'}</p><div class="row"><button class="go" data-f="ir" data-x="hoje">Voltar para Hoje</button><button class="alt" data-f="ir" data-x="praticar">Ver revisões</button></div></section>`;
  const topo = `<div class="row"><span>${R.i + 1} de ${R.fila.length}</span><button data-f="ir" data-x="praticar">Parar aqui</button></div>${bar((R.i / R.fila.length) * 100)}`;
  if (x.tipo === 'c') { const d = (n) => { const k = N.depois(P, x.id, n).dias; return k === 1 ? 'amanhã' : `em ${k} dias`; };
    return `${topo}<small>${esc(x.nome)}</small><button class="card" id="cartao" data-f="virar">${esc(R.vira ? x.r : x.p)}<small>${R.vira ? esc(x.p) : 'Pense na resposta e toque para ver'}</small></button>${R.vira ? `<p>Você lembrou?</p><div class="row"><button class="chip" data-f="nota" data-x="0">Não: volta ${d(0)}</button><button class="chip" data-f="nota" data-x="1">Quase: volta ${d(1)}</button><button class="chip" data-f="nota" data-x="2">Sim: volta ${d(2)}</button></div>` : ''}`; }
  return `${topo}${x.texto ? `<p class="guia">${esc(x.texto)}</p>` : ''}<h2>${esc(x.p)}</h2><div class="stackd">${R.ordem.map((k) => `<button class="op ${R.resp == null ? '' : k === 0 ? 'ok' : k === R.resp ? 'no' : ''}" data-f="responder" data-x="${k}" ${R.resp == null ? '' : 'disabled'}>${esc(x.o[k])}</button>`).join('')}</div>${R.resp == null ? '' : `<div class="stackd" role="status"><h3>${R.resp === 0 ? 'Certo!' : 'Ainda não. Foi para o caderno de erros.'}</h3><p>${esc(x.e)}</p></div><button class="go" id="prox" data-f="seguir">${R.i + 1 < R.fila.length ? 'Próxima' : 'Concluir'}</button>${ruim(x)}`}`; },
fixar: () => `<section class="focus"><h1>Estudo registrado</h1><p>Quer fixar com 3 questões de ${esc(fixar.nome)}? Leva uns 2 minutos.</p><div class="row"><button class="go" data-f="praticar" data-x="${fixar.id}:3">Fazer 3 questões</button><button class="alt" data-f="ir" data-x="hoje">Agora não</button></div></section>`,
perfil(aba = 'rotina') {
  const r = P.rotina, c = r.ciclo, par = (t, k, x) => `<span>${t}</span><input type="number" aria-label="Minutos, ${t}" data-c="${k}:min" value="${x.min}" ${minutos}><input type="time" aria-label="Hora, ${t}" data-c="${k}:hora" value="${esc(x.hora)}">`;
  const partes = { rotina: () => `<section class="stackd"><h2>Rotina</h2>${chips('rotina', ROTINAS, r.livre ? 'livre' : c ? 'plantao' : 'semana')}${r.livre ? `<p>Vale qualquer dia. Cumpriu a semana, o app para de cobrar.</p><div class="fields">${campo('Dias por semana', 'lv:vezes', 'number', r.livre.vezes, 'min="1" max="7"')}${campo('Minutos por dia', 'lv:min', 'number', r.livre.min, minutos)}${campo('Horário', 'lv:hora', 'time', r.livre.hora || '')}</div>` : ''}
${c ? `<div class="fields">${campo('Um dia de plantão', 'c:inicio', 'date', c.inicio)}${campo('A cada quantos dias', 'c:cada', 'number', c.cada, 'min="2" max="14"')}</div><div class="sem"><small></small><small>Minutos</small><small>Horário</small>${par('Plantão', 'cc:util', c.util)}${par('Plantão em dia livre', 'cc:livre', c.livre)}${par('Pós-plantão', 'cc:depois', c.depois)}</div>${c.cada > 2 ? '<h3>Outros dias</h3>' : ''}` : ''}
${!r.livre && (!c || c.cada > 2) ? `<div class="sem"><small></small><small>Minutos</small><small>Horário</small>${[1, 2, 3, 4, 5, 6, 0].map((i) => par(NOMES[i], 's:' + i, r.semana[i])).join('')}</div>` : ''}<label class="top1"><input type="checkbox" data-c="feriados" ${r.feriados ? 'checked' : ''}><span>Feriado nacional conta como dia livre</span></label></section>`, estudo: () => `<section class="stackd"><h2>Foco</h2><small>Tamanho do bloco</small>${chips('bloco', [10, 15, 25, 40, 50].map((x) => [x, x + ' min']), P.bloco)}<small>Jeito de aprender</small>${chips('jeito', iguais(Object.keys(DICA)), P.jeito)}<small>O que mais atrapalha</small>${chips('trava', iguais(Object.keys(TRAVA)), P.trava || [])}</section><section class="stackd"><h2>Aparência</h2><small>Tamanho da letra</small>${chips('letra', [[16, 'Normal'], [18, 'Grande'], [20, 'Maior']], P.ajustes.letra)}<small>Cores</small>${chips('tema', [['', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']], P.ajustes.tema)}</section>`, aparelhos: () => `${WEB ? '<section class="stackd"><h2>Onde ficam seus dados</h2><p>Só neste navegador, neste aparelho. Se você limpar os dados do navegador, eles somem: guarde uma cópia de vez em quando.</p><p>Para abrir como aplicativo, use no menu do navegador a opção <b>Instalar</b> ou <b>Adicionar à tela inicial</b>.</p></section>' : `<section class="stackd"><h2>${CEL ? 'Computador e celular' : 'Celular'}</h2>${CEL ? '<p>Junta os estudos feitos aqui e no computador. Nada se perde.</p><button class="go" data-f="ir" data-x="juntar">Juntar com o computador</button>' : LIG ? `<p>No celular, toque em <b>Trazer do computador</b> ou <b>Juntar com o computador</b> e digite:</p><p>Endereço</p><p class="codigo">${LIG.enderecos.map(esc).join(' ou ') || 'Sem rede: ligue o Wi-Fi'}</p><p>Código</p><p class="codigo">${esc(LIG.codigo)}</p><small>Vale por 10 minutos, e só na sua rede.</small><div><button class="alt" data-f="desligarcel">Já terminei</button></div>` : '<p>Leva este perfil para o celular e junta o que você estudou nos dois.</p><button class="go" data-f="ligarcel">Conectar celular</button>'}${CEL ? `<label class="top1"><input type="checkbox" data-c="lembrete" ${P.ajustes.lembrete === false ? '' : 'checked'}><span>Avisar na hora de estudar</span></label>` : ''}</section>`}<section class="stackd"><h2>Cópia de segurança</h2><p>Guarda tudo deste perfil em um arquivo. Para usar, escolha o arquivo na tela "Quem vai estudar?".</p><div><button class="alt" data-f="copia">Guardar uma cópia</button></div></section>${CEL ? '' : '<section class="stackd"><h2>Usar em dois aparelhos</h2><ol><li>No primeiro aparelho, toque em <b>Guardar uma cópia</b> e mande o arquivo para o outro.</li><li>No outro, abra o app e escolha o arquivo em "Quem vai estudar?".</li><li>Depois, para juntar o que estudou nos dois, traga a cópia mais nova aqui embaixo.</li></ol><label>Juntar com uma cópia<input type="file" id="juntarcopia" accept=".json,.txt,application/json,text/plain"></label></section>'}`, conta: () => `<section class="stackd"><h2>Este perfil</h2><div class="fields">${campo('Nome', 'nome', 'text', P.nome, 'maxlength="60"')}<label>${P.temSenha ? 'Nova senha' : 'Criar senha'}<input type="password" id="s-nova" autocomplete="new-password"></label><button class="alt" data-f="senha">Salvar senha</button>${P.temSenha ? '<button data-f="semsenha">Tirar senha</button>' : ''}</div><small>A senha evita que outra pessoa abra seu perfil no app. Ela não embaralha o arquivo no computador, e não há como recuperá-la.</small><div class="row"><button class="go" data-f="sair">Trocar de perfil</button><button class="perigo" data-f="apagarperfil">${certeza === 'perfil' ? 'Toque de novo para apagar' : 'Apagar perfil'}</button></div></section>` };
  return `<h1>${esc(P.nome)}</h1><div class="abas" role="group" aria-label="Partes do perfil">${[['rotina', 'Rotina'], ['estudo', 'Foco e aparência'], ['aparelhos', WEB ? 'Dados e cópia' : 'Celular e cópia'], ['conta', 'Conta']].map(([k, x]) => `<button data-f="ir" data-x="perfil:${k}" ${k === aba ? 'aria-current="true"' : ''}>${x}</button>`).join('')}</div>${(partes[aba] || partes.rotina)()}`; } };

// Menu: [tela, nome, onde aparece, desenho]. Telas de dentro acendem o item da tela mãe.
const ICO = { buscar: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21', hoje: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19', objetivos: 'M5 21V4h13l-3 4 3 4H5', materias: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z', achar: 'M4 19V6l5-2 6 2 5-2v8M9 4v13M15 6v5M17 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.2 19.2 22 22', biblioteca: 'M3 6h6l2 3h10v11H3z', praticar: 'M4 12l5 5L20 6', laboratorio: 'M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9', caderno: 'M5 19l1-5L16 4l4 4L10 18zM13 7l4 4', painel: 'M5 20v-7M12 20V5M19 20v-11', noticias: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5', perfil: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6', ajuda: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18v.5', mais: 'M5 12h.5M12 12h.5M19 12h.5', meufoco: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.8v.4', foco: 'M12 6v6l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z' };
const MENU = [['', [['buscar', 'Buscar', 'pc'], ['hoje', 'Hoje']]], ['Estudar', [['meufoco', 'Meu foco', 'pc'], ['objetivos', 'Objetivos', 'pc'], ['materias', 'Matérias'], ...(CEL ? [] : [...(WEB ? [] : [['biblioteca', 'Biblioteca', 'pc']]), ['achar', 'Achar material', 'pc']])]], ['Fixar', [['praticar', 'Praticar'], ['laboratorio', 'Laboratório', 'pc'], ['caderno', 'Caderno']]], ['Acompanhar', [['painel', 'Progresso', 'pc'], ...(WEB ? [] : [['noticias', 'Notícias', 'pc']])]], ['fim', [['perfil', 'Perfil', 'pc'], ['ajuda', 'Ajuda', 'pc'], ['mais', 'Mais', 'cel']]]];
const MAE = { novofoco: 'meufoco', editarfoco: 'meufoco', objetivo: 'objetivos', materia: 'materias', topico: 'materias', adicionar: 'materias', aula: 'biblioteca', provas: 'materias', triagem: 'materias', nota: 'caderno', redacao: 'caderno', montar: 'materias', roteiro: 'meufoco', sessao: 'hoje', fimaula: 'hoje', recordar: 'hoje', rodada: 'praticar', prova: 'praticar', resultado: 'praticar', importar: 'praticar', fixar: 'praticar' };
const item = ([v, x, k = '']) => `<button class="${k}" ${v === 'ajuda' ? 'data-f="ajuda"' : `data-f="ir" data-x="${v}"`} ${v === (MAE[V] || V) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[v]}"/></svg>${x}</button>`;
function draw() {
  const nav = $('#nav'), fora = !P; nav.classList.toggle('fora', fora);
  if (!fora) nav.innerHTML = '<b>App de estudos</b>' + (F && V !== 'foco' ? item(['foco', 'Em foco', 'emfoco']) : '') + MENU.map(([g, l]) => `<div class="${g === 'fim' ? 'fim' : ''}">${g && g !== 'fim' ? `<small>${g}</small>` : ''}${l.filter((x) => x[0] !== 'laboratorio' || FC.menuLab()).map(item).join('')}</div>`).join('');
  $('#m').innerHTML = T[V](...ARG);
  document.title = 'App de estudos'; D.depois(V, ARG); LB.depois(V, ARG); PV.depois(V, ARG); AC.depois(V);
  if (V === 'aula') montarAula(); if (V === 'noticias' && !NOT) buscarNoticias(); if (!SOLO && (V === 'biblioteca' || V === 'buscar') && P.biblioteca && !BIB) carregarBib();
}
// Liga as telas de centro.js a este arquivo.
const CTX = { get P() { return P; }, get V() { return V; }, get F() { return F; }, get BIB() { return BIB; }, get certeza() { return certeza; }, set certeza(x) { certeza = x; }, base: () => BQ(), novasNoticias: () => { NOT = null; }, get novo() { return novo; }, temPc: !SOLO, temRede: !CEL, hoje: () => N.iso(), abertos, esc, br, hm, chips, li, bar, campo, id, ir, avisar, salvar, draw, TRI, guia, SEM, mudou: () => mudou(), tirar: (x) => tirar(x), ruim: (q) => ruim(q), focar: (a, b) => focar(a, b), rodada: (a, b) => rodada(a, b), porTrilha: (t, p) => porTrilha(t, p), rico, api: (...x) => api(...x), carregarBib: () => carregarBib(), achar: (p) => achar(p), abrirAula: (...x) => abrirAula(...x), get lembra() { return lembra; }, set lembra(x) { lembra = x; }, POS, PROVAS, aulaAberta: () => AU?.a, pastaAberta: () => BIB?.cursos?.[AU?.c]?.nome, comecarSim: (...x) => C.comecarSim(...x), avancar: () => A.avancar(), guiar: (x) => A.guiar(x) };
const D = guiada(CTX); CTX.D = D; const C = centro(CTX);
const LB = laboratorio(CTX), PV = provas(CTX), FC = meuFoco(CTX), AC = achador(CTX), MT = montador(CTX); CTX.AC = AC; CTX.MT = MT; Object.assign(T, C.T, D.T, LB.T, PV.T, FC.T, AC.T, MT.T);
const porTrilha = (t, plano) => { const n = daTrilha(t, plano); P.tirados = P.tirados.filter((i) => !n.topicos.some((x) => x.id === i)); P.materias.push(n); };
const mudou = () => { P.config = Date.now(); salvar(); draw(); };
const tirar = (x) => P.tirados.push(x);
// Só questões que o app montou ou a pessoa trouxe podem sair por aqui.
const ruim = (q) => (P.questoes.some((x) => x.id === q.id) ? `<button class="lk" data-f="questaoruim" data-x="${q.id}">Questão ruim, tirar</button>` : '');
// Quem usa só o navegador pode perder tudo ao limpar os dados: lembra da cópia depois de alguns dias de estudo.
const DIA = 864e5, pedeCopia = () => { if (!WEB || +localStorage.getItem('copia-depois') > Date.now() || (P.copiaEm || 0) > Date.now() - 7 * DIA) return false; const de = P.copiaEm ? N.iso(new Date(P.copiaEm)) : ''; return new Set(P.sessoes.filter((x) => x.dia >= de).map((x) => x.dia)).size >= 2; };
const persistir = () => { if (WEB) navigator.storage?.persist?.().catch(() => {}); };
const alterna = (a, v) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
const linhas = (q) => $(q).value.split('\n').map((s) => s.trim()).filter(Boolean).map((nome) => ({ id: id(), nome: nome.slice(0, 160) }));
function focar(t, min) {
  if (F) { ir('foco'); return avisar('Já existe um bloco em andamento.'); }
  F = { materia: t.materia, topico: t.topico, nome: t.nome, dur: min * 60, acum: 0, ini: Date.now(), dia: N.iso() }; guardarFoco(); ir('foco');
}
const tocar = () => { try { const c = new AudioContext(); [0, 0.35].forEach((t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(0.15, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.3); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.3); }); } catch {} };
const encerrar = () => { F.acum = decorrido(); F.ini = null; F.fim = true; guardarFoco(); ir('foco'); };

// ---------- Biblioteca ----------
const url = (p) => `/material/${BIB.bilhete}/${p.split('/').map(encodeURIComponent).join('/')}`;
const achar = (p) => { for (const [c, k] of (BIB?.cursos || []).entries()) { const i = k.aulas.findIndex((a) => a.arqs.some((x) => x.p === p)); if (i >= 0) return { c, i, a: k.aulas[i] }; } return null; };
async function carregarBib() { try { BIB = await api('GET', `perfil/${P.id}/biblioteca`); } catch (e) { BIB = { erro: e.message, cursos: [] }; } if (V === 'biblioteca') draw(); if (V === 'buscar') $('#achados').innerHTML = C.achados(); }
function arqAula() { const m = F && mat(F.materia); return !SOLO && m?.pasta && P.biblioteca ? m.pasta : null; }
function marcar(p, x) { P.onde[p] = { ...P.onde[p], ...x, em: Date.now() }; clearTimeout(marcar.t); marcar.t = setTimeout(salvar, 1500); }
function montarAula() {
  document.querySelectorAll('audio').forEach((s) => { const p = s.dataset.p, o = P.onde[p]; s.onloadedmetadata = () => { if (o?.s && o.s < s.duration - 10) s.currentTime = o.s; s.playbackRate = P.ajustes.veloz || 1; }; let u = 0; s.ontimeupdate = () => { if (Math.abs(s.currentTime - u) > 10) { u = s.currentTime; marcar(p, { s: Math.floor(u) }); } }; s.onpause = () => marcar(p, { s: Math.floor(s.currentTime) }); s.onplay = () => document.querySelectorAll('audio').forEach((x) => x !== s && x.pause()); s.onerror = () => avisar('Não consegui tocar este áudio.'); });
  const x = AU.a.arqs.filter((y) => y.t === 'pdf')[AU.pdf]; if (x) abrirPdf($('#pdf'), url(x.p), { pagina: P.onde[x.p]?.pg, zoom: P.onde[x.p]?.z, aoMudar: (k) => marcar(x.p, k) }).catch((e) => { console.error(e); if ($('#pdf')) $('#pdf').textContent = 'Não consegui abrir este PDF.'; });
}
function sairAula() { document.querySelectorAll('audio').forEach((s) => { if (!s.paused) marcar(s.dataset.p, { s: Math.floor(s.currentTime) }); s.onpause = null; s.pause(); }); fecharPdf(); }
const abrirAula = (c, i, arq) => { const a = BIB.cursos[c].aulas[i], ps = a.arqs.filter((x) => x.t === 'pdf'), j = ps.findIndex((x) => (arq ? x.p === arq : P.onde[x.p])); ir('espera'); AU = { c, i, a, pdf: Math.max(0, j) }; ir('aula'); };
T.espera = () => '';
// ---------- Notícias ----------
const FONTES = { google: 'Google Notícias', g1: 'g1 Concursos', educacao: 'Agência Brasil Educação', cert: 'CERT.br, segurança' };
const OFICIAIS = [['Concursos EBSERH / HU Brasil', 'https://www.gov.br/hubrasil/pt-br/acesso-a-informacao/agentes-publicos/concursos-e-selecoes'], ['Diário Oficial da União', 'https://www.in.gov.br/consulta'], ['ENEM, no Inep', 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem']];
const noticiaCfg = () => P.noticias || (FC.termos().length && { termos: FC.termos(), fontes: ['google'] }) || { termos: P.objetivos.includes('Concurso') ? ['concurso público edital'] : P.objetivos.includes('ENEM ou vestibular') ? ['ENEM inscrições'] : ['educação cursos gratuitos'], fontes: P.objetivos.includes('Concurso') ? ['google', 'g1'] : ['google', 'educacao'] };
async function buscarNoticias() {
  const de = P.id, c = noticiaCfg(), meu = (NOT = { itens: [], erros: [], busca: true });
  const pedidos = c.fontes.flatMap((f) => (f === 'google' ? c.termos.map((x) => [f, x]) : [[f, '']])), vistos = new Set(), tudo = [];
  await Promise.all(pedidos.map(async ([f, termo]) => {
    try {
      const { xml } = await api('GET', `noticias/${f}${termo ? '/' + encodeURIComponent(termo) : ''}`), doc = new DOMParser().parseFromString(xml, 'text/xml'), l = [];
      for (const i of doc.querySelectorAll('item')) { const g = (n) => i.getElementsByTagName(n)[0]?.textContent.trim() || '', link = g('link'), fonte = g('source') || FONTES[f], d = new Date(g('pubDate')); let titulo = g('title'); if (titulo.endsWith(' - ' + fonte)) titulo = titulo.slice(0, -fonte.length - 3); if (/^https?:\/\//.test(link) && titulo) l.push({ titulo, link, fonte, data: isNaN(d) ? null : d }); }
      const lim = Date.now() - 45 * 864e5; tudo.push(...l.filter((x) => !x.data || x.data > lim).sort((a, b) => (b.data || 0) - (a.data || 0)).slice(0, 12));
    } catch { meu.erros.push(FONTES[f]); }
  }));
  meu.itens = tudo.filter((x) => { const k = x.titulo.toLowerCase(); return !vistos.has(k) && vistos.add(k); }).sort((a, b) => (b.data || 0) - (a.data || 0)).slice(0, 30); meu.erros = [...new Set(meu.erros)]; meu.busca = false;
  if (V === 'noticias' && P?.id === de && NOT === meu) draw();
}
// ---------- Cópia e celular ----------
const lerCopia = async (f) => { let x; try { x = JSON.parse(await f.text()); } catch { /* cai na mensagem abaixo */ } if (x?.tipo !== 'copia-app-estudos' || !x.perfil) throw new Error('Este arquivo não é uma cópia do app.'); return x.perfil; };
async function trazer(f) {
  try { const { id, versao, senha, temSenha, ...p } = await lerCopia(f); entrar(await api('POST', 'perfis', { ...p, origem: p.origem || id })); persistir(); avisar('Cópia trazida como um perfil novo.'); } catch (e) { avisar(e.message); }
}
// Junta o que a mesma pessoa estudou em outro aparelho. Só aceita cópia que nasceu deste perfil.
async function juntarCopia(f) {
  try { const p = await lerCopia(f); if ((p.origem || p.id) !== (P.origem || P.id)) throw new Error('Esta cópia é de outro perfil. Para usar, saia e escolha o arquivo em "Quem vai estudar?".'); const antes = P.sessoes.length, bib = P.biblioteca; P = { ...N.juntar(P, p), id: P.id, versao: P.versao, origem: P.origem || P.id, temSenha: P.temSenha, ...(bib && { biblioteca: bib }) }; await salvar(); draw(); const n = P.sessoes.length - antes; avisar(n > 0 ? `Pronto: ${n} estudo${n > 1 ? 's' : ''} do outro aparelho entr${n > 1 ? 'aram' : 'ou'} aqui.` : 'Pronto: estava tudo em dia.'); } catch (e) { avisar(e.message); }
}
async function juntarComPc() {
  const end = $('#j-end').value.trim().replace(/^https?:\/\//, ''), cod = $('#j-cod').value; if (!/^[\d.]+(:\d+)?$/.test(end) || cod.replace(/[^a-z0-9]/gi, '').length !== 10) return avisar('Confira o endereço e o código.');
  avisar('Juntando…'); const corpo = JSON.stringify(await cifrar(cod, { perfil: P })), r = JSON.parse(await pedirRede('POST', `http://${end.includes(':') ? end : end + ':8096'}/juntar`, corpo));
  if (r.erro) return avisar(r.erro === 'rede' ? 'Não achei o computador. Os dois estão no mesmo Wi-Fi?' : r.erro);
  const novo = (await decifrar(cod, JSON.parse(r.corpo))).perfil; localStorage.setItem('pc', end); delete novo.temSenha;
  if (P) { P = { ...N.completar(novo), versao: P.versao, temSenha: P.temSenha }; await salvar(); lembrar(); aparencia(); ir('perfil:aparelhos'); }
  else { if (lista.some((x) => x.id === novo.id)) return avisar('Este perfil já está no celular. Entre nele e use Juntar.'); entrar(await api('POST', 'perfis', { ...novo, manterId: true })); }
  avisar('Pronto: tudo junto.');
}
window.voltar = () => { if (!P ? V !== 'entrada' : V !== 'hoje') { ir(!P ? 'entrada' : V === 'foco' || !MAE[V] ? 'hoje' : MAE[V]); return true; } return false; };

// Rodada de revisão ou de questões. O tempo conta no dia, com no máximo 1 min por item.
function rodada(fila, rev) { if (F?.ini) return avisar('Pause ou termine o bloco de foco antes.'); R = { fila, rev, i: 0, certos: 0, seg: 0 }; preparar(); ir('rodada'); }
function preparar() { R.vira = false; R.resp = null; R.desde = Date.now(); R.ordem = (R.fila[R.i]?.o || []).map((_, i) => i).map((i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); }
const contar = (ok) => { R.seg += Math.min(60, (Date.now() - R.desde) / 1000); R.feitos = (R.feitos || 0) + 1; if (ok) R.certos++; };
function fecharRodada() { const r = R; R = null; if (r.feitos && P) { N.registrar(P, { materia: 'revisao', topico: '', min: r.seg / 60, dia: N.iso() }); salvar(); } }

const A = {
  ...C.A, ...D.A, ...LB.A, ...PV.A, ...FC.A, ...AC.A, ...MT.A,
  iaaula: async () => { const m = P.materias.find((x) => x.pasta === BIB.cursos[AU.c].nome), a = AU.a; avisar('Lendo o PDF…'); const x = await textoPdf(); if (x.length < 100) avisar('Este PDF é só imagem. Cole o texto se tiver.'); C.material(m.id, `${m.nome}: ${a.nome}`, x.length < 100 ? '' : x); },
  pasta: async (x) => { PASTA = await api('GET', `perfil/${P.id}/pastas?p=${encodeURIComponent(x)}`); draw(); scrollTo(0, 0); },
  subpasta: (x) => A.pasta(PASTA.pasta.replace(/[\\/]$/, '') + (PASTA.pasta.includes('\\') ? '\\' : '/') + x), fecharpasta: () => { PASTA = null; draw(); },
  usarpasta: () => { P.biblioteca = PASTA.pasta; PASTA = null; BIB = null; mudou(); },
  ligar: (x) => { const [c, i] = x.split(':'), k = BIB.cursos[+c]; let m = mat(i); if (!m) P.materias.push((m = { id: id(), nome: k.nome, grupo: 'Cursos', tipo: 'aulas', ativa: true, peso: 1, feitas: 0 })); m.pasta = k.nome; m.nomes = k.aulas.map((a) => a.nome); m.total = m.nomes.length; m.feitas = Math.min(m.feitas, m.total); m.em = Date.now(); mudou(); avisar('Ligada. Use "Parei aqui" para marcar até onde você já viu.'); },
  parei: (x) => { const [a, n] = x.split(':'), m = mat(a); m.feitas = +n; m.em = Date.now(); mudou(); avisar(+n === 1 ? 'Marcada 1 aula como feita.' : `Marcadas ${n} aulas como feitas.`); },
  aula: (x) => { const [c, i] = x.split(':').map(Number); abrirAula(c, i); },
  aulafoco: async () => { if (!BIB || BIB.erro) await carregarBib(); const c = BIB.cursos.findIndex((k) => k.nome === mat(F.materia).pasta), i = +F.topico - 1; if (c < 0 || !BIB.cursos[c].aulas[i]) return avisar('Não achei o material desta aula.'); abrirAula(c, i); },
  focaraula: (x) => { const t = { materia: x, topico: String(AU.i + 1), nome: AU.a.nome }; F = { ...t, dur: P.bloco * 60, acum: 0, ini: Date.now(), dia: N.iso() }; guardarFoco(); $('[data-f=focaraula]').outerHTML = `<span class="tempo" id="t">${relogio()}</span><button class="go" data-f="parar">Terminar bloco</button>`; },
  voltar15: (x) => { const s = $('#som' + x); s.currentTime = Math.max(0, s.currentTime - 15); },
  veloz: (x, b) => { const [i, v] = x.split(':'); P.ajustes.veloz = +v; $('#som' + i).playbackRate = +v; b.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b)); salvar(); },
  qualpdf: (x) => { AU.pdf = +x; sairAula(); draw(); },
  atualizar: () => { NOT = null; draw(); }, fonte: (x) => { const c = noticiaCfg(); P.noticias = { ...c, fontes: alterna(c.fontes, x) }; NOT = null; mudou(); },
  copia: async () => {
    const antes = P.copiaEm || 0; P.origem ||= P.id; P.copiaEm = Date.now(); P.config = Date.now(); const { temSenha, biblioteca, ...p } = P, t = JSON.stringify({ tipo: 'copia-app-estudos', perfil: p }), nome = `estudos-${P.nome.replace(/[^\p{L}\d]+/gu, '-')}-${N.iso()}`; salvar(); if (CEL) return Android.salvar(nome + '.json', t);
    // No celular, abre a lista de aplicativos: a pessoa manda para si mesma, para o Drive ou para outro aparelho.
    const f = new File([t], nome + '.txt', { type: 'text/plain' }); if (WEB && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Cópia do App de estudos' }); if (V === 'hoje') draw(); return avisar('Cópia enviada.'); } catch (e) { if (e.name === 'AbortError') { P.copiaEm = antes; salvar(); return; } } }
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); l.download = nome + '.json'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); if (V === 'hoje') draw(); avisar('Cópia guardada em Downloads.');
  },
  depoiscopia: () => { localStorage.setItem('copia-depois', Date.now() + 3 * DIA); draw(); },
  questaoruim: (x) => { P.questoes = P.questoes.filter((q) => q.id !== x); tirar(x); delete P.erros[x]; delete P.revisao[x]; P.config = Date.now(); salvar(); avisar('Questão tirada.'); (V === 'sessao' ? A.gprox : A.seguir)(); },
  ligarcel: async () => { LIG = await api('POST', `perfil/${P.id}/celular`, {}); draw(); }, desligarcel: async () => { await api('DELETE', `perfil/${P.id}/celular`); LIG = null; P = N.completar(await api('GET', 'perfil/' + P.id)); draw(); },
  juntarok: juntarComPc,
  revisar: (n) => { const h = N.iso(); rodada(N.devidos(P, h, BQ()).slice(0, +n), true); },
  praticar: (x) => { const [t, n] = x.split(':'); rodada(N.escolher(P, BQ(), t.split(','), +n || 5), false); },
  virar: () => { R.vira = !R.vira; draw(); },
  nota: (x) => { N.responderCartao(P, R.fila[R.i].id, +x, N.iso()); contar(+x > 0); R.i++; preparar(); salvar(); draw(); $('#cartao')?.focus(); },
  responder: (x) => { if (R.resp != null) return; R.resp = +x; N.responderQuestao(P, R.fila[R.i].id, +x === 0, N.iso(), R.rev); contar(+x === 0); salvar(); draw(); $('#prox').focus(); },
  seguir: () => { R.i++; preparar(); draw(); scrollTo(0, 0); },
  tirarcartao: (x) => { if (certeza !== x) { certeza = x; return draw(); } certeza = ''; P.cartoes = P.cartoes.filter((c) => c.id !== x); tirar(x); delete P.revisao[x]; mudou(); },
  depoisversao: () => { localStorage.setItem('pular', NOVA.versao); NOVA = null; draw(); }, ajuda: async () => { if (V === 'aula') sairAula(); if (R) fecharRodada(); await salvar(); location.href = 'manual.html'; }, ir, energia: (x) => { E = x; draw(); }, sair,
  entrar: async (x) => { const p = lista.find((y) => y.id === x); if (p.temSenha) { pedir = p; draw(); $('#senha').focus(); } else entrar(await api('POST', 'entrar', { id: x })); },
  senhaok: async () => entrar(await api('POST', 'entrar', { id: pedir.id, senha: $('#senha').value })), voltarlista: () => { pedir = null; draw(); },
  novo: () => { novo = { nome: '', obj: [], tipo: 'semana', dias: ['1', '2', '3', '4', '5'], min: 30, hora: '19:00', inicio: '', cada: 2, pmin: 15, bloco: 25, jeito: [], trava: [], vezes: 3, foc: [], tri: [], outras: '' }; passo = 0; ir('novo'); $('#n-nome').focus(); },
  avancar: async () => { const s = PASSOS(), ok = s[passo][2]?.() ?? true; if (typeof ok === 'string' && s[passo][2] && (passo || !novo.nome.trim())) return avisar(ok); if (passo < s.length - 1) { passo++; ir('novo'); } else { entrar(await api('POST', 'perfis', montar())); persistir(); } },
  recuar: () => { if (passo) { passo--; ir('novo'); } else { novo = null; ir('entrada'); } },
  aulaja: async (x) => { focar(N.agora(P, N.iso(), E, BQ()), +x); if (F) await A.aulafoco(); },
  focar: (x) => focar(N.agora(P, N.iso(), E, BQ()), +x),
  abrirtopico: (x) => { if (D.tem(x.split(':')[1])) return D.A.guiar(x); const [a, b] = x.split(':'), t = mat(a).topicos.find((y) => y.id === b); focar({ materia: a, topico: b, nome: t.nome }, P.bloco); },
  pausa: () => { if (F.ini) { F.acum = decorrido(); F.ini = null; } else F.ini = Date.now(); guardarFoco(); draw(); },
  parar: encerrar,
  registrar: (x) => { const aula = mat(F.materia)?.tipo === 'aulas' ? { ...F } : null; N.registrar(P, { materia: F.materia, topico: F.topico, min: decorrido() / 60, dia: F.dia, concluiu: !!x }); const tp = { id: F.topico, nome: F.nome }; F = null; guardarFoco(); salvar(); E = 'normal'; if (BQ().questoes.some((q) => q.topico === tp.id)) { fixar = tp; return ir('fixar'); } if (aula) { lembra = aula; return ir('recordar'); } ir('hoje'); avisar('Estudo registrado.'); },
  descartar: () => { F = null; guardarFoco(); ir('hoje'); },
  trilha: (x) => { const [a, p] = x.split(':'); porTrilha(TRI.find((y) => y.id === a), p); mudou(); avisar('Matéria adicionada.'); },
  maismateria: (pl) => { const nome = $('#nm-nome').value.trim(), tot = Math.floor(+$('#nm-tot').value), tp = linhas('#nm-ass'); if (!nome) return avisar('Escreva o nome da matéria.'); if (!tp.length && !(tot > 0)) return avisar('Coloque os assuntos ou o total de aulas.');
    P.materias.push({ id: id(), nome, grupo: 'Minhas matérias', ativa: true, peso: 1, ...(pl && { plano: pl }), ...(tp.length ? { tipo: 'topicos', topicos: tp } : { tipo: 'aulas', total: tot, feitas: 0 }) }); mudou(); ir('materia:' + P.materias.at(-1).id); },
  maistopicos: (x) => { mat(x).topicos.push(...linhas('#na-' + x)); mudou(); },
  tirartopico: (x) => { if (certeza !== x) { certeza = x; return draw(); } certeza = ''; const [a, b] = x.split(':'), m = mat(a); m.topicos = m.topicos.filter((t) => t.id !== b); tirar(b); delete P.aulas[b]; mudou(); ir('materia:' + a); },
  pausar: (x) => { mat(x).ativa = !mat(x).ativa; mudou(); },
  apagarmateria: (x) => { if (certeza !== x) { certeza = x; return draw(); } if (F?.materia === x) { F = null; guardarFoco(); } P.materias = P.materias.filter((m) => m.id !== x); tirar(x); certeza = ''; P.config = Date.now(); salvar(); ir('materias'); },
  ndias: (x) => { novo.dias = [...x]; draw(); }, trava: (x) => { P.trava = alterna(P.trava || [], x); mudou(); },
  rotina: (x) => { if (x === 'livre') P.rotina.livre ||= { vezes: 3, min: 30, hora: '' }; else delete P.rotina.livre; const v = { min: 15, hora: '' }; P.rotina.ciclo = x === 'plantao' ? P.rotina.ciclo || { inicio: N.iso(), cada: 2, util: v, livre: { min: 30, hora: '' }, depois: { min: 0, hora: '' } } : null; mudou(); },
  bloco: (x) => { P.bloco = +x; mudou(); }, jeito: (x) => { P.jeito = alterna(P.jeito, x); mudou(); },
  letra: (x) => { P.ajustes.letra = +x; aparencia(); mudou(); }, tema: (x) => { P.ajustes.tema = x; aparencia(); mudou(); },
  maisdata: () => { const nome = $('#d-nome').value.trim(), data = $('#d-data').value; if (!nome || !N.dataValida(data)) return avisar('Preencha o nome e a data.'); P.datas.push({ id: id(), nome, data }); mudou(); },
  tirardata: (x) => { P.datas = P.datas.filter((d) => d.id !== x); tirar(x); mudou(); },
  senha: async () => { const nova = $('#s-nova').value; if (nova.length < 4) return avisar('Use pelo menos 4 caracteres.'); const r = await api('PUT', `perfil/${P.id}/senha`, { nova }); P.versao = r.versao; P.temSenha = true; draw(); avisar('Senha salva.'); },
  semsenha: async () => { const r = await api('PUT', `perfil/${P.id}/senha`, {}); P.versao = r.versao; P.temSenha = false; draw(); avisar('Senha retirada.'); },
  apagarperfil: async () => { if (certeza !== 'perfil') { certeza = 'perfil'; return draw(); } await api('DELETE', 'perfil/' + P.id); F = null; guardarFoco(); await sair(); avisar('Perfil enviado para a lixeira do app.'); },
};
// Ação ou tela com nome repetido entre os arquivos some sem aviso: o teste visual confere esta lista.
document.documentElement.dataset.repetidas = [C, D, LB, PV, FC, AC].flatMap((M) => [...Object.keys(M.A).filter((k) => A[k] !== M.A[k]), ...Object.keys(M.T).filter((k) => T[k] !== M.T[k])]).join();
document.addEventListener('click', async (ev) => {
  const s = ev.target.closest('summary'); if (s?.parentElement.dataset.id) { const i = s.parentElement.dataset.id; abertos.has(i) ? abertos.delete(i) : abertos.add(i); }
  const b = ev.target.closest('[data-f]'); if (!b) return; const [f, k] = b.dataset.f.split(':'), x = b.dataset.x;
  try {
    if (f === 'nm') { novo[k] = alterna(novo[k], x); draw(); } else if (f === 'n1') { novo[k] = x; draw(); } else if (f === 'peso') { mat(k).peso = +x; mudou(); } else if (f === 'comp') C.comp(k, x); else await A[f](x, b);
  } catch (e) { avisar(e.message); }
});
document.addEventListener('input', (ev) => { const k = ev.target.dataset.n; if (k) novo[k] = ev.target.value; if (k === 'outras') $('#n-fim').innerHTML = fimNovo(); if (ev.target.dataset.g) C.digitar(ev.target); });
document.addEventListener('keydown', (ev) => { if (P && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); return ir('buscar'); } if (P && ['sessao', 'rodada', 'prova', 'recordar'].includes(V) && !/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(ev.target.tagName) || (P && ['sessao', 'rodada', 'prova', 'recordar'].includes(V) && /^[1-5]$/.test(ev.key) && ev.target.tagName !== 'TEXTAREA')) { const n = +ev.key, b = n ? document.querySelectorAll('.op')[n - 1] : ev.key === 'Enter' ? $('.go') : null; if (b && !b.disabled) { ev.preventDefault(); b.click(); return; } } if (V === 'aula' && !/INPUT|TEXTAREA|AUDIO/.test(ev.target.tagName) && /^Arrow(Left|Right)$/.test(ev.key)) $('#pdf').mover?.(ev.key === 'ArrowRight' ? 1 : -1); if (ev.key === 'Enter' && (ev.target.id === 'senha' || ev.target.id === 'n-nome')) $('.go').click(); });
document.addEventListener('change', (ev) => {
  const e = ev.target; if (e.id === 'trazer') return trazer(e.files[0]); if (e.id === 'juntarcopia') return e.files[0] && juntarCopia(e.files[0]); if (!e.dataset.c) return; const focado = document.activeElement?.dataset?.c, volta = () => focado && document.querySelector(`[data-c="${CSS.escape(focado)}"]`)?.focus(); if (C.mudar(e)) return volta();
  const [a, b, c] = e.dataset.c.split(':'), v = e.value, num = (mi, ma) => Math.min(ma, Math.max(mi, Math.round(+v) || 0)), slot = (o, k) => { o[k] = k === 'min' ? num(0, 600) : v; };
  if (a === 't') { const t = mat(b).topicos.find((x) => x.id === c); if (e.checked) t.feito = N.iso(); else { delete t.feito; delete t.visto; } t.em = Date.now(); }
  else if (a === 'm') { const m = mat(b); if (c === 'total') { m.total = num(1, 5000); m.feitas = Math.min(m.feitas, m.total); m.em = Date.now(); } else if (c === 'feitas') { m.feitas = num(0, m.total); m.em = Date.now(); } else if (c === 'prazo') m.prazo = v; else if (v.trim()) m.nome = v.trim(); }
  else if (a === 'c') { if (b === 'cada') P.rotina.ciclo.cada = num(2, 14); else if (N.dataValida(v)) P.rotina.ciclo.inicio = v; }
  else if (a === 'lv') P.rotina.livre[b] = b === 'hora' ? v : b === 'vezes' ? num(1, 7) : num(5, 600);
  else if (a === 'cc') slot(P.rotina.ciclo[b], c); else if (a === 's') slot(P.rotina.semana[+b], c);
  else if (a === 'nota') { if (P.erros[b]) { P.erros[b].nota = v.trim(); P.erros[b].em = Date.now(); } } else if (a === 'lembrete') P.ajustes.lembrete = e.checked; else if (a === 'termos') { P.noticias = { ...noticiaCfg(), termos: v.split('\n').map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 5) }; NOT = null; } else if (a === 'feriados') P.rotina.feriados = e.checked; else if (a === 'nome' && v.trim()) P.nome = v.trim();
  mudou(); volta();
});
setInterval(() => { C.pulso(); D.pulso(); if (!F?.ini || F.fim) return; if (decorrido() >= F.dur) { if (!CEL) tocar(); return encerrar(); } if ($('#t')) $('#t').textContent = relogio(); document.title = `${relogio()} · ${F.nome}`; }, 500);
let hojeVisto = N.iso(); document.addEventListener('visibilitychange', () => { if (document.hidden) C.saindo(); if (!document.hidden && N.iso() !== hojeVisto) { hojeVisto = N.iso(); if (V === 'hoje' || V === 'painel') draw(); } });

try { lista = await api('GET', 'perfis'); const u = lista.find((p) => p.id === localStorage.getItem('ultimo')); if (u && !u.temSenha) entrar(await api('POST', 'entrar', { id: u.id })); else { if (u) pedir = u; draw(); } } catch (e) { draw(); avisar(e.message); }
if (!SOLO) api('GET', 'versao/nova').then(({ nova }) => { if (nova && localStorage.getItem('pular') !== nova.versao) { NOVA = nova; if (P && V === 'hoje') draw(); } }).catch(() => {});
if (WEB) { navigator.serviceWorker?.register('sw.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {}); }
