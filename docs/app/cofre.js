// Embaralha os dados com um código (AES-GCM + PBKDF2). Serve ao computador e ao celular.
const te = new TextEncoder();
const b64 = (u) => {
  let s = '';
  for (const x of new Uint8Array(u)) s += String.fromCharCode(x);
  return btoa(s);
};
const de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const novoCodigo = () =>
  [...crypto.getRandomValues(new Uint8Array(10))]
    .map((x) => LETRAS[x % 32])
    .join('')
    .replace(/(.{5})/, '$1-');
const limpar = (c) =>
  String(c)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
const base = (c) => crypto.subtle.importKey('raw', te.encode(c), 'PBKDF2', false, ['deriveKey', 'deriveBits']);
const chave = async (c, sal) =>
  crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 300000 },
    await base(limpar(c)),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
export async function cifrar(codigo, obj) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return {
    v: 1,
    sal: b64(sal),
    iv: b64(iv),
    d: b64(
      await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(codigo, sal), te.encode(JSON.stringify(obj))),
    ),
  };
}
export async function decifrar(codigo, p) {
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de64(p.iv) }, await chave(codigo, de64(p.sal)), de64(p.d)),
    ),
  );
}
export async function resumo(senha, sal) {
  return b64(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sal), iterations: 300000 },
      await base(String(senha)),
      256,
    ),
  );
}
