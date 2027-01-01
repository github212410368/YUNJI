import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "隱私權政策｜雲集 YUNJI APP",
};

export default function PrivacyPolicyPage() {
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
        <h1 className="text-2xl font-bold tracking-tight">隱私權政策</h1>
        <p className="text-xs text-[#6E6E73]">最後更新日期：2027 年 1 月 1 日</p>
      </div>

      <div className="space-y-5 text-xs text-[#3A3A3C] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">1. 資料蒐集範圍</h2>
          <p>
            當您使用電子郵件、LINE、Facebook 或 Google 帳號登入「雲集 YUNJI APP」時，我們僅蒐集提供服務所需的基本資料，包含姓名／暱稱、電子郵件、第三方登入識別碼（如 LINE User ID）、大頭貼、您主動填寫的健身目標、飲食與日程紀錄，以及您選擇的行政區標籤。
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">2. 定位隱私保護</h2>
          <p>
            本平台僅使用您所選取或換算後的「縣市與行政區」標籤進行約 10 公里範圍內之教練與學員媒合，絕不對外公開您的精準 GPS 經緯度或住址。
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">3. AI 餐點影像辨識</h2>
          <p>
            您上傳的食物照片僅用於當次 AI 營養熱量估算分析，不會用於與本服務無關之第三方廣告用途。
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-[#111111]">4. 資料安全與刪除權利</h2>
          <p>
            所有雲端資料皆透過加密傳輸並實施列級存取控制（Row-Level Security），僅本人可存取個人日程與健康數據。您隨時可來信{" "}
            <strong className="font-bold text-[#111111]">
              coolatony@gmail.com
            </strong>{" "}
            申請查閱、匯出或完整刪除您的帳號與個人資料。
          </p>
        </section>
      </div>
    </div>
  );
}
