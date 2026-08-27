import { create } from 'zustand';
import type { Lesson, ScheduleMockData, WeekDay } from '../types/domain';
import type { DragItem, DropEvaluation, EditorState, Filters, ToastState } from '../types/app';
import { cellKey } from '../types/app';
import { fetchScheduleData } from '../mock/scheduleService';
import { describeAssignmentConflict, evaluateDrop, type ScheduleContext } from '../domain/validation';
import { WEEK_DAYS } from '../domain/schedule';

const HISTORY_LIMIT = 50;

let toastSeq = 0;
let lessonSeq = 1;

interface ScheduleStore {
  status: 'idle' | 'loading' | 'error' | 'ready';
  error: string | null;
  data: ScheduleMockData | null;
  lessons: Lesson[];

  history: { past: Lesson[][]; future: Lesson[][] };
  activeDrag: DragItem | null;
  validityMap: Record<string, DropEvaluation>;
  toast: ToastState | null;
  editor: EditorState | null;
  filters: Filters;

  load: () => Promise<void>;
  startDrag: (item: DragItem) => void;
  endDrag: () => void;
  attemptDrop: (day: WeekDay, timeSlotId: string) => void;
  unassignActiveDrag: () => void;
  removeLesson: (lessonId: string) => void;
  openEditor: (editor: EditorState) => void;
  updateEditorCell: (day: WeekDay, timeSlotId: string) => void;
  closeEditor: () => void;
  saveEditor: (teacherId: string, roomId: string) => void;
  undo: () => void;
  redo: () => void;
  setSearch: (value: string) => void;
  setTeacherFilter: (value: string | null) => void;
  dismissToast: () => void;
  showToast: (tone: ToastState['tone'], message: string) => void;
}

export const useScheduleStore = create<ScheduleStore>((set, get) => ({
  status: 'idle',
  error: null,
  data: null,
  lessons: [],
  history: { past: [], future: [] },
  activeDrag: null,
  validityMap: {},
  toast: null,
  editor: null,
  filters: { search: '', teacherId: null, roomType: null },

  load: async () => {
    set({ status: 'loading', error: null });
    try {
      const data = await fetchScheduleData();
      lessonSeq = data.lessons.length + 1;
      set({ status: 'ready', data, lessons: data.lessons });
    } catch {
      set({ status: 'error', error: 'Не удалось загрузить данные расписания' });
    }
  },

  startDrag: (item) => {
    const { data, lessons } = get();
    if (!data) return;
    const ctx = buildContext(data, lessons);
    const validityMap: Record<string, DropEvaluation> = {};
    for (const day of WEEK_DAYS) {
      for (const slot of data.timeSlots) {
        validityMap[cellKey(day, slot.id)] = evaluateDrop(ctx, item, day, slot.id);
      }
    }
    set({ activeDrag: item, validityMap });
  },

  endDrag: () => set({ activeDrag: null, validityMap: {} }),

  attemptDrop: (day, timeSlotId) => {
    const { activeDrag, data, lessons } = get();
    if (!activeDrag || !data) return;
    const ctx = buildContext(data, lessons);
    const evaluation = evaluateDrop(ctx, activeDrag, day, timeSlotId);

    if (evaluation.status === 'blocked') {
      get().showToast('error', evaluation.reasons.join('. '));
      get().endDrag();
      return;
    }

    if (activeDrag.kind === 'lesson') {
      if (activeDrag.fromDay === day && activeDrag.fromSlotId === timeSlotId) {
        get().endDrag();
        return;
      }
      pushHistory(set, get);
      set((s) => ({
        lessons: s.lessons.map((l) =>
          l.id === activeDrag.lessonId ? { ...l, day, timeSlotId } : l,
        ),
      }));
      get().endDrag();
      return;
    }

    if (evaluation.status === 'auto') {
      const section = data.sections.find((s) => s.id === activeDrag.sectionId)!;
      pushHistory(set, get);
      const newLesson: Lesson = {
        id: `L_${lessonSeq++}`,
        sectionId: section.id,
        teacherId: evaluation.suggestedTeacherId!,
        roomId: evaluation.suggestedRoomId!,
        day,
        timeSlotId,
      };
      set((s) => ({ lessons: [...s.lessons, newLesson] }));
      get().endDrag();
      return;
    }

    get().openEditor({
      mode: 'create',
      day,
      timeSlotId,
      sectionId: activeDrag.sectionId,
      suggestedTeacherId: evaluation.suggestedTeacherId,
      suggestedRoomId: evaluation.suggestedRoomId,
      lockCell: true,
    });
    get().endDrag();
  },

  unassignActiveDrag: () => {
    const { activeDrag } = get();
    if (!activeDrag) return;
    if (activeDrag.kind === 'lesson') {
      get().removeLesson(activeDrag.lessonId);
    }
    get().endDrag();
  },

  removeLesson: (lessonId) => {
    pushHistory(set, get);
    set((s) => ({ lessons: s.lessons.filter((l) => l.id !== lessonId) }));
    if (get().editor?.lessonId === lessonId) get().closeEditor();
  },

  openEditor: (editor) => set({ editor }),
  updateEditorCell: (day, timeSlotId) =>
    set((s) => ({ editor: s.editor ? { ...s.editor, day, timeSlotId } : null })),
  closeEditor: () => set({ editor: null }),

  saveEditor: (teacherId, roomId) => {
    const { editor, data, lessons } = get();
    if (!editor || !data) return;
    const ctx = buildContext(data, lessons);

    const conflictReasons = describeAssignmentConflict(ctx, {
      sectionId: editor.sectionId,
      teacherId,
      roomId,
      day: editor.day,
      timeSlotId: editor.timeSlotId,
      excludeLessonId: editor.lessonId,
    });
    if (conflictReasons.length > 0) {
      get().showToast('error', conflictReasons.join('. '));
      return;
    }

    pushHistory(set, get);
    if (editor.mode === 'create') {
      const newLesson: Lesson = {
        id: `L_${lessonSeq++}`,
        sectionId: editor.sectionId,
        teacherId,
        roomId,
        day: editor.day,
        timeSlotId: editor.timeSlotId,
      };
      set((s) => ({ lessons: [...s.lessons, newLesson] }));
    } else if (editor.lessonId) {
      set((s) => ({
        lessons: s.lessons.map((l) =>
          l.id === editor.lessonId ? { ...l, teacherId, roomId } : l,
        ),
      }));
    }
    get().closeEditor();
  },

  undo: () => {
    const { history, lessons } = get();
    const previous = history.past.at(-1);
    if (!previous) return;
    set({
      lessons: previous,
      history: {
        past: history.past.slice(0, -1),
        future: [lessons, ...history.future].slice(0, HISTORY_LIMIT),
      },
    });
  },

  redo: () => {
    const { history, lessons } = get();
    const next = history.future[0];
    if (!next) return;
    set({
      lessons: next,
      history: {
        past: [...history.past, lessons].slice(-HISTORY_LIMIT),
        future: history.future.slice(1),
      },
    });
  },

  setSearch: (value) => set((s) => ({ filters: { ...s.filters, search: value } })),
  setTeacherFilter: (value) => set((s) => ({ filters: { ...s.filters, teacherId: value } })),

  dismissToast: () => set({ toast: null }),
  showToast: (tone, message) => set({ toast: { id: ++toastSeq, tone, message } }),
}));

function buildContext(data: ScheduleMockData, lessons: Lesson[]): ScheduleContext {
  return {
    lessons,
    sections: data.sections,
    teachers: data.teachers,
    rooms: data.rooms,
    teacherBlockedSlots: data.teacherBlockedSlots,
  };
}

function pushHistory(
  set: (partial: Partial<ScheduleStore>) => void,
  get: () => ScheduleStore,
) {
  const { history, lessons } = get();
  set({
    history: { past: [...history.past, lessons].slice(-HISTORY_LIMIT), future: [] },
  });
}
