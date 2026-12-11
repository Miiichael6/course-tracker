import type { ReadingFontId, ReadingStyle, TextTheme } from "../../utils/readingStyle";
import ReadingFontMenu from "./ReadingFontMenu";
import ReadingThemeSwitch from "./ReadingThemeSwitch";

interface Props {
  style: ReadingStyle;
  onThemeChange: (theme: TextTheme) => void;
  onFontChange: (font: ReadingFontId) => void;
  onPickBackground: () => void;
}

/** Floating bar over a text lecture: reading font and page background. */
export default function ReadingToolbar({ style, onThemeChange, onFontChange, onPickBackground }: Props) {
  return (
    <div className="reading-toolbar">
      <ReadingFontMenu font={style.font} onChange={onFontChange} />
      <ReadingThemeSwitch
        theme={style.theme}
        hasBackground={style.background !== null}
        onChange={onThemeChange}
        onPickBackground={onPickBackground}
      />
    </div>
  );
}
