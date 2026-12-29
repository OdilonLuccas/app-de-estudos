// Gravação dos perfis: um arquivo JSON por pessoa, com cópia diária e lixeira.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { juntar } from '../web/nucleo.js';
import { ErroDoApp } from './erros.mjs';

const embaralhar = promisify(scrypt);
const FORMATO_DO_ID = /^[a-f0-9]{12}$/;
const COPIAS_POR_PERFIL = 14;
const TAMANHO_DO_RESUMO = 32;

/** Tira do que veio da tela os campos que só o repositório pode definir. */
const semSenha = ({ senha: _senha, temSenha: _temSenha, ...dados }) => dados;

const conferir = (perfil) => {
  if (typeof perfil.nome !== 'string' || !perfil.nome.trim() || perfil.nome.length > 60)
    throw new ErroDoApp(400, 'O perfil precisa de um nome');
  const listasPresentes = [perfil.materias, perfil.sessoes, perfil.datas].every(Array.isArray);
  const blocoValido = perfil.bloco >= 5 && perfil.bloco <= 120;
  if (!listasPresentes || !blocoValido || perfil.rotina?.semana?.length !== 7)
    throw new ErroDoApp(400, 'Perfil incompleto');
};

export class RepositorioDePerfis {
  #pasta;
  #copias;
  #lixeira;

  constructor(dados) {
    this.#pasta = path.join(dados, 'perfis');
    this.#copias = path.join(dados, 'copias');
    this.#lixeira = path.join(dados, 'lixeira');
    for (const pasta of [this.#pasta, this.#copias, this.#lixeira]) {
      fs.mkdirSync(pasta, { recursive: true, mode: 0o700 });
    }
  }

  /** O perfil como a tela pode ver: sem o resumo da senha. */
  static publico({ senha, ...perfil }) {
    return { ...perfil, temSenha: !!senha };
  }

  listar() {
    return fs
      .readdirSync(this.#pasta)
      .filter((nome) => nome.endsWith('.json') && FORMATO_DO_ID.test(nome.slice(0, -5)))
      .flatMap((nome) => this.#resumir(nome.slice(0, -5)))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  ler(id) {
    const arquivo = this.#arquivo(id);
    try {
      return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    } catch (e) {
      if (e.code === 'ENOENT') throw new ErroDoApp(404, 'Perfil não encontrado');
      throw new ErroDoApp(500, 'Não consegui ler este perfil. Há cópias em ' + this.#copias);
    }
  }

  criar(dados) {
    const perfil = semSenha(dados);
    conferir(perfil);
    perfil.id = randomBytes(6).toString('hex');
    perfil.versao = 1;
    this.#gravar(perfil);
    return perfil;
  }

  /** Só grava em cima da versão que a tela tinha aberto. Assim, uma janela não apaga o que a outra fez. */
  atualizar(id, dados) {
    const novo = semSenha(dados);
    const atual = this.ler(id);
    conferir(novo);
    if (novo.versao !== atual.versao) throw new ErroDoApp(409, 'Este perfil mudou em outra janela');
    return this.#substituir(atual, novo);
  }

  /** Une o que foi estudado no celular ao que está aqui. */
  juntarCom(id, doCelular) {
    const outro = semSenha(doCelular);
    if (outro.id !== id) throw new ErroDoApp(409, 'Este celular tem outro perfil');
    conferir(outro);
    const atual = this.ler(id);
    return this.#substituir(atual, { ...semSenha(juntar(atual, outro)), biblioteca: atual.biblioteca });
  }

  async senhaConfere(perfil, senha) {
    if (!perfil.senha) return true;
    const resumo = await embaralhar(String(senha || ''), perfil.senha.sal, TAMANHO_DO_RESUMO);
    return timingSafeEqual(resumo, Buffer.from(perfil.senha.res, 'hex'));
  }

  /** Sem senha nova, tira a que existe. */
  async trocarSenha(id, nova) {
    const senha = nova ? await this.#resumirSenha(String(nova)) : null;
    const perfil = this.ler(id); // lido depois da espera, para não gravar por cima de uma mudança recente
    if (senha) perfil.senha = senha;
    else delete perfil.senha;
    perfil.versao++;
    this.#gravar(perfil);
    return perfil;
  }

  moverParaLixeira(id) {
    fs.renameSync(this.#arquivo(id), path.join(this.#lixeira, `${id}-${Date.now()}.json`));
  }

  #arquivo(id) {
    if (!FORMATO_DO_ID.test(id)) throw new ErroDoApp(404, 'Perfil não encontrado');
    return path.join(this.#pasta, id + '.json');
  }

  #resumir(id) {
    try {
      const { nome, senha } = this.ler(id);
      return [{ id, nome, temSenha: !!senha }];
    } catch {
      return []; // um arquivo estragado não impede os outros perfis de aparecer
    }
  }

  #substituir(atual, novo) {
    const perfil = { ...novo, id: atual.id, versao: atual.versao + 1 };
    if (atual.senha) perfil.senha = atual.senha;
    this.#gravar(perfil);
    return perfil;
  }

  /** Grava em um arquivo novo e só então troca: se faltar luz no meio, o anterior continua inteiro. */
  #gravar(perfil) {
    const arquivo = this.#arquivo(perfil.id);
    this.#copiarUmaVezPorDia(perfil.id, arquivo);
    fs.writeFileSync(arquivo + '.novo', JSON.stringify(perfil, null, 1), { mode: 0o600 });
    fs.renameSync(arquivo + '.novo', arquivo);
  }

  #copiarUmaVezPorDia(id, arquivo) {
    const copia = path.join(this.#copias, `${id}-${new Date().toISOString().slice(0, 10)}.json`);
    if (!fs.existsSync(arquivo) || fs.existsSync(copia)) return;
    fs.copyFileSync(arquivo, copia);
    const antigas = fs
      .readdirSync(this.#copias)
      .filter((nome) => nome.startsWith(id))
      .sort()
      .slice(0, -COPIAS_POR_PERFIL);
    for (const nome of antigas) fs.unlinkSync(path.join(this.#copias, nome));
  }

  async #resumirSenha(senha) {
    const sal = randomBytes(16).toString('hex');
    return { sal, res: (await embaralhar(senha, sal, TAMANHO_DO_RESUMO)).toString('hex') };
  }
}
