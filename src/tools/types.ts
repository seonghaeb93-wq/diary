import type { LucideIcon } from 'lucide-react';
import type { NibLevel } from '../ink/fountain';
import type { Grain } from '../ink/grain';

export type Point = [x: number, y: number, pressure: number];

export interface StrokeItem {
  type: 'stroke';
  id: string;
  tool: 'pen' | 'pencil' | 'highlighter';
  /** 연필 질감 */
  grain?: Grain;
  /** 만년필 필압 세기. 없으면 'soft' */
  nib?: NibLevel;
  color: string;
  size: number;
  /** 마우스처럼 필압이 없는 입력 */
  simulatePressure: boolean;
  points: Point[];
  /** 도형으로 보정한 획. 점이 꼭짓점이며 곧은 선으로 그린다. */
  shape?: boolean;
}

/** 저장되는 모든 항목. 새 종류(스티커 등)는 type 값을 달리해 여기에 더한다. */
export type Item = StrokeItem;

export interface ToolContext {
  /** 시작 시점의 항목 */
  items: Item[];
  color: string;
  size: number;
  /** 도구에서 고른 종류 */
  variant?: string;
  simulatePressure: boolean;
  /** 그리는 중인 항목 표시 */
  preview(item: Item | null): void;
  /** 저장 전 임시 상태 표시(지우개) */
  draft(items: Item[] | null): void;
  /** 저장. 되돌리기 한 단계가 된다. */
  commit(items: Item[]): void;
}

export interface ToolSession {
  move(points: Point[]): void;
  end(): void;
  /** 그리다 멈추면 도형으로 보정 */
  snap?(): void;
  /** 저장하지 않고 버린다 */
  cancel(): void;
}

interface ToolBase {
  id: string;
  label: string;
  icon: LucideIcon;
  /** 도구 모음에서 같은 묶음끼리 붙여 놓는다 */
  group: string;
}

/** 화면에 대고 쓰는 도구 */
export interface PointerTool extends ToolBase {
  kind: 'pointer';
  palette?: 'penColors' | 'highlighterColors';
  sizes: number[];
  defaultSize: number;
  /** 같은 도구 안에서 고르는 종류. 첫 번째가 기본값 */
  variants?: { id: string; label: string }[];
  /** 도구 아래 작은 창에서 고른다. 'all'은 종류와 굵기, 'variants'는 종류만(굵기는 도구 모음에) */
  popover?: 'all' | 'variants';
  start(context: ToolContext, point: Point): ToolSession;
}

/** 누르면 바로 실행되는 버튼 */
export interface ActionTool extends ToolBase {
  kind: 'action';
  run(app: AppActions): void;
  active?(app: AppActions): boolean;
  disabled?(app: AppActions): boolean;
  hidden?(app: AppActions): boolean;
}

export interface AppActions {
  undo(): void;
  redo(): void;
  canUndo: boolean;
  canRedo: boolean;
  mouseWrites: boolean;
  toggleMouseWrites(): void;
  canInstall: boolean;
  install(): void;
  exportBackup(): void;
  importBackup(): void;
}

export type Tool = PointerTool | ActionTool;
