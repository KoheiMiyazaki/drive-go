/**
 * 【データていぎファイル】
 * ゲーム内のすべての可変データ（くるま、いろ、しょうがいぶつの おおさ、こーす、しんごう、メッセージなど）を
 * ロジックから分離して一括管理しています。
 * ここを書き換えるだけで、べつのテーマや難易度にかんたんにカスタマイズできます。
 */

export type VehicleId = 'sedan' | 'bike' | 'bus' | 'sports';
export type ColorId = 'red' | 'blue' | 'yellow' | 'green';
export type CourseLengthId = 'short' | 'normal' | 'endless';
export type ObstacleDensityId = 'normal' | 'few' | 'none';
export type ObstacleKind = 'cone' | 'rock';
export type ItemKind = 'apple' | 'goldenApple';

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
  /** 制限時間（びょう）。null は ずーっと あそべる むげんもーど */
  durationSeconds: number | null;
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

export interface ItemConfig {
  kind: ItemKind;
  label: string;
  points: number;
  /** しゅつげん かくりつ（おもみ） */
  spawnWeight: number;
  /* TODO: 画像差し替え用パス */
  imagePath: string | null;
}

export interface ObstacleConfig {
  kind: ObstacleKind;
  label: string;
  /** あたったときの 減速時間（秒） */
  bumpSlowSeconds: number;
  /** しゅつげん かくりつ（おもみ） */
  spawnWeight: number;
  /* TODO: 画像差し替え用パス */
  imagePath: string | null;
}

export const APP_DATA = {
  appName: 'ドライブでゴー！',
  storageKey: 'ringo_drive_save_v1',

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

  /** えらべる くるま 4しゅるい（UIは すべて ひらがな） */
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
      label: 'でてくる',
    },
    {
      enabled: false,
      label: 'でてこない',
    },
  ] as SignalOptionConfig[],

  /** こーすの ながさ せってい */
  courses: [
    {
      id: 'short',
      label: 'みじかい',
      durationSeconds: 30,
      detailLabel: '30びょう',
    },
    {
      id: 'normal',
      label: 'ふつう',
      durationSeconds: 60,
      detailLabel: '60びょう',
    },
    {
      id: 'endless',
      label: 'ずーっと',
      durationSeconds: null,
      detailLabel: 'おわりなし',
    },
  ] as CourseConfig[],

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

  /** しょうがいぶつ（ぶつかっても げーむおーばーに ならない やさしい せっけい） */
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
    /** 1めーとる あたりの ピクセル数（カウントダウン表示用） */
    pixelsPerMeter: 18,
    /** しんごうの ばなーを だしはじめる きょり (px) */
    signalWarningDistPx: 1120,
    /** きいろ → あか へ かわる きょり (px) */
    signalRedDistPx: 760,
    /** ていしせん まえで 「じょうずに とまれた！」になる はんい (px) */
    stopZoneMinPx: -58,
    stopZoneMaxPx: 270,
    /** あかしんごうで とまれたときの ぼーなす りんご */
    stopBonusApples: 2,
    /** あかから みどりに かわるまでの 待ちじかん (秒) */
    stopWaitSeconds: 1.75,
    /** しんごうを みおわったあと みどり ばなーを 出す じかん (秒) */
    greenBannerSeconds: 1.35,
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
    /* TODO: 音声差し替え用パス（例: './audio/apple.mp3'） */
    applePath: null,
    /* TODO: 音声差し替え用パス */
    goldenApplePath: null,
    /* TODO: 音声差し替え用パス */
    bumpPath: null,
    /* TODO: 音声差し替え用パス */
    goalPath: null,
    /* TODO: 音声差し替え用パス */
    buttonPath: null,
  },

  /** げーむ UI もじ（タイトル以外は すべて ひらがな） */
  text: {
    title: 'ドライブでゴー！',
    pickVehicle: 'くるまを えらぼう',
    pickColor: 'いろを えらぼう',
    pickObstacle: 'しょうがいぶつ',
    pickSignal: 'しんごう',
    pickCourse: 'はしる ながさ',
    startButton: 'しゅっぱつ！',
    appleLabel: 'りんご',
    appleUnit: 'こ',
    moveHint: 'うごかす',
    touchHint: 'がめんを さわると はしるよ',
    finishButton: 'おわる',
    pauseTitle: 'おやすみちゅう',
    resumeButton: 'つづける',
    restartButton: 'さいしょから',
    backToTitleButton: 'くるまを えらぶ',
    soundOn: 'おと あり',
    soundOff: 'おと なし',
    goalTitle: 'ごーる！',
    endTitle: 'おしまい！',
    scoreHeading: 'あつめた りんご',
    newRecord: 'あたらしい きろく！',
    bestLabel: 'さいこう',
    totalLabel: 'ぜんぶで',
    playAgain: 'もういちど！',
    remainingLabel: 'のこり',
    secondsUnit: 'びょう',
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
    bridgeSignLabel: 'うみの はし',
    overpassSignLabel: 'こうかどうろ',
  },

  /** どうろ・すぽーん ぱらめーた */
  road: {
    laneCount: 3,
    baseScrollSpeed: 420,
    accelRate: 1150,
    decelRate: 920,
    vehicleBottomRatio: 0.21,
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

export function getObstacleDensityById(id: ObstacleDensityId): ObstacleDensityConfig {
  return (
    APP_DATA.obstacleDensities.find((d) => d.id === id) ?? APP_DATA.obstacleDensities[0]
  );
}
