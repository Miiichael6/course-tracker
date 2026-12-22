import assert from "node:assert/strict";
import { test } from "node:test";
import type { Course, Lecture, Section } from "../types.ts";
import { filterSections, flattenLectures } from "./course.ts";
import {
  completedBySubject,
  courseSubjects,
  detectSubject,
  filterBySubjects,
  knownSubjects,
  neighborsInSubjects,
  normalizeSubject,
  subjectColors,
  subjectFromName,
  SUBJECT_COLORS,
  withSubject,
} from "./subjects.ts";

function lecture(id: string): Lecture {
  const file = id.split("/").pop()!;
  return {
    id,
    index: 0,
    title: file.replace(/\.[^.]+$/, ""),
    kind: "video",
    path: id,
    ext: "mp4",
    subtitles: [],
    transcript: null,
    resources: [],
  };
}

function section(id: string, files: string[]): Section {
  return { id, index: 0, title: id, lectures: files.map((file) => lecture(`${id}/${file}`)), resources: [] };
}

function course(sections: Section[]): Course {
  return { id: "c", title: "Ciclo", root: "C:/ciclo", sections, totalLectures: 0 };
}

/** 5 weeks × 3 subjects, named in several ways. */
function cycle(): Course {
  return course(
    [1, 2, 3, 4, 5].map((week) =>
      section(`Semana ${week}`, [
        `Comunicación semana ${week}.mp4`,
        `S0${week} - Matemáticas.mp4`,
        `Clase ${week} ciencia.mp4`,
      ]),
    ),
  );
}

test("takes the subject out of the lecture name", () => {
  assert.equal(subjectFromName("Comunicación semana 1"), "Comunicación");
  assert.equal(subjectFromName("S03 - Matemáticas"), "Matemáticas");
  assert.equal(subjectFromName("Clase 2 Ciencia"), "Ciencia");
  assert.equal(subjectFromName("Historia del Perú (Sem. 4) parte 2"), "Historia del Perú");
  assert.equal(subjectFromName("Semana 1"), null);
});

test("a subfolder inside the week is the subject", () => {
  const week = section("Semana 1", ["Matemáticas/clase 1.mp4", "Comunicación semana 1.mp4"]);
  assert.equal(detectSubject(week.lectures[0], week), "Matemáticas");
  assert.equal(detectSubject(week.lectures[1], week), "Comunicación");
});

test("groups names regardless of accents and case", () => {
  assert.equal(normalizeSubject("Matemáticas"), normalizeSubject("matematicas"));
  const mixed = course([
    section("Semana 1", ["Matemáticas semana 1.mp4"]),
    section("Semana 2", ["matematicas semana 2.mp4"]),
    section("Semana 3", ["Matemáticas semana 3.mp4"]),
  ]);
  assert.deepEqual(courseSubjects(mixed, {}).list, [{ name: "Matemáticas", lectures: 3 }]);
});

test("groups names that differ in filler words, plurals or a duration", () => {
  const variants = [
    ["Sistemas de Gestión de Datos", "Sistema Gestion de datos"],
    ["Matemática Aplicada a la Ciencia de Datos", "Matematica aplicada a ciencia de datos"],
    ["Técnicas Analíticas para Negocios", "Técnicas Analíticas para los Negocios"],
  ];
  for (const [one, other] of variants) assert.equal(normalizeSubject(one), normalizeSubject(other));
  assert.notEqual(normalizeSubject("Sistemas de Información"), normalizeSubject("Sistemas de Gestión de Datos"));
  assert.notEqual(normalizeSubject("Química A"), normalizeSubject("Química B"));
  assert.equal(subjectFromName("Sistemas de Gestión de Datos 00m00s 1h27m29s"), "Sistemas de Gestión de Datos");
  assert.equal(subjectFromName("Metodología 5S"), "Metodología 5S");
});

test("a cycle gets the subject of every lecture", () => {
  const subjects = courseSubjects(cycle(), {});
  assert.deepEqual(subjects.list, [
    { name: "Comunicación", lectures: 5 },
    { name: "Matemáticas", lectures: 5 },
    { name: "Ciencia", lectures: 5 },
  ]);
  assert.equal(subjects.byLecture.get("Semana 3/S03 - Matemáticas.mp4"), "Matemáticas");
});

test("a normal course, without repeated subjects, gets none", () => {
  const normal = course([
    section("01 Introducción", ["001 Bienvenida.mp4", "002 Instalación.mp4"]),
    section("02 Componentes", ["003 Props.mp4", "004 Estado.mp4", "005 Introducción.mp4"]),
  ]);
  assert.equal(courseSubjects(normal, {}).list.length, 0);
});

test("a manual subject wins over the detected one, and '' leaves the lecture without one", () => {
  const id = "Semana 1/Clase 1 ciencia.mp4";
  const subjects = courseSubjects(cycle(), { [id]: "Biología", "Semana 2/Clase 2 ciencia.mp4": "" });
  assert.equal(subjects.byLecture.get(id), "Biología");
  assert.equal(subjects.byLecture.has("Semana 2/Clase 2 ciencia.mp4"), false);
});

test("a manual subject shows even in a normal course", () => {
  const normal = course([section("01 Intro", ["001 Bienvenida.mp4", "002 Instalación.mp4"])]);
  const subjects = courseSubjects(normal, { "01 Intro/001 Bienvenida.mp4": "Repaso" });
  assert.deepEqual(subjects.list, [{ name: "Repaso", lectures: 1 }]);
});

test("setting and clearing subjects of several lectures", () => {
  const set = withSubject({ a: "X" }, ["a", "b"], " Lengua ");
  assert.deepEqual(set, { a: "Lengua", b: "Lengua" });
  assert.deepEqual(withSubject(set, ["a"], null), { b: "Lengua" });
});

function titles(sections: Section[]): string[] {
  return sections.flatMap((item) => item.lectures.map((entry) => entry.title));
}

test("no selected subject shows everything", () => {
  const { sections } = cycle();
  assert.equal(filterBySubjects(sections, courseSubjects(cycle(), {}).byLecture, []), sections);
});

test("filters by one or several subjects, week by week", () => {
  const { sections } = cycle();
  const { byLecture } = courseSubjects(cycle(), {});
  const maths = filterBySubjects(sections, byLecture, ["Matemáticas"]);
  assert.equal(maths.length, 5);
  assert.deepEqual(titles(maths.slice(0, 2)), ["S01 - Matemáticas", "S02 - Matemáticas"]);
  assert.equal(titles(filterBySubjects(sections, byLecture, ["Matemáticas", "Ciencia"])).length, 10);
});

test("drops the weeks left empty and the lectures without a subject", () => {
  const { byLecture } = courseSubjects(cycle(), { "Semana 2/S02 - Matemáticas.mp4": "" });
  const maths = filterBySubjects(cycle().sections, byLecture, ["Matemáticas"]);
  assert.deepEqual(maths.map((item) => item.id), ["Semana 1", "Semana 3", "Semana 4", "Semana 5"]);
});

test("the subject filter combines with the search and the extension", () => {
  const { byLecture } = courseSubjects(cycle(), {});
  const maths = filterBySubjects(cycle().sections, byLecture, ["Matemáticas"]);
  assert.deepEqual(titles(filterSections(maths, "s03")), ["S03 - Matemáticas"]);
  assert.deepEqual(filterSections(maths, "ciencia"), []);
  assert.deepEqual(filterSections(maths, "", "pdf"), []);
});

test("next and previous jump between weeks within the subject", () => {
  const entries = flattenLectures(cycle());
  const { byLecture } = courseSubjects(cycle(), {});
  const around = (id: string, selected: string[]) => {
    const { previous, next } = neighborsInSubjects(entries, id, byLecture, selected);
    return [previous?.lecture.title ?? null, next?.lecture.title ?? null];
  };
  const maths = ["Matemáticas"];
  assert.deepEqual(around("Semana 1/S01 - Matemáticas.mp4", maths), [null, "S02 - Matemáticas"]);
  assert.deepEqual(around("Semana 5/S05 - Matemáticas.mp4", maths), ["S04 - Matemáticas", null]);
  // From a lecture of a hidden subject, its place in the course counts.
  assert.deepEqual(around("Semana 2/Clase 2 ciencia.mp4", maths), ["S02 - Matemáticas", "S03 - Matemáticas"]);
  assert.deepEqual(around("Semana 1/S01 - Matemáticas.mp4", []), ["Comunicación semana 1", "Clase 1 ciencia"]);
});

test("counts the completed lectures of each subject", () => {
  const { byLecture } = courseSubjects(cycle(), {});
  const done = completedBySubject(byLecture, new Set(["Semana 1/S01 - Matemáticas.mp4", "Semana 2/S02 - Matemáticas.mp4"]));
  assert.deepEqual([...done], [["Matemáticas", 2]]);
});

test("a saved filter keeps only the subjects the course still has", () => {
  const { list } = courseSubjects(cycle(), {});
  assert.deepEqual(knownSubjects(["matematicas", "Historia"], list), ["Matemáticas"]);
  assert.deepEqual(knownSubjects(["Historia"], list), []);
});

test("subjectColors: distintos mientras alcancen, y estables al agregar otra materia", () => {
  const names = ["Matemáticas", "Comunicación", "Ciencia", "Historia", "Inglés", "Física", "Química", "Arte"];
  const colors = subjectColors(names);
  assert.equal(new Set(colors.values()).size, SUBJECT_COLORS);
  for (const [name, color] of subjectColors(names.slice(0, 4))) assert.equal(colors.get(name), color);
  assert.equal(subjectColors(["matematicas"]).get("matematicas"), subjectColors(["Matemáticas"]).get("Matemáticas"));
  assert.equal(subjectColors([...names, "Música"]).size, 9);
});
