import { useEffect, useState } from "react";
import { PostcardArt } from "./PostcardArt";
import type { T } from "./common";
import "./postcard.css";

const key = "city:setagaya-postcard:v1";
const stamps = ["4", "6", "2", "8"];
const order = [3, 2, 0, 1];
export function Setagaya({ t }: { t: T }) {
  const [step, setStep] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [hint, setHint] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => {
    const saved = Number(sessionStorage.getItem(key));
    if (Number.isInteger(saved) && saved >= 0 && saved <= 5) setStep(saved);
  }, []);
  const stages = [
    {
      name: "円泉ヶ丘公園",
      stamp: t("木桌", "机"),
      question: t(
        "每条桌边只放一封信。把剩下的桌边也填满，还差几封？",
        "机の一辺に手紙を一通ずつ置きます。まだ何通必要？"
      ),
      options: ["3", "4", "6"],
      hint: t("先数一圈桌边，再扣掉已有的信。", "辺の数から、すでに置いてある手紙の数を引こう。"),
      why: t("六条边已经占了两条，四封刚好补齐。", "六辺のうち二辺に手紙があるので、あと四通。"),
    },
    {
      name: "用賀プロムナード",
      stamp: t("红球", "赤い球"),
      question: t(
        "邮差把印章藏在一颗红球下面。它左右两边的球一样多。读出球上的数字。",
        "消印が隠された赤い球は、左右に同じ数の球が並んでいます。その球の番号は？"
      ),
      options: ["1", "7", "6"],
      hint: t("从左右两端同时往中间数。", "両端から一つずつ消していこう。"),
      why: t("七颗球里，正中间的第四颗标着 6。", "七つの球の中央、四つ目の番号は6。"),
    },
    {
      name: "八幡山・八幡社",
      stamp: "狛犬",
      question: t(
        "鸟居两侧的狛犬要结伴送信。每组必须左右各一只，最多能组成几组？",
        "狛犬たちが手紙を届けます。鳥居の左右から一体ずつ選ぶと、何組できる？"
      ),
      options: ["2", "3", "4"],
      hint: t("每只狛犬只能出发一次。", "一体につき配達は一度だけ。"),
      why: t("左右各两只，刚好配成两对。", "左右に二体ずついるので、二組の完成。"),
    },
    {
      name: "上北沢・桜並木",
      stamp: t("樱花", "桜"),
      question: t(
        "四种樱花各有自己的编号。只有一种在画面里只开了一朵，它的编号是多少？",
        "四種類の桜にそれぞれ番号がついています。一輪しか咲いていない桜の番号は？"
      ),
      options: ["5", "8", "3"],
      hint: t("给相同编号的花配对。", "同じ番号の花をペアにしてみよう。"),
      why: t("1、3、5 各有两朵，只剩下 8 号。", "1、3、5は二輪ずつ。8だけが一輪。"),
    },
    {
      name: t("最后一站 · 投递口", "最後の場所・ポスト"),
      question: t(
        "邮筒认得四枚邮戳。请按图中箭头的顺序，输入四位投递码。",
        "ポストの矢印の順に、集めた消印の数字を4桁で入力しよう。"
      ),
      hint: t("先看樱花的数字，再看狛犬。", "桜の数字を先頭に、次は狛犬。"),
      options: [],
    },
  ];
  function advance(next: number) {
    setStep(next);
    setWrong(false);
    setHint(false);
    setCode("");
    setSolved(false);
    sessionStorage.setItem(key, String(next));
  }
  const current = stages[step];
  return (
    <section className="post">
      <div className="cq-row">
        <small>SETAGAYA&#x3000;/&#x3000;東京</small>
        <small>
          {t("线上试玩", "オンライン体験")} · {Math.min(step + 1, 5)} / 5
        </small>
      </div>
      <h2>{t("世田谷 · 迷路的明信片", "世田谷・迷子の絵はがき")}</h2>
      <div className="post-strip">
        {stamps.map((digit, i) => (
          <div key={i} className={step > i ? "stamped" : step === i ? "active" : ""}>
            <span>{stages[i].stamp}</span>
            <b>{step > i ? digit : "·"}</b>
          </div>
        ))}
      </div>
      {step < 5 ? (
        <div className="post-sheet">
          <PostcardArt step={step} t={t} />
          <div className="post-body">
            <small>{current.name}</small>
            {solved ? (
              <>
                <h3>{t("答对了！", "正解！")}</h3>
                <p>{current.why}</p>
                <button className="cq-dark" onClick={() => advance(step + 1)}>
                  {t("模拟扫码，收集邮戳", "QR読み取り体験・消印を獲得")} →
                </button>
              </>
            ) : (
              <>
                <h3>{current.question}</h3>
                {step === 4 ? (
                  <form
                    className="cq-line"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (code.normalize("NFKC").trim() === order.map((i) => stamps[i]).join("")) advance(5);
                      else setWrong(true);
                    }}
                  >
                    <input
                      aria-label={t("投递码", "配達コード")}
                      inputMode="numeric"
                      maxLength={4}
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        setWrong(false);
                      }}
                      placeholder="0 0 0 0"
                      required
                    />
                    <button className="cq-dark">{t("投递", "投函する")}</button>
                  </form>
                ) : (
                  <div className="post-options">
                    {current.options.map((v) => (
                      <button
                        key={v}
                        onClick={() => {
                          const correct = v === stamps[step];
                          setSolved(correct);
                          setWrong(!correct);
                        }}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
                {wrong && (
                  <p role="alert">
                    {t("还差一点，再看看图中的线索。", "惜しい！ 絵の中をもう一度見てみよう。")}
                  </p>
                )}
                {hint ? (
                  <p>{current.hint}</p>
                ) : (
                  <button className="cq-link" onClick={() => setHint(true)}>
                    {t("查看提示", "ヒントを見る")}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="post-sheet post-finish">
          <small>〒&#x3000;SETAGAYA&#x3000;/&#x3000;8246</small>
          <h2>{t("投递成功！", "配達完了！")}</h2>
          <p>
            {t(
              "收件人是下次一起散步的人。\n在明信片背面，给对方留一个问题吧。",
              "宛先は、次に一緒に歩く人。\n絵はがきの裏に質問を一つ残そう。"
            )}
          </p>
          <h3>
            {t("“如果再走一次，你最想在哪一站多留十分钟？”", "「もう一度歩くなら、どこにあと10分いたい？」")}
          </h3>
          <button className="cq-dark" onClick={() => advance(0)}>
            {t("再玩一次", "もう一度遊ぶ")}
          </button>
        </div>
      )}
      <p className="post-note">
        {t(
          "看图解谜，收齐四枚邮戳再投递。插图为模拟场景，无需到场。",
          "絵を解いて消印を四つ集め、はがきを届けよう。イラストはイメージです。現地訪問は不要です。"
        )}
      </p>
      <details>
        <summary>{t("街景资料来源（含剧透）", "風景の出典（ネタバレあり）")}</summary>
        <p>
          {t(
            "地点和观察数据参考世田谷区 2025 年活动第 5、18、40、38 题。谜面、配图和邮戳顺序为街巡设计。",
            "場所と観察データは世田谷区の2025年の第5・18・40・38問を参照。問題文、図と消印の順番は街巡のオリジナルです。"
          )}
        </p>
        <a href="https://www.city.setagaya.lg.jp/02092/25451.html" target="_blank" rel="noreferrer">
          せたがや地域風景資産クイズラリー 2025 ↗
        </a>
      </details>
    </section>
  );
}
