import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const days = readdirSync(new URL("../diary/", import.meta.url))
  .filter(name => /^2026-11-\d\d_.*\.md$/.test(name))
  .map(name => name.slice(0, 10));

test("each November gallery card opens its entry, voices and dream", () => {
  const gallery = read("diary-autumn-2026.html");
  const archive = read("diary-2026-11.html");
  assert.ok(days.length >= 22);
  for (const day of days) {
    const card = gallery.split('<article id="day-' + day + '"')[1]?.split("</article>")[0];
    assert.ok(card, day);
    const id = decodeURIComponent(card.match(/href="\.\/diary-2026-11\.html#([^"]+)"/)?.[1]);
    assert.ok(id.startsWith(day + "_") && archive.includes('id="' + id + '"'), day);
    assert.ok(card.includes('href="./diary-voices-' + day + '.html"'), day);
    const dream = decodeURIComponent(card.match(/galge-scenario\.html\?scenario=([^"&]+)/)?.[1]);
    assert.ok(dream.startsWith(day + "_"), day);
    assert.ok(JSON.parse(read("scenarios/" + dream + ".json")));
  }
  assert.ok(archive.includes('href="./vrm-showcase/index.html"'));
});

test("the November bundles retain distinct residents and corrected wording", () => {
  for (const day of days) {
    const page = read("diary-voices-" + day + ".html");
    const ids = [...page.matchAll(/<li id="([^"]+)" class="voice-bundle-card"/g)].map(m => m[1]);
    assert.equal(ids.length, 33, day);
    assert.equal(new Set(ids).size, 33, day);
    assert.doesNotMatch(page, /精1杯|お屋識|きれいにになったね|遠野美妮|ふたんば|ふたら[、なも叫と]|レ務め|真美ん|リ4分後|青き先生|ル児君/, day);
  }
});

test("the envelope dream offers the same action in its map and its story", () => {
  const selection = "出口へ歩いてみる";
  for (const name of ["adms/2026-11-27", "2026-11-27_返事の仕分け室"]) {
    const raw = read("scenarios/" + name + ".json");
    assert.ok(raw.includes(selection), name);
    assert.ok(!raw.includes("22通のあとを追う"), name);
  }
});
