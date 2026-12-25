import {
  APP_DATA,
  type ColorId,
  type CourseLengthId,
  type ObstacleDensityId,
  type VehicleId,
} from './gameData';

export interface SaveData {
  selectedVehicleId: VehicleId;
  selectedColorId: ColorId;
  obstacleDensity: ObstacleDensityId;
  signalsEnabled: boolean;
  courseLengthId: CourseLengthId;
  soundEnabled: boolean;
  bestApples: number;
  totalApples: number;
}

const DEFAULT_SAVE: SaveData = {
  selectedVehicleId: 'sports',
  selectedColorId: 'red',
  obstacleDensity: 'normal',
  signalsEnabled: true,
  courseLengthId: 'short',
  soundEnabled: true,
  bestApples: 0,
  totalApples: 0,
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

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(APP_DATA.storageKey);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      selectedVehicleId: isValidVehicleId(parsed.selectedVehicleId)
        ? parsed.selectedVehicleId
        : DEFAULT_SAVE.selectedVehicleId,
      selectedColorId: isValidColorId(parsed.selectedColorId)
        ? parsed.selectedColorId
        : DEFAULT_SAVE.selectedColorId,
      obstacleDensity: isValidObstacleDensity(parsed.obstacleDensity)
        ? parsed.obstacleDensity
        : DEFAULT_SAVE.obstacleDensity,
      signalsEnabled:
        typeof parsed.signalsEnabled === 'boolean'
          ? parsed.signalsEnabled
          : DEFAULT_SAVE.signalsEnabled,
      courseLengthId: isValidCourseId(parsed.courseLengthId)
        ? parsed.courseLengthId
        : DEFAULT_SAVE.courseLengthId,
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
