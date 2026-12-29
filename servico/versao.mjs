// Avisa quando há versão mais nova publicada no GitHub.
const REPOSITORIO = 'OdilonLuccas/app-de-estudos';
const INTERVALO_MS = 12 * 60 * 60_000;

const numeros = (versao) => (/^v?(\d+)\.(\d+)\.(\d+)$/.exec(versao) || []).slice(1).map(Number);

/** "0.10.0" é mais nova que "0.9.9". Texto fora do formato nunca é. */
export const maisNova = (candidata, atual) => {
  const [nova, velha] = [numeros(candidata), numeros(atual)];
  if (nova.length < 3 || velha.length < 3) return false;
  const diferente = nova.findIndex((n, i) => n !== velha[i]);
  return diferente >= 0 && nova[diferente] > velha[diferente];
};

export class AvisoDeVersao {
  #publicada = null;
  #perguntouEm = 0;

  constructor(atual) {
    this.atual = atual;
  }

  /** Pergunta no máximo duas vezes por dia. Sem internet, devolve null. */
  async novidade() {
    if (Date.now() - this.#perguntouEm > INTERVALO_MS) {
      this.#perguntouEm = Date.now();
      await this.#perguntar();
    }
    if (!this.#publicada || !maisNova(this.#publicada, this.atual)) return null;
    return {
      versao: this.#publicada.replace(/^v/, ''),
      url: `https://github.com/${REPOSITORIO}/releases/latest`,
    };
  }

  async #perguntar() {
    try {
      const resposta = await fetch(`https://api.github.com/repos/${REPOSITORIO}/releases/latest`, {
        signal: AbortSignal.timeout(6000),
        headers: { 'user-agent': 'app-de-estudos' },
      });
      if (resposta.ok) this.#publicada = String((await resposta.json()).tag_name);
    } catch {
      // sem internet: fica com o que já sabia
    }
  }
}
