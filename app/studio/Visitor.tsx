import { useState } from "react";
import type { Lang, Visit, Pair } from "../../server/studio/model";
import { useQRScanner } from "~/hooks/useQRScanner";
import { Art } from "./Art";
export type Journal = { title: Pair; explain: Pair }[];
type Props = {
  visit: Visit;
  lang: Lang;
  journal: Journal;
  submit: (value: string) => Promise<boolean>;
  preview?: boolean;
};
export function Visitor({ visit: v, lang, journal, submit, preview = false }: Props) {
  const t = (zh: string, ja: string) => (lang === "zh" ? zh : ja);
  const [input, setInput] = useState("");
  const [hint, setHint] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const s = v.current;
  const notes = journal.length > 0 && (
    <details className="vs-notes" open={!s}>
      <summary>
        {t("线索笔记", "手がかりノート")} · {journal.length}&#x3000;{t("查看解说", "解説を読む")}
      </summary>
      {journal.map((n, i) => (
        <p key={i}>
          <b>{n.title[lang]}</b>
          <br />
          {n.explain[lang]}
        </p>
      ))}
    </details>
  );
  async function answer(value: string) {
    if (busy) return;
    setBusy(true);
    setWrong(false);
    try {
      if (!(await submit(value))) setWrong(true);
    } finally {
      setBusy(false);
    }
  }
  const scanner = useQRScanner({
    silent: true,
    onScan: async (code) => {
      await answer(code);
      return true;
    },
  });
  const hints = [s?.hint[lang], s?.second[lang]].filter(Boolean);
  return (
    <div className="vs-visitor" lang={lang}>
      <div className="vs-vtop">
        <span>{v.venue[lang]}</span>
        <b>{s ? String(v.index + 1).padStart(2, "0") + " / " + String(v.count).padStart(2, "0") : "✓"}</b>
      </div>
      <div className="vs-progress" aria-hidden="true">
        {Array.from({ length: v.count }, (_, i) => (
          <i key={i} data-state={i < v.index ? "done" : i === v.index ? "current" : "next"} />
        ))}
      </div>
      {s ? (
        <>
          <Art visit={v} lang={lang} />
          <div className="vs-vbody">
            {notes}
            {(s.directions?.[lang] || s.partner?.[lang]) && (
              <div className="vs-way">
                {s.directions?.[lang] && <p>{s.directions[lang]}</p>}
                {s.partner?.[lang] && (
                  <small>
                    {t("当地伙伴", "協力")} · {s.partner[lang]}
                  </small>
                )}
              </div>
            )}
            <p>{s.clue[lang]}</p>
            {s.mode === "text" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void answer(input);
                }}
              >
                <input
                  aria-label={t("游客答案", "解答")}
                  placeholder={t("输入你的答案", "答えを入力")}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  required
                  maxLength={100}
                />
                <button className="vs-primary" disabled={busy}>
                  {t("提交答案", "回答する")}
                </button>
              </form>
            ) : s.mode === "choice" ? (
              s.options?.map((o, i) => (
                <button className="vs-answer" key={i} disabled={busy} onClick={() => answer(String(i))}>
                  <b>{String.fromCharCode(65 + i)}</b>
                  {o[lang]}
                </button>
              ))
            ) : preview ? (
              <button className="vs-primary" onClick={() => answer("preview")}>
                {t("模拟扫描点位码", "QR読み取りを体験")}
              </button>
            ) : (
              <>
                {scanner.isScanning && <video muted playsInline autoPlay ref={scanner.videoRef} />}
                <canvas hidden ref={scanner.canvasRef} />
                <button
                  className="vs-primary"
                  onClick={() =>
                    scanner.isScanning
                      ? scanner.stopCamera()
                      : (scanner.resetScanner(), scanner.startCamera())
                  }
                >
                  {scanner.isScanning ? t("关闭相机", "閉じる") : t("扫描点位码", "QRを読み取る")}
                </button>
                {scanner.cameraError && (
                  <p role="alert">
                    {t("请通过 HTTPS 打开并允许相机权限。", "HTTPSで開いてカメラを許可してください。")}
                  </p>
                )}
              </>
            )}
            {wrong && (
              <p role="alert">
                {s.mode === "qr"
                  ? t("请扫描本关的点位码", "この場所のQRを読み取ってください")
                  : t("答案不对，再试试。", "もう一度考えてみよう。")}
              </p>
            )}
            {hints.slice(0, hint).map((h, i) => (
              <p key={i} className="vs-hint">
                {h}
              </p>
            ))}
            {hints.length > hint && (
              <button className="vs-quiet" onClick={() => setHint(hint + 1)}>
                {t("查看提示", "ヒントを見る")} {hint + 1}/{hints.length}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="vs-vbody">
          <h2>{t("探索完成", "クリア")}</h2>
          <p>{v.finish?.[lang]}</p>
          {notes}
        </div>
      )}
    </div>
  );
}
