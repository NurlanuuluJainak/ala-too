import { useDroppable } from '@dnd-kit/core';
import type { Lesson, WeekDay } from '../types/domain';
import type { DropEvaluation } from '../types/app';
import { LessonCard } from './LessonCard';

interface Props {
  day: WeekDay;
  timeSlotId: string;
  lesson: Lesson | undefined;
  evaluation: DropEvaluation | undefined;
  isDragActive: boolean;
  isOrigin: boolean;
  onEditLesson: (lessonId: string) => void;
}

export function GridCell({ day, timeSlotId, lesson, evaluation, isDragActive, isOrigin, onEditLesson }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell:${day}__${timeSlotId}`,
    data: { type: 'cell', day, timeSlotId },
    disabled: !isDragActive || isOrigin,
  });

  let statusClass = '';
  if (isDragActive && !isOrigin && evaluation) {
    statusClass = ` cell-${evaluation.status}`;
  }
  if (isOrigin) statusClass += ' cell-origin';
  if (isOver && evaluation?.status !== 'blocked') statusClass += ' cell-over';
  if (isOver && evaluation?.status === 'blocked') statusClass += ' cell-over-blocked';

  return (
    <div
      ref={setNodeRef}
      className={`grid-cell${statusClass}`}
      title={isDragActive && evaluation?.reasons.length ? evaluation.reasons.join('. ') : undefined}
    >
      {lesson ? <LessonCard lesson={lesson} onEdit={() => onEditLesson(lesson.id)} /> : null}
    </div>
  );
}
