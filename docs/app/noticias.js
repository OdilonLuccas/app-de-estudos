// Notícias e editais: busca nas fontes escolhidas, junta, tira repetidas e mostra as mais novas.
import * as nucleo from './nucleo.js';
import { alterna, chips, dataBr, escapar, linhaDeLista } from './html.js';

const FONTES = {
  google: 'Google Notícias',
  g1: 'g1 Concursos',
  educacao: 'Agência Brasil Educação',
  cert: 'CERT.br, segurança',
};
const OFICIAIS = [
  [
    'Concursos EBSERH / HU Brasil',
    'https://www.gov.br/hubrasil/pt-br/acesso-a-informacao/agentes-publicos/concursos-e-selecoes',
  ],
  ['Diário Oficial da União', 'https://www.in.gov.br/consulta'],
  ['ENEM, no Inep', 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem'],
];

export function leitorDeNoticias(ctx) {
  let noticias = null; // null: ainda não buscou
  const preferencias = () =>
    ctx.perfil.noticias ||
    (ctx.termosDoFoco().length && { termos: ctx.termosDoFoco(), fontes: ['google'] }) || {
      termos: ctx.perfil.objetivos.includes('Concurso')
        ? ['concurso público edital']
        : ctx.perfil.objetivos.includes('ENEM ou vestibular')
          ? ['ENEM inscrições']
          : ['educação cursos gratuitos'],
      fontes: ctx.perfil.objetivos.includes('Concurso') ? ['google', 'g1'] : ['google', 'educacao'],
    };
  async function buscarNoticias() {
    const de = ctx.perfil.id;
    const c = preferencias();
    const meu = (noticias = { itens: [], erros: [], busca: true });
    const pedidos = c.fontes.flatMap((f) => (f === 'google' ? c.termos.map((x) => [f, x]) : [[f, '']]));
    const vistos = new Set();
    const tudo = [];
    await Promise.all(
      pedidos.map(async ([f, termo]) => {
        try {
          const { xml } = await ctx.api('GET', `noticias/${f}${termo ? '/' + encodeURIComponent(termo) : ''}`);
          const doc = new DOMParser().parseFromString(xml, 'text/xml');
          const l = [];
          for (const i of doc.querySelectorAll('item')) {
            const g = (n) => i.getElementsByTagName(n)[0]?.textContent.trim() || '';
            const link = g('link');
            const fonte = g('source') || FONTES[f];
            const d = new Date(g('pubDate'));
            let titulo = g('title');
            if (titulo.endsWith(' - ' + fonte)) titulo = titulo.slice(0, -fonte.length - 3);
            if (/^https?:\/\//.test(link) && titulo) l.push({ titulo, link, fonte, data: isNaN(d) ? null : d });
          }
          const lim = Date.now() - 45 * 864e5;
          tudo.push(
            ...l
              .filter((x) => !x.data || x.data > lim)
              .sort((a, b) => (b.data || 0) - (a.data || 0))
              .slice(0, 12),
          );
        } catch {
          meu.erros.push(FONTES[f]);
        }
      }),
    );
    meu.itens = tudo
      .filter((x) => {
        const k = x.titulo.toLowerCase();
        return !vistos.has(k) && vistos.add(k);
      })
      .sort((a, b) => (b.data || 0) - (a.data || 0))
      .slice(0, 30);
    meu.erros = [...new Set(meu.erros)];
    meu.busca = false;
    if (ctx.tela === 'noticias' && ctx.perfil?.id === de && noticias === meu) ctx.desenhar();
  }
  const limpar = () => {
    noticias = null;
  };
  const telas = {
    noticias() {
      const c = preferencias();
      const h = nucleo.iso();
      const ps = nucleo
        .prazos(ctx.perfil, h)
        .filter((x) => x.tipo !== 'tarefa')
        .slice(0, 6);
      return `<h1>Notícias e editais</h1><section class="stackd"><div class="row"><button class="go" data-f="atualizar">Atualizar</button><span class="sub" role="status">${!noticias || noticias.busca ? 'Buscando…' : noticias.erros.length ? 'Sem resposta agora: ' + noticias.erros.map(escapar).join(', ') : ''}</span></div><div>${(noticias?.itens || []).map((x) => `<div class="li not"><div><a href="${escapar(x.link)}" target="_blank" rel="noopener noreferrer">${escapar(x.titulo)}</a><br><small>${escapar(x.fonte)}, ${x.data ? x.data.toLocaleDateString('pt-BR') : 'sem data'}</small></div><span></span></div>`).join('') || (noticias && !noticias.busca ? '<p>Nada para mostrar. Confira a internet ou mude os assuntos.</p>' : '')}</div></section>
<div class="two"><section><h2>Páginas oficiais</h2><p>Notícia avisa, mas o que vale é o edital. Confira sempre na página oficial.</p><div>${OFICIAIS.map(([n, l]) => `<div class="li not"><a href="${l}" target="_blank" rel="noopener noreferrer">${n}</a><span></span></div>`).join('')}</div></section><section><h2>Suas datas</h2><div>${ps.map((x) => linhaDeLista(escapar(x.nome), dataBr(x.data), x.data === h ? 'hoje' : nucleo.entre(h, x.data) + ' dias')).join('') || '<p>Coloque provas e prazos em Objetivos.</p>'}</div></section></div>
<section class="stackd"><h2>O que acompanhar</h2><div class="fields"><label class="larga">Assuntos para buscar, um por linha<textarea rows="3" data-c="termos">${escapar(c.termos.join('\n'))}</textarea></label></div>${chips('fonte', Object.entries(FONTES), c.fontes)}<small>Os assuntos são pesquisados no Google Notícias. Não coloque dados pessoais.</small></section>`;
    },
  };
  const guardar = (mudancas) => {
    ctx.perfil.noticias = { ...preferencias(), ...mudancas };
    limpar();
  };
  const acoes = {
    atualizar: () => {
      limpar();
      ctx.desenhar();
    },
    fonte: (fonte) => {
      guardar({ fontes: alterna(preferencias().fontes, fonte) });
      ctx.mudou();
    },
  };
  /** texto: um assunto por linha, no máximo 5. */
  const mudarTermos = (texto) => {
    const termos = texto.split('\n').map((termo) => termo.trim().slice(0, 80));
    guardar({ termos: termos.filter(Boolean).slice(0, 5) });
  };
  return {
    telas,
    acoes,
    limpar,
    depois: (tela) => {
      if (tela === 'noticias' && !noticias) buscarNoticias();
    },
    mudarTermos,
  };
}
