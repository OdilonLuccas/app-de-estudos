// Ouvir: lê a aula, a explicação ou o cartão em voz alta, com a voz do próprio aparelho (funciona sem internet).
// Sem voz em português instalada, o botão não aparece.
const sintese = 'speechSynthesis' in window ? speechSynthesis : null;
const LUGAR = 'ouvir-sempre';
const PEDACO = 220; // o Chrome para sozinho no meio de falas muito longas

const voz = () =>
  sintese
    ?.getVoices()
    .filter((v) => /^pt(-|_|$)/i.test(v.lang))
    .sort(
      (a, b) =>
        /BR/i.test(b.lang) - /BR/i.test(a.lang) ||
        /google|natural|online/i.test(b.name) - /google|natural|online/i.test(a.name),
    )[0];

/** Junta frases em pedaços curtos, sem cortar frase no meio. */
export function pedacos(texto) {
  const saida = [];
  for (const linha of String(texto).split('\n'))
    for (const frase of linha.match(/[^.!?…]+[.!?…]*\s*/g) || []) {
      const ultimo = saida.at(-1);
      if (ultimo && ultimo.length + frase.length < PEDACO) saida[saida.length - 1] += ' ' + frase;
      else if (frase.trim()) saida.push(frase);
    }
  return saida.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export function ouvir(ctx) {
  let falando = false;
  let vez = 0;
  const sempre = () => localStorage.getItem(LUGAR) === '1';
  const marcar = () => {
    for (const b of document.querySelectorAll('[data-f=ouvir]')) {
      b.textContent = falando ? 'Parar de ler' : 'Ouvir';
      b.setAttribute('aria-pressed', String(falando));
    }
  };
  const parar = () => {
    vez++;
    falando = false;
    sintese?.cancel();
    marcar();
  };
  function textoDaTela() {
    const onde = document.querySelector('[data-ouvir]');
    if (!onde) return '';
    const copia = onde.cloneNode(true);
    copia.querySelectorAll('.row, textarea, svg, summary, .mudo').forEach((e) => e.remove());
    // Cada bloco vira uma linha, para a voz fazer a pausa.
    copia.querySelectorAll('p, h1, h2, h3, li, small, button, div').forEach((e) => e.append('\n'));
    return copia.textContent;
  }
  function ler(texto = textoDaTela()) {
    parar();
    const v = voz();
    const partes = pedacos(texto);
    if (!v || !partes.length) return;
    const minha = ++vez;
    falando = true;
    marcar();
    partes.forEach((p, i) => {
      const fala = new SpeechSynthesisUtterance(p);
      fala.voice = v;
      fala.lang = v.lang;
      fala.rate = ctx.perfil?.ajustes.fala || 1;
      const fim = () => minha === vez && parar();
      if (i === partes.length - 1) fala.onend = fim;
      fala.onerror = fim;
      sintese.speak(fala);
    });
  }
  // As vozes chegam um pouco depois da página.
  sintese?.addEventListener?.('voiceschanged', () => document.documentElement.toggleAttribute('data-tem-voz', !!voz()));
  document.documentElement.toggleAttribute('data-tem-voz', !!voz());
  addEventListener('pagehide', () => sintese?.cancel());
  let anterior = '';
  return {
    /** Os botões; seguir mostra também "Ler cada passo", para a aula guiada. */
    botoes: (seguir) =>
      `<div class="ouvir mudo"><button class="alt" data-f="ouvir" aria-pressed="${falando}">${falando ? 'Parar de ler' : 'Ouvir'}</button>${seguir ? `<button class="chip" data-f="ouvirsempre" aria-pressed="${sempre()}">Ler cada passo</button>` : ''}</div>`,
    /** Depois de desenhar: trocou o texto, a leitura antiga para; com "Ler cada passo", a nova começa. */
    depois(tela) {
      const texto = textoDaTela();
      if (texto === anterior) return;
      // Ao abrir mais um passo ou a resposta, lê só o que apareceu agora.
      const jaLidas = new Set(anterior.split('\n').map((l) => l.trim()));
      const novas = texto.split('\n').filter((l) => !jaLidas.has(l.trim()));
      anterior = texto;
      if (falando) parar();
      if (tela === 'sessao' && sempre()) ler(novas.join('\n'));
    },
    telas: {},
    acoes: {
      ouvir: () => (falando ? parar() : ler()),
      ouvirsempre: () => {
        localStorage.setItem(LUGAR, sempre() ? '0' : '1');
        document
          .querySelectorAll('[data-f=ouvirsempre]')
          .forEach((b) => b.setAttribute('aria-pressed', String(sempre())));
        sempre() ? ler() : parar();
      },
    },
  };
}
