import { useDraggable } from '@dnd-kit/core';
import type { Lesson } from '../types/domain';
import { useScheduleStore } from '../store/scheduleStore';

interface Props {
  lesson: Lesson;
  onEdit: () => void;
}

export function LessonCard({ lesson, onEdit }: Props) {
  const data = useScheduleStore((s) => s.data)!;
  const section = data.sections.find((s) => s.id === lesson.sectionId);
  const course = data.courses.find((c) => c.id === section?.courseId);
  const teacher = data.teachers.find((t) => t.id === lesson.teacherId);
  const room = data.rooms.find((r) => r.id === lesson.roomId);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lesson:${lesson.id}`,
    data: {
      kind: 'lesson',
      lessonId: lesson.id,
      sectionId: lesson.sectionId,
      fromDay: lesson.day,
      fromSlotId: lesson.timeSlotId,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`lesson-card${isDragging ? ' is-dragging' : ''}`}
      {...listeners}
      {...attributes}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit();
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
      title="Клик — изменить преподавателя/аудиторию. Перетащите — переместить."
    >
      <div className="lesson-card__code">{section?.code ?? lesson.sectionId}</div>
      <div className="lesson-card__course">{course?.name}</div>
      <div className="lesson-card__row">{teacher?.shortName ?? '—'}</div>
      <div className="lesson-card__row">{room?.name ?? '—'}</div>
    </div>
  );
}
