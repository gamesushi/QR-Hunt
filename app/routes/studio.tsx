import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "@remix-run/react";
import {
  projectSchema,
  publicStep,
  solves,
  validate,
  type Lang,
  type Project,
  type Step,
  type Pair,
} from "../../server/studio/model";
import { templates, townTemplate, emptyStep, pair } from "~/studio/templates";
import { Visitor } from "~/studio/Visitor";
import { Release, download } from "~/studio/Release";
import { Icon, type IconName } from "~/studio/Icon";
import { Postcard, Mark, Stamp } from "~/studio/Postcard";
import "~/studio/studio.css";

export const meta = () => [{ title: "街巡 Studio · 场馆与村镇谜题编辑器" }];
type Modal = "projects" | "settings" | "publish" | "preview" | "check";
export type Shelf = { projects: Project[]; selected: number };
const key = "machi-studio-1";
const fresh = (): Shelf => ({ projects: templates(), selected: 0 });
const number = (i: number) => String(i + 1).padStart(2, "0");

export default function Studio() {
  return <StudioEditor />;
}

type Cloud = {
  shelf: Shelf | null;
  controls: (shelf: Shelf, lang: Lang) => React.ReactNode;
};
export function StudioEditor({ cloud }: { cloud?: Cloud }) {
  const [query, setQuery] = useSearchParams();
  const lang: Lang = query.get("lang") === "ja" ? "ja" : "zh";
  const t = (zh: string, ja: string) => (lang === "zh" ? zh : ja);
  const [shelf, save] = useState<Shelf>(() => cloud?.shelf ?? fresh());
  const [loaded, load] = useState(false);
  const [saved, setSaved] = useState(true);
  const [index, select] = useState(0);
  const [preview, jump] = useState(0);
  const [content, translate] = useState<Lang>(lang);
  const [visitorLang, switchVisitor] = useState<Lang>(lang);
  const [modal, show] = useState<Modal>();
  const [revision, refresh] = useState(0);
  const [editing, setEditing] = useState(false);
  const [sorting, setSorting] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const routeScroll = useRef(0);
  const [tab, setTab] = useState<"question" | "support">("question");
  const [notice, notify] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const plan = shelf.projects[shelf.selected];
  const town = plan.type === "town";
  const step = plan.steps[index];
  const issues = validate(plan);
  const oversize = new Blob([JSON.stringify(plan)]).size > 4000000;
  const issueCount = issues.length + Number(oversize);
  const modes = {
    text: t("文字解答", "記述式"),
    choice: t("单项选择", "選択式"),
    qr: t("点位扫码", "QR認証"),
  };
  const levels = {
    normal: t("标准", "標準"),
    hard: t("进阶", "上級"),
    expert: t("挑战", "難問"),
  };
  const fields: Record<string, string> = {
    title: t("标题", "タイトル"),
    venue: town ? t("地区 / 主办方", "地域・主催者") : t("场馆", "施設"),
    partner: t("合作单位", "協力先"),
    directions: t("步行指引", "道案内"),
    spot: t("位置", "場所"),
    clue: t("谜面", "問題文"),
    hint: t("提示一", "ヒント1"),
    second: t("提示二", "ヒント2"),
    explain: t("解说", "解説"),
    options: t("选项", "選択肢"),
    answers: t("答案", "正解"),
    duplicate: t("重复选项", "選択肢が重複"),
    finish: t("通关说明", "クリア案内"),
  };
  useEffect(() => {
    if (cloud || initialized.current) return;
    initialized.current = true;
    try {
      const raw = localStorage.getItem(key);
      let stored = fresh();
      if (raw) {
        stored = JSON.parse(raw);
        if (
          !stored.projects[stored.selected] ||
          !stored.projects.every((p) => projectSchema.safeParse(p).success)
        )
          throw Error();
      }
      if (new URLSearchParams(window.location.search).get("project") === "town") {
        if (stored.projects[stored.selected].type !== "town") {
          const existing = stored.projects.findIndex((p) => p.type === "town");
          stored.selected = existing < 0 ? stored.projects.push(townTemplate()) - 1 : existing;
        }
        setQuery({ lang }, { replace: true });
      }
      save(stored);
      load(true);
    } catch {
      setSaved(false);
    }
  }, [setQuery, lang, cloud]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(shelf));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [shelf, loaded]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    phone.current?.scrollTo(0, 0);
    if (modal === "preview") dialog.current?.scrollTo(0, 0);
  }, [preview, modal]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => notify(""), 3500);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  function setScreen(edit: boolean) {
    if (edit && !editing) routeScroll.current = window.scrollY;
    setEditing(edit);
    setSorting(false);
    if (window.matchMedia("(max-width: 959px)").matches) {
      requestAnimationFrame(() => window.scrollTo(0, edit ? 0 : routeScroll.current));
    }
  }
  function openEditor(i: number) {
    focus(i);
    setScreen(true);
  }
  function resetProject() {
    routeScroll.current = 0;
    setScreen(false);
    focus(0);
  }
  function play(from: number) {
    jump(from);
    switchVisitor(content);
    show("preview");
  }
  function focus(i: number) {
    setLocationOpen(false);
    select(i);
    jump(i);
    setTab("question");
    refresh((n) => n + 1);
  }
  function update(patch: Partial<Project>) {
    save((old) => ({
      ...old,
      projects: old.projects.map((p, i) => (i === old.selected ? { ...p, ...patch } : p)),
    }));
    jump(index);
    refresh((n) => n + 1);
  }
  function change(patch: Partial<Step>) {
    update({
      steps: plan.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    });
  }
  function choose(i: number) {
    save({ ...shelf, selected: i });
    resetProject();
    show(undefined);
  }
  function add(p: Project) {
    save({ selected: shelf.projects.length, projects: [...shelf.projects, p] });
    resetProject();
    show(undefined);
  }
  function removeProject(i: number) {
    if (
      !window.confirm(
        t("删除此草稿？已发布版本不受影响。", "この下書きを削除しますか？公開済みの版には影響しません。")
      )
    )
      return;
    const projects = shelf.projects.filter((_, k) => k !== i);
    const selected = i === shelf.selected ? 0 : shelf.selected - Number(i < shelf.selected);
    save({ projects, selected });
    resetProject();
  }
  function editSteps(action: "add" | "copy" | "up" | "down" | "delete", from = index) {
    const steps: Step[] = plan.steps.map((s, i) => ({
      ...s,
      stamp: s.stamp ?? i,
    }));
    let next = from;
    if (action === "delete") {
      if (steps.length === 1 || !window.confirm(t("确定删除这一关？", "このステージを削除しますか？")))
        return;
      steps.splice(index, 1);
      next = Math.min(index, steps.length - 1);
    } else if (action === "up" || action === "down") {
      next += action === "up" ? -1 : 1;
      [steps[next], steps[from]] = [steps[from], steps[next]];
    } else {
      next = action === "add" ? steps.length : index + 1;
      steps.splice(next, 0, action === "copy" ? structuredClone(steps[index]) : emptyStep());
    }
    update({ steps });
    focus(next);
    if (action === "add" || action === "copy") setScreen(true);
  }
  function iconButton(icon: IconName, label: string, click: () => void, disabled = false) {
    return (
      <button title={label} aria-label={label} className="vs-icon" onClick={click} disabled={disabled}>
        <Icon name={icon} />
      </button>
    );
  }
  function languages(value: Lang, set: (value: Lang) => void) {
    return (
      <div className="vs-switch">
        {(["zh", "ja"] as const).map((l) => (
          <button key={l} aria-pressed={value === l} onClick={() => set(l)}>
            {l === "zh" ? "中文" : "日本語"}
          </button>
        ))}
      </div>
    );
  }
  function field(label: string, p: Pair, set: (value: Pair) => void, rows = 0, l: Lang = content) {
    const props = {
      value: p[l],
      lang: l,
      maxLength: rows ? 1200 : 90,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        set({ ...p, [l]: e.target.value }),
    };
    return (
      <label>
        {label}
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      </label>
    );
  }
  const player = (
    <Visitor
      key={revision + "-" + preview}
      visit={publicStep(plan, preview)}
      lang={visitorLang}
      journal={plan.steps.slice(0, preview).map((s) => ({ title: s.title, explain: s.explain }))}
      preview
      submit={async (value) => {
        if (!solves(plan.steps[preview], value, "preview")) return false;
        jump(preview + 1);
        return true;
      }}
    />
  );
  const previewTools = (
    <div className="vs-row">
      {languages(visitorLang, switchVisitor)}
      {iconButton("restart", t("从头试玩", "最初から"), () => {
        jump(0);
        refresh((n) => n + 1);
      })}
    </div>
  );
  async function importFile(file: File) {
    try {
      if (file.size > 4000000) throw Error();
      add(projectSchema.parse(JSON.parse(await file.text())));
    } catch {
      notify(t("请选择有效的工作台 JSON 文件（小于 4 MB）", "有効なJSONを選んでください（4MB以内）"));
    }
  }
  const names: Record<Project["type"], string> = {
    museum: t("博物馆", "博物館"),
    mall: t("购物中心", "商業施設"),
    town: t("村镇振兴", "地域活性化"),
  };
  const typeName = (p: Project) => names[p.type];
  const saveNote = cloud ? null : (
    <span className={saved ? "vs-save" : "vs-alert"}>
      {saved ? t("已保存到本机", "端末に保存済み") : t("保存失败，请导出", "保存失敗・要エクスポート")}
    </span>
  );
  const exportAction = iconButton("export", t("导出项目（含答案）", "プロジェクトを書き出す"), () =>
    download(
      new Blob([JSON.stringify(plan)], { type: "application/json" }),
      "machi-" + plan.type + "-" + Date.now() + ".json"
    )
  );
  const playAll = (
    <button onClick={() => play(0)}>
      <Icon name="preview" />
      {t("全程试玩", "テスト")}
    </button>
  );
  const addStage = (
    <button className="vs-primary vs-add" disabled={plan.steps.length >= 30} onClick={() => editSteps("add")}>
      <Icon name="add" />
      {t("添加关卡", "ステージ追加")}
    </button>
  );
  const stagePreview = (
    <button onClick={() => play(index)}>
      <Icon name="preview" />
      {t("预览本关", "プレビュー")}
    </button>
  );
  const placeFields = (
    <>
      {field(
        town ? t("街道 / 地标 / 店铺", "通り・目印・店舗") : t("楼层 / 展柜 / 店铺", "フロア・展示・店舗"),
        step.spot,
        (spot) => change({ spot })
      )}
      {town && (
        <>
          {field(t("合作单位（可选）", "協力先（任意）"), step.partner ?? pair(), (partner) =>
            change({ partner })
          )}
          {field(
            t("步行指引与开放时间（可选）", "道案内・利用時間（任意）"),
            step.directions ?? pair(),
            (directions) => change({ directions }),
            2
          )}
        </>
      )}
    </>
  );
  return (
    <main lang={lang} className={"vs vs-studio" + (editing ? " vs-editing" : "")}>
      <header className="vs-top">
        <div className="vs-brand">
          <Mark />
          街巡 <em>Studio</em>
        </div>
        <div className="vs-back">
          {iconButton("back", t("返回路线", "ルートへ戻る"), () => setScreen(false))}
          <b>
            {t("编辑关卡", "ステージ編集")} {number(index)}
          </b>
        </div>
        {saveNote}
        <div className="vs-row vs-tools">
          <button
            className="vs-quiet vs-language"
            onClick={() => {
              const l = lang === "zh" ? "ja" : "zh";
              setQuery({ lang: l }, { preventScrollReset: true });
              translate(l);
              switchVisitor(l);
            }}
          >
            <Icon name="globe" />
            {t("日本語", "中文")}
          </button>
          <div className="vs-desktop-actions">
            {exportAction}
            {playAll}
          </div>
          <button className="vs-primary vs-send" onClick={() => show("publish")}>
            <Icon name="send" />
            {t("发布", "公開")}
          </button>
        </div>
      </header>
      {cloud?.controls(shelf, lang)}
      <div className="vs-work">
        <aside className="vs-rail">
          <div className="vs-cover">
            <Postcard type={plan.type} />
            <div className="vs-kind">
              <Icon name="map" />
              {typeName(plan)}
            </div>
            <button
              className="vs-venue"
              aria-label={t("项目设置", "プロジェクト設定")}
              title={t("项目设置", "プロジェクト設定")}
              onClick={() => show("settings")}
            >
              <Icon name="edit" />
            </button>
            <button
              className="vs-project"
              title={t("切换项目与模板", "プロジェクト・テンプレート")}
              onClick={() => show("projects")}
            >
              <strong>{plan.title[lang] || t("未命名项目", "無題")}</strong>
              <Icon name="down" />
            </button>
            <div className="vs-loc">
              <Icon name="pin" />
              <span>{plan.venue[lang] || t("设置地点", "場所を設定")}</span>
            </div>
          </div>
          <div className="vs-routebar">
            <h2>
              {t("关卡路线", "ルート")}
              <small>{plan.steps.length}</small>
            </h2>
            <button className="vs-check" onClick={() => show("check")}>
              <Icon name="shield" />
              {t("检查", "チェック")}
              {!!issueCount && <b>{issueCount}</b>}
            </button>
            <button aria-pressed={sorting} className="vs-sort" onClick={() => setSorting(!sorting)}>
              <Icon name={sorting ? "check" : "sort"} />
              {sorting ? t("完成", "完了") : t("排序", "並べ替え")}
            </button>
          </div>
          <div className="vs-list">
            {plan.steps.map((s, i) => (
              <div className="vs-stop" key={i} data-selected={i === index}>
                <span className="vs-num">{number(i)}</span>
                <div className="vs-ticket">
                  <button className="vs-stage" aria-current={i === index} onClick={() => openEditor(i)}>
                    <Stamp type={plan.type} index={i} stage={s} />
                    <span className="vs-stagetext">
                      <strong>{s.title[content] || t("未命名关卡", "無題")}</strong>
                      <small>
                        <Icon name={s.mode} />
                        {modes[s.mode]}
                        <i />
                        {levels[s.difficulty]}
                      </small>
                    </span>
                    {issues.some((x) => x.index === i) && <b className="vs-alert">!</b>}
                    {!sorting && <Icon name="next" />}
                  </button>
                  {sorting && (
                    <div className="vs-arrows">
                      {iconButton("up", t("上移", "上へ") + number(i), () => editSteps("up", i), !i)}
                      {iconButton(
                        "down",
                        t("下移", "下へ") + number(i),
                        () => editSteps("down", i),
                        i === plan.steps.length - 1
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="vs-afterlist">
            {addStage}
            <button className="vs-library" onClick={() => show("projects")}>
              <Icon name="project" />
              {t("项目与模板", "プロジェクト・テンプレート")}
            </button>
            {saveNote}
          </div>
        </aside>
        <section className="vs-center">
          <div className="vs-row vs-heading">
            <h1>
              <span>{number(index)}</span>
              {t("关卡编辑", "ステージ編集")}
            </h1>
            <div className="vs-row">
              {iconButton("up", t("上移", "上へ"), () => editSteps("up"), !index)}
              {iconButton(
                "down",
                t("下移", "下へ"),
                () => editSteps("down"),
                index === plan.steps.length - 1
              )}
              {iconButton("copy", t("复制关卡", "複製"), () => editSteps("copy"), plan.steps.length >= 30)}
              {iconButton("trash", t("删除关卡", "削除"), () => editSteps("delete"), plan.steps.length <= 1)}
            </div>
          </div>
          <div className="vs-mobtools">
            <Stamp type={plan.type} stage={step} index={index} />
            <div>
              <strong>{step.title[content] || t("未命名关卡", "無題")}</strong>
              {saveNote}
            </div>
            {iconButton("copy", t("复制关卡", "複製"), () => editSteps("copy"), plan.steps.length >= 30)}
            {iconButton("trash", t("删除关卡", "削除"), () => editSteps("delete"), plan.steps.length <= 1)}
          </div>
          <div className="vs-row vs-tabs">
            <div className="vs-row">
              {(["question", "support"] as const).map((k) => (
                <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>
                  {k === "question" ? t("谜题设计", "問題設計") : t("提示与解说", "ヒント・解説")}
                </button>
              ))}
            </div>
            {languages(content, (l) => {
              translate(l);
              switchVisitor(l);
            })}
          </div>
          <div className="vs-form">
            {tab === "question" ? (
              <>
                {field(t("关卡名称", "ステージ名"), step.title, (title) => change({ title }))}
                <div className={"vs-place" + (locationOpen ? " is-open" : "")}>
                  <button
                    type="button"
                    aria-expanded={locationOpen}
                    onClick={() => setLocationOpen(!locationOpen)}
                  >
                    <Icon name="pin" />
                    <span>{step.spot[content] || t("设置关卡地点", "場所を設定")}</span>
                    <Icon name={locationOpen ? "up" : "down"} />
                  </button>
                  <div>{placeFields}</div>
                </div>
                <div className="vs-row vs-kindhead">
                  <b>{t("解锁方式", "クリア条件")}</b>
                  <select
                    aria-label={t("难度", "難易度")}
                    value={step.difficulty}
                    onChange={(e) =>
                      change({
                        difficulty: e.target.value as Step["difficulty"],
                      })
                    }
                  >
                    {Object.entries(levels).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="vs-modes">
                  {(["text", "choice", "qr"] as const).map((m) => (
                    <button key={m} aria-pressed={step.mode === m} onClick={() => change({ mode: m })}>
                      <Icon name={m} />
                      {modes[m]}
                    </button>
                  ))}
                </div>
                {field(t("谜面", "問題文"), step.clue, (clue) => change({ clue }), 5)}
                <div className="vs-row vs-image">
                  <label>
                    <Icon name="picture" />
                    {step.image ? t("替换配图", "画像変更") : t("上传配图", "画像を追加")}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        if (f.size > 310000 || !/^image\/(png|jpeg|webp)$/.test(f.type))
                          return notify(
                            t("请选择 300 KB 以内的 PNG、JPEG 或 WebP", "300KB以内のPNG・JPEG・WebPを選択")
                          );
                        const reader = new FileReader();
                        reader.onload = () => change({ image: String(reader.result) });
                        reader.readAsDataURL(f);
                      }}
                    />
                  </label>
                  {step.image ? (
                    <button onClick={() => change({ image: "" })}>{t("恢复主题图", "初期画像に戻す")}</button>
                  ) : (
                    <small>PNG / JPG / WebP · 300 KB</small>
                  )}
                </div>
                {step.mode === "text" ? (
                  <label>
                    {t("正确答案", "正解")}
                    <input
                      aria-label={t("正确答案", "正解")}
                      value={step.answers.join(",")}
                      onChange={(e) => {
                        const answers = e.target.value.split(/[,，、]/);
                        if (answers.length > 30 || answers.some((v) => v.length > 100))
                          return notify(t("最多 30 个答案，每个限 100 字", "正解は30通り、各100文字まで"));
                        change({ answers });
                      }}
                    />
                    <small>
                      {t(
                        "中日文答案共用，多个写法用逗号分隔。忽略大小写、首尾空格和全半角差异。",
                        "両言語の正解をカンマで区切って入力。英字の大小、前後の空白、全角と半角を区別しません。"
                      )}
                    </small>
                  </label>
                ) : step.mode === "choice" ? (
                  <fieldset>
                    <legend>{t("选项 · 勾选正确项", "選択肢・正解を選択")}</legend>
                    {step.options.map((o, i) => (
                      <div className="vs-row vs-option" key={i}>
                        <input
                          type="radio"
                          checked={step.correct === i}
                          onChange={() => change({ correct: i })}
                          aria-label={String.fromCharCode(65 + i)}
                        />
                        <input
                          maxLength={1200}
                          aria-label={t("选项", "選択肢") + String(i + 1)}
                          value={o[content]}
                          onChange={(e) =>
                            change({
                              options: step.options.map((item, j) =>
                                j === i ? { ...item, [content]: e.target.value } : item
                              ),
                            })
                          }
                        />
                      </div>
                    ))}
                  </fieldset>
                ) : (
                  <p>
                    {town
                      ? t(
                          "与合作单位确认张贴位置，优先选择营业时间外仍可使用的公共展示区域。",
                          "協力先と掲示場所を決め、営業時間外も利用できる場所を優先しましょう。"
                        )
                      : t(
                          "发布后下载本关专属二维码，放在指定展柜或店铺。室内无需 GPS。",
                          "公開後に専用のQRを保存し、現地に設置してください。GPSは不要です。"
                        )}
                  </p>
                )}
              </>
            ) : (
              <>
                {field(
                  t("提示一 · 指引观察方向（可选）", "ヒント1・着眼点（任意）"),
                  step.hint,
                  (hint) => change({ hint }),
                  3
                )}
                {field(
                  t("提示二 · 缩小解题范围（可选）", "ヒント2・絞り込み（任意）"),
                  step.second,
                  (second) => change({ second }),
                  3
                )}
                {field(
                  t("过关解说 · 记录到游客的线索笔记", "クリア時の解説・ノートに記録"),
                  step.explain,
                  (explain) => change({ explain }),
                  5
                )}
              </>
            )}
          </div>
        </section>
        <aside className="vs-preview">
          <div className="vs-row vs-heading">
            <h3>
              <i />
              {t("游客预览", "プレビュー")}
            </h3>
            {previewTools}
          </div>
          <div className="vs-phone" ref={phone}>
            {modal !== "preview" ? player : null}
          </div>
          <small>
            {t("可直接试答 · 修改后回到当前关", "ここで試せます。編集すると現在の問題に戻ります。")}
          </small>
        </aside>
      </div>
      <footer className="vs-dock">
        <div className="vs-overview-actions">
          {playAll}
          {addStage}
        </div>
        <div className="vs-editor-actions">
          {stagePreview}
          <button className="vs-primary" onClick={() => setScreen(false)}>
            <Icon name="check" />
            {t("完成编辑", "編集完了")}
          </button>
        </div>
      </footer>
      <dialog ref={dialog} onCancel={() => show(undefined)} className={"vs-dialog vs-dialog-" + modal}>
        <div className="vs-row vs-dialogtop">
          <b>{modal === "preview" ? t("游客预览", "プレビュー") : "街巡 Studio"}</b>
          {modal === "preview" && previewTools}
          {iconButton("close", t("关闭", "閉じる"), () => show(undefined))}
        </div>
        {modal === "preview" && player}
        {modal === "check" && (
          <>
            <h2>{t("发布检查", "公開前チェック")}</h2>
            {oversize && (
              <p role="alert">
                {t("项目超过 4 MB，请缩减配图后发布。", "4MBを超えています。画像を減らしてください。")}
              </p>
            )}
            {!issueCount && (
              <p>
                {t(
                  "所有关卡均已填写双语内容和判定规则。发布前请试玩确认答案及现场点位。",
                  "二言語の内容と判定条件が揃いました。正解と現地の位置を確認してください。"
                )}
              </p>
            )}
            {issues.map(({ index: i, field: k, lang: l }, n) => (
              <button
                key={n}
                className="vs-item"
                onClick={() => {
                  if (l) {
                    translate(l);
                    switchVisitor(l);
                  }
                  if (i < 0) {
                    show("settings");
                    return;
                  }
                  openEditor(i);
                  setLocationOpen(["spot", "partner", "directions"].includes(k));
                  setTab(["hint", "second", "explain"].includes(k) ? "support" : "question");
                  show(undefined);
                }}
              >
                {i < 0 ? t("项目", "設定") : number(i)} · {fields[k]} {l?.toUpperCase()} →
              </button>
            ))}
          </>
        )}
        {modal === "settings" && (
          <>
            <h2>{town ? t("地区与活动", "地域・イベント") : t("场馆与活动", "施設・イベント")}</h2>
            {languages(content, translate)}
            {field(town ? fields.venue : t("场馆名称", "施設名"), plan.venue, (venue) => update({ venue }))}
            {field(t("活动名称", "イベント名"), plan.title, (title) => update({ title }))}
            {field(
              t("通关说明与奖品领取", "クリア案内・特典の受け取り"),
              plan.finish,
              (finish) => update({ finish }),
              4
            )}
            <button className="vs-primary" onClick={() => show(undefined)}>
              {t("完成", "完了")}
            </button>
          </>
        )}
        {modal === "projects" && (
          <>
            <div className="vs-row vs-heading">
              <h2>
                {cloud ? t("云端项目", "クラウドのプロジェクト") : t("本机项目", "この端末のプロジェクト")}
              </h2>
              {exportAction}
            </div>
            {shelf.projects.map((p, i) => (
              <div className="vs-row vs-shelf" key={i}>
                <button className="vs-item" aria-current={i === shelf.selected} onClick={() => choose(i)}>
                  <Stamp stage={p.steps[0]} index={0} type={p.type} />
                  <span className="vs-stagetext">
                    <strong>{p.title[lang] || t("未命名项目", "無題")}</strong>
                    <small>
                      {typeName(p)} · {p.steps.length} {t("关", "ステージ")}
                    </small>
                  </span>
                  <Icon name={i === shelf.selected ? "check" : "next"} />
                </button>
                {iconButton(
                  "trash",
                  t("删除草稿", "下書きを削除") + " " + p.title[lang],
                  () => removeProject(i),
                  shelf.projects.length === 1
                )}
              </div>
            ))}
            <h3>{t("用模板新建", "テンプレートで作成")}</h3>
            <div className="vs-row">
              {templates().map((p) => (
                <button key={p.type} onClick={() => add(p)}>
                  ＋ {typeName(p)}
                </button>
              ))}
              <button
                onClick={() =>
                  add({
                    ...plan,
                    title: pair(plan.title.zh.slice(0, 85) + " 副本", plan.title.ja.slice(0, 85) + " コピー"),
                  })
                }
              >
                {t("复制当前项目", "現在の複製")}
              </button>
            </div>
            <h3>{t("从空白开始", "空のプロジェクトを作成")}</h3>
            <div className="vs-row">
              {templates().map((p) => (
                <button
                  key={p.type}
                  onClick={() => {
                    add({
                      ...p,
                      venue: pair(),
                      title: pair(),
                      finish: pair(),
                      steps: [emptyStep()],
                    });
                    show("settings");
                  }}
                >
                  {typeName(p)}
                </button>
              ))}
            </div>
            <label>
              {t("导入工作台 JSON（含答案）", "JSONを読み込む（正解を含む）")}
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void importFile(f);
                }}
              />
            </label>
            {notice && <p role="alert">{notice}</p>}
          </>
        )}
        {modal === "publish" && (
          <>
            {!!issueCount && (
              <button className="vs-item" onClick={() => show("check")}>
                <Icon name="shield" />
                {t("查看待修改项", "修正箇所を確認")} ({issueCount})
                <Icon name="next" />
              </button>
            )}
            <Release
              cloud={!!cloud}
              lang={lang}
              plan={plan}
              ready={!issueCount && projectSchema.safeParse(plan).success}
            />
          </>
        )}
      </dialog>
      {notice && !modal && (
        <div role="alert" className="vs-toast">
          {notice}
        </div>
      )}
    </main>
  );
}
