// 고른 사진 파일에서 누끼를 따 그림 조각으로 만든다. 사진은 기기 밖으로 나가지 않는다.
import { cutSheet, MAX_PIECES } from './cutout';

/** 누끼를 딸 때의 사진 크기 한도(px) */
const WORK_SIDE = 1600;

export function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export async function openPicture(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, WORK_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = canvasOf(bitmap.width * ratio, bitmap.height * ratio);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export function cutAuto(source: HTMLCanvasElement, tolerance: number): HTMLCanvasElement[] {
  const { width, height } = source;
  const image = source.getContext('2d')!.getImageData(0, 0, width, height);
  return cutSheet(image.data, width, height, tolerance).slice(0, MAX_PIECES).map((piece) => {
    const canvas = canvasOf(piece.width, piece.height);
    const context = canvas.getContext('2d')!;
    const out = context.createImageData(piece.width, piece.height);
    for (let y = 0; y < piece.height; y++) {
      for (let x = 0; x < piece.width; x++) {
        const at = y * piece.width + x;
        if (!piece.alpha[at]) continue;
        const from = ((piece.y + y) * width + piece.x + x) * 4;
        out.data.set(image.data.subarray(from, from + 4), at * 4);
      }
    }
    context.putImageData(out, 0, 0);
    return canvas;
  });
}

/** 긴 변이 side 이하인 그림 데이터 */
export function toData(piece: HTMLCanvasElement, side: number): string {
  const ratio = Math.min(1, side / Math.max(piece.width, piece.height));
  const canvas = canvasOf(piece.width * ratio, piece.height * ratio);
  canvas.getContext('2d')!.drawImage(piece, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.9);
}
