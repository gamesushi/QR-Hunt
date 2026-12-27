import { useEffect, useState } from "react";
import { useQRScanner } from "~/hooks/useQRScanner";
import { SpotMap } from "./SpotMap";
import type { RaceView, Race } from "../../server/city/race";
import type { Send } from "./EventScreen";
import { TextForm } from "./TextForm";
import type { Lang, T } from "./common";

type Props = { race: RaceView; send: Send; t: T; fail: (e: unknown) => void };
function locate() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("gps"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 15000,
    });
  });
}
export function Game({ race, t, lang, send, fail, demo }: Props & { lang: Lang; demo?: Race }) {
  const stage = race.stage!;
  const { index, answered } = race.mine!;
  const [pending, setPending] = useState(() => sessionStorage.getItem("check:" + race.id));
  useEffect(() => {
    const check = () => {
      if (!window.location.hash.startsWith("#check=")) return;
      const code = window.location.hash.slice(7);
      sessionStorage.setItem("check:" + race.id, code);
      setPending(code);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search
      );
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [race.id]);
  const [gpsBusy, setGpsBusy] = useState(false);
  const verify = async (code: string) => {
    let gps;
    if (stage.kind === "C") {
      setGpsBusy(true);
      try {
        if (demo) gps = { lat: stage.target!.lat, lng: stage.target!.lng, accuracy: 1, at: Date.now() };
        else {
          const pos = await locate();
          gps = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            at: pos.timestamp,
          };
        }
      } catch {
        fail(new Error("gps"));
        return false;
      } finally {
        setGpsBusy(false);
      }
    }
    return send({ type: "scan", index, code, gps });
  };
  const scanner = useQRScanner({
    silent: true,
    onScan: async (value) => {
      try {
        const url = new URL(value);
        if (
          url.origin === location.origin &&
          url.searchParams.get("event") === race.id &&
          url.hash.startsWith("#check=")
        ) {
          await verify(url.hash.slice(7));
          return true;
        }
      } catch {
        /* Invalid QR */
      }
      fail(new Error("order"));
      return true;
    },
  });
  const target = stage.target;
  return (
    <>
      <small>
        {stage.kind} /{" "}
        {stage.kind === "A"
          ? t("找地点扫码", "場所を探してQRを読み取る")
          : stage.kind === "B"
          ? t("答题后扫码", "謎解きとQR")
          : t("答题、扫码与定位", "謎解き・QR・位置確認")}
      </small>
      <h3>{stage.clue[lang]}</h3>
      {stage.hint ? (
        <p>{stage.hint[lang]}</p>
      ) : (
        stage.hasHint && (
          <button className="cq-link" onClick={() => send({ type: "hint", index })}>
            {t("查看提示", "ヒントを見る")} ↗
          </button>
        )
      )}
      {stage.kind !== "A" && !answered ? (
        <TextForm
          label={t("提交", "回答")}
          placeholder={t("中文或日文答案", "日本語または中国語で回答")}
          submit={(text) => send({ type: "answer", index, text })}
        />
      ) : (
        <>
          {target && (
            <article>
              <b>✓ {target.place}</b>
              <SpotMap t={t} lat={target.lat} lng={target.lng} />
              {stage.kind === "C" && (
                <p>
                  {t("扫码时确认位置，允许半径", "読み取り時に位置を確認。許容半径")} {target.radius} m
                </p>
              )}
              {!demo && (
                <p>
                  <a
                    href={`https://www.google.com/maps?q=${target.lat},${target.lng}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("查看地图与导航", "地図と経路を見る")} ↗
                  </a>
                </p>
              )}
            </article>
          )}
          {demo ? (
            <article>
              <p>{t("选择要模拟扫描的现场码", "読み取る模擬QRを選択")}</p>
              <div className="cq-actions">
                {[1, 0, 2].map((n) => (
                  <button key={n} onClick={() => verify(demo.stages[n].code)}>
                    {demo.stages[n].place}
                  </button>
                ))}
              </div>
            </article>
          ) : (
            <>
              {pending && (
                <article>
                  <button onClick={() => verify(pending)}>
                    {t("确认刚才扫描的二维码", "読み取ったQRを確認")}
                  </button>
                  <button
                    onClick={() => {
                      sessionStorage.removeItem("check:" + race.id);
                      setPending(null);
                    }}
                  >
                    ×
                  </button>
                </article>
              )}
              {scanner.isScanning && <video ref={scanner.videoRef} muted playsInline autoPlay />}
              <canvas hidden ref={scanner.canvasRef} />
              {scanner.cameraError && (
                <p role="alert">
                  {t(
                    "无法打开相机，请在系统浏览器中使用 HTTPS 并允许相机权限。",
                    "カメラを起動できません。端末のブラウザでHTTPSを使用し、カメラを許可してください。"
                  )}
                </p>
              )}
              <button
                disabled={gpsBusy}
                className="cq-dark"
                onClick={() => (scanner.isScanning ? scanner.stopCamera() : scanner.startCamera())}
              >
                {gpsBusy
                  ? t("正在定位", "位置確認中")
                  : scanner.isScanning
                  ? t("关闭相机", "閉じる")
                  : t("扫描现场二维码", "現地のQRを読み取る")}
              </button>
            </>
          )}
        </>
      )}
    </>
  );
}

async function download(race: RaceView) {
  const [{ default: QR }, { default: Zip }] = await Promise.all([import("qrcode"), import("jszip")]);
  const zip = new Zip();
  const list: string[] = [];
  for (const [i, s] of race.manage!.stages.entries()) {
    const url = new URL("/city", location.origin);
    url.searchParams.set("event", race.id);
    url.hash = "check=" + s.code;
    const png = await QR.toDataURL(url.href, { width: 900, errorCorrectionLevel: "M" });
    zip.file(i + 1 + ".png", png.split(",")[1], { base64: true });
    list.push([i + 1, s.kind, s.place, s.lat, s.lng].join(" "));
  }
  zip.file("spots.txt", list.join("\n"));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
  link.download = "city-" + race.id + ".zip";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export function Host({ race, t, send, fail }: Props) {
  return (
    <section className="cq-card">
      <h3>{t("主理人控制台", "主催者メニュー")}</h3>
      <div className="cq-actions">
        {race.status === "open" && (
          <button className="cq-dark" onClick={() => send({ type: "start" })}>
            {t("统一开赛", "一斉スタート")}
          </button>
        )}
        {race.status === "live" && (
          <button onClick={() => send({ type: "pause" })}>{t("暂停", "一時停止")}</button>
        )}
        {race.status === "paused" && (
          <button onClick={() => send({ type: "resume" })}>{t("继续", "再開")}</button>
        )}
        {race.status !== "ended" && (
          <button
            onClick={() => {
              if (
                window.confirm(t("结束后无法恢复，确定结束吗？", "終了すると再開できません。終了しますか？"))
              )
                void send({ type: "end" });
            }}
          >
            {t("结束比赛", "終了")}
          </button>
        )}
        <button onClick={() => download(race).catch(fail)}>{t("下载二维码包", "QR一括保存")} ↓</button>
      </div>
      <TextForm
        label={t("发送", "送信")}
        placeholder={t("全场公告", "全体へのお知らせ")}
        submit={(text) => send({ type: "announce", text })}
      />
      {race.manage!.stages.map((s, index) => (
        <article className="cq-row" key={s.code}>
          <span>
            {index + 1} · {s.kind} {s.place}
          </span>
          {race.status !== "ended" && (
            <button
              onClick={() => {
                if (
                  window.confirm(
                    t(
                      "旧码将立即作废，请重新下载打印。确认换码？",
                      "古いQRは無効になります。再発行しますか？"
                    )
                  )
                )
                  void send({ type: "replace", index });
              }}
            >
              {t("换码", "再発行")}
            </button>
          )}
        </article>
      ))}
      <details>
        <summary>{t("操作记录及举报", "履歴・通報")}</summary>
        {race.manage!.log.map((l, i) => (
          <p key={i}>
            {new Date(l.at).toISOString()} {l.by} {l.text}
          </p>
        ))}
      </details>
    </section>
  );
}
