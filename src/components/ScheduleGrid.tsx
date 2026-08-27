import { Fragment, useMemo } from 'react';
import { useScheduleStore } from '../store/scheduleStore';
import { groupLessonsByCell, WEEK_DAYS } from '../domain/schedule';
import { cellKey } from '../types/app';
import { GridCell } from './GridCell';

const DAY_LABELS: Record<string, string> = {
  MON: 'Пн',
  TUE: 'Вт',
  WED: 'Ср',
  THU: 'Чт',
  FRI: 'Пт',
};

interface Props {
  onEditLesson: (lessonId: string) => void;
}

export function ScheduleGrid({ onEditLesson }: Props) {
  const data = useScheduleStore((s) => s.data)!;
  const lessons = useScheduleStore((s) => s.lessons);
  const activeDrag = useScheduleStore((s) => s.activeDrag);
  const validityMap = useScheduleStore((s) => s.validityMap);

  const lessonsByCell = useMemo(() => groupLessonsByCell(lessons), [lessons]);
  const meta = data.meta.weekDays.reduce<Record<string, string>>((acc, d) => {
    acc[d.id] = d.label;
    return acc;
  }, {});

  return (
    <div className="schedule-grid-wrap">
      <div
        className="schedule-grid"
        style={{ gridTemplateColumns: `120px repeat(${WEEK_DAYS.length}, minmax(150px, 1fr))` }}
      >
        <div className="schedule-grid__corner" />
        {WEEK_DAYS.map((day) => (
          <div key={day} className="schedule-grid__day-head" title={meta[day]}>
            {DAY_LABELS[day] ?? day}
          </div>
        ))}

        {data.timeSlots.map((slot) => (
          <Fragment key={slot.id}>
            <div className="schedule-grid__time-head">
              <div>{slot.start}</div>
              <div className="schedule-grid__time-end">{slot.end}</div>
            </div>
            {WEEK_DAYS.map((day) => {
              const key = cellKey(day, slot.id);
              const lesson = lessonsByCell.get(key);
              const isOrigin =
                !!activeDrag &&
                activeDrag.kind === 'lesson' &&
                activeDrag.fromDay === day &&
                activeDrag.fromSlotId === slot.id;
              return (
                <GridCell
                  key={key}
                  day={day}
                  timeSlotId={slot.id}
                  lesson={lesson}
                  evaluation={validityMap[key]}
                  isDragActive={!!activeDrag}
                  isOrigin={isOrigin}
                  onEditLesson={onEditLesson}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
