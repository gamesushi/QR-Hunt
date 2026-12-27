# 街巡 · 公开解谜赛题索引

用浏览器打开 [index.html](index.html)，本地即可搜索和筛选。打开原题和官方解说需要联网。页面支持简体中文和日语。原始赛题沿用主办方语言，中文题意、日文检索词为编辑整理。标题及解答可能含剧透。

**建议先试**　筛选「东京 → 原题与解答 → 计数」，打开第 18 题，按题册地图定位两把椅子。再看第 40 题，两题对计数单位的处理不同。选「国际网赛」并搜 Where To Next，研究全景照片如何串成路线。

## 资料边界

| 主办方或作者 | 收录数 | 资料范围 |
|---|---:|---|
| [世田谷区](https://www.city.setagaya.lg.jp/02092/25451.html) | 43 | 2025 年实景问答，原册页码 8–29，解答册页码 2–23。按 PDF 文件页序，非纸面印刷页码 |
| [松本市](https://www.city.matsumoto.nagano.jp/site/chiku-info/101739.html) | 9 | 松南街区步行竞赛，按题册顺序编号，答案用中文概述 |
| [Galactic Puzzle Hunt](https://2020.galacticpuzzlehunt.com/puzzles.html) | 36 | 2020 档案中成功配对的独立赛题，含题名、署名、原题、解答和官方统计。未收全所有综合关 |
| [謎解き王トーナメント](https://nazo2020-block.zerokitsunehal.org/block/csbtfrwkg/) | 1 | 半决赛整组入口，未拆分小题，未验证旧站答题交互 |
| [東京都立図書館](https://www.library.metro.tokyo.lg.jp/guide/event/various/7221_20250409.html) | 7 | 同一活动的七个解说片段，含部分中间结果，原活动需馆内材料 |
| [神戸ハーバーランド](https://harborland.co.jp/wpapp/wp-content/uploads/2024/04/6811e7f0b6d66fd994238b588cea25d1.pdf#page=2) | 1 | 绘本拉力赛终题解析 |
| [CCBC 15 出题人笔记](https://nano.ac/posts/66848e61/) | 3 | 出题思路，未采用失效的历史题页 |

## 数据和更新

[完整 JSON](catalog.json) 与 HTML 内置数据一致。每条记录由 id 唯一标识，type 区分原题与解答、原题入口、官方解说和出题人笔记。source 指原题，explanation 指解析或笔记，index 指活动目录。没有对应来源的字段省略。solves、guesses 和 teams 按赛事页面原口径保留。tag 和中文题意是编辑标注，未逐题归类的国际题列为综合。

在仓库根目录用 Node 20 或更新版本执行 `node scripts/collect-puzzles.mjs` 可刷新 Galactic Puzzle Hunt 的公开目录字段和本地浏览页。脚本逐页读取固定站点与公开解答，只保留结构化字段。日本和中文条目按原册或官方解说人工核对，未自动更新。链接检查只验证访问与内容配对，不保证原活动仍可现场参与。

这份索引只作主理人选题研究，未把第三方原图、原题册或答案写入公开活动。未核实各主办方的再发布授权。举办活动前请另行确认素材使用范围，复核现场点位、营业时间和答案，按需要重新设计中日双语题面。
