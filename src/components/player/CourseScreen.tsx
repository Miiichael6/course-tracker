import type { Course } from "../../types";
import Icon from "../Icon";

interface Props {
  course: Course;
  onBack: () => void;
}

// Temporary course view; replaced by the full player in task 03.
export default function CourseScreen({ course, onBack }: Props) {
  return (
    <div className="course-screen">
      <header className="topbar">
        <button className="topbar__back" onClick={onBack} title="Volver a la biblioteca">
          <Icon name="back" />
        </button>
        <h1 className="topbar__title">{course.title}</h1>
      </header>
      <main className="course-screen__body">
        <p className="muted">
          {course.sections.length} secciones · {course.totalLectures} clases
        </p>
        <ol className="course-screen__sections">
          {course.sections.map((section) => (
            <li key={section.id}>
              <strong>
                Sección {section.index}: {section.title}
              </strong>
              <span className="muted"> · {section.lectures.length} clases</span>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
