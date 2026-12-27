import { BANK_ZONE, type ChipPlacement } from "../../../hooks/useChipPlacement";
import { t } from "../../../i18n";
import { chipsIn } from "../../../utils/review/placement";
import Chip from "./Chip";

interface Props {
  chips: ChipPlacement;
  labelOf: (id: string) => string;
}

/** The chips still to be placed. */
export default function ChipBank({ chips, labelOf }: Props) {
  const waiting = chipsIn(chips.placement, null);
  return (
    <div className={`review-bank ${chips.over === BANK_ZONE ? "is-over" : ""}`} data-drop-zone={BANK_ZONE} data-flip-box={BANK_ZONE}>
      {waiting.map((id) => (
        <Chip key={id} id={id} label={labelOf(id)} chips={chips} disabled={false} />
      ))}
      {waiting.length === 0 && <span className="review-bank__empty">{t("Todo colocado")}</span>}
    </div>
  );
}
