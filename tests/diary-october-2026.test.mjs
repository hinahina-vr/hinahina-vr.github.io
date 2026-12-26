import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { collectKanjiNumericFindings } from "../scripts/check-diary-kanji-numerals.mjs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const entries = readdirSync(new URL("../diary/", import.meta.url))
  .filter(name => /^2026-10-\d\d_.*\.md$/.test(name))
  .sort().reverse();
const gallery = read("diary-october-2026.html");

test("October gallery follows published dates and opens the matching page, voices and dream", () => {
  const archive = read("diary-2026-10.html");
  assert.ok(entries.length >= 27);
  for (const page of [archive, read("diary.html"), read("diary-autumn-2026.html")]) {
    assert.ok(page.includes('href="./diary-october-2026.html"'));
  }
  assert.deepEqual([...gallery.matchAll(/<article id="day-(.*?)"/g)].map(m => m[1]),
    entries.map(name => name.slice(0, 10)));
  for (const name of entries) {
    const id = name.slice(0, -3);
    const day = id.slice(0, 10);
    const card = decodeURIComponent(gallery.split('id="day-' + day + '"')[1].split("</article>")[0]);
    assert.ok(card.includes('href="./diary-2026-10.html#' + id + '"') && archive.includes('id="' + id + '"'), day);
    assert.ok(card.includes('href="./diary-voices-' + day + '.html"'), day);
    const sample = card.match(/class="sample">([^<]+)</)[1];
    assert.ok(read("diary/" + name).includes(sample), day);
    const graph = JSON.parse(read("scenarios/adms/" + day + ".json"));
    const root = graph.nodes.find(node => node.id === graph.rootNodeId);
    assert.ok(card.includes("scenario=" + root.scenario + "&amp;") && card.includes("entry=" + root.entry + '"'), day);
    const ends = graph.nodes.filter(node => node.kind === "ending");
    assert.equal(ends.length, 2, day);
    assert.equal(new Set(ends.map(node => node.summary)).size, 2, day);
    for (const end of ends) assert.ok(end.summary && end.summary !== end.title, day);
  }
});

test("October resident links and topic distribution survive regeneration", () => {
  for (const name of entries) {
    const day = name.slice(0, 10);
    const bundle = read("diary-voices-" + day + ".html");
    const ids = [...bundle.matchAll(/class="voice-bundle-name" href="\.\/diary-([a-z0-9]+)(?:-\d{4}-\d{2})?\.html#([\d-]+)"/g)];
    assert.equal(new Set(ids.map(m => m[1])).size, 33, day);
    assert.ok(ids.every(m => m[2] === day), day);
    if (day < "2026-10-14" || day > "2026-10-19") continue;
    const topics = new Map();
    for (const [, key] of ids) {
      if (key === "mitra" || key === "roju") continue;
      const dir = "diary-" + key + "/";
      const file = readdirSync(new URL("../" + dir, import.meta.url)).find(f => f.startsWith(day + "_"));
      const text = read(dir + file);
      const topic = text.match(/### 本日の話題\r?\n- ([A-Z]\. .+)/)[1];
      assert.ok(text.includes("<!-- topic: " + topic + " -->"), day + key);
      topics.set(topic, (topics.get(topic) || 0) + 1);
    }
    assert.ok(Math.max(...topics.values()) <= 11, day);
  }
});

test("proper names and 八百屋 remain intact while numerical quantities are flagged", () => {
  assert.equal(collectKanjiNumericFindings("山本五十六と八百屋さん").length, 0);
  for (const text of ["五十六個", "八百円"]) {
    assert.ok(collectKanjiNumericFindings(text).length > 0, text);
  }
});
