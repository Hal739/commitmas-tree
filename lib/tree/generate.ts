import { PALETTE } from "./palette";
import { createRandom, hashString, noise2d } from "./random";
import type { ActivityStats } from "./stats";

/** キャンバスの一辺（px） */
export const TREE_SIZE = 64;

/** 成長パラメータ（描画結果を見ながら調整する） */
export const GROWTH = {
  /** 活動何日ごとに幹が 1px 伸びるか */
  daysPerTrunkPx: 9,
  /** 最初の枝が生える活動日数 */
  firstBranchDay: 18,
  /** 何日ごとに新しい枝が生えるか */
  daysPerBranch: 54,
  /** 枝が生えてから何日ごとに 1px 伸びるか */
  daysPerBranchPx: 8,
  /** 枝の最大の段数 */
  maxBranches: 7,
  /**
   * 活動の少ない人の木も育つように、最初の数日の成長に上乗せする日数の上限。
   * 上乗せは活動 1 年分に近づくほど減り、育ちきった木の大きさは変わらない
   */
  earlyBoost: 140,
  /** 上乗せがほぼ最大になるまでの活動日数の目安 */
  earlyBoostDays: 5,
};

/** 1 年の日数。成長の上乗せがなくなる活動日数 */
const DAYS_PER_YEAR = 365;

/**
 * 木の形を決めるときの「育った日数」。はじめは速く育ち、だんだん実際の活動日数に近づく。
 * 例: 活動 5 日 → 92 日、10 日 → 128 日、50 日 → 171 日、200 日 → 263 日、365 日 → 365 日
 */
export function growthDays(activeDays: number) {
  const early = 1 - Math.exp(-activeDays / GROWTH.earlyBoostDays);
  const fade = Math.max(0, 1 - activeDays / DAYS_PER_YEAR);
  return activeDays + GROWTH.earlyBoost * early * fade;
}

/** 地面に置くプレゼントの数（中身は統計 1 つずつ） */
const PRESENT_COUNT = 4;

/** 地面の最上段の y */
const GROUND_Y = TREE_SIZE - 8;
/** 幹の中心の x */
const ROOT_X = 32;
/** 枝の生えない根元の高さ */
const BARE_TRUNK = 4;
/** 星が画面に収まる幹の最大の高さ */
const MAX_TRUNK = 44;
/** 枝の最大の長さ（画面の端に届かないように） */
const MAX_BRANCH = 26;
/** 枝の段の間隔（px） */
const BRANCH_SPACING = GROWTH.daysPerBranch / GROWTH.daysPerTrunkPx;
/** 枝の長さを、枝から幹の先端までの高さの何倍までにするか（木を円錐に収める） */
const CONE_SLOPE = 0.5;

export type TreeInput = {
  /** 木の個性を決める文字列（GitHub ユーザー名） */
  seed: string;
  stats: ActivityStats;
  /**
   * 夜空・雪山・雪の地面も描くか（既定は true）。
   * false にすると木・影・プレゼントだけを描き、残りは透明になる。
   */
  background?: boolean;
  /** 蓋を開けて描くプレゼントの番号 */
  openPresent?: number | null;
  /** 少し持ち上げて描くプレゼントの番号（ポインターを乗せたときなど） */
  liftedPresent?: number | null;
};

/** 地面に置くプレゼントの箱（リボンの結び目は含まない） */
export type PresentBox = {
  left: number;
  top: number;
  width: number;
  height: number;
  blue: boolean;
};

/** 透明なピクセル */
export const TRANSPARENT = "";

/** 64×64 の各ピクセルの色（#RRGGBB、透明は TRANSPARENT）を行優先で並べた配列 */
export type TreePixels = string[];

/**
 * きらめくピクセル。時間を 1 コマずつ進め、frames[(コマ + phase) % frames.length] の色で上書きする。
 * null のコマは元の絵のまま。
 */
export type Twinkle = {
  x: number;
  y: number;
  phase: number;
  frames: (string | null)[];
};

/** 木の絵と、その上できらめくピクセル */
export type TreeImage = { pixels: TreePixels; twinkles: Twinkle[] };

/** 地面の最上段が、キャンバスの下端から何ドット上にあるか */
export const GROUND_DEPTH = TREE_SIZE - GROUND_Y;

type Point = { x: number; y: number };

type Branch = {
  /** 段の番号（0 が一番下） */
  tier: number;
  /** -1: 左, 1: 右 */
  side: -1 | 1;
  /** この段の基準の長さ（左右の揺らぎを入れる前） */
  tierLength: number;
  /** 幹から枝先までの点。t は根元 0 〜 枝先 1 */
  points: (Point & { t: number })[];
};

type TreeShape = {
  trunkHeight: number;
  trunkWidth: number;
  /** 幹の先端の y */
  topY: number;
  branches: Branch[];
  /** 木の一番広いところの半分の幅 */
  halfWidth: number;
};

/** ユーザー名と活動データから木のドット絵を生成する。同じ入力からは必ず同じ絵になる */
export function generateTree(input: TreeInput): TreePixels {
  return renderTree(input).pixels;
}

/** generateTree と同じ絵に、電飾と星の色の移り変わりを添えて返す */
export function renderTree({
  seed,
  stats,
  background = true,
  openPresent = null,
  liftedPresent = null,
}: TreeInput): TreeImage {
  const seedOf = seedFactory(seed);
  const twinkles: PendingTwinkle[] = [];

  const grid = new Grid(background ? PALETTE.background.sky : TRANSPARENT);
  const shape = growTree(stats, seedOf);

  if (background) {
    drawSky(grid);
    drawHills(grid, seedOf("hills"));
    drawSnowfall(grid, seedOf("snowfall"));
    drawGround(grid, seedOf("ground"));
  }
  drawTreeShadow(grid, shape);
  drawTrunk(grid, shape);
  drawBranches(grid, shape);
  const foliage = growFoliage(shape, stats, seedOf);
  paintFoliage(grid, foliage, stats, seedOf("shade"));
  drawOrnaments(grid, foliage, stats, seedOf("ornaments"), twinkles);
  drawStar(grid, shape, stats, twinkles);
  drawPresents(grid, placePresents(shape, seedOf("presents")), openPresent, liftedPresent);

  return {
    pixels: grid.pixels,
    // 後から描いたプレゼントなどに隠れたものは光らせない
    twinkles: twinkles
      .filter(({ x, y, base }) => grid.get(x, y) === base)
      .map(({ x, y, phase, frames }) => ({ x, y, phase, frames })),
  };
}

/** 登録したときの下の色。描き終わりまで同じなら、まだ見えている */
type PendingTwinkle = Twinkle & { base: string };

/** generateTree と同じ入力で、地面のプレゼントの位置を返す（クリックの当たり判定用） */
export function layoutPresents({ seed, stats }: Pick<TreeInput, "seed" | "stats">): PresentBox[] {
  const seedOf = seedFactory(seed);
  return placePresents(growTree(stats, seedOf), seedOf("presents"));
}

function seedFactory(seed: string) {
  return (salt: string) => hashString(`${seed.toLowerCase()}:${salt}`);
}

// ---------------------------------------------------------------------------
// 1. ピクセルグリッド

class Grid {
  readonly pixels: TreePixels;

  constructor(fill: string) {
    this.pixels = new Array<string>(TREE_SIZE * TREE_SIZE).fill(fill);
  }

  get(x: number, y: number) {
    return inBounds(x, y) ? this.pixels[y * TREE_SIZE + x] : undefined;
  }

  set(x: number, y: number, color: string) {
    if (inBounds(x, y)) this.pixels[y * TREE_SIZE + x] = color;
  }

  fillRect(x: number, y: number, width: number, height: number, color: string) {
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) this.set(x + dx, y + dy, color);
    }
  }
}

/** 葉のあるピクセルと、そこを覆っている段（上の段ほど大きい値）を記録する */
class Mask {
  private readonly data = new Uint8Array(TREE_SIZE * TREE_SIZE);
  size = 0;

  has(x: number, y: number) {
    return this.layer(x, y) > 0;
  }

  /** 0 は葉なし。上の段の葉は下の段の葉の手前に垂れ下がる */
  layer(x: number, y: number) {
    return inBounds(x, y) ? this.data[y * TREE_SIZE + x] : 0;
  }

  add(x: number, y: number, layer: number) {
    if (!inBounds(x, y)) return;
    const index = y * TREE_SIZE + x;
    if (this.data[index] === 0) this.size++;
    this.data[index] = Math.max(this.data[index], layer);
  }

  *points(): Generator<Point> {
    for (let y = 0; y < TREE_SIZE; y++) {
      for (let x = 0; x < TREE_SIZE; x++) if (this.has(x, y)) yield { x, y };
    }
  }
}

function inBounds(x: number, y: number) {
  return x >= 0 && x < TREE_SIZE && y >= 0 && y < TREE_SIZE;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

// ---------------------------------------------------------------------------
// GitHub データ → 生成パラメータ

/** 葉の密度（総コントリビューション数）: 0.35〜1 */
function leafDensity(stats: ActivityStats) {
  return 0.35 + 0.65 * clamp01(Math.log10(stats.totalContributions + 1) / Math.log10(3000));
}

/** 葉の明るさ（1 日あたりの活動量）: 0〜1 */
function leafBrightness(stats: ActivityStats) {
  return clamp01(Math.log2(stats.averagePerActiveDay + 1) / Math.log2(13));
}

/** 装飾の豪華さ（最長連続活動日数）: 0〜1 */
function decorationRichness(stats: ActivityStats) {
  return clamp01(Math.log2(stats.longestStreak + 1) / Math.log2(61));
}

// ---------------------------------------------------------------------------
// 2〜3. 幹と枝の形

function growTree(
  stats: ActivityStats,
  seedOf: (salt: string) => number,
): TreeShape {
  // 形は小数の日数でよい（幹や枝の長さは切り捨てて整数のドットにする）
  const activeDays = growthDays(stats.activeDays);
  const trunkHeight = Math.min(
    MAX_TRUNK,
    BARE_TRUNK + Math.floor(activeDays / GROWTH.daysPerTrunkPx),
  );
  const topY = GROUND_Y - trunkHeight;
  const trunkWidth =
    trunkHeight < 14 ? 1 : trunkHeight < 26 ? 2 : trunkHeight < 38 ? 3 : 4;

  const branchCount =
    activeDays < GROWTH.firstBranchDay
      ? 0
      : Math.min(
          GROWTH.maxBranches,
          1 + Math.floor((activeDays - GROWTH.firstBranchDay) / GROWTH.daysPerBranch),
        );

  const branches: Branch[] = [];
  let halfWidth = 1;

  for (let tier = 0; tier < branchCount; tier++) {
    const birthDay = GROWTH.firstBranchDay + tier * GROWTH.daysPerBranch;
    // 枝は生えた時点の幹の先端の高さに付き、その後も同じ高さに残る
    const attachHeight = BARE_TRUNK - 1 + Math.floor(birthDay / GROWTH.daysPerTrunkPx);
    if (attachHeight > trunkHeight - 1) break;

    const attachY = GROUND_Y - 1 - attachHeight;
    const age = activeDays - birthDay;
    // 下の枝ほど早く生まれて長く育つ。上に行くほど円錐に収まるよう短くする
    const room = attachY - topY;
    const tierLength = Math.min(
      1 + Math.floor(age / GROWTH.daysPerBranchPx),
      Math.round(room * CONE_SLOPE) + 2,
      MAX_BRANCH,
    );

    const random = createRandom(seedOf(`branch${tier}`));
    for (const side of [-1, 1] as const) {
      const length = Math.max(1, tierLength + (tierLength >= 3 ? random.int(-1, 1) : 0));
      const droop = length * (0.12 + random.next() * 0.1);
      const points: Branch["points"] = [];
      for (let dx = 0; dx <= length; dx++) {
        const t = dx / length;
        // 枝先は緩やかに下へ傾ける
        const y = Math.min(GROUND_Y - 2, attachY + Math.round(t * t * droop));
        points.push({ x: ROOT_X + side * dx, y, t });
      }
      branches.push({ tier, side, tierLength, points });
      halfWidth = Math.max(halfWidth, length);
    }
  }

  return { trunkHeight, trunkWidth, topY, branches, halfWidth };
}

/** 幹の各段の幅（根元が太く、上に行くほど細い） */
function trunkColumns(shape: TreeShape, y: number): number[] {
  const height = GROUND_Y - 1 - y;
  const taper = height < BARE_TRUNK ? 1 : 1 - (height / shape.trunkHeight) * 0.6;
  const width = Math.max(1, Math.round(shape.trunkWidth * taper));
  const left = ROOT_X - Math.floor(width / 2);
  return Array.from({ length: width }, (_, i) => left + i);
}

function drawTrunk(grid: Grid, shape: TreeShape) {
  for (let y = shape.topY; y < GROUND_Y; y++) {
    const columns = trunkColumns(shape, y);
    columns.forEach((x, i) => {
      const color =
        columns.length === 1
          ? PALETTE.wood.base
          : i === 0
            ? PALETTE.wood.highlight
            : i === columns.length - 1
              ? PALETTE.wood.shadow
              : PALETTE.wood.base;
      grid.set(x, y, color);
    });
  }
  // 太い幹は根元を少し広げる
  if (shape.trunkWidth >= 3) {
    const base = trunkColumns(shape, GROUND_Y - 1);
    grid.set(base[0] - 1, GROUND_Y - 1, PALETTE.wood.shadow);
    grid.set(base[base.length - 1] + 1, GROUND_Y - 1, PALETTE.wood.shadow);
  }
}

function drawBranches(grid: Grid, shape: TreeShape) {
  for (const branch of shape.branches) {
    let previous: Point | null = null;
    for (const point of branch.points) {
      grid.set(point.x, point.y, PALETTE.wood.branch);
      // 垂れ下がりで 1px 以上段差ができたら縦につなぐ
      if (previous) {
        for (let y = previous.y + 1; y < point.y; y++) {
          grid.set(point.x, y, PALETTE.wood.branch);
        }
      }
      previous = point;
    }
  }
}

// ---------------------------------------------------------------------------
// 4. 葉

function growFoliage(
  shape: TreeShape,
  stats: ActivityStats,
  seedOf: (salt: string) => number,
): Mask {
  const mask = new Mask();
  const density = leafDensity(stats);
  // 葉の抜けやすさ。活動が少ないと葉がまばらになり、枝が見える
  const innerChance = 0.75 + 0.25 * density;
  const edgeChance = 0.45 + 0.55 * density;
  const onBranchChance = 0.5 + 0.5 * density;

  for (const branch of shape.branches) {
    const seed = seedOf(`foliage${branch.tier}`);
    const thickness =
      Math.min(BRANCH_SPACING + 2, 2 + branch.tierLength * 0.4) * (0.7 + 0.3 * density);
    const below = 1 + Math.round(branch.tierLength * 0.08);

    for (const { x, y, t } of branch.points) {
      // 根元ほど厚く、枝先ほど薄く。輪郭は揺らがせる
      let up = Math.max(1, Math.round(thickness * (1 - t * 0.8)));
      if (t > 0.2) up += Math.floor(noise2d(seed, x, 0) * 3) - 1;
      const down = t > 0.85 ? 0 : below;

      for (let ly = y - up; ly <= y + down; ly++) {
        if (ly >= GROUND_Y) continue;
        const isEdge = ly === y - up || ly === y + down;
        const chance = ly === y ? onBranchChance : isEdge ? edgeChance : innerChance;
        if (noise2d(seed, x, ly + 100) < chance) mask.add(x, ly, branch.tier + 1);
      }
    }
  }

  // 先端の小さな円錐（星の下の葉）
  const seed = seedOf("leader");
  const leaderHeight = 3 + Math.min(5, Math.floor(shape.trunkHeight / 8));
  const leaderLayer = GROWTH.maxBranches + 1;
  for (let k = 0; k < leaderHeight; k++) {
    const y = shape.topY + k;
    const halfWidth = Math.floor(k * 0.6);
    for (let x = ROOT_X - halfWidth; x <= ROOT_X + halfWidth; x++) {
      const isEdge = Math.abs(x - ROOT_X) === halfWidth && halfWidth > 0;
      if (!isEdge || noise2d(seed, x, y) < edgeChance) mask.add(x, y, leaderLayer);
    }
  }

  return mask;
}

// ---------------------------------------------------------------------------
// 5. 陰影（光源は上）

function paintFoliage(grid: Grid, foliage: Mask, stats: ActivityStats, seed: number) {
  const brightness = leafBrightness(stats);
  const highlightChance = 0.1 + 0.5 * brightness;
  const sparkleChance = 0.12 * brightness;
  const dullChance = 0.2 * (1 - brightness);

  for (const { x, y } of foliage.points()) {
    const roll = noise2d(seed, x, y);
    const layer = foliage.layer(x, y);
    let color: string;
    if (!foliage.has(x, y - 1)) {
      color = roll < highlightChance ? PALETTE.foliage.highlight : PALETTE.foliage.light;
    } else if (foliage.layer(x, y + 1) < layer) {
      // 段の下端（下が空か、下の段に重なっている）
      color = PALETTE.foliage.shadow;
    } else if (
      foliage.layer(x, y - 1) > layer ||
      foliage.layer(x, y + 2) < layer ||
      !foliage.has(x + 1, y)
    ) {
      // 上の段の陰になる部分と、下端・右端の手前
      color = PALETTE.foliage.dark;
    } else if (roll < sparkleChance) {
      color = PALETTE.foliage.light;
    } else if (roll > 1 - dullChance) {
      color = PALETTE.foliage.dark;
    } else {
      color = PALETTE.foliage.base;
    }
    grid.set(x, y, color);
  }
}

// ---------------------------------------------------------------------------
// 6. 装飾

/** 葉がこのドット数より少ない木は、飾りの量に下限を設ける */
const SMALL_TREE_FOLIAGE = 400;

function drawOrnaments(
  grid: Grid,
  foliage: Mask,
  stats: ActivityStats,
  seed: number,
  twinkles: PendingTwinkle[],
) {
  const richness = decorationRichness(stats);
  // 小さい木は連続日数も短くなりがちで飾りが付かないので、木が小さいほど下限を上げる
  const smallness = clamp01(1 - foliage.size / SMALL_TREE_FOLIAGE);
  const ornamentLevel = Math.max(richness, 1.1 * smallness);
  const lightLevel = Math.max(clamp01((richness - 0.35) / 0.65), 0.8 * smallness);
  const ornamentCount = Math.round(foliage.size * 0.03 * ornamentLevel);
  const lightCount = Math.round(foliage.size * 0.035 * lightLevel);
  if (ornamentCount + lightCount === 0) return;

  // 上下が葉に囲まれた場所だけに飾る。並び順をノイズで決めると、木が育っても同じ場所に残る
  const candidates = [...foliage.points()]
    .filter(({ x, y }) => foliage.has(x, y - 1) && foliage.has(x, y + 1))
    .sort((a, b) => noise2d(seed, a.x, a.y) - noise2d(seed, b.x, b.y));

  const placed: Point[] = [];
  const isFree = ({ x, y }: Point) =>
    placed.every((p) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) >= 2);

  const ornamentColors = [PALETTE.ornament.red, PALETTE.ornament.blue, PALETTE.ornament.gold];
  const lightColors = [PALETTE.ornament.yellow, PALETTE.ornament.white];

  let ornaments = 0;
  let lights = 0;
  for (const point of candidates) {
    if (ornaments >= ornamentCount && lights >= lightCount) break;
    if (!isFree(point)) continue;
    const pickColor = (colors: readonly string[]) =>
      colors[Math.floor(noise2d(seed + 1, point.x, point.y) * colors.length)];

    if (ornaments < ornamentCount && (lights >= lightCount || placed.length % 2 === 0)) {
      grid.set(point.x, point.y, pickColor(ornamentColors));
      ornaments++;
    } else {
      const color = pickColor(lightColors);
      grid.set(point.x, point.y, color);
      // 周期とずれはノイズで決め、木が育っても同じ電飾は同じリズムで色が変わる
      const roll = noise2d(seed + 2, point.x, point.y);
      twinkles.push({
        ...point,
        phase: Math.floor(roll * 1000),
        frames: lightGlow(color, roll),
        base: color,
      });
      lights++;
    }
    placed.push(point);
  }
}

/** 電飾: ふだんの色と、となりの色のあいだを、ゆっくり行き来する */
function lightGlow(color: string, roll: number): string[] {
  const other = color === PALETTE.ornament.yellow ? PALETTE.ornament.red : PALETTE.ornament.blue;
  return glowFrames(color, other, 16 + Math.floor(roll * 12));
}

/** from の色から to の色へ、period コマかけてなめらかに行って戻る */
function glowFrames(from: string, to: string, period: number): string[] {
  return Array.from({ length: period }, (_, k) => {
    const weight = (1 - Math.cos((2 * Math.PI * k) / period)) / 2;
    return mixColor(from, to, weight);
  });
}

/** 2 つの色（#RRGGBB）を weight の割合で混ぜる */
function mixColor(from: string, to: string, weight: number) {
  const channel = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * weight))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

const SMALL_STAR = [".G.", "GYG", ".G."];
const BIG_STAR = ["..Y..", ".GYG.", "YYWYY", ".GYG.", ".G.G."];

/** 絵の中で描かれている範囲。表示の拡大率を、この範囲が画面に収まるように決める */
export type TreeExtent = {
  /** 一番上の描かれている行 */
  top: number;
  /** キャンバスの中心線（x = 32 の列の左端）から左右に何列まで届くか */
  halfWidth: number;
};

export function measureTree(pixels: TreePixels): TreeExtent {
  let top = TREE_SIZE;
  let halfWidth = 1;
  pixels.forEach((color, i) => {
    if (color === TRANSPARENT) return;
    const x = i % TREE_SIZE;
    top = Math.min(top, Math.floor(i / TREE_SIZE));
    halfWidth = Math.max(halfWidth, ROOT_X - x, x + 1 - ROOT_X);
  });
  return { top, halfWidth };
}

/** 星がふわっと明るくなって戻るまでのコマ数 */
const STAR_GLOW_PERIOD = 24;

function drawStar(
  grid: Grid,
  shape: TreeShape,
  stats: ActivityStats,
  twinkles: PendingTwinkle[],
) {
  const pattern = decorationRichness(stats) >= 0.65 ? BIG_STAR : SMALL_STAR;
  const size = pattern.length;
  const left = ROOT_X - Math.floor(size / 2);
  const top = shape.topY - size;
  const colors: Record<string, string> = {
    G: PALETTE.ornament.gold,
    Y: PALETTE.ornament.yellow,
    W: PALETTE.ornament.white,
  };
  // 星全体が一緒に、ひとつ明るい色へゆっくり移る
  const glowColors: Record<string, string> = {
    G: PALETTE.ornament.yellow,
    Y: PALETTE.ornament.white,
    W: PALETTE.ornament.white,
  };
  pattern.forEach((row, dy) => {
    [...row].forEach((cell, dx) => {
      if (cell === ".") return;
      const [x, y] = [left + dx, top + dy];
      grid.set(x, y, colors[cell]);
      twinkles.push({
        x,
        y,
        phase: 0,
        frames: glowFrames(colors[cell], glowColors[cell], STAR_GLOW_PERIOD),
        base: colors[cell],
      });
    });
  });
}

// ---------------------------------------------------------------------------
// 7. 背景

/** 空のグラデーションが始まる行。これより上は夜空の色のまま */
export const SKY_GRADIENT_TOP = 30;

/** y 行目の空の色。地平線に近いほど、1 行ずつ少しずつアクセント色に近づく */
export function skyColor(y: number) {
  if (y < SKY_GRADIENT_TOP) return PALETTE.background.sky;
  const t = Math.min(1, (y - SKY_GRADIENT_TOP + 1) / (GROUND_Y - SKY_GRADIENT_TOP));
  return mixColor(PALETTE.background.sky, PALETTE.background.accent, t);
}

function drawSky(grid: Grid) {
  for (let y = SKY_GRADIENT_TOP; y < GROUND_Y; y++) {
    grid.fillRect(0, y, TREE_SIZE, 1, skyColor(y));
  }
}

function drawHills(grid: Grid, seed: number) {
  const random = createRandom(seed);
  const phase1 = random.next() * Math.PI * 2;
  const phase2 = random.next() * Math.PI * 2;
  for (let x = 0; x < TREE_SIZE; x++) {
    const top = Math.round(
      51 + 1.5 * Math.sin(x * 0.15 + phase1) + 1.5 * Math.sin(x * 0.07 + phase2),
    );
    for (let y = top; y < GROUND_Y; y++) grid.set(x, y, PALETTE.background.snowDark);
  }
}

function drawSnowfall(grid: Grid, seed: number) {
  const random = createRandom(seed);
  for (let i = 0; i < 55; i++) {
    const x = random.int(0, TREE_SIZE - 1);
    const y = random.int(0, GROUND_Y - 6);
    // 一部は遠くの雪として暗くする
    const color = random.chance(0.3) ? PALETTE.background.snowDark : PALETTE.background.snowParticle;
    grid.set(x, y, color);
  }
}

function drawGround(grid: Grid, seed: number) {
  grid.fillRect(0, GROUND_Y, TREE_SIZE, TREE_SIZE - GROUND_Y, PALETTE.background.snow);

  // 積雪の盛り上がり
  const random = createRandom(seed);
  let mound = false;
  for (let x = 0; x < TREE_SIZE; x++) {
    if (random.chance(0.25)) mound = !mound;
    if (mound) grid.set(x, GROUND_Y - 1, PALETTE.background.snow);
  }

  // 手前の雪の凹凸
  for (let y = GROUND_Y + 3; y < TREE_SIZE; y++) {
    for (let x = 0; x < TREE_SIZE; x++) {
      if (random.chance(0.05)) grid.set(x, y, PALETTE.background.groundShadow);
    }
  }
}

/** 雪の上に落ちる木の影 */
function drawTreeShadow(grid: Grid, shape: TreeShape) {
  const half = Math.max(3, Math.round(shape.halfWidth * 0.8));
  for (let dy = 0; dy < 3; dy++) {
    const width = Math.round(half * Math.sqrt(1 - (dy / 3) ** 2));
    for (let x = ROOT_X - width; x <= ROOT_X + width; x++) {
      grid.set(x, GROUND_Y + dy, PALETTE.background.groundShadow);
    }
  }
}

function placePresents(shape: TreeShape, seed: number): PresentBox[] {
  const random = createRandom(seed);
  const firstColor = random.int(0, 1);
  // 幹から一番近い箱までと、箱同士のすき間（ドット）
  const trunkGap = Math.ceil(shape.trunkWidth / 2) + 3;
  const boxGap = 2;
  const offsets = { [-1]: trunkGap, [1]: trunkGap };
  const boxes: PresentBox[] = [];

  for (let i = 0; i < PRESENT_COUNT; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const width = random.int(5, 7);
    const height = random.int(4, 5);
    const left = side === 1 ? ROOT_X + offsets[1] : ROOT_X - offsets[-1] - width + 1;
    offsets[side] += width + boxGap;
    // 左右交互に置くので、同じ側でも隣同士でも色が交互になるようにする
    const blue = (i + Math.floor(i / 2) + firstColor) % 2 === 1;
    boxes.push({ left, top: GROUND_Y + 2 - height, width, height, blue });
  }
  return boxes;
}

function drawPresents(
  grid: Grid,
  boxes: PresentBox[],
  openIndex: number | null,
  liftedIndex: number | null,
) {
  boxes.forEach((present, i) => {
    const { left, width, height } = present;
    const top = present.top - (i === liftedIndex ? 1 : 0);
    const box = present.blue ? PALETTE.present.blue : PALETTE.present.red;
    const ribbon = present.blue ? PALETTE.present.whiteRibbon : PALETTE.present.goldRibbon;
    const ribbonX = left + Math.floor(width / 2);

    grid.fillRect(left, top, width, height, box);
    grid.fillRect(ribbonX, top, 1, height, ribbon);
    grid.fillRect(left, top + Math.floor(height / 2), width, 1, ribbon);

    if (i !== openIndex) {
      // リボンの結び目
      grid.set(ribbonX - 1, top - 1, ribbon);
      grid.set(ribbonX + 1, top - 1, ribbon);
      return;
    }

    // 開いた箱: 中が見え、蓋は浮き上がり、光がこぼれる
    grid.fillRect(left + 1, top, width - 2, 1, PALETTE.wood.shadow);
    const lidY = top - 4;
    grid.fillRect(left - 1, lidY, width + 2, 2, box);
    grid.fillRect(ribbonX, lidY, 1, 2, ribbon);
    grid.set(ribbonX - 1, lidY - 1, ribbon);
    grid.set(ribbonX + 1, lidY - 1, ribbon);
    grid.set(ribbonX, top - 1, PALETTE.ornament.yellow);
    grid.set(left, top - 2, PALETTE.ornament.white);
    grid.set(left + width - 1, top - 2, PALETTE.ornament.white);
  });
}
