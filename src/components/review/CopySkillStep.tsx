import type { CopyState } from "../../hooks/useCopySkill";
import type { Lecture } from "../../types";
import { GAME_TYPES } from "../../utils/review/gameTypes";
import Icon from "../Icon";

/** From here on, Claude's reply risks being cut before the JSON ends. */
const MANY_VIDEOS = 10;

interface Props {
  chosen: Lecture[];
  state: CopyState;
  onCopy: () => void;
}

const countVideos = (count: number) => (count === 1 ? "1 video" : `${count} videos`);

/** Copies the skill with the transcripts, and tells which minigames Claude may pick. */
export default function CopySkillStep({ chosen, state, onCopy }: Props) {
  return (
    <section className="quiz-step">
      <h3>1. Copia la skill y pégala en Claude</h3>
      <p>
        {chosen.length === 0
          ? "Marca a la izquierda los videos que quieres repasar."
          : `Se copian las instrucciones y la transcripción de ${countVideos(chosen.length)}.`}
      </p>
      {chosen.length > MANY_VIDEOS && (
        <p className="quiz-step__warning">
          Son muchos videos: la respuesta de Claude puede quedar cortada. Es mejor ir de {MANY_VIDEOS} en {MANY_VIDEOS}.
        </p>
      )}
      <button className="button" disabled={chosen.length === 0 || state.status === "copying"} onClick={onCopy}>
        <Icon name="copy" size={16} /> Copiar skill
      </button>
      <div aria-live="polite">
        {state.status === "copied" && (
          <p className="quiz-step__done">
            <Icon name="check" size={16} /> Copiado: {countVideos(state.lectures.length)},{" "}
            {state.words.toLocaleString("es")} palabras
          </p>
        )}
        {state.status === "copied" && state.skipped.length > 0 && (
          <p className="quiz-step__warning">
            No se incluyeron, porque su transcripción está vacía o no se puede leer:{" "}
            {state.skipped.map((lecture) => lecture.title).join(", ")}.
          </p>
        )}
        {state.status === "failed" && <p className="quiz-step__error">{state.message}</p>}
      </div>
      <details className="quiz-games">
        <summary>Minijuegos que Claude puede elegir</summary>
        <p>Antes del JSON, Claude te dirá cuáles eligió para cada video y por qué.</p>
        <dl>
          {Object.values(GAME_TYPES).map(({ name, use }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{use}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
