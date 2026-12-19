/**
 * Island Game — Adak Dialogue Scenario + John's Verbatim Opening
 * Structured as plain serializable JSON-compatible data (1:1 with C++ dialogue_db schema)
 */

export function createDefaultScenario() {
  return {
    factions: {
      coastal: "Coastal Holdouts",
      aleut_corp: "Acorp (Aleut Corp)",
      contractors: "Ex-Navy / Mechanics",
      drifters: "Harbor Drifters",
    },

    initialFactionRep: {
      coastal: 0,
      aleut_corp: 0,
      contractors: 0,
      drifters: 0,
    },

    initialFacts: ["shipwreck", "acorp", "kuluk_bay"],
    initialFactSources: {
      shipwreck: "self",
      acorp: "self",
      kuluk_bay: "explored",
    },
    initialItems: [],
    initialFlags: [],

    topics: {
      // --- PEOPLE ---
      john_shack: { label: "John", category: "People", askable: true, askLine: "You know a guy named John out by the coast?" },
      harlan_voss: { label: "Harlan Voss", category: "People", askable: true, askLine: "What's the deal with Harlan Voss?" },
      ray_doyle: { label: "Ray Doyle", category: "People", askable: true, askLine: "You know a mechanic named Ray Doyle?" },
      maren_lind: { label: "Maren Lind", category: "People", askable: true, askLine: "Who's Maren Lind?" },

      // --- PLACES ---
      the_base: { label: "The Base / Town", category: "Places", askable: true, askLine: "What's left of the old base?" },
      kuluk_bay: { label: "Kuluk Bay", category: "Places", askable: true, askLine: "What's still running down at Kuluk Bay?" },
      adak_exchange: { label: "Adak Exchange", category: "Places", askable: true, askLine: "What's the situation at the Exchange?" },
      bering_theater: { label: "Bering Theater", category: "Places", askable: true, askLine: "Anything left over at the Bering Theater?" },
      atct_tower: { label: "ATCT Tower", category: "Places", askable: true, askLine: "What happened to the airfield control tower?" },
      north_fence: { label: "North Fence", category: "Places", askable: true, askLine: "What's behind the North Fence?" },

      // --- LEADS ---
      shipwreck: { label: "Way Off Island", category: "Leads", askable: true, askLine: "Any way off this island?" },
      acorp: { label: "Acorp", category: "Leads", askable: true, askLine: "What's the deal with Acorp?" },
      land_use_permit: { label: "Land Use Permit", category: "Leads", askable: true, askLine: "How do I get a land use permit?" },
      radio: { label: "Radio / Comms", category: "Leads", askable: true, askLine: "What kind of radio is it?" },
      navy: { label: "Navy Past", category: "Leads", askable: true, askLine: "What did you do for the Navy out here?" },
      work_offer: { label: "Work / Pull Weight", category: "Leads", askable: true, askLine: "You mentioned needing hands. What needs doing?" },
      manifest_14: { label: "Manifest 14", category: "Leads", askable: true, askLine: "What can you tell me about Manifest 14?" },

      // --- OBSERVATIONS (non-askable facts) ---
      doyle_leaked_manifest: { label: "Doyle leaked Manifest 14", category: "Leads", askable: false },
      saw_dock_crates: { label: "Inspected flooded dock shed", category: "Leads", askable: false },
      saw_stripped_radio: { label: "Saw stripped VHF rack at ATCT", category: "Leads", askable: false },
      harlan_admitted_manifest: { label: "Harlan admitted off-book freight", category: "Leads", askable: false },
      maren_crabber_berth: { label: "Secured berth on Maren's crabber", category: "Leads", askable: false },
      harlan_barge_berth: { label: "Secured berth on Acorp barge", category: "Leads", askable: false },
      john_radio_earned: { label: "Traded TP & batteries for John's USN radio", category: "Leads", askable: false },
    },

    items: {
      toilet_paper: {
        name: "2-Ply Toilet Paper Roll",
        desc: "Dry roll salvaged from the Exchange restroom stock. Worth its weight in gold out on the coast.",
      },
      d_batteries: {
        name: "USN D-Cell Battery Pack",
        desc: "Fresh 6-pack of heavy-duty alkaline cells still sealed in plastic.",
      },
      joanie_sprinter: {
        name: "Joanie Sprinter Whiskey",
        desc: "Half-full fifth of cheap blended scotch left behind in an old Navy locker.",
      },
      manifest_14_carbon: {
        name: "Manifest 14 Carbon Copy",
        desc: "Water-stained pink freight sheet from the flooded dock shed. Signed 'H. Voss' — 14 Navy telemetry crates.",
      },
      transceiver_tag: {
        name: "Stripped Transceiver Tag",
        desc: "Aluminum VHF board serial plate pulled loose at the ATCT tower. Initials 'M.L.' scratched on the back.",
      },
      navy_rations: {
        name: "Cold-Weather Ration Pack",
        desc: "Unopened 1991 USGI Meal, Cold Weather (Beef Stew + freeze-dried coffee).",
      },
      doyle_signoff: {
        name: "Generator Sign-Off Slip",
        desc: "Grease-smudged inspection tag signed by Ray Doyle clearing Motor Pool Gen #2.",
      },
    },

    locations: {
      exchange_alley: {
        id: "exchange_alley",
        name: "Exchange Back Room",
        subtitle: "Adak Exchange — Service Hall & Restroom",
        desc: "Flickering ballast light hums over damp linoleum. A split surplus crate sits beside an unlocked janitor closet and a forgotten Navy locker.",
        actions: [
          {
            id: "grab_tp_batteries",
            label: "Check the janitor closet & supply shelf",
            doneLabel: "Already cleared the supply shelf.",
            result: "Inside a dry plastic bin: a pristine roll of 2-ply toilet paper and a sealed pack of D-cell batteries.",
            effects: { addFact: ["adak_exchange", "bering_theater"], addItem: ["toilet_paper", "d_batteries"] },
          },
          {
            id: "grab_whiskey_rations",
            label: "Pry the jammed employee locker",
            doneLabel: "Already pried the locker.",
            result: "Tucked behind a mouldy raincoat: a half-full bottle of 'Joanie Sprinter' blended whiskey and a vacuum-sealed 1991 Cold-Weather Ration Pack.",
            effects: { addItem: ["joanie_sprinter", "navy_rations"] },
          },
        ],
      },
      dock_shed: {
        id: "dock_shed",
        name: "Flooded Dock Shed",
        subtitle: "Kuluk Bay — Pier 3",
        desc: "Salt water pools three inches deep over cracked concrete. A rusted steel filing cabinet leans against the north wall, its bottom drawer pried half-open.",
        actions: [
          {
            id: "search_cabinet",
            label: "Check the pried filing cabinet",
            doneLabel: "Already searched the filing cabinet.",
            result: "Tucked behind soaked tide charts: a pink carbon-copy freight sheet — 'MANIFEST 14 — NORTH FENCE TELEMETRY LOT.' Signed 'H. Voss.'",
            effects: { addFact: ["saw_dock_crates", "north_fence", "manifest_14"], addItem: "manifest_14_carbon" },
          },
        ],
      },
      atct_tower: {
        id: "atct_tower",
        name: "ATCT Control Tower",
        subtitle: "Adak Airfield — Cab Level",
        desc: "Wind whistles through a blown pane in the sloped green glass. The main VHF radio console has been cleanly unscrewed with a hex driver.",
        actions: [
          {
            id: "inspect_radio",
            label: "Inspect the stripped VHF radio rack",
            doneLabel: "Already inspected the VHF rack.",
            result: "A bent aluminum serial tag is wedged under the chassis rail with 'M.L.' scratched into the paint.",
            effects: { addFact: ["saw_stripped_radio", "atct_tower"], addItem: "transceiver_tag" },
          },
        ],
      },
    },

    fallbackRules: [
      { id: "fallback_item_generic", topic: "ITEM:*", priority: 1, mood: "neutral", text: "Not sure what you want me to do with that.", action: "HUB" },
      { id: "fallback_topic_coastal", topic: "*", faction: "coastal", priority: 2, mood: "neutral", text: "Beats me. Don't get up there much.", action: "HUB" },
      { id: "fallback_topic_aleut", topic: "*", faction: "aleut_corp", priority: 2, mood: "tired", text: "Doesn't concern me. Stick to what's on the sheet.", action: "HUB" },
      { id: "fallback_topic_contractors", topic: "*", faction: "contractors", priority: 2, mood: "neutral", text: "Hell if I know. Ask somebody who gets paid to care.", action: "HUB" },
      { id: "fallback_topic_drifters", topic: "*", faction: "drifters", priority: 2, mood: "neutral", text: "No idea. Try asking around the docks.", action: "HUB" },
    ],

    npcs: {
      // =====================================================================
      // 1. JOHN — Ethan's Verbatim Coastal Shack Recluse
      // =====================================================================
      john_shack: {
        id: "john_shack",
        name: "John",
        role: "Coastal Shack Holdover (Ex-Navy)",
        location: "Weathered Shack — Near South Wreck",
        faction: "coastal",
        baseDisposition: 5,
        basePatience: 3,
        portraits: {
          neutral: "portraits/john_neutral.jpg",
          guarded: "portraits/john_guarded.jpg",
          pissed: "portraits/john_pissed.jpg",
          amused: "portraits/john_amused.jpg",
          tired: "portraits/john_neutral.jpg",
          warm: "portraits/john_amused.jpg",
        },
        patienceCutoffLine: "Alright, that's enough yakking for one afternoon. Go stretch your legs.",
        severCutoffLine: "Door's right behind you, kid. Go try your luck with the suits in town.",

        rules: [
          {
            id: "john_greet_severed",
            topic: "GREETING",
            priority: 100,
            when: { status: "Severed" },
            mood: "pissed",
            text: "Told you to beat it. Go bother Acorp.",
            action: "END",
          },
          {
            id: "john_greet_first",
            topic: "GREETING",
            priority: 80,
            when: { lacksFlag: "met_john" },
            goto: "first_meeting",
          },
          {
            id: "john_greet_return",
            topic: "GREETING",
            priority: 10,
            mood: "neutral",
            text: "Back already? Shut the door, you're letting the wet in.",
            action: "HUB",
          },

          // --- ETHAN'S VERBATIM SIDE KEYWORDS ---
          {
            id: "john_acorp",
            topic: "acorp",
            priority: 25,
            mood: "neutral",
            text: "They run the joint. Some native land corporation something or other. You wouldn't know it by the name.",
            action: "HUB",
          },
          {
            id: "john_the_base",
            topic: "the_base",
            priority: 25,
            mood: "neutral",
            text: "A few dozen people, booze, and empty housing. And whatever people didn't care enough to take with 'em.",
            action: "HUB",
          },
          {
            id: "john_radio",
            topic: "radio",
            priority: 25,
            mood: "neutral",
            text: "It is aaaa... AN/PRC-104. Standard USN issue. Should work. No telling who might be on the other end.",
            action: "HUB",
          },
          {
            id: "john_permit",
            topic: "land_use_permit",
            priority: 25,
            goto: "permit_followup",
          },
          {
            id: "john_navy_whiskey",
            topic: "navy",
            priority: 60,
            when: { hasFlag: "john_drank_joanie" },
            mood: "amused",
            text: "Signals intercept up at the North Fence, '78 through '89. Sat in a windowless bunker listening to Soviet trawlers complain about the weather. Place rots your brain if you let it.",
            action: "HUB",
          },
          {
            id: "john_navy_locked",
            topic: "navy",
            priority: 50,
            when: { topicBurned: "navy" },
            mood: "guarded",
            text: "Still don't see any Joanie Sprinter in your hand, kid.",
            action: "HUB",
          },
          {
            id: "john_navy_probe",
            topic: "navy",
            priority: 30,
            goto: "navy_probe",
          },
          {
            id: "john_shipwreck",
            topic: "shipwreck",
            priority: 20,
            mood: "neutral",
            text: "Like I said pal, comms are out as far as I know. Either try your luck with the [acorp|Acorp] suit up in town, or bring me batteries and toilet paper for the [radio|radio].",
            action: "HUB",
          },

          // --- SHOW ITEM RULES ---
          {
            id: "john_item_joanie",
            topic: "ITEM:joanie_sprinter",
            priority: 75,
            goto: "joanie_courtship",
          },
          {
            id: "john_item_tp",
            topic: "ITEM:toilet_paper",
            priority: 65,
            goto: "radio_trade",
          },
          {
            id: "john_item_batteries",
            topic: "ITEM:d_batteries",
            priority: 65,
            goto: "radio_trade",
          },
        ],

        exchanges: {
          first_meeting: {
            start: {
              mood: "neutral",
              effects: { setFlag: "met_john" },
              text: "You're not looking too good. Come in. Get warm.",
              _pos: { x: 40, y: 80 },
              choices: [
                { text: "Boat broke up off the rocks. You got a radio?", next: "storm_comms" },
                { text: "Appreciate it. Where the hell am I?", next: "where_are_you" },
              ],
            },
            storm_comms: {
              mood: "neutral",
              text: "Ah, the storm. Knocked most of our comms out. Nearest [the_base|town]'s a few miles out.",
              _pos: { x: 420, y: 30 },
              choices: [
                { text: "What are you doing living way out here alone?", next: "intro_john" },
                { text: "How long till someone notices a boat's missing?", next: "like_i_said" },
              ],
            },
            intro_john: {
              mood: "neutral",
              effects: { addFact: "john_shack" },
              text: "Ah, you know. Living off the land. Got a taste for it when I was first stationed out here. Name's John, by the way.",
              _pos: { x: 800, y: 20 },
              choices: [
                { text: "Stationed? You were Navy?", effects: { addFact: "navy" }, next: "like_i_said" },
                { text: "Who's running things up in town?", next: "acorp_permit" },
              ],
            },
            like_i_said: {
              mood: "guarded",
              effects: { patience: -1 },
              text: "Like I said pal, comms are out as far as I know. Nasty storm. They may have it working by the time you trek up there. Or not.",
              _pos: { x: 800, y: 310 },
              choices: [
                { text: "Who's 'they' up in town?", next: "where_are_you" },
                { text: "Got it. Who's in charge up there?", next: "acorp_permit" },
              ],
            },
            where_are_you: {
              mood: "neutral",
              text: "They. Bunch of leftovers from the old listening post. You know where you are?",
              _pos: { x: 420, y: 330 },
              choices: [
                { text: "Lost the LORAN in the squall. Wait—is this Adak?", next: "birthplace" },
                { text: "No clue. Somewhere in the Aleutians.", next: "birthplace" },
              ],
            },
            birthplace: {
              mood: "amused",
              text: "You got it. Birth place of the winds. Not much left except caribou and wet.",
              _pos: { x: 800, y: 580 },
              choices: [
                { text: "Who's running things up in town?", next: "acorp_permit" },
              ],
            },
            acorp_permit: {
              mood: "neutral",
              effects: { addFact: ["acorp", "land_use_permit"] },
              text: "[acorp|Acorp]. They own the whole island. Seeing as you just washed up, I'm guessing you don't have a [land_use_permit|permit], do you?",
              _pos: { x: 1180, y: 240 },
              choices: [
                { text: "A permit? For what?", next: "permit_explain" },
                { text: "You got one?", next: "john_smirk" },
              ],
            },
            permit_explain: {
              mood: "amused",
              text: "Adak Island land use permit. Technically not allowed to be here without one. Maybe they'll make an exception.",
              _pos: { x: 1560, y: 120 },
              choices: [
                { text: "You got one?", next: "john_smirk" },
                { text: "Who do I talk to up in town?", next: "town_suit" },
              ],
            },
            john_smirk: {
              mood: "amused",
              text: "Let's not worry about what I got.",
              _pos: { x: 1560, y: 390 },
              choices: [
                { text: "Fair enough. Who do I talk to up in town?", next: "town_suit" },
              ],
            },
            town_suit: {
              mood: "neutral",
              effects: { addFact: ["harlan_voss", "radio"] },
              text: "Look, I don't get up there much anymore. Probably some [harlan_voss|Acorp suit].",
              _pos: { x: 1940, y: 240 },
              choices: [
                { text: "Why don't you go up to town?", next: "disagreement" },
                { text: "Any other way to call out?", next: "radio_pitch" },
              ],
            },
            disagreement: {
              mood: "guarded",
              text: "We have a, let's say, disagreement in values. More peaceful out here anyway.",
              _pos: { x: 2320, y: 110 },
              choices: [
                { text: "Fair enough. Any other way to reach Dutch Harbor?", next: "radio_pitch" },
                { text: "Got it.", next: "HUB" },
              ],
            },
            radio_pitch: {
              mood: "neutral",
              effects: { addFact: "radio" },
              text: "Listen, I've got a [radio|radio] here. It needs batteries. More importantly, I need toilet paper. You go find those and it's yours. Though, no guarantee it works.",
              _pos: { x: 2320, y: 380 },
              choices: [
                { text: "Toilet paper and batteries. I'll see what I can dig up.", next: "HUB" },
              ],
            },
          },

          permit_followup: {
            start: {
              mood: "amused",
              text: "Adak Island land use permit. Technically not allowed to be here without one. Maybe [acorp|Acorp]'ll make an exception.",
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "You got one?", next: "smirk" },
                { text: "Great.", next: "HUB" },
              ],
            },
            smirk: {
              mood: "amused",
              text: "Let's not worry about what I got.",
              _pos: { x: 450, y: 120 },
              choices: [{ text: "Fair enough.", next: "HUB" }],
            },
          },

          navy_probe: {
            start: {
              mood: "guarded",
              text: "A lot of things.",
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "Like what? Listening post stuff?", effects: { patience: -1, burnTopic: "navy" }, next: "dense_kid" },
                { text: "Alright, dropping it.", next: "HUB" },
              ],
            },
            dense_kid: {
              mood: "pissed",
              text: "You dense, kid? Look, bring me some Joanie Sprinter and maybe we can play courtship.",
              _pos: { x: 460, y: 120 },
              choices: [
                { text: "Alright, alright. Dropping it.", next: "HUB" },
              ],
            },
          },

          joanie_courtship: {
            start: {
              mood: "amused",
              text: "Well I'll be damned. Genuine Joanie Sprinter. You actually took me up on it.",
              _pos: { x: 60, y: 120 },
              choices: [
                {
                  text: "Pour two glasses. Tell me what you actually did out here.",
                  effects: { removeItem: "joanie_sprinter", disp: 25, setFlag: "john_drank_joanie", addFact: "north_fence" },
                  next: "opens_up",
                },
                { text: "Hang on, keeping it for now.", next: "HUB" },
              ],
            },
            opens_up: {
              mood: "amused",
              text: "Hah. Fair trade. Signals intercept up behind the [north_fence|North Fence], '78 to '89. Half the reason Acorp keeps folks away from those bunkers is there's still a fortune in Navy telemetry crates sitting in the dark.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Good to know.", next: "HUB" }],
            },
          },

          radio_trade: {
            start: {
              mood: "amused",
              text: "Let's see what you brought me. Need both the batteries and the toilet paper before I part with the PRC-104.",
              _pos: { x: 60, y: 120 },
              choices: [
                {
                  text: "Got both right here. Dry 2-ply and sealed D-cells.",
                  tag: "Trade Both",
                  when: { hasItem: "toilet_paper" },
                  effects: {
                    removeItem: ["toilet_paper", "d_batteries"],
                    disp: 20,
                    addFact: "john_radio_earned",
                    note: "John handed over his dusty AN/PRC-104 radio.",
                    noteKind: "good",
                  },
                  next: "handed_radio",
                },
                { text: "Still missing one of 'em. I'll be back.", next: "HUB" },
              ],
            },
            handed_radio: {
              mood: "amused",
              text: "Softest thing I've seen since '92. Radio's yours, kid. Good luck getting an answer on the Coast Guard band.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Thanks, John.", next: "HUB" }],
            },
          },
        },
      },

      // =====================================================================
      // 2. HARLAN VOSS — Acorp Site Coordinator
      // =====================================================================
      harlan_voss: {
        id: "harlan_voss",
        name: "Harlan Voss",
        role: "Acorp Site Coordinator",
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
        patienceCutoffLine: "I've got three weeks of freight manifests to reconcile and you're wasting my air. Get out.",
        severCutoffLine: "That's it. You're done here. Don't set foot in this office again.",

        rules: [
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

          { id: "voss_permit", topic: "land_use_permit", priority: 25, mood: "guarded", text: "You don't have one, which technically makes you a trespasser. Pull [work_offer|work] until the barge gets here and I'll look the other way.", action: "HUB" },
          { id: "voss_john", topic: "john_shack", priority: 25, mood: "pissed", text: "That stubborn Navy squatter out by the south rocks? Haven't had time to serve him an eviction notice. Stay away from him.", action: "HUB" },
          { id: "voss_kuluk_bay", topic: "kuluk_bay", priority: 20, mood: "tired", text: "Pier Three's half underwater. Stay out of the dock sheds unless I tell you otherwise.", action: "HUB" },
          { id: "voss_bering_theater", topic: "bering_theater", priority: 20, mood: "tired", text: "Shut down years ago. [maren_lind|Maren Lind] squats near the alley behind it. Don't let her talk you into anything stupid.", action: "HUB" },
          { id: "voss_acorp", topic: "acorp", priority: 20, mood: "guarded", text: "We own the land transfer, the docks, and every roof still standing. Until the barge docks, my signature is your only ride home.", action: "HUB" },
          { id: "voss_ray_doyle", topic: "ray_doyle", priority: 20, mood: "tired", text: "Old Navy holdover down at the motor pool. Won't sign off on Gen Two just to spite me.", action: "HUB" },
          { id: "voss_maren_lind", topic: "maren_lind", priority: 20, mood: "guarded", text: "Hangs around the [bering_theater|Bering Theater] with a soldering iron. If my [atct_tower|tower] radio's missing parts, ten bucks says she's got 'em.", action: "HUB" },
          { id: "voss_atct_tower", topic: "atct_tower", priority: 20, mood: "tired", text: "Tower beacon went dead Tuesday. Haven't had a body free to check whether it's a fuse or theft.", action: "HUB" },
          { id: "voss_work_offer", topic: "work_offer", priority: 25, goto: "work_briefing" },

          // Taboo
          {
            id: "voss_manifest_burned_sever",
            topic: "manifest_14",
            priority: 95,
            when: { topicBurned: "manifest_14" },
            mood: "pissed",
            effects: { severNpc: true, setFlag: "word_spread_aleut_suspicious" },
            text: "I told you to drop Manifest Fourteen. We're done. Don't expect a berth on that barge.",
            action: "END",
          },
          { id: "voss_manifest_trusted", topic: "manifest_14", priority: 65, when: { minDisp: 20 }, goto: "trusted_manifest" },
          { id: "voss_manifest_interrogate", topic: "manifest_14", priority: 50, goto: "interrogate_manifest" },

          // Items
          { id: "voss_item_manifest", topic: "ITEM:manifest_14_carbon", priority: 70, goto: "interrogate_manifest" },
          {
            id: "voss_item_signoff",
            topic: "ITEM:doyle_signoff",
            priority: 60,
            mood: "neutral",
            effects: { removeItem: "doyle_signoff", disp: 22, rep: { aleut_corp: 15 }, addFact: "harlan_barge_berth", note: "Harlan logged your name on the supply barge manifest.", noteKind: "good" },
            text: "Well I'll be damned. You got Doyle to sign it. Alright — you pulled your weight. You're on the barge roster.",
            action: "HUB",
          },
          { id: "voss_item_tag", topic: "ITEM:transceiver_tag", priority: 60, goto: "voss_tag_handed" },
        ],

        exchanges: {
          first_meeting: {
            start: {
              mood: "guarded",
              effects: { setFlag: "met_harlan" },
              text: "Who the fuck are you? Nobody radioed a boat coming into [kuluk_bay|Kuluk Bay].",
              _pos: { x: 50, y: 120 },
              choices: [
                { text: "Charter went down off the rocks. You run Acorp here?", effects: { disp: 6 }, next: "pragmatic" },
                { text: "Relax, pal. Nice way to greet a guy who swam in.", effects: { disp: -10, patience: -1 }, next: "hostile_check" },
              ],
            },
            hostile_check: {
              mood: "pissed",
              text: "Don't 'pal' me. This is private [acorp|Acorp] land and you don't have a [land_use_permit|permit]. Tell me why you're here or get out.",
              _pos: { x: 450, y: 20 },
              choices: [
                { text: "Easy. Just need a bunk and a way off the island.", next: "pragmatic" },
                { text: "Forget it.", effects: { disp: -15 }, next: "END" },
              ],
            },
            pragmatic: {
              mood: "tired",
              effects: { addFact: ["work_offer", "ray_doyle", "atct_tower"] },
              text: "Supply barge isn't due for three weeks, and I don't feed strays. Get [ray_doyle|Doyle] to sign off on Gen Two, or check why the [atct_tower|tower] beacon died, and I'll put you on the roster.",
              _pos: { x: 450, y: 270 },
              choices: [
                { text: "Fair enough. I'll look into it.", effects: { disp: 5 }, next: "HUB" },
                { text: "Got a few questions first.", next: "HUB" },
              ],
            },
          },

          work_briefing: {
            start: {
              mood: "neutral",
              text: "Get [ray_doyle|Doyle]'s Gen Two sign-off slip, or tell me why the [atct_tower|ATCT Tower] VHF beacon died. Bring proof.",
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "Already checked the tower — someone unscrewed the VHF board cleanly.", tag: "Observation", when: { hasFact: "saw_stripped_radio" }, effects: { disp: 10 }, next: "suspect_maren" },
                { text: "I'll check them out.", next: "HUB" },
              ],
            },
            suspect_maren: {
              mood: "guarded",
              text: "That's [maren_lind|Maren Lind] over by the [bering_theater|Bering Theater]. Bring me proof it was her and you've got your berth.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Understood.", next: "HUB" }],
            },
          },

          interrogate_manifest: {
            start: {
              mood: "pissed",
              effects: { disp: -15, patience: -2 },
              text: "Hold on. Where the fuck did you hear 'Manifest Fourteen'? You been poking around the [north_fence|North Fence]?",
              _pos: { x: 40, y: 140 },
              choices: [
                { text: "Saw a torn stencil by the seawall. Forget I asked.", effects: { burnTopic: "manifest_14" }, ignorePatience: true, next: "warn_off" },
                {
                  text: "Ray Doyle at the garage mentioned it.",
                  tag: "Rat Out Source",
                  when: { hasFact: "doyle_leaked_manifest" },
                  effects: { disp: 10, patience: 1, setFlag: "harlan_knows_doyle_talked", burnTopic: "manifest_14", note: "You burned Ray Doyle to save yourself.", noteKind: "danger" },
                  ignorePatience: true,
                  next: "rat_out_doyle",
                },
                {
                  text: "Found the signed pink copy in the Pier 3 shed.",
                  tag: "Physical Proof",
                  when: { hasItem: "manifest_14_carbon" },
                  ignorePatience: true,
                  next: "cornered",
                },
                {
                  text: "None of your business. What's on that manifest?",
                  effects: { disp: -40, severNpc: true, setFlag: "word_spread_aleut_suspicious" },
                  ignorePatience: true,
                  next: "severed_out",
                },
              ],
            },
            warn_off: {
              mood: "guarded",
              text: "Leave washed-up stencils alone. Bring it up again and you're sleeping in the tundra.",
              _pos: { x: 460, y: 20 },
              choices: [{ text: "Dropping it.", next: "HUB" }],
            },
            rat_out_doyle: {
              mood: "guarded",
              text: "Doyle. Of course that bitter bastard couldn't shut up. Stay off the docks and don't mention that number again.",
              _pos: { x: 460, y: 210 },
              choices: [{ text: "Won't come up again.", next: "HUB" }],
            },
            cornered: {
              mood: "tired",
              effects: { addFact: "harlan_admitted_manifest" },
              text: "...Shit. Close the door. Fourteen crates of abandoned Navy telemetry behind the North Fence. We're moving them before the federal audit freezes winter fuel funding. Want a barge berth to forget you saw that sheet?",
              _pos: { x: 460, y: 400 },
              choices: [
                {
                  text: "Deal. Put me on the barge and the sheet's yours.",
                  effects: { removeItem: "manifest_14_carbon", disp: 5, addFact: "harlan_barge_berth", note: "Secured supply barge berth.", noteKind: "good" },
                  next: "HUB",
                },
                { text: "Keeping it as insurance for now.", effects: { disp: -15, setFlag: "word_spread_aleut_suspicious" }, next: "END" },
              ],
            },
            severed_out: {
              mood: "pissed",
              text: "Get the fuck out of my office. Right now. Word's going out to the docks — nobody lifts a finger for you.",
              _pos: { x: 460, y: 620 },
              choices: [{ text: "[Leave]", next: "END" }],
            },
          },

          trusted_manifest: {
            start: {
              mood: "tired",
              effects: { addFact: "harlan_admitted_manifest" },
              text: "You proved you're not a liability, so straight up: fourteen crates of surplus Navy telemetry behind the [north_fence|North Fence]. Off-book salvage to fund winter fuel. Keep it under your hat.",
              _pos: { x: 60, y: 120 },
              choices: [{ text: "Won't leave this room.", effects: { disp: 8 }, next: "HUB" }],
            },
          },

          voss_tag_handed: {
            start: {
              mood: "guarded",
              text: "'M.L.' scratched into the backing. Maren really is tapping my dock frequency. Trade it for your barge berth?",
              _pos: { x: 60, y: 120 },
              choices: [
                {
                  text: "Take it. Put me on the roster.",
                  effects: { removeItem: "transceiver_tag", disp: 20, addFact: "harlan_barge_berth", setFlag: "voss_knows_maren_stole_radio", note: "Snitched Maren's tag for a barge berth.", noteKind: "good" },
                  next: "HUB",
                },
                { text: "Hanging onto it for now.", next: "HUB" },
              ],
            },
          },
        },
      },

      // =====================================================================
      // 3. RAY DOYLE — Ex-Navy Generator Mechanic
      // =====================================================================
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
        patienceCutoffLine: "Got a diesel half-torn apart here, kid. Beat it before I lose my temper.",
        severCutoffLine: "Get out of my garage before I throw a three-quarter wrench at your head.",

        rules: [
          { id: "doyle_greet_severed", topic: "GREETING", priority: 100, when: { status: "Severed" }, mood: "pissed", text: "Out. Now. I don't talk to rats or suits.", action: "END" },
          { id: "doyle_greet_betrayed", topic: "GREETING", priority: 95, when: { hasFlag: "harlan_knows_doyle_talked", lacksFlag: "doyle_confronted_rat" }, goto: "doyle_betrayed" },
          { id: "doyle_greet_first", topic: "GREETING", priority: 80, when: { lacksFlag: "met_doyle" }, goto: "first_meeting" },
          { id: "doyle_greet_voss_susp", topic: "GREETING", priority: 60, when: { hasFlag: "word_spread_aleut_suspicious", lacksFlag: "doyle_laughed" }, mood: "amused", effects: { disp: 12, setFlag: "doyle_laughed" }, text: "Ha! Already heard you pissed off [harlan_voss|Harlan Voss]. You might not be useless after all.", action: "HUB" },
          { id: "doyle_greet_default", topic: "GREETING", priority: 10, mood: "neutral", text: "Yeah? Make it quick, gaskets aren't gonna scrape themselves.", action: "HUB" },

          { id: "doyle_john", topic: "john_shack", priority: 25, mood: "amused", text: "Old John out on the rocks? Smartest bastard on Adak. Doesn't pay rent, doesn't answer to Acorp.", action: "HUB" },
          { id: "doyle_acorp_trusted", topic: "acorp", priority: 45, when: { minDisp: 10 }, goto: "leak_manifest" },
          { id: "doyle_acorp_wary", topic: "acorp", priority: 20, mood: "guarded", text: "They sign the checks now. That's all I'm saying till I know whose side you're on.", action: "HUB" },
          { id: "doyle_work_offer", topic: "work_offer", priority: 35, when: { lacksFlag: "gave_doyle_signoff" }, goto: "generator_signoff" },
          { id: "doyle_maren", topic: "maren_lind", priority: 25, mood: "neutral", text: "Lives near the [bering_theater|Bering Theater]. Good kid, ice in her veins. If Voss burns you, talk to her.", action: "HUB" },
          { id: "doyle_item_rations", topic: "ITEM:navy_rations", priority: 65, goto: "doyle_coffee_trade" },
        ],

        exchanges: {
          first_meeting: {
            start: {
              mood: "guarded",
              effects: { setFlag: "met_doyle" },
              text: "Door's shut for a reason. You one of [harlan_voss|Voss]'s clipboard boys, or did the tide just spit you out?",
              _pos: { x: 50, y: 120 },
              choices: [
                { text: "Tide spat me out. I don't work for Voss.", effects: { disp: 10 }, next: "warmed" },
                { text: "Voss sent me for your Gen Two sign-off.", effects: { disp: -10, patience: -1 }, next: "anti_suit" },
              ],
            },
            anti_suit: {
              mood: "pissed",
              text: "Figures. Sends the shipwrecked stray instead of walking down here himself. Tell him I sign when I get fresh injectors.",
              _pos: { x: 440, y: 40 },
              choices: [
                { text: "Not his errand boy. Just trying to get off the island.", effects: { disp: 8 }, next: "warmed" },
                { text: "Just sign the damn slip.", effects: { disp: -15, patience: -2 }, next: "HUB" },
              ],
            },
            warmed: {
              mood: "amused",
              text: "Heh. Rough landing. Name's Doyle. Used to keep the Navy's diesels humming before [acorp|Acorp] took the keys.",
              _pos: { x: 440, y: 260 },
              choices: [{ text: "Good to meet you, Doyle.", next: "HUB" }],
            },
          },
          generator_signoff: {
            start: {
              mood: "guarded",
              text: "Generator's fine — I'm holding the paper to make Harlan sweat. Why should I bail him out?",
              _pos: { x: 60, y: 120 },
              choices: [
                {
                  text: "Trade you a sealed 1991 USGI ration pack with the coffee intact.",
                  tag: "Barter",
                  when: { hasItem: "navy_rations" },
                  effects: { removeItem: "navy_rations", addItem: "doyle_signoff", disp: 15, setFlag: "gave_doyle_signoff" },
                  next: "coffee_deal",
                },
                { text: "Forget it for now.", next: "HUB" },
              ],
            },
            coffee_deal: {
              mood: "amused",
              text: "Real freeze-dried Navy coffee?! Take the damn slip. Tell Harlan I'm still waiting on injectors.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Pleasure doing business.", next: "HUB" }],
            },
          },
          doyle_coffee_trade: {
            start: {
              mood: "amused",
              text: "Hold everything — is that a 1991 Cold-Weather Ration? Still got the coffee packet inside?",
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "All yours. Figured you could use real coffee.", effects: { removeItem: "navy_rations", disp: 18 }, next: "HUB" },
                { text: "Trade it for your Gen Two sign-off.", when: { lacksFlag: "gave_doyle_signoff" }, effects: { removeItem: "navy_rations", addItem: "doyle_signoff", disp: 12, setFlag: "gave_doyle_signoff" }, next: "HUB" },
              ],
            },
          },
          leak_manifest: {
            start: {
              mood: "guarded",
              effects: { addFact: ["manifest_14", "north_fence", "doyle_leaked_manifest"] },
              text: "Keep this quiet. Voss is moving fourteen crates of Navy telemetry off-book — [manifest_14|Manifest 14] — stashed behind the [north_fence|North Fence]. Don't drop that name in his office cold or he'll cut you loose.",
              _pos: { x: 60, y: 120 },
              choices: [{ text: "Got it. I'll check Pier 3 for paper proof.", next: "HUB" }],
            },
          },
          doyle_betrayed: {
            start: {
              mood: "pissed",
              effects: { setFlag: "doyle_confronted_rat", disp: -35, patience: -2 },
              text: "You little son of a bitch. Voss pulled my winter contract — said the new guy told him I leaked Manifest Fourteen!",
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "I gave him a name to get off his radar so I could grab his signed copy. Look.", tag: "Proof", when: { hasItem: "manifest_14_carbon" }, effects: { disp: 20, patience: 2 }, ignorePatience: true, next: "forgiven" },
                { text: "He cornered me, Doyle. Sorry.", effects: { severNpc: true }, ignorePatience: true, next: "END" },
              ],
            },
            forgiven: {
              mood: "guarded",
              text: "...Goddammit. Take that sheet to [maren_lind|Maren Lind]. And never drop my name in Voss's office again.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Won't happen again.", next: "HUB" }],
            },
          },
        },
      },

      // =====================================================================
      // 4. MAREN LIND — Harbor Radio Tech / Safety Valve
      // =====================================================================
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
        patienceCutoffLine: "You're burning my battery light. Come back with something concrete to trade.",
        severCutoffLine: "Door's behind you. Don't knock on my shack again.",

        rules: [
          { id: "maren_greet_severed", topic: "GREETING", priority: 100, when: { status: "Severed" }, mood: "pissed", text: "I don't deal with snitches or tourists. Keep walking.", action: "END" },
          { id: "maren_greet_snitched", topic: "GREETING", priority: 95, when: { hasFlag: "voss_knows_maren_stole_radio" }, mood: "pissed", effects: { severNpc: true }, text: "Voss pulled my harbor pass because somebody handed him a serial tag from the tower. Get off my porch.", action: "END" },
          { id: "maren_greet_voss_burned", topic: "GREETING", priority: 85, when: { hasFlag: "word_spread_aleut_suspicious", lacksFlag: "met_maren" }, goto: "first_meeting_burned_voss" },
          { id: "maren_greet_first", topic: "GREETING", priority: 75, when: { lacksFlag: "met_maren" }, goto: "first_meeting" },
          { id: "maren_greet_default", topic: "GREETING", priority: 10, mood: "neutral", text: "Shut the door — you're letting the fog in. What have you got?", action: "HUB" },

          { id: "maren_atct", topic: "atct_tower", priority: 50, when: { hasFact: "saw_stripped_radio" }, goto: "confront_transceiver" },
          { id: "maren_manifest", topic: "manifest_14", priority: 45, goto: "maren_manifest_talk" },
          { id: "maren_item_tag", topic: "ITEM:transceiver_tag", priority: 70, goto: "confront_transceiver" },
          { id: "maren_item_manifest", topic: "ITEM:manifest_14_carbon", priority: 75, goto: "maren_manifest_talk" },
        ],

        exchanges: {
          first_meeting: {
            start: {
              mood: "guarded",
              effects: { setFlag: "met_maren" },
              text: "You're the guy who washed in off [kuluk_bay|Kuluk Bay]. You working for [harlan_voss|Harlan Voss]?",
              _pos: { x: 50, y: 120 },
              choices: [
                { text: "Not working for anyone. Just trying to get off Adak.", effects: { disp: 6 }, next: "neutral_in" },
                { text: "Relax, I'm not here for your radio gear.", effects: { disp: -8, patience: -1 }, next: "HUB" },
              ],
            },
            neutral_in: {
              mood: "neutral",
              text: "Good. Name's Maren. I trade straight — information for information, no charity.",
              _pos: { x: 450, y: 120 },
              choices: [{ text: "Fair enough.", next: "HUB" }],
            },
          },
          first_meeting_burned_voss: {
            start: {
              mood: "warm",
              effects: { setFlag: "met_maren", disp: 12 },
              text: "Word travels fast on a wet rock. Heard you already pissed off [harlan_voss|Harlan Voss]. Bring me paper proof of [manifest_14|Manifest 14] and I'll get you on a private crabber four days ahead of his barge.",
              _pos: { x: 60, y: 120 },
              choices: [{ text: "Now we're talking.", next: "HUB" }],
            },
          },
          confront_transceiver: {
            start: {
              mood: "guarded",
              text: "So you saw the stripped VHF rack at the [atct_tower|ATCT Tower]. Playing hero for Voss?",
              _pos: { x: 60, y: 120 },
              choices: [
                { text: "Found your 'M.L.' tag — didn't show Voss. What are you listening for?", tag: "Proof", when: { hasItem: "transceiver_tag" }, effects: { disp: 15, addFact: "manifest_14" }, next: "opens_up" },
                { text: "Hand it back or I take it to Voss.", effects: { disp: -25, patience: -2 }, next: "END" },
              ],
            },
            opens_up: {
              mood: "warm",
              text: "Sharp eyes. I'm copying Voss's private barge frequency — [manifest_14|Manifest 14]. Bring me paper with his signature and you get a bunk on the 'Bering Star' crabber.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "Deal.", next: "HUB" }],
            },
          },
          maren_manifest_talk: {
            start: {
              mood: "guarded",
              text: "Manifest Fourteen? What do you actually have?",
              _pos: { x: 60, y: 120 },
              choices: [
                {
                  text: "Signed pink carbon copy from Pier 3. Trade for a crabber berth?",
                  tag: "Trade Proof",
                  when: { hasItem: "manifest_14_carbon" },
                  effects: { removeItem: "manifest_14_carbon", disp: 25, addFact: "maren_crabber_berth", note: "Secured berth on Maren's crabber!", noteKind: "good" },
                  next: "closed",
                },
                { text: "Still looking for hard paper.", next: "HUB" },
              ],
            },
            closed: {
              mood: "warm",
              text: "Done. Keep your pack dry till Friday — we cast off four days before Voss's barge.",
              _pos: { x: 460, y: 120 },
              choices: [{ text: "See you at the pier.", next: "HUB" }],
            },
          },
        },
      },
    },
  };
}

export const ADAK_SCENARIO = createDefaultScenario();
