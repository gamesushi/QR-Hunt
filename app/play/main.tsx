import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ToastProvider } from "../components/Toast";
import { Mark, Postcard } from "../studio/Postcard";
import { Visitor } from "../studio/Visitor";
import { Icon } from "../studio/Icon";
import { publicStep, solves, type Lang } from "../../server/studio/model";
import { trials } from "./routes";
import "../studio/studio.css";
import "./play.css";

const routes = trials();
const key = (id: string) => "machi-trial-1-" + id;
function read(id: string) {
  try {
    return localStorage.getItem(key(id));
  } catch {
    return null;
  }
}
function write(id: string, val: string) {
  try {
    localStorage.setItem(key(id), val);
    return true;
  } catch {
    return false;
  }
}
function Game() {
  const [lang, setLang] = useState<Lang>(() =>
    (new URLSearchParams(location.search).get("lang") || read("lang")) === "ja" ? "ja" : "zh"
  );
  const t = (zh: string, ja: string) => (lang === "ja" ? ja : zh);
  const [slug, go] = useState(location.hash.slice(1));
  const [storage, stored] = useState(true);
  const [progress, setProgress] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      routes.map((r) => {
        const n = Number(read(r.type));
        return [r.type, Number.isInteger(n) && n >= 0 && n <= r.steps.length ? n : 0];
      })
    )
  );
  const route = routes.find((r) => r.type === slug);
  const pos = progress[slug] || 0;
  useEffect(() => {
    function sync() {
      go(location.hash.slice(1));
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = (route?.title[lang] || (lang === "zh" ? "在线解谜试玩" : "謎解き体験")) + " · 街巡";
  }, [lang, route]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug, pos]);
  function advance(n: number) {
    stored(write(slug, String(n)));
    setProgress((prev) => ({ ...prev, [slug]: n }));
  }
  function language() {
    const next = lang === "zh" ? "ja" : "zh";
    setLang(next);
    write("lang", next);
    if (location.protocol === "https:" || location.protocol === "http:") {
      const url = new URL(location.href);
      url.searchParams.set("lang", next);
      history.replaceState(null, "", url.href);
    }
  }
  return (
    <main className="vs vs-guest trial">
      <div>
        <header>
          {route ? (
            <a href="#routes" className="trial-back">
              <Icon name="back" />
              {t("路线", "一覧")}
            </a>
          ) : (
            <div className="vs-brand">
              <Mark />
              街巡
            </div>
          )}
          {route && <strong>{route.title[lang]}</strong>}
          <button onClick={language}>
            <Icon name="globe" />
            {t("日本語", "中文")}
          </button>
        </header>
        {!storage && (
          <p role="status">
            {t(
              "浏览器不允许保存，本次进度仅在页面内有效。",
              "保存できません。この画面を閉じると進行状況が失われます。"
            )}
          </p>
        )}
        {route ? (
          <>
            <Visitor
              key={slug + pos}
              visit={publicStep(route, pos)}
              lang={lang}
              journal={route.steps.slice(0, pos).map(({ title, explain }) => ({ title, explain }))}
              submit={async (value) => {
                if (!solves(route.steps[pos], value, "")) return false;
                advance(pos + 1);
                return true;
              }}
            />
            <div className="trial-actions">
              {pos === route.steps.length && (
                <a className="trial-home" href="#routes">
                  {t("探索其他路线", "別のコースへ")}
                  <Icon name="arrow" />
                </a>
              )}
              {pos > 0 && (
                <button
                  className="vs-quiet"
                  onClick={() => {
                    if (
                      window.confirm(
                        t(
                          "清空这条路线的进度并重新开始？",
                          "このコースの進行状況を消して最初からやり直しますか？"
                        )
                      )
                    )
                      advance(0);
                  }}
                >
                  <Icon name="restart" />
                  {t("从头开始", "最初から")}
                </button>
              )}
            </div>
          </>
        ) : (
          <section className="trial-list">
            <h1>{t("选择一条解谜路线", "謎解きコースを選ぶ")}</h1>
            <p>
              {t(
                "在线试玩 · 无需到场或扫码，随时查看线索笔记。",
                "オンライン体験版。現地訪問やQRは不要です。"
              )}
            </p>
            {routes.map((r) => (
              <a className="trial-route" key={r.type} href={"#" + r.type}>
                <div className="vs-cover">
                  <Postcard type={r.type} />
                  <div className="vs-kind">
                    <Icon name="map" />
                    {r.venue[lang]}
                  </div>
                  <h2>{r.title[lang]}</h2>
                  <span>
                    {progress[r.type] === r.steps.length
                      ? t("已通关", "クリア")
                      : progress[r.type]
                      ? t("继续探索", "続きから")
                      : t("开始解谜", "スタート")}{" "}
                    · {progress[r.type] || 0} / {r.steps.length} <Icon name="arrow" />
                  </span>
                </div>
                <p>{r.intro[lang]}</p>
              </a>
            ))}
            <small>
              {t(
                "场景均为虚构。进度仅保存在当前浏览器。",
                "架空のコースです。進行状況はこのブラウザのみに保存されます。"
              )}
            </small>
          </section>
        )}
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <ToastProvider>
    <Game />
  </ToastProvider>
);
