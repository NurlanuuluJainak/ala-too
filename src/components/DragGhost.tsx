import { useScheduleStore } from '../store/scheduleStore';

export function DragGhost() {
  const activeDrag = useScheduleStore((s) => s.activeDrag);
  const data = useScheduleStore((s) => s.data);
  const lessons = useScheduleStore((s) => s.lessons);

  if (!activeDrag || !data) return null;

  if (activeDrag.kind === 'section') {
    const section = data.sections.find((s) => s.id === activeDrag.sectionId);
    const course = data.courses.find((c) => c.id === section?.courseId);
    return (
      <div className="drag-ghost">
        <div className="drag-ghost__code">{section?.code}</div>
        <div className="drag-ghost__sub">{course?.name}</div>
      </div>
    );
  }

  const lesson = lessons.find((l) => l.id === activeDrag.lessonId);
  const section = data.sections.find((s) => s.id === activeDrag.sectionId);
  const teacher = data.teachers.find((t) => t.id === lesson?.teacherId);
  const room = data.rooms.find((r) => r.id === lesson?.roomId);
  return (
    <div className="drag-ghost">
      <div className="drag-ghost__code">{section?.code}</div>
      <div className="drag-ghost__sub">
        {teacher?.shortName} · {room?.name}
      </div>
    </div>
  );
}
