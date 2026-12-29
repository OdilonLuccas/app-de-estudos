// Conversa com o celular pelo Wi-Fi: abre por 10 minutos, só enquanto a pessoa pediu, e tudo passa embaralhado com o código.
import http from 'node:http';
import os from 'node:os';
import { cifrar, decifrar, novoCodigo } from './web/cofre.js';
export async function abrirCelular({ porta, ler, juntar, minutos = 10 }) {
  const codigo = novoCodigo();
  let erradas = 0;
  const srv = http.createServer(async (req, res) => {
    const fim = (s, x) => {
      res.writeHead(s, { 'content-type': 'application/json' });
      res.end(JSON.stringify(x));
    };
    if (req.method !== 'POST' || req.url !== '/juntar') return fim(404, { erro: 'Não encontrado' });
    try {
      let t = '';
      req.setEncoding('utf8');
      for await (const p of req) {
        t += p;
        if (t.length > 3e7) {
          req.destroy();
          return;
        }
      }
      let pedido;
      try {
        pedido = await decifrar(codigo, JSON.parse(t));
      } catch {
        if (++erradas >= 5) setTimeout(fechar, 200);
        return fim(403, { erro: 'Código incorreto' });
      }
      fim(200, await cifrar(codigo, { perfil: pedido.perfil ? juntar(pedido.perfil) : ler() }));
    } catch (e) {
      fim(e.status || 500, { erro: e.status ? e.message : 'Não consegui juntar os dados' });
    }
  });
  const fechar = () => {
    clearTimeout(relogio);
    srv.close();
    srv.closeAllConnections();
  };
  await new Promise((ok, no) => srv.once('error', no).listen(porta, '0.0.0.0', ok));
  const relogio = setTimeout(fechar, minutos * 6e4);
  relogio.unref();
  const n = srv.address().port;
  const enderecos = Object.entries(os.networkInterfaces())
    .filter(([k]) => !/^(lo|br-|docker|veth|virbr|tailscale|tun|vEthernet)/i.test(k))
    .flatMap(([, v]) => v)
    .filter((x) => x.family === 'IPv4' && !x.internal)
    .map((x) => x.address + (n === 8096 ? '' : ':' + n));
  return { codigo, enderecos, porta: n, ate: Date.now() + minutos * 6e4, fechar };
}
