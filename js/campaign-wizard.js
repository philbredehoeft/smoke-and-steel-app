/* ================= STANDALONE D&D 2024 CHARACTER & OPENING HOOKS WIZARD ================= */
(function () {
  const ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  const ALL_SKILLS = [
    ['Acrobatics', 'DEX'], ['Animal Handling', 'WIS'], ['Arcana', 'INT'], ['Athletics', 'STR'],
    ['Deception', 'CHA'], ['History', 'INT'], ['Insight', 'WIS'], ['Intimidation', 'CHA'],
    ['Investigation', 'INT'], ['Medicine', 'WIS'], ['Nature', 'INT'], ['Perception', 'WIS'],
    ['Performance', 'CHA'], ['Persuasion', 'CHA'], ['Religion', 'INT'], ['Sleight of Hand', 'DEX'],
    ['Stealth', 'DEX'], ['Survival', 'WIS']
  ];

  // 2024 PHB Core Species + Popular Expanded / Underdark & Legacy Options
  const SPECIES_2024 = {
    Human: { speed: 30, darkvision: 0, extraSkill: true, extraOriginFeat: true, traits: 'Resourceful (Heroic Inspiration after Long Rest), Skillful (+1 skill), Versatile (+1 Origin Feat)' },
    Elf: { speed: 30, darkvision: 60, keenSense: ['Insight', 'Perception', 'Survival'], lineages: ['Drow (120 ft Darkvision, Dancing Lights)', 'High Elf (Prestidigitation)', 'Wood Elf (Speed 35 ft, Druidcraft)'], traits: 'Fey Ancestry, Keen Senses, Trance (4-hour Long Rest)' },
    Dwarf: { speed: 30, darkvision: 120, bonusHpPerLevel: 1, traits: 'Dwarven Resilience (Poison Resistance), Dwarven Toughness (+1 HP/level), Stonecunning' },
    Halfling: { speed: 30, darkvision: 0, traits: 'Brave, Halfling Nimbleness, Luck (reroll 1s on D20 Tests), Naturally Stealthy' },
    Gnome: { speed: 30, darkvision: 60, lineages: ['Forest Gnome (Minor Illusion, Speak with Animals)', 'Rock Gnome (Mending, Prestidigitation)'], traits: 'Gnomish Cunning (Advantage on INT/WIS/CHA saves)' },
    Dragonborn: { speed: 30, darkvision: 60, traits: 'Draconic Ancestry (Resistance), Breath Weapon (1d10 area save), Draconic Flight (Lvl 5)' },
    Goliath: { speed: 35, darkvision: 0, traits: 'Giant Ancestry (Cloud/Fire/Frost/Hill/Stone/Storm boon), Powerful Build, Large Form (Lvl 5)' },
    Orc: { speed: 30, darkvision: 120, traits: 'Adrenaline Rush (Bonus Action Dash + Temp HP), Relentless Endurance (drop to 1 HP instead of 0 once/Long Rest)' },
    Tiefling: { speed: 30, darkvision: 60, lineages: ['Abyssal (Poison Resist, Poison Spray)', 'Chthonic (Necrotic Resist, Chill Touch)', 'Infernal (Fire Resist, Fire Bolt)'], traits: 'Fiendish Legacy, Otherworldly Presence (Thaumaturgy)' },
    Aasimar: { speed: 30, darkvision: 60, traits: 'Celestial Resistance (Necrotic & Radiant), Healing Hands (Prof d4 heal/Long Rest), Light Bearer (Light cantrip)' },
    'Half-Elf': { speed: 30, darkvision: 60, extraSkill: true, traits: 'Fey Ancestry (Advantage vs Charmed), Darkvision 60 ft, Versatile Heritage (+1 skill)' },
    'Half-Orc': { speed: 30, darkvision: 60, traits: 'Menacing (Intimidation), Relentless Endurance (drop to 1 HP once/Long Rest), Savage Attacks' },
    Duergar: { speed: 30, darkvision: 120, traits: 'Duergar Resilience (Adv vs Poison/Charmed/Paralyzed), Superior Darkvision 120 ft, Psionic Fortitude (Enlarge/Invisibility at Lvl 3/5)' },
    'Deep Gnome': { speed: 30, darkvision: 120, traits: 'Gnomish Cunning (Adv on INT/WIS/CHA saves), Gift of the Svirfneblin (Disguise Self/Nondetection), Svirfneblin Camouflage' },
    Goblin: { speed: 30, darkvision: 60, traits: 'Fey Ancestry, Fury of the Small (+Prof dmg once/turn), Nimble Escape (Bonus Action Disengage/Hide)' },
    Kobold: { speed: 30, darkvision: 60, traits: 'Draconic Cry (Bonus Action Adv for allies within 10 ft), Kobold Legacy (Craftiness/Defiance/Sorcery)' },
    Tabaxi: { speed: 30, darkvision: 60, traits: "Cat's Claws (1d6 slashing + Climb), Cat's Talent (Perception/Stealth), Feline Agility (double speed)" },
    Genasi: { speed: 30, darkvision: 60, lineages: ['Air (Lightning Resist, Feather Fall)', 'Earth (Pass without Trace, Blade Ward)', 'Fire (Fire Resist, Produce Flame)', 'Water (Cold/Acid Resist, Swim 30 ft)'], traits: 'Elemental Reach & Legacy Magic' },
    ShadarKai: { speed: 30, darkvision: 60, traits: 'Blessing of the Raven Queen (Bonus Action teleport + Resistance), Necrotic Resistance, Trance' },
    Minotaur: { speed: 30, darkvision: 60, bonusHpPerLevel: 0, traits: 'Horns (1d6 piercing unarmed strike), Goring Rush (Bonus Action Dash + Horn attack), Hammering Horns (Bonus Action shove 10 ft), Labyrinthine Recall' },
    Custom: { speed: 30, darkvision: 60, extraSkill: true, traits: 'Custom / Homebrew Lineage (edit traits in History or Sheet after creation)' }
  };

  const BACKGROUNDS_2024 = {
    Acolyte: { stats: ['INT', 'WIS', 'CHA'], feat: 'Magic Initiate (Cleric)', skills: ['Insight', 'Religion'], tool: "Calligrapher's Supplies", gear: "Calligrapher's Supplies, Book (prayers), Holy Symbol, Parchment (10), Robe, 8 gp" },
    Artisan: { stats: ['STR', 'DEX', 'INT'], feat: 'Crafter', skills: ['Investigation', 'Persuasion'], tool: "Artisan's Tools", gear: "Artisan's Tools, 2 Pouches, Traveler's Clothes, 32 gp" },
    Charlatan: { stats: ['DEX', 'CON', 'CHA'], feat: 'Skilled', skills: ['Deception', 'Sleight of Hand'], tool: 'Forgery Kit', gear: 'Forgery Kit, Costume, Fine Clothes, 15 gp' },
    Criminal: { stats: ['DEX', 'CON', 'INT'], feat: 'Alert', skills: ['Sleight of Hand', 'Stealth'], tool: "Thieves' Tools", gear: "2 Daggers, Thieves' Tools, Crowbar, 2 Pouches, Traveler's Clothes, 16 gp" },
    Entertainer: { stats: ['STR', 'DEX', 'CHA'], feat: 'Musician', skills: ['Acrobatics', 'Performance'], tool: 'Musical Instrument', gear: "Musical Instrument, 2 Costumes, Mirror, Perfume, Traveler's Clothes, 11 gp" },
    Farmer: { stats: ['STR', 'CON', 'WIS'], feat: 'Tough', skills: ['Animal Handling', 'Nature'], tool: "Carpenter's Tools", gear: "Sickle, Carpenter's Tools, Healer's Kit, Iron Pot, Shovel, Traveler's Clothes, 30 gp" },
    Guard: { stats: ['STR', 'INT', 'WIS'], feat: 'Alert', skills: ['Athletics', 'Perception'], tool: 'Gaming Set', gear: "Spear, Light Crossbow, 20 Bolts, Gaming Set, Hooded Lantern, Manacles, Quiver, Traveler's Clothes, 12 gp" },
    Guide: { stats: ['DEX', 'CON', 'WIS'], feat: 'Magic Initiate (Druid)', skills: ['Stealth', 'Survival'], tool: "Cartographer's Tools", gear: "Shortbow, 20 Arrows, Cartographer's Tools, Bedroll, Quiver, Tent, Traveler's Clothes, 3 gp" },
    Hermit: { stats: ['CON', 'WIS', 'CHA'], feat: 'Healer', skills: ['Medicine', 'Religion'], tool: 'Herbalism Kit', gear: "Quarterstaff, Herbalism Kit, Bedroll, Book (philosophy), Lamp, Oil (3), Traveler's Clothes, 16 gp" },
    Merchant: { stats: ['CON', 'INT', 'CHA'], feat: 'Lucky', skills: ['Animal Handling', 'Persuasion'], tool: "Navigator's Tools", gear: "Navigator's Tools, 2 Pouches, Traveler's Clothes, 22 gp" },
    Noble: { stats: ['STR', 'INT', 'CHA'], feat: 'Skilled', skills: ['History', 'Persuasion'], tool: 'Gaming Set', gear: 'Gaming Set, Fine Clothes, Perfume, Signet Ring, 29 gp' },
    Sage: { stats: ['CON', 'INT', 'WIS'], feat: 'Magic Initiate (Wizard)', skills: ['Arcana', 'History'], tool: "Calligrapher's Supplies", gear: "Quarterstaff, Calligrapher's Supplies, Book (history), Parchment (8), Robe, 8 gp" },
    Sailor: { stats: ['STR', 'DEX', 'WIS'], feat: 'Tavern Brawler', skills: ['Acrobatics', 'Perception'], tool: "Navigator's Tools", gear: "Dagger, Navigator's Tools, Rope, Traveler's Clothes, 20 gp" },
    Scribe: { stats: ['DEX', 'INT', 'WIS'], feat: 'Skilled', skills: ['Investigation', 'Perception'], tool: "Calligrapher's Supplies", gear: "Calligrapher's Supplies, Fine Clothes, Lamp, Oil (3), Parchment (12), 23 gp" },
    Soldier: { stats: ['STR', 'DEX', 'CON'], feat: 'Savage Attacker', skills: ['Athletics', 'Intimidation'], tool: 'Gaming Set', gear: "Spear, Shortbow, 20 Arrows, Gaming Set, Healer's Kit, Quiver, Traveler's Clothes, 14 gp" },
    Wayfarer: { stats: ['DEX', 'WIS', 'CHA'], feat: 'Lucky', skills: ['Insight', 'Stealth'], tool: "Thieves' Tools", gear: "2 Daggers, Thieves' Tools, Gaming Set, Bedroll, 2 Pouches, Traveler's Clothes, 16 gp" },
    Custom: { stats: ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'], feat: 'Alert', skills: ['Perception', 'Stealth'], tool: "Thieves' Tools", gear: "Backpack, Bedroll, Rations (5), Rope, Waterskin, Traveler's Clothes, 50 gp" }
  };

  const ORIGIN_FEATS = {
    Alert: 'Add Proficiency Bonus to Initiative; swap Initiative with a willing ally if neither is Incapacitated.',
    Crafter: '3 Artisan Tool proficiencies, 20% discount on nonmagical items, fast-craft simple gear.',
    Healer: "Battle Medic (Action w/ Healer's Kit spends target Hit Die + Prof); reroll 1s on healing dice.",
    Lucky: 'Luck Points equal to Proficiency Bonus/Long Rest (spend for Advantage or impose Disadvantage).',
    'Magic Initiate (Cleric)': '2 Cleric cantrips (e.g., Guidance, Sacred Flame) + 1st-level spell (e.g., Healing Word) 1/Long Rest.',
    'Magic Initiate (Druid)': '2 Druid cantrips (e.g., Shillelagh, Produce Flame) + 1st-level spell (e.g., Goodberry) 1/Long Rest.',
    'Magic Initiate (Wizard)': '2 Wizard cantrips (e.g., Fire Bolt, Mage Hand) + 1st-level spell (e.g., Shield) 1/Long Rest.',
    Musician: '3 Musical Instruments; grant Heroic Inspiration to allies after Short or Long Rest.',
    'Savage Attacker': 'Once per turn, roll weapon damage dice twice and use either roll.',
    Skilled: 'Gain proficiency in any 3 additional skills or tools.',
    'Tavern Brawler': '1d4 + STR unarmed strike, reroll 1s, Push 5 ft once/turn, improvised weapon proficiency.',
    Tough: '+2 max HP per level.'
  };

  const CLASSES_2024 = {
    Barbarian: { hd: 12, saves: ['STR', 'CON'], numSkills: 2, skillPool: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'], castStat: null, masteries: 2, armor: 'Unarmored / Medium', baseAc: (m) => Math.max(10 + m.DEX + m.CON, 14 + Math.min(2, m.DEX)), weapons: [{ name: 'Greataxe', stat: 'STR', die: '1d12', mastery: 'Cleave', tags: 'Melee' }, { name: 'Handaxe', stat: 'STR', die: '1d6', mastery: 'Vex', tags: 'Thrown 20/60' }], gear: ['Greataxe', 'Handaxes (4)', "Explorer's Pack"], resources: ['Rage (2 / 2 · Long Rest)'], features: 'Rage (+2 melee dmg, Bludgeoning/Piercing/Slashing resistance), Unarmored Defense, Weapon Mastery (2)', spells: [] },
    Bard: { hd: 8, saves: ['DEX', 'CHA'], numSkills: 3, skillPool: ALL_SKILLS.map((x) => x[0]), castStat: 'CHA', masteries: 0, armor: 'Leather Armor (11 + DEX)', baseAc: (m) => 11 + m.DEX, weapons: [{ name: 'Rapier', stat: 'DEX', die: '1d8', mastery: 'Vex', tags: 'Finesse' }, { name: 'Dagger', stat: 'DEX', die: '1d4', mastery: 'Nick', tags: 'Thrown 20/60' }], gear: ['Leather Armor', 'Rapier', 'Dagger (2)', 'Musical Instrument', "Entertainer's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)', 'Bardic Inspiration (CHA mod / Long Rest)'], features: 'Bardic Inspiration (1d6 Bonus Action), Spellcasting (CHA)', spells: ['Vicious Mockery (Cantrip)', 'Minor Illusion (Cantrip)', 'Healing Word (1st, Bonus Action)', 'Dissonant Whispers (1st)', 'Faerie Fire (1st, Conc)', 'Charm Person (1st)'] },
    Cleric: { hd: 8, saves: ['WIS', 'CHA'], numSkills: 2, skillPool: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'], castStat: 'WIS', masteries: 0, armor: 'Chain Shirt + Shield', baseAc: (m) => 13 + Math.min(2, m.DEX) + 2, shield: true, weapons: [{ name: 'Mace', stat: 'STR', die: '1d6', mastery: 'Sap', tags: 'Melee' }], gear: ['Chain Shirt', 'Shield', 'Mace', 'Holy Symbol', "Priest's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)'], features: 'Divine Order (Protector or Thaumaturge), Spellcasting (WIS)', spells: ['Sacred Flame (Cantrip)', 'Guidance (Cantrip, Conc)', 'Thaumaturgy (Cantrip)', 'Bless (1st, Conc)', 'Healing Word (1st, Bonus Action)', 'Guiding Bolt (1st)'] },
    Druid: { hd: 8, saves: ['INT', 'WIS'], numSkills: 2, skillPool: ['Arcana', 'Animal Handling', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival'], castStat: 'WIS', masteries: 0, armor: 'Leather Armor + Shield', baseAc: (m) => 11 + m.DEX + 2, shield: true, weapons: [{ name: 'Quarterstaff', stat: 'WIS', die: '1d6', mastery: 'Topple', tags: 'Shillelagh' }], gear: ['Leather Armor', 'Shield', 'Quarterstaff', 'Druidic Focus', "Explorer's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)'], features: 'Druidic, Primal Order (Magician or Warden), Spellcasting (WIS)', spells: ['Produce Flame (Cantrip)', 'Shillelagh (Cantrip, Bonus Action)', 'Entangle (1st, Conc)', 'Healing Word (1st, Bonus Action)', 'Faerie Fire (1st, Conc)', 'Thunderwave (1st)'] },
    Fighter: { hd: 10, saves: ['STR', 'CON'], numSkills: 2, skillPool: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Persuasion', 'Perception', 'Survival'], castStat: null, masteries: 3, armor: 'Chain Mail + Shield', baseAc: () => 18, shield: true, weapons: [{ name: 'Longsword', stat: 'STR', die: '1d8', mastery: 'Sap', tags: 'Versatile' }, { name: 'Javelin', stat: 'STR', die: '1d6', mastery: 'Slow', tags: 'Thrown 30/120' }], gear: ['Chain Mail', 'Shield', 'Longsword', 'Javelins (4)', "Dungeoneer's Pack"], resources: ['Second Wind (2 / 2 · Short Rest)'], features: 'Fighting Style (Defense/Dueling/Great Weapon), Second Wind (1d10+lvl heal), Weapon Mastery (3)', spells: [] },
    Monk: { hd: 8, saves: ['STR', 'DEX'], numSkills: 2, skillPool: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'], castStat: null, masteries: 0, armor: 'Unarmored Defense (10 + DEX + WIS)', baseAc: (m) => 10 + m.DEX + m.WIS, weapons: [{ name: 'Unarmed Strike', stat: 'DEX', die: '1d6', mastery: '', tags: 'Martial Arts' }, { name: 'Shortsword', stat: 'DEX', die: '1d6', mastery: 'Vex', tags: 'Finesse' }, { name: 'Dagger', stat: 'DEX', die: '1d4', mastery: 'Nick', tags: 'Thrown 20/60' }], gear: ['Shortsword', 'Daggers (5)', "Explorer's Pack"], resources: [], features: 'Martial Arts (1d6 unarmed w/ DEX, Bonus Action unarmed strike), Unarmored Defense', spells: [] },
    Paladin: { hd: 10, saves: ['WIS', 'CHA'], numSkills: 2, skillPool: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'], castStat: 'CHA', masteries: 2, armor: 'Chain Mail + Shield', baseAc: () => 18, shield: true, weapons: [{ name: 'Longsword', stat: 'STR', die: '1d8', mastery: 'Sap', tags: 'Melee' }, { name: 'Javelin', stat: 'STR', die: '1d6', mastery: 'Slow', tags: 'Thrown 30/120' }], gear: ['Chain Mail', 'Shield', 'Longsword', 'Javelins (6)', 'Holy Symbol', "Priest's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)', 'Lay on Hands Pool (5×lvl / Long Rest)'], features: 'Lay on Hands (Bonus Action pool), Spellcasting (CHA, 2024 Lvl 1!), Weapon Mastery (2)', spells: ['Divine Smite (1st, Bonus Action)', 'Bless (1st, Conc)', 'Shield of Faith (1st, Bonus Action, Conc)'] },
    Ranger: { hd: 10, saves: ['STR', 'DEX'], numSkills: 3, skillPool: ['Animal Handling', 'Athletics', 'Insight', 'Investigation', 'Nature', 'Perception', 'Stealth', 'Survival'], castStat: 'WIS', masteries: 2, expertise: 1, armor: 'Studded Leather (12 + DEX)', baseAc: (m) => 12 + m.DEX, weapons: [{ name: 'Longbow', stat: 'DEX', die: '1d8', mastery: 'Slow', tags: 'Range 150/600' }, { name: 'Shortsword', stat: 'DEX', die: '1d6', mastery: 'Vex', tags: 'Finesse' }, { name: 'Scimitar', stat: 'DEX', die: '1d6', mastery: 'Nick', tags: 'Light' }], gear: ['Studded Leather', 'Longbow', 'Arrows (20)', 'Shortsword', 'Scimitar', 'Druidic Focus', "Explorer's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)', "Hunter's Mark (2 / 2 Free · Long Rest)"], features: "Favored Enemy (Hunter's Mark free), Deft Explorer (+1 Expertise), Spellcasting (WIS), Weapon Mastery (2)", spells: ["Hunter's Mark (1st, Bonus Action, Conc)", 'Goodberry (1st)', 'Entangle (1st, Conc)'] },
    Rogue: { hd: 8, saves: ['DEX', 'INT'], numSkills: 4, skillPool: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Persuasion', 'Sleight of Hand', 'Stealth'], castStat: null, masteries: 2, expertise: 2, armor: 'Leather Armor (11 + DEX)', baseAc: (m) => 11 + m.DEX, weapons: [{ name: 'Shortsword', stat: 'DEX', die: '1d6', mastery: 'Vex', tags: 'Finesse' }, { name: 'Dagger', stat: 'DEX', die: '1d4', mastery: 'Nick', tags: 'Thrown 20/60' }, { name: 'Shortbow', stat: 'DEX', die: '1d6', mastery: 'Vex', tags: 'Range 80/320' }], gear: ['Leather Armor', 'Shortsword', 'Daggers (2)', 'Shortbow', 'Arrows (20)', "Thieves' Tools", "Burglar's Pack"], resources: [], features: "Sneak Attack (once/turn), Expertise (2 skills), Thieves' Cant, Weapon Mastery (2)", spells: [] },
    Sorcerer: { hd: 6, saves: ['CON', 'CHA'], numSkills: 2, skillPool: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'], castStat: 'CHA', masteries: 0, armor: 'Unarmored (10 + DEX · Mage Armor 13 + DEX)', baseAc: (m) => 10 + m.DEX, weapons: [{ name: 'Dagger', stat: 'DEX', die: '1d4', mastery: 'Nick', tags: 'Thrown 20/60' }], gear: ['Daggers (2)', 'Arcane Focus', "Dungeoneer's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)', 'Innate Sorcery (2 / 2 · Long Rest)'], features: 'Innate Sorcery (Bonus Action, +1 Spell Save DC & Adv on Sorcerer spell attacks), Spellcasting (CHA)', spells: ['Fire Bolt (Cantrip)', 'Minor Illusion (Cantrip)', 'Ray of Frost (Cantrip)', 'Mage Hand (Cantrip)', 'Shield (1st, Reaction)', 'Burning Hands (1st)'] },
    Warlock: { hd: 8, saves: ['WIS', 'CHA'], numSkills: 2, skillPool: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion'], castStat: 'CHA', masteries: 0, armor: 'Leather Armor (11 + DEX)', baseAc: (m) => 11 + m.DEX, weapons: [{ name: 'Dagger', stat: 'DEX', die: '1d4', mastery: 'Nick', tags: 'Thrown 20/60' }, { name: 'Light Crossbow', stat: 'DEX', die: '1d8', mastery: 'Slow', tags: 'Range 80/320' }], gear: ['Leather Armor', 'Daggers (2)', 'Light Crossbow', 'Crossbow Bolts (20)', 'Arcane Focus', "Scholar's Pack"], resources: ['Pact Slot (1 / 1 · Short Rest)'], features: 'Eldritch Invocation (Pact of the Blade/Tome/Chain or Agonizing Blast), Pact Magic (Short Rest)', spells: ['Eldritch Blast (Cantrip)', 'Minor Illusion (Cantrip)', 'Hex (1st, Bonus Action, Conc)', 'Armor of Agathys (1st)'] },
    Wizard: { hd: 6, saves: ['INT', 'WIS'], numSkills: 2, skillPool: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Nature', 'Religion'], castStat: 'INT', masteries: 0, armor: 'Unarmored (10 + DEX · Mage Armor 13 + DEX)', baseAc: (m) => 10 + m.DEX, weapons: [{ name: 'Quarterstaff', stat: 'STR', die: '1d6', mastery: 'Topple', tags: 'Melee' }, { name: 'Dagger', stat: 'DEX', die: '1d4', mastery: 'Nick', tags: 'Thrown 20/60' }], gear: ['Quarterstaff', 'Dagger', 'Spellbook', 'Arcane Focus', "Scholar's Pack"], resources: ['1st-Level Slots (2 / 2 · Long Rest)', 'Arcane Recovery (1 / 1 · Long Rest)'], features: 'Spellcasting (INT), Ritual Adept, Arcane Recovery (Short Rest)', spells: ['Fire Bolt (Cantrip)', 'Mage Hand (Cantrip)', 'Prestidigitation (Cantrip)', 'Mage Armor (1st)', 'Shield (1st, Reaction)', 'Magic Missile (1st)', 'Sleep (1st)'] }
  };

  const APPEARANCE_SAMPLES = [
    'Scarred brow, dark weathered oilskin cloak, silver signet worn on a scarred thumb',
    'Shaved temples, faded clan tattoos along jawline, patched leather armor smelling of rain and ash',
    'Sharp predatory posture, high-collared slate coat, dull-iron cuffs tucked beneath fingerless gloves',
    'Braided dark hair threaded with copper wire, notched bracers, amber-flecked eyes that rarely blink',
    'Lean and wiry, soot-stained tunic, twin belt knives strapped for a fast reverse draw',
    'Broad-shouldered, frayed cloak pinned with a bone clasp, old burn scar tracing the left forearm'
  ];

  const PERSONALITY_SAMPLES = [
    'Dry, gallows humor; never raises their voice when they intend to draw steel.',
    'Keeps ledgers of every debt and slight—polite to enemies, fiercely protective of the few they trust.',
    'Pragmatic survivor who listens three times as long as they speak and always sits facing the door.',
    'Quietly superstitious, muttering old prayers under their breath before opening a locked door.',
    'Sharp-tongued and restless, bored by court etiquette and quick to test a liar with a grin.',
    'Carries guilt from a past betrayal and takes dangerous contracts hoping to balance the scale.'
  ];

  function pickThree(pool) {
    const copy = [...pool];
    const out = [];
    while (out.length < 3 && copy.length) {
      const i = Math.floor(Math.random() * copy.length);
      out.push(copy.splice(i, 1)[0]);
    }
    return out;
  }

  function safeCampaignDir(prof) {
    if (!prof) return '';
    if (prof.campaignDir) return String(prof.campaignDir).replace(/^\/+|\/+$/g, '');
    if (typeof inferCampaignDirFromPaths === 'function') return String(inferCampaignDirFromPaths(prof) || '');
    const p = String(prof.campaignPath || prof.rulesPath || prof.charPath || '');
    return p.includes('/') ? p.split('/')[0] : '';
  }

  const w = {
    mode: 'new',
    step: 1,
    targetMode: 'existing',
    campaignFolder: 'New_Adventure',
    campaignTitle: 'New Adventure',
    settingTone: 'Gritty Forgotten Realms dark fantasy (Smoke & Steel tone)',
    charName: '',
    charAlias: '',
    gender: 'Male',
    appearance: '',
    personality: '',
    companionLoyalty: '',
    companionCombatRole: '',
    appearanceSamples: pickThree(APPEARANCE_SAMPLES),
    personalitySamples: pickThree(PERSONALITY_SAMPLES),
    species: 'Human',
    lineage: '',
    customTraits: '',
    className: 'Fighter',
    classLevel: 1,
    multiclassEnabled: false,
    multiClassName: 'Rogue',
    multiClassLevel: 1,
    background: 'Soldier',
    humanExtraFeat: 'Tough',
    scoreMethod: 'roll4d6',
    rolledSets: [],
    assignedBase: { STR: 15, DEX: 14, CON: 13, INT: 10, WIS: 12, CHA: 8 },
    asiMode: '2_1',
    asiPlus2: 'STR',
    asiPlus1: 'CON',
    selectedClassSkills: ['Athletics', 'Intimidation'],
    selectedExtraSkill: 'Perception',
    selectedExpertise: [],
    portraitDraft: null,
    fullArtDraft: null,
    missions: [],
    selectedMissionIdx: 0,
    missionTweak: '',
    loadingMsg: ''
  };

  function totalLevel() {
    return (Number(w.classLevel) || 1) + (w.multiclassEnabled ? (Number(w.multiClassLevel) || 1) : 0);
  }
  function profBonusForLevel(lvl) {
    if (lvl >= 17) return 6;
    if (lvl >= 13) return 5;
    if (lvl >= 9) return 4;
    if (lvl >= 5) return 3;
    return 2;
  }
  function classLabelStr() {
    return w.multiclassEnabled
      ? `${w.className} ${w.classLevel} / ${w.multiClassName} ${w.multiClassLevel}`
      : `${w.className} ${w.classLevel}`;
  }

  function modOf(score) { return Math.floor((Number(score) - 10) / 2); }
  function fmtMod(n) { return n >= 0 ? `+${n}` : String(n); }
  function slugify(s) { return String(s || 'hero').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'hero'; }
  function folderify(s) { return String(s || 'Campaign').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Campaign'; }

  function roll4d6DropLowestSet() {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const dice = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1).sort((a, b) => a - b);
      out.push({ dice, dropped: dice[0], total: dice[1] + dice[2] + dice[3] });
    }
    return out.sort((a, b) => b.total - a.total);
  }

  function getPointBuySpent() {
    const cost = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
    return ABILITIES.reduce((s, ab) => s + (cost[w.assignedBase[ab]] ?? 0), 0);
  }

  function computeCharacterStats() {
    const sp = SPECIES_2024[w.species] || SPECIES_2024.Human;
    const cls = CLASSES_2024[w.className] || CLASSES_2024.Fighter;
    const mCls = w.multiclassEnabled ? (CLASSES_2024[w.multiClassName] || null) : null;
    const bg = BACKGROUNDS_2024[w.background] || BACKGROUNDS_2024.Soldier;
    const lvl = totalLevel();
    const pb = profBonusForLevel(lvl);

    const scores = {};
    ABILITIES.forEach((ab) => {
      let val = Number(w.assignedBase[ab]) || 10;
      if (w.asiMode === '2_1') {
        if (ab === w.asiPlus2) val += 2;
        else if (ab === w.asiPlus1) val += 1;
      } else if (bg.stats.includes(ab)) {
        val += 1;
      }
      scores[ab] = Math.min(20, val);
    });
    const mods = {};
    ABILITIES.forEach((ab) => { mods[ab] = modOf(scores[ab]); });

    const feats = [bg.feat];
    if (w.species === 'Human' && w.humanExtraFeat && !feats.includes(w.humanExtraFeat)) feats.push(w.humanExtraFeat);
    const hasAlert = feats.includes('Alert');
    const hasTough = feats.includes('Tough');

    const avgDie = (hd) => Math.floor(hd / 2) + 1;
    const primaryHp = cls.hd + mods.CON + Math.max(0, (Number(w.classLevel) || 1) - 1) * (avgDie(cls.hd) + mods.CON);
    const multiHp = mCls ? (Number(w.multiClassLevel) || 1) * (avgDie(mCls.hd) + mods.CON) : 0;
    const maxHp = Math.max(1, primaryHp + multiHp + (hasTough ? 2 * lvl : 0) + ((sp.bonusHpPerLevel || 0) * lvl));
    const ac = cls.baseAc(mods);
    const init = mods.DEX + (hasAlert ? pb : 0);

    const profSkills = new Set(bg.skills);
    (w.selectedClassSkills || []).forEach((sk) => profSkills.add(sk));
    if (sp.extraSkill && w.selectedExtraSkill) profSkills.add(w.selectedExtraSkill);

    const expSet = new Set(w.selectedExpertise || []);
    const skills = ALL_SKILLS.map(([name, ab]) => {
      const bonus = expSet.has(name) ? pb * 2 : (profSkills.has(name) ? pb : 0);
      return { name, ab, mod: mods[ab] + bonus, prof: profSkills.has(name), exp: expSet.has(name) };
    });

    const castStat = cls.castStat || mCls?.castStat || (feats.some((f) => /Magic Initiate \(Wizard\)/.test(f)) ? 'INT' : feats.some((f) => /Magic Initiate/.test(f)) ? 'WIS' : null);
    const spellDc = castStat ? 8 + pb + mods[castStat] : null;
    const spellAtk = castStat ? pb + mods[castStat] : null;

    const weapons = cls.weapons.map((wp) => {
      const useStat = wp.stat === 'DEX' ? (mods.DEX >= mods.STR ? 'DEX' : 'STR') : wp.stat;
      const abMod = mods[useStat] ?? mods.STR;
      return { ...wp, atk: pb + abMod, dmgMod: abMod };
    });

    return { sp, cls, mCls, bg, lvl, pb, scores, mods, feats, maxHp, ac, init, profSkills, expSet, skills, castStat, spellDc, spellAtk, weapons };
  }

  function syncBackgroundDefaults() {
    const bg = BACKGROUNDS_2024[w.background] || BACKGROUNDS_2024.Soldier;
    if (!bg.stats.includes(w.asiPlus2)) w.asiPlus2 = bg.stats[0];
    if (!bg.stats.includes(w.asiPlus1) || w.asiPlus1 === w.asiPlus2) w.asiPlus1 = bg.stats.find((s) => s !== w.asiPlus2) || bg.stats[1];
    const cls = CLASSES_2024[w.className] || CLASSES_2024.Fighter;
    const bgSet = new Set(bg.skills);
    const valid = cls.skillPool.filter((s) => !bgSet.has(s));
    w.selectedClassSkills = valid.slice(0, cls.numSkills);
    if (cls.expertise) w.selectedExpertise = Array.from(new Set([...bg.skills, ...w.selectedClassSkills])).slice(0, cls.expertise);
    else w.selectedExpertise = [];
    if (!w.selectedExtraSkill || bgSet.has(w.selectedExtraSkill) || w.selectedClassSkills.includes(w.selectedExtraSkill)) {
      w.selectedExtraSkill = ALL_SKILLS.map((x) => x[0]).find((s) => !bgSet.has(s) && !w.selectedClassSkills.includes(s)) || 'Perception';
    }
  }

  function buildWizardCharMarkdowns(calc, missionObj) {
    const name = (w.charName || 'Vaelen Dusk').trim();
    const alias = (w.charAlias || '').trim();
    const titleLine = alias ? `${name} (Alias: ${alias})` : name;
    const spLine = w.lineage ? `${w.species} (${w.lineage})` : w.species;
    const slug = slugify(alias || name);
    const hdStr = calc.mCls
      ? `${w.classLevel}d${calc.cls.hd} + ${w.multiClassLevel}d${calc.mCls.hd}`
      : `${calc.lvl}d${calc.cls.hd}`;
    const resLines = [
      `- **Hit Dice (${hdStr}):** ${calc.lvl} / ${calc.lvl} (Long Rest)`,
      ...calc.cls.resources.map((r) => `- **${r.split('(')[0].trim()}:** ${r.includes('(') ? r.slice(r.indexOf('(') + 1, r.lastIndexOf(')')) : '1 / 1'}`),
      ...(calc.mCls ? calc.mCls.resources.map((r) => `- **${r.split('(')[0].trim()}:** ${r.includes('(') ? r.slice(r.indexOf('(') + 1, r.lastIndexOf(')')) : '1 / 1'}`) : [])
    ];
    if (calc.feats.includes('Lucky')) resLines.push(`- **Luck Points:** ${calc.pb} / ${calc.pb} (Long Rest)`);
    if (calc.feats.some((f) => /Magic Initiate/i.test(f))) resLines.push('- **Origin Magic (1st):** 1 / 1 (Long Rest)');

    const sheetMd = [
      `# ${titleLine} — Character Sheet`, '',
      `- **True Name:** ${name}`,
      alias ? `- **Alias:** ${alias}` : '',
      `- **Gender:** ${w.gender || 'Unspecified'}`,
      `- **Species:** ${spLine}`,
      `- **Background:** ${w.background} (${calc.bg.stats.join(' / ')} · Tool: ${calc.bg.tool} · Origin Feat: ${calc.bg.feat})`,
      `- **Class:** ${classLabelStr()}`,
      `- **Level:** ${calc.lvl}`,
      `- **Proficiency Bonus:** +${calc.pb}`,
      `- **Speed:** ${calc.sp.speed} ft${calc.sp.darkvision ? ` | **Darkvision:** ${calc.sp.darkvision} ft` : ''}`, '',
      '## Ability Scores', '',
      ...ABILITIES.map((ab) => `- **${ab}:** ${calc.scores[ab]} (${fmtMod(calc.mods[ab])})`), '',
      '## Saving Throws', '',
      `- ${ABILITIES.map((ab) => { const p = calc.cls.saves.includes(ab); return `**${ab}:** ${fmtMod(calc.mods[ab] + (p ? calc.pb : 0))}${p ? ' *(Prof)*' : ''}`; }).join(' | ')}`, '',
      '## Combat & Weapons', '',
      ...calc.weapons.map((wp) => `- **${wp.name} (${wp.tags}):** ${fmtMod(wp.atk)} to hit, ${wp.die}${wp.dmgMod === 0 ? '' : fmtMod(wp.dmgMod)}${wp.mastery ? ` *(Mastery: ${wp.mastery})*` : ''}`),
      calc.spellDc ? `- **Spell Save DC:** ${calc.spellDc} | **Spell Attack:** ${fmtMod(calc.spellAtk)}` : '', '',
      '## Skills & Senses', '',
      `- **Initiative:** ${fmtMod(calc.init)}${calc.feats.includes('Alert') ? ` *(Alert +${calc.pb} included)*` : ''}`,
      `- ${calc.skills.filter((s) => s.prof || s.mod >= 2).map((s) => `**${s.name}:** ${fmtMod(s.mod)}${s.exp ? ' *(Exp)*' : s.prof ? ' *(Prof)*' : ''}`).join(' | ')}`, '',
      '## Features & Traits', '',
      `- **${w.className} ${w.classLevel}:** ${calc.cls.features}`,
      calc.mCls ? `- **${w.multiClassName} ${w.multiClassLevel}:** ${calc.mCls.features}` : '',
      `- **${w.species}:** ${w.species === 'Custom' && w.customTraits.trim() ? w.customTraits.trim() : calc.sp.traits}`,
      w.species === 'Custom' && w.customTraits.trim() && calc.sp.traits !== w.customTraits.trim() ? `- **Custom Notes:** ${calc.sp.traits}` : '',
      ...calc.feats.map((f) => `- **${f} (Origin Feat):** ${ORIGIN_FEATS[f] || '2024 Origin Feat'}`), '',
      calc.cls.spells.length > 0 ? '## Spells\n\n' + calc.cls.spells.map((sp) => `- **${sp}**`).join('\n') + '\n' : '',
      '## AI Personality & Tactics', '',
      `- **Personality / Voice:** ${w.personality || 'Resourceful, observant, speaks with sharp clarity under pressure.'}`,
      w.companionLoyalty ? `- **Loyalty & Moral Lines:** ${w.companionLoyalty}` : '',
      w.companionCombatRole ? `- **Combat Instincts:** ${w.companionCombatRole}` : '',
      `- **Appearance:** ${w.appearance || `${w.gender} ${spLine} ${classLabelStr()}`}`
    ].filter(Boolean).join('\n') + '\n';

    const stateMd = [
      `# ${name} — Live State`, '',
      `- **HP:** ${calc.maxHp} / ${calc.maxHp} | **Temp HP:** 0`,
      `- **AC:** ${calc.ac} (${calc.cls.armor})`,
      ...resLines,
      '- **Concentration:** None',
      '- **Conditions:** None',
      `- **Gold:** 50 gp | **XP:** 0`, ''
    ].join('\n');

    const inventoryMd = [
      `# ${name} — Inventory`, '',
      '## Equipped',
      ...calc.cls.gear.map((g) => `- ${g}`), '',
      '## Tools & Kits',
      `- ${calc.bg.tool} (1)`, '',
      '## Adventuring Gear & Consumables',
      '- Potion of Healing: 1',
      `- Background Kit: ${calc.bg.gear}`, ''
    ].join('\n');

    const historyMd = [
      `# ${name} — History & Hooks`, '',
      '## Origin & Identity',
      `- **Gender:** ${w.gender || 'Unspecified'}`,
      `- **Species & Lineage:** ${spLine}`,
      w.species === 'Custom' && w.customTraits.trim() ? `- **Custom Traits:** ${w.customTraits.trim()}` : '',
      `- **Background:** ${w.background} (${calc.bg.feat})`,
      `- **Appearance:** ${w.appearance || 'Weathered practical adventuring gear.'}`,
      `- **Personality:** ${w.personality || 'Driven, cautious, and quick to improvise.'}`, '',
      '## Opening Hook',
      `- **${missionObj?.title || 'Opening Scene'}:** ${missionObj?.hook || 'Steps into a dangerous new situation.'}`, ''
    ].join('\n');

    return { slug, name, sheetMd, stateMd, inventoryMd, historyMd };
  }

  function ensureWizardModal() {
    let el = document.getElementById('campaign-wizard-modal');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'campaign-wizard-modal';
    el.className = 'hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4';
    el.innerHTML = `<div id="wizard-card" class="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-surface border border-amber-500/40 shadow-2xl overflow-hidden"></div>`;
    document.body.appendChild(el);
    return el;
  }

  function closeWizard() {
    document.getElementById('campaign-wizard-modal')?.classList.add('hidden');
  }

  function renderWizard() {
    const card = document.getElementById('wizard-card');
    if (!card) return;
    const calc = computeCharacterStats();
    const bg = BACKGROUNDS_2024[w.background] || BACKGROUNDS_2024.Soldier;
    const sp = SPECIES_2024[w.species] || SPECIES_2024.Human;
    const cls = CLASSES_2024[w.className] || CLASSES_2024.Fighter;
    const mCls = w.multiclassEnabled ? CLASSES_2024[w.multiClassName] : null;
    const existingFolders = (state.discoveredCampaigns || []).map((d) => d.dir).filter(Boolean);
    const hasExistingChars = Array.isArray(state.repoCharacters) && state.repoCharacters.length > 0;

    const maxStep = w.mode === 'companion' ? 3 : 4;
    const stepPills = (w.mode === 'companion' ? [1, 2, 3] : [1, 2, 3, 4]).map((n) => {
      const lbls = { 1: '1. Identity & Class', 2: '2. Background & Stats', 3: w.mode === 'companion' ? '3. AI Personality & Portrait' : '3. Portraits & Art', 4: '4. Opening Hooks' };
      const act = w.step === n;
      return `<button type="button" data-wiz-step="${n}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${act ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-canvas border-stone-800 text-stone-400 hover:text-stone-200'}">${lbls[n]}</button>`;
    }).join('');

    let bodyHtml = '';
    if (w.loadingMsg) {
      bodyHtml = `<div class="py-12 text-center space-y-3"><div class="mx-auto h-10 w-10 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center animate-ember text-amber-300 text-xl">&#9876;</div><p class="font-display text-sm text-amber-200">${escapeHtml(w.loadingMsg)}</p></div>`;
    } else if (w.step === 1) {
      const lineagesHtml = Array.isArray(sp.lineages)
        ? `<div><label class="block text-stone-400 mb-1">Lineage</label><select id="wiz-lineage" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100 text-xs">${sp.lineages.map((l) => `<option value="${escapeHtml(l)}" ${w.lineage === l ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('')}</select></div>`
        : '';
      const levelOpts = Array.from({ length: 20 }, (_, i) => i + 1).map((n) => `<option value="${n}" ${Number(w.classLevel) === n ? 'selected' : ''}>Lvl ${n}</option>`).join('');
      const multiLevelOpts = Array.from({ length: 19 }, (_, i) => i + 1).map((n) => `<option value="${n}" ${Number(w.multiClassLevel) === n ? 'selected' : ''}>Lvl ${n}</option>`).join('');

      const trackedAllyNames = (state.companions || []).map((c) => c.name).filter(Boolean);
      bodyHtml = `
        ${w.mode === 'companion' ? `
          <div class="p-3 rounded-xl bg-violet-950/25 border border-violet-400/45 space-y-2 text-xs">
            <p class="font-semibold text-violet-200">Auto-Fill Companion from Active Story</p>
            ${trackedAllyNames.length > 0 ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] text-stone-400">In Party:</span>${trackedAllyNames.map((n) => `<button type="button" data-import-npc="${escapeHtml(n)}" class="wiz-npc-chip px-2 py-0.5 rounded-lg bg-surfaceAlt hover:bg-stone-700 border border-violet-400/40 text-violet-100 text-[11px] font-medium">&#10024; ${escapeHtml(n)}</button>`).join('')}</div>` : ''}
            <div class="flex items-center gap-2">
              <input id="wiz-import-npc-name" type="text" placeholder="Type NPC name from story (e.g. Vrakor, Whisperer)..." value="${escapeHtml(w.charName)}" class="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-canvas border border-stone-700 text-stone-100" />
              <button id="wiz-import-npc-btn" type="button" class="shrink-0 px-3 py-1.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-stone-950 font-bold">&#10024; Auto-Fill</button>
            </div>
          </div>` : ''}
        ${hasExistingChars && w.mode !== 'companion' ? `
          <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-sky-500/10 border border-sky-400/35 text-xs">
            <span class="text-sky-200">Already have a hero in this campaign?</span>
            <button id="wiz-use-existing-btn" type="button" class="px-3 py-1.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/60 text-sky-100 font-semibold transition">Use Existing Character →</button>
          </div>` : ''}
        <details class="${w.mode === 'companion' ? 'hidden ' : ''}p-3 rounded-xl bg-surfaceAlt/50 border border-stone-800 text-xs">
          <summary class="cursor-pointer select-none flex items-center justify-between gap-2 text-amber-300 font-semibold">
            <span>Campaign Destination: ${w.targetMode === 'existing' ? escapeHtml(w.campaignFolder || 'Current Campaign') : escapeHtml(w.campaignTitle)}</span>
            <span class="text-[10px] text-stone-400 font-normal">Click to change</span>
          </summary>
          <div class="space-y-2 pt-2.5 mt-2 border-t border-stone-800">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><label class="block text-stone-400 mb-1">Mode</label><select id="wiz-target-mode" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100"><option value="new" ${w.targetMode === 'new' ? 'selected' : ''}>Create New Campaign Folder</option>${existingFolders.length ? `<option value="existing" ${w.targetMode === 'existing' ? 'selected' : ''}>Add Character to Existing Campaign</option>` : ''}</select></div>
              ${w.targetMode === 'new'
                ? `<div><label class="block text-stone-400 mb-1">New Campaign Name</label><input id="wiz-camp-title" type="text" value="${escapeHtml(w.campaignTitle)}" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>`
                : `<div><label class="block text-stone-400 mb-1">Existing Folder</label><select id="wiz-existing-folder" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${existingFolders.map((f) => `<option value="${escapeHtml(f)}" ${w.campaignFolder === f ? 'selected' : ''}>${escapeHtml(f)}</option>`).join('')}</select></div>`}
            </div>
            <div><label class="block text-stone-400 mb-1">World Setting &amp; Tone</label><input id="wiz-setting-tone" type="text" value="${escapeHtml(w.settingTone)}" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>
          </div>
        </details>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div class="sm:col-span-2"><label class="block text-stone-400 mb-1">Character Name</label><input id="wiz-char-name" type="text" placeholder="e.g. Seraphina Vale" value="${escapeHtml(w.charName)}" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>
          <div><label class="block text-stone-400 mb-1">Alias / Title</label><input id="wiz-char-alias" type="text" placeholder="e.g. Ash" value="${escapeHtml(w.charAlias)}" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div><label class="block text-stone-400 mb-1">Species / Race (Core + Expanded)</label><select id="wiz-species" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${Object.keys(SPECIES_2024).map((k) => `<option value="${k}" ${w.species === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
          <div><label class="block text-stone-400 mb-1">Gender</label><select id="wiz-gender" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100"><option value="Male" ${w.gender === 'Male' ? 'selected' : ''}>Male</option><option value="Female" ${w.gender === 'Female' ? 'selected' : ''}>Female</option><option value="Non-binary" ${w.gender === 'Non-binary' ? 'selected' : ''}>Non-binary</option><option value="Unspecified" ${w.gender === 'Unspecified' ? 'selected' : ''}>Unspecified</option></select></div>
        </div>
        ${lineagesHtml}
        <div class="p-2.5 rounded-xl bg-canvas border border-amber-500/30 text-[11px] text-stone-300 space-y-1.5">
          <p class="text-[10px] uppercase tracking-wider font-bold text-amber-300 mb-0.5">${escapeHtml(w.species)} Traits</p>
          <p>${escapeHtml(sp.traits)}</p>
          ${w.species === 'Custom' ? `<div><label class="block text-[10px] text-stone-400 mb-1">Custom Traits / Notes (saved to Sheet &amp; History)</label><input id="wiz-custom-traits" type="text" placeholder="e.g. Horns 1d6, Darkvision 60 ft, Keen Scent..." value="${escapeHtml(w.customTraits)}" class="w-full px-2 py-1.5 rounded-lg bg-surface border border-stone-700 text-stone-100 text-[11px]" /></div>` : ''}
        </div>
        <div class="p-3 rounded-xl bg-surfaceAlt/50 border border-stone-800 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] uppercase tracking-wider font-bold text-sky-300">Class &amp; Level (Total: Lvl ${calc.lvl})</span>
            <label class="inline-flex items-center gap-1.5 text-[11px] text-stone-300 cursor-pointer select-none">
              <input id="wiz-multiclass-chk" type="checkbox" ${w.multiclassEnabled ? 'checked' : ''} class="rounded bg-canvas border-stone-600 text-amber-500" />
              <span>Multiclass</span>
            </label>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div class="col-span-2"><label class="block text-stone-400 mb-1">Primary Class</label><select id="wiz-class" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${Object.keys(CLASSES_2024).map((k) => `<option value="${k}" ${w.className === k ? 'selected' : ''}>${k} (d${CLASSES_2024[k].hd})</option>`).join('')}</select></div>
            <div><label class="block text-stone-400 mb-1">Level</label><select id="wiz-class-level" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${levelOpts}</select></div>
          </div>
          ${w.multiclassEnabled ? `
          <div class="grid grid-cols-3 gap-2 pt-1 border-t border-stone-800">
            <div class="col-span-2"><label class="block text-stone-400 mb-1">Secondary Class</label><select id="wiz-multiclass-name" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${Object.keys(CLASSES_2024).filter((k) => k !== w.className).map((k) => `<option value="${k}" ${w.multiClassName === k ? 'selected' : ''}>${k} (d${CLASSES_2024[k].hd})</option>`).join('')}</select></div>
            <div><label class="block text-stone-400 mb-1">Level</label><select id="wiz-multiclass-level" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${multiLevelOpts}</select></div>
          </div>` : ''}
        </div>
        <div class="p-2.5 rounded-xl bg-canvas border border-sky-500/30 text-[11px] text-stone-300 space-y-1">
          <p class="text-[10px] uppercase tracking-wider font-bold text-sky-300">${escapeHtml(classLabelStr())} Features</p>
          <p>${escapeHtml(cls.features)}</p>
          ${mCls ? `<p class="pt-1 border-t border-stone-800"><strong class="text-sky-200">${escapeHtml(w.multiClassName)} ${w.multiClassLevel}:</strong> ${escapeHtml(mCls.features)}</p>` : ''}
        </div>`;
    } else if (w.step === 2) {
      const bgSet = new Set(bg.skills);
      const classPool = cls.skillPool.filter((s) => !bgSet.has(s));
      const pbSpent = getPointBuySpent();
      const scoreRows = ABILITIES.map((ab) => {
        const base = w.assignedBase[ab];
        const final = calc.scores[ab];
        const m = calc.mods[ab];
        const ctrl = w.scoreMethod === 'pointbuy'
          ? `<div class="flex items-center gap-1"><button type="button" data-pb-ab="${ab}" data-pb-d="-1" class="pb-btn w-6 h-6 rounded bg-surfaceAlt border border-stone-700">-</button><span class="w-6 text-center font-bold">${base}</span><button type="button" data-pb-ab="${ab}" data-pb-d="1" class="pb-btn w-6 h-6 rounded bg-surfaceAlt border border-stone-700">+</button></div>`
          : w.scoreMethod === 'roll4d6' && w.rolledSets.length === 6
            ? `<select data-assign-ab="${ab}" class="ab-assign-sel px-2 py-1 rounded bg-surfaceAlt border border-stone-700 text-stone-100 text-xs">${w.rolledSets.map((r) => `<option value="${r.total}" ${base === r.total ? 'selected' : ''}>${r.total} [${r.dice.slice(1).join('+')}]</option>`).join('')}</select>`
            : `<select data-assign-ab="${ab}" class="ab-assign-sel px-2 py-1 rounded bg-surfaceAlt border border-stone-700 text-stone-100 text-xs">${[15, 14, 13, 12, 10, 8].map((v) => `<option value="${v}" ${base === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
        return `<div class="p-2 rounded-xl bg-canvas border border-stone-800 flex flex-col items-center gap-1"><span class="text-[10px] font-bold text-amber-300">${ab}</span>${ctrl}<span class="text-xs font-bold text-emerald-300">Final ${final} (${fmtMod(m)})</span></div>`;
      }).join('');
      const rolledSummary = (w.scoreMethod === 'roll4d6' && w.rolledSets.length === 6)
        ? `<div class="flex flex-wrap gap-1.5 text-[10px]">${w.rolledSets.map((r) => `<span class="px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-stone-200"><strong>${r.total}</strong> (<span class="line-through text-rose-400">${r.dropped}</span>,${r.dice.slice(1).join(',')})</span>`).join('')}</div>`
        : '';
      bodyHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div><label class="block text-stone-400 mb-1">2024 Background</label><select id="wiz-background" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${Object.keys(BACKGROUNDS_2024).map((k) => `<option value="${k}" ${w.background === k ? 'selected' : ''}>${k} (${BACKGROUNDS_2024[k].feat})</option>`).join('')}</select></div>
          <div><label class="block text-stone-400 mb-1">Background Ability Bonus</label><select id="wiz-asi-mode" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100"><option value="2_1" ${w.asiMode === '2_1' ? 'selected' : ''}>+2 to one, +1 to another</option><option value="1_1_1" ${w.asiMode === '1_1_1' ? 'selected' : ''}>+1 to all three (${bg.stats.join('/')})</option></select></div>
        </div>
        ${w.asiMode === '2_1' ? `<div class="grid grid-cols-2 gap-2 text-xs"><div><label class="block text-stone-400 mb-1">+2 Ability</label><select id="wiz-asi-p2" class="w-full px-2 py-1.5 rounded-xl bg-canvas border border-stone-700 text-stone-100">${bg.stats.map((s) => `<option value="${s}" ${w.asiPlus2 === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div><label class="block text-stone-400 mb-1">+1 Ability</label><select id="wiz-asi-p1" class="w-full px-2 py-1.5 rounded-xl bg-canvas border border-stone-700 text-stone-100">${bg.stats.filter((s) => s !== w.asiPlus2).map((s) => `<option value="${s}" ${w.asiPlus1 === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>` : ''}
        ${w.species === 'Human' ? `<div class="text-xs"><label class="block text-stone-400 mb-1">Human Versatile Bonus Origin Feat</label><select id="wiz-human-feat" class="w-full px-2.5 py-1.5 rounded-xl bg-canvas border border-stone-700 text-stone-100">${Object.keys(ORIGIN_FEATS).filter((f) => f !== bg.feat).map((f) => `<option value="${f}" ${w.humanExtraFeat === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>` : ''}
        <div class="p-3 rounded-xl bg-surfaceAlt/60 border border-stone-800 space-y-2 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-semibold text-amber-200">Ability Scores</span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-score-m="roll4d6" class="score-m-btn px-2 py-1 rounded-lg border ${w.scoreMethod === 'roll4d6' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-canvas border-stone-700 text-stone-300'}">Roll 4d6</button>
              <button type="button" data-score-m="standard" class="score-m-btn px-2 py-1 rounded-lg border ${w.scoreMethod === 'standard' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-canvas border-stone-700 text-stone-300'}">Standard</button>
              <button type="button" data-score-m="pointbuy" class="score-m-btn px-2 py-1 rounded-lg border ${w.scoreMethod === 'pointbuy' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-canvas border-stone-700 text-stone-300'}">Point Buy (${27 - pbSpent})</button>
              ${w.scoreMethod === 'roll4d6' ? `<button id="wiz-roll-4d6-btn" type="button" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-200 font-bold">&#127922; Roll 6</button>` : ''}
            </div>
          </div>
          ${rolledSummary}
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">${scoreRows}</div>
        </div>
        <div class="p-3 rounded-xl bg-surfaceAlt/60 border border-stone-800 space-y-2 text-xs">
          <span class="font-semibold text-stone-200 block">Skills (${bg.skills.join(', ')} from ${w.background} + pick ${cls.numSkills} from ${w.className})</span>
          <div class="flex flex-wrap gap-1.5">
            ${classPool.map((sk) => {
              const on = w.selectedClassSkills.includes(sk);
              return `<button type="button" data-wiz-skill="${escapeHtml(sk)}" class="wiz-skill-btn px-2 py-1 rounded-lg border text-[11px] ${on ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold' : 'bg-canvas border-stone-700 text-stone-400'}">${escapeHtml(sk)}</button>`;
            }).join('')}
          </div>
          ${sp.extraSkill ? `<div class="pt-1"><label class="text-[11px] text-amber-300">${escapeHtml(w.species)} Bonus Skill (+1): </label><select id="wiz-extra-skill" class="px-2 py-1 rounded bg-canvas border border-stone-700 text-xs text-stone-100">${ALL_SKILLS.map((x) => x[0]).filter((s) => !bgSet.has(s) && !w.selectedClassSkills.includes(s)).map((s) => `<option value="${s}" ${w.selectedExtraSkill === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>` : ''}
        </div>
        <div class="p-2.5 rounded-xl bg-canvas border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span><strong class="text-emerald-300">HP:</strong> ${calc.maxHp}</span>
          <span><strong class="text-stone-200">AC:</strong> ${calc.ac}</span>
          <span><strong class="text-amber-300">Init:</strong> ${fmtMod(calc.init)}</span>
          ${calc.spellDc ? `<span><strong class="text-violet-300">Spell DC:</strong> ${calc.spellDc}</span>` : ''}
          <span><strong class="text-sky-300">Feat:</strong> ${escapeHtml(calc.feats.join(', '))}</span>
        </div>`;
    } else if (w.step === 3) {
      const renderDraftBox = (kind, draftObj, label) => `
        <div class="p-3 rounded-xl bg-surfaceAlt/60 border border-stone-800 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-semibold text-amber-200">${label}</span>
            <div class="flex items-center gap-1">
              <button type="button" data-wiz-art="${kind}" data-art-m="auto" class="wiz-art-btn px-2 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/50 text-violet-200 text-[11px] font-semibold">AI Art</button>
              <button type="button" data-wiz-art="${kind}" data-art-m="free_raster" class="wiz-art-btn px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[11px] font-semibold">Free Paint</button>
              <button type="button" data-wiz-art="${kind}" data-art-m="svg" class="wiz-art-btn px-2 py-1 rounded-lg bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-[11px]">SVG</button>
            </div>
          </div>
          ${draftObj ? `<div class="rounded-lg overflow-hidden border border-stone-700 bg-canvas max-h-52 flex items-center justify-center">${draftObj.isSvg ? draftObj.svgText : `<img src="${draftObj.dataUrl}" class="max-h-52 object-contain" />`}</div>` : '<p class="text-[11px] text-stone-400">Optional — generate art after tweaking appearance &amp; personality above.</p>'}
        </div>`;
      bodyHtml = `
        <div class="p-3 rounded-xl bg-surfaceAlt/60 border border-stone-800 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <label class="font-semibold text-amber-200">Visual Appearance (used for Portrait &amp; Art)</label>
            <button id="wiz-shuffle-app-btn" type="button" class="text-[10px] px-2 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300">&#8635; 3 New Samples</button>
          </div>
          <div class="flex flex-col gap-1">
            ${w.appearanceSamples.map((s, i) => `<button type="button" data-app-sample="${i}" class="wiz-app-sample text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-canvas hover:bg-stone-800 border border-stone-700/80 text-stone-300 transition">${escapeHtml(s)}</button>`).join('')}
          </div>
          <textarea id="wiz-appearance" rows="2" placeholder="Describe face, hair, armor, scars, cloak, lighting..." class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${escapeHtml(w.appearance)}</textarea>
        </div>
        <div class="p-3 rounded-xl bg-surfaceAlt/60 border border-stone-800 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <label class="font-semibold text-sky-200">Personality, Speech &amp; Hook</label>
            <button id="wiz-shuffle-pers-btn" type="button" class="text-[10px] px-2 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300">&#8635; 3 New Samples</button>
          </div>
          <div class="flex flex-col gap-1">
            ${w.personalitySamples.map((s, i) => `<button type="button" data-pers-sample="${i}" class="wiz-pers-sample text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-canvas hover:bg-stone-800 border border-stone-700/80 text-stone-300 transition">${escapeHtml(s)}</button>`).join('')}
          </div>
          <textarea id="wiz-personality" rows="2" placeholder="Voice, quirks, secrets, blood debts..." class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100">${escapeHtml(w.personality)}</textarea>
        </div>
        ${w.mode === 'companion' ? `
        <div class="p-3 rounded-xl bg-surfaceAlt/60 border border-sky-400/35 space-y-2 text-xs">
          <p class="font-semibold text-sky-200">AI Companion Behavior (Strictly Followed by DM)</p>
          <div><label class="block text-stone-400 mb-1">Loyalty, Relationship to Hero &amp; Boundaries</label><input id="wiz-comp-loyalty" type="text" placeholder="e.g. Owes hero a life debt; never harms innocents, distrusts mages" value="${escapeHtml(w.companionLoyalty)}" class="w-full px-2.5 py-1.5 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>
          <div><label class="block text-stone-400 mb-1">Combat Instincts</label><input id="wiz-comp-combat" type="text" placeholder="e.g. Flanks with shortbow, saves Healing Word for downed allies" value="${escapeHtml(w.companionCombatRole)}" class="w-full px-2.5 py-1.5 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>
        </div>` : ''}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${renderDraftBox('portrait', w.portraitDraft, 'Portrait (1:1)')}
          ${renderDraftBox('character', w.fullArtDraft, 'Full Character Art')}
        </div>`;
    } else if (w.step === 4) {
      const mCards = w.missions.length > 0
        ? w.missions.map((m, idx) => {
            const sel = w.selectedMissionIdx === idx;
            return `<button type="button" data-miss-idx="${idx}" class="wiz-miss-btn w-full text-left p-3 rounded-xl border transition space-y-1 ${sel ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50' : 'bg-surfaceAlt/60 border-stone-800 hover:border-stone-600'}">
              <div class="flex items-center justify-between gap-2"><span class="font-display text-sm text-amber-200">${idx + 1}. ${escapeHtml(m.title)}</span><span class="text-[10px] px-2 py-0.5 rounded bg-canvas border border-stone-700 text-sky-300">${escapeHtml(m.tone || 'Opening Hook')}</span></div>
              <p class="text-[11px] text-stone-400"><strong>Location:</strong> ${escapeHtml(m.location || 'Unknown')} · <strong>Contact:</strong> ${escapeHtml(m.npc || 'Unknown')}</p>
              <p class="text-xs text-stone-200 leading-relaxed">${escapeHtml(m.hook)}</p>
            </button>`;
          }).join('')
        : '<p class="text-xs text-stone-400">Click <strong>Generate</strong> to pitch 3 opening hooks tailored to your species, class, background, and campaign setting.</p>';
      bodyHtml = `
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs text-stone-300">Generate 3 tailored opening hooks and pick where your story begins.</p>
          <button id="wiz-gen-missions-btn" type="button" class="shrink-0 px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-xs font-bold">${w.missions.length ? '↻ Regenerate' : 'Generate'}</button>
        </div>
        <div class="space-y-2">${mCards}</div>
        ${w.missions.length > 0 ? `<div class="text-xs"><label class="block text-stone-400 mb-1">Optional Tweak for Chosen Hook</label><input id="wiz-mission-tweak" type="text" placeholder="e.g. Start in heavy rain, make the NPC an old rival..." value="${escapeHtml(w.missionTweak)}" class="w-full px-2.5 py-2 rounded-xl bg-canvas border border-stone-700 text-stone-100" /></div>` : ''}`;
    }

    const footerBtns = `
      <div class="flex items-center justify-between gap-2 pt-3 border-t border-stone-800 shrink-0">
        <button id="wiz-prev-btn" type="button" ${w.step <= 1 ? 'disabled' : ''} class="px-3 py-2 rounded-xl bg-surfaceAlt border border-stone-700 text-stone-300 disabled:opacity-40 text-xs font-medium">← Back</button>
        <div class="flex items-center gap-2">
          ${w.mode === 'companion' && w.step >= 3
            ? `<button id="wiz-save-companion-btn" type="button" class="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-stone-950 text-xs font-bold">Save Companion to Party →</button>`
            : (w.step < maxStep
              ? `<button id="wiz-next-btn" type="button" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold">Next →</button>`
              : `<button id="wiz-finish-btn" type="button" ${w.missions.length === 0 ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-stone-950 text-xs font-bold">Build Campaign &amp; Start Play →</button>`)}
        </div>
      </div>`;

    const kicker = w.mode === 'companion' ? '2024 Ally Builder' : 'D&D 2024 Creator';
    const heading = w.mode === 'companion' ? 'Companion & Ally Builder' : 'Character & Opening Hooks Builder';

    card.innerHTML = `
      <div class="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-stone-800 shrink-0">
        <div><p class="text-[10px] uppercase tracking-widest text-amber-400 font-bold">${kicker}</p><h3 class="font-display text-base text-stone-100">${heading}</h3></div>
        <button id="wiz-close-btn" type="button" class="text-xs px-2.5 py-1 rounded-lg bg-surfaceAlt border border-stone-700 text-stone-300 hover:text-white">Close</button>
      </div>
      <div class="px-5 pt-2.5 pb-2 border-b border-stone-800/80 flex flex-wrap gap-1.5 shrink-0">${stepPills}</div>
      <div class="flex-1 min-h-0 overflow-y-auto p-5 space-y-3">${bodyHtml}</div>
      <div class="px-5 pb-4">${footerBtns}</div>`;

    bindWizardEvents();
  }

  function syncVisibleInputs() {
    if (w.step === 1) {
      w.targetMode = document.getElementById('wiz-target-mode')?.value || w.targetMode;
      if (w.targetMode === 'new') {
        w.campaignTitle = document.getElementById('wiz-camp-title')?.value || w.campaignTitle;
        w.campaignFolder = folderify(w.campaignTitle);
      } else {
        w.campaignFolder = document.getElementById('wiz-existing-folder')?.value || w.campaignFolder;
      }
      w.settingTone = document.getElementById('wiz-setting-tone')?.value || w.settingTone;
      w.charName = document.getElementById('wiz-char-name')?.value ?? w.charName;
      w.charAlias = document.getElementById('wiz-char-alias')?.value ?? w.charAlias;
      w.gender = document.getElementById('wiz-gender')?.value || w.gender;
      if (w.species === 'Custom') w.customTraits = document.getElementById('wiz-custom-traits')?.value ?? w.customTraits;
      w.classLevel = Number(document.getElementById('wiz-class-level')?.value) || w.classLevel;
      if (w.multiclassEnabled) {
        w.multiClassName = document.getElementById('wiz-multiclass-name')?.value || w.multiClassName;
        w.multiClassLevel = Number(document.getElementById('wiz-multiclass-level')?.value) || w.multiClassLevel;
      }
    } else if (w.step === 3) {
      w.appearance = document.getElementById('wiz-appearance')?.value ?? w.appearance;
      w.personality = document.getElementById('wiz-personality')?.value ?? w.personality;
      if (w.mode === 'companion') {
        w.companionLoyalty = document.getElementById('wiz-comp-loyalty')?.value ?? w.companionLoyalty;
        w.companionCombatRole = document.getElementById('wiz-comp-combat')?.value ?? w.companionCombatRole;
      }
    } else if (w.step === 4) {
      w.missionTweak = document.getElementById('wiz-mission-tweak')?.value ?? w.missionTweak;
    }
  }

  async function generateWizardArt(kind, artMode) {
    syncVisibleInputs();
    const cfg = getConfig();
    const spDesc = w.lineage ? `${w.species} (${w.lineage})` : w.species;
    const genderNoun = w.gender === 'Female' ? 'woman' : w.gender === 'Male' ? 'man' : 'person';
    const earCue = /\b(elf|drow|gnome|goblin|tiefling|kobold|shadar)/i.test(spDesc) ? 'pointed ears clearly visible past hair, ' : '';
    const casterCue = (/\b(wizard|sorcerer|warlock)\b/i.test(classLabelStr()) && !/\barmor|plate|chain\b/i.test(w.appearance || '')) ? 'wearing weathered arcane robes and carrying a gnarled spellcasting staff (no heavy armor), ' : '';
    const raw = `${kind === 'portrait' ? 'Chest-up character portrait' : 'Full-body standing character illustration'} of ${w.charName || 'an adventurer'}, a ${w.gender} ${spDesc} ${classLabelStr()} ${genderNoun}, ${earCue}${casterCue}${w.appearance || 'weathered practical gear'}.`;
    w.loadingMsg = `Generating ${kind} (${artMode})...`;
    renderWizard();
    try {
      let draft = null;
      if (artMode === 'svg' && typeof generateFreeSvgArt === 'function') {
        const svgText = await generateFreeSvgArt(cfg, raw, kind);
        draft = { isSvg: true, svgText, mimeType: 'image/svg+xml', promptUsed: raw };
      } else if ((artMode === 'free_raster' || !cfg.geminiKey) && typeof generateFreeRasterArt === 'function') {
        draft = await generateFreeRasterArt(cfg, raw, kind);
      } else if (typeof generateGeminiRasterArt === 'function') {
        const gem = await generateGeminiRasterArt(cfg, raw, kind);
        draft = gem.ok ? gem.draft : (typeof generateFreeRasterArt === 'function' ? await generateFreeRasterArt(cfg, raw, kind) : null);
      }
      if (kind === 'portrait') w.portraitDraft = draft;
      else w.fullArtDraft = draft;
    } catch (err) {
      appendSystemMessage(`Wizard art error: ${err.message}`, 'warn');
    }
    w.loadingMsg = '';
    renderWizard();
  }

  async function generateThreeMissions() {
    syncVisibleInputs();
    const cfg = getConfig();
    if (!cfg.geminiKey && !cfg.openrouterKey) { appendSystemMessage('Add a Gemini or OpenRouter API key in Settings first.', 'error'); return; }
    const calc = computeCharacterStats();
    const charMd = buildWizardCharMarkdowns(calc, null);
    w.loadingMsg = 'Generating 3 tailored opening hooks...';
    renderWizard();
    try {
      const schema = {
        type: 'OBJECT',
        properties: {
          missions: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING' }, tone: { type: 'STRING' }, location: { type: 'STRING' },
                npc: { type: 'STRING' }, hook: { type: 'STRING' }, clocks: { type: 'ARRAY', items: { type: 'STRING' } }
              },
              required: ['title', 'tone', 'location', 'npc', 'hook']
            }
          }
        },
        required: ['missions']
      };
      const sys = `You are a D&D 2024 Campaign Architect. Given a character sheet, species, background, and world tone, pitch 3 VERY different Opening Hooks rooted in the character's exact social standing and origin.`;
      const res = await callLLMWithFallback(cfg, {
        systemPrompt: sys,
        contents: [{ role: 'user', parts: [{ text: `World Tone: ${w.settingTone}\n\nCharacter:\n${charMd.sheetMd}\n${charMd.historyMd}` }] }],
        schema, jsonMode: true,
        jsonHint: '\nReturn ONLY valid JSON: { "missions": [{ "title", "tone", "location", "npc", "hook", "clocks": [] }] }',
        temperature: 0.85, timeoutMs: 40000
      });
      const parsed = JSON.parse(res.text || '{}');
      w.missions = Array.isArray(parsed.missions) ? parsed.missions.slice(0, 3) : [];
      w.selectedMissionIdx = 0;
    } catch (err) { appendSystemMessage(`Opening hooks failed: ${err.message}`, 'error'); }
    w.loadingMsg = '';
    renderWizard();
  }

  async function finalizeAndBuildCampaign() {
    syncVisibleInputs();
    const cfg = getConfig();
    if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { appendSystemMessage('Connect GitHub in Settings before saving a campaign.', 'error'); return; }
    if (!cfg.geminiKey && !cfg.openrouterKey) { appendSystemMessage('Add a Gemini or OpenRouter key in Settings first.', 'error'); return; }
    const chosen = w.missions[w.selectedMissionIdx] || w.missions[0];
    if (!chosen) return;

    const calc = computeCharacterStats();
    const charFiles = buildWizardCharMarkdowns(calc, chosen);
    const campDir = w.targetMode === 'new' ? folderify(w.campaignTitle || w.campaignFolder) : w.campaignFolder;
    const prefix = `${campDir}/`;
    const charDir = `${prefix}Character/${titleCaseName(charFiles.slug).replace(/\s+/g, '_')}`;
    const artDir = `${prefix}Assets/characters/${charFiles.slug}`;

    w.loadingMsg = 'Expanding chosen hook & writing campaign files to GitHub...';
    renderWizard();

    try {
      const expandSchema = {
        type: 'OBJECT',
        properties: {
          starting_location: { type: 'STRING' }, time_weather: { type: 'STRING' }, active_objective: { type: 'STRING' },
          opening_intro: { type: 'STRING' },
          clocks: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, max: { type: 'INTEGER' } }, required: ['name', 'max'] } },
          npcs: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, role: { type: 'STRING' }, status: { type: 'STRING' }, trust: { type: 'STRING' }, notes: { type: 'STRING' } }, required: ['name', 'role', 'notes'] } },
          threads: { type: 'ARRAY', items: { type: 'STRING' } }, story_engine_notes: { type: 'STRING' }, visual_anchor: { type: 'STRING' }
        },
        required: ['starting_location', 'time_weather', 'active_objective', 'opening_intro', 'clocks', 'npcs', 'threads']
      };
      const expRes = await callLLMWithFallback(cfg, {
        systemPrompt: 'Expand this chosen Opening Hook into rich starting ledger data for a solo D&D 2024 campaign. Keep mysteries open (2-3 seeds, no premature endings).',
        contents: [{ role: 'user', parts: [{ text: `Campaign: ${w.campaignTitle}\nTone: ${w.settingTone}\nChosen Hook: ${JSON.stringify(chosen)}\nPlayer Tweaks: ${w.missionTweak || 'None'}\nCharacter:\n${charFiles.sheetMd}\n${charFiles.historyMd}` }] }],
        schema: expandSchema, jsonMode: true,
        jsonHint: '\nReturn ONLY valid JSON with keys: starting_location, time_weather, active_objective, opening_intro, clocks, npcs, threads, story_engine_notes, visual_anchor.',
        temperature: 0.72, timeoutMs: 45000
      });
      const exp = JSON.parse(expRes.text || '{}');

      const commits = [];
      const queuePut = (path, content, msg) => commits.push({ path, content, isBin: false, msg });

      queuePut(`${charDir}/sheet.md`, charFiles.sheetMd, `Create ${charFiles.name} sheet`);
      queuePut(`${charDir}/state.md`, charFiles.stateMd, `Create ${charFiles.name} state`);
      queuePut(`${charDir}/inventory.md`, charFiles.inventoryMd, `Create ${charFiles.name} inventory`);
      queuePut(`${charDir}/history.md`, charFiles.historyMd, `Create ${charFiles.name} history`);
      queuePut(`${charDir}/${charFiles.slug}_base.md`, [charFiles.sheetMd, charFiles.stateMd, charFiles.inventoryMd].join('\n\n'), `Save ${charFiles.name} restart base`);

      const newAssets = [];
      const today = new Date().toISOString().slice(0, 10);
      if (w.portraitDraft && (w.portraitDraft.rawBase64 || w.portraitDraft.isSvg)) {
        const ext = w.portraitDraft.isSvg ? 'svg' : (w.portraitDraft.mimeType === 'image/webp' ? 'webp' : 'png'), pPath = `${artDir}/${charFiles.slug}_prt.${ext}`;
        commits.push({ path: pPath, draft: w.portraitDraft, isBin: true, msg: `Add portrait for ${charFiles.name}` });
        newAssets.push({ id: `pc_${charFiles.slug}_prt`, kind: 'portrait', tags: [charFiles.slug, w.species.toLowerCase(), w.className.toLowerCase()], path: pPath, prompt: w.portraitDraft.promptUsed || '', updated_at: today });
      }
      if (w.fullArtDraft && (w.fullArtDraft.rawBase64 || w.fullArtDraft.isSvg)) {
        const ext = w.fullArtDraft.isSvg ? 'svg' : (w.fullArtDraft.mimeType === 'image/webp' ? 'webp' : 'png'), cPath = `${artDir}/${charFiles.slug}_chr.${ext}`;
        commits.push({ path: cPath, draft: w.fullArtDraft, isBin: true, msg: `Add character art for ${charFiles.name}` });
        newAssets.push({ id: `pc_${charFiles.slug}_chr`, kind: 'character', tags: [charFiles.slug, w.species.toLowerCase(), w.className.toLowerCase()], path: cPath, prompt: w.fullArtDraft.promptUsed || '', updated_at: today });
      }

      if (w.targetMode === 'new') {
        const campStateMd = [
          `# Campaign State — ${w.campaignTitle}`, '',
          `- **Campaign:** ${w.campaignTitle}`,
          '- **Active Pacing Mode:** Scene-Based Pacing (Novel)',
          `- **Current Location:** ${exp.starting_location || chosen.location}`,
          `- **Time / Weather:** ${exp.time_weather || 'Dusk — cool air'}`,
          `- **Active Objective:** ${exp.active_objective || chosen.hook}`, '',
          '## Opening Scene', exp.opening_intro || chosen.hook, '',
          '## Active Threats / Presence', '- None engaged in Tactical Precision yet.', ''
        ].join('\n');
        const clocksMd = `# Clocks — ${w.campaignTitle}\n\n${(exp.clocks || []).map((c) => `- **${c.name}:** 0 / ${c.max || 6}`).join('\n') || '- **Immediate Threat:** 0 / 6'}\n`;
        const npcsMd = `# NPC Ledger\n\n| Name | Role / Faction | Status | Trust | Familiarity | Leverage | Friction | Notes |\n|---|---|---|---|---|---|---|---|\n${(exp.npcs || []).map((n) => `| ${n.name} | ${n.role} | ${n.status || 'Active'} | ${n.trust || 'Neutral'} | Low | None | Low | ${n.notes} |`).join('\n')}\n`;
        const threadsMd = `# Active Threads\n\n- [ACTIVE] ${exp.active_objective || chosen.hook}\n${(exp.threads || []).map((t) => `- [UPCOMING] ${t}`).join('\n')}\n`;
        const dmRulesMd = `# DM Instructions — ${w.campaignTitle}\n\n- Ruleset: D&D 5e (2024 PHB), Solo Hard Mode.\n- Tone: ${w.settingTone}\n- Always keep spoken dialogue vivid and respect character sheet mechanics.\n`;
        const storyEngineMd = `# Story Engine — ${w.campaignTitle}\n\n## Core Premise\n${chosen.hook}\n\n## Arc & Pacing Notes\n${exp.story_engine_notes || 'Develop 2-3 mysteries organically without rushing endings.'}\n`;
        const styleMd = `# Art Style Guide — ${w.campaignTitle}\n\n## Global Visual Style\nGritty dark-fantasy illustration, Smoke & Steel ink-and-wash oil aesthetic, dramatic chiaroscuro lighting, weathered practical gear, no text, no watermarks.\n\n## Character Visual Anchors\n- **${charFiles.name}:** ${exp.visual_anchor || `${w.species} ${w.className}, ${w.appearance || 'practical adventuring gear'}`}\n`;

        queuePut(`${prefix}Engine/DM_INSTRUCTIONS.md`, dmRulesMd, `Init DM_INSTRUCTIONS for ${w.campaignTitle}`);
        queuePut(`${prefix}Engine/STORY_ENGINE.md`, storyEngineMd, `Init STORY_ENGINE for ${w.campaignTitle}`);
        queuePut(`${prefix}Ledger/CAMPAIGN_STATE.md`, campStateMd, `Init CAMPAIGN_STATE for ${w.campaignTitle}`);
        queuePut(`${prefix}Ledger/CLOCKS.md`, clocksMd, `Init CLOCKS for ${w.campaignTitle}`);
        queuePut(`${prefix}Ledger/NPCS.md`, npcsMd, `Init NPCS for ${w.campaignTitle}`);
        queuePut(`${prefix}Ledger/THREADS.md`, threadsMd, `Init THREADS for ${w.campaignTitle}`);
        queuePut(`${prefix}Chronicle/RECAPS.md`, `# Campaign Recaps — ${w.campaignTitle}\n`, `Init RECAPS for ${w.campaignTitle}`);
        queuePut(`${prefix}Chronicle/SESSION_LOG.md`, `# Session Log — ${w.campaignTitle}\n`, `Init SESSION_LOG for ${w.campaignTitle}`);
        queuePut(`${prefix}Assets/STYLE_GUIDE.md`, styleMd, `Init STYLE_GUIDE for ${w.campaignTitle}`);
        queuePut(`${prefix}Assets/INDEX.json`, JSON.stringify({ campaign: campDir, assets: newAssets }, null, 2) + '\n', `Init INDEX.json for ${w.campaignTitle}`);
      } else if (newAssets.length > 0) {
        const idxPath = `${prefix}Assets/INDEX.json`;
        const curIdx = await ghGetFile(cfg, idxPath);
        let manifest = { campaign: campDir, assets: [] };
        try { if (curIdx.content) manifest = JSON.parse(curIdx.content); } catch (_) {}
        manifest.assets = [...(manifest.assets || []), ...newAssets];
        commits.push({ path: idxPath, content: JSON.stringify(manifest, null, 2) + '\n', sha: curIdx.sha, isBin: false, msg: `Register ${charFiles.name} art` });
      }

      for (const job of commits) {
        const sha = job.sha ?? await ghGetFileSha(cfg, job.path);
        if (job.isBin) {
          if (job.draft?.isSvg) await ghPutFile(cfg, job.path, job.draft.svgText, sha, job.msg);
          else if (job.draft?.rawBase64) await ghPutFileBase64(cfg, job.path, job.draft.rawBase64, sha, job.msg);
        } else {
          await ghPutFile(cfg, job.path, job.content, sha, job.msg);
        }
      }

      const store = loadStore();
      let prof = store.profiles.find((p) => safeCampaignDir(p).toLowerCase() === campDir.toLowerCase());
      if (!prof) {
        prof = makeDefaultProfile({
          name: w.targetMode === 'new' ? w.campaignTitle : titleCaseName(campDir),
          ghOwner: cfg.ghOwner, ghRepo: cfg.ghRepo, ghBranch: cfg.ghBranch, ghToken: cfg.ghToken,
          campaignDir: campDir,
          rulesPath: `${prefix}Engine/DM_INSTRUCTIONS.md`,
          campaignPath: `${prefix}Ledger/CAMPAIGN_STATE.md`,
          storyPath: `${prefix}Engine/STORY_ENGINE.md`,
          sessionLogPath: `${prefix}Chronicle/SESSION_LOG.md`,
          charPath: `${charDir}/sheet.md`,
          assetsDir: `${prefix}Assets`
        });
        store.profiles.push(prof);
      } else {
        prof.charPath = `${charDir}/sheet.md`;
      }
      store.activeProfileId = prof.id;
      saveStore(store);

      closeWizard();
      updateBadge(); resetLoadedFilesState(); loadCampaignMemory(prof.id);
      await loadCampaignFromGitHub();
      saveBaselineSnapshot(prof.id, state.files);
      appendSystemMessage(`Created ${charFiles.name} & "${chosen.title}" in ${campDir}!`, 'success');
      await generateOpeningSceneFromDM();
    } catch (err) {
      w.loadingMsg = '';
      renderWizard();
      appendSystemMessage(`Wizard build failed: ${err.message}`, 'error');
    }
  }

  async function importCompanionFromStory(npcName) {
    const cfg = getConfig();
    if (!cfg.geminiKey && !cfg.openrouterKey) { appendSystemMessage('Add a Gemini or OpenRouter key in Settings to auto-fill from story.', 'warn'); return; }
    w.loadingMsg = `Reading story to build ${npcName}...`;
    renderWizard();
    try {
      const recentProse = (state.storyEntries || []).filter((e) => e.type === 'dm' || e.type === 'player').slice(-6)
        .map((e) => e.type === 'dm' ? `[DM] ${e.narrative || ''}`.slice(0, 850) : `[Player] ${e.text || ''}`).join('\n---\n');
      const pcLvl = typeof getCharacterLevel === 'function' ? getCharacterLevel() : 1;
      const schema = {
        type: 'OBJECT',
        properties: {
          charName: { type: 'STRING' }, charAlias: { type: 'STRING' }, gender: { type: 'STRING', enum: ['Male', 'Female', 'Non-binary', 'Unspecified'] },
          species: { type: 'STRING', enum: Object.keys(SPECIES_2024) }, lineage: { type: 'STRING' },
          className: { type: 'STRING', enum: Object.keys(CLASSES_2024) }, classLevel: { type: 'INTEGER' },
          background: { type: 'STRING', enum: Object.keys(BACKGROUNDS_2024) },
          statPriority: { type: 'ARRAY', items: { type: 'STRING', enum: ABILITIES } },
          appearance: { type: 'STRING' }, personality: { type: 'STRING' }, loyalty: { type: 'STRING' }, combatRole: { type: 'STRING' }
        },
        required: ['charName', 'gender', 'species', 'className', 'classLevel', 'background', 'statPriority', 'appearance', 'personality', 'loyalty', 'combatRole']
      };
      const res = await callLLMWithFallback(cfg, {
        systemPrompt: `You are extracting an existing story NPC ("${npcName}") into a D&D 2024 companion build. Match every detail already established in the story (species, gear, demeanor, relationship/leverage with ${state.characterName || 'the hero'}). Keep classLevel close to ${pcLvl} unless clearly stronger/weaker.`,
        contents: [{ role: 'user', parts: [{ text: `Target NPC: ${npcName}\n\nRecent Story:\n${recentProse}\n\nNPC Ledger:\n${(state.files?.npcs?.content || '').slice(0, 1200)}` }] }],
        schema, jsonMode: true,
        jsonHint: '\nReturn ONLY valid JSON with keys: charName, charAlias, gender, species, lineage, className, classLevel, background, statPriority, appearance, personality, loyalty, combatRole.',
        temperature: 0.45, timeoutMs: 35000
      });
      const d = JSON.parse(res.text || '{}');
      w.charName = d.charName || npcName;
      w.charAlias = d.charAlias || '';
      w.gender = d.gender || 'Unspecified';
      if (SPECIES_2024[d.species]) w.species = d.species;
      const validLineages = SPECIES_2024[w.species]?.lineages || [];
      w.lineage = validLineages.find((l) => d.lineage && l.toLowerCase().includes(d.lineage.toLowerCase())) || validLineages[0] || '';
      if (CLASSES_2024[d.className]) w.className = d.className;
      w.classLevel = Math.max(1, Math.min(20, Number(d.classLevel) || pcLvl));
      if (BACKGROUNDS_2024[d.background]) w.background = d.background;
      w.portraitDraft = null;
      w.fullArtDraft = null;
      w.artError = '';
      w.appearance = d.appearance || '';
      w.personality = d.personality || '';
      w.companionLoyalty = d.loyalty || '';
      w.companionCombatRole = d.combatRole || '';
      syncBackgroundDefaults();
      const prio = Array.isArray(d.statPriority) ? [...new Set(d.statPriority.filter((a) => ABILITIES.includes(a)))] : [];
      ABILITIES.forEach((a) => { if (!prio.includes(a)) prio.push(a); });
      const pool = (w.rolledSets.length === 6 ? w.rolledSets.map((r) => r.total) : [15, 14, 13, 12, 10, 8]).sort((a, b) => b - a);
      prio.forEach((ab, i) => { w.assignedBase[ab] = pool[i]; });
      const bgStats = BACKGROUNDS_2024[w.background]?.stats || ['STR', 'CON'];
      const topBg = prio.filter((a) => bgStats.includes(a));
      w.asiPlus2 = topBg[0] || bgStats[0];
      w.asiPlus1 = topBg[1] || bgStats.find((s) => s !== w.asiPlus2) || bgStats[1];
    } catch (err) {
      appendSystemMessage(`Auto-fill failed: ${err.message}`, 'warn');
    }
    w.loadingMsg = '';
    renderWizard();
  }

  function bindWizardEvents() {
    document.getElementById('wiz-close-btn')?.addEventListener('click', closeWizard);
    document.querySelectorAll('.wiz-npc-chip').forEach((b) => b.addEventListener('click', () => importCompanionFromStory(b.dataset.importNpc)));
 document.getElementById('wiz-import-npc-btn')?.addEventListener('click', () => {
   const n = (document.getElementById('wiz-import-npc-name')?.value || document.getElementById('wiz-char-name')?.value || '').trim();
   if (n) importCompanionFromStory(n);
 });
    document.querySelectorAll('[data-wiz-step]').forEach((b) => b.addEventListener('click', () => { syncVisibleInputs(); w.step = Number(b.dataset.wizStep) || 1; renderWizard(); }));
    document.getElementById('wiz-prev-btn')?.addEventListener('click', () => { syncVisibleInputs(); w.step = Math.max(1, w.step - 1); renderWizard(); });
    document.getElementById('wiz-next-btn')?.addEventListener('click', () => { syncVisibleInputs(); w.step = Math.min(4, w.step + 1); renderWizard(); });

    document.getElementById('wiz-use-existing-btn')?.addEventListener('click', async () => {
      closeWizard();
      if (typeof generateThreeStartPositionsInChat === 'function') {
        await generateThreeStartPositionsInChat(
          state.files?.character?.content || '',
          state.charFolderExtras?.historyContent || '',
          state.characterName || ''
        );
      } else {
        appendSystemMessage('Pick your character from the Sheet tab, then run Opening Hooks.', 'info');
      }
    });

    document.getElementById('wiz-target-mode')?.addEventListener('change', (e) => {
      w.targetMode = e.target.value;
      if (w.targetMode === 'existing') {
        const f = (state.discoveredCampaigns || []).map((d) => d.dir).filter(Boolean)[0];
        if (f) w.campaignFolder = f;
      }
      renderWizard();
    });
    document.getElementById('wiz-existing-folder')?.addEventListener('change', (e) => { w.campaignFolder = e.target.value; });
    document.getElementById('wiz-species')?.addEventListener('change', (e) => { syncVisibleInputs(); w.species = e.target.value; w.lineage = SPECIES_2024[w.species]?.lineages?.[0] || ''; syncBackgroundDefaults(); renderWizard(); });
    document.getElementById('wiz-lineage')?.addEventListener('change', (e) => { w.lineage = e.target.value; });
    document.getElementById('wiz-gender')?.addEventListener('change', (e) => { w.gender = e.target.value; });
    document.getElementById('wiz-class')?.addEventListener('change', (e) => {
      syncVisibleInputs();
      w.className = e.target.value;
      if (w.multiClassName === w.className) w.multiClassName = Object.keys(CLASSES_2024).find((k) => k !== w.className) || 'Rogue';
      syncBackgroundDefaults();
      renderWizard();
    });
    document.getElementById('wiz-class-level')?.addEventListener('change', (e) => { syncVisibleInputs(); w.classLevel = Number(e.target.value) || 1; renderWizard(); });
    document.getElementById('wiz-multiclass-chk')?.addEventListener('change', (e) => { syncVisibleInputs(); w.multiclassEnabled = Boolean(e.target.checked); renderWizard(); });
    document.getElementById('wiz-multiclass-name')?.addEventListener('change', (e) => { syncVisibleInputs(); w.multiClassName = e.target.value; renderWizard(); });
    document.getElementById('wiz-multiclass-level')?.addEventListener('change', (e) => { syncVisibleInputs(); w.multiClassLevel = Number(e.target.value) || 1; renderWizard(); });
    document.getElementById('wiz-background')?.addEventListener('change', (e) => { w.background = e.target.value; syncBackgroundDefaults(); renderWizard(); });
    document.getElementById('wiz-asi-mode')?.addEventListener('change', (e) => { w.asiMode = e.target.value; renderWizard(); });
    document.getElementById('wiz-asi-p2')?.addEventListener('change', (e) => { w.asiPlus2 = e.target.value; if (w.asiPlus1 === w.asiPlus2) w.asiPlus1 = BACKGROUNDS_2024[w.background].stats.find((s) => s !== w.asiPlus2); renderWizard(); });
    document.getElementById('wiz-asi-p1')?.addEventListener('change', (e) => { w.asiPlus1 = e.target.value; renderWizard(); });
    document.getElementById('wiz-human-feat')?.addEventListener('change', (e) => { w.humanExtraFeat = e.target.value; renderWizard(); });
    document.getElementById('wiz-extra-skill')?.addEventListener('change', (e) => { w.selectedExtraSkill = e.target.value; renderWizard(); });

    document.querySelectorAll('.score-m-btn').forEach((b) => b.addEventListener('click', () => {
      w.scoreMethod = b.dataset.scoreM;
      if (w.scoreMethod === 'roll4d6' && w.rolledSets.length !== 6) {
        w.rolledSets = roll4d6DropLowestSet();
        ABILITIES.forEach((ab, i) => { w.assignedBase[ab] = w.rolledSets[i].total; });
      } else if (w.scoreMethod === 'standard') {
        [15, 14, 13, 12, 10, 8].forEach((v, i) => { w.assignedBase[ABILITIES[i]] = v; });
      } else if (w.scoreMethod === 'pointbuy') {
        ABILITIES.forEach((ab) => { w.assignedBase[ab] = 10; });
      }
      renderWizard();
    }));

    document.getElementById('wiz-roll-4d6-btn')?.addEventListener('click', () => {
      w.rolledSets = roll4d6DropLowestSet();
      ABILITIES.forEach((ab, i) => { w.assignedBase[ab] = w.rolledSets[i].total; });
      renderWizard();
    });

    document.querySelectorAll('.ab-assign-sel').forEach((sel) => sel.addEventListener('change', (e) => {
      const targetAb = e.target.dataset.assignAb, newVal = Number(e.target.value), prevVal = w.assignedBase[targetAb];
      const swapAb = ABILITIES.find((ab) => ab !== targetAb && w.assignedBase[ab] === newVal);
      w.assignedBase[targetAb] = newVal;
      if (swapAb) w.assignedBase[swapAb] = prevVal;
      renderWizard();
    }));

    document.querySelectorAll('.pb-btn').forEach((b) => b.addEventListener('click', () => {
      const ab = b.dataset.pbAb, d = Number(b.dataset.pbD), cur = w.assignedBase[ab], next = Math.max(8, Math.min(15, cur + d));
      if (next === cur) return;
      const oldSpent = getPointBuySpent();
      w.assignedBase[ab] = next;
      if (getPointBuySpent() > 27) w.assignedBase[ab] = cur;
      else if (oldSpent !== getPointBuySpent()) renderWizard();
    }));

    document.querySelectorAll('.wiz-skill-btn').forEach((b) => b.addEventListener('click', () => {
      const sk = b.dataset.wizSkill, cls = CLASSES_2024[w.className];
      if (w.selectedClassSkills.includes(sk)) w.selectedClassSkills = w.selectedClassSkills.filter((x) => x !== sk);
      else if (w.selectedClassSkills.length < cls.numSkills) w.selectedClassSkills.push(sk);
      else w.selectedClassSkills = [...w.selectedClassSkills.slice(1), sk];
      renderWizard();
    }));

    document.getElementById('wiz-shuffle-app-btn')?.addEventListener('click', () => { syncVisibleInputs(); w.appearanceSamples = pickThree(APPEARANCE_SAMPLES); renderWizard(); });
    document.getElementById('wiz-shuffle-pers-btn')?.addEventListener('click', () => { syncVisibleInputs(); w.personalitySamples = pickThree(PERSONALITY_SAMPLES); renderWizard(); });
    document.querySelectorAll('.wiz-app-sample').forEach((b) => b.addEventListener('click', () => {
      const val = w.appearanceSamples[Number(b.dataset.appSample)] || '';
      w.appearance = val;
      const el = document.getElementById('wiz-appearance');
      if (el) el.value = val;
    }));
    document.querySelectorAll('.wiz-pers-sample').forEach((b) => b.addEventListener('click', () => {
      const val = w.personalitySamples[Number(b.dataset.persSample)] || '';
      w.personality = val;
      const el = document.getElementById('wiz-personality');
      if (el) el.value = val;
    }));

    document.querySelectorAll('.wiz-art-btn').forEach((b) => b.addEventListener('click', () => generateWizardArt(b.dataset.wizArt, b.dataset.artM)));
    document.getElementById('wiz-gen-missions-btn')?.addEventListener('click', generateThreeMissions);
    document.querySelectorAll('.wiz-miss-btn').forEach((b) => b.addEventListener('click', () => { w.selectedMissionIdx = Number(b.dataset.missIdx) || 0; renderWizard(); }));
    document.getElementById('wiz-finish-btn')?.addEventListener('click', finalizeAndBuildCampaign);
    document.getElementById('wiz-save-companion-btn')?.addEventListener('click', finalizeCompanionBuild);
  }

  async function finalizeCompanionBuild() {
    syncVisibleInputs();
    const cfg = getConfig();
    if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { appendSystemMessage('Connect GitHub in Settings before saving a companion.', 'error'); return; }
    const calc = computeCharacterStats();
    const charFiles = buildWizardCharMarkdowns(calc, { title: 'Party Companion', hook: w.companionLoyalty || 'Travels alongside the hero.' });
    const campDir = w.campaignFolder || cfg.campaignDir || '';
    const prefix = campDir ? `${campDir}/` : '';
    const compDir = `${prefix}Character/Companions/${titleCaseName(charFiles.slug).replace(/\s+/g, '_')}`;
    const artDir = `${prefix}Assets/characters/${charFiles.slug}`;
    w.loadingMsg = `Saving ${charFiles.name} to Character/Companions/...`;
    renderWizard();
    try {
      const commits = [
        { path: `${compDir}/sheet.md`, content: charFiles.sheetMd, msg: `Add companion ${charFiles.name} sheet` },
        { path: `${compDir}/state.md`, content: charFiles.stateMd, msg: `Add companion ${charFiles.name} state` },
        { path: `${compDir}/inventory.md`, content: charFiles.inventoryMd, msg: `Add companion ${charFiles.name} inventory` },
        { path: `${compDir}/history.md`, content: charFiles.historyMd, msg: `Add companion ${charFiles.name} history` }
      ];
      for (const job of commits) {
        const sha = await ghGetFileSha(cfg, job.path);
        const newSha = await ghPutFile(cfg, job.path, job.content, sha, job.msg);
        if (!state.repoTree.some((i) => i.path === job.path)) state.repoTree.push({ path: job.path, sha: newSha, type: 'blob' });
      }
      const artTags = [...new Set([charFiles.slug, slugify(charFiles.name), 'companion', w.species.toLowerCase()])];
      let savedPrtPath = '';
      if (w.portraitDraft && (w.portraitDraft.rawBase64 || w.portraitDraft.isSvg)) {
        const ext = w.portraitDraft.isSvg ? 'svg' : 'webp';
        savedPrtPath = `${artDir}/${charFiles.slug}_prt.${ext}`;
        await saveArtDraftToGitHub(cfg, savedPrtPath, w.portraitDraft, { kind: 'portrait', tags: artTags, prompt: w.portraitDraft.promptUsed });
      }
      if (w.fullArtDraft && (w.fullArtDraft.rawBase64 || w.fullArtDraft.isSvg)) {
        const ext = w.fullArtDraft.isSvg ? 'svg' : 'webp';
        await saveArtDraftToGitHub(cfg, `${artDir}/${charFiles.slug}_chr.${ext}`, w.fullArtDraft, { kind: 'character', tags: artTags, prompt: w.fullArtDraft.promptUsed });
      }
      if (typeof upsertStyleGuideAnchor === 'function' && (w.appearance || w.species)) {
        await upsertStyleGuideAnchor(cfg, charFiles.name, `${w.gender} ${w.lineage || w.species} ${classLabelStr()}, ${w.appearance || 'practical adventuring gear'}`);
      }
      state.companions = [...(state.companions || []).filter((c) => c.name.toLowerCase() !== charFiles.name.toLowerCase()), {
        name: charFiles.name, hp: calc.maxHp, maxHp: calc.maxHp, ac: calc.ac, status: classLabelStr(), items: calc.cls.gear.slice(0, 4), sheetPath: `${compDir}/sheet.md`
      }];
      if (typeof loadCompanionProfilesFromRepo === 'function') await loadCompanionProfilesFromRepo(cfg, state.repoTree, prefix);
      renderCompanionsUI(); saveCampaignMemory();
      closeWizard();
      appendSystemMessage(`Added companion ${charFiles.name} (${compDir}/sheet.md) with AI Personality & Portrait!`, 'success');
    } catch (err) {
      w.loadingMsg = ''; renderWizard();
      appendSystemMessage(`Companion save failed: ${err.message}`, 'error');
    }
  }

  window.openCampaignWizard = function (opts = {}) {
    w.mode = opts.mode || 'new';
    w.charName = ''; w.charAlias = ''; w.appearance = ''; w.personality = '';
    w.companionLoyalty = ''; w.companionCombatRole = ''; w.customTraits = '';
    w.portraitDraft = null; w.fullArtDraft = null; w.artError = '';
    w.missions = []; w.missionTweak = '';
    const activeDir = (typeof getConfig === 'function' ? getConfig().campaignDir : '') || (state.discoveredCampaigns || []).map((d) => d.dir).filter(Boolean)[0] || '';
    if (activeDir && (w.mode === 'create_for_campaign' || w.mode === 'companion' || (state.discoveredCampaigns || []).length > 0)) {
      w.targetMode = 'existing';
      w.campaignFolder = activeDir;
    } else {
      w.targetMode = 'new';
    }
    if (w.rolledSets.length !== 6) {
      w.rolledSets = roll4d6DropLowestSet();
      ABILITIES.forEach((ab, i) => { w.assignedBase[ab] = w.rolledSets[i].total; });
    }
    syncBackgroundDefaults();
    w.step = 1;
    w.loadingMsg = '';
    ensureWizardModal().classList.remove('hidden');
    renderWizard();
  };
})();
