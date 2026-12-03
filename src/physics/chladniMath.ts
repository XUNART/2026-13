export type PlateShape = 'square' | 'circular';

export interface ChladniMode {
  id: string;
  name: string;
  subtitle: string;
  n: number;
  m: number;
  mix: number; // -1 to 1, controls cos(n)cos(m) + mix * cos(m)cos(n)
  frequency: number; // Hz
  shape: PlateShape;
}

export interface GuidedLesson {
  id: string;
  step: string;
  title: string;
  concept: string;
  explanation: string;
  formulaNote: string;
  targetState: {
    shape: PlateShape;
    n: number;
    m: number;
    mix: number;
    frequency: number;
    showField: boolean;
  };
}

export interface ChallengeTarget {
  id: string;
  title: string;
  hint: string;
  shape: PlateShape;
  targetFrequency: number;
  targetN: number;
  targetM: number;
  targetMix: number;
  toleranceHz: number;
}

export const MINERAL_PALETTES = [
  {
    id: 'champagne',
    name: '香槟石英',
    primary: [244, 212, 152] as [number, number, number],
    secondary: [255, 245, 224] as [number, number, number],
    accentHex: '#E5B869',
  },
  {
    id: 'moonstone',
    name: '月光银砂',
    primary: [212, 224, 242] as [number, number, number],
    secondary: [248, 250, 255] as [number, number, number],
    accentHex: '#CBD5E1',
  },
  {
    id: 'celadon',
    name: '青瓷玉粉',
    primary: [148, 224, 206] as [number, number, number],
    secondary: [228, 250, 245] as [number, number, number],
    accentHex: '#6EE7B7',
  },
  {
    id: 'cinnabar',
    name: '赤金朱砂',
    primary: [242, 148, 122] as [number, number, number],
    secondary: [255, 224, 198] as [number, number, number],
    accentHex: '#F2947A',
  },
] as const;

export type MineralPaletteId = (typeof MINERAL_PALETTES)[number]['id'];

/**
 * Curated resonant eigenmodes following Chladni's law f ∝ (m + 2n)^p
 */
export const SQUARE_MODES: ChladniMode[] = [
  { id: 'sq-1', name: '十字正交', subtitle: '一阶基频对称模态', n: 1, m: 2, mix: -1, frequency: 196, shape: 'square' },
  { id: 'sq-2', name: '菱形穹顶', subtitle: '同相叠加闭合波节', n: 1, m: 3, mix: 1, frequency: 278, shape: 'square' },
  { id: 'sq-3', name: '四叶花冠', subtitle: '经典四象限驻波', n: 2, m: 3, mix: 1, frequency: 392, shape: 'square' },
  { id: 'sq-4', name: '双蝶交错', subtitle: '反相对称节点分裂', n: 2, m: 3, mix: -1, frequency: 440, shape: 'square' },
  { id: 'sq-5', name: '星芒八角', subtitle: '高阶对角线驻波', n: 3, m: 4, mix: -1, frequency: 587, shape: 'square' },
  { id: 'sq-6', name: '锦绣回纹', subtitle: '同相谐波网格', n: 3, m: 5, mix: 1, frequency: 740, shape: 'square' },
  { id: 'sq-7', name: '琉璃万花', subtitle: '八重对称晶体图腾', n: 3, m: 5, mix: -1, frequency: 880, shape: 'square' },
  { id: 'sq-8', name: '繁星织网', subtitle: '高频精细驻波阵', n: 4, m: 7, mix: -1, frequency: 1175, shape: 'square' },
  { id: 'sq-9', name: '敦煌藻井', subtitle: '高阶复合谐振', n: 5, m: 8, mix: 1, frequency: 1480, shape: 'square' },
  { id: 'sq-10', name: '微观晶格', subtitle: '极高频细密驻波', n: 6, m: 9, mix: -1, frequency: 1865, shape: 'square' },
];

export const CIRCULAR_MODES: ChladniMode[] = [
  { id: 'ci-1', name: '双瓣弦月', subtitle: '单径向节线模态', n: 2, m: 1, mix: 1, frequency: 220, shape: 'circular' },
  { id: 'ci-2', name: '四叶海星', subtitle: '二重角向对称波节', n: 4, m: 1, mix: 1, frequency: 349, shape: 'circular' },
  { id: 'ci-3', name: '同心涟漪', subtitle: '纯径向零阶贝塞尔环', n: 0, m: 3, mix: 1, frequency: 494, shape: 'circular' },
  { id: 'ci-4', name: '六瓣莲台', subtitle: '角向与径向混合模态', n: 3, m: 2, mix: 1, frequency: 659, shape: 'circular' },
  { id: 'ci-5', name: '日晷星轮', subtitle: '八辐条双环共振', n: 4, m: 2, mix: 1, frequency: 831, shape: 'circular' },
  { id: 'ci-6', name: '曼陀罗华', subtitle: '十重花瓣高频驻波', n: 5, m: 3, mix: 1, frequency: 1109, shape: 'circular' },
  { id: 'ci-7', name: '声学日冕', subtitle: '十二瓣精密贝塞尔阵', n: 6, m: 3, mix: 1, frequency: 1397, shape: 'circular' },
  { id: 'ci-8', name: '星云漩涡', subtitle: '高阶多环微细干涉', n: 7, m: 4, mix: 1, frequency: 1760, shape: 'circular' },
];

export const GUIDED_LESSONS: GuidedLesson[] = [
  {
    id: 'lesson-1',
    step: '01',
    title: '波节与波腹：沙粒为什么会排队？',
    concept: '驻波动力学',
    explanation:
      '金属板受声波驱动产生驻波。开启波腹热力透视后，亮金色与冷蓝色区域是剧烈上下振动的「波腹」，沙粒被不断弹飞；而黑色静止边界是振幅为零的「波节线」，沙粒落入后便安静停留。',
    formulaNote: '当 W(x, y) = 0 时，质点加速度为零，形成稳定几何图案。',
    targetState: {
      shape: 'square',
      n: 2,
      m: 3,
      mix: 1,
      frequency: 392,
      showField: true,
    },
  },
  {
    id: 'lesson-2',
    step: '02',
    title: '频率跃迁：克拉尼定律的几何细分',
    concept: '频率与节线密度',
    explanation:
      '物理学家恩斯特·克拉尼发现共振频率近似正比于节线阶数平方 f ∝ (m + 2n)²。当频率从 392 Hz 升高到 1175 Hz，声波波长缩短，金属板上会分裂出更密集、更精巧的格子与星芒。',
    formulaNote: '频率越高 → 模态阶数 (n, m) 越大 → 几何网格越精细。',
    targetState: {
      shape: 'square',
      n: 4,
      m: 7,
      mix: -1,
      frequency: 1175,
      showField: false,
    },
  },
  {
    id: 'lesson-3',
    step: '03',
    title: '模态叠加：两个波如何织出星芒？',
    concept: '简并模态干涉',
    explanation:
      '在对称方板上，(n, m) 与 (m, n) 具有相同本征频率，称为简并模态。改变混合系数 κ（从 +1 滑向 -1），同相叠加会闭合为圆润花瓣，反相叠加则切出锐利的对角线星芒。',
    formulaNote: 'W = cos(nπx)cos(mπy) + κ · cos(mπx)cos(nπy)',
    targetState: {
      shape: 'square',
      n: 3,
      m: 5,
      mix: -1,
      frequency: 880,
      showField: false,
    },
  },
  {
    id: 'lesson-4',
    step: '04',
    title: '圆形金属板与贝塞尔函数',
    concept: '极坐标柱面驻波',
    explanation:
      '当边界从正方形变成圆形，驻波解从三角余弦变成「贝塞尔函数 Jₙ(kr)」。它天然将中心点固定，并沿径向分裂出同心圆环，沿角度分裂出对称花瓣——就像乐器鼓面的真实振动。',
    formulaNote: 'W(r, θ) = Jₙ(kₙ,ₘ · r) · cos(nθ) = 0',
    targetState: {
      shape: 'circular',
      n: 5,
      m: 3,
      mix: 1,
      frequency: 1109,
      showField: false,
    },
  },
];

export const CHALLENGES: ChallengeTarget[] = [
  {
    id: 'ch-1',
    title: '寻找四叶花冠共振点',
    hint: '在方形金属板上，于 350 – 430 Hz 区间微调频率，直到沙粒锁定为四象限对称花瓣。',
    shape: 'square',
    targetFrequency: 392,
    targetN: 2,
    targetM: 3,
    targetMix: 1,
    toleranceHz: 14,
  },
  {
    id: 'ch-2',
    title: '捕获琉璃八重星芒',
    hint: '将频率提升至高音区 840 – 920 Hz，找到最锐利的八重对称晶体共振峰。',
    shape: 'square',
    targetFrequency: 880,
    targetN: 3,
    targetM: 5,
    targetMix: -1,
    toleranceHz: 18,
  },
  {
    id: 'ch-3',
    title: '激发圆形同心涟漪',
    hint: '切换至圆形金属板，寻找 460 – 530 Hz 之间的纯径向零阶贝塞尔同心圆环。',
    shape: 'circular',
    targetFrequency: 494,
    targetN: 0,
    targetM: 3,
    targetMix: 1,
    toleranceHz: 16,
  },
];

/**
 * First-kind Bessel function J_n(x) via power series (accurate for x <= 25, n <= 10)
 */
export function besselJ(n: number, x: number): number {
  const absN = Math.abs(Math.round(n));
  if (x === 0) return absN === 0 ? 1 : 0;

  const halfX = x * 0.5;
  let term = 1;
  for (let i = 1; i <= absN; i++) {
    term *= halfX / i;
  }

  let sum = term;
  const negHalfXSq = -halfX * halfX;
  for (let k = 1; k <= 26; k++) {
    term *= negHalfXSq / (k * (k + absN));
    sum += term;
    if (Math.abs(term) < 1e-8) break;
  }
  return sum;
}

/**
 * Approximate m-th positive Neumann root k_{n,m} for free-edge circular plate
 */
const NEUMANN_ZEROS: number[][] = [
  // n = 0
  [3.8317, 7.0156, 10.1735, 13.3237, 16.4706],
  // n = 1
  [1.8412, 5.3314, 8.5363, 11.706, 14.8636],
  // n = 2
  [3.0542, 6.7061, 9.9695, 13.1704, 16.3475],
  // n = 3
  [4.2012, 8.0152, 11.3459, 14.5858, 17.7887],
  // n = 4
  [5.3175, 9.2824, 12.6819, 15.9641, 19.196],
  // n = 5
  [6.4156, 10.5199, 13.9872, 17.3128, 20.5755],
  // n = 6
  [7.5013, 11.7349, 15.2682, 18.6374, 21.9317],
  // n = 7
  [8.5778, 12.9324, 16.5294, 19.9419, 23.2681],
];

export function getCircularWaveNumber(n: number, m: number): number {
  const ni = Math.max(0, Math.min(7, Math.round(n)));
  const mi = Math.max(1, Math.min(5, Math.round(m))) - 1;
  return NEUMANN_ZEROS[ni][mi];
}

export interface ResonanceEvaluation {
  resonanceQ: number; // 0..1 sharpness of resonance
  nearestMode: ChladniMode;
  effectiveN: number;
  effectiveM: number;
  effectiveMix: number;
}

/**
 * Given continuous frequency f in Hz and plate shape, determines how close
 * the system is to a true eigenmode resonance peak.
 */
export function evaluateResonanceAtFrequency(
  frequency: number,
  shape: PlateShape
): ResonanceEvaluation {
  const catalog = shape === 'square' ? SQUARE_MODES : CIRCULAR_MODES;
  let bestMode = catalog[0];
  let bestDist = Infinity;

  for (const mode of catalog) {
    const d = Math.abs(frequency - mode.frequency);
    if (d < bestDist) {
      bestDist = d;
      bestMode = mode;
    }
  }

  // Lorentzian Q factor around nearest eigenfrequency
  const bandwidth = Math.max(22, bestMode.frequency * 0.065);
  const resonanceQ = (bandwidth * bandwidth) / (bestDist * bestDist + bandwidth * bandwidth);

  return {
    resonanceQ,
    nearestMode: bestMode,
    effectiveN: bestMode.n,
    effectiveM: bestMode.m,
    effectiveMix: bestMode.mix,
  };
}

/**
 * Evaluate standing wave amplitude W(x, y) in [-1, 1] x [-1, 1]
 */
export function evaluateWave(
  x: number,
  y: number,
  shape: PlateShape,
  n: number,
  m: number,
  mix: number
): number {
  if (shape === 'square') {
    // Map x, y in [-1, 1] -> u, v in [0, 1] for free-edge Chladni symmetry
    const u = (x + 1) * 0.5;
    const v = (y + 1) * 0.5;
    const pi = Math.PI;
    const term1 = Math.cos(n * pi * u) * Math.cos(m * pi * v);
    const term2 = Math.cos(m * pi * u) * Math.cos(n * pi * v);
    const norm = 1 + Math.abs(mix);
    return (term1 + mix * term2) / (norm || 1);
  } else {
    const r = Math.hypot(x, y);
    if (r > 1) return 1;
    const theta = Math.atan2(y, x);
    const k = getCircularWaveNumber(n, m);
    const radial = besselJ(n, k * r);
    const angular = n === 0 ? 1 : Math.cos(n * theta);
    return radial * angular;
  }
}

/**
 * Precomputed radial Bessel lookup table for ultra-fast 60fps particle updates on circular plates
 */
export function buildRadialLookup(n: number, m: number, steps = 256): Float32Array {
  const lut = new Float32Array(steps + 1);
  const k = getCircularWaveNumber(n, m);
  for (let i = 0; i <= steps; i++) {
    const r = i / steps;
    lut[i] = besselJ(n, k * r);
  }
  return lut;
}

export function computeChallengeMatch(
  challenge: ChallengeTarget,
  shape: PlateShape,
  frequency: number,
  n: number,
  m: number,
  mix: number
): number {
  if (shape !== challenge.shape) return 0;
  const freqDiff = Math.abs(frequency - challenge.targetFrequency);
  const freqScore = Math.exp(-(freqDiff * freqDiff) / (2 * challenge.toleranceHz * challenge.toleranceHz * 2.4));
  const modeMatch =
    (Math.round(n) === challenge.targetN && Math.round(m) === challenge.targetM) ||
    (Math.round(n) === challenge.targetM && Math.round(m) === challenge.targetN);
  const mixMatch = 1 - Math.min(1, Math.abs(mix - challenge.targetMix) * 0.5);
  const raw = freqScore * (modeMatch ? 1 : 0.72) * (0.65 + 0.35 * mixMatch);
  return Math.round(Math.max(0, Math.min(100, raw * 100)));
}
