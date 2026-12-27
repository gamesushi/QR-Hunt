import { useState } from "react";
import { SpotMap } from "./SpotMap";
import { api, message, type T } from "./common";
import type { Course, Pair } from "../../server/city/model";

const blank = (): Course["stages"][number] => ({
  kind: "A",
  place: "",
  answers: [],
  lat: NaN,
  lng: NaN,
  radius: 60,
  clue: { zh: "", ja: "" },
});
function Dual({
  value,
  set,
  title,
  optional = false,
  short = false,
}: {
  value?: Pair;
  set: (p: Pair) => void;
  title: string;
  optional?: boolean;
  short?: boolean;
}) {
  const Input = short ? "input" : "textarea";
  return (
    <fieldset>
      <legend>{title}</legend>
      {(["zh", "ja"] as const).map((l) => (
        <Input
          key={l}
          lang={l}
          placeholder={l === "zh" ? "简体中文" : "日本語"}
          required={!optional || !!(value?.ja || value?.zh)}
          maxLength={short ? 60 : optional ? 300 : 500}
          value={value?.[l] ?? ""}
          onChange={(e) => set({ ...{ zh: "", ja: "" }, ...value, [l]: e.target.value })}
        />
      ))}
    </fieldset>
  );
}
export function Editor({ t, city, open }: { t: T; city: string; open: (id: string) => void }) {
  const [title, setTitle] = useState({ zh: "", ja: "" });
  const [intro, setIntro] = useState({ zh: "", ja: "" });
  const [stages, setStages] = useState([blank()]);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  function change(index: number, patch: Partial<(typeof stages)[number]>) {
    setStages((items) => items.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  return (
    <form
      className="cq-small"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const values = new FormData(e.currentTarget);
        const time = (key: string) => Date.parse(values.get(key) + ":00+09:00");
        const course: Course = {
          title,
          intro,
          city,
          meeting: String(values.get("meeting")),
          capacity: Number(values.get("capacity")),
          start: time("start"),
          end: time("end"),
          stages,
        };
        setBusy(true);
        try {
          const result = await api<{ id: string }>("events", course);
          open(result.id);
        } catch (err) {
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <section className="cq-card">
        <small>{city} / JST</small>
        <h2>{t("创建双语活动", "二言語イベントの作成")}</h2>
        <Dual short title={t("活动名称", "タイトル")} value={title} set={setTitle} />
        <Dual title={t("活动介绍与步行距离", "紹介文と歩行距離")} value={intro} set={setIntro} />
        <label>
          {t("集合点（日文原名）", "集合場所")}
          <input name="meeting" required maxLength={100} />
        </label>
        <label>
          {t("每队人数上限", "チーム定員")}
          <input name="capacity" type="number" required min="2" max="10" defaultValue="4" />
        </label>
        <label>
          {t("最早开赛时间（手动发令）", "開始可能時刻（手動スタート）")}
          <input name="start" type="datetime-local" required />
        </label>
        <label>
          {t("截止时间", "終了時刻")}
          <input name="end" type="datetime-local" required />
        </label>
      </section>
      {stages.map((s, i) => (
        <section className="cq-card" key={i}>
          <div className="cq-row">
            <h3>#{i + 1}</h3>
            {stages.length > 1 && (
              <button type="button" onClick={() => setStages(stages.filter((_, j) => i !== j))}>
                {t("移除", "削除")}
              </button>
            )}
          </div>
          <select value={s.kind} onChange={(e) => change(i, { kind: e.target.value as typeof s.kind })}>
            <option value="A">A · {t("找地点扫码", "場所探し＋QR")}</option>
            <option value="B">B · {t("答题后扫码", "謎解き＋QR")}</option>
            <option value="C">C · {t("答题、扫码、定位", "謎解き＋QR＋位置確認")}</option>
          </select>
          <Dual title={t("谜面", "問題")} value={s.clue} set={(clue) => change(i, { clue })} />
          <Dual
            optional
            title={t("提示（可选）", "ヒント（任意）")}
            value={s.hint}
            set={(hint) => change(i, { hint: hint.zh || hint.ja ? hint : undefined })}
          />
          {s.kind !== "A" && (
            <label>
              {t("中日文正确答案（用逗号分隔）", "正解と別表記（カンマ区切り）")}
              <input
                required
                value={s.answers.join(",")}
                onChange={(e) => change(i, { answers: e.target.value.split(/[,，、]/) })}
              />
            </label>
          )}
          <label>
            {t("目标地点（日文原名）", "スポット名")}
            <input
              value={s.place}
              required
              maxLength={100}
              onChange={(e) => change(i, { place: e.target.value })}
            />
          </label>
          <div className="cq-row">
            {(["lat", "lng"] as const).map((k) => (
              <label key={k}>
                {k === "lat" ? t("纬度", "緯度") : t("经度", "経度")}
                <input
                  type="number"
                  step="any"
                  required
                  min={k === "lat" ? -90 : -180}
                  max={k === "lat" ? 90 : 180}
                  value={Number.isFinite(s[k]) ? s[k] : ""}
                  onChange={(e) => change(i, { [k]: e.target.valueAsNumber })}
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              navigator.geolocation?.getCurrentPosition(
                (p) => change(i, { lat: p.coords.latitude, lng: p.coords.longitude }),
                () => setError(new Error("gps")),
                { enableHighAccuracy: true, timeout: 15000 }
              )
            }
          >
            {t("使用当前位置", "現在地を使う")}
          </button>
          <SpotMap t={t} lat={s.lat} lng={s.lng} pick={(lat, lng) => change(i, { lat, lng })} />
          {Number.isFinite(s.lat + s.lng) && (
            <a href={`https://www.google.com/maps?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">
              {t("核对地图位置", "地図で確認")} ↗
            </a>
          )}
          {s.kind === "C" && (
            <label>
              {t("允许半径（米）", "許容半径（m）")}
              <input
                type="number"
                required
                min={10}
                max={500}
                value={s.radius || ""}
                onChange={(e) => change(i, { radius: Number(e.target.value) })}
              />
            </label>
          )}
        </section>
      ))}
      <button type="button" disabled={stages.length >= 30} onClick={() => setStages([...stages, blank()])}>
        ＋ {t("增加关卡", "ステージ追加")}
      </button>
      <p>
        {t(
          "发布后路线锁定，请核对双语内容和点位。",
          "公開後はコースを変更できません。両言語と位置を確認してください。"
        )}
      </p>
      {!!error && <p role="alert">{message(error, t)}</p>}
      <button className="cq-dark" disabled={busy}>
        {t("发布活动", "公開する")}
      </button>
    </form>
  );
}
