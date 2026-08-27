import type { RoomType, WeekDay } from './domain';

export type CellKey = `${WeekDay}__${string}`;

export function cellKey(day: WeekDay, timeSlotId: string): CellKey {
  return `${day}__${timeSlotId}`;
}

export type DragItem =
  | { kind: 'section'; sectionId: string }
  | { kind: 'lesson'; lessonId: string; sectionId: string; fromDay: WeekDay; fromSlotId: string };

export type DropStatus = 'auto' | 'manual' | 'blocked';

export interface DropEvaluation {
  status: DropStatus;
  reasons: string[];
  suggestedTeacherId?: string;
  suggestedRoomId?: string;
}

export interface EditorState {
  mode: 'create' | 'edit';
  day: WeekDay;
  timeSlotId: string;
  sectionId: string;
  lessonId?: string;
  suggestedTeacherId?: string;
  suggestedRoomId?: string;
  lockCell: boolean;
}

export interface ToastState {
  id: number;
  tone: 'error' | 'info' | 'success';
  message: string;
}

export interface Filters {
  search: string;
  teacherId: string | null;
  roomType: RoomType | null;
}
