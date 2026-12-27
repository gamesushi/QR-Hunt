import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useSearchParams } from "react-router-dom";
import { ToastProvider } from "~/components/Toast";
import { StudioEditor, type Shelf } from "~/routes/studio";
import { Mark, Postcard } from "~/studio/Postcard";
import "./cloud.css";

type Snapshot = { shelf: Shelf | null; revision: string | null };
const api = (kind: string, method = "GET", body?: unknown) =>
  fetch("/api/studio?kind=" + kind, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

function Controls({ initial, shelf, lang }: { initial: Snapshot; shelf: Shelf; lang: string }) {
  const ja = lang === "ja";
  const [synced, setSynced] = useState(initial);
  const [base] = useState(shelf);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(0);
  const dirty = shelf !== (synced.shelf ?? base);
  const save = useCallback(async () => {
    setBusy(true);
    setError(0);
    try {
      const body = { revision: synced.revision, shelf };
      if (new Blob([JSON.stringify(body)]).size > 4100000) {
        setError(413);
        return;
      }
      const r = await api("drafts", "PUT", body);
      if (!r.ok) {
        setError(r.status);
        return;
      }
      setSynced({ shelf, revision: (await r.json()).revision });
    } catch {
      setError(503);
    } finally {
      setBusy(false);
    }
  }, [shelf, synced]);
  useEffect(() => {
    if (!dirty) return;
    function guard(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    const timer = !error && !busy ? window.setTimeout(save, 5000) : undefined;
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeunload", guard);
    };
  }, [dirty, error, busy, save]);
  async function logout() {
    if (dirty && !confirm(ja ? "未保存の変更を破棄しますか？" : "放弃尚未保存的修改并退出？")) return;
    setBusy(true);
    try {
      const r = await api("session", "DELETE", {});
      if (!r.ok) throw Error();
      setSynced({ shelf, revision: null });
      window.setTimeout(() => location.reload(), 100);
    } catch {
      setBusy(false);
      window.alert(ja ? "ログアウト失敗" : "退出失败，请重试");
    }
  }
  const note =
    error === 409
      ? ja
        ? "別の端末で更新済み。書き出してから再読込"
        : "云端已有更新，请先导出再刷新"
      : error === 401
      ? ja
        ? "再ログインが必要です。先に書き出してください"
        : "登录已过期，请先导出再登录"
      : error === 413
      ? ja
        ? "容量超過。画像を減らしてください"
        : "总容量超限，请减少图片"
      : error
      ? ja
        ? "保存失敗。入力と通信を確認"
        : "保存失败，请检查输入和网络"
      : busy
      ? ja
        ? "通信中…"
        : "同步中…"
      : dirty
      ? ja
        ? "未保存"
        : "有未保存的修改"
      : synced.shelf
      ? ja
        ? "クラウドに保存済み"
        : "已保存到云端"
      : ja
      ? "テンプレート"
      : "模板草稿";
  return (
    <div className="vs-cloud">
      <span role="status" className={error ? "vs-alert" : dirty ? "" : "vs-save"}>
        {note}
      </span>
      <button disabled={busy || (!dirty && !!synced.shelf) || error === 409} onClick={save}>
        {ja ? "保存" : "保存到云端"}
      </button>
      <button disabled={busy} className="vs-quiet" onClick={logout}>
        {ja ? "ログアウト" : "退出"}
      </button>
    </div>
  );
}

function Gate() {
  const [params, setParams] = useSearchParams();
  const ja = params.get("lang") === "ja";
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(0);
  useEffect(() => {
    document.documentElement.lang = ja ? "ja" : "zh-CN";
  }, [ja]);
  async function open(code?: string) {
    setBusy(true);
    setError(0);
    try {
      if (code) {
        const login = await api("session", "POST", { code });
        if (!login.ok) {
          setError(login.status);
          return;
        }
      }
      const result = await api("drafts");
      if (result.ok) setSnapshot(await result.json());
      else if (result.status !== 401 || code) setError(503);
    } catch {
      setError(503);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void open();
  }, []);
  if (snapshot)
    return (
      <StudioEditor
        cloud={{
          shelf: snapshot.shelf,
          controls: (shelf, lang) => <Controls initial={snapshot} shelf={shelf} lang={lang} />,
        }}
      />
    );
  return (
    <main className="vs vs-gate">
      <section>
        <header>
          <div className="vs-brand">
            <Mark />
            街巡 <em>Studio</em>
          </div>
          <button className="vs-quiet" onClick={() => setParams({ lang: ja ? "zh" : "ja" })}>
            {ja ? "简体中文" : "日本語"}
          </button>
        </header>
        <div className="vs-cover">
          <Postcard type="town" />
          <h1>{ja ? "主催者ログイン" : "主理人登录"}</h1>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.currentTarget.elements.namedItem("code") as HTMLInputElement;
            const code = input.value.trim();
            input.value = "";
            if (code) void open(code);
          }}
        >
          <label>
            {ja ? "管理用ログインコード" : "管理员登录码"}
            <input name="code" type="password" autoComplete="current-password" required maxLength={128} />
          </label>
          {error !== 0 && (
            <p role="alert">
              {error === 401
                ? ja
                  ? "コードが違います"
                  : "登录码不正确"
                : error === 429
                ? ja
                  ? "しばらくお待ちください"
                  : "尝试次数过多，请稍后再试"
                : ja
                ? "接続できません。再試行してください"
                : "连接失败，请重试"}
            </p>
          )}
          <button className="vs-primary" disabled={busy}>
            {busy ? (ja ? "接続中…" : "连接中…") : ja ? "編集画面へ" : "进入工作台"}
          </button>
        </form>
        <a href="/">{ja ? "体験版をプレイ" : "前往玩家试玩页"} ↗</a>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <ToastProvider>
      <Gate />
    </ToastProvider>
  </BrowserRouter>
);
