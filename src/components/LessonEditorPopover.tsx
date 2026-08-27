import { useMemo, useState } from 'react';
import { useScheduleStore } from '../store/scheduleStore';
import { availableTeachersFor, candidateRooms, type ScheduleContext } from '../domain/validation';
import { WEEK_DAYS } from '../domain/schedule';
import type { WeekDay } from '../types/domain';

const DAY_LABELS: Record<WeekDay, string> = {
  MON: 'Понедельник',
  TUE: 'Вторник',
  WED: 'Среда',
  THU: 'Четверг',
  FRI: 'Пятница',
};

export function LessonEditorPopover() {
  const editor = useScheduleStore((s) => s.editor);
  const data = useScheduleStore((s) => s.data);
  const lessons = useScheduleStore((s) => s.lessons);
  const closeEditor = useScheduleStore((s) => s.closeEditor);
  const updateEditorCell = useScheduleStore((s) => s.updateEditorCell);
  const saveEditor = useScheduleStore((s) => s.saveEditor);
  const removeLesson = useScheduleStore((s) => s.removeLesson);

  const section = editor && data ? data.sections.find((s) => s.id === editor.sectionId) : undefined;
  const existingLesson = editor?.lessonId ? lessons.find((l) => l.id === editor.lessonId) : undefined;

  const resetKey = editor ? `${editor.sectionId}|${editor.day}|${editor.timeSlotId}|${editor.lessonId ?? ''}` : '';
  const [loadedKey, setLoadedKey] = useState(resetKey);
  const [teacherId, setTeacherId] = useState<string>('');
  const [roomId, setRoomId] = useState<string>('');

  if (editor && resetKey !== loadedKey) {
    setLoadedKey(resetKey);
    setTeacherId(existingLesson?.teacherId ?? editor.suggestedTeacherId ?? '');
    setRoomId(existingLesson?.roomId ?? editor.suggestedRoomId ?? '');
  }

  const ctx: ScheduleContext | null = useMemo(() => {
    if (!data) return null;
    return {
      lessons,
      sections: data.sections,
      teachers: data.teachers,
      rooms: data.rooms,
      teacherBlockedSlots: data.teacherBlockedSlots,
    };
  }, [data, lessons]);

  if (!editor || !data || !ctx || !section) return null;

  const teacherOptions = availableTeachersFor(ctx, section, editor.day, editor.timeSlotId, editor.lessonId)
    .map((id) => data.teachers.find((t) => t.id === id)!)
    .filter(Boolean);
  const roomOptions = candidateRooms(ctx, section, editor.day, editor.timeSlotId, editor.lessonId);

  const course = data.courses.find((c) => c.id === section.courseId);
  const canSave = !!teacherId && !!roomId;

  return (
    <div className="modal-backdrop" onClick={closeEditor}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className="modal__title">
          {editor.mode === 'create' ? 'Новое занятие' : 'Изменить занятие'}
        </h2>
        <div className="modal__section-info">
          <div className="modal__section-code">{section.code}</div>
          <div className="modal__section-course">{course?.name}</div>
          <div className="modal__section-meta">{section.studentsCount} студентов</div>
        </div>

        <div className="modal__field-row">
          <label>
            День
            <select
              value={editor.day}
              disabled={editor.lockCell}
              onChange={(e) => updateEditorCell(e.target.value as WeekDay, editor.timeSlotId)}
            >
              {WEEK_DAYS.map((d) => (
                <option key={d} value={d}>
                  {DAY_LABELS[d]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Время
            <select
              value={editor.timeSlotId}
              disabled={editor.lockCell}
              onChange={(e) => updateEditorCell(editor.day, e.target.value)}
            >
              {data.timeSlots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.start}–{slot.end}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="modal__field">
          Преподаватель
          <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
            <option value="" disabled>
              Выберите преподавателя
            </option>
            {teacherOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.shortName}
              </option>
            ))}
          </select>
          {teacherOptions.length === 0 && (
            <span className="modal__hint modal__hint--error">Нет доступных преподавателей в этом слоте</span>
          )}
        </label>

        <label className="modal__field">
          Аудитория
          <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            <option value="" disabled>
              Выберите аудиторию
            </option>
            {roomOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} · {r.capacity} мест · {r.type === 'COMPUTER_LAB' ? 'лаб.' : 'лекц.'}
              </option>
            ))}
          </select>
          {roomOptions.length === 0 && (
            <span className="modal__hint modal__hint--error">Нет свободной подходящей аудитории</span>
          )}
        </label>

        <div className="modal__actions">
          {editor.mode === 'edit' && editor.lessonId && (
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => removeLesson(editor.lessonId!)}
            >
              Удалить занятие
            </button>
          )}
          <div className="modal__actions-right">
            <button type="button" className="btn" onClick={closeEditor}>
              Отмена
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!canSave}
              onClick={() => saveEditor(teacherId, roomId)}
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
