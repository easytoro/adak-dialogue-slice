import { DialogueEngine } from "./engine.js";
import { createDefaultScenario } from "./data.js";
import { auditScenario } from "./workbench_audit.js";
import { MatrixView } from "./workbench_matrix.js";
import { GraphView } from "./workbench_graph.js";
import { GoogleDriveSync } from "./cloud_sync.js";

const STORAGE_KEY = "adak_dialogue_studio_v2";

function loadScenario() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.npcs && parsed.topics) return parsed;
    }
  } catch (err) {
    console.warn("Could not load saved scenario, using default:", err);
  }
  return createDefaultScenario();
}

let scenario = loadScenario();
let engine = new DialogueEngine(scenario);
let lastAudit = auditScenario(scenario);

const uiState = {
  studioTab: "GRAPH", // "GRAPH" | "MATRIX" | "PLAYTEST" | "AUDIT"
  viewMode: "NPC",    // "NPC" | "SCOUT"
  activeLocationId: null,
  drawerTab: "TOPICS",
  showSim: false,
  scoutLog: {},
};

const els = {
  viewGraph: document.getElementById("viewGraph"),
  viewMatrix: document.getElementById("viewMatrix"),
  viewPlaytest: document.getElementById("viewPlaytest"),
  viewAudit: document.getElementById("viewAudit"),
  auditBadge: document.getElementById("auditBadge"),
  saveStatus: document.getElementById("saveStatus"),
  navStrip: document.getElementById("navStrip"),
  npcSidebar: document.getElementById("npcSidebar"),
  centerPanel: document.getElementById("centerPanel"),
  drawerPanel: document.getElementById("drawerPanel"),
  simDrawer: document.getElementById("simDrawer"),
  simDrawerInner: document.getElementById("simDrawerInner"),
  btnToggleSim: document.getElementById("btnToggleSim"),
  btnResetPlay: document.getElementById("btnResetPlay"),
  btnCloudSync: document.getElementById("btnCloudSync"),
  cloudModal: document.getElementById("cloudModal"),
  fileImport: document.getElementById("fileImportJson"),
};

// Google Cloud / Drive Auto-Sync
let cloudSaveTimer = null;
const cloud = new GoogleDriveSync((st) => {
  updateCloudPill(st);
  if (!els.cloudModal.classList.contains("hidden")) renderCloudModal();
});

function updateCloudPill(st) {
  const el = els.btnCloudSync;
  if (!el) return;
  el.className = "cloud-pill";
  if (st.state === "syncing" || st.state === "connecting") {
    el.classList.add("syncing");
    el.textContent = st.state === "connecting" ? "☁ Connecting..." : "☁ Syncing...";
  } else if (st.connected) {
    el.classList.add("connected");
    el.textContent = "☁ Synced";
  } else if (st.state === "error") {
    el.classList.add("error");
    el.textContent = "☁ Error";
  } else {
    el.textContent = st.configured ? "☁ Connect" : "☁ Drive";
  }
}

function scheduleCloudSave() {
  if (!cloud.isConnected()) return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(() => {
    cloud.saveScenario(scenario);
  }, 1400);
}

function renderCloudModal() {
  const clientId = cloud.getClientId();
  const origin = window.location.origin;
  const connected = cloud.isConnected();
  const syncTime = cloud.lastSyncAt ? cloud.lastSyncAt.toLocaleTimeString() : "—";

  els.cloudModal.innerHTML = `
    <div class="modal-card">
      <div class="insp-header">
        <div class="insp-title">☁ Google Cloud / Drive Auto-Save</div>
        <button class="btn-chip sm" data-close-cloud="1">✕</button>
      </div>

      <div class="audit-item ${connected ? "ok" : cloud.lastError ? "err" : ""}">
        Status: <strong>${connected ? "Connected — auto-saving every edit to Google Drive" : escapeHtml(cloud.lastError || "Not connected (saving locally in this browser)")}</strong>
        ${connected ? `<br/>File: <code>adak_dialogue_studio.json</code> · Last sync: ${escapeHtml(syncTime)}` : ""}
      </div>

      <div class="insp-field">
        <label>Google Cloud OAuth 2.0 Web Client ID</label>
        <input id="cloudClientIdInput" class="wb-input" placeholder="1234567890-xxxx.apps.googleusercontent.com" value="${escapeHtml(clientId)}" />
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:7px;">
        ${!connected
          ? `<button class="btn-chip primary" data-cloud-connect="1">Connect Google Drive</button>`
          : `
            <button class="btn-chip primary" data-cloud-push="1">⬆ Save to Drive Now</button>
            <button class="btn-chip teal" data-cloud-pull="1">⬇ Pull Latest from Drive</button>
            <button class="btn-chip danger" data-cloud-disconnect="1">Disconnect</button>
          `}
      </div>

      <div class="insp-card">
        <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--amber);font-weight:700;">ONE-TIME GOOGLE CLOUD SETUP (~2 MIN)</div>
        <ol class="setup-steps">
          <li>Open <strong>console.cloud.google.com</strong> (any project) → enable <strong>Google Drive API</strong>.</li>
          <li>Go to <strong>APIs &amp; Services → Credentials → Create OAuth Client ID</strong> (type: <em>Web application</em>).</li>
          <li>Under <strong>Authorized JavaScript origins</strong>, add:
            <code>${escapeHtml(origin)}</code>
            <button class="btn-chip sm" style="margin-left:4px;" data-copy-origin="${escapeHtml(origin)}">Copy</button>
          </li>
          <li>Paste the Client ID above and tap <strong>Connect Google Drive</strong>. Uses narrow <code>drive.file</code> scope (only touches <code>adak_dialogue_studio.json</code>).</li>
        </ol>
      </div>
    </div>`;
}

function openCloudModal() {
  els.cloudModal.classList.remove("hidden");
  renderCloudModal();
}

function closeCloudModal() {
  els.cloudModal.classList.add("hidden");
}

// Preload all mood portraits
function preloadPortraits() {
  for (const npc of Object.values(scenario.npcs || {})) {
    for (const url of Object.values(npc.portraits || {})) {
      const img = new Image();
      img.src = url;
    }
  }
}
preloadPortraits();

let saveTimer = null;
function persistScenario() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scenario));
    els.saveStatus.textContent = "Saved";
    els.saveStatus.style.color = "var(--green)";
  } catch {
    els.saveStatus.textContent = "Unsaved";
    els.saveStatus.style.color = "var(--amber)";
  }
}

function mutateScenario(fn, opts = {}) {
  fn();
  els.saveStatus.textContent = "Saving...";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistScenario();
    scheduleCloudSave();
    if (!opts.silentAudit) {
      refreshAuditBadge();
    }
  }, 120);
  if (!opts.silentAudit) {
    lastAudit = auditScenario(scenario);
    refreshAuditBadge();
  }
}

function refreshAuditBadge() {
  lastAudit = auditScenario(scenario);
  const errs = lastAudit.errors.length;
  const warns = lastAudit.warnings.length;
  els.auditBadge.className = "badge-count" + (errs > 0 ? " err" : warns > 0 ? " warn" : "");
  els.auditBadge.textContent = errs > 0 ? `${errs} err` : `${warns} warn`;
}

// Workbench Views
const wbCtx = {
  getScenario: () => scenario,
  mutate: mutateScenario,
  getAudit: () => lastAudit,
  openGraph: (npcId, exchangeId) => {
    switchStudioTab("GRAPH");
    graphView.open(npcId, exchangeId);
  },
  playtestNpc: (npcId) => {
    engine = new DialogueEngine(scenario);
    uiState.scoutLog = {};
    switchStudioTab("PLAYTEST");
    openNpc(npcId);
  },
  jumpToTopicMatrix: (topicId) => {
    switchStudioTab("MATRIX");
    matrixView.focusTopic(topicId);
  },
};

const matrixView = new MatrixView(els.viewMatrix, wbCtx);
const graphView = new GraphView(els.viewGraph, wbCtx);

function switchStudioTab(tab) {
  uiState.studioTab = tab;
  document.querySelectorAll("[data-studio-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.studioTab === tab);
  });

  els.viewGraph.classList.toggle("hidden", tab !== "GRAPH");
  els.viewMatrix.classList.toggle("hidden", tab !== "MATRIX");
  els.viewPlaytest.classList.toggle("hidden", tab !== "PLAYTEST");
  els.viewAudit.classList.toggle("hidden", tab !== "AUDIT");
  els.btnToggleSim.classList.toggle("hidden", tab !== "PLAYTEST");
  els.btnResetPlay.classList.toggle("hidden", tab !== "PLAYTEST");

  refreshAuditBadge();

  if (tab === "GRAPH") {
    graphView.render();
  } else if (tab === "MATRIX") {
    matrixView.render();
  } else if (tab === "PLAYTEST") {
    // Sync engine with latest edits while preserving active NPC if still valid
    const prevNpc = engine.session.activeNpcId && scenario.npcs[engine.session.activeNpcId]
      ? engine.session.activeNpcId
      : Object.keys(scenario.npcs)[0];
    engine.scenario = scenario;
    if (!engine.session.activeNpcId || !scenario.npcs[engine.session.activeNpcId]) {
      engine = new DialogueEngine(scenario);
      openNpc(prevNpc);
    } else {
      renderPlaytest();
    }
  } else if (tab === "AUDIT") {
    renderAuditView();
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderRichText(rawText) {
  const escaped = escapeHtml(rawText);
  return escaped.replace(/\[([a-z0-9_]+)\|([^\]]+)\]/gi, (_, topicId, label) => {
    return `<span class="kw-inline" data-inline-topic="${topicId}" title="Click to ask about ${label}">${label}</span>`;
  });
}

// ===========================================================================
// PLAYTESTER RENDERING
// ===========================================================================
function openNpc(npcId) {
  if (!scenario.npcs[npcId]) npcId = Object.keys(scenario.npcs)[0];
  uiState.viewMode = "NPC";
  uiState.activeLocationId = null;
  engine.startConversation(npcId);
  renderPlaytest();
}

function openLocation(locId) {
  uiState.viewMode = "SCOUT";
  uiState.activeLocationId = locId;
  renderPlaytest();
}

function countAskableLeads() {
  let n = 0;
  for (const f of engine.state.facts) {
    if (scenario.topics[f]?.askable) n++;
  }
  return n;
}

function renderNav() {
  const npcIds = Object.keys(scenario.npcs);
  const locIds = Object.keys(scenario.locations);
  let html = "";
  for (const id of npcIds) {
    const def = scenario.npcs[id];
    const ns = engine.getNpcState(id);
    if (!ns) continue;
    const active = uiState.viewMode === "NPC" && engine.session.activeNpcId === id;
    const cls = ["nav-pill", active ? "active" : "", ns.status === "Severed" ? "severed" : ""].join(" ");
    html += `<button class="${cls}" data-nav-npc="${id}"><span class="dot"></span><span>${escapeHtml(def.name)}</span></button>`;
  }
  html += `<div class="nav-divider"></div>`;
  for (const id of locIds) {
    const loc = scenario.locations[id];
    const active = uiState.viewMode === "SCOUT" && uiState.activeLocationId === id;
    html += `<button class="nav-pill scout ${active ? "active" : ""}" data-nav-loc="${id}"><span class="dot"></span><span>Scout: ${escapeHtml(loc.name)}</span></button>`;
  }
  els.navStrip.innerHTML = html;
}

function renderSidebar() {
  if (uiState.viewMode === "SCOUT") {
    const loc = scenario.locations[uiState.activeLocationId];
    els.npcSidebar.innerHTML = `
      <div class="portrait-card" style="display:flex;flex-direction:column;align-items:stretch;">
        <div class="scout-sub">EXPLORATION SITE</div>
        <div class="npc-name">${escapeHtml(loc.name)}</div>
        <div class="npc-role">${escapeHtml(loc.subtitle)}</div>
        <div class="npc-status-row" style="margin-top:8px;">
          <span class="stat-tag">Items: ${engine.state.items.size}</span>
          <span class="stat-tag">Leads: ${countAskableLeads()}</span>
        </div>
      </div>`;
    return;
  }

  const npcId = engine.session.activeNpcId;
  const def = engine.getNpcDef(npcId);
  const ns = engine.getNpcState(npcId);
  const standing = engine.getStandingLabel(npcId);
  const mood = engine.session.mood || "neutral";
  const portraitUrl = def.portraits?.[mood] || def.portraits?.neutral || "";

  let pips = "";
  for (let i = 0; i < def.basePatience; i++) {
    pips += `<span class="pip ${i < ns.patience ? "filled" : ""} ${ns.patience <= 1 ? "low" : ""}"></span>`;
  }

  els.npcSidebar.innerHTML = `
    <div class="portrait-card">
      <div class="portrait-frame">
        <img src="${portraitUrl}" alt="${escapeHtml(def.name)} (${mood})">
        <span class="mood-badge ${mood}">${escapeHtml(mood)}</span>
      </div>
      <div class="npc-meta">
        <div class="npc-name">${escapeHtml(def.name)}</div>
        <div class="npc-role">${escapeHtml(def.role)}</div>
        <div class="npc-role" style="font-size:11px;color:var(--text-muted);">${escapeHtml(def.location)}</div>
        <div class="npc-status-row">
          <span class="stat-tag ${standing.cls}">Standing: ${standing.text}</span>
        </div>
        <div class="patience-row">
          <span>Patience</span>
          <div class="patience-pips">${pips}</div>
        </div>
        <button class="btn-chip sm" style="margin-top:6px;" data-edit-current-npc="${escapeHtml(npcId)}">✎ Edit in Graph</button>
      </div>
    </div>`;
}

function renderCenter() {
  if (uiState.viewMode === "SCOUT") {
    const loc = scenario.locations[uiState.activeLocationId];
    const logs = uiState.scoutLog[loc.id] || [];
    let actionsHtml = "";
    for (const act of loc.actions) {
      const done = engine.state.scoutedActions.has(`${loc.id}:${act.id}`);
      actionsHtml += `
        <button class="choice-btn" data-scout-action="${act.id}" ${done ? "disabled style='opacity:0.55;cursor:default;'" : ""}>
          <span class="choice-num">${done ? "✓" : "▸"}</span>
          <span>${escapeHtml(done ? act.doneLabel : act.label)}</span>
        </button>`;
    }
    const logHtml = logs.map((item) => `<div class="entry ${item.cls}">${escapeHtml(item.text)}</div>`).join("");
    els.centerPanel.innerHTML = `
      <div class="dialogue-header">
        <span>Field Recon — Exploration Feeds Dialogue</span>
        <span class="mode-indicator hub">SCOUTING</span>
      </div>
      <div class="scout-card">
        <div>
          <div class="scout-sub">${escapeHtml(loc.subtitle)}</div>
          <div class="scout-title">${escapeHtml(loc.name)}</div>
        </div>
        <div class="scout-desc">${escapeHtml(loc.desc)}</div>
        <div class="scout-actions">${actionsHtml}</div>
        ${logHtml}
      </div>`;
    return;
  }

  const npcId = engine.session.activeNpcId;
  const def = engine.getNpcDef(npcId);
  const mode = engine.session.mode;
  const badgeCls = mode === "EXCHANGE" ? "exchange" : mode === "ENDED" ? "ended" : "hub";
  const badgeTxt = mode === "EXCHANGE" ? "LIVE EXCHANGE" : mode === "ENDED" ? "CONVERSATION ENDED" : "HUB — ASK OR SHOW";

  let transcriptHtml = "";
  for (const entry of engine.session.transcript) {
    if (entry.kind === "npc") {
      transcriptHtml += `
        <div class="entry entry-npc mood-${entry.mood || "neutral"}">
          <div class="entry-speaker">${escapeHtml(entry.speaker)}</div>
          <div class="entry-text">${renderRichText(entry.text)}</div>
        </div>`;
    } else if (entry.kind === "player") {
      transcriptHtml += `<div class="entry entry-player">${escapeHtml(entry.text)}</div>`;
    } else if (entry.kind === "system") {
      transcriptHtml += `<div class="entry entry-system ${entry.tone || ""}">${escapeHtml(entry.text)}</div>`;
    }
  }

  let choicesHtml = "";
  if (mode === "EXCHANGE") {
    const visible = engine.getVisibleChoices();
    visible.forEach((c, i) => {
      const tagHtml = c.tag ? `<span class="choice-tag">${escapeHtml(c.tag)}</span>` : "";
      choicesHtml += `
        <button class="choice-btn" data-choice-idx="${c._idx}">
          <span class="choice-num">${i + 1}.</span>
          <span>${tagHtml}${escapeHtml(c.text)}</span>
        </button>`;
    });
  } else if (mode === "HUB") {
    choicesHtml = `
      <div class="hub-hint">Pick a lead in <strong>Ask About</strong>, tap a highlighted term, or flash an item from your pack.</div>
      <button class="choice-btn" data-end-conv="1">
        <span class="choice-num">×</span>
        <span>"I'll see you around." [Step away]</span>
      </button>`;
  } else {
    const ns = engine.getNpcState(npcId);
    choicesHtml = `
      <div class="hub-hint">${
        ns.status === "Severed"
          ? `${escapeHtml(def.name)} has cut you off. Try another NPC or scout the island for leverage.`
          : "Conversation ended. Approach again or switch NPCs above."
      }</div>
      <button class="choice-btn" data-reopen-npc="${npcId}">
        <span class="choice-num">↺</span>
        <span>Approach ${escapeHtml(def.name)} again</span>
      </button>`;
  }

  els.centerPanel.innerHTML = `
    <div class="dialogue-header">
      <span>${escapeHtml(def.location)}</span>
      <span class="mode-indicator ${badgeCls}">${badgeTxt}</span>
    </div>
    <div class="transcript" id="transcriptBox">${transcriptHtml}</div>
    <div class="choices-box">${choicesHtml}</div>`;

  const tb = document.getElementById("transcriptBox");
  if (tb) tb.scrollTop = tb.scrollHeight;
}

function renderDrawer() {
  const isNpc = uiState.viewMode === "NPC";
  const npcId = engine.session.activeNpcId;
  const ns = isNpc ? engine.getNpcState(npcId) : null;
  const locked = !isNpc || engine.session.mode !== "HUB";
  els.drawerPanel.classList.toggle("locked", isNpc && engine.session.mode === "EXCHANGE");

  let bodyHtml = "";
  if (isNpc && engine.session.mode === "EXCHANGE") {
    bodyHtml += `<div class="drawer-lock-banner">Finish or back out of the active exchange before pivoting topics.</div>`;
  } else if (!isNpc) {
    bodyHtml += `<div class="drawer-lock-banner">Notebook preview — switch to an NPC to ask leads or show items.</div>`;
  }

  if (uiState.drawerTab === "TOPICS") {
    const groups = engine.getAskableTopicsByCategory();
    for (const cat of ["Leads", "People", "Places"]) {
      const list = groups[cat];
      if (!list || list.length === 0) continue;
      bodyHtml += `<div><div class="kw-group-title">${cat}</div><div class="kw-list">`;
      for (const t of list) {
        const burned = ns?.burnedTopics.has(t.id);
        const asked = ns?.askedTopics.has(t.id);
        const isNew = engine.state.newlyUnlockedTopics.has(t.id);
        const cls = ["kw-btn", burned ? "burned" : "", asked && !burned ? "asked" : "", isNew && !asked ? "new-lead" : ""].join(" ");
        bodyHtml += `<button class="${cls}" data-ask-topic="${t.id}" ${locked ? "disabled" : ""}><span>${escapeHtml(t.label)}</span></button>`;
      }
      bodyHtml += `</div></div>`;
    }
  } else {
    if (engine.state.items.size === 0) {
      bodyHtml += `<div class="hub-hint">Pack is empty. Tap one of the <strong>Scout</strong> locations up top to grab Toilet Paper, Batteries, Joanie Sprinter, or physical proof.</div>`;
    } else {
      for (const itemId of engine.state.items) {
        const it = scenario.items[itemId];
        if (!it) continue;
        bodyHtml += `
          <button class="item-btn" data-show-item="${itemId}" ${locked ? "disabled" : ""}>
            <span class="item-name">${escapeHtml(it.name)}</span>
            <span class="item-desc">${escapeHtml(it.desc)}</span>
          </button>`;
      }
    }
  }

  els.drawerPanel.innerHTML = `
    <div class="drawer-tabs">
      <button class="drawer-tab ${uiState.drawerTab === "TOPICS" ? "active" : ""}" data-tab="TOPICS">Ask About (${countAskableLeads()})</button>
      <button class="drawer-tab ${uiState.drawerTab === "ITEMS" ? "active" : ""}" data-tab="ITEMS">Show Item (${engine.state.items.size})</button>
    </div>
    <div class="drawer-body">${bodyHtml}</div>`;
}

function renderSimInspector() {
  els.simDrawer.classList.toggle("hidden", !uiState.showSim);
  if (!uiState.showSim) return;
  const npcRows = Object.entries(scenario.npcs).map(([id, def]) => {
    const ns = engine.getNpcState(id);
    if (!ns) return "";
    return `<div class="sim-kv"><span>${escapeHtml(def.name)}</span><span>disp ${ns.disposition} (eff ${engine.getEffectiveStanding(id)}) · ${ns.status}</span></div>`;
  }).join("");
  const repRows = Object.entries(engine.state.factionRep)
    .map(([fac, val]) => `<div class="sim-kv"><span>${escapeHtml(scenario.factions[fac] || fac)}</span><span>${val >= 0 ? "+" : ""}${val}</span></div>`)
    .join("");
  const flagsHtml = engine.state.flags.size
    ? [...engine.state.flags].map((f) => `<span class="sim-tag">${escapeHtml(f)}</span>`).join("")
    : `<span style="color:var(--text-muted)">none yet</span>`;
  const trace = engine.session.lastTrace
    ? `${escapeHtml(engine.session.lastTrace.ruleId)} (${escapeHtml(engine.session.lastTrace.source)}, p${engine.session.lastTrace.priority})`
    : "—";

  els.simDrawerInner.innerHTML = `
    <div class="sim-section"><h4>NPC Standing</h4>${npcRows}</div>
    <div class="sim-section"><h4>Faction Rep</h4>${repRows}<div class="sim-kv" style="margin-top:6px;"><span>Last Rule</span><span>${trace}</span></div></div>
    <div class="sim-section"><h4>World Flags</h4><div class="sim-tags">${flagsHtml}</div></div>`;
}

function renderPlaytest() {
  renderNav();
  renderSidebar();
  renderCenter();
  renderDrawer();
  renderSimInspector();
  els.btnToggleSim.classList.toggle("active", uiState.showSim);
}

// ===========================================================================
// AUDIT & JSON EXPORT VIEW
// ===========================================================================
function renderAuditView() {
  refreshAuditBadge();
  const { errors, warnings, npcCoverage, topicUnlockSources } = lastAudit;

  const errsHtml = errors.length
    ? errors.map((e) => `<div class="audit-item err">✖ ${escapeHtml(e)}</div>`).join("")
    : `<div class="audit-item ok">✓ Zero broken links, missing exchanges, or unknown inline keywords!</div>`;

  const warnsHtml = warnings.length
    ? warnings.map((w) => `<div class="audit-item warn">⚠ ${escapeHtml(w)}</div>`).join("")
    : `<div class="audit-item ok">✓ Zero orphan nodes, dead flags, or unreachable topics!</div>`;

  const unlockRows = Object.entries(scenario.topics)
    .filter(([, m]) => m.askable)
    .map(([tid, m]) => {
      const srcs = topicUnlockSources[tid] || [];
      return `<div class="audit-item ${srcs.length ? "" : "warn"}">
        <strong>${escapeHtml(m.label)}</strong> <span style="color:var(--text-muted)">[${escapeHtml(tid)}]</span><br/>
        <span style="color:var(--text-dim)">${srcs.length ? srcs.map(escapeHtml).join(" · ") : "Not unlocked anywhere yet"}</span>
      </div>`;
    })
    .join("");

  const covRows = Object.entries(scenario.npcs)
    .map(([id, npc]) => {
      const c = npcCoverage[id] || { written: 0, total: 1 };
      return `<div class="sim-kv"><span>${escapeHtml(npc.name)}</span><span>${c.written} / ${c.total} custom topic rules</span></div>`;
    })
    .join("");

  els.viewAudit.innerHTML = `
    <div class="audit-shell">
      <div class="panel">
        <div class="dialogue-header"><span>Graph & Reference Errors (${errors.length})</span></div>
        <div class="audit-list">${errsHtml}</div>
        <div class="dialogue-header"><span>Warnings & Orphan Checks (${warnings.length})</span></div>
        <div class="audit-list">${warnsHtml}</div>
      </div>

      <div class="panel">
        <div class="dialogue-header"><span>Cloud Auto-Save, JSON I/O & Coverage</span></div>
        <div class="audit-list">
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <button class="btn-chip primary" data-open-cloud="1">☁ Google Drive Sync Setup</button>
            <button class="btn-chip" data-export-json="1">⬇ Export JSON</button>
            <button class="btn-chip teal" data-import-json="1">⬆ Import JSON</button>
            <button class="btn-chip danger" data-factory-reset="1">↺ Reset Default</button>
          </div>
          <div class="hub-hint">Edits auto-save in your browser's local storage. Exported JSON matches the exact C++ <code>dialogue_db</code> schema.</div>
          <div class="insp-card" style="margin-top:4px;">${covRows}</div>
        </div>
        <div class="dialogue-header"><span>Keyword Unlock Provenance</span></div>
        <div class="audit-list" style="max-height:360px;overflow-y:auto;">${unlockRows}</div>
      </div>
    </div>`;
}

// ===========================================================================
// GLOBAL EVENT DELEGATION
// ===========================================================================
document.addEventListener("click", (e) => {
  const stab = e.target.closest("[data-studio-tab]");
  if (stab) {
    switchStudioTab(stab.dataset.studioTab);
    return;
  }

  // Google Drive Cloud Modal actions
  if (e.target.closest("#btnCloudSync") || e.target.closest("[data-open-cloud]")) {
    openCloudModal();
    return;
  }
  if (e.target.closest("[data-close-cloud]") || e.target === els.cloudModal) {
    closeCloudModal();
    return;
  }
  const copyBtn = e.target.closest("[data-copy-origin]");
  if (copyBtn) {
    navigator.clipboard?.writeText(copyBtn.dataset.copyOrigin);
    copyBtn.textContent = "Copied!";
    setTimeout(() => { copyBtn.textContent = "Copy"; }, 1200);
    return;
  }
  if (e.target.closest("[data-cloud-connect]")) {
    const inp = document.getElementById("cloudClientIdInput");
    if (inp) cloud.setClientId(inp.value);
    cloud.connect(true).then(async () => {
      const existing = await cloud.findCloudFile();
      if (existing) {
        if (confirm("Found existing adak_dialogue_studio.json in your Google Drive. Load it now? (Cancel keeps your current local version and uploads it)")) {
          const pulled = await cloud.pullScenario();
          if (pulled?.data?.npcs) {
            scenario = pulled.data;
            engine = new DialogueEngine(scenario);
            persistScenario();
            preloadPortraits();
            refreshAuditBadge();
            graphView.open(Object.keys(scenario.npcs)[0], null);
            switchStudioTab(uiState.studioTab);
          }
        } else {
          await cloud.saveScenario(scenario);
        }
      } else {
        await cloud.saveScenario(scenario);
      }
      renderCloudModal();
    }).catch(() => renderCloudModal());
    return;
  }
  if (e.target.closest("[data-cloud-push]")) {
    cloud.saveScenario(scenario).then(() => renderCloudModal());
    return;
  }
  if (e.target.closest("[data-cloud-pull]")) {
    cloud.pullScenario().then((pulled) => {
      if (!pulled?.data?.npcs) {
        alert("No saved file found in Google Drive yet.");
        return;
      }
      scenario = pulled.data;
      engine = new DialogueEngine(scenario);
      persistScenario();
      preloadPortraits();
      refreshAuditBadge();
      graphView.open(Object.keys(scenario.npcs)[0], null);
      switchStudioTab(uiState.studioTab);
      renderCloudModal();
    }).catch(() => renderCloudModal());
    return;
  }
  if (e.target.closest("[data-cloud-disconnect]")) {
    cloud.disconnect();
    renderCloudModal();
    return;
  }

  // Export / Import / Factory Reset
  if (e.target.closest("[data-export-json]")) {
    const blob = new Blob([JSON.stringify(scenario, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "adak_dialogue.json";
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  if (e.target.closest("[data-import-json]")) {
    els.fileImport.click();
    return;
  }
  if (e.target.closest("[data-factory-reset]")) {
    if (!confirm("Reset all edits back to the default Adak scenario (John + Voss + Doyle + Maren)?")) return;
    localStorage.removeItem(STORAGE_KEY);
    scenario = createDefaultScenario();
    engine = new DialogueEngine(scenario);
    uiState.scoutLog = {};
    persistScenario();
    refreshAuditBadge();
    graphView.open("john_shack", "first_meeting");
    renderAuditView();
    return;
  }

  // Playtest interactions
  if (uiState.studioTab !== "PLAYTEST") return;

  const editCur = e.target.closest("[data-edit-current-npc]");
  if (editCur) {
    const nid = editCur.dataset.editCurrentNpc;
    switchStudioTab("GRAPH");
    graphView.open(nid, engine.session.exchangeId || null);
    return;
  }

  const navNpc = e.target.closest("[data-nav-npc]");
  if (navNpc) { openNpc(navNpc.dataset.navNpc); return; }

  const navLoc = e.target.closest("[data-nav-loc]");
  if (navLoc) { openLocation(navLoc.dataset.navLoc); return; }

  const choiceBtn = e.target.closest("[data-choice-idx]");
  if (choiceBtn) { engine.pickChoice(Number(choiceBtn.dataset.choiceIdx)); renderPlaytest(); return; }

  const askBtn = e.target.closest("[data-ask-topic]");
  if (askBtn && !askBtn.disabled) {
    engine.askTopic(askBtn.dataset.askTopic);
    renderPlaytest();
    if (window.innerWidth < 900) els.npcSidebar.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const inlineKw = e.target.closest("[data-inline-topic]");
  if (inlineKw && uiState.viewMode === "NPC" && engine.session.mode === "HUB") {
    engine.askTopic(inlineKw.dataset.inlineTopic);
    renderPlaytest();
    return;
  }

  const itemBtn = e.target.closest("[data-show-item]");
  if (itemBtn && !itemBtn.disabled) {
    engine.showItem(itemBtn.dataset.showItem);
    renderPlaytest();
    if (window.innerWidth < 900) els.npcSidebar.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const tabBtn = e.target.closest("[data-tab]");
  if (tabBtn) { uiState.drawerTab = tabBtn.dataset.tab; renderDrawer(); return; }

  const endBtn = e.target.closest("[data-end-conv]");
  if (endBtn) {
    engine.session.transcript.push({ kind: "player", text: "I'll see you around." });
    engine.session.mode = "ENDED";
    renderPlaytest();
    return;
  }

  const reopenBtn = e.target.closest("[data-reopen-npc]");
  if (reopenBtn) { openNpc(reopenBtn.dataset.reopenNpc); return; }

  const scoutBtn = e.target.closest("[data-scout-action]");
  if (scoutBtn && !scoutBtn.disabled) {
    const locId = uiState.activeLocationId;
    const actId = scoutBtn.dataset.scoutAction;
    const act = scenario.locations[locId].actions.find((a) => a.id === actId);
    const notices = engine.runScoutAction(locId, actId);
    if (!uiState.scoutLog[locId]) uiState.scoutLog[locId] = [];
    if (act) uiState.scoutLog[locId].push({ cls: "entry-npc", text: act.result });
    for (const n of notices) uiState.scoutLog[locId].push({ cls: `entry-system ${n.kind}`, text: n.text });
    renderPlaytest();
  }
});

els.fileImport.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed.npcs || !parsed.topics) throw new Error("Missing npcs or topics");
    scenario = parsed;
    engine = new DialogueEngine(scenario);
    uiState.scoutLog = {};
    persistScenario();
    preloadPortraits();
    refreshAuditBadge();
    graphView.open(Object.keys(scenario.npcs)[0], null);
    renderAuditView();
  } catch (err) {
    alert(`Failed to import JSON: ${err.message}`);
  }
  els.fileImport.value = "";
});

els.btnToggleSim.addEventListener("click", () => {
  uiState.showSim = !uiState.showSim;
  renderSimInspector();
  els.btnToggleSim.classList.toggle("active", uiState.showSim);
});

els.btnResetPlay.addEventListener("click", () => {
  engine = new DialogueEngine(scenario);
  uiState.scoutLog = {};
  openNpc(Object.keys(scenario.npcs)[0]);
});

document.addEventListener("keydown", (e) => {
  if (uiState.studioTab !== "PLAYTEST" || uiState.viewMode !== "NPC" || engine.session.mode !== "EXCHANGE") return;
  const idx = Number(e.key) - 1;
  const visible = engine.getVisibleChoices();
  if (idx >= 0 && idx < visible.length) {
    engine.pickChoice(visible[idx]._idx);
    renderPlaytest();
  }
});

// Responsive layout refresh on orientation/viewport change
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (uiState.studioTab === "MATRIX") matrixView.render();
    else if (uiState.studioTab === "GRAPH") graphView.render();
  }, 150);
});

// Boot directly into Node Graph on John's verbatim opening exchange!
updateCloudPill({ state: cloud.state, configured: cloud.isConfigured(), connected: cloud.isConnected() });
refreshAuditBadge();
graphView.open("john_shack", "first_meeting");
switchStudioTab("GRAPH");
