// Live jury voting for the "Terror – Your Verdict" presentation.
// Cloudflare Worker + D1. The slides live on GitHub Pages; this only counts votes.
//
//   GET  /active?v=<voterId>&hb=1   phone: which question is open right now (+ heartbeat)
//   POST /vote                      phone: { poll, option, voterId }
//   GET  /results?poll=<id>         counts for one poll
//   GET  /state                     everything the slides need, in one request
//   POST /admin/active              { poll } or { poll: null }      (X-Admin-Key header)
//   POST /admin/reset               { poll: "<id>" } or { poll: "all" } (X-Admin-Key header)
//
// Phone remote for the slides:
//   POST /admin/nav                 { cmd: "next" | "prev" }         (X-Admin-Key header)
//   GET  /nav?after=<seq>           slides: commands newer than seq (polled every ~0.4 s)
//   POST /admin/slide               slides report where they are → shown on the remote via /state
//
// The question texts live in terror-assets/config.js on GitHub Pages, so wording can
// change without redeploying this worker. Only the ids and options are checked here.

const POLLS = {
  trolley: ["yes", "no"],
  arms: ["yes", "no"],
  bridge: ["yes", "no"],
  shoot1: ["yes", "no"],
  shoot2: ["yes", "no"],
  verdict: ["guilty", "notguilty"],
  front: ["yes", "no"],
};

// "who changed their mind" between these two polls (same phone, both votes)
const COMPARE = [["shoot1", "shoot2"]];

const ONLINE_WINDOW_MS = 40_000; // a phone counts as "in the courtroom" for 40 s after its last heartbeat

let schemaReady = null;
function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db
      .batch([
        db.prepare(
          "CREATE TABLE IF NOT EXISTS votes (poll TEXT NOT NULL, voter TEXT NOT NULL, option TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (poll, voter))"
        ),
        db.prepare("CREATE TABLE IF NOT EXISTS state (k TEXT PRIMARY KEY, v TEXT)"),
        db.prepare("CREATE TABLE IF NOT EXISTS seen (voter TEXT PRIMARY KEY, ts INTEGER NOT NULL)"),
        // AUTOINCREMENT: numbers are never reused, even after a reset
        db.prepare("CREATE TABLE IF NOT EXISTS nav (seq INTEGER PRIMARY KEY AUTOINCREMENT, cmd TEXT NOT NULL, ts INTEGER NOT NULL)"),
      ])
      .catch((e) => {
        schemaReady = null;
        throw e;
      });
  }
  return schemaReady;
}

const VOTER_RE = /^[A-Za-z0-9_-]{8,64}$/;

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const h = { Vary: "Origin" };
  let allow = null;
  if (allowed.includes("*")) allow = "*";
  else if (origin && allowed.includes(origin)) allow = origin;
  if (allow) {
    h["Access-Control-Allow-Origin"] = allow;
    h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type, X-Admin-Key";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}

function json(data, status, cors) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors },
  });
}

async function readBody(request) {
  // phones send text/plain (no CORS preflight), the slides send application/json
  try {
    return JSON.parse(await request.text());
  } catch {
    return null;
  }
}

function sameKey(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function getActive(db) {
  const row = await db.prepare("SELECT v FROM state WHERE k = 'active'").first();
  return row && row.v && POLLS[row.v] ? row.v : null;
}

async function pollCounts(db, poll) {
  const { results } = await db
    .prepare("SELECT option, COUNT(*) AS n FROM votes WHERE poll = ?1 GROUP BY option")
    .bind(poll)
    .all();
  return shapeCounts(poll, results);
}

function shapeCounts(poll, rows) {
  const counts = Object.fromEntries(POLLS[poll].map((o) => [o, 0]));
  let total = 0;
  for (const r of rows) {
    if (r.option in counts) {
      counts[r.option] = r.n;
      total += r.n;
    }
  }
  return { counts, total };
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const db = env.DB;

    try {
      await ensureSchema(db);

      // ---------- phone ----------
      if (path === "/active" && request.method === "GET") {
        const voter = url.searchParams.get("v") || "";
        const validVoter = VOTER_RE.test(voter);
        if (validVoter && url.searchParams.get("hb") === "1") {
          await db
            .prepare("INSERT INTO seen (voter, ts) VALUES (?1, ?2) ON CONFLICT(voter) DO UPDATE SET ts = excluded.ts")
            .bind(voter, Date.now())
            .run();
        }
        const active = await getActive(db);
        let voted = null;
        if (active && validVoter) {
          const row = await db
            .prepare("SELECT option FROM votes WHERE poll = ?1 AND voter = ?2")
            .bind(active, voter)
            .first();
          voted = row ? row.option : null;
        }
        return json({ active, voted }, 200, cors);
      }

      if (path === "/vote" && request.method === "POST") {
        const body = await readBody(request);
        const poll = body && body.poll;
        const option = body && body.option;
        const voter = body && body.voterId;
        if (!POLLS[poll] || !POLLS[poll].includes(option) || !VOTER_RE.test(voter || "")) {
          return json({ ok: false, error: "bad vote" }, 400, cors);
        }
        const active = await getActive(db);
        if (active !== poll) return json({ ok: false, error: "closed", active }, 409, cors);
        const res = await db
          .prepare("INSERT OR IGNORE INTO votes (poll, voter, option, ts) VALUES (?1, ?2, ?3, ?4)")
          .bind(poll, voter, option, Date.now())
          .run();
        if (res.meta.changes === 0) {
          const row = await db
            .prepare("SELECT option FROM votes WHERE poll = ?1 AND voter = ?2")
            .bind(poll, voter)
            .first();
          return json({ ok: true, counted: false, option: row ? row.option : option }, 200, cors);
        }
        return json({ ok: true, counted: true, option }, 200, cors);
      }

      // ---------- slides ----------
      if (path === "/results" && request.method === "GET") {
        const poll = url.searchParams.get("poll");
        if (!POLLS[poll]) return json({ error: "unknown poll" }, 404, cors);
        return json({ poll, ...(await pollCounts(db, poll)) }, 200, cors);
      }

      if (path === "/nav" && request.method === "GET") {
        const after = parseInt(url.searchParams.get("after") || "-1", 10);
        const [lastRes, cmdRes] = await db.batch([
          db.prepare("SELECT COALESCE(MAX(seq), 0) AS last FROM nav"),
          db.prepare("SELECT seq, cmd FROM nav WHERE seq > ?1 AND ts > ?2 ORDER BY seq LIMIT 20").bind(
            Number.isFinite(after) ? after : -1,
            Date.now() - 30_000 // never replay old presses
          ),
        ]);
        return json({ last: lastRes.results[0].last, cmds: cmdRes.results }, 200, cors);
      }

      if (path === "/state" && request.method === "GET") {
        const stmts = [
          db.prepare("SELECT v FROM state WHERE k = 'active'"),
          db.prepare("SELECT v FROM state WHERE k = 'slide'"),
          db.prepare("SELECT poll, option, COUNT(*) AS n FROM votes GROUP BY poll, option"),
          db.prepare("SELECT COUNT(*) AS n FROM seen WHERE ts > ?1").bind(Date.now() - ONLINE_WINDOW_MS),
          ...COMPARE.map(([a, b]) =>
            db
              .prepare(
                "SELECT x.option AS a, y.option AS b, COUNT(*) AS n FROM votes x JOIN votes y ON x.voter = y.voter WHERE x.poll = ?1 AND y.poll = ?2 GROUP BY x.option, y.option"
              )
              .bind(a, b)
          ),
        ];
        const [activeRes, slideRes, countRes, onlineRes, ...compareRes] = await db.batch(stmts);
        const activeRow = activeRes.results[0];
        let slide = null;
        try {
          slide = slideRes.results[0] ? JSON.parse(slideRes.results[0].v) : null;
        } catch {
          slide = null;
        }
        const active = activeRow && POLLS[activeRow.v] ? activeRow.v : null;
        const polls = {};
        for (const id of Object.keys(POLLS)) {
          polls[id] = shapeCounts(
            id,
            countRes.results.filter((r) => r.poll === id)
          );
        }
        const changed = {};
        COMPARE.forEach(([a, b], i) => {
          const moves = {};
          for (const r of compareRes[i].results) moves[`${r.a}>${r.b}`] = r.n;
          changed[`${a}>${b}`] = moves;
        });
        return json(
          { active, online: onlineRes.results[0] ? onlineRes.results[0].n : 0, polls, changed, slide, now: Date.now() },
          200,
          cors
        );
      }

      // ---------- admin ----------
      if (path.startsWith("/admin/") && request.method === "POST") {
        if (!env.ADMIN_KEY) return json({ ok: false, error: "ADMIN_KEY is not set on the worker" }, 500, cors);
        if (!sameKey(request.headers.get("X-Admin-Key") || "", env.ADMIN_KEY)) {
          return json({ ok: false, error: "wrong admin key" }, 401, cors);
        }
        const body = (await readBody(request)) || {};

        if (path === "/admin/active") {
          const poll = body.poll == null || body.poll === "" ? "" : body.poll;
          if (poll !== "" && !POLLS[poll]) return json({ ok: false, error: "unknown poll" }, 400, cors);
          await db
            .prepare("INSERT INTO state (k, v) VALUES ('active', ?1) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
            .bind(poll)
            .run();
          return json({ ok: true, active: poll || null }, 200, cors);
        }

        if (path === "/admin/nav") {
          if (body.cmd !== "next" && body.cmd !== "prev") return json({ ok: false, error: "unknown command" }, 400, cors);
          const now = Date.now();
          await db.batch([
            db.prepare("INSERT INTO nav (cmd, ts) VALUES (?1, ?2)").bind(body.cmd, now),
            db.prepare("DELETE FROM nav WHERE ts < ?1").bind(now - 120_000),
          ]);
          return json({ ok: true }, 200, cors);
        }

        if (path === "/admin/slide") {
          const s = {
            i: Number(body.i) || 0,
            n: Number(body.n) || 0,
            title: String(body.title || "").slice(0, 140),
            hint: String(body.hint || "").slice(0, 140),
            ts: Date.now(),
          };
          await db
            .prepare("INSERT INTO state (k, v) VALUES ('slide', ?1) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
            .bind(JSON.stringify(s))
            .run();
          return json({ ok: true }, 200, cors);
        }

        if (path === "/admin/reset") {
          if (body.poll === "all") {
            await db.batch([
              db.prepare("DELETE FROM votes"),
              db.prepare("DELETE FROM seen"),
              db.prepare("DELETE FROM state"),
            ]);
            return json({ ok: true, reset: "all" }, 200, cors);
          }
          if (!POLLS[body.poll]) return json({ ok: false, error: "unknown poll" }, 400, cors);
          await db.prepare("DELETE FROM votes WHERE poll = ?1").bind(body.poll).run();
          return json({ ok: true, reset: body.poll }, 200, cors);
        }
      }

      if (path === "/") return json({ ok: true, service: "terror-vote", polls: Object.keys(POLLS) }, 200, cors);
      return json({ error: "not found" }, 404, cors);
    } catch (err) {
      return json({ ok: false, error: "server error", detail: String(err && err.message ? err.message : err) }, 500, cors);
    }
  },
};
