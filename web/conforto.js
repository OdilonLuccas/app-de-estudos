// Conforto de leitura: letra, cores, contraste, espaço e movimento, num painel que abre por cima de qualquer tela.
// Fica guardado no perfil. Antes de haver um perfil, fica neste navegador e passa para o perfil novo.
import { chips } from './html.js';

const LUGAR = 'conforto';
const LETRAS = [
  [16, 'Normal'],
  [18, 'Grande'],
  [20, 'Maior'],
  [23, 'Enorme'],
];
const CORES = [
  ['', 'Automático'],
  ['light', 'Claro'],
  ['dark', 'Escuro'],
];
const CHAVES = [
  ['contraste', 'Contraste forte', 'Letras e linhas mais marcadas.'],
  ['espaco', 'Mais espaço no texto', 'Linhas, letras e palavras mais separadas.'],
  ['calma', 'Sem movimento', 'Tira as animações.'],
];

function guardado() {
  try {
    return JSON.parse(localStorage.getItem(LUGAR)) || {};
  } catch {
    return {};
  }
}
/** O que a pessoa escolheu antes de criar o perfil. */
export const confortoGuardado = guardado;

export function aplicarConforto(ajustes) {
  const a = ajustes || guardado();
  const raiz = document.documentElement;
  raiz.style.fontSize = (a.letra || 16) + 'px';
  if (a.tema) raiz.dataset.theme = a.tema;
  else delete raiz.dataset.theme;
  for (const [nome] of CHAVES) raiz.toggleAttribute('data-' + nome, !!a[nome]);
}

export function conforto(ctx) {
  const janela = document.createElement('dialog');
  janela.className = 'janela';
  janela.setAttribute('aria-labelledby', 'cf-titulo');
  document.body.append(janela);
  janela.addEventListener('click', (ev) => ev.target === janela && janela.close());

  const atual = () => ctx.perfil?.ajustes || guardado();
  const pecas = (a) => `<small>Tamanho da letra</small>${chips('letra', LETRAS, a.letra || 16)}
<small>Cores</small>${chips('tema', CORES, a.tema || '')}
<div>${CHAVES.map(
    ([k, nome, dica]) =>
      `<button class="chave" role="switch" aria-checked="${!!a[k]}" data-f="cfchave" data-x="${k}"><span><b>${nome}</b><small>${dica}</small></span><i aria-hidden="true"></i></button>`,
  ).join('')}</div>`;
  const pintar = () => {
    janela.innerHTML = `<div class="row entre"><h2 id="cf-titulo">Conforto de leitura</h2><button class="alt" data-f="cffechar">Fechar</button></div>
<p class="amostra">Este texto muda junto, para você ver como fica.</p><div class="stackd">${pecas(atual())}</div>`;
  };
  const mudar = (nome, valor) => {
    const a = atual();
    a[nome] = valor;
    if (!ctx.perfil) localStorage.setItem(LUGAR, JSON.stringify(a));
    aplicarConforto(a);
    if (ctx.perfil) ctx.mudou();
    if (!janela.open) return;
    const { f, x } = document.activeElement?.dataset || {};
    pintar();
    if (f) janela.querySelector(`[data-f="${f}"][data-x="${x}"]`)?.focus();
  };
  return {
    /** As mesmas escolhas, para a tela Perfil. */
    pecas: () => pecas(atual()),
    telas: {},
    acoes: {
      conforto: () => {
        pintar();
        if (!janela.open) janela.showModal();
      },
      cffechar: () => janela.close(),
      cfchave: (k) => mudar(k, !atual()[k]),
      letra: (x) => mudar('letra', +x),
      tema: (x) => mudar('tema', x),
    },
  };
}
