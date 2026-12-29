// Peças de tela sem estado: recebem dados e devolvem HTML. Todo texto da pessoa passa por escapar().
import * as nucleo from './nucleo.js';

export const $ = (q) => document.querySelector(q);
/** Troca os sinais que o navegador leria como código. */
export const escapar = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
/** Como escapar(), mas mantém <b> e <br>, usados nas aulas. */
export const rico = (t) => escapar(t).replace(/&lt;(\/?b|br)&gt;/g, '<$1>');
export const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
/** "2027-03-12" vira "12/03/2027". */
export const dataBr = (s) => (nucleo.dataValida(s) ? s.split('-').reverse().join('/') : 'sem data');
/** 90 vira "1h30". */
export const horasMinutos = (n) =>
  n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, '0') : ''}`;
export const novoId = () => Math.random().toString(36).slice(2, 10);
/** Botões de escolha. acao recebe o valor tocado; atual pode ser um valor ou uma lista. */
export const chips = (acao, opcoes, atual) =>
  `<div class="row">${opcoes.map(([v, t]) => `<button class="chip" data-f="${acao}" data-x="${escapar(v)}" aria-pressed="${Array.isArray(atual) ? atual.includes(v) : String(v) === String(atual)}">${escapar(t)}</button>`).join('')}</div>`;
export const iguais = (a) => a.map((x) => [x, x]);
export const linhaDeLista = (t, s, d = '') =>
  `<div class="li"><div><h3>${t}</h3><small>${s}</small></div><span>${d}</span></div>`;
export const barra = (n) => `<div class="bar"><i style="width:${n}%"></i></div>`;
export const campo = (t, c, tipo, v, x = '') =>
  `<label>${t}<input type="${tipo}" data-c="${c}" value="${escapar(v)}" ${x}></label>`;
export const LUMINARIA = `<svg viewBox="0 0 420 360" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#ffc79f" stop-opacity=".75"/><stop offset="1" stop-color="#ffc79f" stop-opacity=".12"/></linearGradient></defs><path d="M176 128 60 312H372L262 104Z" fill="url(#g)"/><path d="M-1600 312H420V360H-1600Z" fill="#08303a"/><ellipse cx="216" cy="313" rx="150" ry="9" fill="#ffc79f" opacity=".5"/><path d="M356 306 384 178 262 62" fill="none" stroke="#e8f3f1" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="384" cy="178" r="11" fill="#ff8a5c"/><path d="M312 312q0-20 44-20t44 20Z" fill="#ff8a5c"/><path d="M168 126Q170 48 238 44 276 60 270 104Z" fill="#ff8a5c"/><path d="M168 126Q170 48 238 44 200 64 196 120Z" fill="#ffb08e"/><path d="M168 126 270 104 266 116 176 136Z" fill="#fff1e4"/><rect x="104" y="284" width="188" height="28" rx="5" fill="#c2371d"/><path d="M118 289H292V307H118Z" fill="#fff1e4"/><rect x="122" y="258" width="160" height="26" rx="5" fill="#5fa8ad"/><path d="M122 263H268V279H122Z" fill="#fff"/><path d="M112 256Q156 232 200 252 244 232 288 256L282 260Q244 242 200 260 156 242 118 260Z" fill="#fff"/><path d="M200 252Q244 232 288 256L282 260Q244 242 200 260Z" fill="#d5e8e8"/></svg>`;

/** Põe o item na lista, ou tira se já estiver. */
export const alterna = (lista, item) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);
