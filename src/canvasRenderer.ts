import {
  APP_DATA,
  type ColorId,
  type ItemKind,
  type LocationId,
  type ObstacleKind,
  type VehicleColorPalette,
  type VehicleConfig,
  getColorById,
} from './gameData';

export interface RoadGeometry {
  width: number;
  height: number;
  roadWidth: number;
  roadLeft: number;
  roadRight: number;
  laneWidth: number;
  vehicleY: number;
  vehicleW: number;
  vehicleH: number;
  maxCurveAmp: number;
  forkSpread: number;
  forkBranchWidth: number;
}

export type RoadSegmentKind =
  | 'straight'
  | 'curveLeft'
  | 'curveRight'
  | 'fork'
  | 'seaBridge'
  | 'overpass';

export interface RoadSegment {
  kind: RoadSegmentKind;
  startY: number;
  endY: number;
  amplitude: number;
  /** 分かれ道専用：左右の看板に出す地点 */
  leftLocationId?: LocationId;
  rightLocationId?: LocationId;
  /** ゴールへ近づく 正解の 方向（endless時は undefined） */
  correctSide?: 'left' | 'right';
  /** プレイヤーが えらんだ 方向（確定前は null） */
  chosenBranch?: 'left' | 'right' | null;
  /** 確定後 0 -> 1 で 選んだ道を 中央へ、反対の道を 画面外へ ながす */
  branchVisualT?: number;
  /** まわりみち・せいかい 判定が 済んだか */
  detourResolved?: boolean;
}

export interface ForkBranchState {
  t: number;
  splitT: number;
  flareHalfW: number;
  leftCenterX: number;
  rightCenterX: number;
  leftHalfW: number;
  rightHalfW: number;
}

export interface RoadSample {
  /** メイン道路の中心X（キャンバス座標） */
  centerX: number;
  /** メイン道路の中心オフセット（画面中央からの px） */
  offsetX: number;
  /** 曲がりの傾き（dx / dy） */
  slope: number;
  /** 分かれ道ブレンド量 0 (1本) 〜 1 (完全に2本に分離) */
  forkAmount: number;
  /** 中央の草むら島の開き量 0 〜 1 */
  forkIslandAmount: number;
  /** うみの はし ブレンド量 0 〜 1 */
  bridgeAmount: number;
  /** こうかどうろ ブレンド量 0 〜 1 */
  overpassAmount: number;
  /** 分かれ道の左右それぞれの中心の開き量 (px) */
  branchSpread: number;
  /** 分かれ道1本あたりの幅 (px) */
  branchWidth: number;
  /** その地点の道路外端までの半幅 (px) — 連続・段差なし */
  outerHalfWidth: number;
  /** その地点の中央島までの半幅 (px) — 連続・段差なし */
  islandHalfWidth: number;
  /** 車線幅ブレンド量 0 (1しゃせん) 〜 1 (3しゃせん) */
  laneBlend: number;
  /** 合流しない分かれ道：左右それぞれのリアルタイム位置（フォーク中のみ） */
  forkLeftCenterX?: number;
  forkRightCenterX?: number;
  forkLeftHalfW?: number;
  forkRightHalfW?: number;
  forkChosenBranch?: 'left' | 'right' | null;
}

export type SignalPhase = 'yellow' | 'red' | 'stopped_good' | 'passed_red' | 'green';

export interface TrafficSignalState {
  id: number;
  stopLineWorldY: number;
  phase: SignalPhase;
  waitTimer: number;
  greenTimer: number;
  bonusGiven: boolean;
  resolved: boolean;
}

export interface RoadEntity {
  id: number;
  lane: number;
  /** 0..1 relative X within road (or active branch during a fork) */
  xRatio: number;
  /** ワールドY座標（進行方向に増加） */
  worldY: number;
  /** 分かれ道上にある場合は 'left' | 'right' */
  branch: 'left' | 'right' | null;
  type: 'item' | 'obstacle' | 'boost';
  kind: ItemKind | ObstacleKind | 'boostPad';
  size: number;
  collected?: boolean;
  bumped?: boolean;
  spin?: number;
  vx?: number;
  vy?: number;
  seed: number;
}

export interface SideProp {
  side: 'left' | 'right';
  /** 道路外端からの距離 (px) */
  offsetX: number;
  worldY: number;
  kind: 'tree' | 'bush' | 'tulipPink' | 'tulipYellow' | 'daisy' | 'mushroomRed' | 'mushroomBlue';
  scale: number;
  seed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export function computeRoadGeometry(
  width: number,
  height: number,
  vehicle: VehicleConfig
): RoadGeometry {
  const isLandscape = width > height;
  const maxRoadW = isLandscape ? Math.min(width * 0.52, 490) : Math.min(width * 0.72, 440);
  const minRoadW = Math.min(width * 0.64, 240);
  const roadWidth = Math.max(minRoadW, maxRoadW);
  const roadLeft = (width - roadWidth) / 2;
  const roadRight = roadLeft + roadWidth;
  const laneWidth = roadWidth / APP_DATA.road.laneCount;

  const vehicleW = Math.max(42, Math.min(88, roadWidth * vehicle.widthScale));
  const vehicleH = vehicleW * vehicle.aspectRatio;
  const bottomMargin = isLandscape
    ? Math.max(height * 0.24, 120)
    : Math.max(height * APP_DATA.road.vehicleBottomRatio, 190);
  const vehicleY = height - bottomMargin;

  // 画面端からはみ出さないように カーブ量・分岐幅を自動調整
  const availableMargin = Math.max(24, (width - roadWidth) / 2);
  const maxCurveAmp = Math.min(isLandscape ? 165 : 64, availableMargin * 0.68);
  const forkBranchWidth = Math.max(92, roadWidth * 0.54);
  const forkIslandHalf = isLandscape ? Math.min(72, roadWidth * 0.19) : Math.max(22, Math.min(36, roadWidth * 0.1));
  const forkSpread = forkBranchWidth / 2 + forkIslandHalf;

  return {
    width,
    height,
    roadWidth,
    roadLeft,
    roadRight,
    laneWidth,
    vehicleY,
    vehicleW,
    vehicleH,
    maxCurveAmp,
    forkSpread,
    forkBranchWidth,
  };
}

/** なめらかな S字 ベルカーブ (0 -> 1 -> 0) */
function smoothBell(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  return 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
}

/** なめらかな 台形カーブ (0 -> 1 -> 1 -> 0) */
function smoothPlateau(t: number, edge = 0.24): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < edge) {
    const u = t / edge;
    return 0.5 - 0.5 * Math.cos(u * Math.PI);
  }
  if (t > 1 - edge) {
    const u = (1 - t) / edge;
    return 0.5 - 0.5 * Math.cos(u * Math.PI);
  }
  return 1;
}

/** なめらかな 0 -> 1 イージング */
function easeCosine(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return 0.5 - 0.5 * Math.cos(c * Math.PI);
}

/** 合流しない Y字分かれ道の 各ワールドYにおける 左右ブランチ座標を計算 */
export function getForkBranchState(
  seg: RoadSegment,
  worldY: number,
  geo: RoadGeometry
): ForkBranchState {
  const len = Math.max(1, seg.endY - seg.startY);
  const t = Math.max(0, Math.min(1, (worldY - seg.startY) / len));
  const splitT = 0.24;
  const isLandscape = geo.width > geo.height;
  const midX = geo.width / 2;
  const mainHalf = geo.roadWidth / 2;
  const branchBaseHalf = Math.max(46, geo.forkBranchWidth / 2);
  const islandGap = isLandscape
    ? Math.min(54, geo.roadWidth * 0.14)
    : Math.max(22, Math.min(34, geo.roadWidth * 0.095));
  const baseSpread = branchBaseHalf + islandGap;
  const flareEndHalf = baseSpread + branchBaseHalf;

  if (t <= splitT) {
    const u = easeCosine(t / splitT);
    const flareHalfW = mainHalf + (flareEndHalf - mainHalf) * u;
    return {
      t,
      splitT,
      flareHalfW,
      leftCenterX: midX - baseSpread * u,
      rightCenterX: midX + baseSpread * u,
      leftHalfW: branchBaseHalf,
      rightHalfW: branchBaseHalf,
    };
  }

  const u = (t - splitT) / (1 - splitT); // 0 -> 1
  const extraDiverge =
    Math.pow(u, 1.55) *
    (isLandscape ? Math.min(280, geo.width * 0.3) : Math.max(135, geo.width * 0.38));

  const symLeftX = midX - (baseSpread + extraDiverge);
  const symRightX = midX + (baseSpread + extraDiverge);

  const chosenSmooth = easeCosine(Math.min(1, u * 1.12));
  const v = seg.branchVisualT ?? 0;

  let leftCenterX = symLeftX;
  let rightCenterX = symRightX;
  let leftHalfW = branchBaseHalf;
  let rightHalfW = branchBaseHalf;

  if (seg.chosenBranch === 'left') {
    const chosenX = (midX - baseSpread) * (1 - chosenSmooth) + midX * chosenSmooth;
    const chosenHalf = branchBaseHalf + (mainHalf - branchBaseHalf) * chosenSmooth;
    leftCenterX = symLeftX * (1 - v) + chosenX * v;
    leftHalfW = branchBaseHalf * (1 - v) + chosenHalf * v;
    rightCenterX = symRightX + v * Math.pow(u, 1.2) * (geo.width * 0.5);
  } else if (seg.chosenBranch === 'right') {
    const chosenX = (midX + baseSpread) * (1 - chosenSmooth) + midX * chosenSmooth;
    const chosenHalf = branchBaseHalf + (mainHalf - branchBaseHalf) * chosenSmooth;
    rightCenterX = symRightX * (1 - v) + chosenX * v;
    rightHalfW = branchBaseHalf * (1 - v) + chosenHalf * v;
    leftCenterX = symLeftX - v * Math.pow(u, 1.2) * (geo.width * 0.5);
  }

  return {
    t,
    splitT,
    flareHalfW: flareEndHalf,
    leftCenterX,
    rightCenterX,
    leftHalfW,
    rightHalfW,
  };
}

export function getRoadSampleAtWorldY(
  segments: RoadSegment[],
  worldY: number,
  geo: RoadGeometry,
  goalWorldY: number | null = null,
  checkpointWorldYs: number[] = []
): RoadSample {
  let offsetX = 0;
  let slope = 0;
  let forkAmount = 0;
  let forkIslandAmount = 0;
  let bridgeAmount = 0;
  let overpassAmount = 0;
  let activeForkSeg: RoadSegment | null = null;
  let forkState: ForkBranchState | null = null;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (worldY < seg.startY || worldY > seg.endY) continue;
    const len = Math.max(1, seg.endY - seg.startY);
    const t = (worldY - seg.startY) / len;

    if (seg.kind === 'curveLeft' || seg.kind === 'curveRight') {
      const sign = seg.kind === 'curveLeft' ? -1 : 1;
      const amp = Math.min(seg.amplitude, geo.maxCurveAmp);
      offsetX = sign * amp * smoothBell(t);
      slope = sign * amp * (Math.PI / len) * Math.sin(t * Math.PI * 2);
    } else if (seg.kind === 'fork') {
      activeForkSeg = seg;
      forkState = getForkBranchState(seg, worldY, geo);
      forkAmount = forkState.t <= forkState.splitT ? easeCosine(forkState.t / forkState.splitT) : 1;
      forkIslandAmount =
        forkState.t <= forkState.splitT ? 0 : Math.min(1, (forkState.t - forkState.splitT) / 0.12);
    } else if (seg.kind === 'seaBridge') {
      bridgeAmount = smoothPlateau(t, 0.12);
    } else if (seg.kind === 'overpass') {
      overpassAmount = smoothPlateau(t, 0.14);
    }
    break;
  }

  // スタート直後・ゴール直前は 1しゃせん（それ以外は 3しゃせん）。タイトル画面（segmentsが空）は3しゃせんのまま。
  let laneBlend = 1;
  if (segments.length > 0) {
    const startFlat = APP_DATA.road.startOneLaneLength;
    const transLen = APP_DATA.road.laneTransitionLength;
    if (worldY <= startFlat) {
      laneBlend = 0;
    } else if (worldY < startFlat + transLen) {
      laneBlend = easeCosine((worldY - startFlat) / transLen);
    }

    if (goalWorldY !== null) {
      const goalFlatStart = goalWorldY - APP_DATA.road.goalOneLaneLead;
      const goalTransStart = goalFlatStart - transLen;
      if (worldY >= goalFlatStart) {
        laneBlend = 0;
      } else if (worldY > goalTransStart) {
        const goalBlend = 1 - easeCosine((worldY - goalTransStart) / transLen);
        laneBlend = Math.min(laneBlend, goalBlend);
      }
    }

    // 途中の経由地点（1回目・2回目などのゴール）でも 1しゃせんへ絞ってから また3しゃせんへ広げる
    for (let i = 0; i < checkpointWorldYs.length; i++) {
      const cpY = checkpointWorldYs[i];
      const flatStart = cpY - APP_DATA.road.goalOneLaneLead;
      const transInStart = flatStart - transLen;
      const flatEnd = cpY + APP_DATA.roadEvents.checkpointOneLaneAfterPx;
      const transOutEnd = flatEnd + transLen;
      if (worldY >= flatStart && worldY <= flatEnd) {
        laneBlend = 0;
      } else if (worldY > transInStart && worldY < flatStart) {
        const cpBlend = 1 - easeCosine((worldY - transInStart) / transLen);
        laneBlend = Math.min(laneBlend, cpBlend);
      } else if (worldY > flatEnd && worldY < transOutEnd) {
        const cpBlend = easeCosine((worldY - flatEnd) / transLen);
        laneBlend = Math.min(laneBlend, cpBlend);
      }
    }
  }

  const widthRatio =
    APP_DATA.road.oneLaneWidthRatio + (1 - APP_DATA.road.oneLaneWidthRatio) * laneBlend;
  const mainHalf = (geo.roadWidth / 2) * widthRatio;

  let centerX = geo.width / 2 + offsetX;
  let outerHalfWidth = mainHalf;
  let islandHalfWidth = 0;
  let branchSpread = geo.forkSpread;
  let branchWidth = geo.forkBranchWidth;

  if (activeForkSeg && forkState) {
    if (forkState.t <= forkState.splitT) {
      outerHalfWidth = forkState.flareHalfW;
      islandHalfWidth = 0;
      branchSpread = (forkState.rightCenterX - forkState.leftCenterX) / 2;
      branchWidth = forkState.leftHalfW * 2;
    } else {
      const leftInner = forkState.leftCenterX + forkState.leftHalfW;
      const rightInner = forkState.rightCenterX - forkState.rightHalfW;
      islandHalfWidth = Math.max(0, (rightInner - leftInner) / 2);
      const midCenter = (forkState.leftCenterX + forkState.rightCenterX) / 2;
      branchSpread = Math.abs(forkState.rightCenterX - midCenter);
      branchWidth = forkState.leftHalfW * 2;

      if (activeForkSeg.chosenBranch === 'left') {
        centerX = forkState.leftCenterX;
        outerHalfWidth = forkState.leftHalfW;
      } else if (activeForkSeg.chosenBranch === 'right') {
        centerX = forkState.rightCenterX;
        outerHalfWidth = forkState.rightHalfW;
      } else {
        outerHalfWidth = Math.max(
          Math.abs(forkState.leftCenterX - forkState.leftHalfW - geo.width / 2),
          Math.abs(forkState.rightCenterX + forkState.rightHalfW - geo.width / 2)
        );
      }
    }
  }

  return {
    centerX,
    offsetX,
    slope,
    forkAmount,
    forkIslandAmount,
    bridgeAmount,
    overpassAmount,
    branchSpread,
    branchWidth,
    outerHalfWidth,
    islandHalfWidth,
    laneBlend,
    forkLeftCenterX: forkState?.leftCenterX,
    forkRightCenterX: forkState?.rightCenterX,
    forkLeftHalfW: forkState?.leftHalfW,
    forkRightHalfW: forkState?.rightHalfW,
    forkChosenBranch: activeForkSeg?.chosenBranch ?? null,
  };
}

export function worldYToScreenY(worldY: number, scrollDistance: number, geo: RoadGeometry): number {
  return geo.vehicleY - (worldY - scrollDistance);
}

/** 分かれ道も含めた「その地点の道路の実際の左右端」を取得（段差なし） */
export function getRoadOuterHalfWidth(sample: RoadSample, _geo: RoadGeometry): number {
  return sample.outerHalfWidth;
}

/** エンティティ（りんご・障害物）のキャンバス X 座標を計算 */
export function getEntityScreenPos(
  ent: RoadEntity,
  segments: RoadSegment[],
  scrollDistance: number,
  geo: RoadGeometry,
  goalWorldY: number | null = null,
  checkpointWorldYs: number[] = []
): { x: number; y: number; sample: RoadSample } {
  const sample = getRoadSampleAtWorldY(segments, ent.worldY, geo, goalWorldY, checkpointWorldYs);
  const y = worldYToScreenY(ent.worldY, scrollDistance, geo);
  let x: number;
  if (
    sample.forkLeftCenterX !== undefined &&
    sample.forkRightCenterX !== undefined &&
    ent.branch
  ) {
    const branchCenter =
      ent.branch === 'left' ? sample.forkLeftCenterX : sample.forkRightCenterX;
    const branchHalf =
      ent.branch === 'left' ? (sample.forkLeftHalfW ?? 50) : (sample.forkRightHalfW ?? 50);
    x = branchCenter + (ent.xRatio - 0.5) * (branchHalf * 2);
  } else {
    x = sample.centerX + (ent.xRatio - 0.5) * (sample.outerHalfWidth * 2);
  }
  return { x, y, sample };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** 曲がり道・分かれ道・海の橋・高架道路に対応した えほんふう 道路 & 背景 描画 */
export function drawGrassAndRoad(
  ctx: CanvasRenderingContext2D,
  geo: RoadGeometry,
  segments: RoadSegment[],
  scrollDistance: number,
  time = 0,
  goalWorldY: number | null = null,
  checkpointWorldYs: number[] = []
) {
  const { width, height, roadWidth } = geo;
  const t = APP_DATA.theme;
  const soilW = Math.max(10, Math.min(18, roadWidth * 0.042));
  const shoulderInset = Math.max(7, roadWidth * 0.025);
  const lineW = Math.max(5, Math.min(8, roadWidth * 0.018));
  const laneLineW = Math.max(6, Math.min(9, roadWidth * 0.021));

  // くさむら べーす
  ctx.fillStyle = t.grassMain;
  ctx.fillRect(0, 0, width, height);

  // やわらかな そとがわの ぐらでーしょん
  const bgGrad = ctx.createLinearGradient(0, 0, width, 0);
  bgGrad.addColorStop(0, '#a6cf68');
  bgGrad.addColorStop(0.28, t.grassEdge);
  bgGrad.addColorStop(0.72, t.grassEdge);
  bgGrad.addColorStop(1, '#a6cf68');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 画面上から下までのサンプリング点
  const step = 12;
  const samples: { y: number; worldY: number; s: RoadSample }[] = [];
  for (let y = -step * 2; y <= height + step * 2; y += step) {
    const worldY = scrollDistance + (geo.vehicleY - y);
    samples.push({
      y,
      worldY,
      s: getRoadSampleAtWorldY(segments, worldY, geo, goalWorldY, checkpointWorldYs),
    });
  }

  // ちいさな くさの け（海・高架区間およびスタート・ゴール建物エリアでは非表示）
  ctx.strokeStyle = t.grassTuft;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const tuftStep = 96;
  const tuftWorldStart = Math.floor((scrollDistance - geo.height) / tuftStep) * tuftStep;
  const tuftWorldEnd = scrollDistance + geo.height + tuftStep;
  for (let wy = tuftWorldStart; wy <= tuftWorldEnd; wy += tuftStep) {
    const sy = worldYToScreenY(wy, scrollDistance, geo);
    if (sy < -30 || sy > height + 30) continue;
    const s = getRoadSampleAtWorldY(segments, wy, geo, goalWorldY, checkpointWorldYs);
    if (s.bridgeAmount > 0.25 || s.overpassAmount > 0.25) continue;
    const hideForStart = segments.length > 0 && wy > -120 && wy < 460;
    const hideForGoal =
      segments.length > 0 && goalWorldY !== null && wy > goalWorldY - 140 && wy < goalWorldY + 420;
    const hideForCheckpoint =
      segments.length > 0 &&
      checkpointWorldYs.some((cpY) => wy > cpY - 140 && wy < cpY + 420);
    if (hideForStart || hideForGoal || hideForCheckpoint) continue;
    const outerHalf = getRoadOuterHalfWidth(s, geo) + soilW + 22;
    const rowIdx = Math.round(wy / tuftStep);
    for (let i = 0; i < 4; i++) {
      const jitter = Math.sin(rowIdx * 1.7 + i * 3.1) * 18;
      const dist = outerHalf + 20 + i * 68 + jitter;
      const lx =
        s.forkLeftCenterX !== undefined
          ? s.forkLeftCenterX - (s.forkLeftHalfW ?? 50) - soilW - 42 - i * 68 - jitter
          : s.centerX - dist;
      const rx =
        s.forkRightCenterX !== undefined
          ? s.forkRightCenterX + (s.forkRightHalfW ?? 50) + soilW + 42 + i * 68 + jitter
          : s.centerX + dist;
      if (lx > 10 && lx < width - 10) drawGrassTuft(ctx, lx, sy + (i % 2) * 26);
      if (rx > 10 && rx < width - 10) drawGrassTuft(ctx, rx, sy + ((i + 1) % 2) * 32);
    }
  }

  // ⓪ 海（うみの はし）と 高架道路（こうかどうろ）の 背景レイヤー
  segments.forEach((seg) => {
    if (seg.kind !== 'seaBridge' && seg.kind !== 'overpass') return;
    const yBottom = worldYToScreenY(seg.startY, scrollDistance, geo);
    const yTop = worldYToScreenY(seg.endY, scrollDistance, geo);
    if (yBottom < -80 || yTop > height + 80) return;

    const topClamped = Math.max(-40, yTop);
    const botClamped = Math.min(height + 40, yBottom);
    const segH = botClamped - topClamped;
    if (segH <= 0) return;

    if (seg.kind === 'seaBridge') {
      // きらきら ターコイズの 海
      const oceanGrad = ctx.createLinearGradient(0, 0, width, 0);
      oceanGrad.addColorStop(0, '#3a95c4');
      oceanGrad.addColorStop(0.5, '#62c3e6');
      oceanGrad.addColorStop(1, '#3a95c4');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, topClamped, width, segH);

      // すなはまの やわらかな 岸辺
      ctx.fillStyle = '#f0dfa8';
      ctx.fillRect(0, yBottom - 26, width, 34);
      ctx.fillRect(0, yTop - 8, width, 34);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, yBottom - 26);
      ctx.lineTo(width, yBottom - 26);
      ctx.moveTo(0, yTop + 26);
      ctx.lineTo(width, yTop + 26);
      ctx.stroke();

      // やさしく ゆれる 白い さざなみ
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topClamped + 24, width, Math.max(0, segH - 48));
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const waveStep = 86;
      const wStart = Math.floor(seg.startY / waveStep) * waveStep;
      for (let wy = wStart; wy < seg.endY - 40; wy += waveStep) {
        const sy = worldYToScreenY(wy, scrollDistance, geo);
        if (sy < topClamped - 20 || sy > botClamped + 20) continue;
        const drift = Math.sin(time * 2.1 + wy * 0.02) * 14;
        for (let k = 0; k < 5; k++) {
          const wx = ((k * 173 + wy * 0.37) % Math.max(1, width - 60)) + 30 + drift * (k % 2 === 0 ? 1 : -0.7);
          ctx.beginPath();
          ctx.moveTo(wx - 16, sy);
          ctx.quadraticCurveTo(wx - 8, sy - 6, wx, sy);
          ctx.quadraticCurveTo(wx + 8, sy + 6, wx + 16, sy);
          ctx.stroke();
        }
      }
      // かわいらしい 小さな ヨット（右か左の海上に ぷかぷか）
      const boatWy = (seg.startY + seg.endY) / 2;
      const boatSy = worldYToScreenY(boatWy, scrollDistance, geo);
      if (boatSy > topClamped + 20 && boatSy < botClamped - 20) {
        const bx = width * 0.5 + roadWidth * 0.5 + Math.min(130, (width - roadWidth) * 0.25);
        if (bx < width - 26) {
          drawMiniSailboat(ctx, bx, boatSy + Math.sin(time * 2.4) * 4);
        }
      }
      ctx.restore();

      // 橋の下に 落ちる やわらかな 青いかげ
      ctx.fillStyle = 'rgba(20, 72, 112, 0.24)';
      ctx.fillRect(geo.width / 2 - roadWidth / 2 + 18, topClamped, roadWidth + 14, segH);
    } else if (seg.kind === 'overpass') {
      // 高いところから 見下ろした やさしい 街と 緑
      ctx.fillStyle = '#9fc47e';
      ctx.fillRect(0, topClamped, width, segH);

      // 遠景のちいさな おうちの 屋根（左右に）
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topClamped, width, segH);
      ctx.clip();
      const houseStep = 140;
      const hStart = Math.floor(seg.startY / houseStep) * houseStep;
      for (let wy = hStart; wy < seg.endY; wy += houseStep) {
        const sy = worldYToScreenY(wy, scrollDistance, geo);
        if (sy < topClamped - 40 || sy > botClamped + 40) continue;
        const leftX = geo.width / 2 - roadWidth / 2 - 58;
        const rightX = geo.width / 2 + roadWidth / 2 + 64;
        if (leftX > 18) drawMiniHouse(ctx, leftX, sy, (wy / houseStep) % 2 === 0 ? '#e88b74' : '#7ea8d4');
        if (rightX < width - 18) drawMiniHouse(ctx, rightX, sy + 42, (wy / houseStep) % 2 === 0 ? '#e6c86a' : '#d68a7c');
      }
      ctx.restore();

      // 高架下の しっかりした ドロップシャドウ（高さが ひとめで わかる！）
      ctx.fillStyle = 'rgba(42, 62, 34, 0.26)';
      ctx.fillRect(geo.width / 2 - roadWidth / 2 + 28, topClamped, roadWidth + 16, segH);
    }
  });

  // 画面上から下までの「1本道」サンプル区間だけを 連続リボンで 描画（分かれ道の分離区間は別描画！）
  const isInForkSplit = (p: { s: RoadSample }) => p.s.forkLeftCenterX !== undefined && p.s.forkIslandAmount > 0;
  const ribbonRuns: { y: number; worldY: number; s: RoadSample }[][] = [];
  let curRun: { y: number; worldY: number; s: RoadSample }[] = [];
  for (let idx = 0; idx < samples.length; idx++) {
    const p = samples[idx];
    if (!isInForkSplit(p)) {
      curRun.push(p);
    } else if (curRun.length > 0) {
      // つなぎ目の すきま防止に 1サンプルだけ 重ねる
      curRun.push(p);
      ribbonRuns.push(curRun);
      curRun = [];
    }
  }
  if (curRun.length > 0) ribbonRuns.push(curRun);

  // ① 外側の つち（1本道区間）
  ribbonRuns.forEach((run) => {
    if (run.length < 2) return;
    ctx.fillStyle = t.soil;
    ctx.beginPath();
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo) + soilW;
      if (i === 0) ctx.moveTo(p.s.centerX - hw, p.y);
      else ctx.lineTo(p.s.centerX - hw, p.y);
    }
    for (let i = run.length - 1; i >= 0; i--) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo) + soilW;
      ctx.lineTo(p.s.centerX + hw, p.y);
    }
    ctx.closePath();
    ctx.fill();

    // つちの そとわく（インク線）
    ctx.strokeStyle = '#6a5b47';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo) + soilW;
      if (i === 0) ctx.moveTo(p.s.centerX - hw, p.y);
      else ctx.lineTo(p.s.centerX - hw, p.y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo) + soilW;
      if (i === 0) ctx.moveTo(p.s.centerX + hw, p.y);
      else ctx.lineTo(p.s.centerX + hw, p.y);
    }
    ctx.stroke();

    // ② あすふぁると（リボン）
    ctx.fillStyle = t.asphalt;
    ctx.beginPath();
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo);
      if (i === 0) ctx.moveTo(p.s.centerX - hw, p.y);
      else ctx.lineTo(p.s.centerX - hw, p.y);
    }
    for (let i = run.length - 1; i >= 0; i--) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo);
      ctx.lineTo(p.s.centerX + hw, p.y);
    }
    ctx.closePath();
    ctx.fill();
  });

  // ①-b 合流しない Y字分かれ道（2本の べつべつの 道路として 描画！）
  segments.forEach((seg) => {
    if (seg.kind !== 'fork') return;
    const yBottom = worldYToScreenY(seg.startY, scrollDistance, geo);
    const yTop = worldYToScreenY(seg.endY, scrollDistance, geo);
    if (yBottom < -120 || yTop > height + 120) return;
    drawDivergingForkSegment(
      ctx,
      geo,
      seg,
      scrollDistance,
      soilW,
      shoulderInset,
      lineW,
      laneLineW
    );
  });

  // さわやかな あすふぁるとの つぶつぶ（1本道区間のみ）
  const speckStep = 140;
  const speckStart = Math.floor((scrollDistance - height) / speckStep) * speckStep;
  const speckEnd = scrollDistance + height + speckStep;
  for (let wy = speckStart; wy <= speckEnd; wy += speckStep) {
    const rowIdx = Math.round(wy / speckStep);
    const s = getRoadSampleAtWorldY(segments, wy, geo, goalWorldY, checkpointWorldYs);
    if (s.forkLeftCenterX !== undefined && s.forkIslandAmount > 0) continue;
    const syBase = worldYToScreenY(wy, scrollDistance, geo);
    for (let k = 0; k < 5; k++) {
      const frac = ((((k * 97 + rowIdx * 53) % 100) + 100) % 100) / 100;
      const hw = getRoadOuterHalfWidth(s, geo) - 14;
      const px = s.centerX + (frac - 0.5) * 2 * hw;
      const py = syBase + ((k * 37) % speckStep) - speckStep / 2;
      ctx.fillStyle = k % 2 === 0 ? t.asphaltSpeckLight : t.asphaltSpeckDark;
      ctx.beginPath();
      ctx.arc(px, py, k % 3 === 0 ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ②-b 橋・高架道路の つなぎ目（エキスパンションジョイント）& てすり（らんかん）
  segments.forEach((seg) => {
    if (seg.kind !== 'seaBridge' && seg.kind !== 'overpass') return;
    const yBottom = worldYToScreenY(seg.startY, scrollDistance, geo);
    const yTop = worldYToScreenY(seg.endY, scrollDistance, geo);
    if (yBottom < -80 || yTop > height + 80) return;

    const jointStep = 180;
    for (let wy = seg.startY; wy <= seg.endY; wy += jointStep) {
      const sy = worldYToScreenY(wy, scrollDistance, geo);
      if (sy < -20 || sy > height + 20) continue;
      ctx.strokeStyle = 'rgba(52, 56, 64, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(geo.width / 2 - roadWidth / 2 + 4, sy);
      ctx.lineTo(geo.width / 2 + roadWidth / 2 - 4, sy);
      ctx.stroke();
    }

    const railTop = Math.max(-20, yTop);
    const railBot = Math.min(height + 20, yBottom);
    const railH = railBot - railTop;
    if (railH <= 0) return;

    const railW = 14;
    const leftRailX = geo.width / 2 - roadWidth / 2 - railW + 2;
    const rightRailX = geo.width / 2 + roadWidth / 2 - 2;

    if (seg.kind === 'seaBridge') {
      ctx.fillStyle = '#fff5df';
      ctx.strokeStyle = t.ink;
      ctx.lineWidth = 2.4;
      ctx.fillRect(leftRailX, railTop, railW, railH);
      ctx.strokeRect(leftRailX, railTop, railW, railH);
      ctx.fillRect(rightRailX, railTop, railW, railH);
      ctx.strokeRect(rightRailX, railTop, railW, railH);

      const postStep = 74;
      for (let wy = seg.startY; wy <= seg.endY; wy += postStep) {
        const sy = worldYToScreenY(wy, scrollDistance, geo);
        if (sy < -20 || sy > height + 20) continue;
        ctx.fillStyle = '#e86452';
        ctx.fillRect(leftRailX - 2, sy - 6, railW + 4, 12);
        ctx.strokeRect(leftRailX - 2, sy - 6, railW + 4, 12);
        ctx.fillRect(rightRailX - 2, sy - 6, railW + 4, 12);
        ctx.strokeRect(rightRailX - 2, sy - 6, railW + 4, 12);
      }
    } else {
      ctx.fillStyle = '#e7e4dc';
      ctx.strokeStyle = '#5f5b52';
      ctx.lineWidth = 2.4;
      ctx.fillRect(leftRailX - 2, railTop, railW + 4, railH);
      ctx.strokeRect(leftRailX - 2, railTop, railW + 4, railH);
      ctx.fillRect(rightRailX - 2, railTop, railW + 4, railH);
      ctx.strokeRect(rightRailX - 2, railTop, railW + 4, railH);

      const lampStep = 148;
      for (let wy = seg.startY + 40; wy < seg.endY - 40; wy += lampStep) {
        const sy = worldYToScreenY(wy, scrollDistance, geo);
        if (sy < -20 || sy > height + 20) continue;
        [leftRailX + railW / 2, rightRailX + railW / 2].forEach((lx) => {
          ctx.fillStyle = '#b9c0c7';
          ctx.beginPath();
          ctx.arc(lx, sy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
    }
  });

  // ③ 外側の しろせん（1本道区間のみ）
  ctx.strokeStyle = t.roadLine;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ribbonRuns.forEach((run) => {
    if (run.length < 2) return;
    ctx.beginPath();
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo) - shoulderInset;
      if (i === 0) ctx.moveTo(p.s.centerX - hw, p.y);
      else ctx.lineTo(p.s.centerX - hw, p.y);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < run.length; i++) {
      const p = run[i];
      const hw = getRoadOuterHalfWidth(p.s, geo) - shoulderInset;
      if (i === 0) ctx.moveTo(p.s.centerX + hw, p.y);
      else ctx.lineTo(p.s.centerX + hw, p.y);
    }
    ctx.stroke();
  });

  // ⑤ しゃせんの てんせん（通常3車線区間のみ。分かれ道の点線は drawDivergingForkSegment が描画）
  const dashLen = 44;
  const dashGap = 46;
  const period = dashLen + dashGap;
  const dashStartWorld = Math.floor((scrollDistance - height) / period) * period;
  const dashEndWorld = scrollDistance + height + period;

  ctx.lineCap = 'round';
  for (let wy = dashStartWorld; wy <= dashEndWorld; wy += period) {
    const sMid = getRoadSampleAtWorldY(
      segments,
      wy + dashLen / 2,
      geo,
      goalWorldY,
      checkpointWorldYs
    );
    if (sMid.forkAmount > 0.08) continue;
    const y1 = worldYToScreenY(wy, scrollDistance, geo);
    const y2 = worldYToScreenY(wy + dashLen, scrollDistance, geo);
    const s1 = getRoadSampleAtWorldY(segments, wy, geo, goalWorldY, checkpointWorldYs);
    const s2 = getRoadSampleAtWorldY(segments, wy + dashLen, geo, goalWorldY, checkpointWorldYs);

    const laneFade = Math.max(0, Math.min(1, (sMid.laneBlend - 0.32) / 0.45));
    const forkFade = 1 - sMid.forkAmount / 0.08;
    const alpha = forkFade * laneFade * 0.92;
    if (alpha > 0.02) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = t.roadLine;
      ctx.lineWidth = laneLineW;
      for (const laneFrac of [-1 / 6, 1 / 6]) {
        const x1 = s1.centerX + s1.outerHalfWidth * 2 * laneFrac;
        const x2 = s2.centerX + s2.outerHalfWidth * 2 * laneFrac;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
}

function drawMiniSailboat(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  // なみの わ
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 12, 20, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  // ふねの ぼでぃ
  ctx.fillStyle = '#e86452';
  ctx.strokeStyle = APP_DATA.theme.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(16, 4);
  ctx.lineTo(11, 13);
  ctx.lineTo(-11, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // しろい ほ
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.moveTo(-1, -18);
  ctx.lineTo(13, 2);
  ctx.lineTo(-1, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniHouse(ctx: CanvasRenderingContext2D, x: number, y: number, roofColor: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(40,56,30,0.22)';
  drawRoundedRect(ctx, -17, -11, 38, 28, 5);
  ctx.fill();
  ctx.fillStyle = roofColor;
  ctx.strokeStyle = '#5c4e3d';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -19, -15, 38, 28, 5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-17, -1);
  ctx.lineTo(17, -1);
  ctx.stroke();
  ctx.restore();
}

/**
 * 合流しない Y字分かれ道（選んだ道だけ中央へまっすぐ続き、選ばなかった道はそのまま画面外へ分かれて消える！）
 */
function drawDivergingForkSegment(
  ctx: CanvasRenderingContext2D,
  geo: RoadGeometry,
  seg: RoadSegment,
  scrollDistance: number,
  soilW: number,
  shoulderInset: number,
  lineW: number,
  laneLineW: number
) {
  const t = APP_DATA.theme;
  const len = Math.max(1, seg.endY - seg.startY);
  const splitWorldY = seg.startY + len * 0.24;
  const sampleStep = 18;
  const pts: { wy: number; sy: number; f: ForkBranchState }[] = [];

  for (let wy = splitWorldY - sampleStep; wy <= seg.endY + sampleStep; wy += sampleStep) {
    const clampedWy = Math.min(seg.endY, Math.max(splitWorldY, wy));
    const sy = worldYToScreenY(clampedWy, scrollDistance, geo);
    const f = getForkBranchState(seg, clampedWy, geo);
    pts.push({ wy: clampedWy, sy, f });
    if (clampedWy >= seg.endY) break;
  }
  if (pts.length < 2) return;

  const drawRibbonFill = (
    color: string,
    getCx: (f: ForkBranchState) => number,
    getHw: (f: ForkBranchState) => number
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const x = getCx(p.f) - getHw(p.f);
      if (i === 0) ctx.moveTo(x, p.sy);
      else ctx.lineTo(x, p.sy);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      const x = getCx(p.f) + getHw(p.f);
      ctx.lineTo(x, p.sy);
    }
    ctx.closePath();
    ctx.fill();
  };

  const drawEdgeStroke = (
    color: string,
    lw: number,
    getX: (f: ForkBranchState) => number
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const x = getX(pts[i].f);
      if (i === 0) ctx.moveTo(x, pts[i].sy);
      else ctx.lineTo(x, pts[i].sy);
    }
    ctx.stroke();
  };

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ① 両ルートの つち べーす
  drawRibbonFill(t.soil, (f) => f.leftCenterX, (f) => f.leftHalfW + soilW);
  drawRibbonFill(t.soil, (f) => f.rightCenterX, (f) => f.rightHalfW + soilW);

  // ② 両ルートの あすふぁると べーす（下の広い1本道に ぴったり 重なる！）
  drawRibbonFill(t.asphalt, (f) => f.leftCenterX, (f) => f.leftHalfW);
  drawRibbonFill(t.asphalt, (f) => f.rightCenterX, (f) => f.rightHalfW);

  // ③ 外側インク線（左道の左端・右道の右端）
  drawEdgeStroke('#6a5b47', 2.6, (f) => f.leftCenterX - f.leftHalfW - soilW);
  drawEdgeStroke('#6a5b47', 2.6, (f) => f.rightCenterX + f.rightHalfW + soilW);

  // ④ 内側インク線（Y字の Vの字 — 上に向かって ずっと 開いたまま！）
  drawEdgeStroke('#6a5b47', 2.6, (f) => f.leftCenterX + f.leftHalfW + soilW);
  drawEdgeStroke('#6a5b47', 2.6, (f) => f.rightCenterX - f.rightHalfW - soilW);

  // ⑤ 外側の しろせん
  drawEdgeStroke(t.roadLine, lineW, (f) => f.leftCenterX - f.leftHalfW + shoulderInset);
  drawEdgeStroke(t.roadLine, lineW, (f) => f.rightCenterX + f.rightHalfW - shoulderInset);

  // ⑥ 内側の しろせん（V字の まるみ 先端で きれいにつなぐ！）
  const nose = pts[0];
  const noseLeftX = nose.f.leftCenterX + nose.f.leftHalfW - shoulderInset;
  const noseRightX = nose.f.rightCenterX - nose.f.rightHalfW + shoulderInset;
  ctx.strokeStyle = t.roadLine;
  ctx.lineWidth = lineW * 0.94;
  ctx.beginPath();
  for (let i = pts.length - 1; i >= 0; i--) {
    const x = pts[i].f.leftCenterX + pts[i].f.leftHalfW - shoulderInset;
    if (i === pts.length - 1) ctx.moveTo(x, pts[i].sy);
    else ctx.lineTo(x, pts[i].sy);
  }
  ctx.quadraticCurveTo((noseLeftX + noseRightX) / 2, nose.sy + 18, noseRightX, nose.sy);
  for (let i = 1; i < pts.length; i++) {
    const x = pts[i].f.rightCenterX - pts[i].f.rightHalfW + shoulderInset;
    ctx.lineTo(x, pts[i].sy);
  }
  ctx.stroke();

  // ⑦ 分岐先端（草の くさび の すぐ手前）を なめらかな アスファルト三角で まるく つなぐ
  ctx.fillStyle = t.asphalt;
  ctx.beginPath();
  ctx.moveTo(noseLeftX - 4, nose.sy + 2);
  ctx.lineTo(noseRightX + 4, nose.sy + 2);
  ctx.lineTo(noseRightX + 4, nose.sy + 24);
  ctx.lineTo(noseLeftX - 4, nose.sy + 24);
  ctx.closePath();
  ctx.fill();

  // ⑧ 各ルートの 真ん中の 白い 点線
  const dashLen = 44;
  const dashGap = 46;
  const period = dashLen + dashGap;
  const startD = Math.ceil((splitWorldY + 60) / period) * period;
  ctx.strokeStyle = t.roadLine;
  ctx.lineWidth = Math.max(4.5, laneLineW * 0.85);

  for (let wy = startD; wy < seg.endY - 24; wy += period) {
    const y1 = worldYToScreenY(wy, scrollDistance, geo);
    const y2 = worldYToScreenY(Math.min(seg.endY, wy + dashLen), scrollDistance, geo);
    if (y1 < -40 || y2 > geo.height + 40) continue;
    const f1 = getForkBranchState(seg, wy, geo);
    const f2 = getForkBranchState(seg, Math.min(seg.endY, wy + dashLen), geo);
    const fade = Math.min(1, (wy - (splitWorldY + 40)) / 90);
    ctx.globalAlpha = fade * 0.88;

    ctx.beginPath();
    ctx.moveTo(f1.leftCenterX, y1);
    ctx.lineTo(f2.leftCenterX, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(f1.rightCenterX, y1);
    ctx.lineTo(f2.rightCenterX, y2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

/** 分かれ道まえの やじるし 看板（ひだり・みぎ） */
export function drawForkSign(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number
) {
  const ink = APP_DATA.theme.ink;
  ctx.save();
  ctx.translate(centerX, y);

  // やわらかな 路面矢印（ひだり・みぎ）
  ctx.fillStyle = 'rgba(255, 253, 245, 0.85)';
  ctx.strokeStyle = 'rgba(77, 62, 49, 0.35)';
  ctx.lineWidth = 2;

  // ひだり 矢印
  ctx.save();
  ctx.translate(-34, 6);
  ctx.rotate(-0.45);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-5, 16);
  ctx.lineTo(5, 16);
  ctx.lineTo(5, 0);
  ctx.lineTo(14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // みぎ 矢印
  ctx.save();
  ctx.translate(34, 6);
  ctx.rotate(0.45);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-5, 16);
  ctx.lineTo(5, 16);
  ctx.lineTo(5, 0);
  ctx.lineTo(14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // かんばん（ちいさい ひらがな ほじょ）
  ctx.fillStyle = '#fff5d8';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, -64, -36, 128, 28, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5a3b1e';
  ctx.font = '800 13px "M PLUS Rounded 1c", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`← ${APP_DATA.text.forkLeftLabel} ・ ${APP_DATA.text.forkRightLabel} →`, 0, -22);

  ctx.restore();
}

/** 停止線（ていしせん）と 路面「とまれ」ひょうじ */
export function drawStopLine(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  roadWidth: number,
  y: number,
  phase: SignalPhase,
  time: number
) {
  const halfW = roadWidth * 0.45;
  const lineH = 14;
  const isStopActive = phase === 'red' || phase === 'yellow' || phase === 'passed_red';

  ctx.save();
  // あか・きいろの ときは ほんのり あたたかい 光の ガイド
  if (isStopActive) {
    const pulse = 0.25 + Math.sin(time * 6) * 0.12;
    ctx.fillStyle =
      phase === 'yellow'
        ? `rgba(255, 212, 72, ${pulse})`
        : `rgba(255, 92, 74, ${pulse})`;
    drawRoundedRect(ctx, centerX - halfW - 6, y - 14, halfW * 2 + 12, lineH + 28, 10);
    ctx.fill();
  }

  // くっきり しろい ていしせん
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = 'rgba(77, 62, 49, 0.32)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, centerX - halfW, y - lineH / 2, halfW * 2, lineH, 4);
  ctx.fill();
  ctx.stroke();

  // ていしせんの すぐ てまえに やさしい「とまれ」
  if (phase !== 'green') {
    ctx.fillStyle = phase === 'stopped_good' ? '#b7f5a6' : 'rgba(255, 253, 245, 0.9)';
    ctx.font = '800 22px "M PLUS Rounded 1c", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(APP_DATA.text.stopWord, centerX, y + 32);
  }

  ctx.restore();
}

/** 頭上にかかる 日本の 横がた 3しょく しんごうき */
export function drawTrafficLightGantry(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  roadWidth: number,
  y: number,
  phase: SignalPhase,
  time: number
) {
  const ink = APP_DATA.theme.ink;
  const poleX = centerX + roadWidth / 2 + 24;
  const barY = y - 34;

  ctx.save();
  // みぎわきの ぽーる（かげ + しちゅう）
  ctx.fillStyle = 'rgba(40, 35, 30, 0.18)';
  ctx.beginPath();
  ctx.ellipse(poleX, y + 2, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b4bcc4';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, poleX - 6, barY - 6, 12, 44, 5);
  ctx.fill();
  ctx.stroke();

  // よこの あーむ
  ctx.fillStyle = '#cfd5db';
  drawRoundedRect(ctx, centerX - 64, barY - 4, poleX - (centerX - 64) + 2, 10, 5);
  ctx.fill();
  ctx.stroke();

  // しんごうきの ぼっくす（おおきくて みやすい）
  const boxW = 132;
  const boxH = 48;
  const boxX = centerX - boxW / 2;
  const boxY = barY - boxH / 2 + 1;

  ctx.fillStyle = '#3c434d';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  // ふちの らいん
  ctx.strokeStyle = '#fff5d8';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, boxX + 4, boxY + 4, boxW - 8, boxH - 8, 20);
  ctx.stroke();

  const isGreen = phase === 'green';
  const isYellow = phase === 'yellow';
  const isRed = phase === 'red' || phase === 'stopped_good' || phase === 'passed_red';
  const pulse = 1 + Math.sin(time * 8) * 0.14;

  const lamps = [
    { x: centerX - 38, active: isGreen, on: '#4be37d', off: '#294735', glow: 'rgba(75, 227, 125, 0.7)' },
    { x: centerX, active: isYellow, on: '#ffda38', off: '#4c4322', glow: 'rgba(255, 218, 56, 0.72)' },
    { x: centerX + 38, active: isRed, on: '#ff5247', off: '#4d2724', glow: 'rgba(255, 82, 71, 0.78)' },
  ];

  lamps.forEach((lamp) => {
    const ly = boxY + boxH / 2;
    if (lamp.active) {
      const grad = ctx.createRadialGradient(lamp.x, ly, 4, lamp.x, ly, 30 * pulse);
      grad.addColorStop(0, lamp.glow);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lamp.x, ly, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = lamp.active ? lamp.on : lamp.off;
    ctx.strokeStyle = '#22262c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(lamp.x, ly, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (lamp.active) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(lamp.x - 4.5, ly - 4.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.restore();
}

function drawGrassTuft(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 3);
  ctx.lineTo(x - 9, y - 5);
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x, y - 7);
  ctx.moveTo(x + 6, y + 3);
  ctx.lineTo(x + 9, y - 4);
  ctx.stroke();
}

export function drawSideProp(
  ctx: CanvasRenderingContext2D,
  geo: RoadGeometry,
  segments: RoadSegment[],
  scrollDistance: number,
  prop: SideProp,
  time: number,
  goalWorldY: number | null = null,
  checkpointWorldYs: number[] = []
) {
  const y = worldYToScreenY(prop.worldY, scrollDistance, geo);
  if (y < -120 || y > geo.height + 120) return;
  // スタート地点・ゴール地点・経由地点の 左右どちらの建物エリアにも 木・花を重ねない
  if (segments.length > 0) {
    if (prop.worldY > -120 && prop.worldY < 470) return;
    if (goalWorldY !== null && prop.worldY > goalWorldY - 140 && prop.worldY < goalWorldY + 430) {
      return;
    }
    if (
      checkpointWorldYs.some(
        (cpY) => prop.worldY > cpY - 140 && prop.worldY < cpY + 430
      )
    ) {
      return;
    }
    // 分かれ道の イラスト看板の すぐ後ろに 木をかぶせない
    const nearForkSign = segments.some(
      (seg) =>
        seg.kind === 'fork' &&
        prop.worldY > seg.startY + 40 &&
        prop.worldY < seg.startY + 520
    );
    if (nearForkSign) return;
  }
  const s = getRoadSampleAtWorldY(segments, prop.worldY, geo, goalWorldY, checkpointWorldYs);
  // 海の橋や高架道路の上には 木や花を 描かない
  if (s.bridgeAmount > 0.15 || s.overpassAmount > 0.15) return;
  const outerHalf = getRoadOuterHalfWidth(s, geo);
  const x =
    prop.side === 'left'
      ? (s.forkLeftCenterX !== undefined
          ? s.forkLeftCenterX - (s.forkLeftHalfW ?? 50)
          : s.centerX - outerHalf) - prop.offsetX
      : (s.forkRightCenterX !== undefined
          ? s.forkRightCenterX + (s.forkRightHalfW ?? 50)
          : s.centerX + outerHalf) + prop.offsetX;

  const ink = APP_DATA.theme.ink;
  const sway = Math.sin(time * 1.6 + prop.seed) * 0.025;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(prop.scale, prop.scale);

  if (prop.kind === 'tree') {
    ctx.rotate(sway);
    ctx.fillStyle = 'rgba(77, 62, 49, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2, 26, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9c7146';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-7, 25);
    ctx.quadraticCurveTo(-5, 10, -4, -4);
    ctx.lineTo(4, -4);
    ctx.quadraticCurveTo(5, 10, 8, 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5a9b54';
    ctx.beginPath();
    ctx.arc(-16, 0, 16, 0, Math.PI * 2);
    ctx.arc(16, 1, 16, 0, Math.PI * 2);
    ctx.arc(0, -14, 19, 0, Math.PI * 2);
    ctx.arc(0, 6, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-16, 0, 16, Math.PI * 0.65, Math.PI * 1.55);
    ctx.arc(0, -14, 19, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(16, 1, 16, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.arc(0, 6, 17, Math.PI * 0.15, Math.PI * 0.85);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#73be68';
    ctx.beginPath();
    ctx.arc(-12, -5, 12, 0, Math.PI * 2);
    ctx.arc(11, -4, 12, 0, Math.PI * 2);
    ctx.arc(0, -16, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#92d67e';
    ctx.beginPath();
    ctx.arc(-6, -18, 7, 0, Math.PI * 2);
    ctx.arc(6, -13, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'bush') {
    ctx.fillStyle = 'rgba(77, 62, 49, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 13, 27, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5fa35b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-15, 3, 13, 0, Math.PI * 2);
    ctx.arc(15, 3, 13, 0, Math.PI * 2);
    ctx.arc(0, -6, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-15, 3, 13, Math.PI * 0.72, Math.PI * 1.55);
    ctx.arc(0, -6, 15, Math.PI * 1.1, Math.PI * 1.9);
    ctx.arc(15, 3, 13, -Math.PI * 0.45, Math.PI * 0.35);
    ctx.quadraticCurveTo(0, 16, -24, 10);
    ctx.stroke();

    ctx.fillStyle = '#7ec472';
    ctx.beginPath();
    ctx.arc(-9, -2, 8.5, 0, Math.PI * 2);
    ctx.arc(8, -1, 8, 0, Math.PI * 2);
    ctx.arc(0, -7, 9, 0, Math.PI * 2);
    ctx.fill();

    const dotColors = ['#ff8f99', '#ffe36b', '#fff5d6'];
    const dots = [
      { dx: -10, dy: -2 },
      { dx: 3, dy: -6 },
      { dx: 11, dy: 2 },
    ];
    dots.forEach((d, idx) => {
      ctx.fillStyle = dotColors[(idx + Math.floor(prop.seed)) % dotColors.length];
      ctx.beginPath();
      ctx.arc(d.dx, d.dy, 3.1, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (prop.kind === 'tulipPink' || prop.kind === 'tulipYellow') {
    ctx.rotate(sway * 1.5);
    ctx.strokeStyle = '#538a42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = '#6db559';
    ctx.beginPath();
    ctx.ellipse(-6, 8, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.ellipse(6, 7, 6, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = prop.kind === 'tulipPink' ? '#ff7d87' : '#ffd54a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(-9, -12);
    ctx.lineTo(-3, -7);
    ctx.lineTo(0, -14);
    ctx.lineTo(3, -7);
    ctx.lineTo(9, -12);
    ctx.lineTo(8, -2);
    ctx.quadraticCurveTo(0, 4, -8, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'daisy') {
    ctx.rotate(sway * 1.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 5, 3.6, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffcf48';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'mushroomRed' || prop.kind === 'mushroomBlue') {
    ctx.fillStyle = '#f8eed4';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -4.5, -1, 9, 11, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = prop.kind === 'mushroomRed' ? '#e5684d' : '#6fa8dc';
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.quadraticCurveTo(0, -16, 12, 1);
    ctx.quadraticCurveTo(0, 5, -12, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.arc(-5, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -5, 2.5, 0, Math.PI * 2);
    ctx.arc(0, -1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawAppleOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  isGolden: boolean,
  time: number,
  seed: number
) {
  const bob = Math.sin(time * 4.2 + seed) * 2.5;
  const s = size / 56;
  const ink = APP_DATA.theme.ink;

  ctx.save();
  ctx.translate(x, y + bob);

  ctx.fillStyle = 'rgba(40, 35, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.42 - bob * 0.4, size * 0.34, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isGolden) {
    const pulse = 1 + Math.sin(time * 6 + seed) * 0.12;
    const glow = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.7 * pulse);
    glow.addColorStop(0, 'rgba(255, 238, 120, 0.65)');
    glow.addColorStop(1, 'rgba(255, 220, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.7 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(s, s);

  ctx.fillStyle = isGolden ? '#7fd667' : '#67be63';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.bezierCurveTo(3, -27, 16, -31, 22, -26);
  ctx.bezierCurveTo(19, -15, 10, -12, 0, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#6c4727';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1, -13);
  ctx.quadraticCurveTo(-1, -24, 5, -28);
  ctx.stroke();

  const grad = ctx.createLinearGradient(-18, -14, 18, 22);
  if (isGolden) {
    grad.addColorStop(0, '#fff29c');
    grad.addColorStop(0.45, '#ffd036');
    grad.addColorStop(1, '#d98f0e');
  } else {
    grad.addColorStop(0, '#ff7d6b');
    grad.addColorStop(0.45, '#ef493c');
    grad.addColorStop(1, '#c52f24');
  }
  ctx.fillStyle = grad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.bezierCurveTo(-13, -20, -28, -8, -24, 10);
  ctx.bezierCurveTo(-20, 26, -8, 29, 0, 24);
  ctx.bezierCurveTo(8, 29, 20, 26, 24, 10);
  ctx.bezierCurveTo(28, -8, 13, -20, 0, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isGolden ? 'rgba(255, 255, 240, 0.85)' : 'rgba(255, 192, 182, 0.78)';
  ctx.save();
  ctx.translate(-11, 0);
  ctx.rotate(-0.32);
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.2, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isGolden) {
    ctx.fillStyle = '#fffef0';
    drawTinyStar(ctx, 20, -14, 5 + Math.sin(time * 8) * 1.5);
    drawTinyStar(ctx, -20, 12, 3.8 + Math.cos(time * 7) * 1.2);
  }

  ctx.restore();
}

function drawTinyStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * (r * 0.35), Math.sin(a + Math.PI / 4) * (r * 0.35));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawConeObstacle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  wobble: number,
  spin: number
) {
  const s = size / 58;
  const ink = APP_DATA.theme.ink;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wobble + spin);

  ctx.fillStyle = 'rgba(40, 35, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.4, size * 0.44, size * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(s, s);

  ctx.fillStyle = '#f28b39';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -24, 12, 48, 12, 5);
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createLinearGradient(-16, -24, 16, 16);
  grad.addColorStop(0, '#ffac5e');
  grad.addColorStop(1, '#eb6f25');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-18, 16);
  ctx.lineTo(-5.5, -22);
  ctx.quadraticCurveTo(0, -28, 5.5, -22);
  ctx.lineTo(18, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff9ee';
  ctx.beginPath();
  ctx.moveTo(-11, -6);
  ctx.lineTo(11, -6);
  ctx.lineTo(13.5, 2);
  ctx.lineTo(-13.5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-7.2, -16.5);
  ctx.lineTo(7.2, -16.5);
  ctx.lineTo(8.8, -11.5);
  ctx.lineTo(-8.8, -11.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(-5.5, 6, 2.2, 0, Math.PI * 2);
  ctx.arc(5.5, 6, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 7.2, 4, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 110, 90, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-9, 8.8, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(9, 8.8, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawSleepingRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  time: number,
  wokeUp: boolean,
  seed: number
) {
  const s = size / 64;
  const ink = APP_DATA.theme.ink;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(40, 35, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.34, size * 0.45, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(s, s);

  ctx.fillStyle = '#aeb3bc';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(24, 15, 7.5, 5.2, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createLinearGradient(-24, -22, 22, 20);
  grad.addColorStop(0, '#c8ccd3');
  grad.addColorStop(1, '#9399a3');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-26, 10);
  ctx.quadraticCurveTo(-30, -10, -12, -20);
  ctx.quadraticCurveTo(2, -27, 15, -14);
  ctx.quadraticCurveTo(29, -4, 24, 14);
  ctx.quadraticCurveTo(10, 22, -10, 21);
  ctx.quadraticCurveTo(-24, 20, -26, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(-9, -11, 8.5, 4.5, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';

  if (wokeUp) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(-8, 1, 2.8, 0, Math.PI * 2);
    ctx.arc(8, 1, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 9.5, 3.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-9, 1, 4.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, 1, 4.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-0.5, 11, 3.5, Math.PI + 0.3, -0.3);
    ctx.stroke();

    const zFloat = (time * 18 + seed * 10) % 24;
    ctx.fillStyle = 'rgba(255, 253, 245, 0.9)';
    ctx.font = '800 13px "M PLUS Rounded 1c", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('z', 14, -18 - zFloat * 0.45);
    ctx.font = '800 11px "M PLUS Rounded 1c", sans-serif';
    ctx.fillText('z', 24, -27 - zFloat * 0.6);
    ctx.font = '800 9px "M PLUS Rounded 1c", sans-serif';
    ctx.fillText('z', 32, -35 - zFloat * 0.72);
  }

  ctx.restore();
}

/** どうろじょうに おく かそくたいる（ふむと 0.5びょう 2ばいすぴーど！） */
export function drawBoostPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  time: number,
  seed: number
) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 8 + seed);
  const hw = width / 2;
  const hh = height / 2;

  ctx.save();
  ctx.translate(x, y);

  // やわらかな そとがわの ひかり
  const glow = ctx.createRadialGradient(0, 0, hw * 0.25, 0, 0, Math.max(hw, hh) * 1.45);
  glow.addColorStop(0, `rgba(64, 224, 255, ${0.45 + pulse * 0.25})`);
  glow.addColorStop(0.55, `rgba(255, 224, 72, ${0.22 + pulse * 0.16})`);
  glow.addColorStop(1, 'rgba(64, 224, 255, 0)');
  ctx.fillStyle = glow;
  drawRoundedRect(ctx, -hw * 1.35, -hh * 1.25, width * 1.35, height * 1.25, 24);
  ctx.fill();

  // かそくたいるの どだい
  const padGrad = ctx.createLinearGradient(0, hh, 0, -hh);
  padGrad.addColorStop(0, '#1e5078');
  padGrad.addColorStop(0.5, '#1fa2d9');
  padGrad.addColorStop(1, '#36e0f0');
  ctx.fillStyle = padGrad;
  ctx.strokeStyle = '#fff5ad';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, -hw, -hh, width, height, 14);
  ctx.fill();
  ctx.stroke();

  // そとわく（えほんふう いんく）
  ctx.strokeStyle = APP_DATA.theme.ink;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, -hw, -hh, width, height, 14);
  ctx.stroke();

  // 上に ながれる 3つの くっきり やじるし（>>>）
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const wave = (time * 8.5 + seed) % 3;
  for (let i = 0; i < 3; i++) {
    const cy = hh * 0.56 - i * (height * 0.28);
    const dist = Math.min(Math.abs(wave - i), 3 - Math.abs(wave - i));
    const lit = Math.max(0, 1 - dist * 1.15);
    ctx.strokeStyle = lit > 0.35 ? '#fffdf0' : '#ffe459';
    ctx.globalAlpha = 0.5 + lit * 0.5;
    ctx.lineWidth = 6.5 + lit * 2.5;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.58, cy + 10);
    ctx.lineTo(0, cy - 10);
    ctx.lineTo(hw * 0.58, cy + 10);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawPlayerVehicle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  vehicle: VehicleConfig,
  colorId: ColorId,
  tiltAngle: number,
  speedRatio: number,
  invincibleTimer: number,
  time: number,
  boostTimer = 0
) {
  const c: VehicleColorPalette = getColorById(colorId);
  const ink = APP_DATA.theme.ink;

  const blinkAlpha =
    invincibleTimer > 0 && Math.floor(invincibleTimer * 14) % 2 === 0 ? 0.55 : 1;
  const isBoosting = boostTimer > 0;
  const boostPower = isBoosting ? Math.min(1, boostTimer / 0.22) : 0;

  ctx.save();
  ctx.translate(
    x + (isBoosting ? Math.sin(time * 95) * 2.2 : 0),
    y + (isBoosting ? Math.cos(time * 110) * 1.4 : 0)
  );
  ctx.rotate(tiltAngle);
  if (isBoosting) {
    // ぐん！と 前へのびる 疾走ストレッチ
    ctx.scale(1 - boostPower * 0.06, 1 + boostPower * 0.14);
  }
  ctx.globalAlpha = blinkAlpha;

  if (isBoosting) {
    // どはでな たーぼ おーら ＆ まえからの 風の わっか
    const auraGrad = ctx.createRadialGradient(0, h * 0.1, w * 0.18, 0, h * 0.1, h * 0.95);
    auraGrad.addColorStop(0, 'rgba(255, 250, 175, 0.55)');
    auraGrad.addColorStop(0.5, 'rgba(66, 224, 255, 0.34)');
    auraGrad.addColorStop(1, 'rgba(66, 224, 255, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.08, w * 0.92, h * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // まわりの しっぷう ういんどらいん
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.68, h * 0.26);
    ctx.quadraticCurveTo(-w * 0.6, -h * 0.38, 0, -h * 0.62);
    ctx.quadraticCurveTo(w * 0.6, -h * 0.38, w * 0.68, h * 0.26);
    ctx.stroke();

    // うしろから ふきだす 豪快な ジェットえんじんの ほのお！
    const flameFlicker = 0.82 + Math.sin(time * 80) * 0.28;
    const offsets = vehicle.id === 'bike' ? [0] : [-w * 0.24, w * 0.24];
    offsets.forEach((fx, idx) => {
      const fLen = h * (0.52 + (idx % 2) * 0.08) * flameFlicker;
      const fw = vehicle.id === 'bike' ? w * 0.34 : w * 0.22;
      const startY = h * 0.45;
      // そとがわ：おれんじ
      ctx.fillStyle = '#ff6b2b';
      ctx.beginPath();
      ctx.moveTo(fx - fw, startY);
      ctx.quadraticCurveTo(fx - fw * 0.6, startY + fLen * 0.72, fx, startY + fLen);
      ctx.quadraticCurveTo(fx + fw * 0.6, startY + fLen * 0.72, fx + fw, startY);
      ctx.closePath();
      ctx.fill();
      // なか：きいろ
      ctx.fillStyle = '#ffe44d';
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.62, startY);
      ctx.quadraticCurveTo(fx, startY + fLen * 0.8, fx + fw * 0.62, startY);
      ctx.closePath();
      ctx.fill();
      // しん：みずいろ＋しろ
      ctx.fillStyle = '#e8ffff';
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.32, startY);
      ctx.lineTo(fx, startY + fLen * 0.45);
      ctx.lineTo(fx + fw * 0.32, startY);
      ctx.closePath();
      ctx.fill();
    });
  }

  if (speedRatio > 0.2) {
    const streakAlpha = Math.min(0.65, (speedRatio - 0.15) * 0.72);
    ctx.strokeStyle = isBoosting
      ? 'rgba(255, 252, 210, 0.92)'
      : `rgba(255, 255, 255, ${streakAlpha})`;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const anim = (time * 16) % 1;
    [-0.36, -0.18, 0.18, 0.36].forEach((xr, i) => {
      const lx = xr * w;
      const startY = h * 0.46 + ((i * 7 + anim * 18) % 18);
      const len = 14 + speedRatio * 20;
      ctx.beginPath();
      ctx.moveTo(lx, startY);
      ctx.lineTo(lx, startY + len);
      ctx.stroke();
    });
  }

  ctx.fillStyle = 'rgba(35, 32, 30, 0.34)';
  drawRoundedRect(ctx, -w * 0.52, -h * 0.44, w * 1.04, h * 0.96, w * 0.34);
  ctx.fill();

  const hw = w / 2;
  const hh = h / 2;

  if (vehicle.id === 'bike') {
    ctx.fillStyle = '#40454e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -hw * 0.44, -hh * 0.98, w * 0.44, h * 0.28, w * 0.2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -hw * 0.44, hh * 0.7, w * 0.44, h * 0.28, w * 0.2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-hw * 0.95, -hh * 0.42);
    ctx.quadraticCurveTo(0, -hh * 0.65, hw * 0.95, -hh * 0.42);
    ctx.stroke();

    ctx.fillStyle = c.bodyDark;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-hw * 0.95, -hh * 0.42, w * 0.12, 0, Math.PI * 2);
    ctx.arc(hw * 0.95, -hh * 0.42, w * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bodyGrad = ctx.createLinearGradient(-hw, 0, hw, 0);
    bodyGrad.addColorStop(0, c.bodyDark);
    bodyGrad.addColorStop(0.35, c.body);
    bodyGrad.addColorStop(0.75, c.bodyLight);
    bodyGrad.addColorStop(1, c.body);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -hw * 0.7, -hh * 0.68, w * 0.7, h * 0.72, w * 0.34);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff6b5';
    ctx.beginPath();
    ctx.ellipse(0, -hh * 0.6, w * 0.24, h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff6f5e';
    drawRoundedRect(ctx, -hw * 0.28, hh * 0.56, w * 0.28, h * 0.08, 3);
    ctx.fill();

    ctx.fillStyle = c.helmet;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, hh * 0.08, w * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6da5d9';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, hh * 0.06, w * 0.31, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.14, hh * 0.02, w * 0.1, w * 0.06, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (vehicle.id === 'bus') {
    // どあみらー
    ctx.fillStyle = c.bodyDark;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -hw * 1.16, -hh * 0.78, w * 0.2, h * 0.055, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, hw * 0.96, -hh * 0.78, w * 0.2, h * 0.055, 4);
    ctx.fill();
    ctx.stroke();

    // なが〜い ぼでぃ
    const bodyGrad = ctx.createLinearGradient(-hw, 0, hw, 0);
    bodyGrad.addColorStop(0, c.bodyDark);
    bodyGrad.addColorStop(0.22, c.body);
    bodyGrad.addColorStop(0.8, c.bodyLight);
    bodyGrad.addColorStop(1, c.body);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -hw * 0.94, -hh * 0.97, w * 0.94, h * 0.97, w * 0.2);
    ctx.fill();
    ctx.stroke();

    // まえの まど
    ctx.fillStyle = '#738996';
    drawRoundedRect(ctx, -hw * 0.78, -hh * 0.9, w * 0.78, h * 0.13, w * 0.09);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(225,244,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.56, -hh * 0.85);
    ctx.lineTo(-hw * 0.08, -hh * 0.85);
    ctx.stroke();

    // しろい やね（ながめ）
    ctx.fillStyle = '#faf5e6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -hw * 0.78, -hh * 0.69, w * 0.78, h * 0.76, w * 0.13);
    ctx.fill();
    ctx.stroke();

    // えあこん・てんまど 2こ
    ctx.fillStyle = c.bodyLight;
    drawRoundedRect(ctx, -hw * 0.44, -hh * 0.5, w * 0.44, h * 0.16, w * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.26, -hh * 0.42);
    ctx.lineTo(hw * 0.26, -hh * 0.42);
    ctx.stroke();

    ctx.fillStyle = c.bodyLight;
    drawRoundedRect(ctx, -hw * 0.42, -hh * 0.08, w * 0.42, h * 0.15, w * 0.08);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e5dcc2';
    drawRoundedRect(ctx, -hw * 0.36, hh * 0.38, w * 0.36, h * 0.12, w * 0.06);
    ctx.fill();
    ctx.stroke();

    // てーるらいと
    ctx.fillStyle = '#ff6b59';
    drawRoundedRect(ctx, -hw * 0.74, hh * 0.88, w * 0.22, h * 0.045, 3);
    ctx.fill();
    drawRoundedRect(ctx, hw * 0.52, hh * 0.88, w * 0.22, h * 0.045, 3);
    ctx.fill();
  } else if (vehicle.id === 'sports') {
    ctx.fillStyle = c.bodyDark;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-hw * 0.98, -hh * 0.26, w * 0.12, h * 0.04, -0.2, 0, Math.PI * 2);
    ctx.ellipse(hw * 0.98, -hh * 0.26, w * 0.12, h * 0.04, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bodyGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
    bodyGrad.addColorStop(0, c.bodyLight);
    bodyGrad.addColorStop(0.55, c.body);
    bodyGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -hh * 0.98);
    ctx.bezierCurveTo(hw * 0.68, -hh * 0.98, hw * 0.98, -hh * 0.62, hw * 0.96, -hh * 0.16);
    ctx.lineTo(hw * 0.96, hh * 0.62);
    ctx.bezierCurveTo(hw * 0.96, hh * 0.94, hw * 0.66, hh * 0.98, 0, hh * 0.98);
    ctx.bezierCurveTo(-hw * 0.66, hh * 0.98, -hw * 0.96, hh * 0.94, -hw * 0.96, hh * 0.62);
    ctx.lineTo(-hw * 0.96, -hh * 0.16);
    ctx.bezierCurveTo(-hw * 0.98, -hh * 0.62, -hw * 0.68, -hh * 0.98, 0, -hh * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = c.bodyDark;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = blinkAlpha * 0.5;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.42, -hh * 0.8);
    ctx.lineTo(-hw * 0.3, -hh * 0.36);
    ctx.moveTo(hw * 0.42, -hh * 0.8);
    ctx.lineTo(hw * 0.3, -hh * 0.36);
    ctx.stroke();
    ctx.globalAlpha = blinkAlpha;

    ctx.fillStyle = '#fff6b8';
    ctx.beginPath();
    ctx.ellipse(-hw * 0.56, -hh * 0.74, w * 0.11, h * 0.04, -0.45, 0, Math.PI * 2);
    ctx.ellipse(hw * 0.56, -hh * 0.74, w * 0.11, h * 0.04, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#626f7a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.7, -hh * 0.24);
    ctx.quadraticCurveTo(0, -hh * 0.48, hw * 0.7, -hh * 0.24);
    ctx.lineTo(hw * 0.52, hh * 0.02);
    ctx.quadraticCurveTo(0, -hh * 0.08, -hw * 0.52, hh * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220,238,252,0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.46, -hh * 0.22);
    ctx.lineTo(-hw * 0.08, -hh * 0.3);
    ctx.stroke();

    ctx.fillStyle = c.roof;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -hw * 0.52, -hh * 0.02, w * 0.52, h * 0.2, w * 0.14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5a6570';
    ctx.beginPath();
    ctx.moveTo(-hw * 0.5, hh * 0.38);
    ctx.quadraticCurveTo(0, hh * 0.46, hw * 0.5, hh * 0.38);
    ctx.lineTo(hw * 0.62, hh * 0.62);
    ctx.quadraticCurveTo(0, hh * 0.72, -hw * 0.62, hh * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.bodyDark;
    drawRoundedRect(ctx, -hw * 0.84, hh * 0.72, w * 0.84, h * 0.11, w * 0.08);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d3d7de';
    ctx.beginPath();
    ctx.arc(-hw * 0.42, hh * 0.96, w * 0.06, 0, Math.PI * 2);
    ctx.arc(hw * 0.42, hh * 0.96, w * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffdf7';
    drawRoundedRect(ctx, -hw * 0.2, hh * 0.86, w * 0.2, h * 0.06, 2);
    ctx.fill();
  } else {
    ctx.fillStyle = c.bodyDark;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-hw * 1.0, -hh * 0.26, w * 0.12, h * 0.05, 0, 0, Math.PI * 2);
    ctx.ellipse(hw * 1.0, -hh * 0.26, w * 0.12, h * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bodyGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
    bodyGrad.addColorStop(0, c.bodyLight);
    bodyGrad.addColorStop(0.5, c.body);
    bodyGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -hw * 0.94, -hh * 0.94, w * 0.94, h * 0.94, w * 0.32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff6b5';
    ctx.beginPath();
    ctx.arc(-hw * 0.56, -hh * 0.78, w * 0.095, 0, Math.PI * 2);
    ctx.arc(hw * 0.56, -hh * 0.78, w * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7592a6';
    ctx.beginPath();
    ctx.moveTo(-hw * 0.7, -hh * 0.32);
    ctx.quadraticCurveTo(0, -hh * 0.5, hw * 0.7, -hh * 0.32);
    ctx.lineTo(hw * 0.58, -hh * 0.02);
    ctx.quadraticCurveTo(0, -hh * 0.09, -hw * 0.58, -hh * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.bodyLight;
    drawRoundedRect(ctx, -hw * 0.62, -hh * 0.02, w * 0.62, h * 0.24, w * 0.16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6c8596';
    ctx.beginPath();
    ctx.moveTo(-hw * 0.56, hh * 0.46);
    ctx.quadraticCurveTo(0, hh * 0.54, hw * 0.56, hh * 0.46);
    ctx.lineTo(hw * 0.64, hh * 0.72);
    ctx.quadraticCurveTo(0, hh * 0.8, -hw * 0.64, hh * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff6b59';
    drawRoundedRect(ctx, -hw * 0.7, hh * 0.83, w * 0.22, h * 0.06, 3);
    ctx.fill();
    drawRoundedRect(ctx, hw * 0.48, hh * 0.83, w * 0.22, h * 0.06, 3);
    ctx.fill();
  }

  ctx.restore();
}

export function drawGoalTape(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  roadWidth: number,
  y: number
) {
  const startX = centerX - roadWidth / 2;
  const rows = 2;
  const sqSize = 18;
  const cols = Math.ceil(roadWidth / sqSize);

  ctx.save();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#fffdf5' : '#4d3e31';
      ctx.fillRect(
        startX + c * sqSize,
        y - sqSize + r * sqSize,
        Math.min(sqSize, startX + roadWidth - (startX + c * sqSize)),
        sqSize
      );
    }
  }
  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  particles.forEach((p) => {
    const ratio = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.translate(p.x, p.y);
    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4 * ratio;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (1.8 - ratio * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'star') {
      ctx.fillStyle = p.color;
      drawTinyStar(ctx, 0, 0, p.size * (0.6 + ratio * 0.5));
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * ratio, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]) {
  texts.forEach((ft) => {
    const ratio = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.4);
    ctx.font = '800 28px "M PLUS Rounded 1c", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#5a4326';
    ctx.lineJoin = 'round';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });
}

/** かそくちゅうに 画面いっぱいに はしる 豪快な しゅうちゅうせん・すぴーどらいん！ */
export function drawBoostSpeedLines(
  ctx: CanvasRenderingContext2D,
  geo: RoadGeometry,
  boostTimer: number,
  maxDuration: number,
  time: number
) {
  if (boostTimer <= 0) return;
  const ratio = Math.min(1, boostTimer / Math.max(0.05, maxDuration));
  const intensity = Math.min(1, ratio * 1.6);
  const { width, height } = geo;

  ctx.save();

  // さゆうの ふちが きらめく 黄金＋みずいろの びゅーん びねっと
  const leftGrad = ctx.createLinearGradient(0, 0, width * 0.24, 0);
  leftGrad.addColorStop(0, `rgba(62, 224, 255, ${0.38 * intensity})`);
  leftGrad.addColorStop(0.5, `rgba(255, 232, 86, ${0.14 * intensity})`);
  leftGrad.addColorStop(1, 'rgba(255, 232, 86, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, width * 0.24, height);

  const rightGrad = ctx.createLinearGradient(width, 0, width * 0.76, 0);
  rightGrad.addColorStop(0, `rgba(62, 224, 255, ${0.38 * intensity})`);
  rightGrad.addColorStop(0.5, `rgba(255, 232, 86, ${0.14 * intensity})`);
  rightGrad.addColorStop(1, 'rgba(255, 232, 86, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(width * 0.76, 0, width * 0.24, height);

  // たてに すばやく ながれる 豪快な すぴーどらいん（まんがふう 疾走せん！）
  ctx.lineCap = 'round';
  const count = 20;
  for (let i = 0; i < count; i++) {
    const isLeft = i % 2 === 0;
    const band = Math.floor(i / 2) / (count / 2);
    const xBase = isLeft
      ? width * (0.015 + band * 0.22)
      : width * (0.985 - band * 0.22);
    const speed = 2200 + (i % 5) * 420;
    const lineLen = 140 + (i % 4) * 75;
    const yHead = ((time * speed + i * 213) % (height + lineLen * 2)) - lineLen;

    ctx.strokeStyle =
      i % 3 === 0
        ? `rgba(255, 255, 255, ${0.88 * intensity})`
        : i % 3 === 1
          ? `rgba(255, 235, 92, ${0.82 * intensity})`
          : `rgba(88, 238, 255, ${0.78 * intensity})`;
    ctx.lineWidth = 3 + (i % 3) * 2.2;
    ctx.beginPath();
    ctx.moveTo(xBase, yHead);
    ctx.lineTo(xBase + (isLeft ? -3 : 3), yHead + lineLen);
    ctx.stroke();
  }

  ctx.restore();
}

