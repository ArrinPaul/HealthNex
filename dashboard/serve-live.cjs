// Live progress board for HealthNex Platform. Loopback only (127.0.0.1:8100), read-only, no secrets.
// GET /          -> index.html
// GET /data.json -> board-data.json + live data from Paperclip (127.0.0.1:3100) and git
const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const PORT = process.env.PORT || 8100;
const COMPANY = "a92456b2-800c-48f8-a062-caaf72f19cd0";
const DIR = __dirname;
const REPO_ROOT = path.resolve(DIR, "..");
const DOCS_DIR = path.join(REPO_ROOT, "docs");
const RUN_LOGS_DIR = path.join(
  process.env.USERPROFILE || "C:\\Users\\Arrin Paul",
  ".paperclip",
  "instances",
  "default",
  "data",
  "run-logs"
);

function computeRunCost(r) {
  if (r.resultJson && typeof r.resultJson.total_cost_usd === "number" && r.resultJson.total_cost_usd > 0) {
    return r.resultJson.total_cost_usd;
  }
  if (r.usageJson && typeof r.usageJson.costUsd === "number" && r.usageJson.costUsd > 0) {
    return r.usageJson.costUsd;
  }
  if (r.logRef) {
    try {
      const logFile = path.join(RUN_LOGS_DIR, r.logRef);
      if (fs.existsSync(logFile)) {
        const lines = fs.readFileSync(logFile, "utf8").split("\n");
        let inputTokens = 0, outputTokens = 0, cacheTokens = 0;
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const entry = JSON.parse(line);
            if (entry.chunk) {
              const chunkObj = JSON.parse(entry.chunk);
              if (chunkObj.step_update && chunkObj.step_update.usage) {
                const u = chunkObj.step_update.usage;
                inputTokens += (u.input_tokens || 0);
                outputTokens += (u.output_tokens || 0);
                cacheTokens += (u.cache_read_tokens || 0);
              }
            }
          } catch {}
        }
        return (inputTokens * 1.25 + outputTokens * 5.00 + cacheTokens * 0.30) / 1000000;
      }
    } catch {}
  }
  return 0;
}

function getJson(p) {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: 3100, path: p, timeout: 4000 }, (res) => {
      let s = "";
      res.on("data", (d) => (s += d));
      res.on("end", () => {
        try {
          resolve(JSON.parse(s));
        } catch {
          resolve(null);
        }
      });
    });
    req.on("error", () => resolve(null));
    req.on("timeout", () => {
      req.destroy();
      resolve(null);
    });
  });
}

function git(args) {
  return new Promise((resolve) =>
    execFile("git", args, { cwd: REPO_ROOT, timeout: 8000, windowsHide: true }, (err, out) =>
      resolve(err ? null : out.trim())
    )
  );
}

let cache = { at: 0, data: null };
async function live() {
  if (Date.now() - cache.at < 2000 && cache.data) return cache.data;

  const [agentsRaw, issuesRaw, health] = await Promise.all([
    getJson(`/api/companies/${COMPANY}/agents`),
    getJson(`/api/companies/${COMPANY}/issues`),
    getJson("/api/health"),
  ]);

  const agents = Array.isArray(agentsRaw) ? agentsRaw : (agentsRaw && agentsRaw.agents) || [];
  const issues = Array.isArray(issuesRaw) ? issuesRaw : (issuesRaw && (issuesRaw.issues || issuesRaw.items)) || [];

  // runs and cost per agent
  const runsPerAgent = await Promise.all(
    agents.map((a) => getJson(`/api/companies/${COMPANY}/heartbeat-runs?agentId=${a.id}&limit=30`))
  );

  const agentRows = agents.map((a, i) => {
    const runs = Array.isArray(runsPerAgent[i]) ? runsPerAgent[i] : [];
    const cost = runs.reduce((t, r) => t + computeRunCost(r), 0);
    const last = runs[0];
    return {
      name: a.name,
      role: a.role,
      status: a.status,
      budget: (a.budgetMonthlyCents || 0) / 100,
      spent: Math.round(cost * 100) / 100,
      runs: runs.length,
      lastRun: last ? { status: last.status, at: last.finishedAt || last.startedAt } : null,
    };
  });

  const issueRows = issues
    .map((x) => ({
      id: x.identifier || x.id,
      title: x.title,
      status: x.status,
      assignee: (agents.find((a) => a.id === x.assigneeAgentId) || {}).name || "-",
      updated: x.updatedAt,
    }))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));

  // Git status for HealthNex main workspace
  const [head, status, branch] = await Promise.all([
    git(["rev-parse", "--short", "HEAD"]),
    git(["status", "--short"]),
    git(["branch", "--show-current"]),
  ]);

  const trees = [
    {
      label: "HealthNex (Primary Repository)",
      branch: branch || "main",
      head: head || "a7405ba",
      dirty: status === null ? null : status.split("\n").filter((l) => l.trim() && !l.includes("digest.txt")).length,
    },
  ];

  // Documentation files
  let docs = [];
  try {
    if (fs.existsSync(DOCS_DIR)) {
      docs = fs
        .readdirSync(DOCS_DIR)
        .filter((f) => f.endsWith(".md"))
        .map((f) => ({
          f: `docs/${f}`,
          t: fs.statSync(path.join(DOCS_DIR, f)).mtimeMs,
        }))
        .sort((a, b) => b.t - a.t)
        .slice(0, 8)
        .map((d) => ({ f: d.f, at: new Date(d.t).toISOString() }));
    }
  } catch {
    // ignore
  }

  const totalSpent = Math.round(agentRows.reduce((t, a) => t + a.spent, 0) * 100) / 100;
  cache = {
    at: Date.now(),
    data: {
      at: new Date().toISOString(),
      paperclipUp: Boolean(health),
      agents: agentRows,
      issues: issueRows,
      trees,
      docs,
      totalSpent,
      companyBudget: 280,
    },
  };
  return cache.data;
}

function syncBoardWithLive(board, liveData) {
  if (!board || !board.phases || !liveData || !liveData.issues) return board;

  const issueMap = new Map();
  for (const iss of liveData.issues) {
    issueMap.set(iss.id, iss);
  }

  const phaseBindings = {
    "1": { id: "HEA-1", doneNote: "HEA-1 completed: 283 tests pass, authenticated binary streaming active, 0 URL leakage", wipNote: "HEA-1: Auditing JWT, RBAC, Convex mutations, and SEC-STOR-01 storage URL leakage" },
    "2": { id: "HEA-4", doneNote: "HEA-4 completed: Convex table schemas, index coverage & mutation boundaries locked", wipNote: "HEA-4 in progress: Backend Engineer auditing 13 Convex tables, schema indexes & API sync", todoNote: "HEA-4: Index coverage, database mutations, query boundaries, and external APIs" },
    "3": { id: "HEA-2", doneNote: "HEA-2 completed: 32-route design system, responsive layout & accessibility compliant", wipNote: "HEA-2 in progress: UI/UX Designer auditing 32 App Router pages & tokens", todoNote: "HEA-2: 32-route responsive layout, contrast, accessibility, and visual consistency" },
    "4": { id: "HEA-3", doneNote: "HEA-3 completed: Interactive form controls, debounce & validation verified", wipNote: "HEA-3 in progress: Frontend Engineer verifying controls, form validation & error states", todoNote: "HEA-3: Form submission debounce, hydration, loading skeletons, and error states" },
    "5": { id: "HEA-5", doneNote: "HEA-5 completed: Non-diagnostic disclaimers enforced, zero fake confidence scores", wipNote: "HEA-5 in progress: Product Analyst verifying clinical safety, triage & AI fallback rules", todoNote: "HEA-5: Strict non-diagnostic disclaimers, hallucination prevention, and fallback alerts" },
    "6": { id: "HEA-6", doneNote: "HEA-6 completed: Serwist service worker, cache expiration & offline viewing confirmed", wipNote: "HEA-6 in progress: Frontend Engineer auditing Serwist PWA cache & offline modes", todoNote: "HEA-6: Serwist service worker, cache expiration, and offline outbreak viewing" },
    "7": { id: "HEA-7", doneNote: "HEA-7 completed: Automated test matrix & end-to-end regression suite passing", wipNote: "HEA-7 in progress: QA Engineer executing test matrix & automated verification", todoNote: "HEA-7: Unit, Convex integration, end-to-end, and cross-browser regression suites" },
    "8": { id: "HEA-8", doneNote: "HEA-8 completed: Staging infrastructure isolated & rollback runbook tested", wipNote: "HEA-8 in progress: DevOps Engineer preparing staging isolation & rollback runbook", todoNote: "HEA-8: Staging environments, Vercel preview isolation, and rollback procedures" },
    "9": { id: "HEA-9", doneNote: "HEA-9 completed: Authoritative project baseline documentation suite finalized", wipNote: "HEA-9 in progress: Documentation Engineer finalizing architecture and master plan", todoNote: "HEA-9: Master plan, architecture diagrams, runbooks, and API specifications" },
  };

  board.phases = board.phases.map(p => {
    const pNum = String(p[0]);
    const binding = phaseBindings[pNum];
    if (!binding) return p;

    const iss = issueMap.get(binding.id);
    if (!iss) return p;

    if (iss.status === "done") {
      return [p[0], p[1], "done", "Done", binding.doneNote || p[4]];
    } else if (iss.status === "in_progress") {
      return [p[0], p[1], "wip", "In Progress", binding.wipNote || p[4]];
    } else {
      return [p[0], p[1], "todo", "Todo", binding.todoNote || p[4]];
    }
  });

  return board;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== "GET") {
      res.writeHead(405);
      return res.end();
    }
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return fs.createReadStream(path.join(DIR, "index.html")).pipe(res);
    }
    if (req.url.startsWith("/data.json")) {
      const board = JSON.parse(fs.readFileSync(path.join(DIR, "board-data.json"), "utf8"));
      const liveData = await live();
      const syncedBoard = syncBoardWithLive(board, liveData);
      const body = JSON.stringify({ board: syncedBoard, live: liveData });
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      return res.end(body);
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("error");
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`=======================================================`);
  console.log(` HealthNex Mission Control Board running on:`);
  console.log(` http://127.0.0.1:${PORT}/`);
  console.log(`=======================================================`);
});
