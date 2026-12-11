import type { Point, StrokeItem, ToolContext, ToolSession } from './types';

export function strokeSession(tool: StrokeItem['tool'], context: ToolContext, start: Point): ToolSession {
  const stroke: StrokeItem = {
    type: 'stroke',
    // randomUUID는 https가 아니면(와이파이 주소 접속) 없다.
    id: crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    tool,
    ...(context.grain && { grain: context.grain }),
    color: context.color,
    size: context.size,
    simulatePressure: context.simulatePressure,
    points: [start],
  };
  context.preview({ ...stroke, points: [...stroke.points] });

  return {
    move(points) {
      stroke.points.push(...points);
      context.preview({ ...stroke, points: [...stroke.points] });
    },
    end() {
      context.commit([...context.items, stroke]);
      context.preview(null);
    },
  };
}
