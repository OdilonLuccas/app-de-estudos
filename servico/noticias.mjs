// Notícias: só estes endereços, nunca um escolhido pela página.
import { ErroDoApp } from './erros.mjs';

const FONTES = {
  google: (termo) => 'https://news.google.com/rss/search?hl=pt-BR&gl=BR&ceid=BR:pt-419&q=' + encodeURIComponent(termo),
  g1: () => 'https://g1.globo.com/rss/g1/concursos-e-emprego/',
  educacao: () => 'https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml',
  cert: () => 'https://www.cert.br/rss/certbr-rss.xml',
};
const VALIDADE_MS = 30 * 60_000;
const ESPERA_MS = 12_000;
const TAMANHO_MAXIMO = 3e6;

export class LeitorDeNoticias {
  #guardadas = new Map();

  /** Devolve { xml, em }. Sem internet, usa a última resposta guardada, se houver. */
  async buscar(fonte, termo) {
    if (!Object.hasOwn(FONTES, fonte)) throw new ErroDoApp(404, 'Fonte desconhecida');
    const busca = String(termo || '').slice(0, 80);
    const chave = `${fonte}:${busca}`;
    const guardada = this.#guardadas.get(chave);
    if (guardada && Date.now() - guardada.em < VALIDADE_MS) return guardada;
    try {
      const noticia = { xml: await this.#baixar(FONTES[fonte](busca)), em: Date.now() };
      this.#guardadas.set(chave, noticia);
      return noticia;
    } catch {
      if (guardada) return guardada;
      throw new ErroDoApp(502, 'Sem conexão com esta fonte agora');
    }
  }

  async #baixar(endereco) {
    const resposta = await fetch(endereco, {
      signal: AbortSignal.timeout(ESPERA_MS),
      headers: { 'user-agent': 'Mozilla/5.0 (leitor de noticias)' },
    });
    if (!resposta.ok) throw new Error('resposta ' + resposta.status);
    const xml = await resposta.text();
    if (xml.length > TAMANHO_MAXIMO) throw new Error('grande demais');
    return xml;
  }
}
