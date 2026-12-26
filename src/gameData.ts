/**
 * 【データていぎファイル】
 * ゲーム内のすべての可変データ（くるま、いろ、7つのちてん、しょうがいぶつ、しんごう、こーす、メッセージ）を
 * ロジックから分離して一括管理しています。
 * ここを書き換えるだけで、べつのテーマや難易度にかんたんにカスタマイズできます。
 */

export type VehicleId = 'sedan' | 'bike' | 'bus' | 'sports';
export type ColorId = 'red' | 'blue' | 'yellow' | 'green';
export type CourseLengthId = 'short' | 'normal' | 'endless';
export type DestinationCount = 1 | 3 | 5;
export type GameSpeedId = 'slow' | 'normal' | 'fast';
export type ObstacleDensityId = 'normal' | 'few' | 'none';
export type ObstacleKind = 'cone' | 'rock';
export type ItemKind = 'apple' | 'goldenApple';
export type LocationId =
  | 'kindergarten'
  | 'mall'
  | 'station'
  | 'office'
  | 'supermarket'
  | 'airport'
  | 'restaurant';

export interface LocationConfig {
  id: LocationId;
  label: string;
  accentColor: string;
  roofColor: string;
  /* TODO: 画像差し替え用パス（本物の画像を使うときにここを指定） */
  imagePath: string | null;
}

export interface VehicleColorPalette {
  id: ColorId;
  label: string;
  body: string;
  bodyLight: string;
  bodyDark: string;
  roof: string;
  accent: string;
  helmet: string;
  swatchTop: string;
  swatchBottom: string;
  border: string;
}

export interface VehicleConfig {
  id: VehicleId;
  label: string;
  traitLabel: string;
  /** さいこうそくど（px/秒 のきじゅん倍率） */
  speedMultiplier: number;
  /** よこいどうの すばやさ倍率 */
  steerMultiplier: number;
  /** がめんじょうの ひろさ（道路幅に対する比率） */
  widthScale: number;
  /** アスペクト比（たかさ / よこはば） */
  aspectRatio: number;
  /** りんごを ひろいやすい きょりボーナス */
  pickupBonus: number;
  /** エンジンおんの きほんしゅうはすう (Hz) */
  engineBaseHz: number;
  /* TODO: 画像差し替え用パス（本物の画像を使うときにここを指定） */
  imagePath: string | null;
}

export interface CourseConfig {
  id: CourseLengthId;
  label: string;
  /** ゴール地点までの きょり (ワールドpx)。null は ずーっと あそべる むげんもーど */
  goalDistancePx: number | null;
  detailLabel: string;
}

export interface ObstacleDensityConfig {
  id: ObstacleDensityId;
  label: string;
  /** 各スポーン列で障害物が出る確率 (0..1) */
  spawnChance: number;
}

export interface SignalOptionConfig {
  enabled: boolean;
  label: string;
}

export interface AutoDriveOptionConfig {
  enabled: boolean;
  label: string;
}

export interface DestinationCountOptionConfig {
  count: DestinationCount;
  label: string;
}

export interface GameSpeedConfig {
  id: GameSpeedId;
  label: string;
  multiplier: number;
}

export interface ItemConfig {
  kind: ItemKind;
  label: string;
  points: number;
  spawnWeight: number;
  /* TODO: 画像差し替え用パス */
  imagePath: string | null;
}

export interface ObstacleConfig {
  kind: ObstacleKind;
  label: string;
  bumpSlowSeconds: number;
  spawnWeight: number;
  /* TODO: 画像差し替え用パス */
  imagePath: string | null;
}

export const APP_DATA = {
  appName: 'ドライブでゴー！',
  storageKey: 'ringo_drive_save_v1',

  /** スタート・ゴールで ランダムに えらばれる 7つの ちてん */
  locations: [
    {
      id: 'kindergarten',
      label: 'ようちえん',
      accentColor: '#ff9eb5',
      roofColor: '#ef6a56',
      imagePath: './src/assets/images/loc_kindergarten_1798252826070.jpg',
    },
    {
      id: 'mall',
      label: 'ショッピングモール',
      accentColor: '#f7b249',
      roofColor: '#5aa7d9',
      imagePath: './src/assets/images/loc_mall_1798252827072.jpg',
    },
    {
      id: 'station',
      label: 'えき',
      accentColor: '#6db577',
      roofColor: '#5a7085',
      imagePath: './src/assets/images/loc_station_1798252827866.jpg',
    },
    {
      id: 'office',
      label: 'かいしゃ',
      accentColor: '#6da6e3',
      roofColor: '#486d94',
      imagePath: './src/assets/images/loc_office_1798252827091.jpg',
    },
    {
      id: 'supermarket',
      label: 'スーパーマーケット',
      accentColor: '#68b863',
      roofColor: '#f08b36',
      imagePath: './src/assets/images/loc_supermarket_1798252827742.jpg',
    },
    {
      id: 'airport',
      label: 'くうこう',
      accentColor: '#5bc0eb',
      roofColor: '#7b9cb8',
      imagePath: './assets/aistudio/shared_image_c4750b11.jpg',
    },
    {
      id: 'restaurant',
      label: 'レストラン',
      accentColor: '#e86a52',
      roofColor: '#c94c38',
      imagePath: './src/assets/images/loc_restaurant_1798252828657.jpg',
    },
  ] as LocationConfig[],

  /** くるまの いろ 4しゅるい（あか・あお・きいろ・みどり） */
  colors: [
    {
      id: 'red',
      label: 'あか',
      body: '#ef5345',
      bodyLight: '#ff8a7a',
      bodyDark: '#be2f25',
      roof: '#f66858',
      accent: '#ffe07d',
      helmet: '#fff4d6',
      swatchTop: '#ff7d6b',
      swatchBottom: '#de3b2e',
      border: '#8c2218',
    },
    {
      id: 'blue',
      label: 'あお',
      body: '#4fa3f0',
      bodyLight: '#8dc9ff',
      bodyDark: '#266db0',
      roof: '#6ab7fb',
      accent: '#fff3a8',
      helmet: '#fff7e0',
      swatchTop: '#7cc2ff',
      swatchBottom: '#2b7ed0',
      border: '#1a4c80',
    },
    {
      id: 'yellow',
      label: 'きいろ',
      body: '#f7c93e',
      bodyLight: '#ffe885',
      bodyDark: '#c78c10',
      roof: '#ffda59',
      accent: '#ff8a66',
      helmet: '#fff8ec',
      swatchTop: '#ffe46e',
      swatchBottom: '#e3a519',
      border: '#8d5f05',
    },
    {
      id: 'green',
      label: 'みどり',
      body: '#67be63',
      bodyLight: '#9be08e',
      bodyDark: '#3b8639',
      roof: '#7fd077',
      accent: '#fff2a6',
      helmet: '#fff6e0',
      swatchTop: '#8edc84',
      swatchBottom: '#439c40',
      border: '#255c24',
    },
  ] as VehicleColorPalette[],

  /** えらべる くるま 4しゅるい */
  vehicles: [
    {
      id: 'sedan',
      label: 'ふつうしゃ',
      traitLabel: 'のりやすい',
      speedMultiplier: 1.0,
      steerMultiplier: 1.05,
      widthScale: 0.21,
      aspectRatio: 1.48,
      pickupBonus: 1.05,
      engineBaseHz: 95,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
    {
      id: 'bike',
      label: 'ばいく',
      traitLabel: 'すいすい',
      speedMultiplier: 1.12,
      steerMultiplier: 1.24,
      widthScale: 0.145,
      aspectRatio: 1.72,
      pickupBonus: 1.15,
      engineBaseHz: 145,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
    {
      id: 'bus',
      label: 'ばす',
      traitLabel: 'おおきい',
      speedMultiplier: 0.9,
      steerMultiplier: 0.95,
      widthScale: 0.225,
      aspectRatio: 2.48,
      pickupBonus: 1.32,
      engineBaseHz: 72,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
    {
      id: 'sports',
      label: 'すぽーつかー',
      traitLabel: 'はやい！',
      speedMultiplier: 1.22,
      steerMultiplier: 1.16,
      widthScale: 0.215,
      aspectRatio: 1.62,
      pickupBonus: 1.08,
      engineBaseHz: 120,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
  ] as VehicleConfig[],

  /** しょうがいぶつの おおさ 3だんかい */
  obstacleDensities: [
    {
      id: 'normal',
      label: 'ふつう',
      spawnChance: 0.72,
    },
    {
      id: 'few',
      label: 'すくない',
      spawnChance: 0.36,
    },
    {
      id: 'none',
      label: 'なし',
      spawnChance: 0,
    },
  ] as ObstacleDensityConfig[],

  /** しんごうの あり・なし せってい */
  signalOptions: [
    {
      enabled: true,
      label: 'あり',
    },
    {
      enabled: false,
      label: 'なし',
    },
  ] as SignalOptionConfig[],

  /** じどうではしる（ゆびを はなしても すすむ）の オン・オフ せってい */
  autoDriveOptions: [
    {
      enabled: false,
      label: 'オフ',
    },
    {
      enabled: true,
      label: 'オン',
    },
  ] as AutoDriveOptionConfig[],

  /** こーすの ながさ せってい（きょりベースで ゴール地点と ゴールラインが 画面外から 近づいてくる！） */
  courses: [
    {
      id: 'short',
      label: '30びょう',
      goalDistancePx: 12600,
      detailLabel: 'みじかい',
    },
    {
      id: 'normal',
      label: '60びょう',
      goalDistancePx: 25200,
      detailLabel: 'ふつう',
    },
    {
      id: 'endless',
      label: 'ずーっと',
      goalDistancePx: null,
      detailLabel: 'おわりなし',
    },
  ] as CourseConfig[],

  /** もくてきちの かず（デフォルトは 3こ） */
  destinationCountOptions: [
    { count: 1, label: '1こ' },
    { count: 3, label: '3こ' },
    { count: 5, label: '5こ' },
  ] as DestinationCountOptionConfig[],

  /** げーむの はやさ（デフォルトは ゆっくり = 0.5ばい） */
  gameSpeedOptions: [
    { id: 'slow', label: 'ゆっくり', multiplier: 0.5 },
    { id: 'normal', label: 'ふつう', multiplier: 1.0 },
    { id: 'fast', label: 'はやい', multiplier: 1.5 },
  ] as GameSpeedConfig[],

  /** ひろう あいてむ（りんご） */
  items: [
    {
      kind: 'apple',
      label: 'りんご',
      points: 1,
      spawnWeight: 90,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
    {
      kind: 'goldenApple',
      label: 'きんのりんご',
      points: 3,
      spawnWeight: 10,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
  ] as ItemConfig[],

  /** しょうがいぶつ */
  obstacles: [
    {
      kind: 'cone',
      label: 'こーん',
      bumpSlowSeconds: 0.65,
      spawnWeight: 62,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
    {
      kind: 'rock',
      label: 'ねているいし',
      bumpSlowSeconds: 0.78,
      spawnWeight: 38,
      /* TODO: 画像差し替え用パス */
      imagePath: null,
    },
  ] as ObstacleConfig[],

  /** まがりみち・わかれみち・しんごうの せってい */
  roadEvents: {
    pixelsPerMeter: 18,
    signalWarningDistPx: 1120,
    signalRedDistPx: 760,
    stopZoneMinPx: -58,
    stopZoneMaxPx: 270,
    stopBonusApples: 2,
    stopWaitSeconds: 1.75,
    greenBannerSeconds: 1.35,
    detourDistancePx: 2200,
    boostDurationSeconds: 2.0,
    boostSpeedMultiplier: 2.0,
    forkIntervalSeconds: 10,
    checkpointOneLaneAfterPx: 340,
  },

  /** ぱれっと（えんぴつ・えほんふうの あたたかい いろあい） */
  theme: {
    ink: '#4d3e31',
    grassMain: '#b8dc7c',
    grassEdge: '#c8e68f',
    grassTuft: '#8cb851',
    soil: '#dec798',
    soilDark: '#c7ab75',
    asphalt: '#767a83',
    asphaltSpeckLight: 'rgba(255, 255, 255, 0.08)',
    asphaltSpeckDark: 'rgba(40, 44, 52, 0.14)',
    roadLine: '#f2f3f5',
  },

  /** おんせい せってい（TODO: 音声差し替え用パス） */
  sounds: {
    applePath: null,
    goldenApplePath: null,
    bumpPath: null,
    goalPath: null,
    buttonPath: null,
  },

  /** げーむ UI もじ */
  text: {
    title: 'ドライブでゴー！',
    pickVehicle: 'くるまを えらぼう',
    pickColor: 'いろを えらぼう',
    pickObstacle: 'しょうがいぶつ',
    pickSignal: 'しんごう',
    pickAutoDrive: 'じどうではしる',
    pickCourse: 'ちてんかんの ながさ',
    pickDestinationCount: 'もくてきちの かず',
    pickGameSpeed: 'スピード',
    detailSettingsTitle: 'こまかい せってい',
    startButton: 'しゅっぱつ！',
    appleLabel: 'りんご',
    appleUnit: 'こ',
    moveHint: 'うごかす',
    touchHint: 'がめんを さわると はしるよ',
    touchHintAutoDrive: 'さゆうに うごかせるよ',
    finishButton: 'おわる',
    pauseTitle: 'おやすみちゅう',
    resumeButton: 'つづける',
    restartButton: 'さいしょから',
    backToTitleButton: 'くるまを えらぶ',
    soundOn: 'おと あり',
    soundOff: 'おと なし',
    goalTitle: 'ごーる！',
    arrivedSuffix: 'に とうちゃく！',
    endTitle: 'おしまい！',
    scoreHeading: 'あつめた りんご',
    newRecord: 'あたらしい きろく！',
    bestLabel: 'さいこう',
    totalLabel: 'ぜんぶで',
    playAgain: 'もういちど！',
    toGoalSuffix: 'まで',
    distanceUnit: 'めーとる',
    bonkWord: 'ぽよん！',
    stopWord: 'とまれ',
    signalYellowTitle: 'もうすぐ あか',
    signalRedTitle: 'あか！とまろう',
    signalGoodTitle: 'ぴたっ！じょうず！',
    signalReminderTitle: 'あかは とまろうね',
    signalGreenTitle: 'すすめ！',
    signalDistancePrefix: 'ていしせんまで',
    signalDistanceUnit: 'めーとる',
    signalReleaseHint: 'ゆびを はなして とまろう',
    forkLeftLabel: 'ひだり',
    forkRightLabel: 'みぎ',
    forkGoLeft: 'ひだり！',
    forkGoRight: 'みぎ！',
    detourWord: 'まわりみち！',
    correctForkWord: 'こっちだよ！',
    boostWord: 'びゅーん！',
    startSignPrefix: 'しゅっぱつ：',
    goalSignPrefix: 'ごーる：',
    installButton: 'アプリをインストール',
    installGuideTitle: 'ホーム画面に ついかしよう',
    installGuideIosStep1: '1. がめんの「きょうゆう」ボタンを おす',
    installGuideIosStep2: '2.「ホーム画面に ついか」を えらぶ',
    installGuideOtherText:
      'ブラウザの メニューから「アプリをインストール」または「ホーム画面に ついか」を えらんでね。',
    installGuideClose: 'とじる',
    checkpointSuffix: 'かいめ ゴール！',
    nextStopPrefix: 'つぎは ',
    routeHeading: 'とおった ところ',
    destinationCountUnit: 'こ',
  },

  /** どうろ・すぽーん ぱらめーた */
  road: {
    laneCount: 3,
    /** 1しゃせん時の 道路幅比率（3しゃせん比） */
    oneLaneWidthRatio: 0.56,
    /** スタート直後の 1しゃせん区間の長さ */
    startOneLaneLength: 560,
    /** 1しゃせん ↔ 3しゃせんの なめらかな つなぎ区間 */
    laneTransitionLength: 320,
    /** ゴール直前の 1しゃせん区間の長さ */
    goalOneLaneLead: 580,
    baseScrollSpeed: 420,
    accelRate: 1150,
    decelRate: 920,
    vehicleBottomRatio: 0.28,
    spawnMinSpacing: 210,
    spawnMaxSpacing: 265,
  },
};

export function getVehicleById(id: VehicleId): VehicleConfig {
  return APP_DATA.vehicles.find((v) => v.id === id) ?? APP_DATA.vehicles[0];
}

export function getColorById(id: ColorId): VehicleColorPalette {
  return APP_DATA.colors.find((c) => c.id === id) ?? APP_DATA.colors[0];
}

export function getCourseById(id: CourseLengthId): CourseConfig {
  return APP_DATA.courses.find((c) => c.id === id) ?? APP_DATA.courses[0];
}

export function getGameSpeedById(id: GameSpeedId): GameSpeedConfig {
  return APP_DATA.gameSpeedOptions.find((s) => s.id === id) ?? APP_DATA.gameSpeedOptions[0];
}

export function getObstacleDensityById(id: ObstacleDensityId): ObstacleDensityConfig {
  return (
    APP_DATA.obstacleDensities.find((d) => d.id === id) ?? APP_DATA.obstacleDensities[0]
  );
}

export function getLocationById(id: LocationId): LocationConfig {
  return APP_DATA.locations.find((l) => l.id === id) ?? APP_DATA.locations[0];
}

/** ランダムな スタート / ゴール地点を選ぶ（同じ地点にはならない） */
export function pickRandomDestination(excludeId?: LocationId): LocationId {
  const pool = excludeId
    ? APP_DATA.locations.filter((l) => l.id !== excludeId)
    : APP_DATA.locations;
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? APP_DATA.locations[0];
  return chosen.id;
}

/** スタート + count 個のもくてきちから成る ランダムなルートを 生成（かぶりなし） */
export function pickRandomRoute(
  count: DestinationCount,
  startId?: LocationId
): LocationId[] {
  const route: LocationId[] = [startId ?? pickRandomDestination()];
  for (let i = 0; i < count; i++) {
    const unused = APP_DATA.locations.filter((l) => !route.includes(l.id));
    const pool =
      unused.length > 0
        ? unused
        : APP_DATA.locations.filter((l) => l.id !== route[route.length - 1]);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? APP_DATA.locations[0];
    route.push(chosen.id);
  }
  return route;
}
