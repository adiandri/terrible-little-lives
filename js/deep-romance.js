// Deep Romance, Polycule & Haunted Household Expansion for Terrible Little Lives
// Self-contained drop-in expansion module hooking into TerribleGame, Kin, Subsystems & TerribleNet

(function () {
  'use strict';

  function clamp(val, min = 0, max = 100) {
    return Math.max(min, Math.min(max, Math.round(Number(val) || 0)));
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ============================================================================
  // 1. CONSTANTS & CATALOGS (GOTHIC-MODERN ROMANCE & HOUSEHOLD)
  // ============================================================================
  const ATTACHMENT_STYLES = {
    secure:     { id: 'secure',     label: 'Secure',        badge: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10', desc: 'Communicates calmly; forgiving of minor misunderstandings.' },
    anxious:    { id: 'anxious',    label: 'Anxious',       badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10',       desc: 'Craves constant reassurance; suspicion rises quickly if neglected.' },
    avoidant:   { id: 'avoidant',   label: 'Avoidant',      badge: 'text-sky-300 border-sky-500/30 bg-sky-500/10',             desc: 'Values autonomy and separate spaces; dislikes clinginess.' },
    possessive: { id: 'possessive', label: 'Possessive',    badge: 'text-rose-400 border-rose-500/30 bg-rose-500/10',          desc: 'Fiercely territorial; snoops phones and despises rivals.' },
    obsessive:  { id: 'obsessive',  label: 'Veil-Obsessed', badge: 'text-purple-300 border-purple-500/40 bg-purple-950/40',    desc: 'Drawn to occult blood-vows, midnight vigils, and uncanny devotion.' }
  };

  const TURN_ONS = [
    { id: 'words',      label: 'Whispered Praise & Letters' },
    { id: 'gifts',      label: 'Lavish Relics & Spoiling' },
    { id: 'danger',     label: 'Thrill, Crime & Danger' },
    { id: 'domestic',   label: 'Cozy Hearth & Home Cooking' },
    { id: 'power',      label: 'Ambition, Prestige & Control' },
    { id: 'occultism',  label: 'Candlelit Occult Rites' }
  ];

  const DEALBREAKERS = [
    { id: 'cheating',          label: 'Infidelity & Secret Lovers' },
    { id: 'financial_secrecy', label: 'Siphoning & Hidden Debts' },
    { id: 'messy_home',        label: 'Neglected / Squalid Quarters' },
    { id: 'neglect',           label: 'Cold Emotional Neglect' }
  ];

  const AGREEMENTS = {
    monogamous: { id: 'monogamous', label: 'Monogamous Vow',        desc: 'Exclusive 1-on-1 fidelity. Other lovers are treated as affairs.' },
    open:       { id: 'open',       label: 'Open Arrangement',      desc: 'Outside flings permitted if disclosed; secret hiding still hurts trust.' },
    poly:       { id: 'poly',       label: 'Polyamorous Network',   desc: 'Multiple loving bonds with metamour harmony and group dates.' },
    coven:      { id: 'coven',      label: 'Coven Blood-Pact',      desc: 'Esoteric multi-partner household bound by shilling oaths and shared ritual.' }
  };

  const HOUSEHOLD_UPGRADES = {
    king_bed:       { id: 'king_bed',       name: 'Carved King Canopy Bed',       cost: 1800, shillings: 0, desc: '+5% annual Passion & Comfort with cohabitating partners.' },
    smart_lock:     { id: 'smart_lock',     name: 'Smart Lock & Silver Ward',     cost: 950,  shillings: 1, desc: 'Logs every midnight entry/exit; catches affairs or intruders.' },
    hidden_cam:     { id: 'hidden_cam',     name: 'Two-Way Scrying Mirror / Cam', cost: 1400, shillings: 2, desc: 'Secretly records parlor activity; catches partner misconduct.' },
    soundproof:     { id: 'soundproof',     name: 'Soundproof Velvet Master Suite', cost: 2600, shillings: 0, desc: 'Boosts Passion and shields late-night trysts from neighbors.' },
    poly_suite:     { id: 'poly_suite',     name: 'Polycule Guest Wing',          cost: 4200, shillings: 0, desc: 'Prevents crowding stress when 2+ partners cohabitate.' },
    private_study:  { id: 'private_study',  name: 'Locked Alibi Study',           cost: 2100, shillings: 0, desc: 'Reduces partner phone-snooping odds by 45%.' }
  };

  // ============================================================================
  // 2. STATE INITIALIZERS (PARTNER `dr` & CHARACTER `deepRomance`)
  // ============================================================================
  function ensureCharacterRomanceState(character) {
    if (!character) return null;
    if (!character.deepRomance) {
      character.deepRomance = {
        burnerPhone: {
          owned: false,
          encrypted: true,
          lockScreenPreview: false,
          compromised: false
        },
        household: {
          cleanliness: 78,
          comfort: 65,
          privacy: 60,
          security: 55,
          sleepingSetup: 'shared_bed', // 'shared_bed' | 'separate_rooms' | 'poly_rotation'
          visitorRule: 'ask_first',    // 'welcome' | 'ask_first' | 'no_overnights'
          splitBills: true,
          upgrades: {},
          lockLogs: [],
          roommateExIds: [],
          jointAccount: {
            open: false,
            balance: 0,
            shillingsBalance: 0,
            playerSiphonedTotal: 0,
            partnerSiphonedUnnoticed: 0,
            partnerSiphonerName: null
          }
        },
        polycule: {
          isTriad: false,
          harmonyMatrix: {} // "idA__idB": 0..100
        },
        coupleChannel: {
          active: false,
          name: '',
          partnerIds: [],
          followers: 0,
          revenueSplit: '50_50', // '50_50' | 'joint_vault' | 'all_mine'
          totalEarned: 0,
          spicyTier: false,
          pendingCustodyExId: null,
          postsCount: 0
        }
      };
    }
    return character.deepRomance;
  }

  function ensurePartnerDR(person, character) {
    if (!person) return null;
    if (!person.dr) {
      const attachKeys = Object.keys(ATTACHMENT_STYLES);
      const isEntity = person.entityType && person.entityType !== 'human';
      const styleKey = isEntity && Math.random() < 0.6 ? 'obsessive' : pick(attachKeys);
      const turnOn = isEntity && Math.random() < 0.5 ? TURN_ONS[5] : pick(TURN_ONS);
      const dealbreaker = pick(DEALBREAKERS);
      const isSecret = person.role === 'Secret Lover' || !!person.isSecretAffair;

      person.dr = {
        trust: isSecret ? 58 : clamp((person.relationship || 70) + Math.floor(Math.random() * 12) - 4),
        trustCap: 100, // Drops to 50 after caught betrayal until therapy/lethean rite
        passion: clamp(65 + Math.floor(Math.random() * 25)),
        satisfaction: clamp((person.relationship || 68) + Math.floor(Math.random() * 10) - 5),
        suspicion: isSecret ? 18 : (person.suspicion || 0),
        attachment: styleKey,
        turnOnId: turnOn.id,
        turnOnLabel: turnOn.label,
        turnOnKnown: false,
        dealbreakerId: dealbreaker.id,
        dealbreakerLabel: dealbreaker.label,
        dealbreakerKnown: false,
        agreement: (character && character.stats && character.stats.occult >= 45 && isEntity) ? 'coven' : 'monogamous',
        isSecretAffair: isSecret,
        useBurner: isSecret,
        yearsLowPassion: 0,
        betrayalCount: 0,
        sharedPetIds: [],
        messages: [],
        lastSiphonedYear: null
      };
    }
    return person.dr;
  }

  function getActiveLovers(character) {
    if (!character || !character.kin || !character.kin.lovers) return [];
    return character.kin.lovers.filter(l => l.alive && !String(l.role || '').includes('Ex'));
  }

  function getCohabitatingLovers(character) {
    return getActiveLovers(character).filter(l => l.cohabitating || l.married);
  }

  function getMetamourKey(idA, idB) {
    return [idA, idB].sort().join('__');
  }

  function getMetamourHarmony(character, idA, idB) {
    const sys = ensureCharacterRomanceState(character);
    const key = getMetamourKey(idA, idB);
    if (sys.polycule.harmonyMatrix[key] === undefined) {
      sys.polycule.harmonyMatrix[key] = 52 + Math.floor(Math.random() * 24);
    }
    return sys.polycule.harmonyMatrix[key];
  }

  function setMetamourHarmony(character, idA, idB, val) {
    const sys = ensureCharacterRomanceState(character);
    const key = getMetamourKey(idA, idB);
    sys.polycule.harmonyMatrix[key] = clamp(val);
    return sys.polycule.harmonyMatrix[key];
  }

  function logAndFeedback(game, logLine, modalCfg) {
    if (logLine && game.logs && game.logs.length > 0) {
      game.logs[game.logs.length - 1].entries.push(logLine);
    }
    game.renderAll();
    game.saveGame();
    if (modalCfg) {
      game.openFeedbackModal(modalCfg);
    }
  }

  // ============================================================================
  // 3. PARTNER DOSSIER UI INJECTION (4-BAR DYNAMICS, INTIMACY, AGREEMENTS, TEXTS)
  // ============================================================================
  function renderPartnerDeepRomanceHTML(person, character) {
    if (!person || person.category !== 'lover') return '';
    const dr = ensurePartnerDR(person, character);
    const sys = ensureCharacterRomanceState(character);
    const attach = ATTACHMENT_STYLES[dr.attachment] || ATTACHMENT_STYLES.secure;
    const agr = AGREEMENTS[dr.agreement] || AGREEMENTS.monogamous;
    const isEx = String(person.role || '').includes('Ex');
    const isRoommateEx = sys.household.roommateExIds.includes(person.id);

    const barHtml = (label, val, colorClass, capNote = '') => `
      <div class="space-y-1">
        <div class="flex justify-between text-[9.5px] font-mono">
          <span class="text-dust uppercase">${label}${capNote}</span>
          <span class="font-bold text-parchment">${clamp(val)}%</span>
        </div>
        <div class="w-full h-1.5 bg-trackbg rounded-full overflow-hidden border border-leadborder/50">
          <div class="h-full ${colorClass} rounded-full transition-all duration-300" style="width:${clamp(val)}%"></div>
        </div>
      </div>
    `;

    const recentMsgs = (dr.messages || []).slice(-3).map(m => `
      <div class="text-[10px] font-mono px-2.5 py-1.5 rounded-lg border ${
        m.sender === 'you'
          ? 'bg-rose-950/25 border-rose-500/30 text-parchment ml-4'
          : 'bg-slatecard border-leadborder text-dust mr-4'
      }">
        <span class="text-[8.5px] uppercase tracking-wider opacity-70 block">${m.sender === 'you' ? (dr.useBurner ? 'You (Encrypted Burner)' : 'You') : person.name}</span>
        ${m.text}
      </div>
    `).join('');

    return `
      <div id="tll-deep-romance-panel" class="mt-2.5 pt-2.5 border-t border-leadborder/70 space-y-2.5">
        <!-- Badges Row -->
        <div class="flex flex-wrap items-center justify-between gap-1.5">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[9px] font-mono px-2 py-0.5 rounded-full border font-bold ${attach.badge}">
              Attachment: ${attach.label}
            </span>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded-full border border-purple-500/35 bg-purple-500/10 text-purple-300 font-bold">
              ${agr.label}
            </span>
            ${dr.isSecretAffair ? `<span class="text-[9px] font-mono px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-500/15 text-rose-300 font-bold">Secret Affair</span>` : ''}
            ${dr.yearsLowPassion >= 2 ? `<span class="text-[9px] font-mono px-2 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-300 font-bold">Dead Bedroom</span>` : ''}
            ${dr.trustCap < 100 ? `<span class="text-[9px] font-mono px-2 py-0.5 rounded-full border border-red-500/40 bg-red-500/15 text-red-300 font-bold">Betrayal Scar (Max ${dr.trustCap}% Trust)</span>` : ''}
          </div>
        </div>

        <!-- 4-Pillar Bars -->
        <div class="grid grid-cols-2 gap-x-3 gap-y-2 bg-inputbg/90 p-2.5 rounded-xl border border-leadborder">
          ${barHtml('Trust', dr.trust, 'bg-emerald-500', dr.trustCap < 100 ? ` (Cap ${dr.trustCap}%)` : '')}
          ${barHtml('Passion', dr.passion, 'bg-rose-500')}
          ${barHtml('Satisfaction', dr.satisfaction, 'bg-amber-400')}
          ${barHtml('Suspicion', dr.suspicion, dr.suspicion >= 60 ? 'bg-red-500' : 'bg-purple-400')}
        </div>

        <!-- Turn-On & Dealbreaker Discovery -->
        <div class="grid grid-cols-2 gap-2 text-[10px] font-mono">
          <div class="p-2 rounded-lg bg-inputbg border border-leadborder">
            <span class="text-[8.5px] uppercase text-dust block">Turn-On</span>
            <strong class="text-rose-300">${dr.turnOnKnown ? dr.turnOnLabel : '??? (Undiscovered)'}</strong>
          </div>
          <div class="p-2 rounded-lg bg-inputbg border border-leadborder">
            <span class="text-[8.5px] uppercase text-dust block">Dealbreaker</span>
            <strong class="text-amber-300">${dr.dealbreakerKnown ? dr.dealbreakerLabel : '??? (Ask Boundaries)'}</strong>
          </div>
        </div>

        ${isRoommateEx ? `
          <div class="p-2.5 rounded-xl border border-amber-500/45 bg-amber-950/25 space-y-2">
            <div class="flex items-center justify-between">
              <strong class="font-serif text-xs text-amber-200">Awkward Roommate Ex!</strong>
              <span class="text-[9px] font-mono text-amber-300">Still in your quarters</span>
            </div>
            <p class="text-[10px] text-dust">Even after breaking up, ${person.name} still has keys and furniture in your apartment.</p>
            <div class="grid grid-cols-3 gap-1.5">
              <button data-dr-ex="ask_leave" class="p-1.5 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-parchment">Ask to Move Out</button>
              <button data-dr-ex="buyout" class="p-1.5 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-emerald-300">Buy Out ($600)</button>
              <button data-dr-ex="change_locks" class="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/40 text-[9.5px] font-serif font-bold text-rose-300">Change Locks ($150)</button>
            </div>
          </div>
        ` : ''}

        ${!isEx ? `
          <!-- Interactive Deep Romance Submenu Tabs -->
          <div class="space-y-2 pt-1">
            <div class="grid grid-cols-4 gap-1 bg-inputbg p-1 rounded-xl border border-leadborder text-[10px] font-serif font-bold">
              <button data-dr-tab="intimacy" class="dr-subtab py-1.5 rounded-lg bg-slatecard text-rose-300 border border-leadborder">Intimacy</button>
              <button data-dr-tab="bond" class="dr-subtab py-1.5 rounded-lg text-dust hover:text-parchment">Dynamics</button>
              <button data-dr-tab="agreements" class="dr-subtab py-1.5 rounded-lg text-dust hover:text-parchment">Pacts</button>
              <button data-dr-tab="burner" class="dr-subtab py-1.5 rounded-lg text-dust hover:text-parchment">Phone</button>
            </div>

            <!-- Panel 1: Intimacy -->
            <div data-dr-pane="intimacy" class="grid grid-cols-2 gap-1.5">
              <button data-dr-act="intimacy_sweet" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Tender Night</strong>
                <span class="text-[9.5px] text-emerald-400 font-mono">+Trust · +Satisfaction</span>
              </button>
              <button data-dr-act="intimacy_passionate" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Passionate Tryst</strong>
                <span class="text-[9.5px] text-rose-400 font-mono">+Passion · Heals Dead Bed</span>
              </button>
              <button data-dr-act="intimacy_turnon" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">${dr.turnOnKnown ? `Indulge: ${dr.turnOnLabel}` : 'Explore Turn-Ons'}</strong>
                <span class="text-[9.5px] text-amber-300 font-mono">++Passion · Discover Spark</span>
              </button>
              <button data-dr-act="intimacy_occult" class="p-2 rounded-xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-700/50 text-left">
                <strong class="block font-serif text-xs text-purple-200">Blood-Candle Communion</strong>
                <span class="text-[9.5px] text-shilling font-mono">++Passion · +Occult · +1 s.</span>
              </button>
            </div>

            <!-- Panel 2: Dynamics, Therapy & Suspicion -->
            <div data-dr-pane="bond" class="hidden grid grid-cols-2 gap-1.5">
              <button data-dr-act="cook_dinner" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Cook Candlelit Supper</strong>
                <span class="text-[9.5px] text-emerald-400 font-mono">+Satisfaction · +Passion</span>
              </button>
              <button data-dr-act="discuss_boundaries" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Discuss Boundaries</strong>
                <span class="text-[9.5px] text-sky-300 font-mono">Reveals Dealbreaker · +Trust</span>
              </button>
              <button data-dr-act="snoop_phone" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Snoop Partner's Phone</strong>
                <span class="text-[9.5px] text-amber-300 font-mono">Uncover secrets · Risk caught</span>
              </button>
              <button data-dr-act="accuse_cheating" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Confront / Accuse</strong>
                <span class="text-[9.5px] text-rose-400 font-mono">Test fidelity or spark fight</span>
              </button>
              <button data-dr-act="couples_therapy" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
                <strong class="block font-serif text-xs text-parchment">Couples Counseling ($250)</strong>
                <span class="text-[9.5px] text-emerald-300 font-mono">Lifts 50% Betrayal Cap</span>
              </button>
              <button data-dr-act="lethean_rite" class="p-2 rounded-xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-700/50 text-left">
                <strong class="block font-serif text-xs text-purple-200">Lethean Memory Rite (3 s.)</strong>
                <span class="text-[9.5px] text-shilling font-mono">Wipes Suspicion & Scars</span>
              </button>
            </div>

            <!-- Panel 3: Agreements & Secret Status -->
            <div data-dr-pane="agreements" class="hidden space-y-1.5">
              <div class="grid grid-cols-2 gap-1.5">
                ${Object.values(AGREEMENTS).map(a => `
                  <button data-dr-agree="${a.id}" class="p-2 rounded-xl border text-left transition-all ${
                    dr.agreement === a.id
                      ? 'bg-purple-950/40 border-purple-500/60 text-parchment'
                      : 'bg-inputbg hover:bg-cardhover border-leadborder text-dust'
                  }">
                    <strong class="block font-serif text-xs text-parchment">${dr.agreement === a.id ? '✓ ' : ''}${a.label}</strong>
                    <span class="text-[9px] font-mono leading-tight block mt-0.5">${a.desc}</span>
                  </button>
                `).join('')}
              </div>
              <button data-dr-act="toggle_secret" class="w-full p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-xs font-serif font-bold text-rose-300 flex items-center justify-between">
                <span>${dr.isSecretAffair ? 'Bring Secret Affair into Public Light' : 'Mark Relationship as Clandestine Affair'}</span>
                <span class="text-[9.5px] font-mono text-dust">${dr.isSecretAffair ? 'Public' : 'Secret'}</span>
              </button>
            </div>

            <!-- Panel 4: Phone & Burner Thread -->
            <div data-dr-pane="burner" class="hidden space-y-2">
              <div class="flex items-center justify-between bg-inputbg px-2.5 py-1.5 rounded-lg border border-leadborder text-[10px] font-mono">
                <span>Channel: <strong class="${dr.useBurner ? 'text-emerald-400' : 'text-amber-300'}">${dr.useBurner ? 'Encrypted Burner' : 'Main Phone'}</strong></span>
                <button data-dr-act="toggle_burner_route" class="px-2 py-0.5 rounded bg-slatecard border border-leadborder text-parchment hover:text-amber-300">
                  ${sys.burnerPhone.owned ? 'Switch Route' : 'Buy Burner ($150)'}
                </button>
              </div>
              <div class="space-y-1 max-h-28 overflow-y-auto custom-scroll p-1">
                ${recentMsgs || `<p class="text-[10px] text-dust italic text-center py-2">No messages in thread yet.</p>`}
              </div>
              <div class="grid grid-cols-4 gap-1">
                <button data-dr-msg="sweet" class="py-1.5 px-1 rounded-lg bg-inputbg hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-parchment">Sweet</button>
                <button data-dr-msg="flirty" class="py-1.5 px-1 rounded-lg bg-inputbg hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-rose-300">Flirty</button>
                <button data-dr-msg="spicy" class="py-1.5 px-1 rounded-lg bg-inputbg hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-amber-300">Spicy Pic</button>
                <button data-dr-msg="wipe" class="py-1.5 px-1 rounded-lg bg-rose-950/35 hover:bg-rose-900/50 border border-rose-500/40 text-[9.5px] font-serif font-bold text-rose-200">Wipe Log</button>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  // ============================================================================
  // 4. PARTNER DEEP ROMANCE ACTION HANDLERS
  // ============================================================================
  function handlePartnerDRAction(game, person, act) {
    const char = game.character;
    const dr = ensurePartnerDR(person, char);
    const sys = ensureCharacterRomanceState(char);

    let title = person.name;
    let body = '';
    const effects = {};

    const boostTrust = (amt) => {
      dr.trust = Math.min(dr.trustCap, clamp(dr.trust + amt));
    };

    if (act === 'intimacy_sweet') {
      boostTrust(7);
      dr.satisfaction = clamp(dr.satisfaction + 9);
      dr.passion = clamp(dr.passion + 6);
      person.relationship = clamp(person.relationship + 6);
      game.modifyStat('happiness', 5);
      game.modifyStat('sanity', 3);
      effects.Happiness = 5;
      effects.Sanity = 3;
      title = `Tender Night with ${person.name}`;
      body = `You spent a quiet, affectionate evening wrapped in blankets with ${person.name}, listening to rain against the windowpane (+7% Trust, +9% Satisfaction).`;
    } else if (act === 'intimacy_passionate') {
      dr.passion = clamp(dr.passion + 16);
      dr.satisfaction = clamp(dr.satisfaction + 10);
      dr.yearsLowPassion = 0;
      person.relationship = clamp(person.relationship + 7);
      if (sys.household.upgrades.soundproof) dr.passion = clamp(dr.passion + 5);
      game.modifyStat('happiness', 8);
      effects.Happiness = 8;
      title = `Passionate Night with ${person.name}`;
      body = `Sparks reignited behind closed doors with ${person.name}. Any lingering bedroom distance melted away (+16% Passion, +10% Satisfaction).`;
    } else if (act === 'intimacy_turnon') {
      dr.turnOnKnown = true;
      dr.passion = clamp(dr.passion + 22);
      dr.satisfaction = clamp(dr.satisfaction + 14);
      dr.yearsLowPassion = 0;
      person.relationship = clamp(person.relationship + 10);
      game.modifyStat('happiness', 10);
      effects.Happiness = 10;
      title = `Turn-On Ignited: ${dr.turnOnLabel}`;
      body = `You leaned directly into ${person.name}'s secret weakness for ${dr.turnOnLabel}. They were utterly breathless (+22% Passion, +14% Satisfaction).`;
    } else if (act === 'intimacy_occult') {
      dr.passion = clamp(dr.passion + 20);
      boostTrust(8);
      char.shillings = (char.shillings || 0) + 1;
      game.modifyStat('occult', 5);
      game.modifyStat('sanity', -2);
      effects.Occult = 5;
      effects.Sanity = -2;
      effects.shillings = 1;
      title = `Blood-Candle Communion`;
      body = `By the crimson glow of tallow candles, you and ${person.name} shared a whispered nocturnal rite that bound your pulses together (+20% Passion, +1 Shilling, +5% Occult).`;
    } else if (act === 'cook_dinner') {
      dr.satisfaction = clamp(dr.satisfaction + 12);
      dr.passion = clamp(dr.passion + 6);
      boostTrust(4);
      game.modifyStat('happiness', 4);
      effects.Happiness = 4;
      title = `Candlelit Supper for ${person.name}`;
      body = `You prepared a warm, aromatic dinner with red wine and dark chocolate. ${person.name} beamed across the table (+12% Satisfaction, +6% Passion).`;
    } else if (act === 'discuss_boundaries') {
      dr.dealbreakerKnown = true;
      dr.turnOnKnown = true;
      boostTrust(8);
      dr.suspicion = clamp(dr.suspicion - 10);
      title = `Heart-to-Heart on Boundaries`;
      body = `${person.name} opened up about their deepest desires and lines in the sand. Their Turn-On is "${dr.turnOnLabel}" and their Dealbreaker is "${dr.dealbreakerLabel}" (+8% Trust, -10% Suspicion).`;
    } else if (act === 'snoop_phone') {
      const catchOdds = sys.household.upgrades.private_study ? 0.20 : 0.40;
      if (Math.random() < 0.25) {
        dr.suspicion = clamp(dr.suspicion + 15);
        game.modifyStat('sanity', -2);
        effects.Sanity = -2;
        title = `Suspicious Thread Found!`;
        body = `While ${person.name} slept, you unlocked their phone and found deleted midnight messages with an unknown contact—plus a receipt from a pawnshop down by the docks!`;
      } else if (Math.random() < catchOdds) {
        dr.trust = clamp(dr.trust - 18);
        dr.satisfaction = clamp(dr.satisfaction - 12);
        title = `Caught Snooping!`;
        body = `${person.name} walked out of the hallway shadow and caught you scrolling through their private messages! "Don't you trust me?!" (-18% Trust, -12% Satisfaction).`;
      } else {
        title = `Phone Clean`;
        body = `You checked ${person.name}'s messages and call logs while they were in the shower. Nothing incriminating turned up.`;
      }
    } else if (act === 'accuse_cheating') {
      if ((person.fidelity || 70) < 48) {
        dr.trust = clamp(dr.trust - 20);
        person.relationship = clamp(person.relationship - 20);
        title = `Guilty Confession!`;
        body = `Cornered by your accusation, ${person.name} broke down and admitted to a clandestine tryst behind your back!`;
      } else {
        dr.trust = clamp(dr.trust - 15);
        dr.satisfaction = clamp(dr.satisfaction - 14);
        dr.suspicion = clamp(dr.suspicion + 12);
        title = `Bitter False Accusation`;
        body = `${person.name} stared at you in hurt disbelief: "I have been completely faithful to you, and you accuse me of sneaking around?!" (-15% Trust, -14% Satisfaction).`;
      }
    } else if (act === 'couples_therapy') {
      if ((char.money || 0) < 250) {
        title = `Requires $250`;
        body = `A licensed municipal couples counselor charges $250 per session.`;
      } else {
        char.money -= 250;
        dr.trustCap = 100;
        boostTrust(16);
        dr.satisfaction = clamp(dr.satisfaction + 14);
        dr.suspicion = clamp(dr.suspicion - 20);
        effects.money = -250;
        title = `Couples Counseling Breakthrough`;
        body = `In a quiet mahogany office, you and ${person.name} unpacked old grievances. The 50% betrayal scar cap has been lifted (+16% Trust, -20% Suspicion).`;
      }
    } else if (act === 'lethean_rite') {
      if ((char.shillings || 0) < 3) {
        title = `Requires 3 Shillings (s.)`;
        body = `The Lethean Memory-Binding Rite requires 3 Paranormal Shillings to burn at the hearth.`;
      } else {
        char.shillings -= 3;
        dr.trustCap = 100;
        dr.trust = clamp(Math.max(dr.trust, 82));
        dr.suspicion = 0;
        game.modifyStat('occult', 5);
        effects.shillings = -3;
        effects.Occult = 5;
        title = `Lethean Memory-Binding Rite`;
        body = `You burned 3 Shillings with dried rosemary and whispered ${person.name}'s name backward. Their eyes fluttered, and every memory of your past betrayals vanished like smoke (Suspicion reset to 0%, Trust Cap restored to 100%).`;
      }
    } else if (act === 'toggle_secret') {
      dr.isSecretAffair = !dr.isSecretAffair;
      person.role = dr.isSecretAffair ? 'Secret Lover' : (person.married ? (person.gender === 'Female' ? 'Wife' : 'Husband') : (person.gender === 'Female' ? 'Girlfriend' : 'Boyfriend'));
      title = dr.isSecretAffair ? `Marked as Secret Affair` : `Brought Into Public Light`;
      body = dr.isSecretAffair
        ? `You and ${person.name} agreed to meet only in shadows and motels. Keep your burner phone encrypted!`
        : `You stopped hiding your relationship with ${person.name}. Be careful how your other monogamous partners react!`;
    } else if (act === 'toggle_burner_route') {
      if (!sys.burnerPhone.owned) {
        if ((char.money || 0) < 150) {
          title = `Burner Phone Costs $150`;
          body = `You need $150 to purchase an encrypted burner handset from the night-bodega.`;
        } else {
          char.money -= 150;
          sys.burnerPhone.owned = true;
          dr.useBurner = true;
          effects.money = -150;
          title = `Encrypted Burner Acquired`;
          body = `You bought an untraceable burner handset ($150) and routed ${person.name}'s thread through encrypted channels.`;
        }
      } else {
        dr.useBurner = !dr.useBurner;
        title = dr.useBurner ? `Routed to Burner` : `Routed to Main Phone`;
        body = `${person.name}'s messages now arrive on your ${dr.useBurner ? 'Encrypted Burner handset' : 'Main Phone (watch out for lock-screen previews!)'}.`;
      }
    }

    logAndFeedback(game, body ? `[Romance — ${person.name}] ${body}` : null, body ? {
      tag: 'DEEP ROMANCE',
      title,
      icon: 'heart',
      iconColor: 'text-rose-400',
      body,
      effects
    } : null);
    game.renderKinDetail(person);
  }

  function handlePartnerAgreementChange(game, person, newAgreement) {
    const char = game.character;
    const dr = ensurePartnerDR(person, char);
    const agr = AGREEMENTS[newAgreement] || AGREEMENTS.monogamous;

    // Possessive partners resist open/poly unless trust & bond are high
    if ((newAgreement === 'open' || newAgreement === 'poly') && dr.attachment === 'possessive' && person.relationship < 82) {
      dr.suspicion = clamp(dr.suspicion + 15);
      dr.satisfaction = clamp(dr.satisfaction - 10);
      game.renderKinDetail(person);
      logAndFeedback(game, `[${person.name}] Refused ${agr.label} proposal due to Possessive attachment.`, {
        tag: 'BOUNDARY CLASH',
        title: `${person.name} Refused!`,
        icon: 'shield-alert',
        iconColor: 'text-rose-400',
        body: `Because ${person.name} has a Possessive attachment style, asking for an ${agr.label} made them furious and suspicious! Raise closeness above 82% first (+15% Suspicion).`,
        effects: {}
      });
      return;
    }

    dr.agreement = newAgreement;
    dr.trust = Math.min(dr.trustCap, clamp(dr.trust + 5));
    game.renderKinDetail(person);
    logAndFeedback(game, `[${person.name}] Agreed to ${agr.label}.`, {
      tag: 'RELATIONSHIP PACT',
      title: `Pact Updated: ${agr.label}`,
      icon: 'sparkles',
      iconColor: 'text-purple-400',
      body: `You and ${person.name} formally agreed to a ${agr.label} (${agr.desc}).`,
      effects: { relationship: 4 }
    });
  }

  function handlePartnerMessage(game, person, msgType) {
    const char = game.character;
    const dr = ensurePartnerDR(person, char);
    dr.messages = dr.messages || [];

    if (msgType === 'wipe') {
      dr.messages = [];
      dr.suspicion = clamp(dr.suspicion - 8);
      game.renderKinDetail(person);
      return;
    }

    const templates = {
      sweet: {
        you: "Thinking of you tonight. Save a place by the hearth for me.",
        reply: "Always. Hurry home before the fog rolls in ♥",
        trust: 5, passion: 3, sat: 6
      },
      flirty: {
        you: "Can't stop thinking about last night. Wear that dark velvet tonight...",
        reply: "Lock the door when you get here ;)",
        trust: 2, passion: 10, sat: 5
      },
      spicy: {
        you: "[Sent a shadowy boudoir photograph]",
        reply: "Gods... my heart just skipped a beat. Delete this before anyone sees 🔥",
        trust: 1, passion: 16, sat: 8
      }
    };

    const t = templates[msgType] || templates.sweet;
    dr.messages.push({ sender: 'you', text: t.you, age: char.age });
    dr.messages.push({ sender: 'partner', text: t.reply, age: char.age });
    dr.trust = Math.min(dr.trustCap, clamp(dr.trust + t.trust));
    dr.passion = clamp(dr.passion + t.passion);
    dr.satisfaction = clamp(dr.satisfaction + t.sat);
    person.relationship = clamp(person.relationship + 4);

    // If sending spicy/flirty to a secret affair on the MAIN phone while living with a primary partner, risk lock-screen close call!
    const cohabPartners = getCohabitatingLovers(char).filter(p => p.id !== person.id);
    if (dr.isSecretAffair && !dr.useBurner && cohabPartners.length > 0 && Math.random() < 0.45) {
      const primary = cohabPartners[0];
      const pDr = ensurePartnerDR(primary, char);
      pDr.suspicion = clamp(pDr.suspicion + 24);
      logAndFeedback(game, `[LOCK-SCREEN ALERT] ${primary.name} saw a notification from ${person.name} light up your phone on the nightstand (+24% Suspicion)!`, {
        tag: 'LOCK-SCREEN CLOSE CALL!',
        title: `${primary.name} Saw Your Screen!`,
        icon: 'smartphone',
        iconColor: 'text-amber-400',
        body: `Your main phone buzzed on the nightstand with "${t.reply}" from ${person.name}! ${primary.name} saw the lock-screen preview and their suspicion surged (+24% Suspicion). Route secret lovers through an Encrypted Burner!`,
        effects: {}
      });
    }

    game.renderKinDetail(person);
    game.saveGame();
  }

  function handleRoommateExAction(game, person, exAct) {
    const char = game.character;
    const sys = ensureCharacterRomanceState(char);

    if (exAct === 'ask_leave') {
      if (Math.random() < 0.65) {
        sys.household.roommateExIds = sys.household.roommateExIds.filter(id => id !== person.id);
        logAndFeedback(game, `[Household] Your ex ${person.name} finally packed their trunks and moved out.`, {
          tag: 'EX MOVED OUT',
          title: `${person.name} Vacated Quarters`,
          icon: 'door-open',
          iconColor: 'text-emerald-400',
          body: `After an tense conversation, ${person.name} packed their belongings and handed back the apartment keys.`,
          effects: { sanity: 4 }
        });
      } else {
        logAndFeedback(game, `[Household] ${person.name} refused to move out, claiming their name is still on the utility ledger!`, {
          tag: 'REFUSED TO VACATE',
          title: `${person.name} Refuses to Leave!`,
          icon: 'alert-triangle',
          iconColor: 'text-amber-400',
          body: `${person.name} folded their arms and refused to vacate without a $600 furniture buyout—or you changing the locks.`,
          effects: { sanity: -2 }
        });
      }
    } else if (exAct === 'buyout') {
      if ((char.money || 0) < 600) {
        alert("You need $600 to buy out their share of the household furniture.");
        return;
      }
      char.money -= 600;
      sys.household.roommateExIds = sys.household.roommateExIds.filter(id => id !== person.id);
      logAndFeedback(game, `[Household] Paid $600 furniture buyout to ${person.name} for a clean move-out.`, {
        tag: 'CLEAN BUYOUT',
        title: `Furniture Buyout Settled`,
        icon: 'check-circle-2',
        iconColor: 'text-emerald-400',
        body: `You paid ${person.name} $600 for their share of the furniture. They signed over the keys peacefully.`,
        effects: { money: -600, sanity: 5 }
      });
    } else if (exAct === 'change_locks') {
      if ((char.money || 0) < 150) {
        alert("You need $150 to hire a locksmith.");
        return;
      }
      char.money -= 150;
      sys.household.roommateExIds = sys.household.roommateExIds.filter(id => id !== person.id);
      let body = `You hired a locksmith ($150) and set ${person.name}'s suitcases in the hallway.`;
      const effects = { money: -150 };
      if (Math.random() < 0.45) {
        sys.household.cleanliness = clamp(sys.household.cleanliness - 25);
        game.modifyStat('sanity', -3);
        effects.Sanity = -3;
        body += ` In retaliation, ${person.name} keyed your front door, shattered a parlor mirror, and left a hexed salt stain on the threshold (-25% Household Upkeep, -3% Sanity)!`;
      }
      logAndFeedback(game, `[Household] ${body}`, {
        tag: 'LOCKS CHANGED',
        title: `Locked Out ${person.name}`,
        icon: 'key-round',
        iconColor: 'text-rose-400',
        body,
        effects
      });
    }
    game.renderKinDetail(person);
  }

  // ============================================================================
  // 5. LOVERS TAB DASHBOARD (POLYCULE HARMONY, COURTSHIP & COUPLE CHANNEL)
  // ============================================================================
  function renderLoversHubDashboardHTML(character) {
    const sys = ensureCharacterRomanceState(character);
    const activeLovers = getActiveLovers(character);
    const ch = sys.coupleChannel;

    // Polycule Harmony Matrix if 2+ active partners
    let polyHtml = '';
    if (activeLovers.length >= 2) {
      const pairs = [];
      for (let i = 0; i < activeLovers.length; i++) {
        for (let j = i + 1; j < activeLovers.length; j++) {
          const a = activeLovers[i];
          const b = activeLovers[j];
          const h = getMetamourHarmony(character, a.id, b.id);
          const hColor = h >= 70 ? 'text-emerald-400' : (h >= 40 ? 'text-amber-300' : 'text-rose-400');
          pairs.push(`
            <div class="flex items-center justify-between text-[10px] font-mono bg-slatecard px-2.5 py-1.5 rounded-lg border border-leadborder">
              <span class="text-parchment truncate">${a.name} ↔ ${b.name}</span>
              <span class="${hColor} font-bold shrink-0">Harmony: ${h}%</span>
            </div>
          `);
        }
      }

      polyHtml = `
        <div class="p-3 rounded-2xl border border-purple-500/40 bg-purple-950/20 space-y-2">
          <div class="flex items-center justify-between">
            <div>
              <span class="text-[9px] font-mono uppercase tracking-widest text-purple-300 block">Polycule & Coven Network</span>
              <h4 class="font-serif font-bold text-xs text-parchment">${sys.polycule.isTriad ? 'Bound Triad / Coven Household' : `${activeLovers.length} Active Romantic Bonds`}</h4>
            </div>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded-full bg-purple-900/50 border border-purple-500/40 text-purple-200">${activeLovers.length} Partners</span>
          </div>
          <div class="space-y-1">${pairs.join('')}</div>
          <div class="grid grid-cols-3 gap-1.5 pt-1">
            <button data-poly-act="group_date" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-[10px] font-serif font-bold text-parchment">Group Supper ($120)</button>
            <button data-poly-act="mediate" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-[10px] font-serif font-bold text-emerald-300">Mediate Tension</button>
            <button data-poly-act="form_triad" class="p-2 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 border border-purple-500/50 text-[10px] font-serif font-bold text-purple-200">${sys.polycule.isTriad ? 'Coven Ritual' : 'Bind Triad / Coven'}</button>
          </div>
        </div>
      `;
    }

    // Couple Channel on TerribleNet
    const channelHtml = activeLovers.length > 0 ? `
      <div class="p-3 rounded-2xl border border-teal-500/35 bg-inputbg space-y-2">
        <div class="flex items-center justify-between">
          <div>
            <span class="text-[9px] font-mono uppercase tracking-widest text-teal-300 block">TerribleNet Joint Creator Identity</span>
            <h4 class="font-serif font-bold text-xs text-parchment">${ch.active ? ch.name : 'Launch a Couple / Polycule Channel'}</h4>
          </div>
          ${ch.active ? `<span class="text-[10px] font-mono text-teal-300 font-bold">${ch.followers.toLocaleString()} Followers</span>` : ''}
        </div>
        ${ch.active ? `
          <div class="flex items-center justify-between text-[10px] font-mono text-dust bg-slatecard px-2.5 py-1.5 rounded-lg border border-leadborder">
            <span>Revenue Split: <strong class="text-amber-300">${ch.revenueSplit === '50_50' ? '50/50 Split' : (ch.revenueSplit === 'joint_vault' ? '100% Joint Vault' : '100% Yours (Greedy)')}</strong></span>
            <button data-cchan-act="cycle_split" class="text-teal-300 hover:underline">Change</button>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button data-cchan-act="qa_vlog" class="p-2 rounded-xl bg-slatecard hover:bg-cardhover border border-leadborder text-left">
              <strong class="block font-serif text-[11px] text-parchment">Couple Q&A Vlog</strong>
              <span class="text-[9px] font-mono text-emerald-400">+Followers · +Trust</span>
            </button>
            <button data-cchan-act="lie_detector" class="p-2 rounded-xl bg-slatecard hover:bg-cardhover border border-leadborder text-left">
              <strong class="block font-serif text-[11px] text-parchment">Lie Detector Video</strong>
              <span class="text-[9px] font-mono text-amber-300">Viral $$ · Risky if cheating!</span>
            </button>
            <button data-cchan-act="prank" class="p-2 rounded-xl bg-slatecard hover:bg-cardhover border border-leadborder text-left">
              <strong class="block font-serif text-[11px] text-parchment">Breakup Prank</strong>
              <span class="text-[9px] font-mono text-rose-400">Huge Views · -Satisfaction</span>
            </button>
            <button data-cchan-act="spicy_stream" class="p-2 rounded-xl bg-purple-950/35 hover:bg-purple-900/45 border border-purple-600/50 text-left">
              <strong class="block font-serif text-[11px] text-purple-200">Veil-After-Dark VIP</strong>
              <span class="text-[9px] font-mono text-shilling">+$$$ & +Shillings · +Passion</span>
            </button>
          </div>
        ` : `
          <p class="text-[10px] text-dust">Co-create vlogs, challenges, or nocturnal streams with ${activeLovers.map(l => l.name).join(' & ')}.</p>
          <button data-cchan-act="launch" class="w-full py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/40 text-xs font-serif font-bold text-teal-300">
            Launch Couple Channel
          </button>
        `}
      </div>
    ` : '';

    return `
      <div id="tll-lovers-hub-dashboard" class="space-y-2.5 mb-3">
        <!-- Quick Courtship & Secret Tryst Bar -->
        <div class="grid grid-cols-2 gap-2">
          <button data-lhub-act="seek_partner" class="p-2.5 rounded-xl bg-inputbg hover:bg-cardhover border border-rose-500/35 text-left flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">♥</span>
            <div class="min-w-0">
              <strong class="block font-serif text-xs text-parchment truncate">Seek Courtship</strong>
              <span class="text-[9.5px] font-mono text-dust block truncate">Meet a new partner</span>
            </div>
          </button>
          <button data-lhub-act="secret_affair" class="p-2.5 rounded-xl bg-inputbg hover:bg-cardhover border border-purple-500/35 text-left flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">☾</span>
            <div class="min-w-0">
              <strong class="block font-serif text-xs text-parchment truncate">Clandestine Tryst</strong>
              <span class="text-[9.5px] font-mono text-dust block truncate">Start a secret affair</span>
            </div>
          </button>
        </div>
        ${polyHtml}
        ${channelHtml}
      </div>
    `;
  }

  function handleLoversHubAction(game, type, act) {
    const char = game.character;
    if (char.age < 14) {
      alert("Romantic courtship unlocks at Age 14+.");
      return;
    }
    const sys = ensureCharacterRomanceState(char);
    const activeLovers = getActiveLovers(char);

    if (type === 'lhub') {
      if (act === 'seek_partner' || act === 'secret_affair') {
        const isSecret = act === 'secret_affair';
        const contexts = isSecret
          ? ["Velvet Speakeasy Backroom", "Midnight Subway Platform", "Candlelit Apothecary", "Masquerade Parlor"]
          : ["Evening Coffeehouse", "Municipal Library", "Botanical Conservatory", "Gallery Opening"];
        const candidate = window.generateLoverCandidate(char, pick(contexts));
        if (isSecret) {
          candidate.role = 'Secret Lover';
          candidate.isSecretAffair = true;
        }
        ensurePartnerDR(candidate, char);
        char.kin.lovers = char.kin.lovers || [];
        char.kin.lovers.push(candidate);

        logAndFeedback(game, `[Romance] Met ${candidate.name} (${candidate.role}, Age ${candidate.age}) at the ${candidate.origin}.`, {
          tag: isSecret ? 'CLANDESTINE AFFAIR' : 'NEW ROMANTIC BOND',
          title: `Met ${candidate.name}`,
          icon: 'heart',
          iconColor: isSecret ? 'text-purple-400' : 'text-rose-400',
          body: `Sparks flew with ${candidate.name} (Age ${candidate.age}, ${candidate.occupation}) at the ${candidate.origin}. Attachment Style: ${ATTACHMENT_STYLES[candidate.dr.attachment].label}.`,
          effects: { happiness: 8 }
        });
        game.renderKinList('lovers');
      }
    } else if (type === 'poly') {
      if (activeLovers.length < 2) return;
      if (act === 'group_date') {
        if ((char.money || 0) < 120) {
          alert("A polycule group supper costs $120.");
          return;
        }
        char.money -= 120;
        for (let i = 0; i < activeLovers.length; i++) {
          ensurePartnerDR(activeLovers[i], char).satisfaction = clamp(activeLovers[i].dr.satisfaction + 10);
          for (let j = i + 1; j < activeLovers.length; j++) {
            const cur = getMetamourHarmony(char, activeLovers[i].id, activeLovers[j].id);
            setMetamourHarmony(char, activeLovers[i].id, activeLovers[j].id, cur + 14);
          }
        }
        logAndFeedback(game, `[Polycule] Hosted a candlelit group supper for your partners (+14% Metamour Harmony).`, {
          tag: 'POLYCULE SUPPER',
          title: 'Metamour Harmony Boosted',
          icon: 'users',
          iconColor: 'text-purple-300',
          body: `You hosted a warm evening dinner with ${activeLovers.map(l => l.name).join(' & ')}. Laughter flowed and metamour harmony rose by +14%!`,
          effects: { money: -120, happiness: 8 }
        });
      } else if (act === 'mediate') {
        for (let i = 0; i < activeLovers.length; i++) {
          for (let j = i + 1; j < activeLovers.length; j++) {
            const cur = getMetamourHarmony(char, activeLovers[i].id, activeLovers[j].id);
            setMetamourHarmony(char, activeLovers[i].id, activeLovers[j].id, cur + 18);
          }
        }
        logAndFeedback(game, `[Polycule] Mediated scheduling and emotional boundaries between metamours (+18% Harmony).`, {
          tag: 'METAMOUR MEDIATION',
          title: 'Calendar & BoundariesBalanced',
          icon: 'scale',
          iconColor: 'text-emerald-400',
          body: `You sat down with your partners to iron out jealousy and sleeping schedules (+18% Metamour Harmony).`,
          effects: { sanity: 4 }
        });
      } else if (act === 'form_triad') {
        // Check average harmony
        let total = 0, count = 0;
        for (let i = 0; i < activeLovers.length; i++) {
          for (let j = i + 1; j < activeLovers.length; j++) {
            total += getMetamourHarmony(char, activeLovers[i].id, activeLovers[j].id);
            count++;
          }
        }
        const avg = count ? total / count : 50;
        if (avg < 65) {
          alert(`Your partners need at least 65% Metamour Harmony (currently ${Math.round(avg)}%) to bind into a shared Triad / Coven!`);
          return;
        }
        sys.polycule.isTriad = true;
        activeLovers.forEach(l => {
          ensurePartnerDR(l, char).agreement = (char.stats.occult >= 35) ? 'coven' : 'poly';
          l.cohabitating = true;
          l.relationship = clamp(l.relationship + 12);
        });
        char.shillings = (char.shillings || 0) + 3;
        logAndFeedback(game, `[Polycule] Bound ${activeLovers.map(l => l.name).join(' & ')} into a shared Triad / Coven household!`, {
          tag: 'TRIAD / COVEN BOUND',
          title: 'Shared Polycule Household Forged!',
          icon: 'flame',
          iconColor: 'text-purple-400',
          body: `Your partners fell for one another as deeply as for you. You now share a bound Triad/Coven household (+12% Closeness, +3 Shillings).`,
          effects: { happiness: 14, shillings: 3 }
        });
      }
      game.renderKinList('lovers');
    } else if (type === 'cchan') {
      const ch = sys.coupleChannel;
      if (act === 'launch') {
        const names = activeLovers.map(l => l.name.split(' ')[0]);
        ch.active = true;
        ch.name = `@${char.name.split(' ')[0]}And${names.join('And')}`;
        ch.partnerIds = activeLovers.map(l => l.id);
        ch.followers = 450 + Math.floor(Math.random() * 400);
        logAndFeedback(game, `[TerribleNet] Launched joint Couple Channel ${ch.name} (${ch.followers} starting followers).`, {
          tag: 'COUPLE CHANNEL LIVE',
          title: `Launched ${ch.name}`,
          icon: 'radio-tower',
          iconColor: 'text-teal-300',
          body: `You and ${activeLovers.map(l => l.name).join(' & ')} launched ${ch.name} on TerribleNet!`,
          effects: { happiness: 6 }
        });
      } else if (act === 'cycle_split') {
        const order = ['50_50', 'joint_vault', 'all_mine'];
        const idx = (order.indexOf(ch.revenueSplit) + 1) % order.length;
        ch.revenueSplit = order[idx];
        if (ch.revenueSplit === 'all_mine') {
          activeLovers.forEach(l => { ensurePartnerDR(l, char).satisfaction = clamp(l.dr.satisfaction - 10); });
        }
      } else if (act === 'qa_vlog' || act === 'lie_detector' || act === 'prank' || act === 'spicy_stream') {
        let gainFollowers = 600 + Math.floor(Math.random() * 900);
        let payout = Math.round(180 + (ch.followers * 0.18));
        let sGain = 0;
        let body = '';

        if (act === 'qa_vlog') {
          activeLovers.forEach(l => { ensurePartnerDR(l, char).trust = Math.min(l.dr.trustCap, clamp(l.dr.trust + 6)); });
          body = `You filmed a cozy Q&A vlog on ${ch.name}. Viewers adored your chemistry (+${gainFollowers} Followers, +$${payout}).`;
        } else if (act === 'lie_detector') {
          gainFollowers *= 2;
          payout *= 2;
          const hasSecret = activeLovers.some(l => l.dr && l.dr.isSecretAffair);
          if (hasSecret && Math.random() < 0.65) {
            activeLovers.forEach(l => { ensurePartnerDR(l, char).suspicion = clamp(l.dr.suspicion + 28); });
            body = `The polygraph needle spiked wildly when they asked if you were hiding a secret lover! The clip went viral (+${gainFollowers} Followers, +$${payout}, +28% Partner Suspicion)!`;
          } else {
            body = `You aced the Lie Detector challenge on camera! Fans flooded the comments (+${gainFollowers} Followers, +$${payout}).`;
          }
        } else if (act === 'prank') {
          gainFollowers = Math.round(gainFollowers * 2.4);
          payout = Math.round(payout * 2.1);
          activeLovers.forEach(l => { ensurePartnerDR(l, char).satisfaction = clamp(l.dr.satisfaction - 12); });
          body = `You staged a fake breakup prank on camera. It racked up massive views, though your partner was not amused (-12% Satisfaction, +${gainFollowers} Followers, +$${payout}).`;
        } else if (act === 'spicy_stream') {
          ch.spicyTier = true;
          gainFollowers = Math.round(gainFollowers * 2.8);
          payout = Math.round(payout * 3.0);
          sGain = 3;
          char.shillings = (char.shillings || 0) + sGain;
          activeLovers.forEach(l => { ensurePartnerDR(l, char).passion = clamp(l.dr.passion + 14); });
          body = `You broadcast an after-dark candlelit stream behind a velvet paywall (+${gainFollowers} Followers, +$${payout}, +${sGain} Shillings, +14% Passion).`;
        }

        ch.followers += gainFollowers;
        ch.postsCount += 1;
        ch.totalEarned += payout;

        if (ch.revenueSplit === 'joint_vault') {
          sys.household.jointAccount.open = true;
          sys.household.jointAccount.balance += payout;
        } else if (ch.revenueSplit === '50_50') {
          char.money = (char.money || 0) + Math.round(payout * 0.5);
        } else {
          char.money = (char.money || 0) + payout;
        }

        logAndFeedback(game, `[Couple Channel ${ch.name}] ${body}`, {
          tag: 'COUPLE CREATOR STREAM',
          title: ch.name,
          icon: 'video',
          iconColor: 'text-teal-300',
          body,
          effects: { money: ch.revenueSplit === '50_50' ? Math.round(payout * 0.5) : payout, shillings: sGain }
        });
      }
      game.renderKinList('lovers');
    }
  }

  // ============================================================================
  // 6. HOUSEHOLD COHABITATION, UPGRADES & JOINT VAULT (DAILY LIFE INTEGRATION)
  // ============================================================================
  function renderCohabitationDashboardHTML(character) {
    const sys = ensureCharacterRomanceState(character);
    const hh = sys.household;
    const jv = hh.jointAccount;
    const cohabs = getCohabitatingLovers(character);

    const upgradesHtml = Object.values(HOUSEHOLD_UPGRADES).map(u => {
      const owned = !!hh.upgrades[u.id];
      return `
        <div class="p-2 rounded-xl border ${owned ? 'border-emerald-500/50 bg-emerald-950/15' : 'border-leadborder bg-inputbg'} flex items-center justify-between gap-2">
          <div class="min-w-0">
            <strong class="block font-serif text-xs text-parchment truncate">${owned ? '✓ ' : ''}${u.name}</strong>
            <span class="text-[9.5px] text-dust block">${u.desc}</span>
          </div>
          ${owned ? `<span class="text-[9px] font-mono text-emerald-400 font-bold shrink-0">Installed</span>` : `
            <button data-hh-upgrade="${u.id}" class="px-2.5 py-1 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[10px] font-mono font-bold text-amber-300 shrink-0">
              $${u.cost}${u.shillings ? ` + ${u.shillings}s.` : ''}
            </button>
          `}
        </div>
      `;
    }).join('');

    const logsHtml = (hh.lockLogs || []).slice(-3).map(l => `
      <div class="text-[9.5px] font-mono text-purple-200 bg-purple-950/30 border border-purple-700/40 px-2 py-1 rounded">
        [Smart Lock / Ward] ${l}
      </div>
    `).join('');

    return `
      <div id="tll-cohabitation-dashboard" class="rounded-2xl border border-rose-500/35 bg-slatecard/95 p-3.5 space-y-3 shadow-md mt-3">
        <div class="flex items-center justify-between">
          <div>
            <span class="text-[9px] font-mono uppercase tracking-widest text-rose-400 block">Cohabitation, Sanctuary & Joint Vault</span>
            <h4 class="font-serif font-bold text-sm text-parchment">
              ${cohabs.length > 0 ? `Living with ${cohabs.map(c => c.name).join(' & ')}` : 'Domestic Sanctuary & Upgrades'}
            </h4>
          </div>
          <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-inputbg border border-leadborder text-emerald-300">Cleanliness: ${hh.cleanliness}%</span>
        </div>

        <!-- Sleeping Setup & Visitor Rules -->
        <div class="grid grid-cols-2 gap-2 text-[10px] font-mono">
          <button data-hh-act="cycle_sleep" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
            <span class="text-[8.5px] uppercase text-dust block">Sleeping Setup</span>
            <strong class="text-parchment">${hh.sleepingSetup === 'shared_bed' ? 'Shared Master Bed' : (hh.sleepingSetup === 'separate_rooms' ? 'Separate Chambers' : 'Rotating Poly Schedule')}</strong>
          </button>
          <button data-hh-act="cycle_visitors" class="p-2 rounded-xl bg-inputbg hover:bg-cardhover border border-leadborder text-left">
            <span class="text-[8.5px] uppercase text-dust block">Overnight Visitor Rule</span>
            <strong class="text-parchment">${hh.visitorRule === 'welcome' ? 'Open Doors' : (hh.visitorRule === 'ask_first' ? 'Ask Partner First' : 'No Overnights')}</strong>
          </button>
        </div>

        <!-- Joint Bank & Shilling Vault -->
        <div class="p-2.5 rounded-xl bg-inputbg border border-leadborder space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-mono uppercase text-dust font-bold">Joint Household Vault</span>
            <span class="text-xs font-mono font-bold text-fiat">$${jv.balance.toLocaleString()} · <span class="text-shilling">${jv.shillingsBalance} s.</span></span>
          </div>
          <div class="grid grid-cols-4 gap-1">
            <button data-hh-vault="deposit" class="py-1.5 px-1 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-emerald-300">Deposit $500</button>
            <button data-hh-vault="withdraw" class="py-1.5 px-1 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-parchment">Draw $500</button>
            <button data-hh-vault="siphon" class="py-1.5 px-1 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-rose-300">Siphon $500</button>
            <button data-hh-vault="audit" class="py-1.5 px-1 rounded-lg bg-slatecard hover:bg-cardhover border border-leadborder text-[9.5px] font-serif font-bold text-amber-300">Audit Ledger</button>
          </div>
        </div>

        ${logsHtml ? `<div class="space-y-1">${logsHtml}</div>` : ''}

        <!-- Functional Furniture & Gothic Security Upgrades -->
        <div class="space-y-1.5">
          <span class="text-[9px] font-mono uppercase tracking-wider text-dust block">Functional Household & Security Upgrades</span>
          <div class="space-y-1.5">${upgradesHtml}</div>
        </div>
      </div>
    `;
  }

  function handleHouseholdAction(game, category, key, refreshCallback) {
    const char = game.character;
    const sys = ensureCharacterRomanceState(char);
    const hh = sys.household;
    const jv = hh.jointAccount;
    const cohabs = getCohabitatingLovers(char);

    if (category === 'act') {
      if (key === 'cycle_sleep') {
        const order = ['shared_bed', 'separate_rooms', 'poly_rotation'];
        hh.sleepingSetup = order[(order.indexOf(hh.sleepingSetup) + 1) % order.length];
      } else if (key === 'cycle_visitors') {
        const order = ['welcome', 'ask_first', 'no_overnights'];
        hh.visitorRule = order[(order.indexOf(hh.visitorRule) + 1) % order.length];
      }
      if (refreshCallback) refreshCallback();
      return;
    }

    if (category === 'upgrade') {
      const u = HOUSEHOLD_UPGRADES[key];
      if (!u || hh.upgrades[u.id]) return;
      if ((char.money || 0) < u.cost || (char.shillings || 0) < u.shillings) {
        alert(`You need $${u.cost} and ${u.shillings} Shilling(s) to install ${u.name}.`);
        return;
      }
      char.money -= u.cost;
      char.shillings -= u.shillings;
      hh.upgrades[u.id] = true;
      if (u.id === 'smart_lock') {
        hh.lockLogs.push(`Age ${char.age}: Silver Threshold Ward & Smart Lock calibrated.`);
      }
      logAndFeedback(game, `[Household] Installed ${u.name}.`, {
        tag: 'SANCTUARY UPGRADE',
        title: u.name,
        icon: 'home',
        iconColor: 'text-emerald-400',
        body: `You installed ${u.name} in your quarters (${u.desc}).`,
        effects: { money: -u.cost, shillings: -u.shillings, happiness: 5 }
      });
      if (refreshCallback) refreshCallback();
      return;
    }

    if (category === 'vault') {
      jv.open = true;
      if (key === 'deposit') {
        if ((char.money || 0) < 500) { alert("You need at least $500 to deposit."); return; }
        char.money -= 500;
        jv.balance += 500;
        cohabs.forEach(c => { ensurePartnerDR(c, char).trust = Math.min(c.dr.trustCap, clamp(c.dr.trust + 5)); });
      } else if (key === 'withdraw') {
        if (jv.balance < 500) { alert("Joint vault has less than $500."); return; }
        jv.balance -= 500;
        char.money = (char.money || 0) + 500;
      } else if (key === 'siphon') {
        if (jv.balance < 500) { alert("Joint vault needs at least $500 to siphon."); return; }
        jv.balance -= 500;
        char.money = (char.money || 0) + 500;
        jv.playerSiphonedTotal += 500;
        if (cohabs.length > 0 && Math.random() < 0.35) {
          const p = cohabs[0];
          const dr = ensurePartnerDR(p, char);
          dr.trustCap = 50;
          dr.trust = Math.min(50, clamp(dr.trust - 22));
          dr.suspicion = clamp(dr.suspicion + 25);
          logAndFeedback(game, `[FINANCIAL INFIDELITY] ${p.name} caught you siphoning $500 from the joint ledger!`, {
            tag: 'CAUGHT SIPHONING!',
            title: `${p.name} Audited the Ledger!`,
            icon: 'alert-octagon',
            iconColor: 'text-rose-400',
            body: `${p.name} noticed a forged withdrawal slip for $500! Their trust is now scarred at a 50% cap until you attend Couples Counseling or perform a Lethean Rite.`,
            effects: { money: 500 }
          });
        }
      } else if (key === 'audit') {
        if (jv.partnerSiphonedUnnoticed > 0) {
          const recovered = jv.partnerSiphonedUnnoticed;
          const culprit = jv.partnerSiphonerName || 'Your partner';
          char.money = (char.money || 0) + recovered;
          jv.partnerSiphonedUnnoticed = 0;
          logAndFeedback(game, `[Ledger Audit] Caught ${culprit} secretly siphoning $${recovered} from the joint account and recovered the funds!`, {
            tag: 'EMBEZZLEMENT UNCOVERED',
            title: `${culprit} Siphoned $${recovered}!`,
            icon: 'search-check',
            iconColor: 'text-amber-300',
            body: `Auditing the bank statements by lamplight, you discovered ${culprit} had quietly skimmed $${recovered} into a private account! You confronted them and recovered the funds.`,
            effects: { money: recovered }
          });
        } else {
          alert("Audit complete: every shilling and dollar in the joint ledger is accounted for.");
        }
      }
      game.renderAll();
      if (refreshCallback) refreshCallback();
    }
  }

  // ============================================================================
  // 7. ANNUAL ENDURE TICK & BREAKUP CUSTODY HOOKS
  // ============================================================================
  function tickDeepRomanceYear(character) {
    const logs = [];
    if (!character || !character.kin) return logs;
    const sys = ensureCharacterRomanceState(character);
    const hh = sys.household;
    const activeLovers = getActiveLovers(character);
    const cohabs = getCohabitatingLovers(character);

    // 1. Household Cleanliness drift & King Bed / Poly Suite effects
    hh.cleanliness = clamp(hh.cleanliness - (4 + cohabs.length * 2));
    if (cohabs.length >= 2 && !hh.upgrades.poly_suite) {
      logs.push(`[CROWDED QUARTERS] Sharing one apartment with ${cohabs.length} partners without a Polycule Guest Wing strained nerves (-4% Partner Satisfaction).`);
      cohabs.forEach(c => { ensurePartnerDR(c, character).satisfaction = clamp(c.dr.satisfaction - 4); });
    }

    // 2. Per-Partner Annual Simulation
    activeLovers.forEach(p => {
      const dr = ensurePartnerDR(p, character);

      // Natural passion & satisfaction drift
      const bedBonus = (p.cohabitating || p.married) && hh.upgrades.king_bed ? 5 : 0;
      const sleepMod = hh.sleepingSetup === 'separate_rooms' ? -4 : 2;
      dr.passion = clamp(dr.passion - 5 + bedBonus + sleepMod);

      if (dr.passion < 30) {
        dr.yearsLowPassion = (dr.yearsLowPassion || 0) + 1;
        if (dr.yearsLowPassion >= 2) {
          dr.satisfaction = clamp(dr.satisfaction - 6);
          logs.push(`[DEAD BEDROOM] Passion with ${p.name} has cooled to embers (${dr.passion}%). Indulge their Turn-On or plan a passionate night before resentment festers.`);
        }
      } else {
        dr.yearsLowPassion = 0;
      }

      // Messy home dealbreaker check
      if (hh.cleanliness < 35 && dr.dealbreakerId === 'messy_home') {
        dr.satisfaction = clamp(dr.satisfaction - 10);
        logs.push(`[DEALBREAKER] ${p.name} despises squalid quarters (Cleanliness ${hh.cleanliness}%). Their satisfaction dropped by -10%!`);
      }

      // Joint Account Partner Contributions & Secret Partner Siphoning
      if ((p.cohabitating || p.married) && hh.jointAccount.open) {
        const deposit = Math.round(((p.salaryUSD || 28000) * 0.08));
        hh.jointAccount.balance += deposit;
        if ((p.generosity || 50) < 38 && Math.random() < 0.25) {
          const skim = Math.min(hh.jointAccount.balance, 350);
          if (skim > 0) {
            hh.jointAccount.balance -= skim;
            hh.jointAccount.partnerSiphonedUnnoticed += skim;
            hh.jointAccount.partnerSiphonerName = p.name;
          }
        }
      }

      // Smart Lock / Hidden Camera catching partner or logging midnight activity
      if ((p.cohabitating || p.married) && (hh.upgrades.smart_lock || hh.upgrades.hidden_cam)) {
        if ((p.fidelity || 70) < 45 && Math.random() < 0.30) {
          const logEntry = `Age ${character.age}: ${p.name} unlatched the threshold at 3:17 AM and whispered to an unseen figure on the stairs.`;
          hh.lockLogs.push(logEntry);
          logs.push(`[SMART LOCK / WARD ALERT] ${logEntry}`);
        }
      }

      // High Suspicion / Possessive Snooping against Player's Secret Affairs
      const secretLovers = activeLovers.filter(other => other.id !== p.id && other.dr && other.dr.isSecretAffair);
      if (secretLovers.length > 0 && dr.agreement === 'monogamous') {
        const snoopChance = (dr.attachment === 'possessive' || dr.attachment === 'anxious') ? 0.38 : 0.18;
        const studyShield = hh.upgrades.private_study ? 0.55 : 1.0;
        const unencryptedPenalty = secretLovers.some(s => !s.dr.useBurner) ? 1.5 : 0.7;

        if (Math.random() < snoopChance * studyShield * unencryptedPenalty) {
          const caughtWith = secretLovers[0];
          dr.trustCap = 50;
          dr.trust = Math.min(50, clamp(dr.trust - 30));
          dr.satisfaction = clamp(dr.satisfaction - 25);
          dr.suspicion = clamp(dr.suspicion + 35);
          p.relationship = clamp(p.relationship - 25);
          logs.push(`[AFFAIR DISCOVERED!] ${p.name} uncovered evidence of your secret trysts with ${caughtWith.name}! Their Trust is now scarred at a 50% cap.`);
        }
      }
    });

    // 3. Polycule Mutiny Check (if 2+ partners have high harmony with each other, but both have <35% satisfaction with you)
    if (activeLovers.length >= 2) {
      const a = activeLovers[0];
      const b = activeLovers[1];
      const h = getMetamourHarmony(character, a.id, b.id);
      if (h >= 75 && a.dr.satisfaction < 32 && b.dr.satisfaction < 32) {
        a.role = 'Ex-Partner';
        b.role = 'Ex-Partner';
        a.cohabitating = false;
        b.cohabitating = false;
        logs.push(`[POLYCULE MUTINY!] Fed up with your neglect, ${a.name} and ${b.name} realized they were happier with each other—and left you together!`);
      }
    }

    // 4. Couple Channel Annual Royalties
    if (sys.coupleChannel.active && activeLovers.length > 0) {
      const royalties = Math.round(sys.coupleChannel.followers * 0.12);
      if (royalties > 0) {
        charEarnSplit(character, sys, royalties);
        logs.push(`[COUPLE CHANNEL] ${sys.coupleChannel.name} generated $${royalties.toLocaleString()} in annual sponsor & ad royalties.`);
      }
    }

    return logs;
  }

  function charEarnSplit(character, sys, amount) {
    if (sys.coupleChannel.revenueSplit === 'joint_vault') {
      sys.household.jointAccount.open = true;
      sys.household.jointAccount.balance += amount;
    } else if (sys.coupleChannel.revenueSplit === '50_50') {
      character.money = (character.money || 0) + Math.round(amount * 0.5);
    } else {
      character.money = (character.money || 0) + amount;
    }
  }

  // ============================================================================
  // 8. AUTOMATIC HOOKS INTO TERRIBLEGAME, KIN & SUBSYSTEMS
  // ============================================================================
  function installHooks() {
    // 1. Hook `window.breakupWithLover` for Roommate Ex, Pet Custody & Couple Channel Custody
    if (window.breakupWithLover && !window.breakupWithLover._drHooked) {
      const origBreakup = window.breakupWithLover;
      window.breakupWithLover = function (person, character) {
        const wasCohab = !!(person && (person.cohabitating || person.married));
        const res = origBreakup(person, character);
        if (res && res.success && character) {
          const sys = ensureCharacterRomanceState(character);
          if (wasCohab && !sys.household.roommateExIds.includes(person.id)) {
            sys.household.roommateExIds.push(person.id);
            res.message += ` However, ${person.name} still has furniture and keys to your flat—open their dossier to settle the move-out!`;
          }
          // Pet custody dispute if player has living pets
          const livingPets = (character.pets || []).filter(pt => pt.alive !== false);
          if (wasCohab && livingPets.length > 0 && Math.random() < 0.5) {
            const disputedPet = livingPets[0];
            res.message += ` Worse, ${person.name} demanded custody of ${disputedPet.name} (${disputedPet.species}) during the split!`;
          }
          // Couple channel custody
          if (sys.coupleChannel.active && sys.coupleChannel.partnerIds.includes(person.id)) {
            sys.coupleChannel.followers = Math.round(sys.coupleChannel.followers * 0.72);
            res.message += ` The breakup caused drama on your joint channel ${sys.coupleChannel.name} (-28% Followers).`;
          }
        }
        return res;
      };
      window.breakupWithLover._drHooked = true;
    }

    // 2. Hook `window.tickKinYear` to run `tickDeepRomanceYear`
    if (window.tickKinYear && !window.tickKinYear._drHooked) {
      const origTickKin = window.tickKinYear;
      window.tickKinYear = function (character) {
        const baseLogs = origTickKin(character) || [];
        const drLogs = tickDeepRomanceYear(character) || [];
        return [...baseLogs, ...drLogs];
      };
      window.tickKinYear._drHooked = true;
    }

    // 3. Hook `window.TLLSubsystems.renderSectorSubmenuHTML` & `bindSubsystemEvents` for Cohabitation & Upgrades
    if (window.TLLSubsystems && !window.TLLSubsystems._drHooked) {
      const origRenderSub = window.TLLSubsystems.renderSectorSubmenuHTML;
      const origBindSub = window.TLLSubsystems.bindSubsystemEvents;

      window.TLLSubsystems.renderSectorSubmenuHTML = function (character, categoryKey, selectedColleagueId) {
        const baseHtml = origRenderSub(character, categoryKey, selectedColleagueId) || '';
        if (categoryKey === 'daily_life' || categoryKey === 'home' || categoryKey === 'relationships') {
          return baseHtml + renderCohabitationDashboardHTML(character);
        }
        return baseHtml;
      };

      window.TLLSubsystems.bindSubsystemEvents = function (container, game, refreshCallback) {
        origBindSub(container, game, refreshCallback);
        if (!container || !game) return;
        container.querySelectorAll('[data-hh-act]').forEach(btn => {
          btn.addEventListener('click', () => handleHouseholdAction(game, 'act', btn.dataset.hhAct, refreshCallback));
        });
        container.querySelectorAll('[data-hh-upgrade]').forEach(btn => {
          btn.addEventListener('click', () => handleHouseholdAction(game, 'upgrade', btn.dataset.hhUpgrade, refreshCallback));
        });
        container.querySelectorAll('[data-hh-vault]').forEach(btn => {
          btn.addEventListener('click', () => handleHouseholdAction(game, 'vault', btn.dataset.hhVault, refreshCallback));
        });
      };

      window.TLLSubsystems._drHooked = true;
    }

    // 4. Hook `TerribleGame.prototype.renderKinDetail` & `renderKinList`
    if (typeof TerribleGame !== 'undefined' && !TerribleGame.prototype._drHooked) {
      const origRenderKinDetail = TerribleGame.prototype.renderKinDetail;
      TerribleGame.prototype.renderKinDetail = function (person) {
        origRenderKinDetail.call(this, person);
        if (!person || person.category !== 'lover' || !this.dom.kinDetailDossier) return;

        const existing = this.dom.kinDetailDossier.querySelector('#tll-deep-romance-panel');
        if (existing) existing.remove();

        const wrap = document.createElement('div');
        wrap.innerHTML = renderPartnerDeepRomanceHTML(person, this.character);
        this.dom.kinDetailDossier.appendChild(wrap);

        // Bind tab switching
        wrap.querySelectorAll('[data-dr-tab]').forEach(tabBtn => {
          tabBtn.addEventListener('click', () => {
            const target = tabBtn.dataset.drTab;
            wrap.querySelectorAll('[data-dr-tab]').forEach(b => {
              const active = b.dataset.drTab === target;
              b.className = active
                ? 'dr-subtab py-1.5 rounded-lg bg-slatecard text-rose-300 border border-leadborder'
                : 'dr-subtab py-1.5 rounded-lg text-dust hover:text-parchment';
            });
            wrap.querySelectorAll('[data-dr-pane]').forEach(p => {
              p.classList.toggle('hidden', p.dataset.drPane !== target);
            });
          });
        });

        // Bind Deep Romance Actions
        wrap.querySelectorAll('[data-dr-act]').forEach(btn => {
          btn.addEventListener('click', () => handlePartnerDRAction(this, person, btn.dataset.drAct));
        });
        wrap.querySelectorAll('[data-dr-agree]').forEach(btn => {
          btn.addEventListener('click', () => handlePartnerAgreementChange(this, person, btn.dataset.drAgree));
        });
        wrap.querySelectorAll('[data-dr-msg]').forEach(btn => {
          btn.addEventListener('click', () => handlePartnerMessage(this, person, btn.dataset.drMsg));
        });
        wrap.querySelectorAll('[data-dr-ex]').forEach(btn => {
          btn.addEventListener('click', () => handleRoommateExAction(this, person, btn.dataset.drEx));
        });
      };

      const origRenderKinList = TerribleGame.prototype.renderKinList;
      TerribleGame.prototype.renderKinList = function (filter = 'all') {
        origRenderKinList.call(this, filter);
        if (filter !== 'lovers' || !this.dom.kinList || !this.character) return;

        const dashWrap = document.createElement('div');
        dashWrap.innerHTML = renderLoversHubDashboardHTML(this.character);
        this.dom.kinList.insertBefore(dashWrap, this.dom.kinList.firstChild);

        dashWrap.querySelectorAll('[data-lhub-act]').forEach(btn => {
          btn.addEventListener('click', () => handleLoversHubAction(this, 'lhub', btn.dataset.lhubAct));
        });
        dashWrap.querySelectorAll('[data-poly-act]').forEach(btn => {
          btn.addEventListener('click', () => handleLoversHubAction(this, 'poly', btn.dataset.polyAct));
        });
        dashWrap.querySelectorAll('[data-cchan-act]').forEach(btn => {
          btn.addEventListener('click', () => handleLoversHubAction(this, 'cchan', btn.dataset.cchanAct));
        });
      };

      TerribleGame.prototype._drHooked = true;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }
})();
