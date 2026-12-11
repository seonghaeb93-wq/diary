import type { Grain } from '../ink/grain';
import { recognizeShape } from '../ink/shapes';
import type { Point, StrokeItem, ToolContext, ToolSession } from './types';

export function strokeSession(tool: StrokeItem['tool'], context: ToolContext, start: Point): ToolSession {
  const stroke: StrokeItem = {
    type: 'stroke',
    // randomUUID는 https가 아니면(와이파이 주소 접속) 없다.
    id: crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    tool,
    ...(tool === 'pencil' && { grain: context.variant as Grain }),
    color: context.color,
    size: context.size,
    simulatePressure: context.simulatePressure,
    points: [start],
  };
  context.preview({ ...stroke, points: [...stroke.points] });

  return {
    // 연필을 뺀 펜과 형광펜만 도형 보정을 한다.
    snap:
      tool === 'pencil'
        ? undefined
        : () => {
            const shape = !stroke.shape && recognizeShape(stroke.points);
            if (!shape) return;
            stroke.points = shape;
            stroke.shape = true;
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
