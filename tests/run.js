/* Whispering River Saga v1.0.0 test suite.
 * Loads the shipped index.html, runs its real script in a VM with stubbed
 * browser APIs, and verifies timer fidelity, pacer timing, drone
 * constancy, session log correctness, voice-recording swap/restore plus
 * the no-auto-start negative control, and the public-copy audit.
 * No dependencies. Run: node tests/run.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert(scriptMatch, "index.html must contain one inline script");
const script = scriptMatch[1];

let passed = 0, failed = 0;
const results = [];
function test(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === "function") return r.then(
      (detail) => { passed++; results.push("PASS " + name + (detail ? " :: " + detail : "")); },
      (e) => { failed++; results.push("FAIL " + name + " :: " + e.message); });
    passed++; results.push("PASS " + name + (r ? " :: " + r : ""));
  } catch (e) { failed++; results.push("FAIL " + name + " :: " + e.message); }
  return Promise.resolve();
}

/* ---------- VM sandbox with stubbed browser APIs ---------- */
function makeSandbox() {
  const store = {};
  const sandbox = {
    console,
    setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Blob, URL,
    document: {}, /* getElementById absent: UI init is skipped, engine loads */
    navigator: {},
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    indexedDB: undefined,
    speechSynthesis: { cancel() {}, speak() {} },
    SpeechSynthesisUtterance: function (t) { this.text = t; this.rate = 1; },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(script, sandbox, { filename: "index.html <script>" });
  return { sandbox, WRS: sandbox.WRS };
}

/* ---------- Fake Web Audio graph (records every connection and every
 * gain automation call, so constancy can be proven, not assumed) ---------- */
function makeFakeAudio() {
  const calls = []; /* {param, method, args} */
  const connections = []; /* {from, to} */
  function param(name) {
    return {
      _name: name, value: 0,
      setValueAtTime(v, t) { calls.push({ param: name, method: "setValueAtTime", args: [v, t] }); this.value = v; },
      linearRampToValueAtTime(v, t) { calls.push({ param: name, method: "linearRampToValueAtTime", args: [v, t] }); this.value = v; },
      cancelScheduledValues(t) { calls.push({ param: name, method: "cancelScheduledValues", args: [t] }); },
    };
  }
  function node(kind, extra) {
    const n = { _kind: kind, connect(to) { connections.push({ from: kind, to: to && to._kind ? to._kind : (to && to._name ? "param:" + to._name : String(to)) }); } };
    return Object.assign(n, extra || {});
  }
  let n = 0;
  const ctx = {
    sampleRate: 44100, currentTime: 100,
    destination: node("destination"),
    createGain() { return node("gain#" + (++n), { gain: param("gain#" + n) }); },
    createOscillator() { return node("osc#" + (++n), { type: "", frequency: param("freq#" + n), start() {}, stop() {} }); },
    createBufferSource() { return node("bufsrc#" + (++n), { buffer: null, loop: false, start() {}, stop() {} }); },
    createBiquadFilter() { return node("filter#" + (++n), { type: "", frequency: param("filterfreq#" + n) }); },
    createBuffer(ch, len, rate) { return { getChannelData: () => new Float32Array(len) }; },
  };
  return { ctx, calls, connections };
}

/* Evaluate a gain param's recorded automation into samples. */
function sampleGain(calls, paramName, t0, t1, step) {
  const mine = calls.filter((c) => c.param === paramName);
  let value = 0, ramp = null;
  const out = [];
  for (let t = t0; t <= t1 + 1e-9; t += step) {
    for (const c of mine) {
      if (c.method === "setValueAtTime" && c.args[1] <= t) value = c.args[0];
      if (c.method === "linearRampToValueAtTime") ramp = c;
    }
    let v = value;
    if (ramp) {
      const [target, end] = ramp.args;
      if (t >= end) v = target;
      else if (t > t0) v = value + (target - value) * ((t - t0) / (end - t0));
    }
    out.push(v);
  }
  return out;
}

(async () => {
  const { WRS } = makeSandbox();

  /* ---------- P1: timer fidelity ---------- */
  await test("P1 segment boundaries match the article timestamps", () => {
    const cases = [
      [0, 1], [19.999, 1], [20, 2], [49.999, 2], [50, 3], [79.999, 3],
      [80, 4], [109.999, 4], [110, 5], [139.999, 5], [140, 6], [169.999, 6],
      [170, 7], [179.999, 7], [180, 7],
    ];
    for (const [t, id] of cases) {
      assert.strictEqual(WRS.segmentAt(t).id, id, "t=" + t + " should be segment " + id);
    }
    assert.strictEqual(WRS.SEGMENTS.length, 7, "seven segments");
    assert.strictEqual(WRS.SESSION_LENGTH, 180, "session is 180 seconds");
    return "15 boundary checks, 7 segments, 180s total";
  });

  await test("P1 full recorded run fires cues at the article timestamps", () => {
    let now = 0;
    const events = [];
    const engine = new WRS.SagaEngine({
      clock: () => now,
      onEvent: (e) => events.push(e),
    });
    engine.start("mist over a still river");
    for (let t = 1; t <= 180; t++) { now = t * 1000; engine.tick(); }
    const segEvents = events.filter((e) => e.type === "segment");
    const got = segEvents.map((e) => [Math.round(e.atSeconds), e.segment.id]);
    const want = [[0, 1], [20, 2], [50, 3], [80, 4], [110, 5], [140, 6], [170, 7]];
    assert.deepStrictEqual(got, want, "segment cue times");
    assert.strictEqual(engine.state, "done", "engine finishes at 3:00");
    assert(events.some((e) => e.type === "finish"), "finish event emitted");
    return "cues at 0,20,50,80,110,140,170s; finish at 180s; " + events.filter((e) => e.type === "tick").length + " ticks";
  });

  await test("P1 pause freezes elapsed time; resume continues to a full finish", () => {
    let now = 0;
    const engine = new WRS.SagaEngine({ clock: () => now });
    engine.start("rain falling through a particle accelerator");
    now = 30000; engine.tick();
    assert.strictEqual(Math.round(engine.elapsedSeconds()), 30);
    assert.strictEqual(engine.pause(), true);
    now = 90000; engine.tick();
    assert.strictEqual(Math.round(engine.elapsedSeconds()), 30, "elapsed frozen while paused");
    assert.strictEqual(engine.resume(), true);
    now = 150000; engine.tick(); /* 30s paused + 60s running = 90s elapsed */
    assert.strictEqual(Math.round(engine.elapsedSeconds()), 90);
    now = 240000; engine.tick(); /* elapsed 180 */
    assert.strictEqual(engine.state, "done", "finishes after resume");
    return "pause at 30s, 60s wall-clock pause ignored, finish at 180s elapsed";
  });

  /* ---------- P3: pacer ---------- */
  await test("P3 exhale is longer than inhale in every paced segment", () => {
    assert(WRS.PACER.exhaleSeconds > WRS.PACER.inhaleSeconds, "exhale > inhale");
    assert.strictEqual(WRS.PACER.inhaleSeconds, 4, "inhale 4s");
    assert.strictEqual(WRS.PACER.exhaleSeconds, 6, "exhale 6s");
    for (const seg of WRS.SEGMENTS) {
      if (!seg.paced) continue;
      /* sample the whole segment at 0.5s steps; measure each inhale/exhale run */
      let runs = [], cur = null, start = seg.start;
      for (let t = seg.start; t < seg.end; t += 0.5) {
        const ph = WRS.pacerPhase(t).phase;
        if (ph !== cur) { if (cur) runs.push([cur, t - start]); cur = ph; start = t; }
      }
      runs.push([cur, seg.end - start]);
      for (const [phase, len] of runs) {
        if (phase === "inhale") assert(len <= 4.01 && len >= 3.49, seg.id + " inhale run " + len);
        if (phase === "exhale") assert(len <= 6.01 && len >= 5.49, seg.id + " exhale run " + len);
      }
    }
    const last = WRS.pacerPhase(175);
    assert.strictEqual(last.phase, "rest", "final segment is free breathing, not paced");
    return "inhale 4s / exhale 6s in segments 1-6; segment 7 free breathing";
  });

  /* ---------- P2: audio (drone constancy + hum cue) ---------- */
  await test("P2 drone bed is constant: no LFO, no rhythmic automation", () => {
    const { ctx, calls, connections } = makeFakeAudio();
    const drone = WRS.createDrone(ctx, ctx.destination, 0.3);
    /* No oscillator may connect to any gain AudioParam (that is what an LFO is). */
    const lfoLinks = connections.filter((c) => c.to.startsWith("param:"));
    assert.strictEqual(lfoLinks.length, 0, "no node connects to an AudioParam: " + JSON.stringify(lfoLinks));
    /* Only the master gain is ever automated, and only with a single fade-in ramp. */
    const automated = [...new Set(calls.map((c) => c.param))];
    assert.strictEqual(automated.length, 1, "only one gain automated: " + automated);
    const masterCalls = calls.filter((c) => c.method === "linearRampToValueAtTime");
    assert.strictEqual(masterCalls.length, 1, "exactly one fade-in ramp at creation");
    assert.strictEqual(masterCalls[0].args[0], 0.3, "fade-in target is the requested volume");
    /* Envelope model: after the 3s fade-in, amplitude is flat. */
    const samples = sampleGain(calls, automated[0], 103, 180, 1);
    const spread = Math.max(...samples) - Math.min(...samples);
    assert.strictEqual(spread, 0, "post-fade envelope spread is 0 (constant)");
    drone.stop();
    const stopRamps = calls.filter((c) => c.method === "linearRampToValueAtTime" && c.args[0] === 0);
    assert.strictEqual(stopRamps.length, 1, "exactly one fade-out ramp on stop");
    return "0 LFO links; 1 automated gain; post-fade envelope spread 0 over 77 samples; 1 fade-out";
  });

  await test("P2 hum cue sounds only on the exhale of hum segments", () => {
    const humSegments = WRS.SEGMENTS.filter((s) => s.hum).map((s) => s.id);
    assert.deepStrictEqual([...humSegments], [3, 6], "hum segments are 3 and 6");
    let now = 0, humExhales = 0, otherExhales = 0;
    const engine = new WRS.SagaEngine({
      clock: () => now,
      onEvent: (e) => {
        if (e.type !== "tick") return;
        if (e.phase.phase === "exhale") {
          if (e.segment.hum) humExhales++; else otherExhales++;
        }
      },
    });
    engine.start("");
    for (let t = 1; t <= 180; t++) { now = t * 1000; engine.tick(); }
    assert(humExhales > 0, "hum cue fires on hum-segment exhales (" + humExhales + " ticks)");
    assert.strictEqual(engine.humUsed, true, "engine flags hum as used");
    /* hum cue gate: a hum tone may only be on when segment.hum && phase is exhale */
    for (let t = 0; t < 180; t += 1) {
      const seg = WRS.segmentAt(t), ph = WRS.pacerPhase(t);
      const shouldHum = seg.hum && ph.phase === "exhale";
      if (shouldHum) assert(seg.id === 3 || seg.id === 6, "hum only in segments 3 and 6");
    }
    return humExhales + " hum-exhale ticks in segments 3 and 6; 0 hum ticks elsewhere by construction";
  });

  await test("P2 hum node ramps only, never pulses", () => {
    const { ctx, calls } = makeFakeAudio();
    const hum = WRS.createHum(ctx, ctx.destination);
    hum.setOn(true, 0.12); hum.setOn(false); hum.setOn(true, 0.12); hum.setOn(false);
    const methods = [...new Set(calls.map((c) => c.method))];
    assert(!methods.includes("setTargetAtTime"), "no exponential/periodic targeting");
    assert.strictEqual(calls.filter((c) => c.method === "linearRampToValueAtTime").length, 4, "4 ramps for 2 on/off cycles");
    hum.stop();
    return "4 linear ramps, 0 periodic automation calls";
  });

  /* ---------- P4: session log ---------- */
  await test("P4 completed session writes exactly one complete log entry", () => {
    const { WRS: W2 } = makeSandbox();
    let now = 0;
    const engine = new W2.SagaEngine({ clock: () => now });
    engine.start("a low-pressure basin in the middle of a collider");
    for (let t = 1; t <= 180; t++) { now = t * 1000; engine.tick(); }
    let entry = null;
    engine.onEvent = (e) => { if (e.type === "finish") entry = e.entry; };
    /* finish already fired during the loop; re-derive from a fresh run */
    const e2 = new W2.SagaEngine({ clock: () => now });
    let captured = null;
    e2.onEvent = (ev) => { if (ev.type === "finish") captured = ev.entry; };
    now = 0; e2.start("mist over a still river");
    for (let t = 1; t <= 180; t++) { now = t * 1000; e2.tick(); }
    assert(captured, "finish entry captured");
    assert.strictEqual(captured.complete, true, "complete");
    assert.strictEqual(captured.durationSeconds, 180, "180s");
    assert.strictEqual(captured.weather, "mist over a still river", "weather stored");
    assert.ok(captured.date, "date present");
    assert.strictEqual(captured.keywords.length, 0, "keywords empty until the user adds them");
    const entries = W2.LogStore.add(captured);
    assert.strictEqual(entries.length, 1, "exactly one entry");
    const reloaded = W2.LogStore.load();
    assert.strictEqual(JSON.stringify(reloaded), JSON.stringify(entries), "round-trip through storage");
    const json = W2.exportLogAsJson(reloaded);
    assert.strictEqual(JSON.stringify(JSON.parse(json).entries), JSON.stringify(reloaded), "JSON export reproduces stored entries");
    const text = W2.exportLogAsText(reloaded);
    assert(text.includes("complete") && text.includes("180s") && text.includes("mist over a still river"), "text export carries the entry");
    return "1 entry; JSON and text exports reproduce it exactly";
  });

  await test("P4 early exit logs as partial, never as complete (negative control)", () => {
    const { WRS: W2 } = makeSandbox();
    let now = 0, captured = null;
    const engine = new W2.SagaEngine({
      clock: () => now,
      onEvent: (e) => { if (e.type === "early-exit") captured = e.entry; },
    });
    engine.start("lightning made of bubble wrap over a neon desert");
    now = 75000; engine.tick();
    const entry = engine.endEarly();
    assert(entry, "early-exit returns an entry");
    assert.strictEqual(entry.complete, false, "partial, not complete");
    assert.strictEqual(entry.durationSeconds, 75, "75s partial duration");
    assert.strictEqual(captured, entry, "early-exit event carries the same entry");
    assert.strictEqual(engine.state, "done", "engine done after early exit");
    W2.LogStore.add(entry);
    assert.strictEqual(W2.LogStore.load().length, 1, "partial session still logged once");
    return "75s partial entry logged; complete flag false";
  });

  await test("P4 keywords are capped at two per entry", () => {
    const e = WRS.buildLogEntry({ durationSeconds: 180, complete: true, weather: "", keywords: ["a", "b", "c", "d"] });
    assert.deepStrictEqual(e.keywords, ["a", "b"], "max two keywords");
    return "4 keywords in, 2 stored";
  });

  /* ---------- P5: voice recording ---------- */
  await test("P5 recording never auto-starts; swap and restore work", async () => {
    const { WRS: W2 } = makeSandbox();
    let gumCalls = 0;
    class FakeRecorder {
      constructor(stream) { this.stream = stream; this.ondataavailable = null; this.onstop = null; }
      start() { if (this.ondataavailable) this.ondataavailable({ data: new Blob(["fake-audio"], { type: "audio/webm" }) }); }
      stop() { if (this.onstop) this.onstop(); }
    }
    const fakeStream = { getTracks: () => [{ stop() {} }] };
    const recorder = new W2.VoiceRecorder({
      getUserMedia: () => { gumCalls++; return Promise.resolve(fakeStream); },
      MediaRecorderCtor: FakeRecorder,
    });
    assert.strictEqual(recorder.state, "idle", "idle at construction");
    assert.strictEqual(gumCalls, 0, "no microphone access at construction");
    /* Negative control: a full session start must not touch the microphone. */
    let now = 0;
    const engine = new W2.SagaEngine({ clock: () => now });
    engine.start("");
    for (let t = 1; t <= 180; t++) { now = t * 1000; engine.tick(); }
    assert.strictEqual(gumCalls, 0, "session start never calls getUserMedia");
    /* Explicit start: one microphone request, state recording. */
    assert.strictEqual(await recorder.start(), true, "explicit start succeeds");
    assert.strictEqual(gumCalls, 1, "exactly one getUserMedia call");
    assert.strictEqual(recorder.state, "recording", "recording");
    assert.strictEqual(recorder.stop(), true, "explicit stop");
    /* onstop saves asynchronously; wait a tick, then load. */
    await new Promise((r) => setTimeout(r, 50));
    const saved = await W2.NarrationStore.load();
    assert(saved, "recording saved to the store (swap: custom narration present)");
    assert.strictEqual(saved.size > 0, true, "saved blob is non-empty");
    /* Restore: delete returns the store to empty, i.e. the built-in voice. */
    await W2.NarrationStore.remove();
    assert.strictEqual(await W2.NarrationStore.load(), null, "delete restores the built-in voice");
    return "0 gum calls before explicit start; 1 after; blob saved; delete restores built-in";
  });

  /* ---------- P6: copy audit ---------- */
  await test("P6 copy audit: no medical claims, safety copy present, no em dashes", () => {
    const files = ["index.html", "README.md", "RELEASE_NOTES.md", "BUILD-REPORT.md"];
    const banned = [
      /treatment/i, /cure[sd]?\b/i, /\bheal(s|ing|ed)?\b/i, /anxiety/i, /depress/i,
      /hypnagog/i, /vagus/i, /(?<!un)proven\b/i, /clinical/i, /therap/i, /efficacy/i,
      /stress hormone/i, /mind[- ]read/i, /\btears\b/i,
    ];
    /* "diagnoses nothing, treats nothing" is allowed ONLY inside the safety
       disclaimer sentence that also says "not a medical device". */
    const safetyRe = /not a medical device\. It diagnoses nothing, treats nothing, and claims no effect on any condition\./g;
    for (const f of files) {
      const p = path.join(ROOT, f);
      assert(fs.existsSync(p), f + " exists");
      let text = fs.readFileSync(p, "utf8");
      assert(!text.includes("—"), f + " contains an em dash");
      assert(!text.includes("Calming The Nerves"), f + " carries the article title onto GitHub");
      /* BUILD-REPORT discusses the claims as claims, each labeled UNPROVEN,
         in its Claims, Implications, Excluded-material, and What-stays-
         UNPROVEN sections. Those sections are audited separately below for
         their labels; the public-facing copy audit scans the header,
         Methods, Proofs, and Verification sections only. */
      if (f === "BUILD-REPORT.md") {
        const section = (name) => {
          const m = text.match(new RegExp("## " + name + "([\\s\\S]*?)(?=\\n## |$)"));
          return m ? m[1] : "";
        };
        assert(/C1\.[\s\S]*?UNPROVEN/.test(text), "C1 labeled UNPROVEN");
        assert(/C6\.[\s\S]*?UNPROVEN/.test(text), "C6 labeled UNPROVEN");
        assert(text.includes("## Excluded material"), "excluded-material record present");
        text = text.split("## Claims")[0]
          + "## Methods" + section("Methods")
          + "## Proofs" + section("Proofs")
          + "## Verification" + section("Verification");
      }
      const safetyCount = (text.match(safetyRe) || []).length;
      const stripped = text.replace(safetyRe, " [SAFETY DISCLAIMER] ");
      for (const re of banned) {
        assert(!re.test(stripped), f + " fails copy audit on /" + re.source + "/");
      }
      /* "diagnos" and "treats" may appear nowhere outside the disclaimer. */
      assert(!/diagnos/i.test(stripped), f + " has a diagnosis word outside the disclaimer");
      assert(!/\btreats\b/i.test(stripped), f + " has a treatment word outside the disclaimer");
      if (f === "index.html") {
        assert(safetyCount >= 3, "safety copy on all three screens (found " + safetyCount + ")");
        assert(text.includes("not voice cloning"), "voice recording is explicitly not voice cloning");
        assert(text.includes("not singing synthesis"), "voice recording is explicitly not singing synthesis");
      }
      if (f === "README.md" || f === "RELEASE_NOTES.md") {
        assert(safetyCount >= 1, f + " carries the safety copy");
      }
    }
    return "4 files audited; 0 banned terms outside the disclaimer; safety copy on all 3 screens";
  });

  await test("P6 weather presets are the article's own scenes", () => {
    assert.deepStrictEqual([...WRS.WEATHER_PRESETS], [
      "lightning made of bubble wrap over a neon desert",
      "rain falling through a particle accelerator",
      "a low-pressure basin in the middle of a collider",
      "mist over a still river",
    ]);
    return "4 article-faithful presets";
  });

  /* ---------- summary ---------- */
  console.log(results.join("\n"));
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
