import type { Grain } from '../ink/grain';
import { recognizeShape, recognizeStarFromLines } from '../ink/shapes';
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
  /** 별로 합쳐지면서 없어지는 앞의 직선 수 */
  let merged = 0;

  return {
    // 연필을 뺀 펜과 형광펜만 도형 보정을 한다.
    snap:
      tool === 'pencil'
        ? undefined
        : () => {
            if (stroke.shape) return;
            const previous = context.items.slice(-4).filter((item) => item.tool === tool);
            const star = recognizeStarFromLines([...previous.map((item) => item.points), stroke.points]);
            if (star) {
              merged = 4;
              // 앞의 네 획을 가린 채 별을 미리 보여 준다.
              context.draft(context.items.slice(0, -4));
            }
            const shape = star ?? recognizeShape(stroke.points);
            // ?pen 진단 화면에서 보정이 시도됐는지 확인할 수 있게 알린다.
            const detail = shape ? `성공 (점 ${shape.length}개)` : '도형 아님';
            document.dispatchEvent(new CustomEvent('diary:shape', { detail }));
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
      context.commit([...context.items.slice(0, context.items.length - merged), stroke]);
      context.draft(null);
      context.preview(null);
    },
    cancel() {
      context.draft(null);
      context.preview(null);
    },
  };
}
