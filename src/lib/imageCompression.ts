/**
 * 前端 Canvas 圖片自動壓縮工具
 * - 長邊上限預設 1024px
 * - 輸出 JPEG (quality 0.8) 降低手機原圖上傳體積與 AI 延遲
 */

export interface CompressedImageResult {
  dataUrl: string;
  base64: string;
  mimeType: "image/jpeg";
  width: number;
  height: number;
  sizeKB: number;
}

function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("FAILED_TO_READ_FILE"));
      }
    };
    reader.onerror = () => reject(reader.error || new Error("FILE_READ_ERROR"));
    reader.readAsDataURL(file);
  });
}

export async function compressImageToJpeg(
  source: File | string,
  maxDimension = 1024,
  quality = 0.8
): Promise<CompressedImageResult> {
  const src = typeof source === "string" ? source : await readFileAsDataUrl(source);
  const img = await loadImageFromSrc(src);

  const naturalWidth = img.naturalWidth || img.width || 800;
  const naturalHeight = img.naturalHeight || img.height || 600;
  const longestSide = Math.max(naturalWidth, naturalHeight);
  const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;

  const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("CANVAS_2D_UNAVAILABLE");
  }

  // Fill dark neutral background in case source PNG/SVG has transparency
  ctx.fillStyle = "#11151d";
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const base64 = dataUrl.split(",")[1] || "";
  const sizeKB = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));

  return {
    dataUrl,
    base64,
    mimeType: "image/jpeg",
    width: targetWidth,
    height: targetHeight,
    sizeKB,
  };
}
