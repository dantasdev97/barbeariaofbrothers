/**
 * Física dos gestos do admin, tirada do *Designing Fluid Interfaces* (Apple).
 *
 * Os gestos (voltar com o dedo, fechar a gaveta, deslizar uma linha) mexem no
 * `transform` directamente, sem passar pelo React a cada frame: um re-render
 * por `touchmove` é o que faz um gesto parecer pesado num telemóvel médio.
 */

/**
 * Para onde o gesto *ia*, não onde o dedo largou.
 *
 * É a função de projecção que a Apple publica com o exemplo do PiP: com a
 * mesma desaceleração do scroll, um flick curto e rápido chega tão longe
 * como um arrasto lento e comprido — e é assim que deve ser.
 */
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Resistência progressiva para lá do limite: quanto mais longe, menos o
 * elemento acompanha o dedo. Parar a seco parece avaria; resistir diz "não há
 * mais nada aqui".
 */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  const sign = Math.sign(overshoot);
  const abs = Math.abs(overshoot);
  return (sign * (abs * dimension * constant)) / (dimension + constant * abs);
}

/**
 * Velocidade (px/s) a partir dos últimos pontos do gesto. Usar só o último
 * `touchmove` dá valores loucos — dois eventos podem chegar no mesmo ms.
 */
export class VelocityTracker {
  private samples: { x: number; t: number }[] = [];

  reset() {
    this.samples = [];
  }

  add(x: number, t = performance.now()) {
    this.samples.push({ x, t });
    // Só interessa o fim do gesto.
    const cutoff = t - 100;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) {
      this.samples.shift();
    }
  }

  velocity(): number {
    if (this.samples.length < 2) return 0;
    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    const dt = last.t - first.t;
    if (dt <= 0) return 0;
    return ((last.x - first.x) / dt) * 1000;
  }
}

/**
 * Toque físico curto, onde existe. O Safari do iPhone não implementa a
 * Vibration API e ignora isto em silêncio; o Android e a app nativa sentem.
 */
export function tick(ms = 8) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // sem haptics não é erro
  }
}

/** Utilizador pediu menos movimento. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Corre como app: atalho no ecrã principal (PWA) ou dentro do Capacitor.
 *
 * É aí — e só aí — que o gesto de voltar faz falta. No Safari normal o
 * próprio browser já volta com o dedo na borda, e dois gestos no mesmo sítio
 * lutavam um com o outro.
 */
export function runsAsApp(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone) return true;
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  return document.documentElement.classList.contains("capacitor-native");
}
