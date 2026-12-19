/**
 * Draggable Visual Node Graph Editor (Articy × Twine style)
 * - Every dialogue beat is a direct-editable textbox node card on a pan/zoom canvas
 * - Drag nodes freely by their header bar
 * - Drag from any choice's right connector dot (●) onto any node to wire connections live!
 * - First-class keyword unlocking right on every node & choice (+ Create New Keyword on the spot)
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

export class GraphView {
  constructor(container, ctx) {
    this.container = container;
    this.ctx = ctx; // { getScenario, mutate, playtestNpc, jumpToTopicMatrix }
    this.npcId = null;
    this.exchangeId = null;
    this.selected = null; // { type: "node", nodeId } | { type: "choice", nodeId, choiceIdx }
    this.pan = { x: 40, y: 40 };
    this.zoom = 0.92;
    this.dragState = null; // { kind: "node"|"pan"|"wire", ... }
    this._bindEvents();
  }

  open(npcId, exchangeId) {
    const scenario = this.ctx.getScenario();
    this.npcId = npcId || Object.keys(scenario.npcs)[0];
    const npc = scenario.npcs[this.npcId];
    const exKeys = Object.keys(npc?.exchanges || {});
    this.exchangeId = exchangeId && npc.exchanges[exchangeId] ? exchangeId : (exKeys[0] || null);
    this.selected = this.exchangeId && npc.exchanges[this.exchangeId]?.start
      ? { type: "node", nodeId: "start" }
      : null;
    this.pan = { x: 40, y: 40 };
    this.zoom = 0.92;
    this.ensurePositions();
    this.render();
  }

  ensurePositions() {
    const ex = this.getCurrentExchange();
    if (!ex) return;
    let missing = false;
    for (const n of Object.values(ex)) {
      if (!n._pos || typeof n._pos.x !== "number") { missing = true; break; }
    }
    if (missing) this.autoLayout(false);
  }

  autoLayout(shouldRender = true) {
    const ex = this.getCurrentExchange();
    if (!ex) return;
    // BFS depth columns starting from 'start'
    const depth = {};
    const order = [];
    const queue = ex.start ? ["start"] : [];
    if (ex.start) depth.start = 0;

    while (queue.length) {
      const nid = queue.shift();
      order.push(nid);
      const node = ex[nid];
      for (const ch of node?.choices || []) {
        if (ch.next && ch.next !== "HUB" && ch.next !== "END" && ex[ch.next] && depth[ch.next] === undefined) {
          depth[ch.next] = depth[nid] + 1;
          queue.push(ch.next);
        }
      }
    }
    // Any orphan nodes go in an extra column
    const maxDepth = Object.values(depth).reduce((a, b) => Math.max(a, b), 0);
    for (const nid of Object.keys(ex)) {
      if (depth[nid] === undefined) {
        depth[nid] = maxDepth + 1;
        order.push(nid);
      }
    }

    const cols = {};
    for (const nid of order) {
      const d = depth[nid];
      if (!cols[d]) cols[d] = [];
      cols[d].push(nid);
    }

    this.ctx.mutate(() => {
      for (const [dStr, list] of Object.entries(cols)) {
        const col = Number(dStr);
        list.forEach((nid, row) => {
          ex[nid]._pos = { x: 50 + col * 395, y: 40 + row * 295 };
        });
      }
    }, { silentAudit: true });

    this.pan = { x: 30, y: 30 };
    if (shouldRender) this.render();
  }

  getCurrentNpc() {
    return this.ctx.getScenario().npcs[this.npcId] || null;
  }

  getCurrentExchange() {
    const npc = this.getCurrentNpc();
    if (!npc || !this.exchangeId) return null;
    return npc.exchanges?.[this.exchangeId] || null;
  }

  screenToWorld(clientX, clientY) {
    const vp = this.container.querySelector("#graphViewport");
    const rect = vp.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.pan.x) / this.zoom,
      y: (clientY - rect.top - this.pan.y) / this.zoom,
    };
  }

  _bindEvents() {
    // Pointer Down: node drag, wire drag, or canvas pan
    this.container.addEventListener("pointerdown", (e) => {
      const vp = this.container.querySelector("#graphViewport");
      if (!vp || !vp.contains(e.target)) return;

      // 1. Start dragging a wire from a choice output port
      const portOut = e.target.closest("[data-port-out]");
      if (portOut) {
        e.preventDefault();
        e.stopPropagation();
        const nodeId = portOut.dataset.node;
        const choiceIdx = Number(portOut.dataset.cidx);
        const startPt = this._getPortCenter(portOut);
        this.dragState = { kind: "wire", nodeId, choiceIdx, startPt, curPt: startPt, hoverNodeId: null };
        vp.setPointerCapture(e.pointerId);
        this._drawWires();
        return;
      }

      // 2. Start dragging a node card by its header
      const head = e.target.closest("[data-node-head]");
      if (head && !e.target.closest("button, select, input")) {
        e.preventDefault();
        const nodeId = head.dataset.nodeHead;
        const ex = this.getCurrentExchange();
        const node = ex?.[nodeId];
        if (!node) return;
        this.selected = { type: "node", nodeId };
        const wPt = this.screenToWorld(e.clientX, e.clientY);
        this.dragState = {
          kind: "node",
          nodeId,
          offsetX: wPt.x - (node._pos?.x || 0),
          offsetY: wPt.y - (node._pos?.y || 0),
        };
        vp.setPointerCapture(e.pointerId);
        this._updateSelectionHighlight();
        return;
      }

      // 3. Pan canvas if clicking empty background
      if (!e.target.closest(".g-node")) {
        this.dragState = {
          kind: "pan",
          startX: e.clientX,
          startY: e.clientY,
          origPanX: this.pan.x,
          origPanY: this.pan.y,
        };
        vp.classList.add("panning");
        vp.setPointerCapture(e.pointerId);
      }
    });

    this.container.addEventListener("pointermove", (e) => {
      if (!this.dragState) return;
      if (this.dragState.kind === "pan") {
        this.pan.x = this.dragState.origPanX + (e.clientX - this.dragState.startX);
        this.pan.y = this.dragState.origPanY + (e.clientY - this.dragState.startY);
        this._applyTransform();
      } else if (this.dragState.kind === "node") {
        const ex = this.getCurrentExchange();
        const node = ex?.[this.dragState.nodeId];
        if (!node) return;
        const wPt = this.screenToWorld(e.clientX, e.clientY);
        node._pos = {
          x: Math.max(10, Math.round(wPt.x - this.dragState.offsetX)),
          y: Math.max(10, Math.round(wPt.y - this.dragState.offsetY)),
        };
        const el = this.container.querySelector(`[data-gnode="${this.dragState.nodeId}"]`);
        if (el) {
          el.style.left = `${node._pos.x}px`;
          el.style.top = `${node._pos.y}px`;
        }
        this._drawWires();
      } else if (this.dragState.kind === "wire") {
        this.dragState.curPt = this.screenToWorld(e.clientX, e.clientY);
        // Hit-test target node card under pointer
        const elsUnder = document.elementsFromPoint(e.clientX, e.clientY);
        const targetNodeEl = elsUnder.find((el) => el.dataset?.gnode);
        const targetId = targetNodeEl ? targetNodeEl.dataset.gnode : null;
        if (this.dragState.hoverNodeId !== targetId) {
          this.container.querySelectorAll(".g-node.drop-target").forEach((n) => n.classList.remove("drop-target"));
          if (targetNodeEl) targetNodeEl.classList.add("drop-target");
          this.dragState.hoverNodeId = targetId;
        }
        this._drawWires();
      }
    });

    this.container.addEventListener("pointerup", (e) => {
      if (!this.dragState) return;
      const vp = this.container.querySelector("#graphViewport");
      if (vp) vp.classList.remove("panning");

      if (this.dragState.kind === "node") {
        this.ctx.mutate(() => {}, { silentAudit: true }); // persist _pos
      } else if (this.dragState.kind === "wire") {
        const { nodeId, choiceIdx, hoverNodeId } = this.dragState;
        this.container.querySelectorAll(".g-node.drop-target").forEach((n) => n.classList.remove("drop-target"));
        if (hoverNodeId) {
          const ex = this.getCurrentExchange();
          const ch = ex?.[nodeId]?.choices?.[choiceIdx];
          if (ch) {
            this.ctx.mutate(() => { ch.next = hoverNodeId; });
            this.dragState = null;
            this.render();
            return;
          }
        }
        this.dragState = null;
        this._drawWires();
        return;
      }
      this.dragState = null;
    });

    // Wheel zoom on desktop canvas
    this.container.addEventListener("wheel", (e) => {
      const vp = this.container.querySelector("#graphViewport");
      if (!vp || !vp.contains(e.target)) return;
      if (e.target.closest("textarea")) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      const rect = vp.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const nextZoom = Math.max(0.4, Math.min(1.6, this.zoom * factor));
      const ratio = nextZoom / this.zoom;
      this.pan.x = mx - (mx - this.pan.x) * ratio;
      this.pan.y = my - (my - this.pan.y) * ratio;
      this.zoom = nextZoom;
      this._applyTransform();
    }, { passive: false });

    // Click handlers
    this.container.addEventListener("click", (e) => {
      const scenario = this.ctx.getScenario();
      const ex = this.getCurrentExchange();

      if (e.target.closest("[data-g-autolayout]")) {
        this.autoLayout(true);
        return;
      }
      if (e.target.closest("[data-g-zoom-in]")) {
        this.zoom = Math.min(1.6, this.zoom + 0.12);
        this._applyTransform();
        return;
      }
      if (e.target.closest("[data-g-zoom-out]")) {
        this.zoom = Math.max(0.4, this.zoom - 0.12);
        this._applyTransform();
        return;
      }
      if (e.target.closest("[data-g-fit]")) {
        this.pan = { x: 35, y: 35 };
        this.zoom = 0.88;
        this._applyTransform();
        return;
      }
      if (e.target.closest("[data-g-play]")) {
        this.ctx.playtestNpc(this.npcId);
        return;
      }
      if (e.target.closest("[data-g-add-node]") && ex) {
        let nid = "beat_1";
        let i = 1;
        while (ex[nid]) nid = `beat_${++i}`;
        const count = Object.keys(ex).length;
        this.ctx.mutate(() => {
          ex[nid] = {
            mood: "neutral",
            text: "New NPC line...",
            _pos: { x: 80 + (count % 4) * 380, y: 80 + Math.floor(count / 4) * 280 },
            choices: [{ text: "Continue...", next: "HUB" }],
          };
        });
        this.selected = { type: "node", nodeId: nid };
        this.render();
        return;
      }
      if (e.target.closest("[data-g-new-ex]")) {
        const name = prompt("New exchange ID (e.g. 'permit_interrogation'):");
        if (!name || !name.trim()) return;
        const exId = slugify(name);
        const npc = this.getCurrentNpc();
        if (!npc) return;
        this.ctx.mutate(() => {
          npc.exchanges[exId] = {
            start: {
              mood: "neutral",
              text: "Opening beat...",
              _pos: { x: 60, y: 120 },
              choices: [{ text: "Reply...", next: "HUB" }],
            },
          };
        });
        this.open(this.npcId, exId);
        return;
      }

      // Add a choice to a node
      const addCh = e.target.closest("[data-add-choice]");
      if (addCh && ex) {
        const nodeId = addCh.dataset.addChoice;
        this.ctx.mutate(() => {
          ex[nodeId].choices = ex[nodeId].choices || [];
          ex[nodeId].choices.push({ text: "New player reply...", next: "HUB" });
        });
        this.selected = { type: "choice", nodeId, choiceIdx: ex[nodeId].choices.length - 1 };
        this.render();
        return;
      }

      // Spawn new node and immediately connect a choice to it!
      const spawnNext = e.target.closest("[data-spawn-next]");
      if (spawnNext && ex) {
        const nodeId = spawnNext.dataset.node;
        const cIdx = Number(spawnNext.dataset.cidx);
        const src = ex[nodeId];
        let nid = `beat_${Object.keys(ex).length + 1}`;
        let k = Object.keys(ex).length + 1;
        while (ex[nid]) nid = `beat_${++k}`;
        this.ctx.mutate(() => {
          ex[nid] = {
            mood: "neutral",
            text: "NPC response...",
            _pos: { x: (src._pos?.x || 60) + 390, y: (src._pos?.y || 80) + cIdx * 110 },
            choices: [{ text: "Got it.", next: "HUB" }],
          };
          src.choices[cIdx].next = nid;
        });
        this.selected = { type: "node", nodeId: nid };
        this.render();
        return;
      }

      // Delete node
      const delNode = e.target.closest("[data-del-node]");
      if (delNode && ex) {
        const nid = delNode.dataset.delNode;
        if (nid === "start") {
          alert("Cannot delete the 'start' entry node of an exchange.");
          return;
        }
        this.ctx.mutate(() => {
          delete ex[nid];
          for (const n of Object.values(ex)) {
            for (const ch of n.choices || []) {
              if (ch.next === nid) ch.next = "HUB";
            }
          }
        });
        this.selected = { type: "node", nodeId: "start" };
        this.render();
        return;
      }

      // Delete choice
      const delCh = e.target.closest("[data-del-choice]");
      if (delCh && ex) {
        const nid = delCh.dataset.node;
        const cIdx = Number(delCh.dataset.delChoice);
        this.ctx.mutate(() => {
          ex[nid].choices.splice(cIdx, 1);
        });
        this.selected = { type: "node", nodeId: nid };
        this.render();
        return;
      }

      // Select choice for Inspector
      const inspCh = e.target.closest("[data-insp-choice]");
      if (inspCh) {
        this.selected = { type: "choice", nodeId: inspCh.dataset.node, choiceIdx: Number(inspCh.dataset.inspChoice) };
        this.render();
        return;
      }

      // Remove unlocked keyword chip from node or choice
      const rmNodeUnlock = e.target.closest("[data-rm-node-unlock]");
      if (rmNodeUnlock && ex) {
        e.stopPropagation();
        const nid = rmNodeUnlock.dataset.node;
        const tid = rmNodeUnlock.dataset.rmNodeUnlock;
        this.ctx.mutate(() => {
          const cur = getUnlockedTopicsFromEffects(ex[nid].effects).filter((x) => x !== tid);
          if (!ex[nid].effects) ex[nid].effects = {};
          if (cur.length === 0) delete ex[nid].effects.addFact;
          else ex[nid].effects.addFact = cur;
        });
        this.render();
        return;
      }
      const rmChoiceUnlock = e.target.closest("[data-rm-ch-unlock]");
      if (rmChoiceUnlock && ex) {
        const nid = rmChoiceUnlock.dataset.node;
        const cIdx = Number(rmChoiceUnlock.dataset.cidx);
        const tid = rmChoiceUnlock.dataset.rmChUnlock;
        const ch = ex[nid]?.choices?.[cIdx];
        if (!ch) return;
        this.ctx.mutate(() => {
          const cur = getUnlockedTopicsFromEffects(ch.effects).filter((x) => x !== tid);
          if (!ch.effects) ch.effects = {};
          if (cur.length === 0) delete ch.effects.addFact;
          else ch.effects.addFact = cur;
        });
        this.render();
        return;
      }

      // Jump to unlocked topic in Matrix!
      const jumpTopic = e.target.closest("[data-jump-topic]");
      if (jumpTopic) {
        this.ctx.jumpToTopicMatrix(jumpTopic.dataset.jumpTopic);
        return;
      }

      // Quick insert inline [topic_id|Label] right into node textarea
      const insInline = e.target.closest("[data-insert-inline]");
      if (insInline && ex) {
        const nid = insInline.dataset.insertInline;
        const sel = this.container.querySelector(`[data-inline-picker="${nid}"]`);
        let tid = sel?.value;
        if (!tid) return;
        if (tid === "__NEW__") {
          const lbl = prompt("New keyword label to highlight & unlock:");
          if (!lbl || !lbl.trim()) return;
          tid = slugify(lbl);
          this.ctx.mutate(() => {
            scenario.topics[tid] = { label: lbl.trim(), category: "Leads", askable: true, askLine: `Tell me about ${lbl.trim()}.` };
          });
        }
        const label = scenario.topics[tid]?.label || tid;
        this.ctx.mutate(() => {
          ex[nid].text = (ex[nid].text || "").trimEnd() + ` [${tid}|${label}]`;
        });
        this.render();
        return;
      }

      // Click on node card selects it
      const nodeCard = e.target.closest("[data-gnode]");
      if (nodeCard && !e.target.closest("[data-insp-choice]")) {
        const nid = nodeCard.dataset.gnode;
        if (!this.selected || this.selected.type !== "node" || this.selected.nodeId !== nid) {
          this.selected = { type: "node", nodeId: nid };
          this._renderInspectorOnly();
          this._updateSelectionHighlight();
        }
      }
    });

    // Live inline typing inside node cards & inspector
    this.container.addEventListener("input", (e) => {
      const ex = this.getCurrentExchange();
      if (!ex) return;

      if (e.target.matches("[data-node-text]")) {
        const nid = e.target.dataset.nodeText;
        this.ctx.mutate(() => { ex[nid].text = e.target.value; }, { silentAudit: true });
        this._drawWires();
        return;
      }
      if (e.target.matches("[data-choice-text]")) {
        const nid = e.target.dataset.node;
        const cIdx = Number(e.target.dataset.choiceText);
        this.ctx.mutate(() => { ex[nid].choices[cIdx].text = e.target.value; }, { silentAudit: true });
        return;
      }

      // Inspector inputs
      const f = e.target.dataset.ifield;
      if (!f || !this.selected) return;
      const target = this.selected.type === "node"
        ? ex[this.selected.nodeId]
        : ex[this.selected.nodeId]?.choices?.[this.selected.choiceIdx];
      if (!target) return;

      this.ctx.mutate(() => {
        if (f === "tag") {
          if (!e.target.value.trim()) delete target.tag;
          else target.tag = e.target.value.trim();
        } else if (f === "effects.disp") {
          target.effects = target.effects || {};
          if (!e.target.value || Number(e.target.value) === 0) delete target.effects.disp;
          else target.effects.disp = Number(e.target.value);
        } else if (f === "effects.patience") {
          target.effects = target.effects || {};
          if (!e.target.value || Number(e.target.value) === 0) delete target.effects.patience;
          else target.effects.patience = Number(e.target.value);
        } else if (f === "effects.setFlag") {
          target.effects = target.effects || {};
          if (!e.target.value.trim()) delete target.effects.setFlag;
          else target.effects.setFlag = e.target.value.trim();
        } else if (f === "effects.note") {
          target.effects = target.effects || {};
          if (!e.target.value.trim()) delete target.effects.note;
          else target.effects.note = e.target.value.trim();
        } else if (f === "when.minDisp") {
          target.when = target.when || {};
          if (e.target.value === "") delete target.when.minDisp;
          else target.when.minDisp = Number(e.target.value);
        } else if (f === "when.hasFlag") {
          target.when = target.when || {};
          if (!e.target.value.trim()) delete target.when.hasFlag;
          else target.when.hasFlag = e.target.value.trim();
        }
      }, { silentAudit: true });
    });

    // Dropdown / checkbox changes
    this.container.addEventListener("change", (e) => {
      const scenario = this.ctx.getScenario();
      const ex = this.getCurrentExchange();

      if (e.target.matches("[data-g-npc-sel]")) {
        this.open(e.target.value, null);
        return;
      }
      if (e.target.matches("[data-g-ex-sel]")) {
        this.open(this.npcId, e.target.value);
        return;
      }
      if (!ex) return;

      if (e.target.matches("[data-node-mood]")) {
        const nid = e.target.dataset.nodeMood;
        this.ctx.mutate(() => { ex[nid].mood = e.target.value; });
        this.render();
        return;
      }

      // Add unlock keyword right on a node card
      if (e.target.matches("[data-node-add-unlock]")) {
        const nid = e.target.dataset.nodeAddUnlock;
        const val = e.target.value;
        if (!val) return;
        let tid = val;
        if (val === "__NEW__") {
          const lbl = prompt("New keyword label to unlock on this beat:");
          if (!lbl || !lbl.trim()) { e.target.value = ""; return; }
          tid = slugify(lbl);
          this.ctx.mutate(() => {
            scenario.topics[tid] = { label: lbl.trim(), category: "Leads", askable: true, askLine: `Tell me about ${lbl.trim()}.` };
          });
        }
        this.ctx.mutate(() => {
          ex[nid].effects = ex[nid].effects || {};
          const cur = getUnlockedTopicsFromEffects(ex[nid].effects);
          if (!cur.includes(tid)) cur.push(tid);
          ex[nid].effects.addFact = cur;
        });
        this.render();
        return;
      }

      // Inspector select/checkbox fields
      const f = e.target.dataset.ifield;
      if (!f || !this.selected) return;
      const target = this.selected.type === "node"
        ? ex[this.selected.nodeId]
        : ex[this.selected.nodeId]?.choices?.[this.selected.choiceIdx];
      if (!target) return;

      if (f === "addUnlock") {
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
          target.effects = target.effects || {};
          const cur = getUnlockedTopicsFromEffects(target.effects);
          if (!cur.includes(tid)) cur.push(tid);
          target.effects.addFact = cur;
        });
        this.render();
        return;
      }

      this.ctx.mutate(() => {
        if (f === "next") target.next = e.target.value;
        else if (f === "when.hasFact") {
          target.when = target.when || {};
          if (!e.target.value) delete target.when.hasFact;
          else target.when.hasFact = e.target.value;
        } else if (f === "when.hasItem") {
          target.when = target.when || {};
          if (!e.target.value) delete target.when.hasItem;
          else target.when.hasItem = e.target.value;
        } else if (f === "effects.addItem") {
          target.effects = target.effects || {};
          if (!e.target.value) delete target.effects.addItem;
          else target.effects.addItem = e.target.value;
        } else if (f === "effects.removeItem") {
          target.effects = target.effects || {};
          if (!e.target.value) delete target.effects.removeItem;
          else target.effects.removeItem = e.target.value;
        } else if (f === "effects.burnTopic") {
          target.effects = target.effects || {};
          if (!e.target.value) delete target.effects.burnTopic;
          else target.effects.burnTopic = e.target.value;
        } else if (f === "effects.severNpc") {
          target.effects = target.effects || {};
          if (e.target.checked) target.effects.severNpc = true;
          else delete target.effects.severNpc;
        } else if (f === "ignorePatience") {
          if (e.target.checked) target.ignorePatience = true;
          else delete target.ignorePatience;
        }
      });
      this.render();
    });
  }

  _applyTransform() {
    const world = this.container.querySelector("#graphWorld");
    if (world) {
      world.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.zoom})`;
    }
    const zEl = this.container.querySelector("#zoomLabel");
    if (zEl) zEl.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  _getPortCenter(el) {
    const vp = this.container.querySelector("#graphViewport");
    const vr = vp.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    return {
      x: (er.left + er.width / 2 - vr.left - this.pan.x) / this.zoom,
      y: (er.top + er.height / 2 - vr.top - this.pan.y) / this.zoom,
    };
  }

  _bezier(p1, p2) {
    const dx = Math.max(60, Math.abs(p2.x - p1.x) * 0.5);
    return `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
  }

  _drawWires() {
    const svg = this.container.querySelector("#graphSvg");
    const ex = this.getCurrentExchange();
    if (!svg || !ex) return;

    let paths = "";
    for (const [nid, node] of Object.entries(ex)) {
      (node.choices || []).forEach((ch, idx) => {
        if (!ch.next || ch.next === "HUB" || ch.next === "END" || !ex[ch.next]) return;
        const outEl = this.container.querySelector(`[data-port-out][data-node="${nid}"][data-cidx="${idx}"]`);
        const inEl = this.container.querySelector(`[data-port-in="${ch.next}"]`);
        if (!outEl || !inEl) return;
        const p1 = this._getPortCenter(outEl);
        const p2 = this._getPortCenter(inEl);
        const isSel = this.selected && this.selected.type === "choice" && this.selected.nodeId === nid && this.selected.choiceIdx === idx;
        paths += `<path class="wire-path ${isSel ? "selected" : ""}" d="${this._bezier(p1, p2)}" marker-end="url(#arrowHead)" />`;
      });
    }

    if (this.dragState?.kind === "wire") {
      paths += `<path class="wire-path draft" d="${this._bezier(this.dragState.startPt, this.dragState.curPt)}" />`;
    }

    svg.innerHTML = `
      <defs>
        <marker id="arrowHead" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
          <polygon points="0 0, 9 3.5, 0 7" class="wire-arrow"></polygon>
        </marker>
      </defs>
      ${paths}`;
  }

  _updateSelectionHighlight() {
    this.container.querySelectorAll(".g-node").forEach((el) => {
      el.classList.toggle("selected", this.selected?.nodeId === el.dataset.gnode);
    });
  }

  _renderInspectorHtml() {
    const scenario = this.ctx.getScenario();
    const ex = this.getCurrentExchange();
    if (!ex || !this.selected) {
      return `<aside class="inspector-pane"><div class="hub-hint">Click any node or choice ⚙ button to edit conditions, keyword unlocks, disposition, burning, or severance.</div></aside>`;
    }

    const topicOpts = Object.entries(scenario.topics)
      .filter(([, m]) => m.askable)
      .map(([id, m]) => `<option value="${esc(id)}">${esc(m.label)} (${esc(id)})</option>`)
      .join("");
    const allFactOpts = Object.entries(scenario.topics)
      .map(([id, m]) => `<option value="${esc(id)}">${esc(m.label)} (${esc(id)})</option>`)
      .join("");
    const itemOpts = Object.entries(scenario.items)
      .map(([id, it]) => `<option value="${esc(id)}">${esc(it.name)}</option>`)
      .join("");

    if (this.selected.type === "node") {
      const nid = this.selected.nodeId;
      const node = ex[nid];
      if (!node) return "";
      const unlocks = getUnlockedTopicsFromEffects(node.effects);

      return `
        <aside class="inspector-pane" id="graphInspector">
          <div class="insp-header">
            <div class="insp-title">Node: ${esc(nid)}</div>
            ${nid !== "start" ? `<button class="btn-chip danger sm" data-del-node="${esc(nid)}">Delete Node</button>` : `<span class="g-start-pill">ENTRY</span>`}
          </div>

          <div class="insp-card">
            <div class="insp-field">
              <label>Insert Inline [Keyword] Into Speech</label>
              <div style="display:flex;gap:5px;">
                <select class="wb-select" style="flex:1;" data-inline-picker="${esc(nid)}">
                  <option value="">Pick keyword...</option>
                  <option value="__NEW__">★ Create brand new keyword...</option>
                  ${topicOpts}
                </select>
                <button class="btn-chip primary sm" data-insert-inline="${esc(nid)}">Insert</button>
              </div>
            </div>
            <div class="insp-field">
              <label>Keywords Unlocked On Enter</label>
              <div class="g-unlock-bar">
                ${unlocks.map((u) => `<span class="unlock-chip" data-jump-topic="${esc(u)}" title="Click to jump to Matrix row">🔑 ${esc(scenario.topics[u]?.label || u)} <span class="x-del" data-node="${esc(nid)}" data-rm-node-unlock="${esc(u)}">×</span></span>`).join("")}
              </div>
              <select class="wb-select" style="margin-top:4px;" data-ifield="addUnlock">
                <option value="">+ Unlock keyword on this beat...</option>
                <option value="__NEW__">★ Create brand new keyword...</option>
                ${topicOpts}
              </select>
            </div>
          </div>

          <div class="insp-card">
            <div class="insp-row">
              <div class="insp-field">
                <label>Disp Delta</label>
                <input class="wb-input" type="number" value="${node.effects?.disp || 0}" data-ifield="effects.disp" />
              </div>
              <div class="insp-field">
                <label>Patience Delta</label>
                <input class="wb-input" type="number" value="${node.effects?.patience || 0}" data-ifield="effects.patience" />
              </div>
            </div>
            <div class="insp-field">
              <label>Set World Flag</label>
              <input class="wb-input" placeholder="e.g. met_john" value="${esc(typeof node.effects?.setFlag === "string" ? node.effects.setFlag : "")}" data-ifield="effects.setFlag" />
            </div>
            <div class="insp-field">
              <label>Burn Topic On Enter</label>
              <select class="wb-select" data-ifield="effects.burnTopic">
                <option value="">None</option>
                ${Object.entries(scenario.topics).filter(([, m]) => m.askable).map(([id, m]) => `<option value="${esc(id)}" ${node.effects?.burnTopic === id ? "selected" : ""}>${esc(m.label)}</option>`).join("")}
              </select>
            </div>
            <label style="font-size:12px;color:var(--red);"><input type="checkbox" data-ifield="effects.severNpc" ${node.effects?.severNpc ? "checked" : ""}/> Sever NPC permanently on enter</label>
          </div>
        </aside>`;
    }

    // Choice Inspector
    const { nodeId, choiceIdx } = this.selected;
    const ch = ex[nodeId]?.choices?.[choiceIdx];
    if (!ch) return "";
    const unlocks = getUnlockedTopicsFromEffects(ch.effects);
    const nodeOpts = Object.keys(ex)
      .map((id) => `<option value="${esc(id)}" ${ch.next === id ? "selected" : ""}>Node: ${esc(id)}</option>`)
      .join("");

    return `
      <aside class="inspector-pane" id="graphInspector">
        <div class="insp-header">
          <div class="insp-title">Choice #${choiceIdx + 1} (${esc(nodeId)})</div>
          <button class="btn-chip danger sm" data-node="${esc(nodeId)}" data-del-choice="${choiceIdx}">Delete</button>
        </div>

        <div class="insp-card">
          <div class="insp-field">
            <label>Target Destination (or drag orange ● dot)</label>
            <select class="wb-select" data-ifield="next">
              <option value="HUB" ${ch.next === "HUB" ? "selected" : ""}>→ Return to HUB (Keywords)</option>
              <option value="END" ${ch.next === "END" ? "selected" : ""}>→ END Conversation</option>
              ${nodeOpts}
            </select>
          </div>
          <div class="insp-field">
            <label>Optional UI Tag (e.g. Proof, Barter, Rat Out)</label>
            <input class="wb-input" placeholder="leave blank for normal line" value="${esc(ch.tag || "")}" data-ifield="tag" />
          </div>
        </div>

        <div class="insp-card">
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--purple);font-weight:700;">SHOW CHOICE ONLY WHEN...</div>
          <div class="insp-field">
            <label>Has Fact / Observation</label>
            <select class="wb-select" data-ifield="when.hasFact">
              <option value="">Any</option>
              ${Object.entries(scenario.topics).map(([id, m]) => `<option value="${esc(id)}" ${ch.when?.hasFact === id ? "selected" : ""}>${esc(m.label)} (${esc(id)})</option>`).join("")}
            </select>
          </div>
          <div class="insp-field">
            <label>Has Physical Item</label>
            <select class="wb-select" data-ifield="when.hasItem">
              <option value="">Any</option>
              ${Object.entries(scenario.items).map(([id, it]) => `<option value="${esc(id)}" ${ch.when?.hasItem === id ? "selected" : ""}>${esc(it.name)}</option>`).join("")}
            </select>
          </div>
          <div class="insp-row">
            <div class="insp-field">
              <label>Min Standing</label>
              <input class="wb-input" type="number" placeholder="any" value="${ch.when?.minDisp ?? ""}" data-ifield="when.minDisp" />
            </div>
            <div class="insp-field">
              <label>Has Flag</label>
              <input class="wb-input" placeholder="optional" value="${esc(ch.when?.hasFlag || "")}" data-ifield="when.hasFlag" />
            </div>
          </div>
        </div>

        <div class="insp-card">
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--amber);font-weight:700;">EFFECTS WHEN PICKED</div>
          <div class="insp-field">
            <label>Unlocks New Keywords</label>
            <div class="g-unlock-bar">
              ${unlocks.map((u) => `<span class="unlock-chip" data-jump-topic="${esc(u)}">🔑 ${esc(scenario.topics[u]?.label || u)} <span class="x-del" data-node="${esc(nodeId)}" data-cidx="${choiceIdx}" data-rm-ch-unlock="${esc(u)}">×</span></span>`).join("")}
            </div>
            <select class="wb-select" style="margin-top:4px;" data-ifield="addUnlock">
              <option value="">+ Unlock keyword when picked...</option>
              <option value="__NEW__">★ Create brand new keyword...</option>
              ${topicOpts}
            </select>
          </div>
          <div class="insp-row">
            <div class="insp-field">
              <label>Disp Delta</label>
              <input class="wb-input" type="number" value="${ch.effects?.disp || 0}" data-ifield="effects.disp" />
            </div>
            <div class="insp-field">
              <label>Patience Delta</label>
              <input class="wb-input" type="number" value="${ch.effects?.patience || 0}" data-ifield="effects.patience" />
            </div>
          </div>
          <div class="insp-row">
            <div class="insp-field">
              <label>Give Player Item</label>
              <select class="wb-select" data-ifield="effects.addItem">
                <option value="">None</option>
                ${Object.entries(scenario.items).map(([id, it]) => `<option value="${esc(id)}" ${ch.effects?.addItem === id ? "selected" : ""}>${esc(it.name)}</option>`).join("")}
              </select>
            </div>
            <div class="insp-field">
              <label>Take Player Item</label>
              <select class="wb-select" data-ifield="effects.removeItem">
                <option value="">None</option>
                ${Object.entries(scenario.items).map(([id, it]) => `<option value="${esc(id)}" ${ch.effects?.removeItem === id ? "selected" : ""}>${esc(it.name)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="insp-field">
            <label>Burn Topic</label>
            <select class="wb-select" data-ifield="effects.burnTopic">
              <option value="">None</option>
              ${Object.entries(scenario.topics).filter(([, m]) => m.askable).map(([id, m]) => `<option value="${esc(id)}" ${ch.effects?.burnTopic === id ? "selected" : ""}>${esc(m.label)}</option>`).join("")}
            </select>
          </div>
          <div class="insp-field">
            <label>Set World Flag</label>
            <input class="wb-input" placeholder="optional" value="${esc(typeof ch.effects?.setFlag === "string" ? ch.effects.setFlag : "")}" data-ifield="effects.setFlag" />
          </div>
          <div class="insp-field">
            <label>System Notice (optional)</label>
            <input class="wb-input" placeholder="e.g. You burned Doyle..." value="${esc(ch.effects?.note || "")}" data-ifield="effects.note" />
          </div>
          <label style="font-size:12px;color:var(--red);"><input type="checkbox" data-ifield="effects.severNpc" ${ch.effects?.severNpc ? "checked" : ""}/> Sever NPC permanently</label>
          <label style="font-size:12px;color:var(--text-dim);"><input type="checkbox" data-ifield="ignorePatience" ${ch.ignorePatience ? "checked" : ""}/> Ignore patience cutoff on this jump</label>
        </div>
      </aside>`;
  }

  _renderInspectorOnly() {
    const old = this.container.querySelector("#graphInspector");
    if (!old) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = this._renderInspectorHtml();
    if (tmp.firstElementChild) old.replaceWith(tmp.firstElementChild);
  }

  render() {
    const scenario = this.ctx.getScenario();
    if (!this.npcId || !scenario.npcs[this.npcId]) {
      this.npcId = Object.keys(scenario.npcs)[0];
    }
    const npc = this.getCurrentNpc();
    const exKeys = Object.keys(npc?.exchanges || {});
    if (!this.exchangeId || !npc.exchanges[this.exchangeId]) {
      this.exchangeId = exKeys[0] || null;
    }
    this.ensurePositions();
    const ex = this.getCurrentExchange();
    const moods = ["neutral", "guarded", "pissed", "amused", "tired", "warm"];
    const topicOpts = Object.entries(scenario.topics)
      .filter(([, m]) => m.askable)
      .map(([id, m]) => `<option value="${esc(id)}">${esc(m.label)}</option>`)
      .join("");

    let nodesHtml = "";
    if (ex) {
      for (const [nid, node] of Object.entries(ex)) {
        const pos = node._pos || { x: 60, y: 80 };
        const mood = node.mood || "neutral";
        const thumb = npc.portraits?.[mood] || npc.portraits?.neutral || "";
        const isSel = this.selected?.nodeId === nid;
        const explicitUnlocks = getUnlockedTopicsFromEffects(node.effects);
        const inlineUnlocks = collectInlineTopics(node.text || "").filter((u) => !explicitUnlocks.includes(u));

        const choicesHtml = (node.choices || [])
          .map((ch, idx) => {
            const isChSel = this.selected?.type === "choice" && this.selected.nodeId === nid && this.selected.choiceIdx === idx;
            const chUnlocks = getUnlockedTopicsFromEffects(ch.effects);
            const destCls = ch.next === "HUB" ? "hub" : ch.next === "END" ? "end" : "";
            const portCls = ch.next === "HUB" ? "is-hub" : ch.next === "END" ? "is-end" : "";
            const destLbl = ch.next === "HUB" ? "→ HUB" : ch.next === "END" ? "→ END" : `→ ${ch.next}`;

            return `
              <div class="g-choice-row ${isChSel ? "selected" : ""}">
                <input class="g-choice-input" value="${esc(ch.text)}" data-node="${esc(nid)}" data-choice-text="${idx}" />
                <div class="g-choice-meta">
                  <span class="mini-tag ${destCls}">${esc(destLbl)}</span>
                  ${ch.when?.hasItem ? `<span class="mini-tag cond">item:${esc(ch.when.hasItem)}</span>` : ""}
                  ${ch.when?.hasFact ? `<span class="mini-tag cond">fact:${esc(ch.when.hasFact)}</span>` : ""}
                  ${ch.effects?.disp ? `<span class="mini-tag">disp ${ch.effects.disp > 0 ? "+" : ""}${ch.effects.disp}</span>` : ""}
                  ${ch.effects?.burnTopic ? `<span class="mini-tag danger">burn</span>` : ""}
                  ${ch.effects?.severNpc ? `<span class="mini-tag danger">SEVER</span>` : ""}
                  ${chUnlocks.map((u) => `<span class="mini-tag unlock">🔑+${esc(scenario.topics[u]?.label || u)}</span>`).join("")}
                  <button class="btn-chip sm" style="margin-left:auto;padding:1px 5px;" data-node="${esc(nid)}" data-insp-choice="${idx}" title="Edit conditions, effects & keyword unlocks">⚙</button>
                  <button class="btn-chip sm" style="padding:1px 5px;" data-node="${esc(nid)}" data-cidx="${idx}" data-spawn-next="1" title="Spawn & wire a new response node">+Node</button>
                </div>
                <div class="g-port-out ${portCls}" data-port-out="1" data-node="${esc(nid)}" data-cidx="${idx}" title="Drag onto another node to connect"></div>
              </div>`;
          })
          .join("");

        nodesHtml += `
          <div class="g-node ${nid === "start" ? "is-start" : ""} ${isSel ? "selected" : ""}" data-gnode="${esc(nid)}" style="left:${pos.x}px;top:${pos.y}px;">
            <div class="g-port-in" data-port-in="${esc(nid)}" title="Drop wire here to connect to '${esc(nid)}'"></div>
            <div class="g-node-head" data-node-head="${esc(nid)}">
              <img class="g-node-thumb" src="${esc(thumb)}" alt="" />
              <span class="g-node-id">${esc(nid)}</span>
              ${nid === "start" ? `<span class="g-start-pill">START</span>` : ""}
              <select class="wb-select" style="font-size:10.5px;padding:2px 4px;" data-node-mood="${esc(nid)}">
                ${moods.map((m) => `<option value="${m}" ${mood === m ? "selected" : ""}>${m}</option>`).join("")}
              </select>
            </div>
            <div class="g-node-body">
              <textarea class="g-node-text" data-node-text="${esc(nid)}" placeholder="NPC dialogue line...">${esc(node.text || "")}</textarea>
              <div class="g-unlock-bar">
                ${explicitUnlocks.map((u) => `<span class="unlock-chip" data-jump-topic="${esc(u)}" title="Unlocked on beat — click to view in Matrix">🔑 +${esc(scenario.topics[u]?.label || u)} <span class="x-del" data-node="${esc(nid)}" data-rm-node-unlock="${esc(u)}">×</span></span>`).join("")}
                ${inlineUnlocks.map((u) => `<span class="unlock-chip" data-jump-topic="${esc(u)}" title="Unlocked inline in text — click to view in Matrix">🔗 [${esc(scenario.topics[u]?.label || u)}]</span>`).join("")}
                <select class="wb-select" style="font-size:10px;padding:2px 5px;max-width:140px;" data-node-add-unlock="${esc(nid)}">
                  <option value="">+ Unlock topic...</option>
                  <option value="__NEW__">★ New keyword...</option>
                  ${topicOpts}
                </select>
              </div>
              <div class="g-choices">${choicesHtml}</div>
            </div>
            <div class="g-node-footer">
              <button class="btn-chip sm" data-add-choice="${esc(nid)}">+ Choice</button>
              <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);">Drag header to move · Drag ● to wire</span>
            </div>
          </div>`;
      }
    }

    this.container.innerHTML = `
      <div class="wb-shell with-inspector">
        <div class="graph-pane">
          <div class="wb-toolbar">
            <label>NPC
              <select class="wb-select" data-g-npc-sel="1">
                ${Object.values(scenario.npcs).map((n) => `<option value="${esc(n.id)}" ${n.id === this.npcId ? "selected" : ""}>${esc(n.name)}</option>`).join("")}
              </select>
            </label>
            <label>Exchange
              <select class="wb-select" data-g-ex-sel="1">
                ${exKeys.map((k) => `<option value="${esc(k)}" ${k === this.exchangeId ? "selected" : ""}>${esc(k)}</option>`).join("")}
              </select>
            </label>
            <button class="btn-chip sm" data-g-new-ex="1">+ Exchange</button>
            <button class="btn-chip primary sm" data-g-add-node="1">+ Add Node</button>
            <div style="flex:1"></div>
            <button class="btn-chip sm" data-g-autolayout="1">⚡ Auto Layout</button>
            <button class="btn-chip sm" data-g-zoom-out="1">−</button>
            <span id="zoomLabel" style="font-family:var(--font-mono);font-size:11px;color:var(--text-dim);">${Math.round(this.zoom * 100)}%</span>
            <button class="btn-chip sm" data-g-zoom-in="1">+</button>
            <button class="btn-chip sm" data-g-fit="1">⊡ Fit</button>
            <button class="btn-chip teal sm" data-g-play="1">▶ Playtest</button>
          </div>

          <div class="graph-viewport" id="graphViewport">
            <div class="graph-world" id="graphWorld">
              <svg class="graph-svg" id="graphSvg"></svg>
              ${nodesHtml}
            </div>
            <div class="graph-help-pill">Drag empty space to pan · Wheel to zoom · Drag node headers · Drag orange ● dot onto any node to connect</div>
          </div>
        </div>
        ${this._renderInspectorHtml()}
      </div>`;

    this._applyTransform();
    requestAnimationFrame(() => this._drawWires());
  }
}
