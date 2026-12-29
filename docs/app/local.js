// Sem servidor: as mesmas rotas de /api, gravadas pela ponte "Android" no aplicativo do celular ou no próprio navegador.
import { resumo } from './cofre.js';

const erroDoApp = (status, mensagem) => Object.assign(new Error(mensagem), { status });
const semSenha = ({ senha: _senha, temSenha: _temSenha, ...dados }) => dados;
const publico = ({ senha, ...perfil }) => ({ ...perfil, temSenha: !!senha });
const sorteado = (bytes) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Guarda textos no navegador, com os mesmos métodos da ponte do Android. */
class CaixaDoNavegador {
  static #PREFIXO = 'estudos-perfil-';

  ler(id) {
    return localStorage.getItem(CaixaDoNavegador.#PREFIXO + id) || '';
  }

  /** false quando o navegador não tem mais espaço. */
  gravar(id, texto) {
    try {
      localStorage.setItem(CaixaDoNavegador.#PREFIXO + id, texto);
      return true;
    } catch {
      return false;
    }
  }

  apagar(id) {
    localStorage.removeItem(CaixaDoNavegador.#PREFIXO + id);
  }

  listar() {
    const prefixo = CaixaDoNavegador.#PREFIXO;
    const ids = Object.keys(localStorage).filter((chave) => chave.startsWith(prefixo));
    return JSON.stringify(ids.map((chave) => chave.slice(prefixo.length)));
  }
}

class PerfisNoAparelho {
  #caixa;
  #abertos = new Map(); // chave da janela aberta → id do perfil

  constructor(caixa) {
    this.#caixa = caixa;
  }

  listar() {
    return JSON.parse(this.#caixa.listar())
      .flatMap((id) => {
        try {
          const perfil = this.#ler(id);
          return [{ id: perfil.id, nome: perfil.nome, temSenha: !!perfil.senha }];
        } catch {
          return []; // um perfil estragado não impede os outros de aparecer
        }
      })
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  /** manterId: o perfil veio do computador e continua sendo o mesmo. */
  criar(dados) {
    const { manterId, ...perfil } = semSenha(structuredClone(dados));
    if (!manterId) perfil.id = sorteado(6);
    perfil.versao = 1;
    this.#gravar(perfil);
    return this.#abrir(perfil);
  }

  async entrar({ id, senha }) {
    const perfil = this.#ler(id);
    if (perfil.senha && (await resumo(senha || '', perfil.senha.sal)) !== perfil.senha.res)
      throw erroDoApp(403, 'Senha incorreta');
    return this.#abrir(perfil);
  }

  conferirChave(chave, id) {
    if (this.#abertos.get(chave) !== id) throw erroDoApp(401, 'Entre no perfil de novo');
  }

  ver(id) {
    return publico(this.#ler(id));
  }

  atualizar(id, dados) {
    const novo = semSenha(structuredClone(dados));
    const atual = this.#ler(id);
    if (novo.versao !== atual.versao) throw erroDoApp(409, 'mudou');
    const perfil = { ...novo, id, versao: atual.versao + 1 };
    if (atual.senha) perfil.senha = atual.senha;
    this.#gravar(perfil);
    return { versao: perfil.versao };
  }

  /** Sem senha nova, tira a que existe. */
  async trocarSenha(id, nova) {
    const sal = sorteado(16);
    const senha = nova ? { sal, res: await resumo(nova, sal) } : null;
    const perfil = this.#ler(id); // lido depois da espera, para não gravar por cima de uma mudança recente
    if (senha) perfil.senha = senha;
    else delete perfil.senha;
    perfil.versao++;
    this.#gravar(perfil);
    return publico(perfil);
  }

  apagar(id) {
    this.#caixa.apagar(id);
    return { ok: true };
  }

  #ler(id) {
    const texto = this.#caixa.ler(id);
    if (!texto) throw erroDoApp(404, 'Perfil não encontrado');
    return JSON.parse(texto);
  }

  #gravar(perfil) {
    if (!this.#caixa.gravar(perfil.id, JSON.stringify(perfil)))
      throw erroDoApp(500, 'Sem espaço para gravar neste aparelho');
  }

  #abrir(perfil) {
    const chave = sorteado(16);
    this.#abertos.set(chave, perfil.id);
    return { chave, perfil: publico(perfil) };
  }
}

const perfis = new PerfisNoAparelho(window.Android || new CaixaDoNavegador());

async function lerNoticias(fonte, termo) {
  const destino = fonte === 'google' ? 'google:' + decodeURIComponent(termo || '') : fonte;
  const resposta = JSON.parse(await pedirRede('GET', destino, ''));
  if (resposta.erro) throw erroDoApp(502, resposta.erro);
  return { xml: resposta.corpo };
}

async function acharMaterial(fonte, termo) {
  try {
    const { responder } = await import('./fontes.js');
    return await responder(fonte, decodeURIComponent(termo || ''));
  } catch {
    throw erroDoApp(502, 'Sem conexão com esta fonte agora');
  }
}

// O nome da rota é "MÉTODO recurso", como no servidor (servico/api.mjs).
const ABERTAS = {
  'GET perfis': () => perfis.listar(),
  'POST perfis': ({ corpo }) => perfis.criar(corpo),
  'POST entrar': ({ corpo }) => perfis.entrar(corpo),
  'GET noticias': ({ id, sub }) => lerNoticias(id, sub),
  ...(!window.Android && { 'GET achar': ({ id, sub }) => acharMaterial(id, sub) }),
};
const DO_PERFIL = {
  'GET ': ({ id }) => perfis.ver(id),
  'PUT ': ({ id, corpo }) => perfis.atualizar(id, corpo),
  'DELETE ': ({ id }) => perfis.apagar(id),
  'PUT senha': ({ id, corpo }) => perfis.trocarSenha(id, corpo.nova),
};

export async function local(metodo, caminho, corpo, chave) {
  const [recurso, id, sub] = caminho.split('/');
  if (recurso !== 'perfil') {
    const rota = ABERTAS[`${metodo} ${recurso}`];
    if (!rota) throw erroDoApp(404, 'Não encontrado');
    return rota({ id, sub, corpo });
  }
  perfis.conferirChave(chave, id);
  const rota = DO_PERFIL[`${metodo} ${sub || ''}`];
  if (!rota) throw erroDoApp(405, 'Não permitido');
  return rota({ id, corpo });
}

// No Android, a rede passa pelo Java, que responde chamando window.rede(numero, texto).
const esperando = new Map();
let ultimoPedido = 0;
window.rede = (numero, texto) => {
  esperando.get(numero)?.(texto);
  esperando.delete(numero);
};
export const pedirRede = (metodo, destino, corpo) =>
  new Promise((pronto) => {
    esperando.set(++ultimoPedido, pronto);
    window.Android.rede(ultimoPedido, metodo, destino, corpo);
  });
