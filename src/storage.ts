import {
  APP_DATA,
  type ColorId,
  type CourseLengthId,
  type DestinationCount,
  type GameSpeedId,
  type ObstacleDensityId,
  type VehicleId,
} from './gameData';

export interface SaveData {
  selectedVehicleId: VehicleId;
  selectedColorId: ColorId;
  obstacleDensity: ObstacleDensityId;
  signalsEnabled: boolean;
  autoDriveEnabled: boolean;
  courseLengthId: CourseLengthId;
  destinationCount: DestinationCount;
  gameSpeedId: GameSpeedId;
  soundEnabled: boolean;
  bestApples: number;
  totalApples: number;
  defaultsVersion?: number;
}

const CURRENT_DEFAULTS_VERSION = 3;

const DEFAULT_SAVE: SaveData = {
  selectedVehicleId: 'sports',
  selectedColorId: 'red',
  obstacleDensity: 'none',
  signalsEnabled: false,
  autoDriveEnabled: false,
  courseLengthId: 'normal',
  destinationCount: 3,
  gameSpeedId: 'slow',
  soundEnabled: true,
  bestApples: 0,
  totalApples: 0,
  defaultsVersion: CURRENT_DEFAULTS_VERSION,
};

function isValidVehicleId(v: unknown): v is VehicleId {
  return APP_DATA.vehicles.some((item) => item.id === v);
}

function isValidColorId(v: unknown): v is ColorId {
  return APP_DATA.colors.some((item) => item.id === v);
}

function isValidObstacleDensity(v: unknown): v is ObstacleDensityId {
  return APP_DATA.obstacleDensities.some((item) => item.id === v);
}

function isValidCourseId(v: unknown): v is CourseLengthId {
  return APP_DATA.courses.some((item) => item.id === v);
}

function isValidDestinationCount(v: unknown): v is DestinationCount {
  return APP_DATA.destinationCountOptions.some((item) => item.count === v);
}

function isValidGameSpeedId(v: unknown): v is GameSpeedId {
  return APP_DATA.gameSpeedOptions.some((item) => item.id === v);
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(APP_DATA.storageKey);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const savedVer = typeof parsed.defaultsVersion === 'number' ? parsed.defaultsVersion : 0;
    const resetAllV2 = savedVer < 2;
    const resetCourseV3 = savedVer < 3;
    return {
      selectedVehicleId: isValidVehicleId(parsed.selectedVehicleId)
        ? parsed.selectedVehicleId
        : DEFAULT_SAVE.selectedVehicleId,
      selectedColorId: isValidColorId(parsed.selectedColorId)
        ? parsed.selectedColorId
        : DEFAULT_SAVE.selectedColorId,
      obstacleDensity:
        !resetAllV2 && isValidObstacleDensity(parsed.obstacleDensity)
          ? parsed.obstacleDensity
          : DEFAULT_SAVE.obstacleDensity,
      signalsEnabled:
        !resetAllV2 && typeof parsed.signalsEnabled === 'boolean'
          ? parsed.signalsEnabled
          : DEFAULT_SAVE.signalsEnabled,
      autoDriveEnabled:
        typeof parsed.autoDriveEnabled === 'boolean'
          ? parsed.autoDriveEnabled
          : DEFAULT_SAVE.autoDriveEnabled,
      courseLengthId:
        !resetCourseV3 && isValidCourseId(parsed.courseLengthId)
          ? parsed.courseLengthId
          : DEFAULT_SAVE.courseLengthId,
      destinationCount: isValidDestinationCount(parsed.destinationCount)
        ? parsed.destinationCount
        : DEFAULT_SAVE.destinationCount,
      gameSpeedId: isValidGameSpeedId(parsed.gameSpeedId)
        ? parsed.gameSpeedId
        : DEFAULT_SAVE.gameSpeedId,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SAVE.soundEnabled,
      bestApples:
        typeof parsed.bestApples === 'number' && parsed.bestApples >= 0
          ? Math.floor(parsed.bestApples)
          : 0,
      totalApples:
        typeof parsed.totalApples === 'number' && parsed.totalApples >= 0
          ? Math.floor(parsed.totalApples)
          : 0,
      defaultsVersion: CURRENT_DEFAULTS_VERSION,
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(APP_DATA.storageKey, JSON.stringify(data));
  } catch {
    // ストレージが使えない環境では静かにスキップ
  }
}
