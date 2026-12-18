import { DialogueEngine } from "./engine.js";
import { ADAK_SCENARIO } from "./data.js";

const engine = new DialogueEngine(ADAK_SCENARIO);

const uiState = {
  viewMode: "NPC", // "NPC" | "SCOUT"
  activeLocationId: null,
  drawerTab: "TOPICS", // "TOPICS" | "ITEMS"
  showSim: false,
  scoutLog: {}, // locationId -> array of result strings
};

const els = {
  navStrip: document.getElementById("navStrip"),
  npcSidebar: document.getElementById("npcSidebar"),
  centerPanel: document.getElementById("centerPanel"),
  drawerPanel: document.getElementById("drawerPanel"),
  simDrawer: document.getElementById("simDrawer"),
  simDrawerInner: document.getElementById("simDrawerInner"),
  btnToggleSim: document.getElementById("btnToggleSim"),
  btnReset: document.getElementById("btnReset"),
};

// Preload all mood portraits so expression swaps feel instantaneous on mobile
for (const npc of Object.values(ADAK_SCENARIO.npcs)) {
  for (const url of Object.values(npc.portraits)) {
    const img = new Image();
    img.src = url;
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Render NPC speech with inline Morrowind clickable [topic_id|Display Text] spans.
 */
function renderRichText(rawText) {
  const escaped = escapeHtml(rawText);
  return escaped.replace(/\[([a-z0-9_]+)\|([^\]]+)\]/gi, (_, topicId, label) => {
    return `<span class="kw-inline" data-inline-topic="${topicId}" title="Click to ask about ${label}">${label}</span>`;
  });
}

function openNpc(npcId) {
  uiState.viewMode = "NPC";
  uiState.activeLocationId = null;
  engine.startConversation(npcId);
  render();
}

function openLocation(locId) {
  uiState.viewMode = "SCOUT";
  uiState.activeLocationId = locId;
  render();
}

function renderNav() {
  const npcIds = Object.keys(ADAK_SCENARIO.npcs);
  const locIds = Object.keys(ADAK_SCENARIO.locations);

  let html = "";
  for (const id of npcIds) {
    const def = ADAK_SCENARIO.npcs[id];
    const ns = engine.getNpcState(id);
    const active = uiState.viewMode === "NPC" && engine.session.activeNpcId === id;
    const cls = ["nav-pill", active ? "active" : "", ns.status === "Severed" ? "severed" : ""].join(" ");
    html += `<button class="${cls}" data-nav-npc="${id}">
      <span class="dot"></span>
      <span>${escapeHtml(def.name)}</span>
    </button>`;
  }

  html += `<div class="nav-divider"></div>`;

  for (const id of locIds) {
    const loc = ADAK_SCENARIO.locations[id];
    const active = uiState.viewMode === "SCOUT" && uiState.activeLocationId === id;
    const cls = ["nav-pill scout", active ? "active" : ""].join(" ");
    html += `<button class="${cls}" data-nav-loc="${id}">
      <span class="dot"></span>
      <span>Scout: ${escapeHtml(loc.name)}</span>
    </button>`;
  }

  els.navStrip.innerHTML = html;
}

function renderSidebar() {
  if (uiState.viewMode === "SCOUT") {
    const loc = ADAK_SCENARIO.locations[uiState.activeLocationId];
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
  const portraitUrl = def.portraits[mood] || def.portraits.neutral;

  let pips = "";
  for (let i = 0; i < def.basePatience; i++) {
    const filled = i < ns.patience;
    const low = ns.patience <= 1;
    pips += `<span class="pip ${filled ? "filled" : ""} ${low ? "low" : ""}"></span>`;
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
      </div>
    </div>`;
}

function renderCenter() {
  if (uiState.viewMode === "SCOUT") {
    const loc = ADAK_SCENARIO.locations[uiState.activeLocationId];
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

    let logHtml = "";
    for (const item of logs) {
      logHtml += `<div class="entry ${item.cls}">${escapeHtml(item.text)}</div>`;
    }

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

  let badgeCls = "hub";
  let badgeTxt = "HUB — ASK OR SHOW";
  if (mode === "EXCHANGE") {
    badgeCls = "exchange";
    badgeTxt = "LIVE EXCHANGE";
  } else if (mode === "ENDED") {
    badgeCls = "ended";
    badgeTxt = "CONVERSATION ENDED";
  }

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
  } else if (mode === "ENDED") {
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

function countAskableLeads() {
  let n = 0;
  for (const f of engine.state.facts) {
    if (ADAK_SCENARIO.topics[f]?.askable) n++;
  }
  return n;
}

function renderDrawer() {
  const isNpc = uiState.viewMode === "NPC";
  const npcId = engine.session.activeNpcId;
  const ns = isNpc ? engine.getNpcState(npcId) : null;
  const locked = !isNpc || engine.session.mode !== "HUB";

  els.drawerPanel.classList.toggle("locked", isNpc && engine.session.mode === "EXCHANGE");

  const topicCount = countAskableLeads();
  const itemCount = engine.state.items.size;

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
        const cls = [
          "kw-btn",
          burned ? "burned" : "",
          asked && !burned ? "asked" : "",
          isNew && !asked ? "new-lead" : "",
        ].join(" ");
        bodyHtml += `<button class="${cls}" data-ask-topic="${t.id}" ${locked ? "disabled" : ""}>
          <span>${escapeHtml(t.label)}</span>
        </button>`;
      }
      bodyHtml += `</div></div>`;
    }
  } else {
    if (engine.state.items.size === 0) {
      bodyHtml += `<div class="hub-hint">Your pack is empty. Tap one of the <strong>Scout</strong> locations up top to scavenge physical proof or barter gear.</div>`;
    } else {
      for (const itemId of engine.state.items) {
        const it = ADAK_SCENARIO.items[itemId];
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
      <button class="drawer-tab ${uiState.drawerTab === "TOPICS" ? "active" : ""}" data-tab="TOPICS">
        Ask About (${topicCount})
      </button>
      <button class="drawer-tab ${uiState.drawerTab === "ITEMS" ? "active" : ""}" data-tab="ITEMS">
        Show Item (${itemCount})
      </button>
    </div>
    <div class="drawer-body">${bodyHtml}</div>`;
}

function renderSimInspector() {
  els.simDrawer.classList.toggle("hidden", !uiState.showSim);
  if (!uiState.showSim) return;

  const npcRows = Object.entries(ADAK_SCENARIO.npcs)
    .map(([id, def]) => {
      const ns = engine.getNpcState(id);
      const eff = engine.getEffectiveStanding(id);
      return `<div class="sim-kv">
        <span>${escapeHtml(def.name)}</span>
        <span>disp ${ns.disposition} (eff ${eff}) · ${ns.status}</span>
      </div>`;
    })
    .join("");

  const repRows = Object.entries(engine.state.factionRep)
    .map(([fac, val]) => `<div class="sim-kv"><span>${escapeHtml(ADAK_SCENARIO.factions[fac] || fac)}</span><span>${val >= 0 ? "+" : ""}${val}</span></div>`)
    .join("");

  const flagsHtml = engine.state.flags.size
    ? [...engine.state.flags].map((f) => `<span class="sim-tag">${escapeHtml(f)}</span>`).join("")
    : `<span style="color:var(--text-muted)">none yet</span>`;

  const trace = engine.session.lastTrace
    ? `${escapeHtml(engine.session.lastTrace.ruleId)} (${escapeHtml(engine.session.lastTrace.source)}, pri ${engine.session.lastTrace.priority})`
    : "—";

  els.simDrawerInner.innerHTML = `
    <div class="sim-section">
      <h4>NPC Standing</h4>
      ${npcRows}
    </div>
    <div class="sim-section">
      <h4>Faction Reputation</h4>
      ${repRows}
      <div class="sim-kv" style="margin-top:6px;"><span>Last Rule</span><span>${trace}</span></div>
    </div>
    <div class="sim-section">
      <h4>World & Word-of-Mouth Flags</h4>
      <div class="sim-tags">${flagsHtml}</div>
    </div>`;
}

function render() {
  renderNav();
  renderSidebar();
  renderCenter();
  renderDrawer();
  renderSimInspector();
  els.btnToggleSim.classList.toggle("active", uiState.showSim);
}

// --- EVENT DELEGATION ---
document.addEventListener("click", (e) => {
  const navNpc = e.target.closest("[data-nav-npc]");
  if (navNpc) {
    openNpc(navNpc.dataset.navNpc);
    return;
  }

  const navLoc = e.target.closest("[data-nav-loc]");
  if (navLoc) {
    openLocation(navLoc.dataset.navLoc);
    return;
  }

  const choiceBtn = e.target.closest("[data-choice-idx]");
  if (choiceBtn) {
    engine.pickChoice(Number(choiceBtn.dataset.choiceIdx));
    render();
    return;
  }

  const askBtn = e.target.closest("[data-ask-topic]");
  if (askBtn && !askBtn.disabled) {
    engine.askTopic(askBtn.dataset.askTopic);
    render();
    if (window.innerWidth < 900) {
      els.npcSidebar.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }

  const inlineKw = e.target.closest("[data-inline-topic]");
  if (inlineKw && uiState.viewMode === "NPC") {
    const tid = inlineKw.dataset.inlineTopic;
    if (engine.session.mode === "HUB") {
      engine.askTopic(tid);
      render();
    }
    return;
  }

  const itemBtn = e.target.closest("[data-show-item]");
  if (itemBtn && !itemBtn.disabled) {
    engine.showItem(itemBtn.dataset.showItem);
    render();
    if (window.innerWidth < 900) {
      els.npcSidebar.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }

  const tabBtn = e.target.closest("[data-tab]");
  if (tabBtn) {
    uiState.drawerTab = tabBtn.dataset.tab;
    renderDrawer();
    return;
  }

  const endBtn = e.target.closest("[data-end-conv]");
  if (endBtn) {
    engine.session.transcript.push({ kind: "player", text: "I'll see you around." });
    engine.session.mode = "ENDED";
    render();
    return;
  }

  const reopenBtn = e.target.closest("[data-reopen-npc]");
  if (reopenBtn) {
    openNpc(reopenBtn.dataset.reopenNpc);
    return;
  }

  const scoutBtn = e.target.closest("[data-scout-action]");
  if (scoutBtn && !scoutBtn.disabled) {
    const locId = uiState.activeLocationId;
    const actId = scoutBtn.dataset.scoutAction;
    const act = ADAK_SCENARIO.locations[locId].actions.find((a) => a.id === actId);
    const notices = engine.runScoutAction(locId, actId);
    if (!uiState.scoutLog[locId]) uiState.scoutLog[locId] = [];
    if (act) {
      uiState.scoutLog[locId].push({ cls: "entry-npc", text: act.result });
    }
    for (const n of notices) {
      uiState.scoutLog[locId].push({ cls: `entry-system ${n.kind}`, text: n.text });
    }
    render();
    return;
  }
});

// Keyboard shortcuts 1-4 for desktop playtesting
document.addEventListener("keydown", (e) => {
  if (uiState.viewMode !== "NPC" || engine.session.mode !== "EXCHANGE") return;
  const idx = Number(e.key) - 1;
  const visible = engine.getVisibleChoices();
  if (idx >= 0 && idx < visible.length) {
    engine.pickChoice(visible[idx]._idx);
    render();
  }
});

els.btnToggleSim.addEventListener("click", () => {
  uiState.showSim = !uiState.showSim;
  renderSimInspector();
  els.btnToggleSim.classList.toggle("active", uiState.showSim);
});

els.btnReset.addEventListener("click", () => {
  engine.reset();
  uiState.scoutLog = {};
  openNpc("harlan_voss");
});

// Boot directly into your first tense meeting with Harlan Voss
openNpc("harlan_voss");
