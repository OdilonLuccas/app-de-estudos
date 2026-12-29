// As rotas de /api. Cada rota é um método curto; as regras ficam nas classes que ela chama.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { indice, dentro, duracao } from '../biblioteca.mjs';
import { abrirCelular } from '../celular.mjs';
import { responder, FONTES as FONTES_DE_MATERIAL } from '../web/fontes.js';
import { ErroDoApp } from './erros.mjs';
import { RepositorioDePerfis } from './perfis.mjs';

const CORPO_MAXIMO = 2e7;
const LEITURAS_JUNTAS = 8;
const SISTEMAS = { win32: 'Windows', linux: 'Linux' };
const BUSCAS_ESPECIAIS = ['video', 'pagina', 'termos'];
const { publico } = RepositorioDePerfis;

async function lerCorpo(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json'))
    throw new ErroDoApp(415, 'Formato não aceito');
  let texto = '';
  req.setEncoding('utf8');
  for await (const pedaco of req) {
    texto += pedaco;
    if (texto.length > CORPO_MAXIMO) throw new ErroDoApp(413, 'Grande demais');
  }
  let corpo = null;
  try {
    corpo = JSON.parse(texto);
  } catch {
    // cai na recusa abaixo
  }
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) throw new ErroDoApp(400, 'Dados inválidos');
  return corpo;
}

export class Api {
  #perfis;
  #noticias;
  #aviso;
  #textos;
  #opcoes;
  #chaves = new Map(); // chave da janela aberta → id do perfil
  #bilhetes = new Map(); // bilhete da biblioteca → { id, raiz }
  #celular = null;

  // Rotas abertas, e as que exigem um perfil aberto. O nome é "MÉTODO recurso".
  #abertas = {
    'GET versao': ({ id }) => this.#versao(id === 'nova'),
    'GET noticias': ({ id, sub }) => this.#noticias.buscar(id, sub),
    'GET achar': ({ id, sub }) => this.#acharMaterial(id, sub),
    'GET perfis': () => this.#perfis.listar(),
    'POST perfis': async ({ req }) => this.#abrirPerfil(this.#perfis.criar(await lerCorpo(req))),
    'POST entrar': async ({ req }) => this.#entrar(await lerCorpo(req)),
  };
  #doPerfil = {
    'GET ': ({ id }) => publico(this.#perfis.ler(id)),
    'PUT ': async ({ id, req }) => ({ versao: this.#perfis.atualizar(id, await lerCorpo(req)).versao }),
    'DELETE ': ({ id }) => this.#apagar(id),
    'PUT senha': async ({ id, req }) => publico(await this.#perfis.trocarSenha(id, (await lerCorpo(req)).nova)),
    'GET pastas': ({ busca }) => this.#listarPastas(busca.get('p')),
    'GET biblioteca': ({ id }) => this.#abrirBiblioteca(id),
    'GET textos': ({ id, busca }) => this.#pesquisarTextos(id, busca.get('q')),
    'GET tempo': ({ id }) => this.#tempoQueFalta(id),
    'GET pontos': ({ id, busca }) => this.#pontosDaAula(id, busca.getAll('arq')),
    'POST celular': ({ id }) => this.#ligarCelular(id),
    'DELETE celular': () => this.#desligarCelular(),
  };

  /** opcoes: { portaCelular, materiais } */
  constructor({ perfis, noticias, aviso, textos, opcoes }) {
    this.#perfis = perfis;
    this.#noticias = noticias;
    this.#aviso = aviso;
    this.#textos = textos;
    this.#opcoes = opcoes;
  }

  async atender(req, partes, busca) {
    const [recurso, id, sub] = partes;
    const pedido = { req, id, sub, busca };
    if (recurso !== 'perfil') {
      const rota = `${req.method} ${recurso}`;
      if (!Object.hasOwn(this.#abertas, rota)) throw new ErroDoApp(404, 'Não encontrado');
      return this.#abertas[rota](pedido);
    }
    if (!id || this.#chaves.get(req.headers['x-chave']) !== id) throw new ErroDoApp(401, 'Entre no perfil de novo');
    const rota = `${req.method} ${sub || ''}`;
    if (!Object.hasOwn(this.#doPerfil, rota)) throw new ErroDoApp(405, 'Não permitido');
    return this.#doPerfil[rota](pedido);
  }

  /** O arquivo que um bilhete libera, ou null. O bilhete vale para uma pasta e um perfil aberto. */
  arquivoDoBilhete(bilhete, caminho) {
    const permitido = this.#bilhetes.get(bilhete);
    return permitido ? dentro(permitido.raiz, caminho) : null;
  }

  fechar() {
    this.#celular?.fechar();
    this.#celular = null;
  }

  async #versao(perguntarSeHaNova) {
    return {
      versao: this.#aviso.atual,
      sistema: `${SISTEMAS[process.platform] || process.platform} ${os.release()}`,
      nova: perguntarSeHaNova ? await this.#aviso.novidade() : null,
    };
  }

  async #acharMaterial(fonte, termo) {
    if (!BUSCAS_ESPECIAIS.includes(fonte) && !Object.hasOwn(FONTES_DE_MATERIAL, fonte))
      throw new ErroDoApp(404, 'Fonte desconhecida');
    try {
      return await responder(fonte, termo);
    } catch {
      throw new ErroDoApp(502, 'Sem conexão com esta fonte agora');
    }
  }

  #abrirPerfil(perfil) {
    const chave = randomBytes(24).toString('hex');
    this.#chaves.set(chave, perfil.id);
    return { chave, perfil: publico(perfil) };
  }

  async #entrar({ id, senha }) {
    const perfil = this.#perfis.ler(String(id));
    if (!(await this.#perfis.senhaConfere(perfil, senha))) throw new ErroDoApp(403, 'Senha incorreta');
    return this.#abrirPerfil(perfil);
  }

  #apagar(id) {
    this.#perfis.moverParaLixeira(id);
    for (const [chave, dono] of this.#chaves) if (dono === id) this.#chaves.delete(chave);
    return { ok: true };
  }

  #listarPastas(pedida) {
    const pasta = path.resolve(pedida || this.#opcoes.materiais);
    try {
      const pastas = fs
        .readdirSync(pasta, { withFileTypes: true })
        .filter((item) => item.isDirectory() && !item.name.startsWith('.'))
        .map((item) => item.name)
        .sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
      return { pasta, acima: path.dirname(pasta), pastas };
    } catch {
      throw new ErroDoApp(404, 'Não consegui abrir esta pasta');
    }
  }

  /** A pasta dos materiais, ou null se a pessoa não escolheu ou ela sumiu. */
  #raizDaBiblioteca(id) {
    const raiz = this.#perfis.ler(id).biblioteca;
    return raiz && fs.existsSync(raiz) ? raiz : null;
  }

  async #abrirBiblioteca(id) {
    if (!this.#perfis.ler(id).biblioteca) return { cursos: [] };
    const raiz = this.#raizDaBiblioteca(id);
    if (!raiz) throw new ErroDoApp(404, 'A pasta dos materiais não está mais lá');
    for (const [antigo, dono] of this.#bilhetes) if (dono.id === id) this.#bilhetes.delete(antigo);
    const bilhete = randomBytes(24).toString('hex');
    this.#bilhetes.set(bilhete, { id, raiz });
    return { bilhete, cursos: await indice(raiz) };
  }

  #pesquisarTextos(id, termo) {
    const raiz = this.#raizDaBiblioteca(id);
    if (!raiz) return { feitos: 0, total: 0, pronto: true, achados: [] };
    return this.#textos.buscar(raiz, String(termo || '').slice(0, 120));
  }

  #pontosDaAula(id, arquivos) {
    const raiz = this.#raizDaBiblioteca(id);
    if (!raiz) return { pronto: true, pontos: [] };
    return this.#textos.pontos(raiz, arquivos.slice(0, 6).map(String));
  }

  /** Minutos de áudio que faltam em cada curso, a partir da aula onde a pessoa está. */
  async #tempoQueFalta(id) {
    const raiz = this.#raizDaBiblioteca(id);
    const minutosPorMateria = {};
    if (!raiz) return minutosPorMateria;
    const cursos = await indice(raiz);
    for (const materia of this.#perfis.ler(id).materias.filter((m) => m.tipo === 'aulas' && m.pasta)) {
      const curso = cursos.find((c) => c.nome === materia.pasta);
      if (!curso) continue;
      const audios = curso.aulas
        .filter((_, i) => i >= materia.feitas && materia.sei?.[i + 1] !== 's')
        .map((aula) => aula.arqs.find((arquivo) => arquivo.t === 'audio'))
        .filter(Boolean);
      minutosPorMateria[materia.id] = Math.round(await this.#somarDuracao(raiz, audios));
    }
    return minutosPorMateria;
  }

  async #somarDuracao(raiz, audios) {
    const fila = [...audios];
    let total = 0;
    const lerFila = async () => {
      for (let audio = fila.pop(); audio; audio = fila.pop()) {
        const arquivo = dentro(raiz, audio.p);
        if (!arquivo) continue;
        const minutos = await duracao(arquivo);
        total += minutos;
      }
    };
    await Promise.all(Array.from({ length: LEITURAS_JUNTAS }, lerFila));
    return total;
  }

  async #ligarCelular(id) {
    this.fechar();
    try {
      this.#celular = await abrirCelular({
        porta: this.#opcoes.portaCelular,
        ler: () => publico(this.#perfis.ler(id)),
        juntar: (doCelular) => publico(this.#perfis.juntarCom(id, doCelular)),
      });
    } catch {
      throw new ErroDoApp(500, 'Não consegui abrir a conexão com o celular');
    }
    const { codigo, enderecos, ate } = this.#celular;
    return { codigo, enderecos, ate };
  }

  #desligarCelular() {
    this.fechar();
    return { ok: true };
  }
}
