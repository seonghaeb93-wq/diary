import type { Point, StrokeItem, ToolContext, ToolSession } from './types';

export function strokeSession(tool: StrokeItem['tool'], context: ToolContext, start: Point): ToolSession {
  const stroke: StrokeItem = {
    type: 'stroke',
    id: crypto.randomUUID(),
    tool,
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
