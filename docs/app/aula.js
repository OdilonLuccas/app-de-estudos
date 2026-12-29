// Leitor de PDF e tocador de áudio, com a posição guardada.
let pdf = null;
let tarefa = null;
export const fecharPdf = () => {
  tarefa?.cancel();
  tarefa = null;
  pdf?.destroy();
  pdf = null;
};
export async function abrirPdf(caixa, url, { pagina = 1, zoom = 1, aoMudar }) {
  fecharPdf();
  caixa.innerHTML = '<p role="status">Abrindo o PDF…</p>';
  const L = await import('/pdf/pdf.min.mjs');
  L.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';
  const meu = (pdf = await L.getDocument({
    url,
    cMapUrl: '/pdf/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdf/standard_fonts/',
    isEvalSupported: false,
  }).promise);
  if (!caixa.isConnected) return fecharPdf();
  caixa.innerHTML =
    '<div class="row barra"><button class="alt" data-pg="-1">Anterior</button><span id="pg"></span><button class="go" data-pg="1">Próxima página</button><button class="alt" data-zm="-1" aria-label="Diminuir">A−</button><button class="alt" data-zm="1" aria-label="Aumentar">A+</button></div><div class="folha"><canvas></canvas></div>';
  const canvas = caixa.querySelector('canvas');
  const folha = caixa.querySelector('.folha');
  let p = Math.min(Math.max(1, pagina), meu.numPages);
  let z = zoom;
  const pintar = async () => {
    if (meu !== pdf) return;
    tarefa?.cancel();
    const pg = await meu.getPage(p);
    const larg = pg.getViewport({ scale: 1 }).width;
    const v = pg.getViewport({ scale: ((folha.clientWidth || 800) / larg) * z });
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = v.width * d;
    canvas.height = v.height * d;
    canvas.style.width = v.width + 'px';
    const minha = (tarefa = pg.render({
      canvasContext: canvas.getContext('2d'),
      viewport: v,
      transform: d === 1 ? null : [d, 0, 0, d, 0, 0],
    }));
    try {
      await minha.promise;
    } catch (e) {
      if (e.name !== 'RenderingCancelledException') throw e;
      return;
    }
    caixa.querySelector('#pg').textContent = `Página ${p} de ${meu.numPages}`;
    canvas.dataset.pronta = p;
    aoMudar({ pg: p, z, total: meu.numPages });
  };
  const mover = (n) => {
    const q = Math.min(meu.numPages, Math.max(1, p + n));
    if (q !== p) {
      p = q;
      folha.scrollTop = 0;
      pintar();
    }
  };
  caixa.onclick = (e) => {
    const b = e.target.closest('[data-pg],[data-zm]');
    if (!b) return;
    if (b.dataset.pg) mover(+b.dataset.pg);
    else {
      z = Math.min(3, Math.max(0.5, z + 0.25 * +b.dataset.zm));
      pintar();
    }
  };
  caixa.mover = mover;
  await pintar();
}
// Texto do PDF aberto, para montar o pedido de questões.
export async function textoPdf(limite = 24000) {
  let t = '';
  for (let i = 1; pdf && i <= pdf.numPages && t.length < limite; i++)
    t +=
      (await (await pdf.getPage(i)).getTextContent()).items.map((x) => x.str + (x.hasEOL ? '\n' : ' ')).join('') + '\n';
  return t
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
    .slice(0, limite);
}
