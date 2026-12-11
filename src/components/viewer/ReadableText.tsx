import { useReadingStyle } from "../../hooks/useReadingStyle";
import { useTextDocument } from "../../hooks/useTextDocument";
import ReadingToolbar from "./ReadingToolbar";
import TextFrame from "./TextFrame";

interface Props {
  path: string;
  ext: string;
  title: string;
}

/** A txt or markdown file in the reader's font and background, with the bar to change them. */
export default function ReadableText({ path, ext, title }: Props) {
  const { style, error: styleError, setTheme, setFont, pickBackground } = useReadingStyle();
  const { page, error } = useTextDocument(path, ext, "text", style);
  return (
    <>
      <TextFrame page={page} error={error} title={title} />
      {page && (
        <ReadingToolbar
          style={style}
          onThemeChange={setTheme}
          onFontChange={setFont}
          onPickBackground={pickBackground}
        />
      )}
      {styleError && <p className="reading-toolbar__error" role="alert">{styleError}</p>}
    </>
  );
}
