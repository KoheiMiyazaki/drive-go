import React, { useEffect, useRef } from 'react';
import { soundManager } from '../audio';
import {
  computeRoadGeometry,
  drawAppleOnCanvas,
  drawBoostPad,
  drawBoostSpeedLines,
  drawConeObstacle,
  drawFloatingTexts,
  drawForkSign,
  drawGoalTape,
  drawGrassAndRoad,
  drawParticles,
  drawPlayerVehicle,
  drawSideProp,
  drawSleepingRock,
  drawStopLine,
  drawTrafficLightGantry,
  getEntityScreenPos,
  getForkBranchState,
  getRoadSampleAtWorldY,
  worldYToScreenY,
  type FloatingText,
  type Particle,
  type RoadEntity,
  type RoadGeometry,
  type RoadSegment,
  type RoadSegmentKind,
  type SideProp,
  type SignalPhase,
  type TrafficSignalState,
} from '../canvasRenderer';
import {
  APP_DATA,
  getCourseById,
  getGameSpeedById,
  getLocationById,
  getObstacleDensityById,
  getVehicleById,
  pickRandomDestination,
  type ColorId,
  type CourseLengthId,
  type GameSpeedId,
  type LocationId,
  type ObstacleDensityId,
  type VehicleId,
} from '../gameData';
import { drawLocationForkSign, drawLocationLandmark } from '../landmarks';

export type GameMode = 'title' | 'playing' | 'paused' | 'result';

export interface SignalHudInfo {
  phase: SignalPhase;
  meters: number;
  /** 0 (遠い) 〜 1 (停止線ぴったり) */
  progress: number;
}

export interface GoalDistanceHudInfo {
  meters: number;
  /** 0 (しゅっぱつ) 〜 1 (さいごの ごーる) */
  progress: number;
  /** 各もくてきちの 位置比率 (0..1) */
  stopRatios: number[];
  /** とうちゃく済みの もくてきち数 */
  reachedCount: number;
  /** もくてきちの ごうけい数 */
  totalStops: number;
  /** いま むかっている 次の もくてきち */
  nextLocationId: LocationId;
}

export interface ForkHintHudInfo {
  side: 'left' | 'right';
  locationId: LocationId;
}

interface GameCanvasProps {
  mode: GameMode;
  vehicleId: VehicleId;
  colorId: ColorId;
  obstacleDensity: ObstacleDensityId;
  signalsEnabled: boolean;
  autoDriveEnabled: boolean;
  courseLengthId: CourseLengthId;
  gameSpeedId: GameSpeedId;
  route: LocationId[];
  roundKey: number;
  onScoreChange: (score: number, isGolden: boolean) => void;
  onGoalDistanceChange: (info: GoalDistanceHudInfo | null) => void;
  onCheckpointReached: (
    stopNumber: number,
    reachedLocationId: LocationId,
    nextLocationId: LocationId | null,
    totalStops: number
  ) => void;
  onSignalChange: (info: SignalHudInfo | null) => void;
  onForkHintChange: (info: ForkHintHudInfo | null) => void;
  onTouchStateChange: (isTouching: boolean, showHint: boolean) => void;
  onGoalReached: (finalScore: number) => void;
}

const SIDE_PROP_KINDS: SideProp['kind'][] = [
  'tree',
  'bush',
  'tulipPink',
  'tulipYellow',
  'daisy',
  'mushroomRed',
  'mushroomBlue',
];

function createSidePropRow(worldY: number, seedBase: number): SideProp[] {
  const row: SideProp[] = [];
  const sides: ('left' | 'right')[] = ['left', 'right'];
  sides.forEach((side, sIdx) => {
    const r = Math.random();
    let kind: SideProp['kind'];
    if (r < 0.34) kind = 'tree';
    else if (r < 0.56) kind = 'bush';
    else kind = SIDE_PROP_KINDS[2 + Math.floor(Math.random() * (SIDE_PROP_KINDS.length - 2))];

    const baseOffset = kind === 'tree' ? 66 : kind === 'bush' ? 60 : 40 + Math.random() * 52;
    row.push({
      side,
      offsetX: baseOffset + Math.random() * 24,
      worldY: worldY + (Math.random() - 0.5) * 28,
      kind,
      scale: kind === 'tree' ? 0.88 + Math.random() * 0.24 : 0.86 + Math.random() * 0.26,
      seed: seedBase + sIdx * 7.1 + Math.random() * 3,
    });

    const extraCols = [150, 255, 365, 480];
    extraCols.forEach((dist, idx) => {
      if (Math.random() < 0.58) {
        const er = Math.random();
        const ekind: SideProp['kind'] =
          er < 0.38
            ? 'tree'
            : er < 0.62
              ? 'bush'
              : SIDE_PROP_KINDS[2 + Math.floor(Math.random() * (SIDE_PROP_KINDS.length - 2))];
        row.push({
          side,
          offsetX: dist + (Math.random() - 0.5) * 34,
          worldY: worldY + (Math.random() - 0.5) * 60,
          kind: ekind,
          scale: ekind === 'tree' ? 0.85 + Math.random() * 0.3 : 0.8 + Math.random() * 0.3,
          seed: seedBase + idx * 4.3 + Math.random() * 5,
        });
      }
    });
  });
  return row;
}

function createInitialSideProps(startWorldY: number, viewHeight: number): SideProp[] {
  const props: SideProp[] = [];
  const rowStep = 108;
  const minY = startWorldY - 220;
  const maxY = startWorldY + viewHeight + 360;
  let idx = 0;
  for (let wy = minY; wy <= maxY; wy += rowStep) {
    props.push(...createSidePropRow(wy, idx * 1.37));
    idx++;
  }
  return props;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  mode,
  vehicleId,
  colorId,
  obstacleDensity,
  signalsEnabled,
  autoDriveEnabled,
  courseLengthId,
  gameSpeedId,
  route,
  roundKey,
  onScoreChange,
  onGoalDistanceChange,
  onCheckpointReached,
  onSignalChange,
  onForkHintChange,
  onTouchStateChange,
  onGoalReached,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const goalTimeoutRef = useRef<number | null>(null);

  const modeRef = useRef<GameMode>(mode);
  const vehicleIdRef = useRef<VehicleId>(vehicleId);
  const colorIdRef = useRef<ColorId>(colorId);
  const obstacleDensityRef = useRef<ObstacleDensityId>(obstacleDensity);
  const signalsEnabledRef = useRef<boolean>(signalsEnabled);
  const autoDriveEnabledRef = useRef<boolean>(autoDriveEnabled);
  const courseLengthIdRef = useRef<CourseLengthId>(courseLengthId);
  const gameSpeedIdRef = useRef<GameSpeedId>(gameSpeedId);
  const routeRef = useRef<LocationId[]>(route);
  const callbacksRef = useRef({
    onScoreChange,
    onGoalDistanceChange,
    onCheckpointReached,
    onSignalChange,
    onForkHintChange,
    onTouchStateChange,
    onGoalReached,
  });

  useEffect(() => {
    modeRef.current = mode;
    if (mode !== 'playing') {
      soundManager.stopEngine();
    }
  }, [mode]);

  useEffect(() => {
    vehicleIdRef.current = vehicleId;
  }, [vehicleId]);

  useEffect(() => {
    colorIdRef.current = colorId;
  }, [colorId]);

  useEffect(() => {
    obstacleDensityRef.current = obstacleDensity;
    // 「なし」に 変更したら 画面上の 障害物も すぐに 片づける
    if (obstacleDensity === 'none') {
      stateRef.current.entities = stateRef.current.entities.filter(
        (ent) => ent.type !== 'obstacle'
      );
    }
  }, [obstacleDensity]);

  useEffect(() => {
    signalsEnabledRef.current = signalsEnabled;
    if (!signalsEnabled) {
      // 「でてこない」に 変更したら 進行中・待機中の しんごうも すぐに消す
      stateRef.current.signals = [];
      stateRef.current.signalForcedHoldTimer = 0;
      stateRef.current.lastSignalKey = 'none';
      callbacksRef.current.onSignalChange(null);
    }
  }, [signalsEnabled]);

  useEffect(() => {
    autoDriveEnabledRef.current = autoDriveEnabled;
  }, [autoDriveEnabled]);

  useEffect(() => {
    courseLengthIdRef.current = courseLengthId;
  }, [courseLengthId]);

  useEffect(() => {
    const prevId = gameSpeedIdRef.current;
    gameSpeedIdRef.current = gameSpeedId;
    if (prevId === gameSpeedId) return;
    if (modeRef.current !== 'playing' && modeRef.current !== 'paused') return;

    const s = stateRef.current;
    if (s.stopWorldYs.length === 0 || s.goalWorldY === null) return;

    const course = getCourseById(courseLengthIdRef.current);
    if (course.goalDistancePx === null) return;

    const prevMul = getGameSpeedById(prevId).multiplier;
    const nextMul = getGameSpeedById(gameSpeedId).multiplier;
    if (prevMul <= 0 || nextMul <= 0) return;
    const ratio = nextMul / prevMul;

    const reached = s.reachedStops;
    if (reached < s.stopWorldYs.length) {
      const currRemain = Math.max(0, s.stopWorldYs[reached] - s.scrollDistance);
      // すぐ目の前に見えている停止地点はワープしないよう安全にクランプ
      const minKeep = currRemain < 900 ? currRemain : 900;
      const nextRemain = Math.max(minKeep, Math.round(currRemain * ratio));
      s.stopWorldYs[reached] = s.scrollDistance + nextRemain;
      const newLegPx = Math.round(course.goalDistancePx * nextMul);
      for (let i = reached + 1; i < s.stopWorldYs.length; i++) {
        s.stopWorldYs[i] = s.stopWorldYs[i - 1] + newLegPx;
      }
      s.goalWorldY = s.stopWorldYs[s.stopWorldYs.length - 1];

      // 先のセグメント・信号を安全にトリムして新スピードの長さで再生成
      const safeKeepY = Math.max(
        s.scrollDistance + 950,
        ...s.segments
          .filter((seg) => seg.startY <= s.scrollDistance + 950)
          .map((seg) => seg.endY)
      );
      s.segments = s.segments.filter((seg) => seg.startY < safeKeepY);
      s.signals = s.signals.filter((sig) => sig.stopLineWorldY <= safeKeepY);
      const lastKept = s.segments[s.segments.length - 1];
      if (lastKept) {
        s.segmentCursorY = lastKept.endY;
      }
      const entityCutY = lastKept ? lastKept.endY : safeKeepY;
      ensureTrackSegments();
      pruneFutureEntities(entityCutY);
      const hudInfo = buildGoalHudInfo();
      if (hudInfo) {
        s.lastGoalKey = `${hudInfo.meters}:${Math.round(hudInfo.progress * 200)}:${hudInfo.reachedCount}`;
        callbacksRef.current.onGoalDistanceChange(hudInfo);
      }
    }
  }, [gameSpeedId]);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    callbacksRef.current = {
      onScoreChange,
      onGoalDistanceChange,
      onCheckpointReached,
      onSignalChange,
      onForkHintChange,
      onTouchStateChange,
      onGoalReached,
    };
  }, [
    onScoreChange,
    onGoalDistanceChange,
    onCheckpointReached,
    onSignalChange,
    onForkHintChange,
    onTouchStateChange,
    onGoalReached,
  ]);

  const stateRef = useRef({
    width: 390,
    height: 844,
    scrollDistance: 0,
    speed: 0,
    playerXRatio: 0.5,
    targetXRatio: 0.5,
    activeBranch: null as 'left' | 'right' | null,
    tiltAngle: 0,
    time: 0,
    score: 0,
    goalTriggered: false,
    goalWorldY: null as number | null,
    stopWorldYs: [] as number[],
    crossedStopFlags: [] as boolean[],
    reachedStops: 0,
    invincibleTimer: 0,
    slowTimer: 0,
    boostTimer: 0,
    lastBoostWorldY: -9999,
    entityIdSeq: 1,
    signalIdSeq: 1,
    segments: [] as RoadSegment[],
    segmentCursorY: 0,
    segmentStepIndex: 0,
    lastForkSplitY: 0,
    signals: [] as TrafficSignalState[],
    entities: [] as RoadEntity[],
    sideProps: [] as SideProp[],
    nextSidePropWorldY: 0,
    particles: [] as Particle[],
    floatingTexts: [] as FloatingText[],
    nextSpawnWorldY: 220,
    lastSafeLane: 1,
    // ぽいんたー操作
    activePointerId: null as number | null,
    pointerStartX: 0,
    vehicleStartRatio: 0.5,
    isPointerHeld: false,
    idleSeconds: 0,
    hintVisible: true,
    // きーぼーど操作
    keys: {
      left: false,
      right: false,
      up: false,
    },
    lastGoalKey: '',
    lastSignalKey: '',
    lastForkHintKey: '',
    signalForcedHoldTimer: 0,
  });

  const getTargetLocationForWorldY = (worldY: number): LocationId => {
    const s = stateRef.current;
    const rt = routeRef.current;
    const stopIdx = s.stopWorldYs.findIndex((sy) => sy > worldY);
    if (stopIdx >= 0 && rt[stopIdx + 1]) return rt[stopIdx + 1];
    return rt[rt.length - 1] ?? pickRandomDestination();
  };

  const buildGoalHudInfo = (): GoalDistanceHudInfo | null => {
    const s = stateRef.current;
    if (s.goalWorldY === null || s.stopWorldYs.length === 0) return null;
    const rt = routeRef.current;
    const speedMul = getGameSpeedById(gameSpeedIdRef.current).multiplier;
    const remainPx = Math.max(0, s.goalWorldY - s.scrollDistance);
    const meters = Math.ceil(remainPx / (APP_DATA.roadEvents.pixelsPerMeter * speedMul));
    const progress = Math.max(0, Math.min(1, s.scrollDistance / s.goalWorldY));
    const stopRatios = s.stopWorldYs.map((sy) =>
      Math.max(0.05, Math.min(1, sy / s.goalWorldY!))
    );
    const nextIdx = Math.min(rt.length - 1, s.reachedStops + 1);
    return {
      meters,
      progress,
      stopRatios,
      reachedCount: s.reachedStops,
      totalStops: s.stopWorldYs.length,
      nextLocationId: rt[nextIdx] ?? rt[rt.length - 1],
    };
  };

  // 分かれ道の入口看板・真ん中・左右の目的地イラスト（上向き矢印含む）と重なる範囲を判定
  const isBlockedByFork = (
    worldY: number,
    segments: RoadSegment[],
    entityHalfH: number
  ): boolean => {
    const entityPad = entityHalfH + 16;
    return segments.some((seg) => {
      if (seg.kind !== 'fork') return false;
      const signWorldY = seg.startY + (seg.endY - seg.startY) * 0.31;
      // 入口の矢印看板(seg.startY + 46)〜分岐の真ん中〜左右の目的地絵(最大スケール時の上矢印+143px)を丸ごと保護
      const zoneStart = seg.startY - entityPad;
      const zoneEnd = signWorldY + 144 + entityPad;
      return worldY >= zoneStart && worldY <= zoneEnd;
    });
  };

  // セグメント再生成時に、差し替えた区間以降の古いエンティティと分岐禁止ゾーン内のエンティティを整理
  const pruneFutureEntities = (cutY: number) => {
    const s = stateRef.current;
    s.entities = s.entities.filter((ent) => {
      if (ent.worldY >= cutY) return false;
      const halfH = ent.type === 'boost' ? 55 : Math.max(44, ent.size * 0.7);
      return !isBlockedByFork(ent.worldY, s.segments, halfH);
    });
    if (s.nextSpawnWorldY > cutY) {
      s.nextSpawnWorldY = Math.max(s.scrollDistance + 240, cutY);
    }
  };

  // まがりみち・わかれみち・しんごうの セグメントを さきまわりで つくる
  const ensureTrackSegments = () => {
    const s = stateRef.current;
    const goalY = s.goalWorldY;
    const speedMul = getGameSpeedById(gameSpeedIdRef.current).multiplier;
    const horizonY = s.scrollDistance + Math.max(2800, Math.round(3800 * speedMul));
    const leadInMargin =
      APP_DATA.road.goalOneLaneLead + APP_DATA.road.laneTransitionLength + 120;
    const cpOutMargin =
      APP_DATA.roadEvents.checkpointOneLaneAfterPx +
      APP_DATA.road.laneTransitionLength +
      60;

    // ふつう(1.0x)基準の 10秒に1回の分岐頻度を ゆっくり(0.5x)・はやい(1.5x)でも同じ時間間隔に保つ
    const forkLen = Math.max(820, Math.round(1240 * speedMul));
    const forkRestLen = Math.max(150, Math.round(300 * speedMul));
    const bridgeLen = Math.max(610, Math.round(1220 * speedMul));
    const bridgeRestLen = Math.max(150, Math.round(300 * speedMul));
    const curveLen = Math.max(490, Math.round(980 * speedMul));
    const curveRestLen = Math.max(150, Math.round(300 * speedMul));
    const signalLeadLen = Math.max(590, Math.round(1180 * speedMul));
    const signalAfterLen = Math.max(225, Math.round(450 * speedMul));
    const startStraightEnd = Math.max(880, Math.round(940 * speedMul));

    while (s.segmentCursorY < horizonY) {
      // 次の経由地点・ゴール手前の 1しゃせん区間に入ったら まっすぐで きれいに つなぐ
      const nextStopIdx = s.stopWorldYs.findIndex(
        (sy, i) =>
          (i === s.stopWorldYs.length - 1
            ? sy + 1400
            : sy + cpOutMargin) > s.segmentCursorY
      );
      const nextStopY = nextStopIdx >= 0 ? s.stopWorldYs[nextStopIdx] : null;
      const isFinalStop =
        nextStopIdx >= 0 && nextStopIdx === s.stopWorldYs.length - 1;
      const nextStopCutStart =
        nextStopY !== null ? nextStopY - leadInMargin : Infinity;
      const nextStopCutEnd =
        nextStopY !== null
          ? isFinalStop
            ? nextStopY + 1400
            : nextStopY + cpOutMargin
          : Infinity;

      if (nextStopY !== null && s.segmentCursorY >= nextStopCutStart) {
        if (s.segmentCursorY < nextStopCutEnd) {
          s.segments.push({
            kind: 'straight',
            startY: s.segmentCursorY,
            endY: nextStopCutEnd,
            amplitude: 0,
          });
          s.segmentCursorY = nextStopCutEnd;
        }
        if (isFinalStop) break;
        continue;
      }

      const idx = s.segmentStepIndex++;
      const pattern: ('straight' | 'curveLeft' | 'curveRight' | 'fork' | 'signal' | 'seaBridge' | 'overpass')[] =
        signalsEnabledRef.current
          ? ['seaBridge', 'fork', 'signal', 'fork', 'overpass', 'fork', 'curveRight', 'fork', 'signal', 'fork', 'curveLeft', 'fork']
          : ['seaBridge', 'fork', 'curveRight', 'fork', 'overpass', 'fork', 'curveLeft', 'fork'];
      const scheduledType = idx === 0 ? 'straight' : pattern[(idx - 1) % pattern.length];

      // もっとも遅い車（バス）でも 必ず forkIntervalSeconds 秒以内に 分かれ道が来るよう 距離ガードを入れる
      const slowestSpeedPx = APP_DATA.road.baseScrollSpeed * 0.9 * speedMul;
      const maxForkSplitGapPx =
        slowestSpeedPx * Math.max(4, APP_DATA.roadEvents.forkIntervalSeconds - 0.8);
      const forkSplitOffset = Math.round(forkLen * 0.24);
      const estNonForkLen =
        scheduledType === 'seaBridge' || scheduledType === 'overpass'
          ? bridgeLen + bridgeRestLen
          : scheduledType === 'signal'
            ? signalLeadLen + signalAfterLen
            : scheduledType === 'curveLeft' || scheduledType === 'curveRight'
              ? curveLen + curveRestLen
              : 0;
      const forceFork =
        idx > 0 &&
        scheduledType !== 'fork' &&
        scheduledType !== 'straight' &&
        s.segmentCursorY + estNonForkLen + forkSplitOffset - s.lastForkSplitY > maxForkSplitGapPx;
      const nextType = forceFork ? 'fork' : scheduledType;

      if (nextType === 'straight') {
        const endY = startStraightEnd;
        const minStraightEnd = s.segmentCursorY + Math.max(420, Math.round(760 * speedMul));
        s.segments.push({
          kind: 'straight',
          startY: s.segmentCursorY,
          endY: Math.max(minStraightEnd, endY),
          amplitude: 0,
        });
        s.segmentCursorY = Math.max(minStraightEnd, endY);
      } else {
        const estLen =
          nextType === 'seaBridge' || nextType === 'overpass'
            ? bridgeLen + bridgeRestLen
            : nextType === 'fork'
              ? forkLen + forkRestLen
              : nextType === 'signal'
                ? signalLeadLen + signalAfterLen
                : curveLen + curveRestLen;

        // 経由地点・ゴール手前の 1しゃせん区間にはみ出しそうな場合は まっすぐに 切り替える
        if (nextStopY !== null && s.segmentCursorY + estLen > nextStopCutStart + 100) {
          s.segments.push({
            kind: 'straight',
            startY: s.segmentCursorY,
            endY: nextStopCutEnd,
            amplitude: 0,
          });
          s.segmentCursorY = nextStopCutEnd;
          if (isFinalStop) break;
          continue;
        }

        if (nextType === 'seaBridge' || nextType === 'overpass') {
          s.segments.push({
            kind: nextType,
            startY: s.segmentCursorY,
            endY: s.segmentCursorY + bridgeLen,
            amplitude: 0,
          });
          s.segmentCursorY += bridgeLen;
          s.segments.push({
            kind: 'straight',
            startY: s.segmentCursorY,
            endY: s.segmentCursorY + bridgeRestLen,
            amplitude: 0,
          });
          s.segmentCursorY += bridgeRestLen;
        } else if (nextType === 'curveLeft' || nextType === 'curveRight') {
          s.segments.push({
            kind: nextType as RoadSegmentKind,
            startY: s.segmentCursorY,
            endY: s.segmentCursorY + curveLen,
            amplitude: 145,
          });
          s.segmentCursorY += curveLen;
          s.segments.push({
            kind: 'straight',
            startY: s.segmentCursorY,
            endY: s.segmentCursorY + curveRestLen,
            amplitude: 0,
          });
          s.segmentCursorY += curveRestLen;
        } else if (nextType === 'fork') {
          const splitY = s.segmentCursorY + forkLen * 0.24;
          s.lastForkSplitY = splitY;
          const goalLoc = getTargetLocationForWorldY(splitY);
          const wrongLoc = pickRandomDestination(goalLoc);
          const correctSide: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
          s.segments.push({
            kind: 'fork',
            startY: s.segmentCursorY,
            endY: s.segmentCursorY + forkLen,
            amplitude: 0,
            leftLocationId: correctSide === 'left' ? goalLoc : wrongLoc,
            rightLocationId: correctSide === 'right' ? goalLoc : wrongLoc,
            correctSide,
            chosenBranch: null,
            branchVisualT: 0,
            detourResolved: false,
          });
          s.segmentCursorY += forkLen;
          s.segments.push({
            kind: 'straight',
            startY: s.segmentCursorY,
            endY: s.segmentCursorY + forkRestLen,
            amplitude: 0,
          });
          s.segmentCursorY += forkRestLen;
        } else if (nextType === 'signal') {
          const stopY = s.segmentCursorY + signalLeadLen;
          s.segments.push({
            kind: 'straight',
            startY: s.segmentCursorY,
            endY: stopY + signalAfterLen,
            amplitude: 0,
          });
          if (signalsEnabledRef.current) {
            s.signals.push({
              id: s.signalIdSeq++,
              stopLineWorldY: stopY,
              phase: 'yellow',
              waitTimer: 0,
              greenTimer: 0,
              bonusGiven: false,
              resolved: false,
            });
          }
          s.segmentCursorY += signalLeadLen + signalAfterLen;
        }
      }
    }

    // とおりすぎた せぐめんと・しんごうを そうじ
    s.segments = s.segments.filter((seg) => seg.endY > s.scrollDistance - 520);
    s.signals = s.signals.filter((sig) => sig.stopLineWorldY > s.scrollDistance - 480);
    // goalY unused suppression
    void goalY;
  };

  // ラウンド リセット
  useEffect(() => {
    if (goalTimeoutRef.current !== null) {
      window.clearTimeout(goalTimeoutRef.current);
      goalTimeoutRef.current = null;
    }

    const s = stateRef.current;
    const course = getCourseById(courseLengthIdRef.current);

    s.scrollDistance = 0;
    s.score = 0;
    s.speed = 0;
    s.playerXRatio = 0.5;
    s.targetXRatio = 0.5;
    s.activeBranch = null;
    s.tiltAngle = 0;
    s.invincibleTimer = 0;
    s.slowTimer = 0;
    s.boostTimer = 0;
    s.lastBoostWorldY = -9999;
    s.signalForcedHoldTimer = 0;
    s.entities = [];
    s.particles = [];
    s.floatingTexts = [];
    s.segments = [];
    s.signals = [];
    s.segmentCursorY = -400;
    s.segmentStepIndex = 0;
    s.lastForkSplitY = 0;
    s.goalTriggered = false;
    // 複数の 経由地点と 最後のゴール地点を スピードに合わせた距離で 配置し、どのスピードでも設定時間通りに遊べるようにする！
    if (course.goalDistancePx !== null) {
      const destCount = Math.max(1, routeRef.current.length - 1);
      const speedMul = getGameSpeedById(gameSpeedIdRef.current).multiplier;
      const legPx = Math.round(course.goalDistancePx * speedMul);
      s.stopWorldYs = Array.from({ length: destCount }, (_, i) => legPx * (i + 1));
      s.goalWorldY = s.stopWorldYs[s.stopWorldYs.length - 1];
    } else {
      s.stopWorldYs = [];
      s.goalWorldY = null;
    }
    s.crossedStopFlags = s.stopWorldYs.map(() => false);
    s.reachedStops = 0;
    s.activePointerId = null;
    s.isPointerHeld = false;
    s.idleSeconds = 0;
    s.hintVisible = true;
    s.lastGoalKey = '';
    s.lastSignalKey = '';
    s.lastForkHintKey = '';
    s.lastSafeLane = 1;
    s.nextSpawnWorldY = 700;

    ensureTrackSegments();

    // スタート直後の 1しゃせん区間には 障害物を 置かず、りんごを まっすぐ並べる
    [250, 410, 560].forEach((wy) => {
      s.entities.push({
        id: s.entityIdSeq++,
        lane: 1,
        xRatio: 0.5,
        worldY: wy,
        branch: null,
        type: 'item',
        kind: 'apple',
        size: 54,
        seed: Math.random() * 10,
      });
    });

    s.sideProps = createInitialSideProps(0, s.height);
    s.nextSidePropWorldY = s.height + 360;

    callbacksRef.current.onGoalDistanceChange(buildGoalHudInfo());
    callbacksRef.current.onSignalChange(null);
    callbacksRef.current.onForkHintChange(null);
    callbacksRef.current.onTouchStateChange(false, true);
  }, [roundKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const s = stateRef.current;
      s.width = w;
      s.height = h;
      if (s.sideProps.length === 0) {
        s.sideProps = createInitialSideProps(s.scrollDistance, h);
        s.nextSidePropWorldY = s.scrollDistance + h + 360;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const handleKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') s.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        s.keys.up = true;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') s.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        s.keys.up = false;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let rafId = 0;
    let lastTs = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count: number, star = false) => {
      const s = stateRef.current;
      s.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: star ? 32 : 22,
        life: 0.36,
        maxLife: 0.36,
        color,
        shape: 'ring',
      });
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 75 + Math.random() * 145;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 30,
          size: star ? 8 + Math.random() * 5 : 5 + Math.random() * 4,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color: i % 2 === 0 ? color : '#fff8d1',
          shape: star || i % 3 === 0 ? 'star' : 'circle',
        });
      }
    };

    const spawnRowAt = (worldY: number, geo: RoadGeometry) => {
      const s = stateRef.current;
      if (s.goalTriggered) return;

      // 経由地点・ゴール地点の すぐ手前〜奥には 障害物・りんごを 置かない
      const nearAnyStop = s.stopWorldYs.some(
        (sy, i) =>
          worldY > sy - 140 &&
          (i === s.stopWorldYs.length - 1 ? true : worldY < sy + 320)
      );
      if (nearAnyStop) return;

      // 停止線の まわりには 障害物を 置かずに スッキリ 止まれるようにする
      const nearSignal = s.signals.some(
        (sig) => Math.abs(worldY - sig.stopLineWorldY) < 210
      );
      if (nearSignal) return;

      // 分かれ道の入口看板・真ん中・左右の目的地絵（上矢印含む）の上には アイテム・障害物・ダッシュを 置かない
      if (isBlockedByFork(worldY, s.segments, 44)) return;

      const cpYs = s.stopWorldYs.slice(0, -1);
      const sample = getRoadSampleAtWorldY(s.segments, worldY, geo, s.goalWorldY, cpYs);
      const density = getObstacleDensityById(obstacleDensityRef.current);

      // 1しゃせん区間（スタート直後 / ゴール直前）は 安全に りんごを まんなかに 置く
      if (sample.laneBlend < 0.6) {
        const isGolden = Math.random() < 0.14;
        s.entities.push({
          id: s.entityIdSeq++,
          lane: 1,
          xRatio: 0.5,
          worldY,
          branch: null,
          type: 'item',
          kind: isGolden ? 'goldenApple' : 'apple',
          size: isGolden ? 60 : 54,
          seed: Math.random() * 10,
        });
        return;
      }

      if (sample.forkLeftCenterX !== undefined && sample.forkIslandAmount >= 0.9) {
        // 分かれ道：両方のルートに りんごと ときどき ごほうび きんのりんご！
        // （すでに片方を選び終わった後は、行かなかった側にもうりんごを置かない）
        const goldenSide: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
        const branches: ('left' | 'right')[] = sample.forkChosenBranch
          ? [sample.forkChosenBranch]
          : ['left', 'right'];
        branches.forEach((branch) => {
          const isGold = branch === goldenSide && Math.random() < 0.28;
          s.entities.push({
            id: s.entityIdSeq++,
            lane: 1,
            xRatio: 0.5 + (Math.random() - 0.5) * 0.2,
            worldY,
            branch,
            type: 'item',
            kind: isGold ? 'goldenApple' : 'apple',
            size: isGold ? 58 : 52,
            seed: Math.random() * 10,
          });
        });
        return;
      }

      if (sample.forkAmount > 0.08) {
        // 分かれ道の つなぎめは あんぜんのため 置かない
        return;
      }

      // 通常道路・曲がり道：まず あんぜんな りんごレーンを 1つ 決める
      const candidates = [0, 1, 2];
      const preferred = candidates.filter((l) => Math.abs(l - s.lastSafeLane) <= 1);
      const appleLane = preferred[Math.floor(Math.random() * preferred.length)];
      s.lastSafeLane = appleLane;

      const isGolden = Math.random() < 0.12;
      s.entities.push({
        id: s.entityIdSeq++,
        lane: appleLane,
        xRatio: (appleLane + 0.5) / 3,
        worldY,
        branch: null,
        type: 'item',
        kind: isGolden ? 'goldenApple' : 'apple',
        size: isGolden ? 62 : 56,
        seed: Math.random() * 10,
      });

      // 障害物（えらんだ「おおさ」に 合わせて 出す！）
      let obstacleLane = -1;
      if (density.spawnChance > 0 && Math.random() < density.spawnChance) {
        const obsWorldY = worldY + (Math.random() - 0.5) * 24;
        if (!isBlockedByFork(obsWorldY, s.segments, 36)) {
          const otherLanes = candidates.filter((l) => l !== appleLane);
          const chosenLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
          obstacleLane = chosenLane;
          const isRock = Math.random() < 0.36;
          s.entities.push({
            id: s.entityIdSeq++,
            lane: chosenLane,
            xRatio: (chosenLane + 0.5) / 3,
            worldY: obsWorldY,
            branch: null,
            type: 'obstacle',
            kind: isRock ? 'rock' : 'cone',
            size: isRock ? 66 : 58,
            seed: Math.random() * 10,
            spin: 0,
            vx: 0,
            vy: 0,
          });
        }
      }

      // かそくたいる（ふむと 2びょう 2ばいすぴーど！障害物と かぶらない レーンに おく）
      if (worldY - s.lastBoostWorldY >= 920 && Math.random() < 0.28) {
        const boostCandidates = candidates.filter((l) => l !== obstacleLane);
        const boostLane = boostCandidates[Math.floor(Math.random() * boostCandidates.length)];
        const boostWorldY = worldY + (boostLane === appleLane ? 92 : 0);
        if (!isBlockedByFork(boostWorldY, s.segments, 55)) {
          s.lastBoostWorldY = worldY;
          s.entities.push({
            id: s.entityIdSeq++,
            lane: boostLane,
            xRatio: (boostLane + 0.5) / 3,
            worldY: boostWorldY,
            branch: null,
            type: 'boost',
            kind: 'boostPad',
            size: 88,
            seed: Math.random() * 10,
          });
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const s = stateRef.current;
      const currentMode = modeRef.current;
      const vehicle = getVehicleById(vehicleIdRef.current);
      const geo: RoadGeometry = computeRoadGeometry(s.width, s.height, vehicle);

      s.time += dt;
      ensureTrackSegments();

      if (currentMode === 'title') {
        // たいとるがめんは おだやかな まっすぐ道路で おさんぽ
        const idleCruise = 95;
        s.scrollDistance += idleCruise * dt;
        while (s.nextSidePropWorldY < s.scrollDistance + s.height + 360) {
          s.sideProps.push(...createSidePropRow(s.nextSidePropWorldY, s.time));
          s.nextSidePropWorldY += 108;
        }
        s.sideProps = s.sideProps.filter((p) => p.worldY > s.scrollDistance - 260);
        s.playerXRatio = 0.5 + Math.sin(s.time * 0.9) * 0.08;
        s.tiltAngle = Math.cos(s.time * 0.9) * 0.05;
      } else if (currentMode === 'playing') {
        const autoDrive = autoDriveEnabledRef.current;
        const keyAccel = s.keys.up || s.keys.left || s.keys.right;
        const playerHoldingAccel = s.isPointerHeld || keyAccel;

        if (s.signalForcedHoldTimer > 0) {
          s.signalForcedHoldTimer = Math.max(0, s.signalForcedHoldTimer - dt);
        }

        if (s.boostTimer > 0) {
          s.boostTimer = Math.max(0, s.boostTimer - dt);
        }

        // じどうではしる が オンのときは、あかしんごう の ていしせん てまえで やさしく とまって あおを まつ
        const evDrive = APP_DATA.roadEvents;
        const activeSigForDrive = autoDrive
          ? s.signals.find((sig) => !sig.resolved)
          : undefined;
        let autoBrakeForSignal = false;
        if (autoDrive && activeSigForDrive) {
          const distToStop = activeSigForDrive.stopLineWorldY - s.scrollDistance;
          const brakeDist = (s.speed * s.speed) / (2 * APP_DATA.road.decelRate) + 40;
          const stopTriggerDist = Math.max(evDrive.stopZoneMaxPx * 0.72, brakeDist);
          if (
            activeSigForDrive.phase === 'stopped_good' ||
            activeSigForDrive.phase === 'passed_red'
          ) {
            autoBrakeForSignal = true;
          } else if (
            activeSigForDrive.phase === 'red' &&
            distToStop >= evDrive.stopZoneMinPx &&
            distToStop <= stopTriggerDist
          ) {
            autoBrakeForSignal = true;
          }
        }

        const isBoosting =
          s.boostTimer > 0 &&
          !autoBrakeForSignal &&
          !s.goalTriggered &&
          s.signalForcedHoldTimer <= 0;
        const accelerating =
          (playerHoldingAccel || autoDrive || isBoosting) &&
          !autoBrakeForSignal &&
          !s.goalTriggered &&
          s.signalForcedHoldTimer <= 0;

        const gameSpeed = getGameSpeedById(gameSpeedIdRef.current);
        const speedMul = gameSpeed.multiplier;
        const baseMaxSpeed =
          APP_DATA.road.baseScrollSpeed *
          vehicle.speedMultiplier *
          speedMul *
          (s.slowTimer > 0 ? 0.44 : 1.0);
        const maxSpeed = isBoosting
          ? baseMaxSpeed * APP_DATA.roadEvents.boostSpeedMultiplier
          : baseMaxSpeed;

        if (isBoosting) {
          // 踏んだしゅんかんから 2倍スピードで 疾走！
          s.speed = maxSpeed;
          s.idleSeconds = 0;
        } else if (accelerating) {
          s.speed = Math.min(
            maxSpeed,
            s.speed + APP_DATA.road.accelRate * Math.max(0.75, speedMul) * dt
          );
          s.idleSeconds = 0;
          if (s.hintVisible) {
            s.hintVisible = false;
            callbacksRef.current.onTouchStateChange(true, false);
          }
        } else {
          s.speed = Math.max(0, s.speed - APP_DATA.road.decelRate * dt);
          if (!s.isPointerHeld && !s.goalTriggered) {
            s.idleSeconds += dt;
            if (s.idleSeconds > 2.2 && !s.hintVisible) {
              s.hintVisible = true;
              callbacksRef.current.onTouchStateChange(false, true);
            }
          }
        }

        // きーぼーど さゆう
        if (s.keys.left) {
          s.targetXRatio -= dt * 0.95 * vehicle.steerMultiplier;
        }
        if (s.keys.right) {
          s.targetXRatio += dt * 0.95 * vehicle.steerMultiplier;
        }

        // 分かれ道の せんたく確定・まわりみち判定・滑らかな 枝わかれ アニメーション
        for (let fi = 0; fi < s.segments.length; fi++) {
          const seg = s.segments[fi];
          if (seg.kind !== 'fork') continue;
          const splitWorldY = seg.startY + (seg.endY - seg.startY) * 0.24;
          if (seg.chosenBranch === null && s.scrollDistance >= splitWorldY) {
            const forkNow = getForkBranchState(seg, s.scrollDistance, geo);
            const carAbsX = geo.width / 2 + (s.playerXRatio - 0.5) * geo.roadWidth;
            const picked: 'left' | 'right' = carAbsX < geo.width / 2 ? 'left' : 'right';
            seg.chosenBranch = picked;
            s.activeBranch = picked;

            // 選んだ道の 座標系へ 0pxズレで ぴったり 切り替え！
            const branchCx = picked === 'left' ? forkNow.leftCenterX : forkNow.rightCenterX;
            const shiftRatio = (branchCx - geo.width / 2) / geo.roadWidth;
            s.playerXRatio -= shiftRatio;
            s.targetXRatio -= shiftRatio;
            s.vehicleStartRatio -= shiftRatio;

            if (!seg.detourResolved && s.goalWorldY !== null && seg.correctSide) {
              seg.detourResolved = true;
              const carXNow = branchCx + (s.playerXRatio - 0.5) * geo.roadWidth;
              if (picked === seg.correctSide) {
                soundManager.playSignalGoodStop();
                spawnBurst(carXNow, geo.vehicleY - 30, '#ffd84a', 14, true);
                s.floatingTexts.push({
                  x: carXNow,
                  y: geo.vehicleY - geo.vehicleH * 0.7,
                  text: APP_DATA.text.correctForkWord,
                  life: 1.25,
                  maxLife: 1.25,
                  color: '#b8ff9e',
                });
              } else {
                // 反対の道へ すすんだら まわりみち！（スピードに応じた距離ぶん残りの地点を延ばし、先の道を再生成）
                const extra = Math.round(APP_DATA.roadEvents.detourDistancePx * speedMul);
                for (let si = s.reachedStops; si < s.stopWorldYs.length; si++) {
                  s.stopWorldYs[si] += extra;
                }
                if (s.stopWorldYs.length > 0) {
                  s.goalWorldY = s.stopWorldYs[s.stopWorldYs.length - 1];
                }
                const keepEnd = seg.endY + Math.max(150, Math.round(300 * speedMul));
                s.segments = s.segments.filter((other) => other.startY < keepEnd);
                s.signals = s.signals.filter((sig) => sig.stopLineWorldY <= keepEnd);
                const lastKept = s.segments[s.segments.length - 1];
                if (lastKept) {
                  s.segmentCursorY = lastKept.endY;
                }
                const entityCutY = lastKept ? lastKept.endY : keepEnd;
                ensureTrackSegments();
                pruneFutureEntities(entityCutY);

                const hudInfo = buildGoalHudInfo();
                if (hudInfo) {
                  s.lastGoalKey = `${hudInfo.meters}:${Math.round(hudInfo.progress * 50)}:${hudInfo.reachedCount}`;
                  callbacksRef.current.onGoalDistanceChange(hudInfo);
                }

                soundManager.playBump();
                spawnBurst(carXNow, geo.vehicleY - 24, '#ffd97a', 10, false);
                s.floatingTexts.push({
                  x: carXNow,
                  y: geo.vehicleY - geo.vehicleH * 0.7,
                  text: APP_DATA.text.detourWord,
                  life: 1.45,
                  maxLife: 1.45,
                  color: '#ffd97a',
                });
              }
            }
          }
          if (seg.chosenBranch !== null && (seg.branchVisualT ?? 0) < 1) {
            seg.branchVisualT = Math.min(1, (seg.branchVisualT ?? 0) + dt * 1.45);
          }
        }

        // 現在の道路状態（まがりみち・わかれみち・1しゃせん）を取得
        const activeCpYs = s.stopWorldYs.slice(0, -1);
        const currentSample = getRoadSampleAtWorldY(
          s.segments,
          s.scrollDistance,
          geo,
          s.goalWorldY,
          activeCpYs
        );
        const carHalfPx = geo.vehicleW * 0.48;
        const shoulderPad = 10;

        if (currentSample.forkLeftCenterX !== undefined && currentSample.forkIslandAmount > 0.02) {
          // 枝わかれ後は 選んだ道（centerX, outerHalfWidth）の中に ぴったり 収める
          const maxOffsetPx = Math.max(10, currentSample.outerHalfWidth - carHalfPx - shoulderPad);
          const minRatio = 0.5 - maxOffsetPx / geo.roadWidth;
          const maxRatio = 0.5 + maxOffsetPx / geo.roadWidth;
          s.targetXRatio = Math.max(minRatio, Math.min(maxRatio, s.targetXRatio));
        } else {
          if (currentSample.forkAmount < 0.05) {
            s.activeBranch = null;
          } else {
            s.activeBranch = s.targetXRatio < 0.5 ? 'left' : 'right';
          }
          const outerHalf = currentSample.outerHalfWidth;
          const maxOffsetPx = Math.max(12, outerHalf - carHalfPx - shoulderPad);
          const minRatio = 0.5 - maxOffsetPx / geo.roadWidth;
          const maxRatio = 0.5 + maxOffsetPx / geo.roadWidth;
          s.targetXRatio = Math.max(minRatio, Math.min(maxRatio, s.targetXRatio));
        }

        const prevX = s.playerXRatio;
        const followRate = Math.min(1, dt * 16 * vehicle.steerMultiplier);
        s.playerXRatio += (s.targetXRatio - s.playerXRatio) * followRate;
        const vxRatio = (s.playerXRatio - prevX) / dt;
        const curveTilt = currentSample.slope * 0.55;
        const targetTilt = Math.max(-0.3, Math.min(0.3, vxRatio * 0.14 + curveTilt));
        s.tiltAngle += (targetTilt - s.tiltAngle) * Math.min(1, dt * 14);

        const moveDist = s.speed * dt;
        s.scrollDistance += moveDist;

        // エンジンおん こうしん
        soundManager.updateEngine(
          s.speed / (APP_DATA.road.baseScrollSpeed * vehicle.speedMultiplier * speedMul),
          vehicle.engineBaseHz,
          accelerating && s.speed > 10
        );

        // ========== しんごう（ていしせん・かうんとだうん）==========
        let hudSignal: SignalHudInfo | null = null;
        const activeSig = s.signals.find((sig) => !sig.resolved);

        if (activeSig) {
          const distPx = activeSig.stopLineWorldY - s.scrollDistance;
          const ev = APP_DATA.roadEvents;
          const sigWarnDist = ev.signalWarningDistPx * speedMul;
          const sigRedDist = ev.signalRedDistPx * speedMul;

          if (activeSig.phase === 'yellow' || activeSig.phase === 'red') {
            if (distPx <= sigRedDist && activeSig.phase === 'yellow') {
              activeSig.phase = 'red';
            }

            // とまった 判定（あか or きいろで 停止線てまえで やさしく とまれた！）
            if (
              (activeSig.phase === 'red' || activeSig.phase === 'yellow') &&
              distPx >= ev.stopZoneMinPx &&
              distPx <= ev.stopZoneMaxPx &&
              s.speed < 48 &&
              (!playerHoldingAccel || autoBrakeForSignal)
            ) {
              activeSig.phase = 'stopped_good';
              activeSig.waitTimer = ev.stopWaitSeconds;
              if (!activeSig.bonusGiven) {
                activeSig.bonusGiven = true;
                s.score += ev.stopBonusApples;
                callbacksRef.current.onScoreChange(s.score, true);
                soundManager.playSignalGoodStop();
                const carX = currentSample.centerX + (s.playerXRatio - 0.5) * geo.roadWidth;
                spawnBurst(carX, geo.vehicleY - 30, '#ffd84a', 14, true);
                s.floatingTexts.push({
                  x: carX,
                  y: geo.vehicleY - geo.vehicleH * 0.65,
                  text: `+${ev.stopBonusApples}`,
                  life: 1.0,
                  maxLife: 1.0,
                  color: '#ffe86b',
                });
              }
            } else if (distPx < ev.stopZoneMinPx) {
              // 通りすぎて しまった場合：やさしく おしえて いったん 止める
              activeSig.phase = 'passed_red';
              activeSig.waitTimer = 1.25;
              s.signalForcedHoldTimer = 1.2;
              s.speed *= 0.25;
              soundManager.playBump();
            }
          } else if (activeSig.phase === 'stopped_good' || activeSig.phase === 'passed_red') {
            activeSig.waitTimer -= dt;
            if (activeSig.waitTimer <= 0) {
              activeSig.phase = 'green';
              activeSig.greenTimer = ev.greenBannerSeconds;
              soundManager.playSignalGreen();
            }
          } else if (activeSig.phase === 'green') {
            activeSig.greenTimer -= dt;
            if (activeSig.greenTimer <= 0 && distPx < 40) {
              activeSig.resolved = true;
            }
          }

          if (!activeSig.resolved && distPx <= sigWarnDist) {
            const clampedDist = Math.max(0, distPx);
            const meters = Math.ceil(clampedDist / (ev.pixelsPerMeter * speedMul));
            const progress = Math.max(
              0,
              Math.min(1, 1 - clampedDist / sigWarnDist)
            );
            hudSignal = {
              phase: activeSig.phase,
              meters,
              progress,
            };
          }
        }

        const sigKey = hudSignal
          ? `${hudSignal.phase}:${hudSignal.meters}:${Math.round(hudSignal.progress * 25)}`
          : 'none';
        if (sigKey !== s.lastSignalKey) {
          s.lastSignalKey = sigKey;
          callbacksRef.current.onSignalChange(hudSignal);
        }

        // ========== 分かれ道 事前案内（スピードにかかわらず 約3秒前に みぎ/ひだり やじるし！）==========
        let hudForkHint: ForkHintHudInfo | null = null;
        if (s.goalWorldY !== null && !s.goalTriggered) {
          const forkHintLeadPx = 1350 * speedMul;
          const upcomingFork = s.segments.find((seg) => {
            if (seg.kind !== 'fork' || !seg.correctSide || seg.chosenBranch != null) return false;
            const splitWorldY = seg.startY + (seg.endY - seg.startY) * 0.24;
            const distToSplit = splitWorldY - s.scrollDistance;
            return distToSplit > -40 && distToSplit <= forkHintLeadPx;
          });
          if (upcomingFork && upcomingFork.correctSide) {
            const locId =
              upcomingFork.correctSide === 'left'
                ? upcomingFork.leftLocationId
                : upcomingFork.rightLocationId;
            if (locId) {
              hudForkHint = {
                side: upcomingFork.correctSide,
                locationId: locId,
              };
            }
          }
        }
        const forkHintKey = hudForkHint ? `${hudForkHint.side}:${hudForkHint.locationId}` : 'none';
        if (forkHintKey !== s.lastForkHintKey) {
          s.lastForkHintKey = forkHintKey;
          callbacksRef.current.onForkHintChange(hudForkHint);
        }

        // きょりベースの 経由地点・ゴール 判定（各ゴール地点の建物とテープが 画面外から 近づいてくる！）
        if (s.goalWorldY !== null && !s.goalTriggered) {
          const hudInfo = buildGoalHudInfo();
          if (hudInfo) {
            const goalKey = `${Math.round(hudInfo.progress * 200)}:${hudInfo.reachedCount}`;
            if (goalKey !== s.lastGoalKey) {
              s.lastGoalKey = goalKey;
              callbacksRef.current.onGoalDistanceChange(hudInfo);
            }
          }

          const rt = routeRef.current;
          while (
            s.reachedStops < s.stopWorldYs.length &&
            s.scrollDistance >= s.stopWorldYs[s.reachedStops]
          ) {
            const stopIdx = s.reachedStops;
            s.crossedStopFlags[stopIdx] = true;
            s.reachedStops = stopIdx + 1;
            const reachedLocId = rt[stopIdx + 1] ?? rt[rt.length - 1];
            const carX = currentSample.centerX + (s.playerXRatio - 0.5) * geo.roadWidth;

            if (stopIdx < s.stopWorldYs.length - 1) {
              // 途中の ゴール！止まらずに そのまま 次の目的地へ しゅっぱつ！
              const nextLocId = rt[stopIdx + 2] ?? null;
              soundManager.playGoal();
              spawnBurst(carX, geo.vehicleY - 34, '#ffd84a', 14, true);
              spawnBurst(carX - 36, geo.vehicleY - 12, '#6be07d', 8, true);
              spawnBurst(carX + 36, geo.vehicleY - 12, '#ff7864', 8, true);
              s.floatingTexts.push({
                x: carX,
                y: geo.vehicleY - geo.vehicleH * 0.72,
                text: `${getLocationById(reachedLocId).label}${APP_DATA.text.arrivedSuffix}`,
                life: 1.5,
                maxLife: 1.5,
                color: '#fff28a',
              });
              callbacksRef.current.onCheckpointReached(
                stopIdx + 1,
                reachedLocId,
                nextLocId,
                s.stopWorldYs.length
              );
              const updatedInfo = buildGoalHudInfo();
              if (updatedInfo) {
                s.lastGoalKey = `${Math.round(updatedInfo.progress * 200)}:${updatedInfo.reachedCount}`;
                callbacksRef.current.onGoalDistanceChange(updatedInfo);
              }
            } else {
              // さいごの ゴール！
              s.goalTriggered = true;
              soundManager.stopEngine();
              soundManager.playGoal();
              callbacksRef.current.onSignalChange(null);
              callbacksRef.current.onForkHintChange(null);
              const finalInfo = buildGoalHudInfo();
              if (finalInfo) {
                callbacksRef.current.onGoalDistanceChange({
                  ...finalInfo,
                  meters: 0,
                  progress: 1,
                  reachedCount: s.stopWorldYs.length,
                });
              }
              spawnBurst(carX, geo.vehicleY - 36, '#ffd84a', 18, true);
              spawnBurst(carX - 42, geo.vehicleY - 12, '#ff7864', 10, true);
              spawnBurst(carX + 42, geo.vehicleY - 12, '#6be07d', 10, true);
              goalTimeoutRef.current = window.setTimeout(() => {
                goalTimeoutRef.current = null;
                callbacksRef.current.onGoalReached(stateRef.current.score);
              }, 920);
              break;
            }
          }
        }

        if (s.invincibleTimer > 0) s.invincibleTimer = Math.max(0, s.invincibleTimer - dt);
        if (s.slowTimer > 0) s.slowTimer = Math.max(0, s.slowTimer - dt);

        // どうろ わきの き・おはな スポーン
        while (s.nextSidePropWorldY < s.scrollDistance + s.height + 420) {
          s.sideProps.push(...createSidePropRow(s.nextSidePropWorldY, s.time));
          s.nextSidePropWorldY += 108;
        }
        s.sideProps = s.sideProps.filter((p) => p.worldY > s.scrollDistance - 260);

        // りんご・しょうがいぶつ スポーン
        while (s.nextSpawnWorldY < s.scrollDistance + s.height + 340) {
          spawnRowAt(s.nextSpawnWorldY, geo);
          const spacing =
            APP_DATA.road.spawnMinSpacing +
            Math.random() * (APP_DATA.road.spawnMaxSpacing - APP_DATA.road.spawnMinSpacing);
          s.nextSpawnWorldY += spacing;
        }

        // あたりはんてい（くるまの 実際のスクリーン座標で 判定するから 曲がり道でも ぴったり！）
        const playerPxX =
          currentSample.centerX + (s.playerXRatio - 0.5) * geo.roadWidth;
        const playerPxY = geo.vehicleY;
        const hitW = geo.vehicleW * 0.44;
        const hitH = geo.vehicleH * 0.42;

        // かそくちゅうは 豪快な ひばな・ほのおの しっぽ を どんどん だす！
        if (isBoosting) {
          for (let bi = 0; bi < 3; bi++) {
            s.particles.push({
              x: playerPxX + (Math.random() - 0.5) * geo.vehicleW * 0.72,
              y: playerPxY + geo.vehicleH * 0.42,
              vx: (Math.random() - 0.5) * 140,
              vy: 280 + Math.random() * 240,
              size: 6 + Math.random() * 6,
              life: 0.24 + Math.random() * 0.14,
              maxLife: 0.38,
              color: bi === 0 ? '#3ee6ff' : bi === 1 ? '#ffe44d' : '#ff7b3b',
              shape: bi === 2 ? 'star' : 'circle',
            });
          }
        }

        s.entities.forEach((ent) => {
          if (ent.bumped) {
            ent.worldY += (ent.vy ?? 0) * dt;
            if (ent.vx) ent.xRatio += (ent.vx * dt) / geo.roadWidth;
            if (ent.kind === 'cone') {
              ent.spin = (ent.spin ?? 0) + dt * 9;
            }
            return;
          }

          if (ent.collected) return;

          const { x: ex, y: ey } = getEntityScreenPos(
            ent,
            s.segments,
            s.scrollDistance,
            geo,
            s.goalWorldY,
            activeCpYs
          );
          const dx = Math.abs(ex - playerPxX);
          const dy = Math.abs(ey - playerPxY);

          if (ent.type === 'item') {
            const pickupRx = hitW + ent.size * 0.46 * vehicle.pickupBonus;
            const pickupRy = hitH + ent.size * 0.44 * vehicle.pickupBonus;
            if (dx < pickupRx && dy < pickupRy) {
              ent.collected = true;
              const isGolden = ent.kind === 'goldenApple';
              const pts = isGolden ? 3 : 1;
              s.score += pts;
              callbacksRef.current.onScoreChange(s.score, isGolden);
              if (isGolden) {
                soundManager.playGoldenApple();
                spawnBurst(ex, ey, '#ffd84a', 14, true);
                s.floatingTexts.push({
                  x: ex,
                  y: ey - 24,
                  text: '+3',
                  life: 0.9,
                  maxLife: 0.9,
                  color: '#ffe46b',
                });
              } else {
                soundManager.playApple();
                spawnBurst(ex, ey, '#ff7864', 10, false);
                s.floatingTexts.push({
                  x: ex,
                  y: ey - 20,
                  text: '+1',
                  life: 0.72,
                  maxLife: 0.72,
                  color: '#fff6b8',
                });
              }
            }
          } else if (ent.type === 'boost' && !s.goalTriggered) {
            const boostRx = hitW + geo.laneWidth * 0.34;
            const boostRy = hitH + ent.size * 0.42;
            if (dx < boostRx && dy < boostRy) {
              ent.collected = true;
              s.boostTimer = APP_DATA.roadEvents.boostDurationSeconds;
              s.slowTimer = 0;
              s.speed =
                APP_DATA.road.baseScrollSpeed *
                vehicle.speedMultiplier *
                speedMul *
                APP_DATA.roadEvents.boostSpeedMultiplier;
              soundManager.playBoost();
              spawnBurst(playerPxX, playerPxY, '#3ee6ff', 18, true);
              spawnBurst(playerPxX, playerPxY + 20, '#ffe44d', 12, true);
              s.floatingTexts.push({
                x: playerPxX,
                y: playerPxY - geo.vehicleH * 0.65,
                text: APP_DATA.text.boostWord,
                life: 0.85,
                maxLife: 0.85,
                color: '#7ef3ff',
              });
            }
          } else if (ent.type === 'obstacle' && s.invincibleTimer <= 0 && !s.goalTriggered) {
            const obsRx = hitW * 0.8 + ent.size * 0.28;
            const obsRy = hitH * 0.78 + ent.size * 0.24;
            if (dx < obsRx && dy < obsRy) {
              ent.bumped = true;
              s.invincibleTimer = 0.85;
              s.slowTimer = ent.kind === 'rock' ? 0.6 : 0.45;
              s.speed *= 0.45;
              const pushDir = ex >= playerPxX ? 1 : -1;
              ent.vx = pushDir * 190;
              ent.vy = 140;
              soundManager.playBump();
              spawnBurst(ex, ey, '#fff5d6', 8, false);
              s.floatingTexts.push({
                x: playerPxX,
                y: playerPxY - geo.vehicleH * 0.56,
                text: APP_DATA.text.bonkWord,
                life: 0.8,
                maxLife: 0.8,
                color: '#ffd97a',
              });
            }
          }
        });

        s.entities = s.entities.filter(
          (ent) => !ent.collected && ent.worldY > s.scrollDistance - 260
        );

        s.particles.forEach((p) => {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
        });
        s.particles = s.particles.filter((p) => p.life > 0);

        s.floatingTexts.forEach((ft) => {
          ft.life -= dt;
          ft.y -= 56 * dt;
        });
        s.floatingTexts = s.floatingTexts.filter((ft) => ft.life > 0);
      }

      // ========== 描画 ==========
      const isBoostingDraw = currentMode === 'playing' && s.boostTimer > 0;
      const shakePower = isBoostingDraw
        ? Math.min(1, s.boostTimer / 0.35) * 3.0
        : 0;
      ctx.save();
      if (shakePower > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shakePower * 2,
          (Math.random() - 0.5) * shakePower * 2
        );
      }

      const drawSegments = currentMode === 'title' ? [] : s.segments;
      const drawGoalY = currentMode === 'title' ? null : s.goalWorldY;
      const drawCpYs = currentMode === 'title' ? [] : s.stopWorldYs.slice(0, -1);
      drawGrassAndRoad(ctx, geo, drawSegments, s.scrollDistance, s.time, drawGoalY, drawCpYs);

      // わきの き・おはな
      s.sideProps.forEach((prop) => {
        drawSideProp(ctx, geo, drawSegments, s.scrollDistance, prop, s.time, drawGoalY, drawCpYs);
      });

      if (currentMode !== 'title') {
        const rt = routeRef.current;
        const startLocId = rt[0] ?? 'kindergarten';

        // スタート地点：左右どちらにも テーマに合った 建物・あそび場・駐車場などを配置！
        const startWorldY = 180;
        const startSy = worldYToScreenY(startWorldY, s.scrollDistance, geo);
        if (startSy > -260 && startSy < geo.height + 260) {
          const startSample = getRoadSampleAtWorldY(
            s.segments,
            startWorldY,
            geo,
            s.goalWorldY,
            drawCpYs
          );
          const roadLeftEdge = startSample.centerX - startSample.outerHalfWidth;
          const roadRightEdge = startSample.centerX + startSample.outerHalfWidth;
          drawLocationLandmark(
            ctx,
            startLocId,
            roadLeftEdge,
            'left',
            startSy,
            roadLeftEdge,
            'main',
            s.time
          );
          drawLocationLandmark(
            ctx,
            startLocId,
            roadRightEdge,
            'right',
            startSy,
            geo.width - roadRightEdge,
            'companion',
            s.time
          );
        }

        // 各もくてきち（経由地点 & さいごのゴール）：左右に テーマに合った 建物・風景を配置！
        s.stopWorldYs.forEach((stopY, stopIdx) => {
          const locId = rt[stopIdx + 1] ?? rt[rt.length - 1];
          const landmarkWorldY = stopY + 130;
          const landmarkSy = worldYToScreenY(landmarkWorldY, s.scrollDistance, geo);
          if (landmarkSy > -260 && landmarkSy < geo.height + 260) {
            const stopSample = getRoadSampleAtWorldY(
              s.segments,
              landmarkWorldY,
              geo,
              s.goalWorldY,
              drawCpYs
            );
            const roadLeftEdge = stopSample.centerX - stopSample.outerHalfWidth;
            const roadRightEdge = stopSample.centerX + stopSample.outerHalfWidth;
            drawLocationLandmark(
              ctx,
              locId,
              roadLeftEdge,
              'left',
              landmarkSy,
              roadLeftEdge,
              'companion',
              s.time
            );
            drawLocationLandmark(
              ctx,
              locId,
              roadRightEdge,
              'right',
              landmarkSy,
              geo.width - roadRightEdge,
              'main',
              s.time
            );
          }
        });

        // 分かれ道：路面の やじるし ＋ 左右それぞれの 道路上に 大胆に 表示する おおきな イラスト付き かんばん！
        s.segments.forEach((seg) => {
          if (seg.kind !== 'fork') return;
          const arrowWorldY = seg.startY + 46;
          const arrowSy = worldYToScreenY(arrowWorldY, s.scrollDistance, geo);
          if (arrowSy > -90 && arrowSy < geo.height + 90) {
            const sample = getRoadSampleAtWorldY(
              s.segments,
              arrowWorldY,
              geo,
              s.goalWorldY,
              drawCpYs
            );
            drawForkSign(ctx, sample.centerX, arrowSy);
          }

          if (seg.leftLocationId && seg.rightLocationId) {
            const signWorldY = seg.startY + (seg.endY - seg.startY) * 0.31;
            const signSy = worldYToScreenY(signWorldY, s.scrollDistance, geo);
            if (signSy > -180 && signSy < geo.height + 200) {
              const forkAtSign = getForkBranchState(seg, signWorldY, geo);
              const isUndecided = seg.chosenBranch == null;
              const centerGap = Math.abs(forkAtSign.rightCenterX - forkAtSign.leftCenterX);
              const leftMaxW = isUndecided
                ? Math.max(108, centerGap - 14)
                : Math.max(120, forkAtSign.leftHalfW * 2.1);
              const rightMaxW = isUndecided
                ? Math.max(108, centerGap - 14)
                : Math.max(120, forkAtSign.rightHalfW * 2.1);
              drawLocationForkSign(
                ctx,
                seg.leftLocationId,
                forkAtSign.leftCenterX,
                'left',
                signSy,
                forkAtSign.leftHalfW * 2,
                leftMaxW,
                isUndecided,
                s.time
              );
              drawLocationForkSign(
                ctx,
                seg.rightLocationId,
                forkAtSign.rightCenterX,
                'right',
                signSy,
                forkAtSign.rightHalfW * 2,
                rightMaxW,
                isUndecided,
                s.time
              );
            }
          }
        });

        // 停止線（ていしせん）
        s.signals.forEach((sig) => {
          const sy = worldYToScreenY(sig.stopLineWorldY, s.scrollDistance, geo);
          if (sy > -90 && sy < geo.height + 90) {
            const sample = getRoadSampleAtWorldY(
              s.segments,
              sig.stopLineWorldY,
              geo,
              s.goalWorldY,
              drawCpYs
            );
            drawStopLine(ctx, sample.centerX, sample.outerHalfWidth * 2, sy, sig.phase, s.time);
          }
        });

        // ごーるてーぷ（各もくてきちの 1しゃせん道路の幅にぴったり・通過したら消える！）
        s.stopWorldYs.forEach((stopY, stopIdx) => {
          if (s.crossedStopFlags[stopIdx]) return;
          const gy = worldYToScreenY(stopY, s.scrollDistance, geo);
          if (gy > -60 && gy < geo.height + 60) {
            const sample = getRoadSampleAtWorldY(
              s.segments,
              stopY,
              geo,
              s.goalWorldY,
              drawCpYs
            );
            drawGoalTape(ctx, sample.centerX, sample.outerHalfWidth * 2, gy);
          }
        });

        // かそくたいる（くるまの 下の 路面に ぴったり 表示）
        s.entities.forEach((ent) => {
          if (ent.type !== 'boost') return;
          const { x: ex, y: ey } = getEntityScreenPos(
            ent,
            s.segments,
            s.scrollDistance,
            geo,
            s.goalWorldY,
            drawCpYs
          );
          if (ey < -120 || ey > geo.height + 120) return;
          drawBoostPad(
            ctx,
            ex,
            ey,
            Math.max(54, geo.laneWidth * 0.78),
            ent.size,
            s.time,
            ent.seed
          );
        });

        // りんご & しょうがいぶつ
        s.entities.forEach((ent) => {
          if (ent.type === 'boost') return;
          const { x: ex, y: ey } = getEntityScreenPos(
            ent,
            s.segments,
            s.scrollDistance,
            geo,
            s.goalWorldY,
            drawCpYs
          );
          if (ey < -100 || ey > geo.height + 100) return;

          if (ent.type === 'item') {
            drawAppleOnCanvas(
              ctx,
              ex,
              ey,
              ent.size,
              ent.kind === 'goldenApple',
              s.time,
              ent.seed
            );
          } else if (ent.kind === 'cone') {
            const sway = Math.sin(s.time * 2.5 + ent.seed) * 0.04;
            drawConeObstacle(ctx, ex, ey, ent.size, sway, ent.spin ?? 0);
          } else {
            drawSleepingRock(ctx, ex, ey, ent.size, s.time, Boolean(ent.bumped), ent.seed);
          }
        });
      }

      // くるま 描画
      const carSample = getRoadSampleAtWorldY(
        drawSegments,
        s.scrollDistance,
        geo,
        drawGoalY,
        drawCpYs
      );
      const carX = carSample.centerX + (s.playerXRatio - 0.5) * geo.roadWidth;
      const idleBounce = s.speed < 20 ? Math.sin(s.time * 5.2) * 1.4 : 0;
      const speedRatio =
        s.speed /
        (APP_DATA.road.baseScrollSpeed *
          vehicle.speedMultiplier *
          getGameSpeedById(gameSpeedIdRef.current).multiplier);

      drawPlayerVehicle(
        ctx,
        carX,
        geo.vehicleY + idleBounce,
        geo.vehicleW,
        geo.vehicleH,
        vehicle,
        colorIdRef.current,
        s.tiltAngle,
        currentMode === 'title' ? 0.35 : speedRatio,
        s.invincibleTimer,
        s.time,
        currentMode === 'playing' ? s.boostTimer : 0
      );

      // しんごうき（くるまの 上に かさなるように 最後に 描画）
      if (currentMode !== 'title') {
        s.signals.forEach((sig) => {
          const gantryWorldY = sig.stopLineWorldY + 62;
          const sy = worldYToScreenY(gantryWorldY, s.scrollDistance, geo);
          if (sy > -120 && sy < geo.height + 120) {
            const sample = getRoadSampleAtWorldY(
              s.segments,
              gantryWorldY,
              geo,
              s.goalWorldY,
              drawCpYs
            );
            drawTrafficLightGantry(
              ctx,
              sample.centerX,
              sample.outerHalfWidth * 2,
              sy,
              sig.phase,
              s.time
            );
          }
        });
      }

      drawParticles(ctx, s.particles);
      ctx.restore();

      // 画面いっぱいの 疾走 すぴーどらいん（シェイクの外に 描いて 爽快感アップ！）
      if (isBoostingDraw) {
        drawBoostSpeedLines(
          ctx,
          geo,
          s.boostTimer,
          APP_DATA.roadEvents.boostDurationSeconds,
          s.time
        );
      }

      drawFloatingTexts(ctx, s.floatingTexts);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (goalTimeoutRef.current !== null) {
        window.clearTimeout(goalTimeoutRef.current);
        goalTimeoutRef.current = null;
      }
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      soundManager.stopEngine();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modeRef.current !== 'playing') return;
    soundManager.unlock();
    const s = stateRef.current;
    if (s.activePointerId !== null) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    s.activePointerId = e.pointerId;
    s.pointerStartX = e.clientX;
    s.vehicleStartRatio = s.playerXRatio;
    s.isPointerHeld = true;
    s.idleSeconds = 0;
    s.hintVisible = false;
    callbacksRef.current.onTouchStateChange(true, false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modeRef.current !== 'playing') return;
    const s = stateRef.current;
    if (s.activePointerId !== e.pointerId || !s.isPointerHeld) return;

    const vehicle = getVehicleById(vehicleIdRef.current);
    const geo = computeRoadGeometry(s.width, s.height, vehicle);
    const sensitivity = s.width < 520 ? 1.35 : 1.08;
    const dx = (e.clientX - s.pointerStartX) * sensitivity;
    s.targetXRatio = s.vehicleStartRatio + dx / geo.roadWidth;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (s.activePointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // noop
    }
    s.activePointerId = null;
    s.isPointerHeld = false;
    callbacksRef.current.onTouchStateChange(false, s.hintVisible);
  };

  return (
    <canvas
      ref={canvasRef}
      className="play-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
};
