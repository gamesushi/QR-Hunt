import { useSearchParams } from "@remix-run/react";
import { useEffect, useState } from "react";
import type { Visit, Lang } from "../../server/studio/model";
import { Visitor, type Journal } from "~/studio/Visitor";
import "~/studio/studio.css";
export const meta = () => [{ title: "街巡 · Venue Quest" }];
type ResponseData = { visit: Visit; journal: Journal; token: string };
async function request(id: string, payload: object) {
  const key = "visit-" + id;
  const response = await fetch(
    (import.meta.env.VITE_STUDIO_CLOUD ? "/api/studio?kind=visit&id=" : "/api/v1/studio/visit/") +
      encodeURIComponent(id),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + (localStorage.getItem(key) || ""),
      },
      body: JSON.stringify(payload),
    }
  );
  if (!response.ok) throw new Error(String(response.status));
  const data: ResponseData = await response.json();
  localStorage.setItem(key, data.token);
  return data;
}
export default function VisitPage() {
  const [query] = useSearchParams(),
    id = query.get("id") || "";
  const [lang, language] = useState<Lang>(query.get("lang") === "ja" ? "ja" : "zh");
  const [error, fail] = useState(false);
  const [data, set] = useState<ResponseData>();
  const t = (zh: string, ja: string) => (lang === "zh" ? zh : ja);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    let active = true;
    set(undefined);
    request(id, { action: "open" })
      .then((d) => {
        if (active) set(d);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [id]);
  return (
    <main className="vs vs-guest">
      <div>
        <header>
          <strong>{data?.visit.title[lang]}</strong>
          <button onClick={() => language(lang === "zh" ? "ja" : "zh")}>{t("日本語", "简体中文")}</button>
        </header>
        {error && (
          <p role="alert">
            {t(
              "活动已下线或连接中断，刷新页面后重试。",
              "公開終了または通信エラーです。再読み込みしてください。"
            )}
          </p>
        )}
        {data && (
          <Visitor
            key={data.visit.index}
            visit={data.visit}
            journal={data.journal}
            lang={lang}
            submit={async (value) => {
              try {
                const next = await request(id, {
                  action: "submit",
                  index: data.visit.index,
                  value,
                });
                set(next);
                fail(false);
                window.scrollTo(0, 0);
                return true;
              } catch (e) {
                if (e instanceof Error && e.message === "422") return false;
                fail(true);
                return true;
              }
            }}
          />
        )}
      </div>
    </main>
  );
}
