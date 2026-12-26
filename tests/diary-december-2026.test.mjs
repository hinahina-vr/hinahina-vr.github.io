import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const gallery = read("diary-winter-2026.html");
const days = readdirSync(new URL("../diary/", import.meta.url))
  .filter(name => /^2026-12-\d\d_.*\.md$/.test(name) && name.slice(8, 10) <= "25")
  .map(name => name.slice(0, 10));

test("the December gallery keeps its dated cover images, excerpts and three destinations", () => {
  assert.equal(days.length, 19);
  const pages = new Map();
  for (const day of days) {
    const card = gallery.split('<article id="day-' + day + '"')[1]?.split("</article>")[0];
    assert.ok(card, day);
    assert.match(card, /<img [^>]*alt="[^"]+"/);
    const [, page, anchor] = card.match(/href="\.\/(diary(?:-2026-12)?\.html)#([^"]+)"/);
    const id = decodeURIComponent(anchor);
    if (!pages.has(page)) pages.set(page, read(page));
    assert.ok(id.startsWith(day + "_") && pages.get(page).includes('id="' + id + '"'), day);
    const excerpt = card.match(/class="sample">([^<]+)</)[1];
    assert.ok(read("diary/" + id + ".md").includes(excerpt), day);
    assert.ok(card.includes('href="./diary-voices-' + day + '.html"'), day);
    const scenario = decodeURIComponent(card.match(/scenario=([^"&]+)/)[1]);
    assert.ok(scenario.startsWith(day + "_"), day);
    assert.equal(JSON.parse(read("scenarios/" + scenario + ".json")).date, day);
  }
});

test("each December bundle has 33 distinct voices and keeps corrected names", () => {
  for (const day of days) {
    const page = read("diary-voices-" + day + ".html");
    const ids = [...page.matchAll(/<li id="([^"]+)" class="voice-bundle-card"/g)].map(m => m[1]);
    assert.equal(ids.length, 33, day);
    assert.equal(new Set(ids).size, 33, day);
    assert.doesNotMatch(page, /白いたてぐれ|白いうるすい手袋|スワードくん|レまり上げ|リぜ先輩|ダンダさま|みちり|わたくち|ワクッチン|瞬座|帯方に帯びる|ふたら[、も叫と]/, day);
  }
  const christmas = read("diary-voices-2026-12-25.html");
  assert.ok(christmas.includes("残り2つ。") && christmas.includes("いよいよ白い点の番だ。"));
});

test("December dream maps and scripts agree on scene summaries, choices and destinations", () => {
  for (const day of days) {
    const { nodes, edges } = JSON.parse(read("scenarios/adms/" + day + ".json"));
    const scene = JSON.parse(read("scenarios/" + nodes[0].scenario + ".json"));
    for (const [key, summary] of Object.entries(scene.mapSummaries)) {
      assert.equal(nodes.find(n => n.id === key).summary, summary, day);
    }
    const choices = scene.scenario.flatMap(line => line.choices ?? []);
    assert.equal(choices.length, 2);
    assert.deepEqual(edges.filter(e => e.from === "choose").map(e => [e.choiceText, e.to]),
      choices.map(c => [c.text, c.goto]), day);
    if (day === "2026-12-15") assert.match(nodes.find(n => n.id === "END_A").summary, /星を買う/);
    if (day === "2026-12-13") assert.match(nodes.find(n => n.id === "END_B").summary, /床に描いた靴/);
  }
});
