import { TextForm } from "./TextForm";
import { useEffect, useRef, useState } from "react";
import type { Action } from "../../server/city/model";
import { play, view, type RaceView } from "../../server/city/race";
import {
  api,
  dateJapan,
  demoUser,
  labels,
  message,
  practice,
  type Lang,
  type Player,
  type T,
} from "./common";
import { Game, Host } from "./Game";

export type Send = (a: Action) => Promise<boolean>;
type Props = {
  id: string;
  player: Player | null;
  t: T;
  lang: Lang;
  invite?: string | null;
  auth: () => void;
};
export function EventScreen({ id, player, t, lang, invite, auth }: Props) {
  const [race, setRace] = useState<RaceView>();
  const [error, setError] = useState<unknown>();
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const version = useRef(0);
  const demo = useRef<ReturnType<typeof practice>>();
  const path = "events/" + encodeURIComponent(id);
  useEffect(() => {
    if (!id) {
      demo.current = practice();
      setRace(view(demo.current, demoUser.id, Date.now()));
      return;
    }
    if (window.location.hash.startsWith("#check=")) {
      sessionStorage.setItem("check:" + id, window.location.hash.slice(7));
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search
      );
    }
    let active = true;
    let latest = 0;
    const load = async () => {
      const current = version.current;
      const request = ++latest;
      try {
        const result = await api<RaceView>(path);
        if (active && current === version.current && request === latest) {
          setRace(result);
          setOffline(false);
        }
      } catch {
        if (active && request === latest) setOffline(true);
      }
    };
    void load();
    const stream = new EventSource("/api/v1/city/" + path + "/updates");
    let refresh: ReturnType<typeof setTimeout>;
    stream.onmessage = () => {
      clearTimeout(refresh);
      refresh = setTimeout(load, 200);
    };
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);
    window.addEventListener("online", load);
    return () => {
      active = false;
      clearInterval(timer);
      clearTimeout(refresh);
      stream.close();
      window.removeEventListener("online", load);
    };
  }, [id, path]);
  const send: Send = async (a) => {
    if (busy) return false;
    setError(null);
    setBusy(true);
    version.current++;
    try {
      if (demo.current) {
        play(demo.current, demoUser, a, Date.now());
        setRace(view(demo.current, demoUser.id, Date.now()));
      } else {
        setRace(await api<RaceView>(path, a));
        if (a.type === "scan") sessionStorage.removeItem("check:" + id);
        setOffline(false);
      }
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      version.current++;
      setBusy(false);
    }
  };
  if (!race)
    return (
      <p>
        {offline
          ? t("无法加载活动，请检查链接或网络", "イベントのURLと通信状況を確認してください")
          : t("加载中…", "読み込み中…")}
      </p>
    );
  const { mine, board, status, manage } = race;
  const share = new URL("/city", window.location.origin);
  share.searchParams.set("event", id);
  share.searchParams.set("lang", lang);
  if (mine && status === "open") share.searchParams.set("team", mine.id);
  const finished = mine?.rank || status === "ended";
  return (
    <>
      <section className="cq-card cq-head">
        <small>
          {id
            ? race.city + " / " + labels(t)[status]
            : t("线上试玩 · 模拟扫码与定位", "オンライン体験・QRと位置情報は模擬")}
        </small>
        <h2>{race.title[lang]}</h2>
        <p>{race.intro[lang]}</p>
        {!!id && (
          <>
            <p>
              {dateJapan(race.start, lang)} – {dateJapan(race.end, lang)} JST
              <br />
              {t("集合", "集合")} {race.meeting} · {race.count}
              {t(" 关", "問")} · {race.capacity}
              {t(" 人/队", "人まで")}
              {race.requiresGps ? " · GPS " + t("必需", "必須") : ""}
            </p>
            <div className="cq-actions">
              <a
                className="cq-dark"
                target="_blank"
                rel="noreferrer"
                href={"https://line.me/R/msg/text/?" + encodeURIComponent(race.title[lang] + "\n" + share)}
              >
                {mine && status === "open"
                  ? t("LINE 邀请队友", "LINE で招待")
                  : t("分享到 LINE", "LINE で共有")}
              </a>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(share.href);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {
                    window.prompt(t("复制链接", "リンクをコピー"), share.href);
                  }
                }}
              >
                {copied ? t("已复制", "コピー済み") : t("复制链接", "リンクをコピー")}
              </button>
            </div>
          </>
        )}
        {race.notices.map((n, i) => (
          <p key={i}>📣 {n}</p>
        ))}
      </section>
      {offline && (
        <p role="alert">{t("连接中断，进度以服务器确认为准", "切断されました。再接続をお待ちください")}</p>
      )}
      {!!error && (
        <div className="cq-error" role="alert">
          {message(error, t)} <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      <div aria-busy={busy} className="cq-grid">
        <div>
          {manage ? (
            <Host race={race} send={send} t={t} fail={setError} />
          ) : mine ? (
            <>
              <section className="cq-card">
                <div className="cq-row">
                  <h3>
                    {mine.name} {mine.index} / {race.count}
                  </h3>
                  <b>{labels(t)[status]}</b>
                </div>
                <progress max={race.count} value={mine.index} />
                {mine.rank ? (
                  <>
                    <h2>
                      {t("完赛！第 ", "ゴール！ 第 ")}
                      {mine.rank}
                      {t(" 名", " 位")}
                    </h2>
                    {!id && (
                      <button
                        onClick={() => {
                          demo.current = practice();
                          setRace(view(demo.current, demoUser.id, Date.now()));
                          setError(null);
                        }}
                      >
                        {t("再玩一次", "もう一度遊ぶ")}
                      </button>
                    )}
                  </>
                ) : race.stage ? (
                  <Game
                    key={mine.index}
                    race={race}
                    t={t}
                    lang={lang}
                    send={send}
                    fail={setError}
                    demo={demo.current}
                  />
                ) : (
                  <p>
                    {status === "open"
                      ? t("等待主理人统一发令。先和队友打个招呼吧！", "開始までチームに挨拶してみよう！")
                      : labels(t)[status]}
                  </p>
                )}
                {mine.history.map((h, i) => (
                  <p key={i}>
                    ✓ {h.place} {mine.members.find((m) => m.id === h.by)?.name}
                  </p>
                ))}
              </section>
              {!!player && <Team race={race} user={player.id} send={send} t={t} finished={!!finished} />}
            </>
          ) : (
            status === "open" && (
              <section className="cq-card">
                <h3>{t("寻找队友", "仲間を探す")}</h3>
                {!player ? (
                  <button className="cq-dark" onClick={auth}>
                    {t("登录或注册后组队", "ログイン・登録して参加")}
                  </button>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      await send({
                        type: "create",
                        name: String(f.get("team")),
                        bio: String(f.get("bio")),
                        language: f.get("language") as Lang | "both",
                      });
                    }}
                  >
                    <input
                      name="team"
                      placeholder={t("新队伍名称", "新しいチーム名")}
                      required
                      maxLength={24}
                    />
                    <label>
                      {t("队内交流语言", "チームの会話言語")}
                      <select name="language" defaultValue={lang}>
                        <option value="zh">中文</option>
                        <option value="ja">日本語</option>
                        <option value="both">中文 ＋ 日本語</option>
                      </select>
                    </label>
                    <input
                      name="bio"
                      placeholder={t("介绍你们的兴趣、步行节奏", "趣味や歩くペースを紹介")}
                      required
                      maxLength={120}
                    />
                    <button className="cq-dark">{t("创建并公开招募", "チームを作って募集")}</button>
                  </form>
                )}
                {board
                  .slice()
                  .sort((a, b) => Number(b.id === invite) - Number(a.id === invite))
                  .map((team) => (
                    <article key={team.id}>
                      <h3>
                        {team.id === invite ? "★ " : ""}
                        {team.name} {team.size}/{race.capacity}
                      </h3>
                      {team.language && (
                        <b>{{ zh: "中文", ja: "日本語", both: "中文 ＋ 日本語" }[team.language]}</b>
                      )}
                      <p>{team.bio}</p>
                      {player &&
                        team.size < race.capacity &&
                        (team.applied ? (
                          <b>{t("等待队长审批", "承認待ち")}</b>
                        ) : (
                          <TextForm
                            label={t("申请入队", "参加申請")}
                            placeholder={t(
                              "一句话介绍自己（替换之前的申请）",
                              "自己紹介（前の申請を置き換えます）"
                            )}
                            submit={(bio) => send({ type: "apply", team: team.id, bio })}
                          />
                        ))}
                    </article>
                  ))}
              </section>
            )
          )}
        </div>
        <section className="cq-card">
          <h3>{status === "open" ? t("参赛队伍", "参加チーム") : t("实时排名", "ランキング")}</h3>
          {!board.length && <p>{t("还没有队伍", "参加チームはまだありません")}</p>}
          {board.map((team) => (
            <article key={team.id}>
              <div className="cq-row">
                <b>
                  {team.rank ? "#" + team.rank + " " : ""}
                  {team.name}
                </b>
                <span>
                  {status === "open"
                    ? team.size + "/" + race.capacity
                    : team.rank
                    ? ((team.elapsed ?? 0) / 1000).toFixed(2) + " s"
                    : team.index + "/" + race.count}
                </span>
              </div>
              {team.canVerify && status === "live" && (
                <TextForm
                  label={t("人工核验放行", "現地確認で承認")}
                  placeholder={t("填写现场核验理由", "確認理由")}
                  submit={(text) => send({ type: "verify", text, team: team.id, index: team.index })}
                />
              )}
            </article>
          ))}
        </section>
      </div>
    </>
  );
}

function Team({
  race,
  user,
  t,
  send,
  finished,
}: {
  race: RaceView;
  user: string;
  t: T;
  send: Send;
  finished: boolean;
}) {
  const team = race.mine!;
  return (
    <section className="cq-card">
      <h3>{t("我的队伍", "チーム")}</h3>
      {team.members.map((m, i) => (
        <article key={m.id}>
          <b>
            {i === 0 ? "★ " : ""}
            {m.name}
          </b>
          {m.id !== user && !m.blocked && (
            <>
              {finished && (
                <>
                  <p>
                    {t("双方同意后才会互相显示联系方式。", "双方が同意した場合のみ連絡先が表示されます。")}
                  </p>
                  {m.contact && <p>{m.contact}</p>}
                  {m.offered ? (
                    <button onClick={() => send({ type: "contact", user: m.id, text: "" })}>
                      {t("撤回交换意愿", "交換を取り消す")}
                    </button>
                  ) : (
                    <TextForm
                      label={t("同意交换", "交換に同意")}
                      placeholder={t("我的联系方式", "自分の連絡先")}
                      submit={(text) => send({ type: "contact", user: m.id, text })}
                    />
                  )}
                </>
              )}
              <details>
                <summary>{t("屏蔽或举报", "ブロック・通報")}</summary>
                <TextForm
                  label={t("举报", "通報")}
                  placeholder={t("向主理人说明原因", "主催者に理由を伝える")}
                  submit={(text) => send({ type: "report", user: m.id, text })}
                />
                <button onClick={() => send({ type: "block", user: m.id })}>{t("屏蔽", "ブロック")}</button>
              </details>
            </>
          )}
          {m.blocked && t(" · 已屏蔽", " · ブロック中")}
        </article>
      ))}
      {team.requests.map((m) => (
        <article key={m.id}>
          <b>{m.name}</b>
          <p>{m.bio}</p>
          <button onClick={() => send({ type: "approve", user: m.id })}>{t("同意加入", "承認")}</button>
          <button onClick={() => send({ type: "reject", user: m.id })}>{t("拒绝", "却下")}</button>
        </article>
      ))}
      {race.status === "open" && (
        <button onClick={() => send({ type: "leave" })}>{t("退出队伍", "チームを抜ける")}</button>
      )}
      <h3>{t("队内聊天", "チームチャット")}</h3>
      <div className="cq-chat">
        {team.chat.map((m, i) => (
          <p key={i}>
            <b>{m.by.name} </b>
            {m.text}
          </p>
        ))}
      </div>
      {race.status !== "ended" && (
        <TextForm
          label={t("发送", "送信")}
          placeholder={t("和队友打个招呼", "チームにメッセージ")}
          submit={(text) => send({ type: "chat", text })}
        />
      )}
    </section>
  );
}
