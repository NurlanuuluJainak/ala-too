import { useScheduleStore } from '../store/scheduleStore';

export function Toolbar() {
  const data = useScheduleStore((s) => s.data)!;
  const lessons = useScheduleStore((s) => s.lessons);
  const history = useScheduleStore((s) => s.history);
  const undo = useScheduleStore((s) => s.undo);
  const redo = useScheduleStore((s) => s.redo);

  const totalRequired = data.sections.reduce((sum, s) => sum + s.requiredLessonsPerWeek, 0);
  const totalAssigned = lessons.length;
  const unresolved = data.sections.filter((s) => {
    const assigned = lessons.filter((l) => l.sectionId === s.id).length;
    return assigned < s.requiredLessonsPerWeek;
  }).length;

  return (
    <header className="toolbar">
      <div className="toolbar__title">
        <h1>{data.meta.title}</h1>
        <span className="toolbar__stats">
          Распределено {totalAssigned} / {totalRequired} занятий · не завершено секций: {unresolved}
        </span>
      </div>
      <div className="toolbar__actions">
        <button type="button" className="btn" disabled={history.past.length === 0} onClick={undo} title="Ctrl+Z">
          ↶ Отменить
        </button>
        <button type="button" className="btn" disabled={history.future.length === 0} onClick={redo} title="Ctrl+Y">
          ↷ Повторить
        </button>
      </div>
    </header>
  );
}
