import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "服務條款｜雲集 YUNJI APP",
};

export default function TermsOfUsePage() {
  return (
    <div className="min-h-full bg-white px-6 py-8 space-y-6 text-[#111111]">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E6E73] hover:text-[#111111]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        返回登入頁
      </Link>

      <div className="space-y-1.5">
        <p className="text-xs font-bold tracking-widest text-[#FF5500]">
          YUNJI CLUB
        </p>
        <h1 className="text-2xl font-bold tracking-tight">服務條款</h1>
        <p className="text-xs text-[#6E6E73]">最後更新日期：2027 年 1 月 1 日</p>
      </div>

      <div className="space-y-5 text-xs text-[#3A3A3C] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">1. 服務內容</h2>
          <p>
            雲集 YUNJI APP 提供 AI 飲食熱量辨識、個人運動日程與碳循環紀錄、三層級教練課程預約、OMO 實體與線上視訊教室，以及社群運動筆記交流服務。
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">2. 非醫療聲明</h2>
          <p>
            本平台提供之 AI 營養估算、體態訓練與物理治療背景教練之運動傷害預防／姿勢評估皆屬一般健康促進與運動指導，不構成任何醫療診斷或治療建議；若有身體不適請諮詢專業醫師。
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">3. 帳號與社群規範</h2>
          <p>
            用戶應妥善保管登入憑證，禁止發布侵權、不實廣告、騷擾或違反法令之社群內容。平台保留審核教練資格與管理違規帳號之權利。
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">4. 聯絡我們</h2>
          <p>
            如對本條款或課程交易有任何疑問，請聯繫客服信箱：{" "}
            <strong className="font-bold text-[#111111]">
              coolatony@gmail.com
            </strong>
            。
          </p>
        </section>
      </div>
    </div>
  );
}
