// Cópia do perfil em arquivo: guardar, trazer de volta e juntar o que foi estudado em dois aparelhos.
import * as nucleo from './nucleo.js';
import { NO_ANDROID, NO_SITE } from './ambiente.js';

const TIPO = 'copia-app-estudos';
const DIA_MS = 24 * 60 * 60_000;
const DIAS_ENTRE_LEMBRETES = 7;
const DIAS_DE_ADIAMENTO = 3;
const ADIADO_ATE = 'copia-depois';

async function lerCopia(arquivo) {
  let copia = null;
  try {
    copia = JSON.parse(await arquivo.text());
  } catch {
    // cai na mensagem abaixo
  }
  if (copia?.tipo !== TIPO || !copia.perfil) throw new Error('Este arquivo não é uma cópia do app.');
  return copia.perfil;
}

/** O perfil onde esta cópia nasceu. Trazer para outro aparelho muda o id, mas não a origem. */
const origemDe = (perfil) => perfil.origem || perfil.id;

const textoDaCopia = ({ temSenha: _temSenha, biblioteca: _pasta, ...perfil }) => JSON.stringify({ tipo: TIPO, perfil });

const nomeDoArquivo = (perfil) => `estudos-${perfil.nome.replace(/[^\p{L}\d]+/gu, '-')}-${nucleo.iso()}`;

function baixar(texto, nome) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  link.download = nome + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

/** No celular, abre a lista de aplicativos. Devolve 'enviada', 'cancelada' ou 'indisponivel'. */
async function compartilhar(texto, nome) {
  const arquivo = new File([texto], nome + '.txt', { type: 'text/plain' }); // .json não é aceito para compartilhar
  const telaDeToque = matchMedia('(pointer: coarse)').matches;
  if (!NO_SITE || !telaDeToque || !navigator.canShare?.({ files: [arquivo] })) return 'indisponivel';
  try {
    await navigator.share({ files: [arquivo], title: 'Cópia do App de estudos' });
    return 'enviada';
  } catch (e) {
    return e.name === 'AbortError' ? 'cancelada' : 'indisponivel';
  }
}

const resumoDaJuncao = (novos) => {
  if (novos < 1) return 'Pronto: estava tudo em dia.';
  return novos === 1
    ? 'Pronto: 1 estudo do outro aparelho entrou aqui.'
    : `Pronto: ${novos} estudos do outro aparelho entraram aqui.`;
};

export function copias(ctx) {
  const { avisar, salvar, desenhar } = ctx;

  async function guardar() {
    const { perfil } = ctx;
    const copiaAnterior = perfil.copiaEm || 0;
    perfil.origem = origemDe(perfil);
    perfil.copiaEm = Date.now();
    perfil.config = Date.now();
    const texto = textoDaCopia(perfil);
    const nome = nomeDoArquivo(perfil);
    salvar();
    if (NO_ANDROID) return Android.salvar(nome + '.json', texto);
    const envio = await compartilhar(texto, nome);
    if (envio === 'cancelada') {
      perfil.copiaEm = copiaAnterior;
      return salvar();
    }
    if (envio === 'indisponivel') baixar(texto, nome);
    if (ctx.tela === 'hoje') desenhar();
    avisar(envio === 'enviada' ? 'Cópia enviada.' : 'Cópia guardada em Downloads.');
  }

  /** Quem usa só o navegador pode perder tudo ao limpar os dados: lembra da cópia depois de alguns dias de estudo. */
  function precisaLembrar() {
    const { copiaEm = 0, sessoes } = ctx.perfil;
    const adiado = Number(localStorage.getItem(ADIADO_ATE)) > Date.now();
    if (!NO_SITE || adiado || copiaEm > Date.now() - DIAS_ENTRE_LEMBRETES * DIA_MS) return false;
    const desde = copiaEm ? nucleo.iso(new Date(copiaEm)) : '';
    const diasSemCopia = new Set(sessoes.filter((s) => s.dia >= desde).map((s) => s.dia));
    return diasSemCopia.size >= 2;
  }

  function adiar() {
    localStorage.setItem(ADIADO_ATE, Date.now() + DIAS_DE_ADIAMENTO * DIA_MS);
    desenhar();
  }

  /** Pede ao navegador para não apagar os dados sozinho quando faltar espaço. */
  function pedirPermanencia() {
    if (NO_SITE) navigator.storage?.persist?.().catch(() => {});
  }

  async function trazer(arquivo) {
    try {
      const { id, versao, senha, temSenha, ...perfil } = await lerCopia(arquivo);
      ctx.entrar(await ctx.api('POST', 'perfis', { ...perfil, origem: perfil.origem || id }));
      pedirPermanencia();
      avisar('Cópia trazida como um perfil novo.');
    } catch (e) {
      avisar(e.message);
    }
  }

  /** Só aceita cópia que nasceu deste perfil: misturar duas pessoas não teria volta. */
  async function juntar(arquivo) {
    try {
      const copia = await lerCopia(arquivo);
      const atual = ctx.perfil;
      if (origemDe(copia) !== origemDe(atual))
        throw new Error('Esta cópia é de outro perfil. Para usar, saia e escolha o arquivo em "Quem vai estudar?".');
      const { id, versao, temSenha, biblioteca } = atual;
      const deste = { id, versao, temSenha, origem: origemDe(atual), ...(biblioteca && { biblioteca }) };
      ctx.perfil = { ...nucleo.juntar(atual, copia), ...deste };
      await salvar();
      desenhar();
      avisar(resumoDaJuncao(ctx.perfil.sessoes.length - atual.sessoes.length));
    } catch (e) {
      avisar(e.message);
    }
  }

  return { telas: {}, acoes: { copia: guardar, depoiscopia: adiar }, precisaLembrar, pedirPermanencia, trazer, juntar };
}
