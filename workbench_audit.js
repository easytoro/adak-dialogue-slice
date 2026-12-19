/**
 * Real-time static integrity auditor & keyword unlock tracker for Adak Dialogue Workbench.
 */

export function collectInlineTopics(text) {
  const out = [];
  if (!text) return out;
  const re = /\[([a-z0-9_]+)\|([^\]]+)\]/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    out.push(m[1]);
  }
  return out;
}

export function getUnlockedTopicsFromEffects(effects) {
  if (!effects || !effects.addFact) return [];
  return Array.isArray(effects.addFact) ? effects.addFact : [effects.addFact];
}

export function auditScenario(scenario) {
  const errors = [];
  const warnings = [];
  const flagsSet = new Set(scenario.initialFlags || []);
  const flagsChecked = new Set();
  const topicUnlockSources = {}; // topicId -> [ "John / first_meeting.acorp_permit", ... ]

  const recordUnlock = (tid, where) => {
    if (!topicUnlockSources[tid]) topicUnlockSources[tid] = [];
    if (!topicUnlockSources[tid].includes(where)) topicUnlockSources[tid].push(where);
  };

  for (const f of scenario.initialFacts || []) {
    recordUnlock(f, "Initial Start");
  }

  for (const [locId, loc] of Object.entries(scenario.locations || {})) {
    for (const act of loc.actions || []) {
      for (const f of getUnlockedTopicsFromEffects(act.effects)) {
        recordUnlock(f, `Scout: ${loc.name}`);
      }
    }
  }

  const scanWhen = (when, where) => {
    if (!when) return;
    if (when.hasFlag) flagsChecked.add(when.hasFlag);
    if (when.lacksFlag) flagsChecked.add(when.lacksFlag);
    if (when.hasFact && !scenario.topics[when.hasFact]) {
      warnings.push(`${where}: condition checks unknown fact/topic '${when.hasFact}'`);
    }
    if (when.hasItem && !scenario.items[when.hasItem]) {
      errors.push(`${where}: condition checks unknown item '${when.hasItem}'`);
    }
  };

  const scanEffects = (eff, where) => {
    if (!eff) return;
    const setList = eff.setFlag ? (Array.isArray(eff.setFlag) ? eff.setFlag : [eff.setFlag]) : [];
    for (const fl of setList) flagsSet.add(fl);
    for (const f of getUnlockedTopicsFromEffects(eff)) {
      if (!scenario.topics[f]) {
        warnings.push(`${where}: unlocks unknown fact/topic '${f}'`);
      } else {
        recordUnlock(f, where);
      }
    }
  };

  // Per-NPC audit
  const npcCoverage = {};
  const askableTopicIds = Object.entries(scenario.topics || {})
    .filter(([, meta]) => meta.askable)
    .map(([id]) => id);

  for (const [npcId, npc] of Object.entries(scenario.npcs || {})) {
    const coveredTopics = new Set();

    for (const r of npc.rules || []) {
      const where = `${npc.name} rule '${r.id || r.topic}'`;
      scanWhen(r.when, where);
      scanEffects(r.effects, where);

      if (r.topic && !r.topic.startsWith("ITEM:") && r.topic !== "GREETING") {
        coveredTopics.add(r.topic);
      }
      if (r.goto) {
        if (!npc.exchanges?.[r.goto]?.start) {
          errors.push(`${where}: goto '${r.goto}' missing exchange or 'start' node`);
        }
      }
      if (r.text) {
        for (const tid of collectInlineTopics(r.text)) {
          if (!scenario.topics[tid]) {
            errors.push(`${where}: inline keyword [${tid}] not defined in topics`);
          } else {
            recordUnlock(tid, where);
          }
        }
      }
    }

    for (const [exId, ex] of Object.entries(npc.exchanges || {})) {
      if (!ex.start) {
        errors.push(`${npc.name} / ${exId}: missing 'start' entry node`);
      }

      // BFS reachability from 'start'
      const reachable = new Set();
      const queue = ex.start ? ["start"] : [];
      while (queue.length) {
        const nid = queue.shift();
        if (reachable.has(nid) || !ex[nid]) continue;
        reachable.add(nid);
        for (const ch of ex[nid].choices || []) {
          if (ch.next && ch.next !== "HUB" && ch.next !== "END" && ex[ch.next]) {
            queue.push(ch.next);
          }
        }
      }

      for (const [nid, node] of Object.entries(ex)) {
        const where = `${npc.name} / ${exId}.${nid}`;
        if (!reachable.has(nid)) {
          warnings.push(`${where}: unreachable orphan node (no path from 'start')`);
        }
        scanEffects(node.effects, where);
        for (const tid of collectInlineTopics(node.text)) {
          if (!scenario.topics[tid]) {
            errors.push(`${where}: inline keyword [${tid}] not defined in topics`);
          } else {
            recordUnlock(tid, where);
          }
        }
        for (const ch of node.choices || []) {
          scanWhen(ch.when, `${where} choice "${ch.text?.slice(0, 24)}"`);
          scanEffects(ch.effects, `${where} choice "${ch.text?.slice(0, 24)}"`);
          if (ch.next && ch.next !== "HUB" && ch.next !== "END" && !ex[ch.next]) {
            errors.push(`${where}: choice jumps to missing node '${ch.next}'`);
          }
        }
      }
    }

    npcCoverage[npcId] = {
      written: askableTopicIds.filter((t) => coveredTopics.has(t)).length,
      total: askableTopicIds.length,
    };
  }

  for (const fl of flagsChecked) {
    if (!flagsSet.has(fl)) {
      warnings.push(`Flag '${fl}' is checked in a condition, but nothing sets it yet.`);
    }
  }

  // Flag askable topics that nothing ever unlocks
  for (const tid of askableTopicIds) {
    if (!topicUnlockSources[tid] || topicUnlockSources[tid].length === 0) {
      warnings.push(`Topic [${scenario.topics[tid].label}] (${tid}) is never unlocked by any node, choice, or scout location.`);
    }
  }

  return { errors, warnings, npcCoverage, topicUnlockSources };
}
