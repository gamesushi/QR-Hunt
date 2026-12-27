import { useState } from "react";
import type { Lang, Pair, Project } from "../../server/studio/model";
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
type Entry = {
  id: string;
  title: Pair;
  published: number;
  spots: Pair[];
  codes: (string | null)[];
  visits: number;
  completions: number;
  trail?: { partner?: Pair; directions?: Pair; passed: number }[];
};
const link = (id: string, lang: Lang) => window.location.origin + "/visit?id=" + id + "&lang=" + lang;
async function kit(r: Entry) {
  const [{ default: QR }, { default: Zip }] = await Promise.all([import("qrcode"), import("jszip")]);
  const zip = new Zip();
  async function add(name: string, value: string) {
    zip.file(name + ".png", (await QR.toDataURL(value, { width: 900 })).split(",")[1], { base64: true });
  }
  for (const lang of ["zh", "ja"] as const) await add("START-" + lang, link(r.id, lang));
  const list = [r.title.zh, r.title.ja];
  for (const [i, code] of r.codes.entries()) {
    if (!code) continue;
    await add("QR-" + (i + 1), code);
    list.push("QR-" + (i + 1) + "   " + r.spots[i].zh + "   " + r.spots[i].ja);
  }
  zip.file("checkpoints.txt", list.join("\n"));
  if (r.trail) {
    const stops = r.trail.map(({ partner, directions }, i) =>
      [
        `#${i + 1}  ${r.codes[i] ? "QR-" + (i + 1) + ".png" : "解谜 / 謎解き"}`,
        ...(["zh", "ja"] as const).map((l) =>
          [r.spots[i][l], partner?.[l], directions?.[l]].filter(Boolean).join(" · ")
        ),
      ].join("\n")
    );
    zip.file("town-route.txt", [r.title.zh, r.title.ja, ...stops].join("\n\n"));
  }
  download(await zip.generateAsync({ type: "blob" }), "venue-" + r.id + ".zip");
}
export function Release({
  plan,
  lang,
  ready,
  cloud = false,
}: {
  cloud?: boolean;
  plan: Project;
  lang: Lang;
  ready: boolean;
}) {
  const t = (zh: string, ja: string) => (lang === "zh" ? zh : ja);
  const [code, setCode] = useState("");
  const [entries, setEntries] = useState<Entry[]>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(operation: "list" | "publish" | "remove", id = "") {
    setBusy(true);
    setStatus("");
    const route = cloud ? "/api/studio?kind=releases" : "/api/v1/studio/releases";
    const headers: Record<string, string> = {
      ...(cloud ? {} : { "x-admin-code": code }),
      "content-type": "application/json",
    };
    try {
      if (operation !== "list") {
        const res = await fetch(route + (id ? (cloud ? "&id=" : "/") + id : ""), {
          method: id ? "DELETE" : "POST",
          headers,
          body: JSON.stringify(id ? {} : plan),
        });
        if (!res.ok) throw Error();
      }
      const res = await fetch(route, { headers });
      if (!res.ok) throw Error();
      setEntries(await res.json());
      if (operation === "publish")
        setStatus(
          t(
            "已发布独立版本，后续编辑不影响此链接。",
            "新しい版を公開しました。以後の編集はこのURLに反映されません。"
          )
        );
    } catch {
      setStatus(
        cloud
          ? t("操作失败，请检查网络或重新登录。", "通信またはログイン状態を確認してください。")
          : t("操作失败，请检查管理码、网络与表单。", "管理コード、通信、入力内容を確認してください。")
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>{t("发布与二维码", "公開とQRコード")}</h2>
      <p>
        {t(
          "发布会生成独立的游客链接。游客免登录，可从入口码开始。点位码仅用于关卡内扫描。",
          "公開ごとに来場者用URLを発行します。ログイン不要。開始用QRとステージ用QRは別です。"
        )}
      </p>
      {!cloud && (
        <label>
          {t("平台管理码", "管理コード")}
          <input
            type="password"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setEntries(undefined);
            }}
          />
        </label>
      )}
      <div className="vs-row">
        <button disabled={(!cloud && !code) || busy} onClick={() => run("list")}>
          {t("查看已发布版本", "公開一覧")}
        </button>
        <button
          className="vs-primary"
          disabled={!ready || (!cloud && !code) || busy}
          onClick={() => run("publish")}
        >
          {t("确认发布新版本", "新しい版を公開")}
        </button>
      </div>
      {!ready && <p role="alert">{t("请先完成发布检查", "公開前チェックが必要です")}</p>}
      {status && <p role="status">{status}</p>}
      {entries?.length === 0 && <p>{t("还没有发布记录。", "公開履歴はありません。")}</p>}
      {entries?.map((r) => (
        <section className="vs-release" key={r.id}>
          <b>{r.title[lang]}</b>
          <p>
            {new Date(r.published).toLocaleString(lang === "ja" ? "ja-JP" : "zh-CN", {
              timeZone: "Asia/Tokyo",
            })}{" "}
            JST · {r.visits} {t("次参与", "参加")} · {r.completions} {t("次通关", "クリア")}
          </p>
          {r.trail && (
            <details className="vs-stats">
              <summary>{t("村镇路线 · 各站通过情况", "まち歩き・各地点の通過状況")}</summary>
              {r.trail.map(({ passed, partner }, i) => (
                <div className="vs-row" key={i}>
                  <span>
                    {i + 1}. {r.spots[i][lang]}
                    {partner?.[lang] && (
                      <small>
                        <br />
                        {partner[lang]}
                      </small>
                    )}
                  </span>
                  <b>
                    {r.codes[i] ? t("扫码", "QR") : t("解题", "正解")} {passed}
                  </b>
                </div>
              ))}
              <small>
                {t(
                  "按浏览器会话统计，每站只计首次通过。无法据此确认到店人数或消费额。",
                  "ブラウザのセッションごとに各地点の初回通過を集計。来店者数や売上は確認できません。"
                )}
              </small>
            </details>
          )}
          <div className="vs-row">
            <a target="_blank" rel="noreferrer" href={link(r.id, lang)}>
              {t("游客链接", "参加URL")} ↗
            </a>
            {cloud && (
              <button
                onClick={() =>
                  navigator.clipboard.writeText(link(r.id, lang)).then(
                    () => setStatus(t("链接已复制", "URLをコピーしました")),
                    () => setStatus(t("请长按游客链接复制", "参加URLを長押ししてコピーしてください"))
                  )
                }
              >
                {t("复制链接", "URLコピー")}
              </button>
            )}
            <button onClick={() => kit(r).catch(() => setStatus(t("下载失败", "ダウンロード失敗")))}>
              {t("下载码包", "QR一括保存")}
            </button>
            <button
              onClick={() => {
                if (
                  window.confirm(
                    t(
                      "将删除此版本和游客进度，旧码会失效。确定下线？",
                      "この版と進行記録を削除し、QRを無効にしますか？"
                    )
                  )
                )
                  void run("remove", r.id);
              }}
            >
              {t("下线", "公開停止")}
            </button>
          </div>
        </section>
      ))}
    </>
  );
}
