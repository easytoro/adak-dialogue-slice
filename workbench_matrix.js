/**
 * Matrix Workbench View (Morrowind Topic × NPC Writing Tracker + Slide-Over Rule Editor)
 */

import { collectInlineTopics, getUnlockedTopicsFromEffects } from "./workbench_audit.js";

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || `id_${Date.now().toString(36)}`;
}

export class MatrixView {
  constructor(container, ctx) {
    this.container = container;
    this.ctx = ctx; // { getScenario, mutate, openGraph, playtestNpc, getAudit }
    this.selected = null; // { npcId, topicKey }
    this.filterText = "";
    this.onlyUnwritten = false;
    this.mobileNpcId = null; // On < 768px, focus one NPC at a time for zero side-scroll!
    this._bindEvents();
  }

  selectCell(npcId, topicKey) {
    this.selected = { npcId, topicKey };
    this.render();
  }

  focusTopic(topicId) {
    this.filterText = topicId;
    this.render();
  }

  _bindEvents() {
    this.container.addEventListener("click", (e) => {
      const scenario = this.ctx.getScenario();

      const cell = e.target.closest("[data-mcell]");
      if (cell) {
        this.selected = { npcId: cell.dataset.npc, topicKey: cell.dataset.topic };
        this.render();
        return;
      }

      const mNpcPick = e.target.closest("[data-matrix-npc-pick]");
      if (mNpcPick) {
        this.mobileNpcId = mNpcPick.dataset.matrixNpcPick;
        this.render();
        return;
      }

      if (e.target.closest("[data-close-insp]")) {
        this.selected = null;
        this.render();
        return;
      }

      if (e.target.closest("[data-add-topic]")) {
        const label = prompt("New keyword / topic label (e.g. 'Supply Barge', 'Caribou', 'LORAN Station'):");
        if (!label || !label.trim()) return;
        const cat = prompt("Category: Leads, People, or Places?", "Leads") || "Leads";
        const id = slugify(label);
        this.ctx.mutate(() => {
          scenario.topics[id] = {
            label: label.trim(),
            category: ["Leads", "People", "Places"].includes(cat.trim()) ? cat.trim() : "Leads",
            askable: true,
            askLine: `Tell me about ${label.trim()}.`,
          };
        });
        this.render();
        return;
      }

      if (e.target.closest("[data-add-npc]")) {
        const name = prompt("New NPC name (e.g. 'Acorp Suit', 'Doc Miller'):");
        if (!name || !name.trim()) return;
        const role = prompt("Short role (e.g. 'Acorp Permit Clerk'):", "Adak Resident") || "Adak Resident";
        const id = slugify(name);
        this.ctx.mutate(() => {
          scenario.npcs[id] = {
            id,
            name: name.trim(),
            role: role.trim(),
            location: "Adak Town",
            faction: "aleut_corp",
            baseDisposition: 0,
            basePatience: 3,
            portraits: {
              neutral: "portraits/harlan_neutral.jpg",
              guarded: "portraits/harlan_guarded.jpg",
              pissed: "portraits/harlan_pissed.jpg",
              amused: "portraits/harlan_tired.jpg",
              tired: "portraits/harlan_tired.jpg",
              warm: "portraits/harlan_neutral.jpg",
            },
            patienceCutoffLine: "I'm done talking right now. Beat it.",
            severCutoffLine: "Get out. We're done.",
            rules: [
              { id: `${id}_greet`, topic: "GREETING", priority: 10, mood: "neutral", text: "Yeah? What do you want?", action: "HUB" },
            ],
            exchanges: {},
          };
          // Also add them as an askable People topic
          scenario.topics[id] = { label: name.trim(), category: "People", askable: true, askLine: `What do you know about ${name.trim()}?` };
        });
        this.render();
        return;
      }

      if (e.target.closest("[data-add-item]")) {
        const name = prompt("New Item name (e.g. 'Acorp Land Permit', 'Shack Key'):");
        if (!name || !name.trim()) return;
        const desc = prompt("Short description:", "Physical item carried in your pack.") || "";
        const id = slugify(name);
        this.ctx.mutate(() => {
          scenario.items[id] = { name: name.trim(), desc: desc.trim() };
        });
        this.render();
        return;
      }

      // Inspector actions
      const addRuleBtn = e.target.closest("[data-add-rule]");
      if (addRuleBtn && this.selected) {
        const mode = addRuleBtn.dataset.addRule; // "onebeat" | "exchange"
        const { npcId, topicKey } = this.selected;
        const npc = scenario.npcs[npcId];
        const cleanTopic = topicKey.replace(/^ITEM:/, "item_");
        this.ctx.mutate(() => {
          if (mode === "onebeat") {
            npc.rules.push({
              id: `${npcId}_${cleanTopic}_${Date.now().toString(36).slice(-3)}`,
              topic: topicKey,
              priority: 25,
              mood: "neutral",
              text: "Write a custom in-character response or brush-off here.",
              action: "HUB",
            });
          } else {
            let exId = `${cleanTopic}_ex`;
            let n = 2;
            while (npc.exchanges[exId]) exId = `${cleanTopic}_ex_${n++}`;
            npc.exchanges[exId] = {
              start: {
                mood: "neutral",
                text: "Opening line of this focused exchange...",
                _pos: { x: 60, y: 120 },
                choices: [
                  { text: "Follow-up response...", next: "reply_1" },
                  { text: "Drop it.", next: "HUB" },
                ],
              },
              reply_1: {
                mood: "guarded",
                text: "NPC reacts here...",
                _pos: { x: 450, y: 120 },
                choices: [{ text: "Got it.", next: "HUB" }],
              },
            };
            npc.rules.push({
              id: `${npcId}_${cleanTopic}_ex_${Date.now().toString(36).slice(-3)}`,
              topic: topicKey,
              priority: 40,
              goto: exId,
            });
          }
        });
        if (mode === "exchange") {
          const latest = npc.rules[npc.rules.length - 1];
          this.ctx.openGraph(npcId, latest.goto);
          return;
        }
        this.render();
        return;
      }

      const openGraphBtn = e.target.closest("[data-open-ex]");
      if (openGraphBtn && this.selected) {
        this.ctx.openGraph(this.selected.npcId, openGraphBtn.dataset.openEx);
        return;
      }

      const convertBtn = e.target.closest("[data-convert-ex]");
      if (convertBtn && this.selected) {
        const rIdx = Number(convertBtn.dataset.convertEx);
        const npc = scenario.npcs[this.selected.npcId];
        const rule = npc.rules[rIdx];
        if (!rule) return;
        const cleanTopic = rule.topic.replace(/^ITEM:/, "item_");
        let exId = `${cleanTopic}_ex`;
        let n = 2;
        while (npc.exchanges[exId]) exId = `${cleanTopic}_ex_${n++}`;
        this.ctx.mutate(() => {
          npc.exchanges[exId] = {
            start: {
              mood: rule.mood || "neutral",
              text: rule.text || "",
              effects: rule.effects ? structuredClone(rule.effects) : undefined,
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "Press them on it...", next: "followup" },
                { text: "Drop it.", next: "HUB" },
              ],
            },
            followup: {
              mood: "guarded",
              text: "NPC reacts to you pushing...",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Got it.", next: "HUB" }],
            },
          };
          delete rule.text;
          delete rule.mood;
          delete rule.action;
          delete rule.effects;
          rule.goto = exId;
        });
        this.ctx.openGraph(this.selected.npcId, exId);
        return;
      }

      const delRuleBtn = e.target.closest("[data-del-rule]");
      if (delRuleBtn && this.selected) {
        const rIdx = Number(delRuleBtn.dataset.delRule);
        const npc = scenario.npcs[this.selected.npcId];
        this.ctx.mutate(() => {
          npc.rules.splice(rIdx, 1);
        });
        this.render();
        return;
      }

      const rmUnlock = e.target.closest("[data-rm-rule-unlock]");
      if (rmUnlock && this.selected) {
        const rIdx = Number(rmUnlock.dataset.ridx);
        const tid = rmUnlock.dataset.rmRuleUnlock;
        const rule = scenario.npcs[this.selected.npcId].rules[rIdx];
        this.ctx.mutate(() => {
          const list = getUnlockedTopicsFromEffects(rule.effects).filter((x) => x !== tid);
          if (!rule.effects) rule.effects = {};
          if (list.length === 0) delete rule.effects.addFact;
          else rule.effects.addFact = list;
        });
        this.render();
        return;
      }

      const playNpc = e.target.closest("[data-play-npc]");
      if (playNpc) {
        this.ctx.playtestNpc(playNpc.dataset.playNpc);
        return;
      }
    });

    this.container.addEventListener("input", (e) => {
      if (e.target.matches("[data-matrix-filter]")) {
        this.filterText = e.target.value;
        this.render();
        return;
      }
      if (!this.selected) return;
      const scenario = this.ctx.getScenario();
      const npc = scenario.npcs[this.selected.npcId];
      const field = e.target.dataset.rfield;
      if (!field) return;
      const rIdx = Number(e.target.dataset.ridx);
      const rule = npc.rules[rIdx];
      if (!rule) return;

      this.ctx.mutate(() => {
        if (field === "text") rule.text = e.target.value;
        else if (field === "priority") rule.priority = Number(e.target.value) || 0;
        else if (field === "when.minDisp") {
          rule.when = rule.when || {};
          if (e.target.value === "") delete rule.when.minDisp;
          else rule.when.minDisp = Number(e.target.value);
        } else if (field === "when.hasFlag") {
          rule.when = rule.when || {};
          if (!e.target.value.trim()) delete rule.when.hasFlag;
          else rule.when.hasFlag = e.target.value.trim();
        } else if (field === "when.lacksFlag") {
          rule.when = rule.when || {};
          if (!e.target.value.trim()) delete rule.when.lacksFlag;
          else rule.when.lacksFlag = e.target.value.trim();
        } else if (field === "effects.disp") {
          rule.effects = rule.effects || {};
          if (e.target.value === "" || Number(e.target.value) === 0) delete rule.effects.disp;
          else rule.effects.disp = Number(e.target.value);
        } else if (field === "effects.setFlag") {
          rule.effects = rule.effects || {};
          if (!e.target.value.trim()) delete rule.effects.setFlag;
          else rule.effects.setFlag = e.target.value.trim();
        }
      }, { silentAudit: true });
    });

    this.container.addEventListener("change", (e) => {
      if (e.target.matches("[data-only-unwritten]")) {
        this.onlyUnwritten = e.target.checked;
        this.render();
        return;
      }
      if (!this.selected) return;
      const scenario = this.ctx.getScenario();
      const npc = scenario.npcs[this.selected.npcId];
      const rIdx = Number(e.target.dataset.ridx);
      const rule = npc.rules[rIdx];
      if (!rule) return;
      const field = e.target.dataset.rfield;

      if (field === "addUnlock") {
        const val = e.target.value;
        if (!val) return;
        let tid = val;
        if (val === "__NEW__") {
          const lbl = prompt("New keyword label:");
          if (!lbl || !lbl.trim()) { e.target.value = ""; return; }
          tid = slugify(lbl);
          this.ctx.mutate(() => {
            scenario.topics[tid] = { label: lbl.trim(), category: "Leads", askable: true, askLine: `Tell me about ${lbl.trim()}.` };
          });
        }
        this.ctx.mutate(() => {
          rule.effects = rule.effects || {};
          const cur = getUnlockedTopicsFromEffects(rule.effects);
          if (!cur.includes(tid)) cur.push(tid);
          rule.effects.addFact = cur;
        });
        this.render();
        return;
      }

      this.ctx.mutate(() => {
        if (field === "mood") rule.mood = e.target.value;
        else if (field === "action") rule.action = e.target.value;
        else if (field === "when.status") {
          rule.when = rule.when || {};
          if (!e.target.value) delete rule.when.status;
          else rule.when.status = e.target.value;
        } else if (field === "when.hasFact") {
          rule.when = rule.when || {};
          if (!e.target.value) delete rule.when.hasFact;
          else rule.when.hasFact = e.target.value;
        } else if (field === "when.topicBurned") {
          rule.when = rule.when || {};
          if (!e.target.value) delete rule.when.topicBurned;
          else rule.when.topicBurned = e.target.value;
        } else if (field === "effects.burnTopic") {
          rule.effects = rule.effects || {};
          if (e.target.checked) rule.effects.burnTopic = rule.topic;
          else delete rule.effects.burnTopic;
        } else if (field === "effects.severNpc") {
          rule.effects = rule.effects || {};
          if (e.target.checked) rule.effects.severNpc = true;
          else delete rule.effects.severNpc;
        }
      });
      this.render();
    });
  }

  _rulesForCell(npc, topicKey) {
    return (npc.rules || [])
      .map((r, idx) => ({ rule: r, idx }))
      .filter(({ rule }) => rule.topic === topicKey)
      .sort((a, b) => (b.rule.priority || 0) - (a.rule.priority || 0));
  }

  _isDangerous(npc, rule) {
    if (rule.effects?.severNpc || rule.effects?.burnTopic) return true;
    if (rule.goto && npc.exchanges?.[rule.goto]) {
      for (const n of Object.values(npc.exchanges[rule.goto])) {
        if (n.effects?.severNpc || n.effects?.burnTopic) return true;
        for (const ch of n.choices || []) {
          if (ch.effects?.severNpc || ch.effects?.burnTopic) return true;
        }
      }
    }
    return false;
  }

  _renderCell(npc, topicKey) {
    const rules = this._rulesForCell(npc, topicKey);
    const isSel = this.selected && this.selected.npcId === npc.id && this.selected.topicKey === topicKey;
    let inner = "";
    if (rules.length === 0) {
      inner = `<div class="cell-empty">+ Unwritten<br/>(Fallback)</div>`;
    } else {
      for (const { rule } of rules) {
        const danger = this._isDangerous(npc, rule);
        const cls = danger ? "danger" : rule.goto ? "exchange" : "onebeat";
        const exNodes = rule.goto ? Object.keys(npc.exchanges?.[rule.goto] || {}).length : 0;
        const badge = rule.goto ? `EXCHANGE · ${exNodes} nodes` : `1-BEAT · ${rule.mood || "neutral"}`;
        const conds = rule.when ? Object.entries(rule.when).map(([k, v]) => `${k}:${v}`).join(" ") : "";
        const preview = rule.goto
          ? (npc.exchanges?.[rule.goto]?.start?.text || `(empty exchange ${rule.goto})`)
          : (rule.text || "");
        const unlocks = [
          ...getUnlockedTopicsFromEffects(rule.effects),
          ...collectInlineTopics(rule.text || ""),
        ];
        inner += `
          <div class="cell-pill ${cls}">
            <div class="cell-pill-top">
              <span>${badge}</span>
              <span>p${rule.priority || 0}</span>
            </div>
            ${conds ? `<div style="font-family:var(--font-mono);font-size:9.5px;color:var(--purple);">${esc(conds)}</div>` : ""}
            <div class="cell-pill-preview">${esc(preview)}</div>
            ${unlocks.length ? `<div style="font-family:var(--font-mono);font-size:9.5px;color:var(--amber);">+${unlocks.length} keyword${unlocks.length > 1 ? "s" : ""}</div>` : ""}
          </div>`;
      }
    }
    return `<td class="m-cell ${isSel ? "selected" : ""}" data-mcell="1" data-npc="${esc(npc.id)}" data-topic="${esc(topicKey)}">${inner}</td>`;
  }

  _renderInspector(scenario) {
    if (!this.selected) return "";
    const { npcId, topicKey } = this.selected;
    const npc = scenario.npcs[npcId];
    if (!npc) return "";
    const rules = this._rulesForCell(npc, topicKey);
    const topicLabel = topicKey === "GREETING"
      ? "GREETING (Entry)"
      : topicKey.startsWith("ITEM:")
        ? `Show Item: ${scenario.items[topicKey.slice(5)]?.name || topicKey}`
        : `Topic: ${scenario.topics[topicKey]?.label || topicKey}`;

    const allTopicOptions = Object.entries(scenario.topics)
      .filter(([, m]) => m.askable)
      .map(([id, m]) => `<option value="${esc(id)}">${esc(m.label)} (${esc(id)})</option>`)
      .join("");

    let rulesHtml = "";
    if (rules.length === 0) {
      rulesHtml = `<div class="hub-hint">No custom rule yet for <strong>${esc(npc.name)}</strong> on this row. Currently falls back to their generic faction brush-off.</div>`;
    } else {
      for (const { rule, idx } of rules) {
        const unlocks = getUnlockedTopicsFromEffects(rule.effects);
        const moods = ["neutral", "guarded", "pissed", "amused", "tired", "warm"];
        rulesHtml += `
          <div class="insp-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${rule.goto ? "var(--amber)" : "var(--teal)"};">
                ${rule.goto ? `EXCHANGE: ${esc(rule.goto)}` : "1-BEAT REPLY"}
              </span>
              <div style="display:flex;gap:4px;">
                ${rule.goto
                  ? `<button class="btn-chip primary sm" data-open-ex="${esc(rule.goto)}">Edit Nodes →</button>`
                  : `<button class="btn-chip sm" data-convert-ex="${idx}" title="Expand into multi-beat Node Graph">To Graph</button>`}
                <button class="btn-chip danger sm" data-del-rule="${idx}">×</button>
              </div>
            </div>

            <div class="insp-row">
              <div class="insp-field">
                <label>Priority</label>
                <input class="wb-input" type="number" value="${rule.priority || 0}" data-ridx="${idx}" data-rfield="priority" />
              </div>
              <div class="insp-field">
                <label>When Min Standing</label>
                <input class="wb-input" type="number" placeholder="any" value="${rule.when?.minDisp ?? ""}" data-ridx="${idx}" data-rfield="when.minDisp" />
              </div>
            </div>

            <div class="insp-row">
              <div class="insp-field">
                <label>When Has Flag</label>
                <input class="wb-input" placeholder="optional" value="${esc(rule.when?.hasFlag || "")}" data-ridx="${idx}" data-rfield="when.hasFlag" />
              </div>
              <div class="insp-field">
                <label>When Lacks Flag</label>
                <input class="wb-input" placeholder="optional" value="${esc(rule.when?.lacksFlag || "")}" data-ridx="${idx}" data-rfield="when.lacksFlag" />
              </div>
            </div>

            <div class="insp-row">
              <div class="insp-field">
                <label>When Status</label>
                <select class="wb-select" data-ridx="${idx}" data-rfield="when.status">
                  <option value="">Any</option>
                  <option value="Severed" ${rule.when?.status === "Severed" ? "selected" : ""}>Severed</option>
                  <option value="Normal" ${rule.when?.status === "Normal" ? "selected" : ""}>Normal</option>
                </select>
              </div>
              <div class="insp-field">
                <label>When Topic Burned</label>
                <select class="wb-select" data-ridx="${idx}" data-rfield="when.topicBurned">
                  <option value="">Any</option>
                  <option value="${esc(topicKey)}" ${rule.when?.topicBurned === topicKey ? "selected" : ""}>This topic burned</option>
                </select>
              </div>
            </div>

            ${!rule.goto ? `
              <div class="insp-row">
                <div class="insp-field">
                  <label>Portrait Mood</label>
                  <select class="wb-select" data-ridx="${idx}" data-rfield="mood">
                    ${moods.map((m) => `<option value="${m}" ${(rule.mood || "neutral") === m ? "selected" : ""}>${m}</option>`).join("")}
                  </select>
                </div>
                <div class="insp-field">
                  <label>After Line</label>
                  <select class="wb-select" data-ridx="${idx}" data-rfield="action">
                    <option value="HUB" ${(rule.action || "HUB") === "HUB" ? "selected" : ""}>Return to HUB</option>
                    <option value="END" ${rule.action === "END" ? "selected" : ""}>END Conversation</option>
                  </select>
                </div>
              </div>
              <div class="insp-field">
                <label>NPC Line (use [topic_id|Word] to highlight & unlock inline)</label>
                <textarea class="wb-textarea" rows="3" data-ridx="${idx}" data-rfield="text">${esc(rule.text || "")}</textarea>
              </div>
              <div class="insp-field">
                <label>Unlocks Keywords</label>
                <div class="g-unlock-bar">
                  ${unlocks.map((u) => `<span class="unlock-chip">+${esc(scenario.topics[u]?.label || u)} <span class="x-del" data-ridx="${idx}" data-rm-rule-unlock="${esc(u)}">×</span></span>`).join("")}
                  <select class="wb-select" style="font-size:11px;padding:3px 6px;" data-ridx="${idx}" data-rfield="addUnlock">
                    <option value="">+ Unlock keyword...</option>
                    <option value="__NEW__">★ Create brand new keyword...</option>
                    ${allTopicOptions}
                  </select>
                </div>
              </div>
              <div class="insp-row">
                <div class="insp-field">
                  <label>Disp Delta</label>
                  <input class="wb-input" type="number" value="${rule.effects?.disp || 0}" data-ridx="${idx}" data-rfield="effects.disp" />
                </div>
                <div class="insp-field">
                  <label>Set World Flag</label>
                  <input class="wb-input" placeholder="optional" value="${esc(typeof rule.effects?.setFlag === "string" ? rule.effects.setFlag : "")}" data-ridx="${idx}" data-rfield="effects.setFlag" />
                </div>
              </div>
              <div style="display:flex;gap:12px;font-size:12px;color:var(--text-dim);">
                <label><input type="checkbox" data-ridx="${idx}" data-rfield="effects.burnTopic" ${rule.effects?.burnTopic ? "checked" : ""}/> Burn Topic</label>
                <label><input type="checkbox" data-ridx="${idx}" data-rfield="effects.severNpc" ${rule.effects?.severNpc ? "checked" : ""}/> Sever NPC</label>
              </div>
            ` : `
              <div class="hub-hint">This rule launches branching exchange <strong>${esc(rule.goto)}</strong>. Click <strong>Edit Nodes →</strong> to wire its textboxes and choices visually.</div>
            `}
          </div>`;
      }
    }

    return `
      <aside class="inspector-pane">
        <div class="insp-header">
          <div>
            <div class="insp-title">${esc(npc.name)}</div>
            <div style="font-size:12px;color:var(--text-dim);">${esc(topicLabel)}</div>
          </div>
          <button class="btn-chip sm" data-close-insp="1">✕</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-chip teal sm" data-add-rule="onebeat">+ 1-Beat Reply</button>
          <button class="btn-chip primary sm" data-add-rule="exchange">+ Branching Exchange</button>
          <button class="btn-chip sm" data-play-npc="${esc(npcId)}">▶ Playtest</button>
        </div>
        ${rulesHtml}
      </aside>`;
  }

  render() {
    const scenario = this.ctx.getScenario();
    const audit = this.ctx.getAudit();
    const npcs = Object.values(scenario.npcs);
    const ft = this.filterText.trim().toLowerCase();

    const askableTopics = Object.entries(scenario.topics)
      .filter(([, meta]) => meta.askable)
      .filter(([id, meta]) => !ft || id.toLowerCase().includes(ft) || meta.label.toLowerCase().includes(ft));

    const items = Object.entries(scenario.items)
      .filter(([id, it]) => !ft || id.toLowerCase().includes(ft) || it.name.toLowerCase().includes(ft));

    const npcCols = npcs
      .map((npc) => {
        const cov = audit.npcCoverage[npc.id] || { written: 0, total: 1 };
        const pct = Math.round((cov.written / Math.max(1, cov.total)) * 100);
        return `
          <th>
            <div class="npc-col-head">
              <img src="${esc(npc.portraits.neutral)}" alt="${esc(npc.name)}" />
              <div style="min-width:0;flex:1;">
                <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(npc.name)}</div>
                <div class="cov-bar"><div class="cov-fill" style="width:${pct}%"></div></div>
                <div class="cov-text">${cov.written}/${cov.total} topics (${pct}%)</div>
              </div>
            </div>
          </th>`;
      })
      .join("");

    let rowsHtml = "";
    // GREETING row
    if (!ft || "greeting".includes(ft)) {
      rowsHtml += `<tr class="matrix-section-row"><td colspan="${npcs.length + 1}">Entry Greetings</td></tr>`;
      rowsHtml += `<tr>
        <td><div class="topic-row-title">GREETING</div><div class="topic-row-id">Evaluated on talk start</div></td>
        ${npcs.map((n) => this._renderCell(n, "GREETING")).join("")}
      </tr>`;
    }

    // TOPICS rows grouped by category
    for (const cat of ["Leads", "People", "Places"]) {
      const list = askableTopics.filter(([, m]) => (m.category || "Leads") === cat);
      if (list.length === 0) continue;
      const filteredList = this.onlyUnwritten
        ? list.filter(([tid]) => npcs.some((n) => this._rulesForCell(n, tid).length === 0))
        : list;
      if (filteredList.length === 0) continue;

      rowsHtml += `<tr class="matrix-section-row"><td colspan="${npcs.length + 1}">Keywords — ${cat}</td></tr>`;
      for (const [tid, meta] of filteredList) {
        const sources = audit.topicUnlockSources[tid] || [];
        rowsHtml += `<tr>
          <td>
            <div class="topic-row-title">${esc(meta.label)}</div>
            <div class="topic-row-id">[${esc(tid)}]</div>
            <div class="topic-unlock-hint">${sources.length ? `Unlocked by: ${esc(sources[0])}${sources.length > 1 ? ` +${sources.length - 1}` : ""}` : "⚠ Not unlocked anywhere yet"}</div>
          </td>
          ${npcs.map((n) => this._renderCell(n, tid)).join("")}
        </tr>`;
      }
    }

    // SHOW ITEM rows
    if (items.length > 0) {
      rowsHtml += `<tr class="matrix-section-row"><td colspan="${npcs.length + 1}">Show Item Triggers</td></tr>`;
      for (const [itemId, it] of items) {
        const key = `ITEM:${itemId}`;
        rowsHtml += `<tr>
          <td>
            <div class="topic-row-title">${esc(it.name)}</div>
            <div class="topic-row-id">${esc(key)}</div>
          </td>
          ${npcs.map((n) => this._renderCell(n, key)).join("")}
        </tr>`;
      }
    }

    const hasInsp = Boolean(this.selected);
    const isMobile = window.innerWidth < 768;

    let mainMatrixBody = "";
    if (isMobile) {
      if (!this.mobileNpcId || !scenario.npcs[this.mobileNpcId]) {
        this.mobileNpcId = npcs[0]?.id || null;
      }
      const activeNpc = scenario.npcs[this.mobileNpcId];
      const npcPills = npcs
        .map((n) => {
          const cov = audit.npcCoverage[n.id] || { written: 0, total: 1 };
          return `<button class="nav-pill ${n.id === this.mobileNpcId ? "active" : ""}" data-matrix-npc-pick="${esc(n.id)}">
            <span>${esc(n.name)} (${cov.written}/${cov.total})</span>
          </button>`;
        })
        .join("");

      const allKeys = [
        ...((!ft || "greeting".includes(ft)) ? [{ key: "GREETING", title: "GREETING (Entry)", sub: "Evaluated on talk start" }] : []),
        ...askableTopics
          .filter(([tid]) => !this.onlyUnwritten || this._rulesForCell(activeNpc, tid).length === 0)
          .map(([tid, m]) => ({ key: tid, title: m.label, sub: `[${tid}] · ${m.category || "Leads"}` })),
        ...items.map(([id, it]) => ({ key: `ITEM:${id}`, title: `Show: ${it.name}`, sub: `ITEM:${id}` })),
      ];

      const listRows = allKeys.map((row) => {
        const rules = this._rulesForCell(activeNpc, row.key);
        const isSel = this.selected && this.selected.npcId === activeNpc.id && this.selected.topicKey === row.key;
        let previewHtml = `<div class="cell-empty">+ Unwritten (Tap to write custom reply)</div>`;
        if (rules.length > 0) {
          previewHtml = rules.map(({ rule }) => {
            const danger = this._isDangerous(activeNpc, rule);
            const cls = danger ? "danger" : rule.goto ? "exchange" : "onebeat";
            const badge = rule.goto ? `EXCHANGE (${Object.keys(activeNpc.exchanges?.[rule.goto] || {}).length} beats)` : `1-BEAT · ${rule.mood || "neutral"}`;
            const txt = rule.goto ? (activeNpc.exchanges?.[rule.goto]?.start?.text || rule.goto) : (rule.text || "");
            return `<div class="cell-pill ${cls}"><div class="cell-pill-top"><span>${badge}</span><span>p${rule.priority || 0}</span></div><div class="cell-pill-preview">${esc(txt)}</div></div>`;
          }).join("");
        }
        return `
          <div class="m-matrix-row ${isSel ? "selected" : ""}" data-mcell="1" data-npc="${esc(activeNpc.id)}" data-topic="${esc(row.key)}">
            <div>
              <div class="topic-row-title">${esc(row.title)}</div>
              <div class="topic-row-id">${esc(row.sub)}</div>
            </div>
            ${previewHtml}
          </div>`;
      }).join("");

      mainMatrixBody = `
        <div class="npc-filter-strip">${npcPills}</div>
        <div class="mobile-matrix-list">${listRows}</div>`;
    } else {
      mainMatrixBody = `
        <div class="matrix-scroll">
          <table class="matrix-table">
            <thead>
              <tr>
                <th>Keyword / Trigger</th>
                ${npcCols}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    this.container.innerHTML = `
      <div class="wb-shell ${hasInsp ? "with-inspector" : ""}">
        <div class="matrix-pane">
          <div class="wb-toolbar">
            <input class="wb-input" style="min-width:140px;flex:1;max-width:240px;" placeholder="Filter keywords..." value="${esc(this.filterText)}" data-matrix-filter="1" />
            <label><input type="checkbox" data-only-unwritten="1" ${this.onlyUnwritten ? "checked" : ""}/> Unwritten</label>
            <button class="btn-chip primary sm" data-add-topic="1">+ Keyword</button>
            <button class="btn-chip sm" data-add-item="1">+ Item</button>
            <button class="btn-chip sm" data-add-npc="1">+ NPC</button>
          </div>
          ${mainMatrixBody}
        </div>
        ${this._renderInspector(scenario)}
      </div>`;
  }
}
