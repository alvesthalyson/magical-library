// Sons gerados por código (Web Audio API): não há arquivos de áudio no projeto.
// Cada função recebe o "contexto de áudio" (ctx) e o destino (dest) onde o som sai.
// Os sons são montados ligando "nós": osciladores (tons), ruído, filtros e ganhos (volume).
// Como só usam a interface BaseAudioContext, dá para testá-los offline, sem alto-falante.

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

/** 2 segundos de ruído branco, criado uma vez por contexto e reaproveitado. */
function noise(ctx: BaseAudioContext) {
  let buf = noiseCache.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buf);
  }
  return buf;
}

/** Um sopro de ruído filtrado, com volume que sobe rápido e desce suave. */
function burst(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  opts: { type: BiquadFilterType; from: number; to: number; q?: number; gain: number; dur: number; attack?: number },
) {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = opts.type;
  filter.Q.value = opts.q ?? 1;
  filter.frequency.setValueAtTime(opts.from, when);
  filter.frequency.exponentialRampToValueAtTime(opts.to, when + opts.dur);
  const g = ctx.createGain();
  const attack = opts.attack ?? 0.02;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(opts.gain, when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + opts.dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(dest);
  src.start(when, Math.random() * 1.5, opts.dur + 0.05);
}

/** Tom que cai de frequência (usado nas "batidas" graves). */
function thump(ctx: BaseAudioContext, dest: AudioNode, when: number, from: number, to: number, gain: number, dur: number) {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(from, when);
  osc.frequency.exponentialRampToValueAtTime(to, when + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(when);
  osc.stop(when + dur + 0.05);
}

/**
 * Som ambiente contínuo: um acorde suave (lá menor com sétima) que "respira" devagar,
 * mais um ar grave constante. Entra em fade-in de 4 s. Devolve uma função que o apaga.
 */
export function startAmbience(ctx: BaseAudioContext, dest: AudioNode) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, ctx.currentTime);
  out.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
  out.connect(dest);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 700;
  lowpass.Q.value = 0.4;
  lowpass.connect(out);

  const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];
  [110, 164.81, 220, 277.18, 329.63].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 ? "sine" : "triangle";
    osc.frequency.value = freq;
    osc.detune.value = (i - 2) * 4; // levemente desafinados: som mais "vivo"
    const g = ctx.createGain();
    g.gain.value = 0.012;
    // Um oscilador lento (LFO) faz o volume de cada nota subir e descer, sem sincronia
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.017;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    osc.connect(g);
    g.connect(lowpass);
    osc.start();
    lfo.start();
    sources.push(osc, lfo);
  });

  // Ar grave constante (ruído muito filtrado)
  const air = ctx.createBufferSource();
  air.buffer = noise(ctx);
  air.loop = true;
  const airFilter = ctx.createBiquadFilter();
  airFilter.type = "lowpass";
  airFilter.frequency.value = 260;
  const airGain = ctx.createGain();
  airGain.gain.value = 0.025;
  air.connect(airFilter);
  airFilter.connect(airGain);
  airGain.connect(out);
  air.start();
  sources.push(air);

  return () => {
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(0, t, 0.3);
    sources.forEach((s) => s.stop(t + 2));
  };
}

/** Folha de papel virando: sopro de ruído que desliza dos agudos para os médios. */
export function playPageTurn(ctx: BaseAudioContext, dest: AudioNode, when = ctx.currentTime) {
  burst(ctx, dest, when, { type: "bandpass", from: 3200, to: 1100, q: 0.8, gain: 0.3, dur: 0.3, attack: 0.04 });
}

/** Livro sendo tirado ou colocado na estante: batida grave + roçar de capa. */
export function playBookThud(ctx: BaseAudioContext, dest: AudioNode, when = ctx.currentTime, strength = 1) {
  thump(ctx, dest, when, 120, 45, 0.45 * strength, 0.22);
  burst(ctx, dest, when, { type: "lowpass", from: 900, to: 300, gain: 0.18 * strength, dur: 0.12, attack: 0.005 });
}

export type Surface = "stone" | "wood" | "grass" | "marble";

/** Passo: o som muda conforme o piso (pedra seca, madeira oca, grama macia, mármore com eco). */
export function playStep(ctx: BaseAudioContext, dest: AudioNode, when = ctx.currentTime, surface: Surface = "stone") {
  const v = 0.85 + Math.random() * 0.3;
  switch (surface) {
    case "wood":
      burst(ctx, dest, when, { type: "bandpass", from: 700 * v, to: 300, q: 2, gain: 0.26 * v, dur: 0.09, attack: 0.004 });
      thump(ctx, dest, when, 150 * v, 70, 0.2 * v, 0.12); // "toc" oco da madeira
      break;
    case "grass":
      burst(ctx, dest, when, { type: "bandpass", from: 2600 * v, to: 1500, q: 0.6, gain: 0.16 * v, dur: 0.16, attack: 0.03 });
      thump(ctx, dest, when, 70 * v, 45, 0.07 * v, 0.1);
      break;
    case "marble":
      burst(ctx, dest, when, { type: "highpass", from: 1800 * v, to: 900, gain: 0.12 * v, dur: 0.05, attack: 0.002 });
      thump(ctx, dest, when, 95 * v, 55, 0.12 * v, 0.1);
      // pequeno "eco" curto
      burst(ctx, dest, when + 0.11, { type: "highpass", from: 1500, to: 900, gain: 0.04 * v, dur: 0.08, attack: 0.004 });
      break;
    default:
      burst(ctx, dest, when, { type: "lowpass", from: 450 * v, to: 180, gain: 0.22 * v, dur: 0.1, attack: 0.006 });
      thump(ctx, dest, when, 85 * v, 50, 0.12 * v, 0.09);
  }
}

/**
 * Ambientes por zona. Cada camada tem um ganho que o AudioManager leva a 1 na zona certa
 * (e a 0 nas outras), com transição suave:
 *   forest -> vento nas árvores (ruído com filtro que oscila) + grilos (tons agudos pulsando)
 *   secret -> zumbido grave do observatório (2 tons levemente desafinados)
 */
export function startZoneAmbience(ctx: BaseAudioContext, dest: AudioNode) {
  const forest = ctx.createGain();
  const secret = ctx.createGain();
  forest.gain.value = 0;
  secret.gain.value = 0;
  forest.connect(dest);
  secret.connect(dest);
  const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];

  // vento
  const wind = ctx.createBufferSource();
  wind.buffer = noise(ctx);
  wind.loop = true;
  const wf = ctx.createBiquadFilter();
  wf.type = "bandpass";
  wf.frequency.value = 500;
  wf.Q.value = 0.7;
  const wg = ctx.createGain();
  wg.gain.value = 0.08;
  const wlfo = ctx.createOscillator();
  wlfo.frequency.value = 0.12;
  const wlfoG = ctx.createGain();
  wlfoG.gain.value = 220;
  wlfo.connect(wlfoG);
  wlfoG.connect(wf.frequency);
  const wlfo2 = ctx.createOscillator();
  wlfo2.frequency.value = 0.07;
  const wlfo2G = ctx.createGain();
  wlfo2G.gain.value = 0.04;
  wlfo2.connect(wlfo2G);
  wlfo2G.connect(wg.gain);
  wind.connect(wf);
  wf.connect(wg);
  wg.connect(forest);
  wind.start();
  wlfo.start();
  wlfo2.start();
  sources.push(wind, wlfo, wlfo2);

  // grilos: 3 tons agudos cujo volume pulsa rápido (AM)
  [4300, 4650, 5100].forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0.0;
    const am = ctx.createOscillator();
    am.type = "square";
    am.frequency.value = 11 + i * 2.3; // "cri-cri-cri"
    const amG = ctx.createGain();
    amG.gain.value = 0.006;
    const bias = ctx.createConstantSource();
    bias.offset.value = 0.006;
    am.connect(amG);
    amG.connect(g.gain);
    bias.connect(g.gain);
    osc.connect(g);
    g.connect(forest);
    osc.start();
    am.start();
    bias.start();
    sources.push(osc, am);
  });

  // zumbido do observatório
  [55, 82.5, 110.4].forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i ? "sine" : "triangle";
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0.03 / (i + 1);
    osc.connect(g);
    g.connect(secret);
    osc.start();
    sources.push(osc);
  });

  return {
    setZone(zone: "library" | "forest" | "secret") {
      const t = ctx.currentTime;
      forest.gain.setTargetAtTime(zone === "forest" ? 1 : 0, t, 0.8);
      secret.gain.setTargetAtTime(zone === "secret" ? 1 : 0, t, 0.8);
    },
    stop() {
      const t = ctx.currentTime;
      forest.gain.setTargetAtTime(0, t, 0.3);
      secret.gain.setTargetAtTime(0, t, 0.3);
      sources.forEach((src) => src.stop(t + 2));
    },
  };
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880];

/** Sininho mágico: duas parciais (a nota e um harmônico) que se apagam em ~3 s. */
export function playChime(ctx: BaseAudioContext, dest: AudioNode, when = ctx.currentTime) {
  const base = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)] * (Math.random() < 0.3 ? 2 : 1);
  [
    { f: base, gain: 0.07, dur: 3.5 },
    { f: base * 2.76, gain: 0.025, dur: 1.8 },
  ].forEach(({ f, gain, dur }) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  });
}

/** Travessia de portal: sopro que sobe dos graves aos agudos + duas notas de sino. */
export function playPortal(ctx: BaseAudioContext, dest: AudioNode, when = ctx.currentTime) {
  burst(ctx, dest, when, { type: "bandpass", from: 250, to: 4200, q: 1.4, gain: 0.35, dur: 0.9, attack: 0.5 });
  thump(ctx, dest, when, 70, 40, 0.3, 0.6);
  [659.25, 987.77].forEach((f, i) => {
    const t = when + 0.55 + i * 0.12;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 2.3);
  });
}
