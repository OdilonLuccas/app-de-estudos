// O menu lateral, que vira barra embaixo no celular.
import { NO_ANDROID, NO_SITE } from './ambiente.js';

const ICONES = {
  buscar: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21',
  hoje: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
  objetivos: 'M5 21V4h13l-3 4 3 4H5',
  materias: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  achar: 'M4 19V6l5-2 6 2 5-2v8M9 4v13M15 6v5M17 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.2 19.2 22 22',
  biblioteca: 'M3 6h6l2 3h10v11H3z',
  praticar: 'M4 12l5 5L20 6',
  laboratorio: 'M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9',
  caderno: 'M5 19l1-5L16 4l4 4L10 18zM13 7l4 4',
  painel: 'M5 20v-7M12 20V5M19 20v-11',
  noticias: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  perfil: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6',
  ajuda: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18v.5',
  mais: 'M5 12h.5M12 12h.5M19 12h.5',
  meufoco: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.8v.4',
  foco: 'M12 6v6l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
};
// Cada grupo: [título, itens]. Cada item: [tela, nome, onde aparece]. 'pc' some no celular; 'cel' só aparece nele.
const MENU = [
  [
    '',
    [
      ['buscar', 'Buscar', 'pc'],
      ['hoje', 'Hoje'],
    ],
  ],
  [
    'Estudar',
    [
      ['meufoco', 'Meu foco', 'pc'],
      ['objetivos', 'Objetivos', 'pc'],
      ['materias', 'Matérias'],
      ...(NO_ANDROID
        ? []
        : [...(NO_SITE ? [] : [['biblioteca', 'Biblioteca', 'pc']]), ['achar', 'Achar material', 'pc']]),
    ],
  ],
  [
    'Fixar',
    [
      ['praticar', 'Praticar'],
      ['laboratorio', 'Laboratório', 'pc'],
      ['caderno', 'Caderno'],
    ],
  ],
  ['Acompanhar', [['painel', 'Progresso', 'pc'], ...(NO_SITE ? [] : [['noticias', 'Notícias', 'pc']])]],
  [
    'fim',
    [
      ['perfil', 'Perfil', 'pc'],
      ['ajuda', 'Ajuda', 'pc'],
      ['mais', 'Mais', 'cel'],
    ],
  ],
];
// Telas de dentro acendem o item da tela de onde vieram.
export const TELA_ACIMA = {
  novofoco: 'meufoco',
  editarfoco: 'meufoco',
  objetivo: 'objetivos',
  materia: 'materias',
  topico: 'materias',
  adicionar: 'materias',
  aula: 'biblioteca',
  provas: 'materias',
  triagem: 'materias',
  nota: 'caderno',
  redacao: 'caderno',
  montar: 'materias',
  roteiro: 'meufoco',
  sessao: 'hoje',
  fimaula: 'hoje',
  recordar: 'hoje',
  rodada: 'praticar',
  prova: 'praticar',
  resultado: 'praticar',
  importar: 'praticar',
  fixar: 'praticar',
};

const itemDoMenu = ([destino, nome, classe = ''], telaAberta) => {
  const acao = destino === 'ajuda' ? 'data-f="ajuda"' : `data-f="ir" data-x="${destino}"`;
  const atual = destino === (TELA_ACIMA[telaAberta] || telaAberta) ? 'aria-current="page"' : '';
  return `<button class="${classe}" ${acao} ${atual}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[destino]}"/></svg>${nome}</button>`;
};

export function menu({ tela, emFoco, comLaboratorio }) {
  const grupos = MENU.map(([titulo, itens]) => {
    const visiveis = itens.filter(([destino]) => destino !== 'laboratorio' || comLaboratorio);
    const cabeca = titulo && titulo !== 'fim' ? `<small>${titulo}</small>` : '';
    return `<div class="${titulo === 'fim' ? 'fim' : ''}">${cabeca}${visiveis.map((i) => itemDoMenu(i, tela)).join('')}</div>`;
  });
  const foco = emFoco && tela !== 'foco' ? itemDoMenu(['foco', 'Em foco', 'emfoco'], tela) : '';
  return `<b>App de estudos</b>${foco}${grupos.join('')}`;
}
