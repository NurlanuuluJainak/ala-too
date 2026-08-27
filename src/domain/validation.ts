import type {
  Lesson,
  Room,
  Section,
  Teacher,
  TeacherBlockedSlot,
  WeekDay,
} from '../types/domain';
import type { DragItem, DropEvaluation } from '../types/app';

export interface ScheduleContext {
  lessons: Lesson[];
  sections: Section[];
  teachers: Teacher[];
  rooms: Room[];
  teacherBlockedSlots: TeacherBlockedSlot[];
}

function teacherName(ctx: ScheduleContext, teacherId: string): string {
  return ctx.teachers.find((t) => t.id === teacherId)?.shortName ?? teacherId;
}

function roomName(ctx: ScheduleContext, roomId: string): string {
  return ctx.rooms.find((r) => r.id === roomId)?.name ?? roomId;
}

export function isTeacherBusy(
  ctx: ScheduleContext,
  teacherId: string,
  day: WeekDay,
  timeSlotId: string,
  excludeLessonId?: string,
): boolean {
  return ctx.lessons.some(
    (l) =>
      l.id !== excludeLessonId &&
      l.teacherId === teacherId &&
      l.day === day &&
      l.timeSlotId === timeSlotId,
  );
}

export function isRoomBusy(
  ctx: ScheduleContext,
  roomId: string,
  day: WeekDay,
  timeSlotId: string,
  excludeLessonId?: string,
): boolean {
  return ctx.lessons.some(
    (l) =>
      l.id !== excludeLessonId &&
      l.roomId === roomId &&
      l.day === day &&
      l.timeSlotId === timeSlotId,
  );
}

export function isTeacherBlocked(
  ctx: ScheduleContext,
  teacherId: string,
  day: WeekDay,
  timeSlotId: string,
): TeacherBlockedSlot | undefined {
  return ctx.teacherBlockedSlots.find(
    (b) => b.teacherId === teacherId && b.day === day && b.timeSlotId === timeSlotId,
  );
}

export function isCellOccupied(
  ctx: ScheduleContext,
  day: WeekDay,
  timeSlotId: string,
  excludeLessonId?: string,
): boolean {
  return ctx.lessons.some((l) => l.id !== excludeLessonId && l.day === day && l.timeSlotId === timeSlotId);
}

export function sectionHasLessonInSlot(
  ctx: ScheduleContext,
  sectionId: string,
  day: WeekDay,
  timeSlotId: string,
  excludeLessonId?: string,
): boolean {
  return ctx.lessons.some(
    (l) =>
      l.id !== excludeLessonId &&
      l.sectionId === sectionId &&
      l.day === day &&
      l.timeSlotId === timeSlotId,
  );
}

export function candidateRooms(
  ctx: ScheduleContext,
  section: Section,
  day: WeekDay,
  timeSlotId: string,
  excludeLessonId?: string,
): Room[] {
  return ctx.rooms
    .filter((r) => r.capacity >= section.studentsCount)
    .filter((r) => !isRoomBusy(ctx, r.id, day, timeSlotId, excludeLessonId))
    .sort((a, b) => {
      const aPreferred = a.type === section.preferredRoomType ? 0 : 1;
      const bPreferred = b.type === section.preferredRoomType ? 0 : 1;
      if (aPreferred !== bPreferred) return aPreferred - bPreferred;
      return a.capacity - b.capacity;
    });
}

export function availableTeachersFor(
  ctx: ScheduleContext,
  section: Section,
  day: WeekDay,
  timeSlotId: string,
  excludeLessonId?: string,
): string[] {
  return section.allowedTeacherIds.filter(
    (teacherId) =>
      !isTeacherBusy(ctx, teacherId, day, timeSlotId, excludeLessonId) &&
      !isTeacherBlocked(ctx, teacherId, day, timeSlotId),
  );
}

export function evaluateDrop(
  ctx: ScheduleContext,
  drag: DragItem,
  day: WeekDay,
  timeSlotId: string,
): DropEvaluation {
  if (drag.kind === 'lesson') {
    return evaluateLessonMove(ctx, drag.lessonId, day, timeSlotId);
  }
  return evaluateSectionDrop(ctx, drag.sectionId, day, timeSlotId);
}

function evaluateLessonMove(
  ctx: ScheduleContext,
  lessonId: string,
  day: WeekDay,
  timeSlotId: string,
): DropEvaluation {
  const lesson = ctx.lessons.find((l) => l.id === lessonId);
  if (!lesson) return { status: 'blocked', reasons: ['Занятие не найдено'] };

  const reasons: string[] = [];

  if (isCellOccupied(ctx, day, timeSlotId, lesson.id)) {
    reasons.push('Этот слот уже занят другим занятием');
  }
  if (isTeacherBusy(ctx, lesson.teacherId, day, timeSlotId, lesson.id)) {
    reasons.push(`Преподаватель ${teacherName(ctx, lesson.teacherId)} уже занят в этом слоте`);
  }
  if (isRoomBusy(ctx, lesson.roomId, day, timeSlotId, lesson.id)) {
    reasons.push(`Аудитория ${roomName(ctx, lesson.roomId)} уже занята в этом слоте`);
  }
  const blocked = isTeacherBlocked(ctx, lesson.teacherId, day, timeSlotId);
  if (blocked) {
    reasons.push(`Преподаватель ${teacherName(ctx, lesson.teacherId)} недоступен: ${blocked.reason}`);
  }
  if (sectionHasLessonInSlot(ctx, lesson.sectionId, day, timeSlotId, lesson.id)) {
    reasons.push('У секции уже есть занятие в этом слоте');
  }
  const section = ctx.sections.find((s) => s.id === lesson.sectionId);
  const room = ctx.rooms.find((r) => r.id === lesson.roomId);
  if (section && room && room.capacity < section.studentsCount) {
    reasons.push(
      `Вместимость аудитории ${room.name} (${room.capacity}) меньше числа студентов (${section.studentsCount})`,
    );
  }

  return reasons.length > 0
    ? { status: 'blocked', reasons }
    : { status: 'auto', reasons: [], suggestedTeacherId: lesson.teacherId, suggestedRoomId: lesson.roomId };
}

function evaluateSectionDrop(
  ctx: ScheduleContext,
  sectionId: string,
  day: WeekDay,
  timeSlotId: string,
): DropEvaluation {
  const section = ctx.sections.find((s) => s.id === sectionId);
  if (!section) return { status: 'blocked', reasons: ['Секция не найдена'] };

  const reasons: string[] = [];

  if (isCellOccupied(ctx, day, timeSlotId)) {
    reasons.push('Этот слот уже занят другим занятием');
  }
  if (sectionHasLessonInSlot(ctx, section.id, day, timeSlotId)) {
    reasons.push('У секции уже есть занятие в этом слоте');
  }

  if (section.teacherId) {
    if (isTeacherBusy(ctx, section.teacherId, day, timeSlotId)) {
      reasons.push(`Преподаватель ${teacherName(ctx, section.teacherId)} уже занят в этом слоте`);
    }
    const blocked = isTeacherBlocked(ctx, section.teacherId, day, timeSlotId);
    if (blocked) {
      reasons.push(`Преподаватель ${teacherName(ctx, section.teacherId)} недоступен: ${blocked.reason}`);
    }
  } else {
    const available = availableTeachersFor(ctx, section, day, timeSlotId);
    if (available.length === 0) {
      reasons.push('Нет доступного преподавателя для этой секции в данном слоте');
    }
  }

  const rooms = candidateRooms(ctx, section, day, timeSlotId);
  if (rooms.length === 0) {
    reasons.push('Нет свободной аудитории подходящей вместимости');
  }

  if (reasons.length > 0) {
    return { status: 'blocked', reasons };
  }

  if (section.teacherId) {
    return {
      status: 'auto',
      reasons: [],
      suggestedTeacherId: section.teacherId,
      suggestedRoomId: rooms[0]?.id,
    };
  }

  const available = availableTeachersFor(ctx, section, day, timeSlotId);
  return {
    status: 'manual',
    reasons: [],
    suggestedTeacherId: available.length === 1 ? available[0] : undefined,
    suggestedRoomId: rooms[0]?.id,
  };
}

export function describeAssignmentConflict(
  ctx: ScheduleContext,
  params: {
    sectionId: string;
    teacherId: string;
    roomId: string;
    day: WeekDay;
    timeSlotId: string;
    excludeLessonId?: string;
  },
): string[] {
  const { sectionId, teacherId, roomId, day, timeSlotId, excludeLessonId } = params;
  const reasons: string[] = [];

  if (isCellOccupied(ctx, day, timeSlotId, excludeLessonId)) {
    reasons.push('Этот слот уже занят другим занятием');
  }
  if (sectionHasLessonInSlot(ctx, sectionId, day, timeSlotId, excludeLessonId)) {
    reasons.push('У секции уже есть занятие в этом слоте');
  }
  if (isTeacherBusy(ctx, teacherId, day, timeSlotId, excludeLessonId)) {
    reasons.push(`Преподаватель ${teacherName(ctx, teacherId)} уже занят в этом слоте`);
  }
  if (isRoomBusy(ctx, roomId, day, timeSlotId, excludeLessonId)) {
    reasons.push(`Аудитория ${roomName(ctx, roomId)} уже занята в этом слоте`);
  }
  const blocked = isTeacherBlocked(ctx, teacherId, day, timeSlotId);
  if (blocked) {
    reasons.push(`Преподаватель ${teacherName(ctx, teacherId)} недоступен: ${blocked.reason}`);
  }
  const room = ctx.rooms.find((r) => r.id === roomId);
  const section = ctx.sections.find((s) => s.id === sectionId);
  if (room && section && room.capacity < section.studentsCount) {
    reasons.push(`Вместимость аудитории ${room.name} (${room.capacity}) меньше числа студентов (${section.studentsCount})`);
  }

  return reasons;
}

export function sectionProgress(ctx: ScheduleContext, section: Section) {
  const assigned = ctx.lessons.filter((l) => l.sectionId === section.id).length;
  const required = section.requiredLessonsPerWeek;
  const state: 'none' | 'partial' | 'full' = assigned === 0 ? 'none' : assigned >= required ? 'full' : 'partial';
  return { assigned, required, state };
}
