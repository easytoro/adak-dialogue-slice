/**
 * Island Game — 4-Primitive Conversation Engine (JS reference implementation)
 * 1:1 structural mirror of docs/conversation-system-design.md:
 *   1. Facts (flat string set + askable topic metadata)
 *   2. Standing & Patience (per-NPC disposition/status/burnedTopics + factionRep)
 *   3. Keyword Rules (Morrowind priority stack: NPC bespoke -> faction/role -> brush-off)
 *   4. Focused Exchanges (Fallout 2-6 beat back-and-forth mini-scenes)
 */

export class DialogueEngine {
  constructor(scenario) {
    this.scenario = scenario;
    this.reset();
  }

  reset() {
    this.state = {
      facts: new Set(this.scenario.initialFacts || []),
      factSources: { ...(this.scenario.initialFactSources || {}) },
      items: new Set(this.scenario.initialItems || []),
      flags: new Set(this.scenario.initialFlags || []),
      factionRep: { ...this.scenario.initialFactionRep },
      npc: {},
      scoutedActions: new Set(),
      newlyUnlockedTopics: new Set(),
    };

    for (const [id, npc] of Object.entries(this.scenario.npcs)) {
      this.state.npc[id] = {
        disposition: npc.baseDisposition,
        status: "Normal", // Normal | Guarded | Severed
        burnedTopics: new Set(),
        askedTopics: new Set(),
        memoryFlags: new Set(),
        patience: npc.basePatience,
        exhaustedOnce: false,
      };
    }

    this.session = {
      activeNpcId: null,
      mode: "IDLE", // IDLE | EXCHANGE | HUB | ENDED
      exchangeId: null,
      nodeId: null,
      mood: "neutral",
      transcript: [],
      lastTrace: null,
    };
  }

  getNpcDef(npcId) {
    return this.scenario.npcs[npcId];
  }

  getNpcState(npcId) {
    return this.state.npc[npcId];
  }

  getEffectiveStanding(npcId) {
    const def = this.getNpcDef(npcId);
    const st = this.getNpcState(npcId);
    const factionBonus = Math.round((this.state.factionRep[def.faction] || 0) * 0.5);
    return st.disposition + factionBonus;
  }

  getStandingLabel(npcId) {
    const st = this.getNpcState(npcId);
    if (st.status === "Severed") return { text: "Severed", cls: "severed" };
    const eff = this.getEffectiveStanding(npcId);
    if (eff <= -25) return { text: "Hostile", cls: "severed" };
    if (eff < 5) return { text: "Wary", cls: "wary" };
    if (eff < 25) return { text: "Neutral", cls: "" };
    return { text: "Trusted", cls: "trusted" };
  }

  /**
   * Evaluate a condition block against current world + NPC state.
   */
  evalCondition(cond, npcId) {
    if (!cond) return true;
    const ns = this.getNpcState(npcId);
    const def = this.getNpcDef(npcId);
    const eff = this.getEffectiveStanding(npcId);

    if (cond.status !== undefined && ns.status !== cond.status) return false;
    if (cond.notStatus !== undefined && ns.status === cond.notStatus) return false;
    if (cond.minDisp !== undefined && eff < cond.minDisp) return false;
    if (cond.maxDisp !== undefined && eff > cond.maxDisp) return false;
    if (cond.minRawDisp !== undefined && ns.disposition < cond.minRawDisp) return false;
    if (cond.minRep !== undefined) {
      const f = cond.repFaction || def.faction;
      if ((this.state.factionRep[f] || 0) < cond.minRep) return false;
    }
    if (cond.hasFact && !this.state.facts.has(cond.hasFact)) return false;
    if (cond.lacksFact && this.state.facts.has(cond.lacksFact)) return false;
    if (cond.hasItem && !this.state.items.has(cond.hasItem)) return false;
    if (cond.lacksItem && this.state.items.has(cond.lacksItem)) return false;
    if (cond.hasFlag && !this.hasAnyFlag(cond.hasFlag, npcId)) return false;
    if (cond.lacksFlag && this.hasAnyFlag(cond.lacksFlag, npcId)) return false;
    if (cond.topicBurned && !ns.burnedTopics.has(cond.topicBurned)) return false;
    if (cond.topicNotBurned && ns.burnedTopics.has(cond.topicNotBurned)) return false;
    return true;
  }

  hasAnyFlag(flagName, npcId) {
    if (this.state.flags.has(flagName)) return true;
    if (npcId && this.state.npc[npcId]?.memoryFlags.has(flagName)) return true;
    return false;
  }

  /**
   * Apply side-effects from a rule, node, or choice; returns system notice messages.
   */
  applyEffects(effects, npcId) {
    const notices = [];
    if (!effects) return notices;
    const ns = npcId ? this.getNpcState(npcId) : null;
    const def = npcId ? this.getNpcDef(npcId) : null;

    if (effects.disp && ns) {
      ns.disposition = Math.max(-100, Math.min(100, ns.disposition + effects.disp));
    }
    if (effects.rep) {
      for (const [fac, delta] of Object.entries(effects.rep)) {
        this.state.factionRep[fac] = Math.max(-100, Math.min(100, (this.state.factionRep[fac] || 0) + delta));
        notices.push({
          kind: delta > 0 ? "good" : "danger",
          text: `${this.scenario.factions[fac] || fac} standing ${delta > 0 ? "improved" : "dropped"}.`,
        });
      }
    }
    if (effects.patience && ns) {
      ns.patience = Math.max(0, Math.min(def.basePatience, ns.patience + effects.patience));
    }
    if (effects.addFact) {
      const list = Array.isArray(effects.addFact) ? effects.addFact : [effects.addFact];
      for (const f of list) {
        if (!this.state.facts.has(f)) {
          this.state.facts.add(f);
          this.state.factSources[f] = npcId ? `npc:${npcId}` : "explored";
          const meta = this.scenario.topics[f];
          if (meta && meta.askable) {
            this.state.newlyUnlockedTopics.add(f);
            notices.push({ kind: "info", text: `New lead logged: [${meta.label}]` });
          }
        }
      }
    }
    if (effects.addItem) {
      const list = Array.isArray(effects.addItem) ? effects.addItem : [effects.addItem];
      for (const it of list) {
        if (!this.state.items.has(it)) {
          this.state.items.add(it);
          const itemDef = this.scenario.items[it];
          notices.push({ kind: "good", text: `Picked up: ${itemDef ? itemDef.name : it}` });
        }
      }
    }
    if (effects.removeItem) {
      const list = Array.isArray(effects.removeItem) ? effects.removeItem : [effects.removeItem];
      for (const it of list) {
        if (this.state.items.delete(it)) {
          const itemDef = this.scenario.items[it];
          notices.push({ kind: "info", text: `Handed over: ${itemDef ? itemDef.name : it}` });
        }
      }
    }
    if (effects.setFlag) {
      const list = Array.isArray(effects.setFlag) ? effects.setFlag : [effects.setFlag];
      for (const fl of list) this.state.flags.add(fl);
    }
    if (effects.setNpcFlag && ns) {
      const list = Array.isArray(effects.setNpcFlag) ? effects.setNpcFlag : [effects.setNpcFlag];
      for (const fl of list) ns.memoryFlags.add(fl);
    }
    if (effects.burnTopic && ns) {
      const list = Array.isArray(effects.burnTopic) ? effects.burnTopic : [effects.burnTopic];
      for (const t of list) {
        if (!ns.burnedTopics.has(t)) {
          ns.burnedTopics.add(t);
          const lbl = this.scenario.topics[t]?.label || t;
          notices.push({ kind: "danger", text: `${def.name} shut down topic [${lbl}]. Pushing it again will sever ties.` });
        }
      }
    }
    if (effects.severNpc && ns) {
      ns.status = "Severed";
      ns.patience = 0;
      notices.push({ kind: "danger", text: `THREAD SEVERED — ${def.name} refuses to deal with you.` });
    }
    if (effects.note) {
      notices.push({ kind: effects.noteKind || "info", text: effects.note });
    }
    return notices;
  }

  /**
   * Scan NPC speech for inline [topic_id|Display Text] spans and auto-unlock askable leads.
   */
  unlockInlineKeywords(rawText, npcId) {
    const notices = [];
    const re = /\[([a-z0-9_]+)\|([^\]]+)\]/gi;
    let m;
    while ((m = re.exec(rawText)) !== null) {
      const topicId = m[1];
      if (!this.state.facts.has(topicId)) {
        this.state.facts.add(topicId);
        this.state.factSources[topicId] = `npc:${npcId}`;
        const meta = this.scenario.topics[topicId];
        if (meta && meta.askable) {
          this.state.newlyUnlockedTopics.add(topicId);
          notices.push({ kind: "info", text: `New lead noted: [${meta.label}]` });
        }
      }
    }
    return notices;
  }

  /**
   * Morrowind-style priority rule resolver:
   * Checks NPC bespoke rules + shared fallback rules, highest priority wins.
   */
  resolveRule(npcId, topicKey) {
    const def = this.getNpcDef(npcId);
    const candidates = [];

    for (const r of def.rules || []) {
      if (r.topic === topicKey && this.evalCondition(r.when, npcId)) {
        candidates.push({ rule: r, source: `npc:${npcId}` });
      }
    }
    for (const r of this.scenario.fallbackRules || []) {
      if ((r.topic === topicKey || r.topic === "*") &&
          (!r.faction || r.faction === def.faction) &&
          this.evalCondition(r.when, npcId)) {
        candidates.push({ rule: r, source: `fallback:${r.id || "generic"}` });
      }
    }

    candidates.sort((a, b) => (b.rule.priority || 0) - (a.rule.priority || 0));
    return candidates[0] || null;
  }

  startConversation(npcId) {
    const def = this.getNpcDef(npcId);
    const ns = this.getNpcState(npcId);
    if (ns.status !== "Severed") {
      ns.patience = def.basePatience;
    }

    this.session = {
      activeNpcId: npcId,
      mode: "HUB",
      exchangeId: null,
      nodeId: null,
      mood: ns.status === "Severed" ? "pissed" : "neutral",
      transcript: [],
      lastTrace: null,
    };

    const match = this.resolveRule(npcId, "GREETING");
    if (match) {
      this._executeRule(npcId, match);
    }
  }

  _executeRule(npcId, match) {
    const { rule, source } = match;
    const def = this.getNpcDef(npcId);
    this.session.lastTrace = {
      ruleId: rule.id || `${rule.topic}@p${rule.priority || 0}`,
      source,
      priority: rule.priority || 0,
    };

    if (rule.goto) {
      const notices = this.applyEffects(rule.effects, npcId);
      this._pushNotices(notices);
      this._enterExchange(npcId, rule.goto, "start");
      return;
    }

    const mood = rule.mood || "neutral";
    this.session.mood = mood;
    const notices = [
      ...this.applyEffects(rule.effects, npcId),
      ...this.unlockInlineKeywords(rule.text || "", npcId),
    ];

    this.session.transcript.push({
      kind: "npc",
      speaker: def.name,
      mood,
      text: rule.text,
    });
    this._pushNotices(notices);

    if (rule.action === "END") {
      this.session.mode = "ENDED";
      this.session.exchangeId = null;
      this.session.nodeId = null;
    } else {
      this._checkPatienceOrHub(npcId);
    }
  }

  _enterExchange(npcId, exchangeId, nodeId) {
    const def = this.getNpcDef(npcId);
    const ex = def.exchanges?.[exchangeId];
    const node = ex?.[nodeId];
    if (!node) {
      this.session.mode = "HUB";
      this.session.exchangeId = null;
      this.session.nodeId = null;
      return;
    }

    this.session.mode = "EXCHANGE";
    this.session.exchangeId = exchangeId;
    this.session.nodeId = nodeId;
    this.session.mood = node.mood || "neutral";

    const notices = [
      ...this.applyEffects(node.effects, npcId),
      ...this.unlockInlineKeywords(node.text || "", npcId),
    ];

    this.session.transcript.push({
      kind: "npc",
      speaker: def.name,
      mood: this.session.mood,
      text: node.text,
    });
    this._pushNotices(notices);

    // If the node has no valid choices, transition cleanly
    const choices = this.getVisibleChoices();
    if (choices.length === 0) {
      this.session.mode = node.endConversation ? "ENDED" : "HUB";
      this.session.exchangeId = null;
      this.session.nodeId = null;
    }
  }

  getVisibleChoices() {
    const npcId = this.session.activeNpcId;
    if (!npcId || this.session.mode !== "EXCHANGE") return [];
    const def = this.getNpcDef(npcId);
    const node = def.exchanges?.[this.session.exchangeId]?.[this.session.nodeId];
    if (!node || !node.choices) return [];
    return node.choices
      .map((c, idx) => ({ ...c, _idx: idx }))
      .filter((c) => this.evalCondition(c.when, npcId));
  }

  pickChoice(choiceIdx) {
    const npcId = this.session.activeNpcId;
    if (!npcId || this.session.mode !== "EXCHANGE") return;
    const def = this.getNpcDef(npcId);
    const node = def.exchanges?.[this.session.exchangeId]?.[this.session.nodeId];
    const choice = node?.choices?.[choiceIdx];
    if (!choice) return;

    this.session.transcript.push({
      kind: "player",
      text: choice.text,
    });

    const notices = this.applyEffects(choice.effects, npcId);
    this._pushNotices(notices);

    const ns = this.getNpcState(npcId);
    if (choice.next === "END") {
      this.session.mode = "ENDED";
      this.session.exchangeId = null;
      this.session.nodeId = null;
      return;
    }

    if (choice.next === "HUB") {
      this._checkPatienceOrHub(npcId);
      return;
    }

    // If patience ran out mid-exchange and next node isn't an explicit severance/exit node
    if (ns.patience <= 0 && ns.status !== "Severed" && !choice.ignorePatience) {
      this._triggerPatienceCutoff(npcId);
      return;
    }

    this._enterExchange(npcId, this.session.exchangeId, choice.next);
  }

  askTopic(topicId) {
    const npcId = this.session.activeNpcId;
    if (!npcId || this.session.mode !== "HUB") return;
    const ns = this.getNpcState(npcId);
    const meta = this.scenario.topics[topicId];

    this.state.newlyUnlockedTopics.delete(topicId);
    ns.askedTopics.add(topicId);

    this.session.transcript.push({
      kind: "player",
      text: meta?.askLine || `Tell me about ${meta?.label || topicId}.`,
    });

    const match = this.resolveRule(npcId, topicId);
    if (match) {
      this._executeRule(npcId, match);
    }
  }

  showItem(itemId) {
    const npcId = this.session.activeNpcId;
    if (!npcId || this.session.mode !== "HUB") return;
    if (!this.state.items.has(itemId)) return;

    const itemDef = this.scenario.items[itemId];
    this.session.transcript.push({
      kind: "player",
      text: `[Shows ${itemDef.name}] "Take a look at this."`,
    });

    const match = this.resolveRule(npcId, `ITEM:${itemId}`) || this.resolveRule(npcId, "ITEM:*");
    if (match) {
      this._executeRule(npcId, match);
    }
  }

  _checkPatienceOrHub(npcId) {
    const ns = this.getNpcState(npcId);
    if (ns.status === "Severed") {
      this.session.mode = "ENDED";
      this.session.exchangeId = null;
      this.session.nodeId = null;
      return;
    }
    if (ns.patience <= 0) {
      this._triggerPatienceCutoff(npcId);
      return;
    }
    this.session.mode = "HUB";
    this.session.exchangeId = null;
    this.session.nodeId = null;
  }

  _triggerPatienceCutoff(npcId) {
    const def = this.getNpcDef(npcId);
    const ns = this.getNpcState(npcId);
    this.session.mood = "pissed";
    if (ns.exhaustedOnce) {
      ns.status = "Severed";
      this.session.transcript.push({
        kind: "npc",
        speaker: def.name,
        mood: "pissed",
        text: def.severCutoffLine || "That's it. I'm done wasting breath on you. Get out.",
      });
      this._pushNotices([{ kind: "danger", text: `THREAD SEVERED — ${def.name} has had enough of you.` }]);
    } else {
      ns.exhaustedOnce = true;
      this.session.transcript.push({
        kind: "npc",
        speaker: def.name,
        mood: "pissed",
        text: def.patienceCutoffLine || "I'm done talking right now. Go cool off somewhere else.",
      });
      this._pushNotices([{ kind: "danger", text: `${def.name} ran out of patience and ended the conversation.` }]);
    }
    this.session.mode = "ENDED";
    this.session.exchangeId = null;
    this.session.nodeId = null;
  }

  runScoutAction(locationId, actionId) {
    const loc = this.scenario.locations[locationId];
    const act = loc?.actions?.find((a) => a.id === actionId);
    if (!act) return [];
    const key = `${locationId}:${actionId}`;
    if (this.state.scoutedActions.has(key)) return [];
    this.state.scoutedActions.add(key);
    return this.applyEffects(act.effects, null);
  }

  getAskableTopicsByCategory() {
    const groups = { People: [], Places: [], Leads: [] };
    for (const topicId of this.state.facts) {
      const meta = this.scenario.topics[topicId];
      if (!meta || !meta.askable) continue;
      const cat = groups[meta.category] ? meta.category : "Leads";
      groups[cat].push({ id: topicId, ...meta });
    }
    return groups;
  }

  _pushNotices(notices) {
    for (const n of notices) {
      this.session.transcript.push({ kind: "system", tone: n.kind, text: n.text });
    }
  }
}
