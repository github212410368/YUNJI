import { TAIWAN_CITY_GROUPS } from "@/data/taiwanRegions";

/**
 * 隱私優先 GPS 區域定位工具（Privacy-First District Locator）
 *
 * 涵蓋全台灣 22 縣市、368 鄉鎮市區：
 * - 瀏覽器僅於本地計算最接近的行政區與模糊距離（約 1 個行政區／10 公里範圍）
 * - 絕不對外顯示用戶或教練的精準經緯度、街道或門牌地址
 */

export interface TaiwanDistrict {
  id: string;
  city: string;
  district: string;
  label: string; // e.g. "新北市淡水區"
  lat: number;
  lng: number;
}

export const TAIWAN_DISTRICTS: TaiwanDistrict[] = TAIWAN_CITY_GROUPS.flatMap(
  (group) =>
    group.districts.map((d) => ({
      id: d.id || `${group.city}_${d.name}`,
      city: group.city,
      district: d.name,
      label: `${group.city}${d.name}`,
      lat: d.lat,
      lng: d.lng,
    }))
);

export const TAIWAN_CITIES: string[] = TAIWAN_CITY_GROUPS.map((g) => g.city);

export const DEFAULT_DISTRICT: TaiwanDistrict =
  TAIWAN_DISTRICTS.find((d) => d.id === "ntpc_tamsui") || TAIWAN_DISTRICTS[0];

const DISTRICT_BY_ID = new Map<string, TaiwanDistrict>();
const DISTRICT_BY_LABEL = new Map<string, TaiwanDistrict>();
const DISTRICTS_BY_CITY = new Map<string, TaiwanDistrict[]>();

for (const d of TAIWAN_DISTRICTS) {
  DISTRICT_BY_ID.set(d.id, d);
  DISTRICT_BY_LABEL.set(d.label, d);
  const list = DISTRICTS_BY_CITY.get(d.city) || [];
  list.push(d);
  DISTRICTS_BY_CITY.set(d.city, list);
}

/** 取得指定縣市下的所有鄉鎮市區 */
export function getDistrictsByCity(city: string): TaiwanDistrict[] {
  return DISTRICTS_BY_CITY.get(city) || DISTRICTS_BY_CITY.get("新北市") || [];
}

/** 取得切換縣市時的預設行政區（優先使用該縣市代表性行政區） */
export function getDefaultDistrictForCity(city: string): TaiwanDistrict {
  const group = TAIWAN_CITY_GROUPS.find((g) => g.city === city);
  const districts = getDistrictsByCity(city);
  if (group) {
    const matched = districts.find(
      (d) => d.district === group.defaultDistrictName
    );
    if (matched) return matched;
  }
  return districts[0] || DEFAULT_DISTRICT;
}

/** Haversine 球面距離計算（公里），僅用於「是否同區／附近」的模糊判斷 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** 將精準經緯度模糊化映射至最近之台灣行政區（全台灣 368 區，保護隱私不儲存精準座標） */
export function mapCoordsToNearestDistrict(
  lat: number,
  lng: number
): TaiwanDistrict {
  let nearest = DEFAULT_DISTRICT;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const d of TAIWAN_DISTRICTS) {
    const dist = haversineKm(lat, lng, d.lat, d.lng);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = d;
    }
  }
  return nearest;
}

export function getDistrictById(idOrLabel: string): TaiwanDistrict {
  if (!idOrLabel) return DEFAULT_DISTRICT;
  return (
    DISTRICT_BY_ID.get(idOrLabel) ||
    DISTRICT_BY_LABEL.get(idOrLabel) ||
    DEFAULT_DISTRICT
  );
}

/**
 * 判斷兩個行政區是否屬於「附近（約 1 個行政區 / 10 公里內）」並回傳隱私安全文案
 * 絕不回傳精確公尺數或真實座標。
 */
export function evaluateProximityArea(
  myDistrictId: string,
  targetDistrictId: string,
  radiusKm = 10
): {
  isNearby: boolean;
  isSameDistrict: boolean;
  proximityLabel: string;
} {
  const mine = getDistrictById(myDistrictId);
  const target = getDistrictById(targetDistrictId);

  if (mine.id === target.id) {
    return {
      isNearby: true,
      isSameDistrict: true,
      proximityLabel: `同區域・${target.label}`,
    };
  }

  const distKm = haversineKm(mine.lat, mine.lng, target.lat, target.lng);
  if (distKm <= radiusKm) {
    return {
      isNearby: true,
      isSameDistrict: false,
      proximityLabel: `鄰近區域・${target.label}`,
    };
  }

  return {
    isNearby: false,
    isSameDistrict: false,
    proximityLabel: target.label,
  };
}
