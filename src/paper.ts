// "종이 질감" 속지: 옅은 얼룩과 짧은 섬유가 있는 이어 붙는 무늬. 그림 파일 없이 그린다.
import { noise, tooth } from './ink/grain';

const SIDE = 256;
let made: HTMLCanvasElement | null = null;

export function paperTile(): HTMLCanvasElement {
  if (made) return made;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(SIDE, SIDE);
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const at = (y * SIDE + x) * 4;
      image.data.set([120, 98, 70, Math.round(noise(x, y) * 14 + tooth(x, y, 8, SIDE) * 12)], at);
    }
  }
  context.putImageData(image, 0, 0);
  context.lineWidth = 0.7;
  for (let i = 0; i < 240; i++) {
    const [x, y, turn, bend] = [noise(i, 1) * SIDE, noise(i, 2) * SIDE, noise(i, 3) * Math.PI * 2, noise(i, 4) - 0.5];
    const length = 3 + noise(i, 5) * 9;
    const [dx, dy] = [Math.cos(turn) * length, Math.sin(turn) * length];
    context.strokeStyle = noise(i, 6) < 0.7 ? 'rgba(112, 90, 62, 0.11)' : 'rgba(255, 255, 255, 0.35)';
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + dx / 2 - dy * bend, y + dy / 2 + dx * bend, x + dx, y + dy);
    context.stroke();
  }
  return (made = canvas);
}
