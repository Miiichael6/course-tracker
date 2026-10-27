import Icon from "../Icon";

/** Small cover of a video in the syllabus; a placeholder until (or unless) it's captured. */
export default function LectureThumbnail({ src }: { src: string | undefined }) {
  return (
    <span className="lecture-thumb">
      {src ? <img src={src} alt="" loading="lazy" /> : <Icon name="video" size={16} />}
    </span>
  );
}
