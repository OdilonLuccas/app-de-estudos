// Ir ou fazer (Ctrl+K): uma caixa que leva a qualquer tela, matéria ou assunto e faz as tarefas mais comuns.
// Também mostra a lista de atalhos do teclado (tecla ?).
import { ICONES, paginas } from './menu.js';
import { escapar } from './html.js';

const MAXIMO = 9;
const TECLAS = [
  ['Ctrl + K', 'Ir ou fazer qualquer coisa'],
  ['?', 'Mostrar estes atalhos'],
  ['1 a 5', 'Escolher a resposta de uma questão'],
  ['Espaço', 'Virar o cartão, ou pausar o cronômetro'],
  ['1, 2, 3', 'No cartão virado: não, quase, sim'],
  ['Enter', 'Continuar'],
  ['← e →', 'Mudar de página no material'],
  ['Esc', 'Fechar a janela aberta'],
];
/** Sem acento e sem maiúscula, para "acao" achar "Ação". */
export const simples = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Ordena o que combina com o texto: começo do nome, começo de palavra, resto. Todas as palavras precisam aparecer. */
export function combinar(itens, texto) {
  const procura = simples(texto).trim();
  const palavras = procura.split(/\s+/).filter(Boolean);
  if (!palavras.length) return itens.filter((i) => i.inicio);
  return itens
    .map((i) => {
      const nome = simples(i.nome);
      const tudo = `${nome} ${simples(i.onde)} ${simples(i.palavras)}`;
      if (!palavras.every((p) => tudo.includes(p))) return null;
      const nota = nome.startsWith(procura)
        ? 0
        : ` ${nome}`.includes(` ${procura}`)
          ? 1
          : nome.includes(procura)
            ? 2
            : 3;
      return { i, nota };
    })
    .filter(Boolean)
    .sort((a, b) => a.nota - b.nota)
    .map((x) => x.i);
}

export function atalhos(ctx) {
  const janela = document.createElement('dialog');
  janela.className = 'janela ir';
  document.body.append(janela);
  janela.addEventListener('click', (ev) => ev.target === janela && janela.close());
  let itens = [];
  let escolhido = 0;

  const fazer = (nome, icone, f, x = '', extra = {}) => ({ nome, icone, f, x, onde: 'Fazer', ...extra });
  function reunir() {
    const p = ctx.perfil;
    const n = ctx.paraRever();
    return [
      ...(ctx.telasDeAula.aberta() ? [fazer('Continuar a aula', 'hoje', 'continuaraula', '', { inicio: true })] : []),
      ...(ctx.bloco ? [fazer('Voltar ao cronômetro', 'foco', 'ir', 'foco', { inicio: true })] : []),
      ...(n
        ? [
            fazer(`Revisar ${n} ${n > 1 ? 'itens' : 'item'}`, 'praticar', 'revisar', n, {
              inicio: true,
              palavras: 'cartoes',
            }),
          ]
        : []),
      ...(ctx.bloco
        ? []
        : [
            fazer(`Cronômetro de ${p.bloco} min`, 'foco', 'focar', p.bloco, {
              inicio: true,
              palavras: 'foco pomodoro tempo estudar',
            }),
          ]),
      fazer('Nova anotação', 'caderno', 'novanota', '', { inicio: true, palavras: 'escrever caderno resumo' }),
      fazer('Fazer um simulado', 'praticar', 'ir', 'praticar:simulado', { palavras: 'prova' }),
      fazer('Rever meus erros', 'praticar', 'ir', 'praticar:erros'),
      fazer('Adicionar matéria', 'materias', 'ir', 'adicionar', { palavras: 'nova criar' }),
      fazer('Conforto de leitura', 'conforto', 'conforto', '', {
        inicio: true,
        palavras: 'letra tamanho fonte contraste cores escuro claro acessibilidade',
      }),
      fazer('Atalhos do teclado', 'ajuda', 'verteclas', '', { palavras: 'teclas ajuda' }),
      fazer('Ajuda e manual', 'ajuda', 'ajuda'),
      fazer('Mudar minha rotina', 'perfil', 'ir', 'perfil:rotina', { palavras: 'plantao horario dias' }),
      fazer('Cópia de segurança e celular', 'perfil', 'ir', 'perfil:aparelhos', {
        palavras: 'backup conectar guardar',
      }),
      ...paginas(ctx.comLaboratorio()).map(([x, nome]) => ({
        nome,
        icone: x,
        f: 'ir',
        x,
        onde: 'Ir para',
        inicio: true,
      })),
      ...p.materias.flatMap((m) => [
        { nome: m.nome, icone: 'materias', f: 'ir', x: 'materia:' + m.id, onde: 'Matéria' },
        ...(m.topicos || []).map((t) => ({
          nome: t.nome,
          icone: 'materias',
          f: 'ir',
          x: `topico:${m.id}:${t.id}`,
          onde: m.nome,
        })),
      ]),
    ];
  }
  const caixa = () => janela.querySelector('input');
  function pintar() {
    const texto = caixa().value.trim();
    const achados = combinar(itens, texto).slice(0, texto ? MAXIMO : 30);
    if (texto)
      achados.push({
        nome: `Buscar "${texto}" em tudo`,
        icone: 'buscar',
        f: 'buscartudo',
        x: texto,
        onde: 'Anotações, questões e aulas',
      });
    escolhido = Math.min(escolhido, achados.length - 1);
    janela.querySelector('#ir-lista').innerHTML = achados
      .map(
        (i, k) =>
          `<div class="ir-item" role="option" id="ir-${k}" aria-selected="${k === escolhido}" data-f="${i.f}" data-x="${escapar(i.x)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[i.icone] || ICONES.mais}"/></svg><b>${escapar(i.nome)}</b><small>${escapar(i.onde)}</small></div>`,
      )
      .join('');
    caixa().setAttribute('aria-activedescendant', 'ir-' + escolhido);
    janela.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }
  function abrir() {
    if (!ctx.perfil || janela.open) return;
    itens = reunir();
    escolhido = 0;
    janela.setAttribute('aria-label', 'Ir ou fazer');
    janela.innerHTML = `<input type="text" role="combobox" aria-expanded="true" aria-controls="ir-lista" aria-autocomplete="list" aria-label="O que você quer fazer?" autocomplete="off" spellcheck="false" placeholder="O que você quer fazer? Ex.: revisar, simulado, crase"><div id="ir-lista" role="listbox" aria-label="Opções"></div><p class="ir-pe"><span><kbd>↑</kbd> <kbd>↓</kbd> escolher</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> fechar</span></p>`;
    caixa().addEventListener('input', () => {
      escolhido = 0;
      pintar();
    });
    pintar();
    janela.showModal();
    caixa().focus();
  }
  function teclas() {
    janela.setAttribute('aria-label', 'Atalhos do teclado');
    janela.innerHTML = `<div class="ir-teclas"><div class="row entre"><h2>Atalhos do teclado</h2><button class="alt" data-f="irfechar">Fechar</button></div><dl>${TECLAS.map(([k, t]) => `<div><dt><kbd>${k}</kbd></dt><dd>${t}</dd></div>`).join('')}</dl></div>`;
    if (!janela.open) janela.showModal();
  }
  janela.addEventListener('keydown', (ev) => {
    if (!caixa()) return;
    const total = janela.querySelectorAll('.ir-item').length;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      escolhido = (escolhido + (ev.key === 'ArrowDown' ? 1 : total - 1)) % total;
      pintar();
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      janela.querySelector('[aria-selected=true]')?.click();
    }
  });
  // Escolher fecha a janela antes de a ação desenhar a tela nova.
  janela.addEventListener('click', (ev) => ev.target.closest('.ir-item') && janela.close());
  return {
    telas: {},
    acoes: { irfazer: abrir, irfechar: () => janela.close(), verteclas: teclas },
  };
}
