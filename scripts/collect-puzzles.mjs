/** Run with Node 20+. Index public tournament metadata, leaving original puzzles on the organizer's site. */
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

const base = "https://2020.galacticpuzzlehunt.com/";
const rounds = [
  "puzzles.html",
  ...["night-vision-goggles", "periscope", "microscope", "binoculars"].map((r) => "round/" + r + ".html"),
];
const results = [];
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const plain = (s) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, code) =>
      code[0] === "#"
        ? String.fromCodePoint(Number(code.slice(1).replace(/^x/, "0x")))
        : entities[code] ?? all
    )
    .replace(/\s+/g, " ")
    .trim();

async function html(url) {
  if (new URL(url).origin !== new URL(base).origin) throw Error("Unexpected origin");
  await delay(350);
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: "manual" });
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html"))
    throw Error(url + " HTTP " + response.status);
  return response.text();
}

for (const round of rounds) {
  const index = new URL(round, base).href;
  const list = (await html(index)).split('class="puzzles-entry"').slice(1);
  if (!list.length) throw Error("Check archive layout: " + index);
  for (const entry of list) {
    const puzzle = entry.match(/class="puzzles-link"\s+href="([^"]+)">([\s\S]*?)<\/a>/);
    const solution = entry.match(/href="([^"]*\/solution\/[^"]+)"/);
    if (!solution || !puzzle) continue;
    const source = new URL(puzzle[1], index).href;
    const explanation = new URL(solution[1], index).href;
    const slug = new URL(explanation).pathname.split("/").pop();
    if (results.some((r) => r.id === "gph-" + slug)) continue;
    if (!new URL(source).pathname.endsWith("/" + slug + ".html")) throw Error("Mismatched puzzle: " + source);
    const title = plain(puzzle[2]);
    const stats = plain(entry).match(/(\d+) solves \| (\d+) guesses \| (\d+) teams/);
    const page = await html(explanation);
    const answer = plain(page.match(/class="solved-title-answer[^"]*">([\s\S]*?)<\/span>/)?.[1] ?? "");
    const author = plain(page.match(/<h2[^>]*>\s*Written by([\s\S]*?)<\/h2>/i)?.[1] ?? "");
    const question = await html(source);
    if (!question.includes("solution/" + slug) || !answer || !title) throw Error("Manual review: " + source);
    console.log(slug, answer);
    results.push({
      id: "gph-" + slug,
      title,
      author,
      source,
      explanation,
      answer,
      index,
      ...(stats ? { solves: +stats[1], guesses: +stats[2], teams: +stats[3] } : {}),
    });
  }
}
if (results.length < 30) throw Error("Incomplete archive");
const file = new URL("../docs/puzzles/catalog.json", import.meta.url);
const catalog = JSON.parse(await readFile(file, "utf8"));
const existing = new Map(catalog.map((x) => [x.id, x]));
for (const row of results) {
  existing.set(row.id, {
    event: "Galactic Puzzle Hunt 2020",
    region: "国际网赛",
    type: "原题与解答",
    tag: "综合",
    ...existing.get(row.id),
    ...row,
  });
}
const data = [...existing.values()];
const browserFile = new URL("../docs/puzzles/index.html", import.meta.url);
const ui = await readFile(browserFile, "utf8");
const block = /(<script id="catalog" type="application\/json">)[\s\S]*?(<\/script>)/;
if (!block.test(ui)) throw Error("Catalog missing from HTML");
await writeFile(file, JSON.stringify(data, null, 2) + "\n");
await writeFile(
  browserFile,
  ui.replace(block, (_, open, close) => open + JSON.stringify(data).replaceAll("<", "\\u003c") + close)
);
console.log("Verified", results.length, "pairs");
