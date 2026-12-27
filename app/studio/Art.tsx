import type { Visit, Lang } from "../../server/studio/model";
import { Icon } from "./Icon";
import { Postcard } from "./Postcard";

export function Art({ visit, lang }: { visit: Visit; lang: Lang }) {
  const s = visit.current;
  if (!s) return null;
  const heading = (
    <>
      <small>
        <Icon name="pin" />
        {s.spot[lang]}
      </small>
      <h2>{s.title[lang]}</h2>
    </>
  );
  // Keep uploaded clue images fully visible, since they can contain text or puzzle details.
  return s.image ? (
    <>
      <img className="vs-art" src={s.image} alt={s.title[lang]} />
      <div className="vs-photo-caption">{heading}</div>
    </>
  ) : (
    <div className="vs-cover vs-hero">
      <Postcard type={visit.type} />
      {heading}
    </div>
  );
}
