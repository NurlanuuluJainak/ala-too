import { useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useScheduleStore } from './store/scheduleStore';
import { evaluateDrop } from './domain/validation';
import { WEEK_DAYS } from './domain/schedule';
import type { DragItem } from './types/app';
import { Toolbar } from './components/Toolbar';
import { SectionsPanel } from './components/SectionsPanel';
import { ScheduleGrid } from './components/ScheduleGrid';
import { DragGhost } from './components/DragGhost';
import { LessonEditorPopover } from './components/LessonEditorPopover';
import { ToastView } from './components/ToastView';

export default function App() {
  const status = useScheduleStore((s) => s.status);
  const error = useScheduleStore((s) => s.error);
  const load = useScheduleStore((s) => s.load);
  const data = useScheduleStore((s) => s.data);
  const lessons = useScheduleStore((s) => s.lessons);
  const startDrag = useScheduleStore((s) => s.startDrag);
  const attemptDrop = useScheduleStore((s) => s.attemptDrop);
  const unassignActiveDrag = useScheduleStore((s) => s.unassignActiveDrag);
  const endDrag = useScheduleStore((s) => s.endDrag);
  const openEditor = useScheduleStore((s) => s.openEditor);
  const undo = useScheduleStore((s) => s.undo);
  const redo = useScheduleStore((s) => s.redo);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor),
  );

  function handleDragStart(event: DragStartEvent) {
    const dragItem = event.active.data.current as DragItem | undefined;
    if (dragItem) startDrag(dragItem);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { over } = event;
    if (!over) {
      endDrag();
      return;
    }
    const overData = over.data.current as { type: 'cell' | 'unassign'; day?: string; timeSlotId?: string } | undefined;
    if (overData?.type === 'unassign') {
      unassignActiveDrag();
      return;
    }
    if (overData?.type === 'cell' && overData.day && overData.timeSlotId) {
      attemptDrop(overData.day as (typeof WEEK_DAYS)[number], overData.timeSlotId);
      return;
    }
    endDrag();
  }

  function handleEditLesson(lessonId: string) {
    const lesson = lessons.find((l) => l.id === lessonId);
    if (!lesson) return;
    openEditor({
      mode: 'edit',
      day: lesson.day,
      timeSlotId: lesson.timeSlotId,
      sectionId: lesson.sectionId,
      lessonId: lesson.id,
      lockCell: true,
    });
  }

  function handleManualAssign(sectionId: string) {
    if (!data) return;
    const section = data.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const ctx = {
      lessons,
      sections: data.sections,
      teachers: data.teachers,
      rooms: data.rooms,
      teacherBlockedSlots: data.teacherBlockedSlots,
    };

    let best: { day: (typeof WEEK_DAYS)[number]; timeSlotId: string; teacherId?: string; roomId?: string } | null = null;
    outer: for (const day of WEEK_DAYS) {
      for (const slot of data.timeSlots) {
        const evaluation = evaluateDrop(ctx, { kind: 'section', sectionId }, day, slot.id);
        if (evaluation.status !== 'blocked') {
          best = {
            day,
            timeSlotId: slot.id,
            teacherId: evaluation.suggestedTeacherId,
            roomId: evaluation.suggestedRoomId,
          };
          break outer;
        }
      }
    }

    const fallbackDay = WEEK_DAYS[0];
    const fallbackSlot = data.timeSlots[0].id;
    openEditor({
      mode: 'create',
      day: best?.day ?? fallbackDay,
      timeSlotId: best?.timeSlotId ?? fallbackSlot,
      sectionId,
      suggestedTeacherId: best?.teacherId,
      suggestedRoomId: best?.roomId,
      lockCell: false,
    });
  }

  if (status === 'loading' || status === 'idle') {
    return (
      <div className="screen-center">
        <div className="spinner" />
        <p>Загружаем расписание…</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="screen-center">
        <p className="error-text">{error}</p>
        <button type="button" className="btn btn--primary" onClick={load}>
          Повторить
        </button>
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={endDrag}>
      <div className="app-layout">
        <Toolbar />
        <div className="app-body">
          <SectionsPanel onManualAssign={handleManualAssign} />
          <ScheduleGrid onEditLesson={handleEditLesson} />
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        <DragGhost />
      </DragOverlay>
      <LessonEditorPopover />
      <ToastView />
    </DndContext>
  );
}
