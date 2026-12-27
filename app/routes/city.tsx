import type { MetaFunction } from "@remix-run/node";
import { Link, useSearchParams } from "@remix-run/react";
import { useEffect, useState } from "react";
import { api, dateJapan, labels, message, type Lang, type Player, type T } from "~/city/common";
import { Town } from "~/city/Town";
import { Setagaya } from "~/city/Setagaya";
import { EventScreen } from "~/city/EventScreen";
import { Editor } from "~/city/Editor";
import type { Summary } from "../../server/city/race";
import "~/city/city.css";

export const meta: MetaFunction = ({ location }) => [
  {
    title:
      new URLSearchParams(location.search).get("lang") === "ja"
        ? "街巡り | チームで街歩き謎解き"
        : "街巡 · 日本城市解谜",
  },
  { name: "description", content: "结伴探索日本街头，解开沿途谜题。仲間と街を歩き、謎を解こう。" },
  { name: "referrer", content: "strict-origin-when-cross-origin" },
];

export default function City() {
  const [params, setParams] = useSearchParams();
  const [lang, setLang] = useState<Lang>(params.get("lang") === "ja" ? "ja" : "zh");
  const [data, setData] = useState<{ player: Player | null; events: Summary[] }>();
  const [error, setError] = useState<unknown>();
  const [version, refresh] = useState(0);
  const [city, setCity] = useState("");
  const t: T = (zh, ja) => (lang === "zh" ? zh : ja);
  const page = params.get("page"),
    id = params.get("event");
  const go = (next: Record<string, string>) => setParams({ ...next, lang });
  useEffect(() => {
    const url = params.get("lang");
    if (url === "ja" || url === "zh") setLang(url);
    else if (localStorage.getItem("city-lang") === "ja") setLang("ja");
  }, [params]);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "ja";
  }, [lang]);
  useEffect(() => {
    let active = true;
    setError(null);
    api<NonNullable<typeof data>>("events")
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [version, page, id]);
  const player = data?.player ?? null;
  const back = () =>
    go(id ? { event: id, ...(params.get("team") ? { team: params.get("team")! } : {}) } : {});
  const sync = () => {
    setData(undefined);
    refresh((x) => x + 1);
    back();
  };
  const auth = () => {
    const next = new URLSearchParams(params);
    next.set("page", "account");
    setParams(next);
  };
  return (
    <main className="cq" lang={lang === "zh" ? "zh-CN" : "ja"}>
      <header>
        <div className="cq-row cq-wrap">
          <Link className="cq-logo" to={"/city?lang=" + lang}>
            <span>◈</span>街巡 <small>MACHI QUEST</small>
          </Link>
          <div className="cq-row">
            <button
              className="cq-link"
              onClick={() => {
                const l = lang === "zh" ? "ja" : "zh";
                localStorage.setItem("city-lang", l);
                const next = new URLSearchParams(params);
                next.set("lang", l);
                setParams(next, { replace: true, preventScrollReset: true });
              }}
            >
              {t("日本語", "简体中文")}
            </button>
            <button className="cq-dark" onClick={auth}>
              {player?.name || t("登录", "ログイン")}
            </button>
          </div>
        </div>
      </header>
      <div className="cq-wrap cq-body">
        {(page || id) && (
          <button className="cq-link" onClick={() => (page === "account" ? back() : go({}))}>
            ← {page === "account" ? t("返回", "戻る") : t("活动大厅", "イベント一覧")}
          </button>
        )}
        {!!error && (
          <p role="alert">
            {message(error, t)} <button onClick={() => refresh((x) => x + 1)}>{t("重试", "再試行")}</button>
          </p>
        )}
        {page === "setagaya" ? (
          <Setagaya t={t} />
        ) : page === "practice" ? (
          <EventScreen t={t} lang={lang} id="" player={null} auth={auth} />
        ) : page === "account" ? (
          <Account t={t} player={player} sync={sync} />
        ) : page === "host" && player?.city ? (
          <Editor t={t} city={player.city} open={(event) => go({ event })} />
        ) : id ? (
          data && (
            <EventScreen
              key={id + player?.id}
              t={t}
              lang={lang}
              id={id}
              invite={params.get("team")}
              player={player}
              auth={auth}
            />
          )
        ) : (
          <>
            <section className="cq-hero">
              <div>
                <small>ASAKUSA / 東京・浅草</small>
                <h1>
                  {t("街角藏着谜题，", "街に謎あり、")}
                  <br />
                  {t("也藏着新朋友。", "出会いあり。")}
                </h1>
                <p>
                  {t("和同城队友一起，沿线索探索日本街头。", "仲間を見つけて、手がかりをたどる街歩きへ。")}
                </p>
                <button className="cq-dark" onClick={() => go({ page: "practice" })}>
                  {t("试玩浅草三关", "浅草の3問を体験")} →
                </button>
                <span>{t("免登录 · 线上体验", "登録不要・オンライン")}</span>
              </div>
              <Town />
            </section>
            <section className="cq-row post-invite">
              <div>
                <small>〒 SETAGAYA / 東京・世田谷</small>
                <h3>{t("迷路的明信片", "迷子の絵はがき")}</h3>
                {t("在街景插画里收集邮戳，解开投递码。", "街の絵から消印を集めて、配達コードを解こう。")}
              </div>
              <button className="cq-dark" onClick={() => go({ page: "setagaya" })}>
                {t("试玩世田谷五关", "世田谷の5問を体験")} →
              </button>
            </section>
            <div className="cq-row">
              <h2>{t("同城活动", "街歩きイベント")}</h2>
              <select aria-label={t("城市", "エリア")} value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">{t("所有城市", "全エリア")}</option>
                {[...new Set(data?.events.map((r) => r.city))].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            {!data && !error && <p>{t("加载中…", "読み込み中…")}</p>}
            {data && !data.events.some((r) => !city || r.city === city) && (
              <section className="cq-card">
                <h3>{t("还没有公开场次", "現在、公開中のイベントはありません")}</h3>
                <p>
                  {t(
                    "先试试浅草路线，熟悉找地点、答题和扫码三种玩法。",
                    "浅草の体験コースで、場所探し・謎解き・QRの読み取りを練習できます。"
                  )}
                </p>
              </section>
            )}
            <div className="cq-grid">
              {data?.events
                .filter((r) => !city || r.city === city)
                .map((r) => (
                  <Link className="cq-card" key={r.id} to={`/city?event=${r.id}&lang=${lang}`}>
                    <div className="cq-row">
                      <small>
                        {r.city} / {dateJapan(r.start, lang)} JST
                      </small>
                      <b>{labels(t)[r.status]}</b>
                    </div>
                    <h2>{r.title[lang]} →</h2>
                    <p>{r.intro[lang]}</p>
                    {r.count} {t("关", "問")} · {r.teams} {t("支队伍", "チーム")} · {r.meeting}
                  </Link>
                ))}
            </div>
            <footer className="cq-row">
              <Link to={"/studio?lang="+lang}>{t("场馆谜题工作台", "施設向け謎解きエディター")} →</Link>
              <Link to="/">QR Hunt ↗</Link>
              <button onClick={() => (player?.city ? go({ page: "host" }) : auth())}>
                {t("主理人中心", "主催者メニュー")} →
              </button>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}

function Account({ t, player, sync }: { t: T; player: Player | null; sync: () => void }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState<unknown>();
  return (
    <section className="cq-card cq-small">
      <h2>{player?.name || (register ? t("创建账号", "新規登録") : t("登录街巡", "ログイン"))}</h2>
      {player ? (
        <>
          <p>ID {player.id}</p>
          <button
            onClick={async () => {
              try {
                await api("logout", {});
                localStorage.removeItem("city-session");
                sync();
              } catch (e) {
                setError(e);
              }
            }}
          >
            {t("退出登录", "ログアウト")}
          </button>
          <h3>{t("主理人授权", "主催者の権限")}</h3>
          {player.city && (
            <Link to="/city?page=host">
              {player.city} · {t("创建活动", "イベント作成")} →
            </Link>
          )}
          <details>
            <summary>{t("平台管理员授权账号", "管理者によるアカウントの承認")}</summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                try {
                  await api("grant", { id: f.get("id"), city: f.get("city") }, String(f.get("admin")));
                  sync();
                } catch (err) {
                  setError(err);
                }
              }}
            >
              <input name="id" required defaultValue={player.id} placeholder="ID" />
              <input name="city" required placeholder={t("城市（日文原名）", "開催エリア")} />
              <input name="admin" required type="password" placeholder={t("平台管理码", "管理コード")} />
              <button>{t("授权", "承認する")}</button>
            </form>
          </details>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              const result = await api<{ token: string }>("login", { ...Object.fromEntries(f), register });
              localStorage.setItem("city-session", result.token);
              sync();
            } catch (err) {
              setError(err);
            }
          }}
        >
          <label>
            {t("公开昵称（用于登录）", "表示名（ログイン用）")}
            <input required maxLength={24} name="name" autoComplete="username" />
          </label>
          <label>
            {t("密码（至少 8 位）", "パスワード（8文字以上）")}
            <input
              name="password"
              required
              type="password"
              minLength={8}
              maxLength={100}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <button className="cq-dark">
            {register ? t("注册并登录", "登録してログイン") : t("登录", "ログイン")}
          </button>
          <button
            type="button"
            className="cq-link"
            onClick={() => {
              setRegister(!register);
              setError(null);
            }}
          >
            {register ? t("已有账号，登录", "ログインに戻る") : t("新用户注册", "新規登録")}
          </button>
        </form>
      )}
      {!!error && <p role="alert">{message(error, t)}</p>}
    </section>
  );
}
