"use client";

import React from "react";
import {
  TAIWAN_CITIES,
  getDefaultDistrictForCity,
  getDistrictById,
  getDistrictsByCity,
} from "@/lib/geo";
import { cn } from "@/lib/utils";

interface TaiwanRegionSelectorProps {
  value: string; // districtId (e.g. "ntpc_tamsui" or "台中市_逢甲區")
  onChange: (districtId: string) => void;
  size?: "sm" | "md";
  className?: string;
  cityAriaLabel?: string;
  districtAriaLabel?: string;
  idPrefix?: string;
}

/**
 * 全台灣 22 縣市 × 368 鄉鎮市區「兩段式聯動下拉選單」（??市 / ??區）
 */
export function TaiwanRegionSelector({
  value,
  onChange,
  size = "sm",
  className,
  cityAriaLabel = "選擇縣市",
  districtAriaLabel = "選擇鄉鎮市區",
  idPrefix = "tw-region",
}: TaiwanRegionSelectorProps) {
  const current = getDistrictById(value);
  const districtsInCity = getDistrictsByCity(current.city);

  const selectClass = cn(
    "w-full rounded-xl bg-white border border-border-subtle font-semibold text-[#111111] focus:outline-none focus:border-[#111111] transition-colors",
    size === "md" ? "h-10 px-3 text-xs bg-[#F5F6F8] focus:bg-white" : "h-8 px-2.5 text-[11px]"
  );

  const handleCityChange = (nextCity: string) => {
    const nextDefault = getDefaultDistrictForCity(nextCity);
    onChange(nextDefault.id);
  };

  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <select
        id={`${idPrefix}-city`}
        value={current.city}
        onChange={(e) => handleCityChange(e.target.value)}
        aria-label={cityAriaLabel}
        className={selectClass}
      >
        {TAIWAN_CITIES.map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </select>

      <select
        id={`${idPrefix}-district`}
        value={current.id}
        onChange={(e) => onChange(e.target.value)}
        aria-label={districtAriaLabel}
        className={selectClass}
      >
        {districtsInCity.map((d) => (
          <option key={d.id} value={d.id}>
            {d.district}
          </option>
        ))}
      </select>
    </div>
  );
}
