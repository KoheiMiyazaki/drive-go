import React, { useEffect, useRef } from 'react';
import { soundManager } from '../audio';
import {
  computeRoadGeometry,
  drawAppleOnCanvas,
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
  drawStructureSign,
  drawTrafficLightGantry,
  getEntityScreenPos,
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
  getObstacleDensityById,
  getVehicleById,
  type ColorId,
  type CourseLengthId,
  type ObstacleDensityId,
  type VehicleId,
} from '../gameData';

export type GameMode = 'title' | 'playing' | 'paused' | 'result';

export interface SignalHudInfo {
  phase: SignalPhase;
  meters: number;
  /** 0 (遠い) 〜 1 (停止線ぴったり) */
  progress: number;
}

interface GameCanvasProps {
  mode: GameMode;
  vehicleId: VehicleId;
  colorId: ColorId;
  obstacleDensity: ObstacleDensityId;
  signalsEnabled: boolean;
  courseLengthId: CourseLengthId;
  roundKey: number;
  onScoreChange: (score: number, isGolden: boolean) => void;
  onTimeChange: (remainingSeconds: number | null) => void;
  onSignalChange: (info: SignalHudInfo | null) => void;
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
  courseLengthId,
  roundKey,
  onScoreChange,
  onTimeChange,
  onSignalChange,
  onTouchStateChange,
  onGoalReached,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const modeRef = useRef<GameMode>(mode);
  const vehicleIdRef = useRef<VehicleId>(vehicleId);
  const colorIdRef = useRef<ColorId>(colorId);
  const obstacleDensityRef = useRef<ObstacleDensityId>(obstacleDensity);
  const signalsEnabledRef = useRef<boolean>(signalsEnabled);
  const courseLengthIdRef = useRef<CourseLengthId>(courseLengthId);
  const callbacksRef = useRef({
    onScoreChange,
    onTimeChange,
    onSignalChange,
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
    courseLengthIdRef.current = courseLengthId;
  }, [courseLengthId]);

  useEffect(() => {
    callbacksRef.current = {
      onScoreChange,
      onTimeChange,
      onSignalChange,
      onTouchStateChange,
      onGoalReached,
    };
  }, [onScoreChange, onTimeChange, onSignalChange, onTouchStateChange, onGoalReached]);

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
    remainingTime: null as number | null,
    goalTriggered: false,
    goalWorldY: null as number | null,
    invincibleTimer: 0,
    slowTimer: 0,
    entityIdSeq: 1,
    signalIdSeq: 1,
    segments: [] as RoadSegment[],
    segmentCursorY: 0,
    segmentStepIndex: 0,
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
    lastReportedTime: -1,
    lastSignalKey: '',
    signalForcedHoldTimer: 0,
  });

  // まがりみち・わかれみち・しんごうの セグメントを さきまわりで つくる
  const ensureTrackSegments = () => {
    const s = stateRef.current;
    const horizonY = s.scrollDistance + 3800;

    while (s.segmentCursorY < horizonY) {
      const idx = s.segmentStepIndex++;
      // じゅんばんに たのしい へんか（まっすぐ → まがりみち → しんごう → わかれみち → まがりみち …）
      const pattern: ('straight' | 'curveLeft' | 'curveRight' | 'fork' | 'signal' | 'seaBridge' | 'overpass')[] =
        signalsEnabledRef.current
          ? ['seaBridge', 'signal', 'fork', 'overpass', 'curveRight', 'signal', 'fork', 'curveLeft']
          : ['seaBridge', 'fork', 'curveRight', 'overpass', 'curveLeft', 'fork'];
      const nextType = idx === 0 ? 'straight' : pattern[(idx - 1) % pattern.length];

      if (nextType === 'straight') {
        const len = 760;
        s.segments.push({
          kind: 'straight',
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + len,
          amplitude: 0,
        });
        s.segmentCursorY += len;
      } else if (nextType === 'seaBridge' || nextType === 'overpass') {
        const len = 1220;
        s.segments.push({
          kind: nextType,
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + len,
          amplitude: 0,
        });
        s.segmentCursorY += len;
        const restLen = 300;
        s.segments.push({
          kind: 'straight',
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + restLen,
          amplitude: 0,
        });
        s.segmentCursorY += restLen;
      } else if (nextType === 'curveLeft' || nextType === 'curveRight') {
        const len = 980;
        s.segments.push({
          kind: nextType as RoadSegmentKind,
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + len,
          amplitude: 145,
        });
        s.segmentCursorY += len;
        const restLen = 300;
        s.segments.push({
          kind: 'straight',
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + restLen,
          amplitude: 0,
        });
        s.segmentCursorY += restLen;
      } else if (nextType === 'fork') {
        const len = 1160;
        s.segments.push({
          kind: 'fork',
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + len,
          amplitude: 0,
        });
        s.segmentCursorY += len;
        const restLen = 320;
        s.segments.push({
          kind: 'straight',
          startY: s.segmentCursorY,
          endY: s.segmentCursorY + restLen,
          amplitude: 0,
        });
        s.segmentCursorY += restLen;
      } else if (nextType === 'signal') {
        const leadLen = 1180;
        const afterLen = 360;
        const stopY = s.segmentCursorY + leadLen;
        s.segments.push({
          kind: 'straight',
          startY: s.segmentCursorY,
          endY: stopY + afterLen,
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
        s.segmentCursorY += leadLen + afterLen;
      }
    }

    // とおりすぎた せぐめんと・しんごうを そうじ
    s.segments = s.segments.filter((seg) => seg.endY > s.scrollDistance - 520);
    s.signals = s.signals.filter((sig) => sig.stopLineWorldY > s.scrollDistance - 480);
  };

  // ラウンド リセット
  useEffect(() => {
    const s = stateRef.current;
    const course = getCourseById(courseLengthIdRef.current);
    const density = getObstacleDensityById(obstacleDensityRef.current);

    s.scrollDistance = 0;
    s.score = 0;
    s.speed = 0;
    s.playerXRatio = 0.5;
    s.targetXRatio = 0.5;
    s.activeBranch = null;
    s.tiltAngle = 0;
    s.invincibleTimer = 0;
    s.slowTimer = 0;
    s.signalForcedHoldTimer = 0;
    s.entities = [];
    s.particles = [];
    s.floatingTexts = [];
    s.segments = [];
    s.signals = [];
    s.segmentCursorY = -400;
    s.segmentStepIndex = 0;
    s.goalTriggered = false;
    s.goalWorldY = null;
    s.remainingTime = course.durationSeconds;
    s.activePointerId = null;
    s.isPointerHeld = false;
    s.idleSeconds = 0;
    s.hintVisible = true;
    s.lastReportedTime = -1;
    s.lastSignalKey = '';
    s.lastSafeLane = 1;
    s.nextSpawnWorldY = 580;

    ensureTrackSegments();

    // スタート画面・はじめに 画面上にある りんごと しょうがいぶつ
    const initialRows = [
      { wy: 170, appleLane: 1, obsLane: 2, obsKind: 'rock' as const },
      { wy: 310, appleLane: -1, obsLane: 0, obsKind: 'cone' as const },
      { wy: 450, appleLane: 1, obsLane: -1, obsKind: 'cone' as const },
      { wy: 590, appleLane: 0, obsLane: 2, obsKind: 'cone' as const },
    ];
    initialRows.forEach((row) => {
      if (row.appleLane >= 0) {
        s.entities.push({
          id: s.entityIdSeq++,
          lane: row.appleLane,
          xRatio: (row.appleLane + 0.5) / 3,
          worldY: row.wy,
          branch: null,
          type: 'item',
          kind: 'apple',
          size: 56,
          seed: Math.random() * 10,
        });
      }
      if (row.obsLane >= 0 && density.spawnChance > 0) {
        if (density.id === 'normal' || row.obsLane === 2) {
          s.entities.push({
            id: s.entityIdSeq++,
            lane: row.obsLane,
            xRatio: (row.obsLane + 0.5) / 3,
            worldY: row.wy,
            branch: null,
            type: 'obstacle',
            kind: row.obsKind,
            size: row.obsKind === 'cone' ? 58 : 66,
            seed: Math.random() * 10,
            spin: 0,
            vx: 0,
            vy: 0,
          });
        }
      }
    });
    s.nextSpawnWorldY = 760;

    s.sideProps = createInitialSideProps(0, s.height);
    s.nextSidePropWorldY = s.height + 360;

    callbacksRef.current.onTimeChange(s.remainingTime);
    callbacksRef.current.onSignalChange(null);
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

      // 停止線の まわりには 障害物を 置かずに スッキリ 止まれるようにする
      const nearSignal = s.signals.some(
        (sig) => Math.abs(worldY - sig.stopLineWorldY) < 210
      );
      if (nearSignal) return;

      const sample = getRoadSampleAtWorldY(s.segments, worldY, geo);
      const density = getObstacleDensityById(obstacleDensityRef.current);

      if (sample.forkIslandAmount > 0.32) {
        // 分かれ道：両方のルートに りんごと ときどき ごほうび きんのりんご！
        const goldenSide: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
        (['left', 'right'] as const).forEach((branch) => {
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
      if (density.spawnChance > 0 && Math.random() < density.spawnChance) {
        const otherLanes = candidates.filter((l) => l !== appleLane);
        const chosenLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
        const isRock = Math.random() < 0.36;
        s.entities.push({
          id: s.entityIdSeq++,
          lane: chosenLane,
          xRatio: (chosenLane + 0.5) / 3,
          worldY: worldY + (Math.random() - 0.5) * 24,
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
        const keyAccel = s.keys.up || s.keys.left || s.keys.right;
        const playerHoldingAccel = s.isPointerHeld || keyAccel;

        if (s.signalForcedHoldTimer > 0) {
          s.signalForcedHoldTimer = Math.max(0, s.signalForcedHoldTimer - dt);
        }

        const accelerating =
          playerHoldingAccel && !s.goalTriggered && s.signalForcedHoldTimer <= 0;

        const maxSpeed =
          APP_DATA.road.baseScrollSpeed *
          vehicle.speedMultiplier *
          (s.slowTimer > 0 ? 0.44 : 1.0);

        if (accelerating) {
          s.speed = Math.min(maxSpeed, s.speed + APP_DATA.road.accelRate * dt);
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

        // 現在の道路状態（まがりみち・わかれみち）を取得
        const currentSample = getRoadSampleAtWorldY(s.segments, s.scrollDistance, geo);
        const carHalfPx = geo.vehicleW * 0.48;
        const shoulderPad = 10;

        if (currentSample.islandHalfWidth > 2) {
          // 島が出ている間は 選んだ分岐道路内に ぴったり 収める
          if (s.activeBranch === null) {
            s.activeBranch = s.targetXRatio < 0.5 ? 'left' : 'right';
          }
          let minPx: number;
          let maxPx: number;
          if (s.activeBranch === 'left') {
            minPx = -(currentSample.outerHalfWidth - carHalfPx - shoulderPad);
            maxPx = -(currentSample.islandHalfWidth + carHalfPx + shoulderPad);
          } else {
            minPx = currentSample.islandHalfWidth + carHalfPx + shoulderPad;
            maxPx = currentSample.outerHalfWidth - carHalfPx - shoulderPad;
          }
          // もし幅がとても狭い場合は 中央に まとめる
          if (minPx > maxPx) {
            const mid = (minPx + maxPx) / 2;
            minPx = mid;
            maxPx = mid;
          }
          const minRatio = 0.5 + minPx / geo.roadWidth;
          const maxRatio = 0.5 + maxPx / geo.roadWidth;
          s.targetXRatio = Math.max(minRatio, Math.min(maxRatio, s.targetXRatio));
        } else {
          if (currentSample.forkAmount < 0.05) {
            s.activeBranch = null;
          } else if (currentSample.forkIslandAmount <= 0.02) {
            // 入口の 広い場所では 自由に 左右のルートを 選べる！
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
          s.speed / (APP_DATA.road.baseScrollSpeed * vehicle.speedMultiplier),
          vehicle.engineBaseHz,
          accelerating && s.speed > 10
        );

        // ========== しんごう（ていしせん・かうんとだうん）==========
        let hudSignal: SignalHudInfo | null = null;
        const activeSig = s.signals.find((sig) => !sig.resolved);

        if (activeSig) {
          const distPx = activeSig.stopLineWorldY - s.scrollDistance;
          const ev = APP_DATA.roadEvents;

          if (activeSig.phase === 'yellow' || activeSig.phase === 'red') {
            if (distPx <= ev.signalRedDistPx && activeSig.phase === 'yellow') {
              activeSig.phase = 'red';
            }

            // とまった 判定（あか or きいろで 停止線てまえで やさしく とまれた！）
            if (
              (activeSig.phase === 'red' || activeSig.phase === 'yellow') &&
              distPx >= ev.stopZoneMinPx &&
              distPx <= ev.stopZoneMaxPx &&
              s.speed < 48 &&
              !playerHoldingAccel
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

          if (!activeSig.resolved && distPx <= ev.signalWarningDistPx) {
            const clampedDist = Math.max(0, distPx);
            const meters = Math.ceil(clampedDist / ev.pixelsPerMeter);
            const progress = Math.max(
              0,
              Math.min(1, 1 - clampedDist / ev.signalWarningDistPx)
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

        // たいまー（みじかい / ふつう もーど）
        if (s.remainingTime !== null && !s.goalTriggered) {
          s.remainingTime = Math.max(0, s.remainingTime - dt);
          const ceilSec = Math.ceil(s.remainingTime);
          if (ceilSec !== s.lastReportedTime) {
            s.lastReportedTime = ceilSec;
            callbacksRef.current.onTimeChange(ceilSec);
          }
          if (s.remainingTime <= 0) {
            s.goalTriggered = true;
            s.goalWorldY = s.scrollDistance + 280;
            soundManager.stopEngine();
            soundManager.playGoal();
            callbacksRef.current.onSignalChange(null);
            setTimeout(() => {
              callbacksRef.current.onGoalReached(stateRef.current.score);
            }, 920);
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
            geo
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
      const drawSegments = currentMode === 'title' ? [] : s.segments;
      drawGrassAndRoad(ctx, geo, drawSegments, s.scrollDistance, s.time);

      // わきの き・おはな
      s.sideProps.forEach((prop) => {
        drawSideProp(ctx, geo, drawSegments, s.scrollDistance, prop, s.time);
      });

      if (currentMode !== 'title') {
        // 分かれ道・海の橋・高架道路まえの かんばん
        s.segments.forEach((seg) => {
          if (seg.kind === 'fork') {
            const signWorldY = seg.startY + 46;
            const sy = worldYToScreenY(signWorldY, s.scrollDistance, geo);
            if (sy > -90 && sy < geo.height + 90) {
              const sample = getRoadSampleAtWorldY(s.segments, signWorldY, geo);
              drawForkSign(ctx, sample.centerX, sy);
            }
          } else if (seg.kind === 'seaBridge') {
            const signWorldY = seg.startY + 18;
            const sy = worldYToScreenY(signWorldY, s.scrollDistance, geo);
            if (sy > -90 && sy < geo.height + 90) {
              drawStructureSign(ctx, geo.width / 2, sy, APP_DATA.text.bridgeSignLabel, 'sea');
            }
          } else if (seg.kind === 'overpass') {
            const signWorldY = seg.startY + 18;
            const sy = worldYToScreenY(signWorldY, s.scrollDistance, geo);
            if (sy > -90 && sy < geo.height + 90) {
              drawStructureSign(ctx, geo.width / 2, sy, APP_DATA.text.overpassSignLabel, 'sky');
            }
          }
        });

        // 停止線（ていしせん）
        s.signals.forEach((sig) => {
          const sy = worldYToScreenY(sig.stopLineWorldY, s.scrollDistance, geo);
          if (sy > -90 && sy < geo.height + 90) {
            const sample = getRoadSampleAtWorldY(s.segments, sig.stopLineWorldY, geo);
            drawStopLine(ctx, sample.centerX, geo.roadWidth, sy, sig.phase, s.time);
          }
        });

        // ごーるてーぷ
        if (s.goalWorldY !== null) {
          const gy = worldYToScreenY(s.goalWorldY, s.scrollDistance, geo);
          if (gy > -60 && gy < geo.height + 60) {
            const sample = getRoadSampleAtWorldY(s.segments, s.goalWorldY, geo);
            drawGoalTape(ctx, sample.centerX, geo.roadWidth, gy);
          }
        }

        // りんご & しょうがいぶつ
        s.entities.forEach((ent) => {
          const { x: ex, y: ey } = getEntityScreenPos(
            ent,
            s.segments,
            s.scrollDistance,
            geo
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
      const carSample = getRoadSampleAtWorldY(drawSegments, s.scrollDistance, geo);
      const carX = carSample.centerX + (s.playerXRatio - 0.5) * geo.roadWidth;
      const idleBounce = s.speed < 20 ? Math.sin(s.time * 5.2) * 1.4 : 0;
      const speedRatio =
        s.speed / (APP_DATA.road.baseScrollSpeed * vehicle.speedMultiplier);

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
        s.time
      );

      // しんごうき（くるまの 上に かさなるように 最後に 描画）
      if (currentMode !== 'title') {
        s.signals.forEach((sig) => {
          const gantryWorldY = sig.stopLineWorldY + 62;
          const sy = worldYToScreenY(gantryWorldY, s.scrollDistance, geo);
          if (sy > -120 && sy < geo.height + 120) {
            const sample = getRoadSampleAtWorldY(s.segments, gantryWorldY, geo);
            drawTrafficLightGantry(
              ctx,
              sample.centerX,
              geo.roadWidth,
              sy,
              sig.phase,
              s.time
            );
          }
        });
      }

      drawParticles(ctx, s.particles);
      drawFloatingTexts(ctx, s.floatingTexts);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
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
