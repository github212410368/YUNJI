/**
 * 隱私優先 GPS 區域定位工具（Privacy-First District Locator）
 *
 * 設計原則：
 * - 瀏覽器僅於本地計算最接近的行政區與模糊距離（約 1 個行政區／5–10 公里範圍）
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

export const TAIWAN_DISTRICTS: TaiwanDistrict[] = [
  { id: "ntpc_tamsui", city: "新北市", district: "淡水區", label: "新北市淡水區", lat: 25.1719, lng: 121.4434 },
  { id: "tpe_beitou", city: "台北市", district: "北投區", label: "台北市北投區", lat: 25.1324, lng: 121.5015 },
  { id: "tpe_shilin", city: "台北市", district: "士林區", label: "台北市士林區", lat: 25.0928, lng: 121.5246 },
  { id: "tpe_xinyi", city: "台北市", district: "信義區", label: "台北市信義區", lat: 25.0330, lng: 121.5654 },
  { id: "tpe_daan", city: "台北市", district: "大安區", label: "台北市大安區", lat: 25.0267, lng: 121.5436 },
  { id: "tpe_zhongshan", city: "台北市", district: "中山區", label: "台北市中山區", lat: 25.0645, lng: 121.5335 },
  { id: "ntpc_banqiao", city: "新北市", district: "板橋區", label: "新北市板橋區", lat: 25.0119, lng: 121.4648 },
  { id: "tyn_zhongli", city: "桃園市", district: "中壢區", label: "桃園市中壢區", lat: 24.9537, lng: 121.2256 },
  { id: "hsz_east", city: "新竹市", district: "東區", label: "新竹市東區", lat: 24.8039, lng: 120.9967 },
  { id: "txg_xitun", city: "台中市", district: "西屯區", label: "台中市西屯區", lat: 24.1632, lng: 120.6406 },
  { id: "tnn_east", city: "台南市", district: "東區", label: "台南市東區", lat: 22.9896, lng: 120.2269 },
  { id: "khh_zuoying", city: "高雄市", district: "左營區", label: "高雄市左營區", lat: 22.6881, lng: 120.3075 },
];

export const DEFAULT_DISTRICT = TAIWAN_DISTRICTS[0]; // 預設示範：新北市淡水區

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

/** 將精準經緯度模糊化映射至最近之台灣行政區（保護隱私不儲存精準座標） */
export function mapCoordsToNearestDistrict(
  lat: number,
  lng: number
): TaiwanDistrict {
  let nearest = TAIWAN_DISTRICTS[0];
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

export function getDistrictById(id: string): TaiwanDistrict {
  return TAIWAN_DISTRICTS.find((d) => d.id === id) || DEFAULT_DISTRICT;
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
