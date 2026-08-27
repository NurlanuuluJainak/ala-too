import { useDraggable } from '@dnd-kit/core';
import type { Section } from '../types/domain';
import { useScheduleStore } from '../store/scheduleStore';
import { sectionProgress } from '../domain/validation';

interface Props {
  section: Section;
  courseName: string;
  teacherName: string | undefined;
  onAssignClick: () => void;
}

export function SectionCard({ section, courseName, teacherName, onAssignClick }: Props) {
  const data = useScheduleStore((s) => s.data)!;
  const lessons = useScheduleStore((s) => s.lessons);
  const { assigned, required, state } = sectionProgress(
    { lessons, sections: data.sections, teachers: data.teachers, rooms: data.rooms, teacherBlockedSlots: data.teacherBlockedSlots },
    section,
  );

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `section:${section.id}`,
    data: { kind: 'section', sectionId: section.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`section-card progress-${state}${isDragging ? ' is-dragging' : ''}`}
      {...listeners}
      {...attributes}
      tabIndex={0}
    >
      <div className="section-card__main">
        <div className="section-card__head">
          <span className="section-card__code">{section.code}</span>
          <span className={`section-card__badge badge-${state}`}>
            {assigned} / {required}
          </span>
        </div>
        <div className="section-card__course">{courseName}</div>
        <div className="section-card__meta">
          <span>{teacherName ?? 'Преподаватель не назначен'}</span>
          <span>· {section.studentsCount} студ.</span>
        </div>
        <div className="section-card__progress-track">
          <div
            className={`section-card__progress-fill fill-${state}`}
            style={{ width: `${Math.min(100, (assigned / required) * 100)}%` }}
          />
        </div>
      </div>
      <button
        type="button"
        className="section-card__assign-btn"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onAssignClick}
        title="Назначить занятие без Drag & Drop"
      >
        + Слот
      </button>
    </div>
  );
}
