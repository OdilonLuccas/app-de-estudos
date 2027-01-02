// Som de fundo para se concentrar. O próprio app cria o som: nada é baixado e funciona sem internet.
import { chips } from './html.js';

const LUGAR = 'som-de-fundo';
const SONS = [
  ['', 'Silêncio'],
  ['chuva', 'Chuva'],
  ['ondas', 'Ondas'],
  ['grave', 'Som grave'],
];
const SEGUNDOS = 8;
const SUBIDA = 0.6; // o som entra e sai aos poucos

/** Ruído que recomeça sem estalo: o fim é misturado com o começo. */
export function ruido(taxa, grave, sorteio = Math.random) {
  const total = taxa * SEGUNDOS;
  const sobra = Math.round(taxa * 0.5);
  const bruto = new Float32Array(total + sobra);
  let antes = 0;
  for (let i = 0; i < bruto.length; i++) {
    const branco = sorteio() * 2 - 1;
    antes = grave ? (antes + 0.02 * branco) / 1.02 : branco;
    bruto[i] = grave ? antes * 3.5 : branco * 0.5;
  }
  const saida = bruto.slice(0, total);
  for (let i = 0; i < sobra; i++) {
    const k = i / sobra;
    saida[i] = bruto[i] * Math.sqrt(k) + bruto[total + i] * Math.sqrt(1 - k);
  }
  return saida;
}

export function sons(ctx) {
  let audio = null;
  let tocando = null;
  const lido = () => {
    try {
      return { som: '', volume: 40, ...JSON.parse(localStorage.getItem(LUGAR)) };
    } catch {
      return { som: '', volume: 40 };
    }
  };
  const guardar = (x) => localStorage.setItem(LUGAR, JSON.stringify({ ...lido(), ...x }));
  const forca = () => (lido().volume / 100) ** 2;

  function parar() {
    if (!tocando) return;
    const { saida, fontes } = tocando;
    tocando = null;
    saida.gain.setTargetAtTime(0, audio.currentTime, SUBIDA / 3);
    for (const f of fontes) f.stop(audio.currentTime + SUBIDA * 2);
  }
  function comecar(nome) {
    audio ||= new AudioContext();
    audio.resume();
    const dados = ruido(audio.sampleRate, nome !== 'chuva');
    const memoria = audio.createBuffer(1, dados.length, audio.sampleRate);
    memoria.copyToChannel(dados, 0);
    const fonte = audio.createBufferSource();
    fonte.buffer = memoria;
    fonte.loop = true;
    const filtro = audio.createBiquadFilter();
    filtro.type = nome === 'chuva' ? 'bandpass' : 'lowpass';
    filtro.frequency.value = { chuva: 1900, ondas: 700, grave: 320 }[nome];
    filtro.Q.value = nome === 'chuva' ? 0.35 : 0.1;
    const saida = audio.createGain();
    saida.gain.value = 0;
    saida.gain.setTargetAtTime(forca(), audio.currentTime, SUBIDA);
    const fontes = [fonte];
    let fim = filtro;
    if (nome === 'ondas') {
      // O volume sobe e desce devagar, como o mar.
      const mar = audio.createGain();
      mar.gain.value = 0.6;
      const vai = audio.createOscillator();
      vai.frequency.value = 0.1;
      const quanto = audio.createGain();
      quanto.gain.value = 0.4;
      vai.connect(quanto).connect(mar.gain);
      vai.start();
      fontes.push(vai);
      fim = filtro.connect(mar);
    }
    fonte.connect(filtro);
    fim.connect(saida).connect(audio.destination);
    fonte.start();
    tocando = { nome, saida, fontes };
  }
  /** Liga ou desliga conforme o cronômetro: só há som com o tempo correndo. */
  function acertar() {
    const { som } = lido();
    const quer = ctx.bloco?.ini && !ctx.bloco.fim ? som : '';
    if (quer === (tocando?.nome || '')) return;
    parar();
    if (quer && SONS.some(([k]) => k === quer)) {
      try {
        comecar(quer);
      } catch {
        // navegador sem som: o cronômetro segue normal
      }
    }
  }
  return {
    controles() {
      const { som, volume } = lido();
      return `<div class="som"><small>Som de fundo</small>${chips('som', SONS, som)}${som ? `<label class="volume">Volume<input type="range" min="5" max="100" step="5" data-volume value="${volume}"></label>` : ''}</div>`;
    },
    volume(v) {
      guardar({ volume: Math.min(100, Math.max(5, +v || 40)) });
      tocando?.saida.gain.setTargetAtTime(forca(), audio.currentTime, 0.05);
    },
    acertar,
    telas: {},
    acoes: {
      som: (x) => {
        guardar({ som: x });
        acertar();
        ctx.desenhar();
      },
    },
  };
}
