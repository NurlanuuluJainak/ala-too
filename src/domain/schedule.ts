import type { Lesson, ScheduleMockData, WeekDay } from '../types/domain';
import { cellKey, type CellKey } from '../types/app';

export function groupLessonsByCell(lessons: Lesson[]): Map<CellKey, Lesson> {
  const map = new Map<CellKey, Lesson>();
  for (const lesson of lessons) {
    map.set(cellKey(lesson.day, lesson.timeSlotId), lesson);
  }
  return map;
}

export function courseFor(data: ScheduleMockData, courseId: string) {
  return data.courses.find((c) => c.id === courseId);
}

export function teacherFor(data: ScheduleMockData, teacherId: string | null | undefined) {
  if (!teacherId) return undefined;
  return data.teachers.find((t) => t.id === teacherId);
}

export function roomFor(data: ScheduleMockData, roomId: string) {
  return data.rooms.find((r) => r.id === roomId);
}

export const WEEK_DAYS: WeekDay[] = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
