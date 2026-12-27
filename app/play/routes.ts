import { pair, templates } from "../studio/templates";
import type { Project, Pair, Step } from "../../server/studio/model";

type Trial = Project & { intro: Pair };
function puzzle(s: Step, clue: Pair, answers: string[], hint: Pair, reason: Pair) {
  if (s.mode !== "qr") throw Error("Unexpected trial checkpoint");
  s.mode = "text";
  s.clue = clue;
  s.answers = answers;
  s.hint = hint;
  s.explain = pair(reason.zh + s.explain.zh, reason.ja + s.explain.ja);
}

// Work on fresh copies. The venue editions keep their on-site QR codes.
export function trials(): Trial[] {
  const [museum, mall, town] = templates();
  for (const p of [town, museum, mall]) {
    p.finish = pair(
      "这条路线的线索已全部收集。展开笔记可以回看解法。",
      "すべての手がかりを集めました。ノートで解き方を振り返れます。"
    );
    for (const s of p.steps) {
      delete s.directions;
      delete s.partner;
    }
  }
  puzzle(
    town.steps[1],
    pair(
      "染坊门帘从左到右有四道纹样。白浪、飞鸟、白浪、船。背面透出的屋号依次为 3、5、1、8。\n\n走进店，从门帘背后重新由左到右读，只抄下白浪的数字。",
      "のれんには左から波、鳥、波、船の柄。番号は順に3、5、1、8。\n\n店の中から裏面を左から右へ見て、波の番号だけを順に書こう。"
    ),
    ["13"],
    pair("从背面看，图案的左右顺序相反。", "裏から見ると左右が逆になる。"),
    pair("背面先看到 1，再看到 3。", "裏から波をたどると1、3。")
  );
  puzzle(
    town.steps[3],
    pair(
      "一排茶罐上的船头分别朝向 ↑ → → ↓ ← 。把整排在水中的倒影从左到右读。第一只与最后一只的船头分别朝哪边？\n\n按 ↑＝1、→＝2、↓＝3、←＝4 输入两位数字。",
      "茶筒の船首は左から ↑ → → ↓ ← 。水面に映った列を左から読み、最初と最後の船首の向きを答えよう。\n\n↑＝1、→＝2、↓＝3、←＝4 として2桁で入力。"
    ),
    ["34"],
    pair("水面倒影只颠倒上下。", "水面に映ると上下だけが反転する。"),
    pair("首尾的倒影是 ↓ 和 ←。", "水面では最初が↓、最後が←。")
  );
  puzzle(
    museum.steps[2],
    pair(
      "修复师将碎瓷片逐一拼合。每条金缝恰好连接两块不同的碎片。修复前，八块碎片上分别标出了 1、2、3、1、2、2、1、2 个待接边，每条待接边只用一次。修复后一共有几条金缝？",
      "金の継ぎ目は、それぞれ異なる二つの破片を結ぶ。八つの破片に記された接合用の辺の数は1、2、3、1、2、2、1、2。各辺を一度ずつ使うと、金の継ぎ目は全部で何本？"
    ),
    ["7", "七"],
    pair("相邻的两条待接边拼成一条缝。", "二つの辺を合わせると継ぎ目は一本。"),
    pair("14 条边两两拼合，得到 7 条金缝。", "14辺を2辺ずつ合わせると7本。")
  );
  puzzle(
    mall.steps[2],
    pair(
      "咖啡店的展示牌每分钟把四个字母循环移动一位。12:00 显示 CAFE，12:03 显示 ECAF。\n\n假如方向始终不变，12:05 显示哪四个字母？",
      "カフェの看板は毎分、4文字を同じ方向へ一つずつ循環させる。12時にCAFE、12時3分にECAF。12時5分にはどうなる？"
    ),
    ["AFEC"],
    pair("四分钟回到原样，三步后的画面可以反推一步。", "4分で元に戻る。3分後から1分後の向きを推理しよう。"),
    pair("向左移三次是 ECAF，五次是 AFEC。", "左に3回でECAF、5回でAFEC。")
  );
  return [
    {
      ...town,
      intro: pair("沿着旧渡口的货单，找回四家老店的印记。", "渡し船の荷札から、老舗四軒の印を探そう。"),
    },
    {
      ...museum,
      intro: pair(
        "从瓷器碎片和错置的展签中复原失落的编号。",
        "陶片と入れ替わった札から収蔵番号を復元しよう。"
      ),
    },
    {
      ...mall,
      intro: pair(
        "跟随钟声与橱窗的暗号，在闭店前破解密令。",
        "時計とショーウィンドウを頼りに閉店前の暗号を解こう。"
      ),
    },
  ];
}
