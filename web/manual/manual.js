window.voltar = () => {
  location.href = './';
  return true;
}; // botão Voltar do celular
// Informações para pedir ajuda: versão, sistema e últimos erros. Só saem daqui se a pessoa copiar.
(async () => {
  try {
    const v = await (await fetch('/api/versao')).json();
    const erros = JSON.parse(localStorage.getItem('erros') || '[]');
    const t = document.querySelector('#r-info');
    if (!v.versao) return;
    t.value = [
      `App de estudos ${v.versao}`,
      `Sistema: ${v.sistema}`,
      `Janela: ${innerWidth} x ${innerHeight}`,
      erros.length ? 'Últimos erros:' : 'Nenhum erro anotado.',
      ...erros,
    ].join('\n');
    document.querySelector('#relato').hidden = false;
    document.querySelector('#r-copiar').onclick = async () => {
      try {
        await navigator.clipboard.writeText(t.value);
      } catch {
        t.select();
        document.execCommand('copy');
      }
      document.querySelector('#r-ok').textContent = 'Copiado. Agora é só colar na conversa.';
    };
  } catch {
    // sem as informações do app, o manual continua igual
  }
})();
