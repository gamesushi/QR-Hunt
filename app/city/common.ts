import { createRace, play } from "../../server/city/race";
import type { Course, Pair } from "../../server/city/model";

export type Lang = keyof Pair;
export type T = (zh: string, ja: string) => string;
export type Player = { name: string; id: string; city: string | null };

export const api = async <R>(path: string, body?: unknown, admin?: string): Promise<R> => {
  const token = localStorage.getItem("city-session");
  const res = await fetch("/api/v1/city/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(admin ? { "x-admin-code": admin } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(res.status === 429 ? "slow" : (await res.json()).error);
  return res.json();
};
export function message(error: unknown, t: T) {
  const errors: Record<string, string> = {
    forbidden: t("没有此操作的权限", "この操作を行う権限がありません"),
    missing: t("找不到该活动或账号", "イベントまたはアカウントが見つかりません"),
    wrong: t("答案还不对，再试一次", "残念、もう一度考えてみよう"),
    order: t("请扫描当前关卡的二维码", "現在のスポットのQRコードを読み取ってください"),
    gps: t(
      "请在目标附近开启精确定位后重试，或联系主理人",
      "現地で正確な位置情報を許可して再試行するか、主催者にご相談ください"
    ),
    early: t("还没到预定开赛时间", "開始予定時刻前です"),
    taken: t("这个名字已被使用", "この名前は使用されています"),
    invalid: t(
      "请检查必填项、时间、关卡设置及当前活动状态",
      "必須項目、時刻、ステージ設定、開催状況を確認してください"
    ),
    full: t("队伍已满", "チームは満員です"),
    login: t("请检查账号和密码，重新登录", "名前とパスワードを確認してログインしてください"),
    slow: t("请稍后再试", "しばらくしてからもう一度お試しください"),
  };
  return (
    errors[error instanceof Error ? error.message : ""] ??
    t("操作未确认，请检查网络和权限后重试", "通信状況や権限を確認し、もう一度お試しください")
  );
}
export function dateJapan(date: number, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "zh-CN", {
    timeZone: "Asia/Tokyo",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}
export const labels = (t: T) => ({
  open: t("招募中", "募集中"),
  live: t("进行中", "開催中"),
  paused: t("已暂停", "一時停止"),
  ended: t("已结束", "終了"),
});
export const samples: Course["stages"] = [
  {
    kind: "A",
    clue: {
      zh: "风和雷分立两侧，巨大的红灯笼悬在正中。你要去的是哪一道门？",
      ja: "風と雷が左右を守り、大きな赤い提灯が下がる門はどこ？",
    },
    hint: { zh: "浅草的标志性大门。", ja: "浅草のシンボル。" },
    place: "雷門",
    lat: 35.7107,
    lng: 139.7966,
    radius: 60,
    answers: [],
  },
  {
    kind: "B",
    clue: {
      zh: "从刚才的大门前往浅草寺，路两旁的小店夹着一条街。这条街叫什么？",
      ja: "先ほどの門から浅草寺へ。両側に店が並ぶ参道の名前は？",
    },
    hint: { zh: "日文写作「仲〇世」。", ja: "「仲〇世」と書きます。" },
    place: "仲見世商店街",
    lat: 35.712,
    lng: 139.7965,
    radius: 60,
    answers: ["仲見世", "仲见世", "仲見世商店街", "仲见世商店街", "仲見世通り", "仲見世通", "なかみせ"],
  },
  {
    kind: "C",
    clue: {
      zh: "走到参道尽头，寺名正好是「浅草」加一个汉字。请输入完整寺名。",
      ja: "参道の先にあるお寺。「浅草」の後ろに漢字を一文字足すと？ お寺の名前を答えよう。",
    },
    hint: { zh: "最后一个字是「寺」。", ja: "読み方は「せんそうじ」。" },
    place: "浅草寺",
    lat: 35.7147,
    lng: 139.7967,
    radius: 80,
    answers: ["浅草寺", "せんそうじ", "Sensō-ji", "Sensoji"],
  },
];
export const demoUser = { id: "demo", name: "旅人", city: null };
export function practice() {
  const now = Date.now();
  const race = createRace("guide", {
    title: { zh: "浅草灯笼之谜", ja: "浅草、提灯の謎" },
    city: "東京",
    meeting: "浅草",
    intro: { zh: "线上练习，无需前往现场。", ja: "オンライン練習。現地に行く必要はありません。" },
    start: now,
    end: now + 86400000,
    capacity: 4,
    stages: samples,
  });
  play(race, demoUser, { type: "create", name: "浅草", bio: "demo" }, now);
  play(race, { id: "guide", name: "guide" }, { type: "start" }, now);
  return race;
}
