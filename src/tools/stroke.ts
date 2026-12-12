import type { NibLevel } from '../ink/fountain';
import { TEXTURES, type Grain } from '../ink/grain';
import { weightFor } from '../ink/render';
import { recognizeShape } from '../ink/shapes';
import type { Point, StrokeItem, ToolContext, ToolSession } from './types';

export function strokeSession(tool: StrokeItem['tool'], context: ToolContext, start: Point): ToolSession {
  const stroke: StrokeItem = {
    type: 'stroke',
    // randomUUID는 https가 아니면(와이파이 주소 접속) 없다.
    id: crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    tool,
    ...(tool === 'pencil' && { grain: context.variant as Grain }),
    ...(tool === 'pen' && { nib: context.variant as NibLevel }),
    color: context.color,
    size: context.size * ((tool === 'pencil' && TEXTURES[context.variant as Grain]?.thick) || 1),
    simulatePressure: context.simulatePressure,
    points: [start],
  };
  context.preview({ ...stroke, points: [...stroke.points] });

  return {
    // 만년필은 글씨용이라 보정하지 않는다.
    snap:
      tool === 'pen'
        ? undefined
        : () => {
            if (stroke.shape) return;
            const shape = recognizeShape(stroke.points);
            // ?pen 진단 화면에서 보정이 시도됐는지 확인할 수 있게 알린다.
            const detail = shape ? `성공 (점 ${shape.length}개)` : '도형 아님';
            document.dispatchEvent(new CustomEvent('diary:shape', { detail }));
            if (!shape) return;
            // 점을 바꾸기 전에, 손으로 쓴 굵기를 재어 둔다.
            const weight = weightFor(stroke);
            stroke.points = shape;
            stroke.shape = true;
            if (weight) stroke.weight = weight;
            context.preview({ ...stroke });
          },
    move(points) {
      if (stroke.shape) return;
      stroke.points.push(...points);
      context.preview({ ...stroke, points: [...stroke.points] });
    },
    end() {
      context.commit([...context.items, stroke]);
      context.preview(null);
    },
    cancel() {
      context.preview(null);
    },
  };
}
