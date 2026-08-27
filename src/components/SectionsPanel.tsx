import { useDroppable } from '@dnd-kit/core';
import { useMemo } from 'react';
import { useScheduleStore } from '../store/scheduleStore';
import { SectionCard } from './SectionCard';

interface Props {
  onManualAssign: (sectionId: string) => void;
}

export function SectionsPanel({ onManualAssign }: Props) {
  const data = useScheduleStore((s) => s.data)!;
  const filters = useScheduleStore((s) => s.filters);
  const setSearch = useScheduleStore((s) => s.setSearch);
  const setTeacherFilter = useScheduleStore((s) => s.setTeacherFilter);
  const activeDrag = useScheduleStore((s) => s.activeDrag);

  const { setNodeRef, isOver } = useDroppable({
    id: 'unassign-zone',
    data: { type: 'unassign' },
  });

  const filteredSections = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return data.sections.filter((section) => {
      const course = data.courses.find((c) => c.id === section.courseId);
      const matchesSearch =
        !search ||
        section.code.toLowerCase().includes(search) ||
        (course?.name.toLowerCase().includes(search) ?? false);
      const matchesTeacher = !filters.teacherId || section.teacherId === filters.teacherId;
      return matchesSearch && matchesTeacher;
    });
  }, [data, filters]);

  const showUnassignZone = activeDrag?.kind === 'lesson';

  return (
    <aside className="sections-panel">
      <div className="sections-panel__filters">
        <input
          type="search"
          placeholder="Поиск секции или предмета…"
          value={filters.search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Поиск секций"
        />
        <select
          value={filters.teacherId ?? ''}
          onChange={(e) => setTeacherFilter(e.target.value || null)}
          aria-label="Фильтр по преподавателю"
        >
          <option value="">Все преподаватели</option>
          {data.teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.shortName}
            </option>
          ))}
        </select>
      </div>

      <div
        ref={setNodeRef}
        className={`unassign-zone${showUnassignZone ? ' unassign-zone--active' : ''}${isOver ? ' unassign-zone--over' : ''}`}
      >
        {showUnassignZone
          ? isOver
            ? 'Отпустите, чтобы снять занятие с расписания'
            : 'Перетащите сюда, чтобы снять занятие'
          : `Секции (${filteredSections.length})`}
      </div>

      <div className="sections-panel__list">
        {filteredSections.map((section) => {
          const course = data.courses.find((c) => c.id === section.courseId);
          const teacher = data.teachers.find((t) => t.id === section.teacherId);
          return (
            <SectionCard
              key={section.id}
              section={section}
              courseName={course?.name ?? section.courseId}
              teacherName={teacher?.shortName}
              onAssignClick={() => onManualAssign(section.id)}
            />
          );
        })}
        {filteredSections.length === 0 && (
          <div className="sections-panel__empty">Секции не найдены</div>
        )}
      </div>
    </aside>
  );
}
