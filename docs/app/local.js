// Sem servidor: as mesmas operações, gravadas pela ponte "Android" no aplicativo do celular ou no próprio navegador.
import { resumo } from './cofre.js';
const erro = (status, m) => Object.assign(new Error(m), { status }), PRE = 'estudos-perfil-', A = window.Android || {
  ler: (id) => localStorage.getItem(PRE + id) || '', gravar: (id, t) => { try { localStorage.setItem(PRE + id, t); return true; } catch { return false; } }, apagar: (id) => localStorage.removeItem(PRE + id),
  listar: () => JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith(PRE)).map((k) => k.slice(PRE.length))),
};
const abertos = new Map(), hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
const ler = (id) => { const t = A.ler(id); if (!t) throw erro(404, 'Perfil não encontrado'); return JSON.parse(t); };
const gravar = (x) => { if (!A.gravar(x.id, JSON.stringify(x))) throw erro(500, 'Sem espaço para gravar neste aparelho'); };
const publico = ({ senha, ...x }) => ({ ...x, temSenha: !!senha });
const abrir = (id) => { const k = hex(16); abertos.set(k, id); return k; };
export async function local(m, c, b, chave) {
  const [rec, id, sub] = c.split('/');
  if (rec === 'perfis' && m === 'GET') return JSON.parse(A.listar()).flatMap((i) => { try { const x = ler(i); return [{ id: x.id, nome: x.nome, temSenha: !!x.senha }]; } catch { return []; } }).sort((a, z) => a.nome.localeCompare(z.nome));
  if (rec === 'perfis' && m === 'POST') { const { senha, temSenha, ...x } = structuredClone(b); if (!x.manterId) x.id = hex(6); delete x.manterId; x.versao = 1; gravar(x); return { chave: abrir(x.id), perfil: publico(x) }; }
  if (rec === 'entrar') { const x = ler(b.id); if (x.senha && (await resumo(b.senha || '', x.senha.sal)) !== x.senha.res) throw erro(403, 'Senha incorreta'); return { chave: abrir(x.id), perfil: publico(x) }; }
  if (rec === 'noticias') { const r = JSON.parse(await pedirRede('GET', id === 'google' ? 'google:' + decodeURIComponent(sub || '') : id, '')); if (r.erro) throw erro(502, r.erro); return { xml: r.corpo }; }
  if (rec === 'achar' && !window.Android) { try { return await (await import('./fontes.js')).responder(id, decodeURIComponent(sub || '')); } catch { throw erro(502, 'Sem conexão com esta fonte agora'); } }
  if (rec !== 'perfil') throw erro(404, 'Não encontrado');
  if (abertos.get(chave) !== id) throw erro(401, 'Entre no perfil de novo');
  if (sub === 'senha') { const x = ler(id); if (b.nova) { const sal = hex(16); x.senha = { sal, res: await resumo(b.nova, sal) }; } else delete x.senha; x.versao++; gravar(x); return publico(x); }
  if (m === 'GET') return publico(ler(id));
  if (m === 'PUT') { const { senha, temSenha, ...x } = structuredClone(b), v = ler(id); if (x.versao !== v.versao) throw erro(409, 'mudou'); const n = { ...x, id, versao: v.versao + 1 }; if (v.senha) n.senha = v.senha; gravar(n); return { versao: n.versao }; }
  if (m === 'DELETE') { A.apagar(id); return { ok: true }; }
  throw erro(405, 'Não permitido');
}
// A rede passa pelo Java, que responde chamando window.rede(numero, texto).
const espera = new Map(); let n = 0;
window.rede = (i, t) => { espera.get(i)?.(t); espera.delete(i); };
export const pedirRede = (metodo, destino, corpo) => new Promise((ok) => { espera.set(++n, ok); A.rede(n, metodo, destino, corpo); });
