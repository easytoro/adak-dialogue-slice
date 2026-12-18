/**
 * Island Game — Adak Vertical Slice Scenario Data ("Three Weeks Till the Barge")
 * 3 authored NPCs + 3 scoutable Adak locations + Morrowind keyword stack + Fallout focused exchanges
 */

export const ADAK_SCENARIO = {
  factions: {
    aleut_corp: "Aleut Corp",
    contractors: "Ex-Navy / Mechanics",
    drifters: "Harbor Drifters",
  },

  initialFactionRep: {
    aleut_corp: 0,
    contractors: 0,
    drifters: 0,
  },

  initialFacts: ["shipwreck", "kuluk_bay", "aleut_corp"],
  initialFactSources: {
    shipwreck: "self",
    kuluk_bay: "explored",
    aleut_corp: "self",
  },
  initialItems: [],
  initialFlags: [],

  // Askable keywords + observational facts
  topics: {
    // --- PEOPLE ---
    harlan_voss: {
      label: "Harlan Voss",
      category: "People",
      askable: true,
      askLine: "What's the deal with Harlan Voss?",
    },
    ray_doyle: {
      label: "Ray Doyle",
      category: "People",
      askable: true,
      askLine: "You know a mechanic named Ray Doyle?",
    },
    maren_lind: {
      label: "Maren Lind",
      category: "People",
      askable: true,
      askLine: "Who's Maren Lind?",
    },

    // --- PLACES ---
    kuluk_bay: {
      label: "Kuluk Bay",
      category: "Places",
      askable: true,
      askLine: "What's still running down at Kuluk Bay?",
    },
    adak_exchange: {
      label: "Adak Exchange",
      category: "Places",
      askable: true,
      askLine: "What's the situation at the Exchange?",
    },
    bering_theater: {
      label: "Bering Theater",
      category: "Places",
      askable: true,
      askLine: "Anything left over at the Bering Theater?",
    },
    atct_tower: {
      label: "ATCT Tower",
      category: "Places",
      askable: true,
      askLine: "What happened to the airfield control tower?",
    },
    north_fence: {
      label: "North Fence",
      category: "Places",
      askable: true,
      askLine: "What's behind the North Fence?",
    },

    // --- LEADS ---
    shipwreck: {
      label: "The Barge / Way Off",
      category: "Leads",
      askable: true,
      askLine: "When's the next boat off this island?",
    },
    aleut_corp: {
      label: "Aleut Corp",
      category: "Leads",
      askable: true,
      askLine: "How much of this island does Aleut Corp actually run?",
    },
    work_offer: {
      label: "Work / Pull Weight",
      category: "Leads",
      askable: true,
      askLine: "You mentioned needing hands. What needs doing?",
    },
    manifest_14: {
      label: "Manifest 14",
      category: "Leads",
      askable: true,
      askLine: "What can you tell me about Manifest 14?",
    },

    // --- NON-ASKABLE OBSERVATIONS / PROVENANCE FACTS ---
    doyle_leaked_manifest: { label: "Doyle leaked Manifest 14", askable: false },
    saw_dock_crates: { label: "Inspected flooded dock shed", askable: false },
    saw_stripped_radio: { label: "Saw stripped VHF rack at ATCT", askable: false },
    harlan_admitted_manifest: { label: "Harlan admitted off-book freight", askable: false },
    maren_crabber_berth: { label: "Secured berth on Maren's crabber", askable: false },
    harlan_barge_berth: { label: "Secured berth on Aleut Corp barge", askable: false },
  },

  items: {
    manifest_14_carbon: {
      name: "Manifest 14 Carbon Copy",
      desc: "Water-stained pink freight sheet from the flooded dock shed. Signed 'H. Voss' — lists 14 Navy telemetry crates marked for private salvage.",
    },
    transceiver_tag: {
      name: "Stripped Transceiver Tag",
      desc: "Aluminum VHF board serial plate pulled loose at the ATCT tower. Initials 'M.L.' scratched on the back.",
    },
    navy_rations: {
      name: "Cold-Weather Ration Pack",
      desc: "Unopened 1991 USGI Meal, Cold Weather (Beef Stew + freeze-dried coffee). Good bargaining chip out here.",
    },
    doyle_signoff: {
      name: "Generator Sign-Off Slip",
      desc: "Grease-smudged inspection tag signed by Ray Doyle clearing Motor Pool Gen #2.",
    },
  },

  locations: {
    dock_shed: {
      id: "dock_shed",
      name: "Flooded Dock Shed",
      subtitle: "Kuluk Bay — Pier 3",
      desc: "Salt water pools three inches deep over cracked concrete. A rusted steel filing cabinet leans against the north wall, its bottom drawer pried half-open. Outside, chained gates mark the start of the North Fence.",
      actions: [
        {
          id: "search_cabinet",
          label: "Check the pried filing cabinet",
          doneLabel: "Already searched the filing cabinet.",
          result: "Tucked behind a stack of soaked tide charts you find a pink carbon-copy freight sheet: 'MANIFEST 14 — NORTH FENCE TELEMETRY LOT — CLEAR BEFORE AUDIT.' Harlan Voss's signature is scrawled at the bottom.",
          effects: {
            addFact: ["saw_dock_crates", "north_fence", "manifest_14"],
            addItem: "manifest_14_carbon",
          },
        },
      ],
    },
    atct_tower: {
      id: "atct_tower",
      name: "ATCT Control Tower",
      subtitle: "Adak Airfield — Cab Level",
      desc: "Wind whistles through a blown pane in the sloped green glass. The main VHF radio console has been cleanly unscrewed and gutted — not smashed by scavengers, stripped with a hex driver by someone who knew exactly which board to take.",
      actions: [
        {
          id: "inspect_radio",
          label: "Inspect the stripped VHF radio rack",
          doneLabel: "Already inspected the VHF rack.",
          result: "A bent aluminum serial tag is wedged under the chassis rail. Someone scratched 'M.L.' into the painted backing with a pocketknife.",
          effects: {
            addFact: ["saw_stripped_radio", "atct_tower"],
            addItem: "transceiver_tag",
          },
        },
      ],
    },
    exchange_alley: {
      id: "exchange_alley",
      name: "Exchange Loading Alley",
      subtitle: "Rear of Adak Exchange / Near Bering Theater",
      desc: "Fog rolls down the back service lane between the boarded-up Bering Theater marquee and the Exchange receiving bay. A split plywood surplus crate sits under a dripping awning.",
      actions: [
        {
          id: "grab_rations",
          label: "Dig through the split surplus crate",
          doneLabel: "Already cleared the surplus crate.",
          result: "Most of the cans are rusted through, except one vacuum-sealed 1991 Cold-Weather Ration Pack with the coffee packet intact. Half the guys on this island would kill for real coffee.",
          effects: {
            addFact: ["bering_theater", "adak_exchange"],
            addItem: "navy_rations",
          },
        },
      ],
    },
  },

  // =========================================================================
  // SHARED FALLBACK RULES (Morrowind lowest-priority safety net)
  // =========================================================================
  fallbackRules: [
    {
      id: "fallback_item_generic",
      topic: "ITEM:*",
      priority: 1,
      mood: "neutral",
      text: "Not sure what you want me to do with that. Put it away.",
      action: "HUB",
    },
    {
      id: "fallback_topic_aleut",
      topic: "*",
      faction: "aleut_corp",
      priority: 2,
      mood: "tired",
      text: "Doesn't concern me. Stick to what's on the sheet.",
      action: "HUB",
    },
    {
      id: "fallback_topic_contractors",
      topic: "*",
      faction: "contractors",
      priority: 2,
      mood: "neutral",
      text: "Hell if I know. Ask somebody who gets paid to care.",
      action: "HUB",
    },
    {
      id: "fallback_topic_drifters",
      topic: "*",
      faction: "drifters",
      priority: 2,
      mood: "neutral",
      text: "No idea. Try asking around the docks.",
      action: "HUB",
    },
  ],

  // =========================================================================
  // AUTHORED NPCs
  // =========================================================================
  npcs: {
    // -----------------------------------------------------------------------
    // 1. HARLAN VOSS — Aleut Corp Site Coordinator
    // -----------------------------------------------------------------------
    harlan_voss: {
      id: "harlan_voss",
      name: "Harlan Voss",
      role: "Aleut Corp Site Coordinator",
      location: "Adak Exchange — Admin Office",
      faction: "aleut_corp",
      baseDisposition: -10,
      basePatience: 3,
      portraits: {
        neutral: "portraits/harlan_neutral.jpg",
        guarded: "portraits/harlan_guarded.jpg",
        pissed: "portraits/harlan_pissed.jpg",
        tired: "portraits/harlan_tired.jpg",
        warm: "portraits/harlan_tired.jpg",
        amused: "portraits/harlan_neutral.jpg",
      },
      patienceCutoffLine: "I've got three weeks of freight manifests to reconcile and you're wasting my air. Get out and come back when you've got something useful to say.",
      severCutoffLine: "That's it. You're done here. Don't set foot in this office again, and don't expect a berth on my barge.",

      rules: [
        // --- GREETINGS ---
        {
          id: "voss_greet_severed",
          topic: "GREETING",
          priority: 100,
          when: { status: "Severed" },
          mood: "pissed",
          text: "I told you we're done. Get the fuck out of my office before I have someone walk you back to the surf.",
          action: "END",
        },
        {
          id: "voss_greet_first",
          topic: "GREETING",
          priority: 80,
          when: { lacksFlag: "met_harlan" },
          goto: "first_meeting",
        },
        {
          id: "voss_greet_barge_secured",
          topic: "GREETING",
          priority: 60,
          when: { hasFact: "harlan_barge_berth" },
          mood: "tired",
          text: "Your name's on the barge roster. Keep your head down till she docks and we'll stay square.",
          action: "HUB",
        },
        {
          id: "voss_greet_trusted",
          topic: "GREETING",
          priority: 40,
          when: { minDisp: 15 },
          mood: "neutral",
          text: "You again. Make it quick — I've got inventory sheets up to my neck.",
          action: "HUB",
        },
        {
          id: "voss_greet_wary",
          topic: "GREETING",
          priority: 10,
          mood: "guarded",
          text: "What do you want? I don't have all afternoon.",
          action: "HUB",
        },

        // --- NORMAL KEYWORDS ---
        {
          id: "voss_kuluk_bay",
          topic: "kuluk_bay",
          priority: 20,
          mood: "tired",
          text: "Pier Three's half underwater and the fuel line's shot. Stay out of the dock sheds unless I tell you otherwise — insurance doesn't cover strays.",
          action: "HUB",
        },
        {
          id: "voss_adak_exchange",
          topic: "adak_exchange",
          priority: 20,
          mood: "neutral",
          text: "Navy handed us the keys and left ten thousand square feet of empty shelving. I'm using the front admin office until the transfer clears.",
          action: "HUB",
        },
        {
          id: "voss_bering_theater",
          topic: "bering_theater",
          priority: 20,
          mood: "tired",
          text: "Shut down years ago. Roof leaks, rats in the seats. Some drifter girl — [maren_lind|Maren Lind] — squats near the alley behind it. Don't let her talk you into anything stupid.",
          action: "HUB",
        },
        {
          id: "voss_aleut_corp",
          topic: "aleut_corp",
          priority: 20,
          mood: "guarded",
          text: "We own the land transfer, the docks, and every roof still standing on this rock. That means until the barge gets here, my signature is the only thing between you and sleeping in wet grass.",
          action: "HUB",
        },
        {
          id: "voss_shipwreck",
          topic: "shipwreck",
          priority: 25,
          when: { hasFact: "harlan_barge_berth" },
          mood: "neutral",
          text: "Barge hits Pier Three in nineteen days. You've got your berth. Don't screw it up.",
          action: "HUB",
        },
        {
          id: "voss_shipwreck_default",
          topic: "shipwreck",
          priority: 20,
          mood: "tired",
          text: "Supply barge out of Dutch Harbor isn't due for three weeks. Nobody gets a seat without pulling [work_offer|work] first.",
          action: "HUB",
        },
        {
          id: "voss_ray_doyle_ratted",
          topic: "ray_doyle",
          priority: 40,
          when: { hasFlag: "harlan_knows_doyle_talked" },
          mood: "pissed",
          text: "Doyle's mouth just cost him his winter contract. Thanks for saving me the trouble of figuring out where the leak was.",
          action: "HUB",
        },
        {
          id: "voss_ray_doyle",
          topic: "ray_doyle",
          priority: 20,
          mood: "tired",
          text: "Old Navy holdover down at the motor pool. Knows diesels, hates taking orders from anyone without a stripe on their sleeve. Won't sign off on Gen Two just to spite me.",
          action: "HUB",
        },
        {
          id: "voss_maren_lind",
          topic: "maren_lind",
          priority: 20,
          mood: "guarded",
          text: "Former contractor who missed the last flight out — or chose to. Hangs around the [bering_theater|Bering Theater] with a soldering iron. If my [atct_tower|tower] radio's missing parts, ten bucks says she's got 'em.",
          action: "HUB",
        },
        {
          id: "voss_atct_tower_saw",
          topic: "atct_tower",
          priority: 40,
          when: { hasFact: "saw_stripped_radio" },
          goto: "voss_tower_report",
        },
        {
          id: "voss_atct_tower",
          topic: "atct_tower",
          priority: 20,
          mood: "tired",
          text: "Tower beacon went dead Tuesday. I haven't had a body free to hike up the airfield road and check whether it's a blown fuse or theft.",
          action: "HUB",
        },
        {
          id: "voss_work_done",
          topic: "work_offer",
          priority: 40,
          when: { hasFact: "harlan_barge_berth" },
          mood: "neutral",
          text: "You already earned your ticket. Rest of it's above your pay grade.",
          action: "HUB",
        },
        {
          id: "voss_work_offer",
          topic: "work_offer",
          priority: 25,
          goto: "work_briefing",
        },

        // --- SENSITIVE / TABOO KEYWORDS ---
        {
          id: "voss_north_fence_burned",
          topic: "north_fence",
          priority: 85,
          when: { topicBurned: "north_fence" },
          mood: "pissed",
          effects: { severNpc: true, setFlag: "word_spread_aleut_suspicious" },
          text: "I warned you once about the North Fence. Pack your wet rags and get the hell off my floor.",
          action: "END",
        },
        {
          id: "voss_north_fence",
          topic: "north_fence",
          priority: 35,
          mood: "guarded",
          effects: { disp: -8, patience: -1, burnTopic: "north_fence" },
          text: "Off-limits Navy remediation zone. Unexploded ordnance and asbestos. You stay south of the chain-link, understand? Don't ask me about it again.",
          action: "HUB",
        },

        // MANIFEST 14 — The centerpiece taboo keyword!
        {
          id: "voss_manifest_burned_sever",
          topic: "manifest_14",
          priority: 95,
          when: { topicBurned: "manifest_14" },
          mood: "pissed",
          effects: { severNpc: true, setFlag: "word_spread_aleut_suspicious" },
          text: "I told you to drop Manifest Fourteen. We're done. Don't come back in here, and don't expect a berth on that barge.",
          action: "END",
        },
        {
          id: "voss_manifest_already_admitted",
          topic: "manifest_14",
          priority: 80,
          when: { hasFact: "harlan_admitted_manifest" },
          mood: "tired",
          text: "We already settled it. Keep your mouth shut until the barge clears the harbor and you get your ride home.",
          action: "HUB",
        },
        {
          id: "voss_manifest_trusted",
          topic: "manifest_14",
          priority: 65,
          when: { minDisp: 20 },
          goto: "trusted_manifest",
        },
        {
          id: "voss_manifest_interrogate",
          topic: "manifest_14",
          priority: 50,
          goto: "interrogate_manifest",
        },

        // --- SHOW ITEM RULES ---
        {
          id: "voss_item_manifest",
          topic: "ITEM:manifest_14_carbon",
          priority: 70,
          goto: "cornered_by_proof",
        },
        {
          id: "voss_item_signoff",
          topic: "ITEM:doyle_signoff",
          priority: 60,
          mood: "neutral",
          effects: {
            removeItem: "doyle_signoff",
            disp: 22,
            rep: { aleut_corp: 15 },
            addFact: "harlan_barge_berth",
            note: "Harlan logged your name on the supply barge manifest.",
            noteKind: "good",
          },
          text: "Well I'll be damned. You actually got that stubborn bastard to sign it. Alright — you pulled your weight. I'm putting you down for a bunk in barracks B and a berth on the barge.",
          action: "HUB",
        },
        {
          id: "voss_item_tag",
          topic: "ITEM:transceiver_tag",
          priority: 60,
          goto: "voss_tag_handed",
        },
        {
          id: "voss_item_rations",
          topic: "ITEM:navy_rations",
          priority: 40,
          mood: "tired",
          text: "Keep it. I've eaten enough freeze-dried beef stew this winter to last two lifetimes. [ray_doyle|Doyle] down at the garage'll trade his teeth for the coffee packet, though.",
          action: "HUB",
        },
      ],

      exchanges: {
        first_meeting: {
          start: {
            mood: "guarded",
            effects: { setFlag: "met_harlan" },
            text: "Who the fuck are you? Nobody radioed a boat coming into [kuluk_bay|Kuluk Bay].",
            choices: [
              {
                text: "Fishing charter broke up off the south point. I swam in. You running this place?",
                effects: { disp: 6 },
                next: "pragmatic",
              },
              {
                text: "Relax, pal. Real warm welcome for a guy who nearly drowned.",
                effects: { disp: -10, patience: -1 },
                next: "hostile_check",
              },
              {
                text: "Just a civilian looking for dry clothes and a way off this rock.",
                effects: { disp: 2 },
                next: "pragmatic",
              },
            ],
          },
          hostile_check: {
            mood: "pissed",
            text: "Don't 'pal' me. This is private [aleut_corp|Aleut Corp] property, not a Red Cross shelter. Tell me how you got past the surf or get off my floor.",
            choices: [
              {
                text: "Easy. Charter went down off the point. I'm just trying to stay warm and catch the next boat out.",
                next: "pragmatic",
              },
              {
                text: "Forget it. Keep your rotting island.",
                effects: { disp: -15 },
                next: "END",
              },
            ],
          },
          pragmatic: {
            mood: "tired",
            text: "Great. Just what I needed. Supply barge isn't due for three weeks, and I don't feed strays. You want a dry bunk and a ticket out, you pull [work_offer|work] around the [adak_exchange|Exchange] or the docks.",
            choices: [
              {
                text: "Fair enough. What needs doing?",
                effects: { disp: 5, addFact: "work_offer" },
                next: "work_prompt",
              },
              {
                text: "Got a few questions first before I sign up for anything.",
                effects: { addFact: "work_offer" },
                next: "HUB",
              },
            ],
          },
          work_prompt: {
            mood: "neutral",
            text: "Two headaches. First: [ray_doyle|Ray Doyle] down at the motor pool won't sign off on Generator Two because he's mad at corporate. Second: the [atct_tower|ATCT Tower] beacon went dead Tuesday. Solve either one and I'll put your name on the barge list.",
            choices: [
              {
                text: "I'll check them out.",
                effects: { disp: 3 },
                next: "HUB",
              },
            ],
          },
        },

        work_briefing: {
          start: {
            mood: "neutral",
            text: "Same two jobs. Get [ray_doyle|Doyle] to hand over his Generator Two sign-off slip, or hike up to the [atct_tower|ATCT Tower] and tell me why the VHF beacon died. Bring me proof, not guesses.",
            choices: [
              {
                text: "I've already been up to the tower. Someone gutted the VHF rack with a hex driver.",
                tag: "Observation",
                when: { hasFact: "saw_stripped_radio" },
                next: "tower_followup",
              },
              {
                text: "Got it. I'll look into both.",
                next: "HUB",
              },
            ],
          },
          tower_followup: {
            mood: "guarded",
            effects: { disp: 10, rep: { aleut_corp: 8 } },
            text: "Gutted cleanly? That's not vandals. That's [maren_lind|Maren Lind] over by the [bering_theater|Bering Theater]. If you found anything up there with her name on it, show me.",
            choices: [
              {
                text: "I'll keep my eyes open.",
                next: "HUB",
              },
            ],
          },
        },

        voss_tower_report: {
          start: {
            mood: "guarded",
            text: "You hiked up to the tower? What's left of the beacon?",
            choices: [
              {
                text: "Someone unscrewed the VHF board cleanly. Definitely not weather damage.",
                effects: { disp: 10, rep: { aleut_corp: 8 } },
                next: "suspect_maren",
              },
              {
                text: "Looks rusted out to me. Probably just salt air.",
                next: "cover_for_maren",
              },
            ],
          },
          suspect_maren: {
            mood: "pissed",
            text: "Goddammit. That's [maren_lind|Maren Lind]. Only person on Adak who knows her way around Navy VHF boards. Bring me proof it was her and you've got your barge berth.",
            choices: [
              { text: "Understood.", next: "HUB" },
            ],
          },
          cover_for_maren: {
            mood: "tired",
            text: "Figures. Whole island's dissolving into rust. Still need [ray_doyle|Doyle]'s generator sign-off if you want that berth.",
            choices: [
              { text: "I'll talk to Doyle.", next: "HUB" },
            ],
          },
        },

        voss_tag_handed: {
          start: {
            mood: "guarded",
            text: "'M.L.' scratched right into the backing. Jesus — Maren really is tapping my dock frequency. You want to hand that over for your barge ticket, or are you trying to leverage me?",
            choices: [
              {
                text: "Take the tag. Put my name on the barge list and we're square.",
                effects: {
                  removeItem: "transceiver_tag",
                  disp: 20,
                  rep: { aleut_corp: 15 },
                  addFact: "harlan_barge_berth",
                  setFlag: "voss_knows_maren_stole_radio",
                  note: "Harlan secured your barge berth — and now has proof against Maren Lind.",
                  noteKind: "good",
                },
                next: "deal_closed",
              },
              {
                text: "Hold on. Why does a harbor tech care about your dock frequency?",
                effects: { disp: -8, patience: -1 },
                next: "deflect_freq",
              },
              {
                text: "Changed my mind. I'm hanging onto it for now.",
                effects: { disp: -5 },
                next: "HUB",
              },
            ],
          },
          deal_closed: {
            mood: "neutral",
            text: "Smart move. You're on the roster. Stay out of Maren's way — she won't be thrilled when I pull her harbor pass.",
            choices: [{ text: "Fair enough.", next: "HUB" }],
          },
          deflect_freq: {
            mood: "pissed",
            text: "Because people on this rock can't mind their own business. Hand over the tag or get back to work.",
            choices: [{ text: "I'll think about it.", next: "HUB" }],
          },
        },

        // --- TABOO INTERROGATION: MANIFEST 14 ---
        interrogate_manifest: {
          start: {
            mood: "pissed",
            effects: { disp: -15, patience: -2 },
            text: "Hold on. Where the fuck did you hear 'Manifest Fourteen'? You been poking around the [north_fence|North Fence]?",
            choices: [
              {
                text: "Saw a torn crate stencil washed up near the seawall. Didn't mean anything by it — forget I asked.",
                effects: { burnTopic: "manifest_14" },
                ignorePatience: true,
                next: "warn_off",
              },
              {
                text: "Ray Doyle over at the garage mentioned it. Told me you'd know what was on it.",
                tag: "Rat Out Source",
                when: { hasFact: "doyle_leaked_manifest" },
                effects: {
                  disp: 10,
                  patience: 1,
                  setFlag: "harlan_knows_doyle_talked",
                  burnTopic: "manifest_14",
                  note: "You burned Ray Doyle to save yourself with Voss.",
                  noteKind: "danger",
                },
                ignorePatience: true,
                next: "rat_out_doyle",
              },
              {
                text: "Found the pink carbon copy in the flooded dock shed. It's got your signature at the bottom.",
                tag: "Physical Proof",
                when: { hasItem: "manifest_14_carbon" },
                ignorePatience: true,
                next: "cornered",
              },
              {
                text: "None of your business where I heard it. What's Aleut Corp shipping off-book?",
                effects: {
                  disp: -40,
                  severNpc: true,
                  setFlag: "word_spread_aleut_suspicious",
                },
                ignorePatience: true,
                next: "severed_out",
              },
            ],
          },
          warn_off: {
            mood: "guarded",
            text: "Yeah, well, leave washed-up stencils alone. Bring Manifest Fourteen up again and you're sleeping in the tundra. Now what else do you want?",
            choices: [{ text: "Got it. Dropping it.", next: "HUB" }],
          },
          rat_out_doyle: {
            mood: "guarded",
            text: "Doyle. Of course that bitter son of a bitch couldn't keep his mouth shut. Alright — I'll overlook you asking, once. Stay off the docks and don't mention that number again.",
            choices: [{ text: "Won't come up again.", next: "HUB" }],
          },
          cornered: {
            mood: "tired",
            effects: { addFact: "harlan_admitted_manifest" },
            text: "...Shit. Close the door. Look — Navy left fourteen crates of cold-war telemetry hardware rotting behind the North Fence. If the federal audit team logs 'em, they sit in customs limbo for ten years while this town starves. We're salvaging them quietly to keep the lights on.",
            choices: [
              {
                text: "I don't care about your salvage. Put me on the barge and I never saw this sheet.",
                effects: {
                  removeItem: "manifest_14_carbon",
                  disp: 5,
                  addFact: "harlan_barge_berth",
                  note: "Leveraged Manifest 14 for a guaranteed berth on the supply barge.",
                  noteKind: "good",
                },
                next: "blackmail_deal",
              },
              {
                text: "Good to know. I'm keeping the carbon copy as insurance.",
                effects: { disp: -15, setFlag: "word_spread_aleut_suspicious" },
                next: "tense_standoff",
              },
            ],
          },
          blackmail_deal: {
            mood: "guarded",
            text: "Smartest thing you've said since you washed up. Give me the sheet. Your name goes on the roster tonight. Don't make me regret it.",
            choices: [{ text: "Deal.", next: "HUB" }],
          },
          tense_standoff: {
            mood: "pissed",
            text: "Careful playing hardball on an island with one boat, friend. Take your paper and get out of my sight.",
            choices: [{ text: "[Leave]", next: "END" }],
          },
          severed_out: {
            mood: "pissed",
            text: "Get the fuck out of my office. Right now. Word's going out to the docks — nobody lifts a finger for you on this island.",
            choices: [{ text: "[Leave]", next: "END" }],
          },
        },

        cornered_by_proof: {
          start: {
            mood: "pissed",
            text: "Where the hell did you pull that pink sheet from? Pier Three's supposed to be locked.",
            choices: [
              {
                text: "Drawer was pried open. Fourteen crates of Navy telemetry with your name on it — want to explain?",
                effects: { addFact: "harlan_admitted_manifest" },
                next: "confess",
              },
              {
                text: "Just returning company property. Put me on the barge and we forget I found it.",
                effects: {
                  removeItem: "manifest_14_carbon",
                  disp: 8,
                  addFact: "harlan_barge_berth",
                  addFact: "harlan_admitted_manifest",
                  note: "Returned Manifest 14 quietly in exchange for a barge berth.",
                  noteKind: "good",
                },
                next: "quiet_return",
              },
            ],
          },
          confess: {
            mood: "tired",
            text: "Lower your voice. Navy abandoned those crates behind the [north_fence|North Fence] — millions in surplus telemetry rotting in the salt air. Aleut Corp gets zero maintenance funding unless we move that lot before the audit. You gonna blow the whistle, or do you want off this rock?",
            choices: [
              {
                text: "I want off the rock. Trade you the sheet for a berth.",
                effects: {
                  removeItem: "manifest_14_carbon",
                  disp: 5,
                  addFact: "harlan_barge_berth",
                  note: "Secured your supply barge berth.",
                  noteKind: "good",
                },
                next: "quiet_return",
              },
              {
                text: "I'm holding onto this until I hear the other side of the story.",
                effects: { disp: -15 },
                next: "HUB",
              },
            ],
          },
          quiet_return: {
            mood: "neutral",
            text: "Good. You've got more sense than most people who end up out here. Your berth is locked in.",
            choices: [{ text: "We're square.", next: "HUB" }],
          },
        },

        trusted_manifest: {
          start: {
            mood: "tired",
            effects: { addFact: "harlan_admitted_manifest" },
            text: "Alright — you've proved you're not a liability, so I'll give it to you straight. Manifest Fourteen is fourteen crates of surplus Navy telemetry behind the [north_fence|North Fence]. Off-book salvage to fund winter fuel before the feds freeze the transfer. Keep it under your hat.",
            choices: [
              {
                text: "Appreciate the straight answer. Won't leave this room.",
                effects: { disp: 8, rep: { aleut_corp: 5 } },
                next: "HUB",
              },
              {
                text: "Sounds like Maren Lind's trying to tap that exact shipment.",
                when: { hasFact: "saw_stripped_radio" },
                effects: { disp: 10 },
                next: "maren_warning",
              },
            ],
          },
          maren_warning: {
            mood: "guarded",
            text: "If she is, she's playing with federal wiretap charges. Thanks for the heads-up.",
            choices: [{ text: "Just watching my back.", next: "HUB" }],
          },
        },
      },
    },

    // -----------------------------------------------------------------------
    // 2. RAY DOYLE — Ex-Navy Generator Mechanic
    // -----------------------------------------------------------------------
    ray_doyle: {
      id: "ray_doyle",
      name: "Ray Doyle",
      role: "Ex-Navy Generator Mechanic",
      location: "Motor Pool Garage",
      faction: "contractors",
      baseDisposition: -5,
      basePatience: 3,
      portraits: {
        neutral: "portraits/doyle_neutral.jpg",
        guarded: "portraits/doyle_guarded.jpg",
        pissed: "portraits/doyle_pissed.jpg",
        amused: "portraits/doyle_amused.jpg",
        tired: "portraits/doyle_neutral.jpg",
        warm: "portraits/doyle_amused.jpg",
      },
      patienceCutoffLine: "Got a three-cylinder diesel half-torn apart here, kid. Beat it before I lose my temper.",
      severCutoffLine: "Get the hell out of my garage. Next time you poke your head in here I'm throwing a three-quarter wrench at it.",

      rules: [
        // --- GREETINGS ---
        {
          id: "doyle_greet_severed",
          topic: "GREETING",
          priority: 100,
          when: { status: "Severed" },
          mood: "pissed",
          text: "Out. Now. I don't talk to rats or suits.",
          action: "END",
        },
        {
          id: "doyle_greet_betrayed",
          topic: "GREETING",
          priority: 95,
          when: { hasFlag: "harlan_knows_doyle_talked", lacksFlag: "doyle_confronted_rat" },
          goto: "doyle_betrayed",
        },
        {
          id: "doyle_greet_first",
          topic: "GREETING",
          priority: 80,
          when: { lacksFlag: "met_doyle" },
          goto: "first_meeting",
        },
        {
          id: "doyle_greet_voss_suspicious",
          topic: "GREETING",
          priority: 60,
          when: { hasFlag: "word_spread_aleut_suspicious", lacksFlag: "doyle_laughed_at_voss" },
          mood: "amused",
          effects: { disp: 12, setFlag: "doyle_laughed_at_voss" },
          text: "Ha! Already heard you pissed off [harlan_voss|Harlan Voss]. You might not be completely useless after all. What's on your mind?",
          action: "HUB",
        },
        {
          id: "doyle_greet_warm",
          topic: "GREETING",
          priority: 30,
          when: { minDisp: 12 },
          mood: "amused",
          text: "Hey. Still dry? Pull up a milk crate.",
          action: "HUB",
        },
        {
          id: "doyle_greet_default",
          topic: "GREETING",
          priority: 10,
          mood: "neutral",
          text: "Yeah? Make it quick, gaskets aren't gonna scrape themselves.",
          action: "HUB",
        },

        // --- KEYWORDS ---
        {
          id: "doyle_harlan_voss",
          topic: "harlan_voss",
          priority: 25,
          mood: "pissed",
          text: "Clipboard suit from Anchorage. Cuts my parts order in half, then cries when the backup diesel coughs oil. Guy's running a quiet side hustle down at [kuluk_bay|Kuluk Bay] while telling us there's no budget.",
          action: "HUB",
        },
        {
          id: "doyle_aleut_corp_trusted",
          topic: "aleut_corp",
          priority: 45,
          when: { minDisp: 10 },
          goto: "leak_manifest",
        },
        {
          id: "doyle_aleut_corp_wary",
          topic: "aleut_corp",
          priority: 20,
          mood: "guarded",
          text: "They sign the checks now that the Navy pulled stakes. That's all I'm saying until I know whose side you're standing on.",
          action: "HUB",
        },
        {
          id: "doyle_kuluk_bay_trusted",
          topic: "kuluk_bay",
          priority: 45,
          when: { minDisp: 10, lacksFact: "doyle_leaked_manifest" },
          goto: "leak_manifest",
        },
        {
          id: "doyle_kuluk_bay",
          topic: "kuluk_bay",
          priority: 20,
          mood: "neutral",
          text: "Pier Three's sinking into the mud. Flooded dock shed still has Voss's old freight paperwork rotting in the drawers if anybody bothered checking.",
          action: "HUB",
        },
        {
          id: "doyle_work_offer",
          topic: "work_offer",
          priority: 35,
          when: { lacksFlag: "gave_doyle_signoff" },
          goto: "generator_signoff",
        },
        {
          id: "doyle_work_done",
          topic: "work_offer",
          priority: 30,
          mood: "neutral",
          text: "Already gave you the Gen Two slip. Don't let Voss stiff you on the barge.",
          action: "HUB",
        },
        {
          id: "doyle_manifest_14",
          topic: "manifest_14",
          priority: 35,
          mood: "guarded",
          text: "Keep your voice down. Fourteen crates of Navy telemetry crates sitting behind the [north_fence|North Fence], scheduled to vanish onto the next barge. Whatever you do, don't walk into [harlan_voss|Harlan]'s office cold asking about it — he'll cut you loose.",
          action: "HUB",
        },
        {
          id: "doyle_north_fence",
          topic: "north_fence",
          priority: 25,
          mood: "neutral",
          text: "Old listening-post perimeter. Voss tells everyone it's unexploded ordnance so nobody wanders up there. Half true — other half is salvage he doesn't want audited.",
          action: "HUB",
        },
        {
          id: "doyle_atct_tower",
          topic: "atct_tower",
          priority: 30,
          mood: "amused",
          text: "Beacon died? Bet you twenty bucks [maren_lind|Maren Lind] climbed up there with a screwdriver. She's the only one sharp enough to strip a Collins VHF board without frying it.",
          action: "HUB",
        },
        {
          id: "doyle_maren_lind",
          topic: "maren_lind",
          priority: 25,
          mood: "neutral",
          text: "Lives out near the [bering_theater|Bering Theater] / harbor shack. Good kid, ice in her veins. Doesn't trust Aleut Corp any further than she can throw a battery bank. If Voss burns you, talk to her.",
          action: "HUB",
        },
        {
          id: "doyle_shipwreck",
          topic: "shipwreck",
          priority: 20,
          mood: "neutral",
          text: "Official way out is Voss's barge in three weeks. Unofficial way? [maren_lind|Maren] talks to a crabber out of Dutch Harbor on shortwave sometimes.",
          action: "HUB",
        },

        // --- SHOW ITEM RULES ---
        {
          id: "doyle_item_rations",
          topic: "ITEM:navy_rations",
          priority: 65,
          goto: "doyle_coffee_trade",
        },
        {
          id: "doyle_item_manifest",
          topic: "ITEM:manifest_14_carbon",
          priority: 60,
          mood: "amused",
          effects: { disp: 12 },
          text: "Son of a bitch — you actually pulled the pink copy out of Pier Three! Harlan's own John Hancock right on the bottom. You hold that over him right, he'll carry your bags onto the barge himself.",
          action: "HUB",
        },
        {
          id: "doyle_item_tag",
          topic: "ITEM:transceiver_tag",
          priority: 60,
          mood: "amused",
          effects: { addFact: "maren_lind" },
          text: "'M.L.' — yeah, that's [maren_lind|Maren Lind] alright. She marks all her salvage with a knife. I wouldn't hand that to Voss unless you want to make an enemy of the only decent radio tech on Adak.",
          action: "HUB",
        },
      ],

      exchanges: {
        first_meeting: {
          start: {
            mood: "guarded",
            effects: { setFlag: "met_doyle" },
            text: "Door's shut for a reason. You one of [harlan_voss|Voss]'s new clipboard boys, or did the tide just spit you out?",
            choices: [
              {
                text: "Tide spat me out. Fishing boat went down off the point — I don't work for Voss.",
                effects: { disp: 10 },
                next: "warmed",
              },
              {
                text: "Voss sent me to get your signature on Generator Two.",
                effects: { disp: -10, patience: -1 },
                next: "anti_suit",
              },
              {
                text: "Nice shop. You keep these Navy diesels running by yourself?",
                effects: { disp: 8 },
                next: "warmed",
              },
            ],
          },
          anti_suit: {
            mood: "pissed",
            text: "Figures. Guy won't walk three hundred yards in the rain to talk to me himself, sends the shipwrecked stray instead. Tell him I sign off when I get fresh injectors.",
            choices: [
              {
                text: "Look, I'm not his errand boy. I just need a berth off this island.",
                effects: { disp: 8 },
                next: "warmed",
              },
              {
                text: "Just sign the damn paper so I can get out of here.",
                effects: { disp: -15, patience: -2 },
                next: "pushed_too_hard",
              },
            ],
          },
          pushed_too_hard: {
            mood: "pissed",
            text: "Keep talking to me like that and you'll be swimming back to Anchorage.",
            choices: [{ text: "Alright, backing off.", next: "HUB" }],
          },
          warmed: {
            mood: "amused",
            text: "Heh. Rough landing. Name's Doyle. Used to keep the Navy's generators humming before the brass packed up and handed the keys to [aleut_corp|Aleut Corp]. Watch your step around here — half the floors are slick with diesel.",
            choices: [{ text: "Good to meet you, Doyle.", next: "HUB" }],
          },
        },

        generator_signoff: {
          start: {
            mood: "guarded",
            text: "You want my Gen Two inspection slip so Voss puts you on his barge? Generator's actually fine — I'm holding the paper to make Harlan sweat. Why should I bail him out?",
            choices: [
              {
                text: "You're not bailing him out, you're bailing me out. I've got a vacuum-sealed USGI ration pack with the coffee intact.",
                tag: "Barter Item",
                when: { hasItem: "navy_rations" },
                effects: {
                  removeItem: "navy_rations",
                  addItem: "doyle_signoff",
                  disp: 15,
                  rep: { contractors: 10 },
                  setFlag: "gave_doyle_signoff",
                },
                next: "coffee_deal",
              },
              {
                text: "Fair point — he's stiffing you on parts. Tell you what: I'll stay out of your hair and pass word if I hear him cutting corners.",
                when: { minDisp: 10 },
                effects: {
                  addItem: "doyle_signoff",
                  setFlag: "gave_doyle_signoff",
                  disp: 5,
                },
                next: "solidarity_deal",
              },
              {
                text: "Because Aleut Corp signs your paycheck, Doyle.",
                effects: { disp: -15, patience: -2 },
                next: "refused",
              },
              {
                text: "Forget it for now. I'll find something worth trading.",
                next: "HUB",
              },
            ],
          },
          coffee_deal: {
            mood: "amused",
            text: "Real freeze-dried Navy coffee?! Christ, haven't seen a sealed packet since November. Here — take the damn slip. Tell Harlan I'm still waiting on my injectors.",
            choices: [{ text: "Pleasure doing business.", next: "HUB" }],
          },
          solidarity_deal: {
            mood: "neutral",
            text: "...Yeah, alright. You're alright by me, no reason you should freeze here over my beef with Harlan. Take the slip. Keep your eyes open around the docks, though.",
            choices: [{ text: "Thanks, Doyle.", next: "HUB" }],
          },
          refused: {
            mood: "pissed",
            text: "Wrong answer, pal. Go tell Harlan to sign his own damn paperwork.",
            choices: [{ text: "Fine.", next: "HUB" }],
          },
        },

        doyle_coffee_trade: {
          start: {
            mood: "amused",
            text: "Hold everything — is that a 1991 Cold-Weather Ration? Still got the coffee packet inside?",
            choices: [
              {
                text: "All yours. Figured you could use real coffee in this cold.",
                effects: {
                  removeItem: "navy_rations",
                  disp: 18,
                  rep: { contractors: 12 },
                },
                next: "gifted",
              },
              {
                text: "Trade it to you for that Generator Two sign-off slip.",
                when: { lacksFlag: "gave_doyle_signoff" },
                effects: {
                  removeItem: "navy_rations",
                  addItem: "doyle_signoff",
                  disp: 12,
                  rep: { contractors: 10 },
                  setFlag: "gave_doyle_signoff",
                },
                next: "traded",
              },
              {
                text: "Just showing you what's still sitting behind the Exchange. Hanging onto it for now.",
                next: "HUB",
              },
            ],
          },
          gifted: {
            mood: "amused",
            text: "Well damn. Nobody gives anything away for free on Adak. You ever need straight talk about what [aleut_corp|Aleut Corp] is actually doing here, you just ask.",
            choices: [{ text: "Appreciate it.", next: "HUB" }],
          },
          traded: {
            mood: "amused",
            text: "Done deal. Here's the slip — go get your berth from Voss.",
            choices: [{ text: "Thanks, Doyle.", next: "HUB" }],
          },
        },

        leak_manifest: {
          start: {
            mood: "guarded",
            effects: { addFact: ["manifest_14", "north_fence", "doyle_leaked_manifest"] },
            text: "Keep this between us. Everybody thinks Voss is just babysitting empty buildings. Truth is he's moving fourteen crates of old Navy telemetry gear off-book — calls it [manifest_14|Manifest 14] — stashed behind the [north_fence|North Fence].",
            choices: [
              {
                text: "Why tell me?",
                next: "warning",
              },
              {
                text: "Any proof sitting around?",
                next: "dock_hint",
              },
            ],
          },
          warning: {
            mood: "neutral",
            text: "Because I'm tired of watching suits strip this rock clean while telling us there's no money for diesel filters. Just don't be an idiot — walk into Voss's office cold dropping 'Manifest 14' and he'll throw you out on your ass.",
            choices: [{ text: "Got it. I'll be smart about it.", next: "HUB" }],
          },
          dock_hint: {
            mood: "amused",
            text: "Harlan kept duplicate freight sheets in the flooded dock shed down at Pier Three before the roof went. Might still be a carbon copy in the cabinets if the salt hasn't eaten it.",
            choices: [{ text: "Worth a look.", next: "HUB" }],
          },
        },

        doyle_betrayed: {
          start: {
            mood: "pissed",
            effects: { setFlag: "doyle_confronted_rat", disp: -35, patience: -2 },
            text: "You little son of a bitch. Voss just came down here and pulled my winter extension — said the shipwrecked stray told him I was running my mouth about Manifest Fourteen!",
            choices: [
              {
                text: "He cornered me, Doyle — I panicked. Look, I'm sorry.",
                effects: { disp: -10, severNpc: true },
                ignorePatience: true,
                next: "sever_rat",
              },
              {
                text: "I gave him a name to get him off my back so I could pull his own signed carbon copy. Here — look at it.",
                tag: "Physical Proof",
                when: { hasItem: "manifest_14_carbon" },
                effects: { disp: 20, patience: 2 },
                ignorePatience: true,
                next: "calm_down_proof",
              },
              {
                text: "Maybe don't gossip to strangers if you like your job.",
                effects: { disp: -50, severNpc: true },
                ignorePatience: true,
                next: "sever_rat",
              },
            ],
          },
          calm_down_proof: {
            mood: "guarded",
            text: "...Goddammit. You've got balls, I'll give you that. Take that sheet to [maren_lind|Maren Lind] — she's got a shortwave and a grudge. And don't ever drop my name in Voss's office again.",
            choices: [{ text: "Won't happen again.", next: "HUB" }],
          },
          sever_rat: {
            mood: "pissed",
            text: "Get the fuck out of my garage. Go lick Harlan's boots — you're dead to me.",
            choices: [{ text: "[Leave]", next: "END" }],
          },
        },
      },
    },

    // -----------------------------------------------------------------------
    // 3. MAREN LIND — Harbor Radio Tech / Drifter (Safety Valve + Conspiracy Arc)
    // -----------------------------------------------------------------------
    maren_lind: {
      id: "maren_lind",
      name: "Maren Lind",
      role: "Harbor Radio Tech / Drifter",
      location: "Bering Theater Alley — Harbor Shack",
      faction: "drifters",
      baseDisposition: 0,
      basePatience: 3,
      portraits: {
        neutral: "portraits/maren_neutral.jpg",
        guarded: "portraits/maren_guarded.jpg",
        pissed: "portraits/maren_pissed.jpg",
        warm: "portraits/maren_warm.jpg",
        tired: "portraits/maren_neutral.jpg",
        amused: "portraits/maren_warm.jpg",
      },
      patienceCutoffLine: "You're burning my battery light. Come back when you've got something concrete to trade.",
      severCutoffLine: "Door's behind you. Don't come knocking on my shack again.",

      rules: [
        // --- GREETINGS ---
        {
          id: "maren_greet_severed",
          topic: "GREETING",
          priority: 100,
          when: { status: "Severed" },
          mood: "pissed",
          text: "I don't deal with snitches or tourists. Keep walking.",
          action: "END",
        },
        {
          id: "maren_greet_snitched",
          topic: "GREETING",
          priority: 95,
          when: { hasFlag: "voss_knows_maren_stole_radio" },
          mood: "pissed",
          effects: { severNpc: true },
          text: "Voss just had my harbor pass pulled because someone handed him a serial tag from the tower. Cute move. Get the hell off my porch.",
          action: "END",
        },
        {
          id: "maren_greet_voss_burned",
          topic: "GREETING",
          priority: 85,
          when: { hasFlag: "word_spread_aleut_suspicious", lacksFlag: "met_maren" },
          goto: "first_meeting_burned_voss",
        },
        {
          id: "maren_greet_first",
          topic: "GREETING",
          priority: 75,
          when: { lacksFlag: "met_maren" },
          goto: "first_meeting",
        },
        {
          id: "maren_greet_crabber",
          topic: "GREETING",
          priority: 55,
          when: { hasFact: "maren_crabber_berth" },
          mood: "warm",
          text: "Crabber's checking in on channel twelve tonight. Keep your pack ready — we leave four days ahead of Voss's barge.",
          action: "HUB",
        },
        {
          id: "maren_greet_default",
          topic: "GREETING",
          priority: 10,
          mood: "neutral",
          text: "Shut the door behind you — you're letting the fog in. What have you got?",
          action: "HUB",
        },

        // --- KEYWORDS ---
        {
          id: "maren_harlan_voss",
          topic: "harlan_voss",
          priority: 25,
          mood: "guarded",
          text: "Company gatekeeper. Acts like he's holding civilization together while quietly boxing up the best Navy hardware left on the island.",
          action: "HUB",
        },
        {
          id: "maren_ray_doyle",
          topic: "ray_doyle",
          priority: 25,
          mood: "warm",
          text: "Good man. Grumpy as hell, keeps the power on when Aleut Corp forgets we exist. If you didn't piss him off, listen to what he says.",
          action: "HUB",
        },
        {
          id: "maren_bering_theater",
          topic: "bering_theater",
          priority: 20,
          mood: "neutral",
          text: "Good windbreak, dry crawlspace behind the stage. Nobody from corporate comes down here after dark.",
          action: "HUB",
        },
        {
          id: "maren_atct_tower_confront",
          topic: "atct_tower",
          priority: 50,
          when: { hasFact: "saw_stripped_radio" },
          goto: "confront_transceiver",
        },
        {
          id: "maren_atct_tower",
          topic: "atct_tower",
          priority: 20,
          mood: "guarded",
          text: "Empty glass box on a windy hill. Why — Voss got you playing airport security?",
          action: "HUB",
        },
        {
          id: "maren_manifest_14",
          topic: "manifest_14",
          priority: 45,
          goto: "maren_manifest_talk",
        },
        {
          id: "maren_north_fence",
          topic: "north_fence",
          priority: 25,
          mood: "guarded",
          text: "Telemetry storage bunkers. Been monitoring Voss's dock traffic on shortwave — whatever's on [manifest_14|Manifest 14] is moving before the federal inspector arrives.",
          action: "HUB",
        },
        {
          id: "maren_shipwreck",
          topic: "shipwreck",
          priority: 30,
          when: { hasFact: "maren_crabber_berth" },
          mood: "warm",
          text: "You've got a spot on the 'Bering Star' crabber in five days. Beats waiting three weeks on Voss's charity.",
          action: "HUB",
        },
        {
          id: "maren_shipwreck_default",
          topic: "shipwreck",
          priority: 20,
          mood: "neutral",
          text: "Voss's barge isn't the only hull that touches Adak. I talk to a crab boat captain out of Dutch Harbor — if you bring me something worth trading, maybe I put in a word.",
          action: "HUB",
        },

        // --- SHOW ITEM RULES ---
        {
          id: "maren_item_tag",
          topic: "ITEM:transceiver_tag",
          priority: 70,
          goto: "confront_transceiver",
        },
        {
          id: "maren_item_manifest",
          topic: "ITEM:manifest_14_carbon",
          priority: 75,
          goto: "maren_manifest_deal",
        },
        {
          id: "maren_item_rations",
          topic: "ITEM:navy_rations",
          priority: 45,
          mood: "warm",
          effects: { removeItem: "navy_rations", disp: 15, rep: { drifters: 10 } },
          text: "Sealed 1991 pack? Alright, you actually think ahead. I'll remember that when it's time to call the crabber.",
          action: "HUB",
        },
      ],

      exchanges: {
        first_meeting: {
          start: {
            mood: "guarded",
            effects: { setFlag: "met_maren" },
            text: "You're the guy who washed in off [kuluk_bay|Kuluk Bay]. Stand where I can see your hands — you working for [harlan_voss|Harlan Voss]?",
            choices: [
              {
                text: "Not working for anyone. Just trying to get off Adak with my skin intact.",
                effects: { disp: 6 },
                next: "neutral_in",
              },
              {
                text: "He offered me a barge berth if I pull my weight. That a problem?",
                effects: { disp: -5 },
                next: "skeptical_in",
              },
              {
                text: "Relax, I'm not here to steal your radio gear.",
                effects: { disp: -8, patience: -1 },
                next: "sharp_check",
              },
            ],
          },
          neutral_in: {
            mood: "neutral",
            text: "Good. Keep it that way. Name's Maren. I fix radios, listen to weather bands, and trade straight — information for information, no favors.",
            choices: [{ text: "Fair enough.", next: "HUB" }],
          },
          skeptical_in: {
            mood: "guarded",
            text: "Depends whether 'pulling your weight' means snooping around my shack. I'm Maren. Keep your business clear of mine and we won't have a problem.",
            choices: [{ text: "Understood.", next: "HUB" }],
          },
          sharp_check: {
            mood: "pissed",
            text: "Cute. Make another joke like that and you can freeze outside.",
            choices: [{ text: "My mistake. Just looking to talk.", next: "HUB" }],
          },
        },

        first_meeting_burned_voss: {
          start: {
            mood: "warm",
            effects: { setFlag: "met_maren", disp: 12 },
            text: "Word travels fast on a wet rock. Heard you already pissed off [harlan_voss|Harlan Voss] and got yourself kicked off the barge roster. Come inside before you catch pneumonia.",
            choices: [
              {
                text: "He didn't like me asking about Manifest 14.",
                effects: { disp: 8 },
                next: "safety_valve",
              },
              {
                text: "Guy's a control freak. Tell me there's another boat off this island.",
                effects: { disp: 5 },
                next: "safety_valve",
              },
            ],
          },
          safety_valve: {
            mood: "neutral",
            text: "There is — a crabber out of Dutch Harbor I talk to on shortwave. I don't do charity, though. Bring me hard proof of what Voss is moving on [manifest_14|Manifest 14], and I'll get you a bunk off this rock four days before his barge even docks.",
            choices: [{ text: "Now we're talking.", next: "HUB" }],
          },
        },

        confront_transceiver: {
          start: {
            mood: "guarded",
            text: "So you hiked up to the [atct_tower|ATCT Tower]. Let me guess — you noticed the VHF board's missing, and now you're deciding whether to play hero for Voss.",
            choices: [
              {
                text: "Found a serial tag with 'M.L.' scratched on it. Relax — I didn't show Voss. What are you listening for?",
                tag: "Physical Proof",
                when: { hasItem: "transceiver_tag" },
                effects: { disp: 15, rep: { drifters: 10 } },
                next: "maren_opens_up",
              },
              {
                text: "I don't care about Voss's beacon. You're tapping Aleut Corp's freight channel, aren't you?",
                effects: { disp: 8 },
                next: "maren_opens_up",
              },
              {
                text: "Stealing airfield radio parts is a federal felony. Tell me what you're doing or I take this to Voss.",
                effects: { disp: -25, patience: -2 },
                next: "threat_backfire",
              },
            ],
          },
          maren_opens_up: {
            mood: "warm",
            effects: { addFact: "manifest_14" },
            text: "Sharp eyes. Yeah — I pulled the Collins board so I could copy Voss's private barge frequency. He's moving fourteen crates of Navy telemetry off the books under [manifest_14|Manifest 14]. If I get paper proof of his signature on that sheet, my contacts in Anchorage will pay enough to buy me out of this place for good.",
            choices: [
              {
                text: "I've got the signed pink carbon copy right here.",
                tag: "Trade Proof",
                when: { hasItem: "manifest_14_carbon" },
                next: "trade_from_confront",
              },
              {
                text: "If I find paperwork with his signature, I'll bring it here — for a spot on your crabber.",
                effects: { disp: 8 },
                next: "deal_terms",
              },
            ],
          },
          trade_from_confront: {
            mood: "warm",
            effects: {
              removeItem: "manifest_14_carbon",
              disp: 25,
              rep: { drifters: 20 },
              addFact: "maren_crabber_berth",
              note: "Traded Manifest 14 to Maren Lind for an early berth on the 'Bering Star' crabber!",
              noteKind: "good",
            },
            text: "...Wait — that's actually Harlan's signature. Pier Three carbon copy! You just bought yourself a hot bunk and a ride to Dutch Harbor on the 'Bering Star' in five days. Better keep clear of Voss until we cast off.",
            choices: [{ text: "Deal. See you at the pier.", next: "HUB" }],
          },
          deal_terms: {
            mood: "neutral",
            text: "Bring me that signed sheet from Pier Three and you've got a berth on the 'Bering Star'. Straight trade.",
            choices: [{ text: "I'll find it.", next: "HUB" }],
          },
          threat_backfire: {
            mood: "pissed",
            text: "Go run to Harlan, then. See how fast he turns on you once you're no longer useful. Get out.",
            choices: [{ text: "[Leave]", next: "END" }],
          },
        },

        maren_manifest_talk: {
          start: {
            mood: "guarded",
            text: "Manifest Fourteen? Now you've got my attention. What do you actually know, or are you just repeating dock rumors?",
            choices: [
              {
                text: "I pulled the signed carbon copy out of the flooded shed at Pier Three.",
                tag: "Physical Proof",
                when: { hasItem: "manifest_14_carbon" },
                next: "offer_sheet",
              },
              {
                text: "Voss admitted it to me — fourteen crates of Navy telemetry behind the North Fence.",
                tag: "Observation",
                when: { hasFact: "harlan_admitted_manifest" },
                effects: { disp: 12 },
                next: "verbal_only",
              },
              {
                text: "Just heard the name from Doyle. Figured you'd know more.",
                next: "want_proof",
              },
            ],
          },
          offer_sheet: {
            mood: "warm",
            text: "Harlan's signature on pink carbon? That's worth a seat on the 'Bering Star' crabber leaving in five days — no waiting on Voss, no strings. Want to trade?",
            choices: [
              {
                text: "Take it. Get me off this rock.",
                effects: {
                  removeItem: "manifest_14_carbon",
                  disp: 25,
                  rep: { drifters: 20 },
                  addFact: "maren_crabber_berth",
                  note: "Traded Manifest 14 to Maren Lind for an early berth on the 'Bering Star'!",
                  noteKind: "good",
                },
                next: "closed_crabber",
              },
              {
                text: "Not yet. Want to see what Voss offers first.",
                next: "HUB",
              },
            ],
          },
          closed_crabber: {
            mood: "warm",
            text: "Done. Pack light and watch your back around the Exchange until Friday.",
            choices: [{ text: "Count on it.", next: "HUB" }],
          },
          verbal_only: {
            mood: "neutral",
            text: "Word of mouth won't hold up in Anchorage, though it confirms my radio intercepts. If you still have paper proof, show it to me.",
            choices: [{ text: "Noted.", next: "HUB" }],
          },
          want_proof: {
            mood: "neutral",
            text: "I know Voss is moving off-book Navy salvage before the audit. Bring me hard paper with his signature on it — check the old Pier Three shed — and I'll get you out of here on a private crabber.",
            choices: [{ text: "I'll see what I can dig up.", next: "HUB" }],
          },
        },

        maren_manifest_deal: {
          start: {
            mood: "warm",
            text: "Jesus — Manifest Fourteen, pink carbon, Harlan Voss's signature right at the bottom. You want to trade that for a guaranteed berth on the 'Bering Star' leaving in five days?",
            choices: [
              {
                text: "It's yours. Get me on that boat.",
                effects: {
                  removeItem: "manifest_14_carbon",
                  disp: 25,
                  rep: { drifters: 20 },
                  addFact: "maren_crabber_berth",
                  note: "Traded Manifest 14 to Maren Lind for a berth on the 'Bering Star'!",
                  noteKind: "good",
                },
                next: "done",
              },
              {
                text: "Hold on — still weighing my options.",
                next: "HUB",
              },
            ],
          },
          done: {
            mood: "warm",
            text: "Smartest deal you could make on this island. Keep your pack dry till Friday.",
            choices: [{ text: "See you then.", next: "HUB" }],
          },
        },
      },
    },
  },
};
