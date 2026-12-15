// BELLBLOOM data — every count on the cover is counted from these tables.
// 12 classes x 4 abilities + 1 passive, 18 enemy kinds, 6 bosses,
// 6 regions x 4 encounters = 24, 20 terrain rules, 36 combos, 3 difficulties.

export const PALETTE = {
  plum:'#271B3B', violet:'#55406F', rose:'#B96880', apricot:'#F7A76E',
  sunlight:'#FFDF9B', celadon:'#4D9388', jade:'#225D58', limestone:'#D2BA91',
  bronze:'#A66A35', ink:'#211B2B', ivory:'#FFF1CC',
  select:'#75ECD4', intent:'#FF776B', resonance:'#FFD166', heal:'#A4DB83', unstable:'#D294F5',
};

// ability: [name, kind, range, power, cooldown, tag, blurb]
// kinds the engine resolves: strike blast heal shield push pull root mark
// ring delay flip dash swap cleanse guard mend_all
const A = (name, kind, range, power, cd, tag, blurb) => ({ name, kind, range, power, cd, tag, blurb });

export const CLASSES = [
  { id:'bellkeeper', name:'Bellkeeper', hp:16, move:3, armor:1, color:'#F7A76E', hat:'bell', weapon:'mallet',
    passive:['Deep Listening','Pulse damage you stand in is halved, rounded down.'],
    abilities:[
      A('Tolling Strike','strike',1,5,0,'bell','A mallet blow that rings through armour.'),
      A('Ring Early','ring',4,0,3,'bell','The nearest bell pulses right now, along its shown route.'),
      A('Hold the Note','delay',4,1,3,'bell','Delay the nearest bell by 1 round.'),
      A('Resonant Guard','shield',2,6,2,'guard','Shield an ally for 6.')] },
  { id:'glazier', name:'Glazier', hp:13, move:3, armor:0, color:'#75ECD4', hat:'visor', weapon:'shard',
    passive:['Fired Smooth','Glass and reflective tiles never harm you.'],
    abilities:[
      A('Shard Throw','strike',3,4,0,'glass','A thrown pane of kiln glass.'),
      A('Mirror Pane','flip',3,0,2,'glass','Flip a junction route from afar, as if you stood on it.'),
      A('Glass Bloom','blast',2,3,3,'glass','Shatter blossoms: 3 damage to a tile and its neighbours.'),
      A('Glaze','shield',3,5,2,'guard','Coat an ally in glaze: shield 5.')] },
  { id:'windrunner', name:'Windrunner', hp:12, move:5, armor:0, color:'#A4DB83', hat:'scarf', weapon:'spear',
    passive:['Light Feet','Broken and cinder tiles cost you no extra move.'],
    abilities:[
      A('Spear Dash','strike',1,4,0,'wind','Strike, then you may move 2 more.'),
      A('Crosswind','push',2,2,2,'wind','Push a unit 2 tiles away from you.'),
      A('Second Breath','dash',0,3,3,'wind','Gain 3 move this round.'),
      A('Slipstream','swap',3,0,3,'wind','Swap places with an ally in range 3.')] },
  { id:'stonewarden', name:'Stonewarden', hp:22, move:2, armor:2, color:'#D2BA91', hat:'helm', weapon:'shield',
    passive:['Terrace Root','You cannot be pushed or pulled.'],
    abilities:[
      A('Terrace Slam','strike',1,5,0,'stone','A shield-edge slam.'),
      A('Stand Between','guard',2,0,2,'guard','Guard an ally: damage they would take hits you instead, halved.'),
      A('Aegis Bloom','shield',0,8,3,'guard','Shield yourself for 8.'),
      A('Anchor Shove','push',1,1,1,'stone','Push an enemy 1 tile.')] },
  { id:'orchid', name:'Orchid Singer', hp:11, move:3, armor:0, color:'#B96880', hat:'orchid', weapon:'fan',
    passive:['Pollen Chorus','Allies beside you heal 1 at round end.'],
    abilities:[
      A('Petal Note','heal',3,6,0,'song','Heal an ally for 6.'),
      A('Dissonance','strike',3,3,0,'song','A wrong note that wounds at range 3.'),
      A('Full Chorus','mend_all',0,3,4,'song','Heal every ally for 3.'),
      A('Lullaby','root',3,1,3,'song','Root an enemy: it cannot move next round.')] },
  { id:'threadbinder', name:'Threadbinder', hp:13, move:3, armor:0, color:'#D294F5', hat:'spool', weapon:'needle',
    passive:['Taut Thread','Your pull also marks the target (+2 damage taken).'],
    abilities:[
      A('Needle Dart','strike',3,3,0,'thread','A thrown binding needle.'),
      A('Reel In','pull',3,2,2,'thread','Pull a unit 2 tiles toward you.'),
      A('Knot','root',2,1,2,'thread','Root an enemy for a round.'),
      A('Loose Ends','cleanse',3,0,2,'thread','Cleanse an ally of root, mark and burn.')] },
  { id:'kilnmaster', name:'Kilnmaster', hp:15, move:3, armor:1, color:'#FF776B', hat:'kiln', weapon:'tongs',
    passive:['Kiln Skin','Cinder and slag tiles heal you 1 instead of burning.'],
    abilities:[
      A('Ember Tongs','strike',1,6,0,'fire','Searing tongs, heavy damage.'),
      A('Vent Burst','blast',2,4,3,'fire','A kiln vent bursts: 4 damage around a tile, and burns.'),
      A('Fire the Channel','mark',4,0,3,'fire','Mark a unit: +2 damage from every source.'),
      A('Slag Wall','shield',2,6,2,'guard','Raise slag: shield an ally for 6.')] },
  { id:'mirrorsage', name:'Mirror Sage', hp:12, move:3, armor:0, color:'#FFF1CC', hat:'mirror', weapon:'disc',
    passive:['True Reflection','Reflective tiles bend pulses toward your enemies first.'],
    abilities:[
      A('Disc of Dawn','strike',3,4,0,'glass','A spinning bronze disc.'),
      A('Turn the Mirror','flip',4,0,2,'glass','Flip any junction route in range 4.'),
      A('Reflected Note','ring',5,0,4,'bell','Ring a distant bell now, along its shown route.'),
      A('Still Water','cleanse',3,0,2,'song','Cleanse an ally and shield them for 3.')] },
  { id:'lantern', name:'Lantern Scout', hp:12, move:4, armor:0, color:'#FFDF9B', hat:'lantern', weapon:'bow',
    passive:['Far Sight','+1 range on lantern and high tiles.'],
    abilities:[
      A('Lantern Arrow','strike',4,4,0,'light','A long, true shot.'),
      A('Flare Mark','mark',4,0,2,'light','Mark an enemy: +2 damage from every source.'),
      A('Guiding Light','dash',0,2,2,'light','Gain 2 move; allies beside you gain 1.'),
      A('Snuff','root',3,1,3,'light','Blind and root an enemy for a round.')] },
  { id:'shepherd', name:'Cloud Shepherd', hp:14, move:3, armor:0, color:'#E8E4F5', hat:'cloud', weapon:'crook',
    passive:['Soft Landing','Falling to a lower terrace never hurts you.'],
    abilities:[
      A('Crook Hook','pull',2,1,0,'cloud','Hook and pull a unit 1 tile.'),
      A('Gathering Mist','shield',2,5,2,'guard','Mist shields an ally for 5.'),
      A('Downpour','blast',2,3,3,'cloud','Rain hammers a tile and its neighbours for 3.'),
      A('Drift','swap',4,0,3,'cloud','Swap places with any unit in range 4.')] },
  { id:'archivist', name:'Archivist', hp:12, move:3, armor:0, color:'#4D9388', hat:'scroll', weapon:'brush',
    passive:['Marginalia','You see one extra round of every bell forecast.'],
    abilities:[
      A('Ink Stroke','strike',2,4,0,'ink','A brushstroke that cuts.'),
      A('Footnote','delay',5,1,2,'bell','Delay a bell by 1 round, from afar.'),
      A('Errata','flip',3,0,2,'ink','Rewrite a junction: flip its route.'),
      A('Index of Wounds','mark',3,0,2,'ink','Mark an enemy: +2 damage from every source.')] },
  { id:'bloomcaller', name:'Bloomcaller', hp:13, move:3, armor:0, color:'#F2A7C3', hat:'bloom', weapon:'staff',
    passive:['First Flower','Shrine and chime-flower tiles heal you 2.'],
    abilities:[
      A('Thorn Staff','strike',1,4,0,'bloom','A staff of living thorn.'),
      A('Briar Grasp','root',3,1,2,'bloom','Roots hold an enemy fast.'),
      A('Bloom Ward','heal',2,5,1,'bloom','Heal an ally for 5 among the flowers.'),
      A('Petal Storm','blast',2,3,3,'bloom','Petals scour a tile and its neighbours for 3.')] },
];

// enemy: [name, hp, move, dmg, range, armor, kind-note]
const E = (name, hp, move, dmg, range, armor, note) => ({ name, hp, move, dmg, range, armor, note });
export const ENEMIES = [
  E('Rust Husk',10,3,3,1,0,'A hollow gardener of rusted tin.'),
  E('Cinder Imp',8,4,3,2,0,'Throws embers from the kiln rows.'),
  E('Glass Wasp',7,5,2,1,0,'Fast, fragile, and drawn to junctions.'),
  E('Moss Brute',18,2,5,1,2,'Armoured in living moss and old tile.'),
  E('Chime Thief',9,4,3,1,0,'Steals resonance: delays your bells.'),
  E('Petal Mauler',12,3,4,1,0,'A beast of thorn and blossom.'),
  E('Archive Moth',8,4,2,3,0,'Eats forecasts; marks your units.'),
  E('Slag Hound',11,4,4,1,1,'Runs the foundry channels.'),
  E('Moonwell Shade',10,3,3,2,0,'Stands in water and cannot be rooted.'),
  E('Bronze Sentinel',16,2,4,1,3,'A bell-tower guard, near immovable.'),
  E('Rain Revenant',11,3,3,2,0,'Heals in rain and moonwell tiles.'),
  E('Thorn Archer',9,3,3,4,0,'Long shots from the orchard rows.'),
  E('Kiln Golem',20,2,6,1,2,'Pushes units onto channels.'),
  E('Mirror Wraith',10,3,3,2,0,'Flips junctions against you.'),
  E('Cloud Serpent',12,4,3,2,0,'Swaps places with its prey.'),
  E('Rootbound Ox',17,2,5,1,1,'Charges in straight lines.'),
  E('Lantern Eater',9,4,3,1,0,'Snuffs lanterns, roots scouts.'),
  E('Foundry Herald',13,3,4,2,1,'Rings bells early, at the worst moment.'),
];

// boss: unique mechanic each, resolved in engine.bossRound()
export const BOSSES = [
  { name:'The Apricot Warden', region:0, hp:34, move:2, dmg:5, range:1, armor:2,
    mechanic:'Rooted in the junction: flips its route every round.' },
  { name:'The Drowned Librarian', region:1, hp:30, move:3, dmg:4, range:3, armor:1,
    mechanic:'Floods a channel each round, blocking its pulse.' },
  { name:'The Glass Matriarch', region:2, hp:32, move:3, dmg:5, range:2, armor:1,
    mechanic:'Mirrors every pulse back along its route.' },
  { name:'The Cinder Abbess', region:3, hp:36, move:2, dmg:6, range:1, armor:2,
    mechanic:'Ignites the channel: pulse damage also burns.' },
  { name:'The Moonwell Leviathan', region:4, hp:40, move:2, dmg:5, range:2, armor:2,
    mechanic:'Drags the nearest unit 2 tiles toward the well each round.' },
  { name:'The First Bell', region:5, hp:44, move:1, dmg:6, range:3, armor:3,
    mechanic:'Rings itself every round; its pulse grows by 1 each time.' },
];

export const REGIONS = [
  { name:'Apricot Court', sky:['#3A2450','#B96880','#F7A76E'], tile:'#8F5F72', tileAlt:'#66755C', edge:'#4A2C3E', tree:'#F2A7C3', accent:'#F7A76E' },
  { name:'Rain Archive', sky:['#1E2A4A','#2E4A6B','#4D9388'], tile:'#3E5A6B', tileAlt:'#35505F', edge:'#1E3040', tree:'#4D9388', accent:'#75ECD4' },
  { name:'Glass Orchard', sky:['#2A1E4A','#55406F','#75ECD4'], tile:'#5A6B7A', tileAlt:'#4E5F6E', edge:'#2E3A44', tree:'#BFE8DC', accent:'#75ECD4' },
  { name:'Cinder Cloister', sky:['#2B1420','#6B2E2E','#F7A76E'], tile:'#6B4A42', tileAlt:'#5D4038', edge:'#38231E', tree:'#FF776B', accent:'#FF9A5C' },
  { name:'Moonwell', sky:['#141E3A','#2E3A6B','#D294F5'], tile:'#3A4A6B', tileAlt:'#32405E', edge:'#1C2640', tree:'#D294F5', accent:'#B8C8FF' },
  { name:'Celestial Foundry', sky:['#271B3B','#6B3A2E','#FFDF9B'], tile:'#7A5A42', tileAlt:'#6B4E38', edge:'#42301E', tree:'#FFDF9B', accent:'#FFD166' },
];

// 20 terrain rules, each resolved in engine.tileEffect / moveCost / pulse.
export const TERRAIN = [
  ['channel','Golden channel','Carries a bell pulse to the next tile.'],
  ['junction','Pressure junction','A unit standing here flips the branch route, is grounded against the pulse, and takes −2 from attacks.'],
  ['broken','Broken channel','The pulse stops here, spent.'],
  ['reflective','Reflective pane','The pulse turns back the way it came.'],
  ['blocked','Blocked channel','Stone in the channel: the pulse stops.'],
  ['shrine','Shrine','Heal 3 at round end.'],
  ['high','High terrace','+2 damage and +1 range downhill.'],
  ['cover','Blossom cover','-2 damage from ranged attacks.'],
  ['moonwell','Moonwell water','Costs 2 move; roots wash away.'],
  ['cinder','Cinder bed','Burns for 2 at round end.'],
  ['glass','Glass tile','Cracks under a pulse: 2 damage to whoever stands here.'],
  ['lantern','Lantern post','+1 range; reveals every intent.'],
  ['cloud','Cloud bank','Concealed: ranged attacks deal -2.'],
  ['vent','Kiln vent','Pushes the unit standing here 1 tile at round end.'],
  ['roots','Root tangle','Costs 2 move; rooted units stay rooted.'],
  ['chime','Chime flowers','+1 resonance; pulse damage here heals allies instead.'],
  ['shelf','Archive shelf','Full cover: cannot be targeted at range.'],
  ['slag','Foundry slag','Burns for 3; armoured units take 1.'],
  ['petal','Petal drift','Heal 1 at round end.'],
  ['mirror','Mirror stone','A pulse passing here also strikes the mirrored tile.'],
];

// 36 combos: [name, trigger, effect] — engine.comboCheck fires these.
export const COMBOS = [
  ['Junction Mercy','pulse','A pulse redirected by a junction spares an ally: +1 resonance.'],
  ['Double Toll','pulse','One pulse hits 2+ enemies: +1 resonance.'],
  ['Triple Toll','pulse','One pulse hits 3+ enemies: the bell rings again next round.'],
  ['Armour Cracked','pulse','A pulse hits an armoured enemy: its armour drops by 1.'],
  ['Friendly Fire Avoided','pulse','A forecast ally hit is rerouted away: +1 resonance.'],
  ['Reflected Wrath','pulse','A reflected pulse hits an enemy: +2 damage.'],
  ['Mirror Strike','pulse','A mirror stone doubles a pulse hit.'],
  ['Glass Song','pulse','A pulse cracks glass under an enemy: +2 damage.'],
  ['Chime Bloom','pulse','A pulse through chime flowers heals an ally on the route.'],
  ['Broken Promise','pulse','A pulse dies on a broken channel after hitting an enemy.'],
  ['Pushed Into the Note','push','Push a unit onto a channel the pulse will strike.'],
  ['Pulled Into the Note','pull','Pull a unit onto a channel the pulse will strike.'],
  ['Off the Terrace','push','Push a unit to a lower terrace: +2 fall damage.'],
  ['Into the Cinders','push','Push a unit onto cinder or slag: it burns.'],
  ['Into the Well','push','Push a unit into moonwell water: it is rooted by the current.'],
  ['Rooted in the Route','root','Root an enemy standing on a pulse route.'],
  ['Marked for the Bell','mark','A marked enemy is struck by a pulse: +2 damage.'],
  ['Marked and Struck','mark','A marked enemy is struck by an ability: +2 damage.'],
  ['Early Toll','ring','Ring a bell early and hit an enemy with it.'],
  ['Patient Bell','delay','Delay a bell, then reroute it before it rings.'],
  ['Stand Between','guard','A guard absorbs damage meant for an ally.'],
  ['Shield Song','shield','A shield fully absorbs a pulse hit.'],
  ['Healer in the Route','heal','Heal an ally standing on a pulse route.'],
  ['Chorus Line','heal','Heal 3+ allies in one round.'],
  ['Swap the Target','swap','Swap an ally off a pulse route.'],
  ['Take the Junction','move','End a move standing on a pressure junction.'],
  ['Vacate the Route','move','Move off a pulse route before it rings.'],
  ['High Note','strike','Strike downhill from a high terrace.'],
  ['Cover Broken','strike','Strike an enemy in blossom cover from beside it.'],
  ['Lantern Shot','strike','Strike at extended range from a lantern post.'],
  ['Cloud Ambush','strike','Strike from a cloud bank.'],
  ['Vent Rider','vent','A kiln vent pushes you onto a junction.'],
  ['Shrine Keeper','shrine','End the round on a shrine at full health: +1 resonance.'],
  ['Boss Toll','pulse','A pulse strikes a boss.'],
  ['Silent Round','round','End a round with no ally damaged.'],
  ['Perfect Forecast','round','Every forecast hit lands exactly as shown.'],
];

export const DIFFICULTIES = [
  { name:'Gentle', enemyHp:0.85, enemyDmg:-1, rounds:+2 },
  { name:'Resonant', enemyHp:1, enemyDmg:0, rounds:0 },
  { name:'Deafening', enemyHp:1.2, enemyDmg:+1, rounds:-1 },
];

// Encounters are generated from these 24 authored specs (4 per region):
// objective text, round limit, bell strength/period, enemy roster indices.
const ENC = (name, objective, rounds, bell, foes, boss) =>
  ({ name, objective, rounds, bell, foes, boss: boss ?? -1 });
export const ENCOUNTERS = [
  ENC('The First Dilemma','Route the bell through the Moss Brute — and spare the Singer',6,5,[3,0,0],-1),
  ENC('Apricot Crossroads','Silence every husk before the third toll',7,5,[0,0,2,5],-1),
  ENC('The Warden\u2019s Junction','Take the junction from the Apricot Warden',8,6,[0,2,5],0),
  ENC('Blossom Ambush','Survive the ambush and clear the court',7,5,[5,5,2,0],-1),
  ENC('Rain on the Stacks','Keep the archive dry: defeat the moths',7,5,[6,6,10,0],-1),
  ENC('The Flooded Aisle','Route a pulse through the flooded channel',8,6,[10,6,1],-1),
  ENC('The Drowned Librarian','Drain the Librarian\u2019s flood and bring her down',9,6,[6,10],1),
  ENC('Ink and Thunder','Defeat every revenant before round 8',8,5,[10,10,6,2],-1),
  ENC('Orchard of Panes','Break the wasps without cracking the glass',7,5,[2,2,11],-1),
  ENC('The Mirrored Row','Turn the mirrors on the wraiths',8,6,[13,13,11],-1),
  ENC('The Glass Matriarch','Shatter the Matriarch\u2019s reflection',9,6,[2,13],2),
  ENC('Archer\u2019s Weather','Close with the thorn archers and clear the row',7,5,[11,11,5,2],-1),
  ENC('Cloister of Embers','Cross the cinder beds and clear the cloister',7,5,[1,1,7],-1),
  ENC('The Kiln Yard','Do not let the golem push you into the note',8,6,[12,1,7],-1),
  ENC('The Cinder Abbess','Quench the Abbess before her channel ignites',9,7,[1,7],3),
  ENC('Ash Procession','Stop the procession at the shrine',8,5,[7,7,1,0],-1),
  ENC('Moonwell Steps','Hold the steps against the shades',7,5,[8,8,14],-1),
  ENC('The Serpent\u2019s Coil','Uncoil the cloud serpents',8,6,[14,14,8],-1),
  ENC('The Moonwell Leviathan','Keep your footing: defeat the Leviathan',10,6,[8,14],4),
  ENC('Lanterns Out','Relight the court: defeat the lantern eaters',7,5,[16,16,8,2],-1),
  ENC('Foundry Floor','Clear the slag hounds from the channels',8,6,[7,7,17],-1),
  ENC('The Herald\u2019s Toll','Silence the Herald before he rings you out',8,6,[17,9,7],-1),
  ENC('Sentinel Row','Break the bronze sentinels',9,7,[9,9,17],-1),
  ENC('The First Bell','Answer the First Bell — and end its ringing',12,7,[17,9],5),
];
export const COUNTS = {
  battles: ENCOUNTERS.length, regions: REGIONS.length, classes: CLASSES.length,
  abilities: CLASSES.reduce((n, c) => n + c.abilities.length, 0),
  foes: ENEMIES.length, bosses: BOSSES.length,
  terrain: TERRAIN.length, combos: COMBOS.length,
};
