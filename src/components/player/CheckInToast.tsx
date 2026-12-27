import { t, tn } from "../../i18n";

interface Props {
  minutes: number;
  onKeepGoing: () => void;
  onStop: () => void;
}

/** "Solo N minutos" is up: asks, without pausing, whether to go on. */
export default function CheckInToast({ minutes, onKeepGoing, onStop }: Props) {
  return (
    <div className="check-in" role="status">
      <span className="check-in__text">
        <strong>{tn("Ya llevas {n} minutos. ¿Sigues?", minutes)}</strong>
        <span>{t("Lo más difícil era empezar.")}</span>
      </span>
      <div className="check-in__actions">
        <button className="button button--small" onClick={onKeepGoing}>
          {t("Sigo")}
        </button>
        <button className="button button--small button--ghost" onClick={onStop}>
          {t("Por hoy basta")}
        </button>
      </div>
    </div>
  );
}
