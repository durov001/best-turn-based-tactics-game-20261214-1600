// TILTBLOOM data — every count on the cover is counted from these tables.
// 12 classes x 5 abilities + 1 passive, 20 enemy kinds, 6 bosses,
// 6 hanging terraces x 5 encounters = 30, 24 terrain rules, 48 combos.
// The twist stat is WEIGHT (1-3 dots): the garden tips toward the side
// whose units weigh more, and everyone slides that way.

export const PALETTE = {
  plum:'#271B3B', violet:'#55406F', rose:'#B96880', apricot:'#F7A76E',
  sunlight:'#FFDF9B', celadon:'#4D9388', jade:'#225D58', limestone:'#D2BA91',
  bronze:'#A66A35', ink:'#211B2B', ivory:'#FFF1CC',
  select:'#75ECD4', intent:'#FF776B', resonance:'#FFD166', heal:'#A4DB83', unstable:'#D294F5',
};

// ability: [name, kind, range, power, cooldown, tag, blurb]
// kinds the engine resolves: strike blast heal shield push pull root mark
// brace heave dash swap cleanse guard mend_all
// brace = target does not slide when the garden tips.
// heave = target gains +power WEIGHT until the garden tips.
const A = (name, kind, range, power, cd, tag, blurb) => ({ name, kind, range, power, cd, tag, blurb });

export const CLASSES = [
  { id:'bellkeeper', name:'Chainkeeper', hp:16, move:3, armor:1, weight:2, color:'#F7A76E', hat:'bell', weapon:'mallet',
    passive:['Chain Sense','You read the lean exactly: the forecast never lies to you.'],
    abilities:[
      A('Chain Mallet','strike',1,5,0,'chain','A mallet blow that rings through armour.'),
      A('Heave the Chain','heave',3,3,3,'chain','An ally gains +3 WEIGHT until the garden tips.'),
      A('Brace the Terrace','brace',3,0,2,'chain','An ally is braced: no slide when the garden tips.'),
      A('Keeper Guard','shield',2,6,2,'guard','Shield an ally for 6.'),
      A('Chain Yank','pull',3,2,3,'chain','Yank a unit 2 tiles toward you — off the heavy edge.')] },
  { id:'glazier', name:'Glazier', hp:13, move:3, armor:0, weight:1, color:'#75ECD4', hat:'visor', weapon:'shard',
    passive:['Fired Smooth','Glass and slick tiles never make you slide further.'],
    abilities:[
      A('Shard Throw','strike',3,4,0,'glass','A thrown pane of kiln glass.'),
      A('Brace Pane','brace',3,0,2,'glass','Glass braces an ally: no slide this tip.'),
      A('Glass Bloom','blast',2,3,3,'glass','Shatter blossoms: 3 damage to a tile and its neighbours.'),
      A('Glaze','shield',3,5,2,'guard','Coat an ally in glaze: shield 5.'),
      A('Pane Shove','push',2,1,2,'glass','Shove a unit 1 tile away, toward the brink.')] },
  { id:'windrunner', name:'Windrunner', hp:12, move:5, armor:0, weight:1, color:'#A4DB83', hat:'scarf', weapon:'spear',
    passive:['Light Feet','Broken and cinder tiles cost you no extra move.'],
    abilities:[
      A('Spear Dash','strike',1,4,0,'wind','Strike, then you may move 2 more.'),
      A('Crosswind','push',2,2,2,'wind','Push a unit 2 tiles away from you — downhill, off the edge.'),
      A('Second Breath','dash',0,3,3,'wind','Gain 3 move this round.'),
      A('Slipstream','swap',3,0,3,'wind','Swap places with an ally in range 3.'),
      A('Hold the Gust','brace',3,0,2,'wind','Brace an ally in the gust: no slide this tip.')] },
  { id:'stonewarden', name:'Stonewarden', hp:22, move:2, armor:2, weight:3, color:'#D2BA91', hat:'helm', weapon:'shield',
    passive:['Terrace Root','You cannot be pushed or pulled. The slope can still take you.'],
    abilities:[
      A('Terrace Slam','strike',1,5,0,'stone','A shield-edge slam.'),
      A('Anchor Ally','guard',2,0,2,'guard','Guard an ally and anchor them: damage hits you halved, and they do not slide.'),
      A('Aegis Bloom','shield',0,8,3,'guard','Shield yourself for 8 and brace against the slope.'),
      A('Anchor Shove','push',1,1,1,'stone','Push an enemy 1 tile toward the edge.'),
      A('Root Heave','heave',2,2,3,'stone','An ally gains +2 WEIGHT until the garden tips.')] },
  { id:'orchid', name:'Orchid Singer', hp:11, move:3, armor:0, weight:2, color:'#B96880', hat:'orchid', weapon:'fan',
    passive:['Pollen Chorus','Allies beside you heal 1 at round end.'],
    abilities:[
      A('Petal Note','heal',3,6,0,'song','Heal an ally for 6.'),
      A('Thorn Song','strike',3,3,0,'song','A wrong note that wounds at range 3.'),
      A('Full Chorus','mend_all',0,3,4,'song','Heal every ally for 3.'),
      A('Lullaby','root',3,1,3,'song','Root an enemy: it cannot move next round.'),
      A('Petal Gust','push',3,2,3,'song','A gust of petals pushes a unit 2 tiles away.')] },
  { id:'threadbinder', name:'Threadbinder', hp:13, move:3, armor:0, weight:1, color:'#D294F5', hat:'spool', weapon:'needle',
    passive:['Taut Thread','Your pull also marks the target (+2 damage taken).'],
    abilities:[
      A('Needle Dart','strike',3,3,0,'thread','A thrown binding needle.'),
      A('Reel In','pull',3,2,2,'thread','Pull a unit 2 tiles toward you — off the heavy edge.'),
      A('Knot','root',2,1,2,'thread','Root an enemy for a round.'),
      A('Loose Ends','cleanse',3,0,2,'thread','Cleanse an ally of root, mark and burn.'),
      A('Stitch Fast','brace',3,0,2,'thread','Stitch an ally to the terrace: no slide this tip.')] },
  { id:'kilnmaster', name:'Kilnmaster', hp:15, move:3, armor:1, weight:2, color:'#FF776B', hat:'kiln', weapon:'tongs',
    passive:['Kiln Skin','Cinder and slag tiles heal you 1 instead of burning.'],
    abilities:[
      A('Ember Tongs','strike',1,6,0,'fire','Searing tongs, heavy damage.'),
      A('Vent Burst','blast',2,4,3,'fire','A kiln vent bursts: 4 damage around a tile, and burns.'),
      A('Weighted Slag','mark',4,2,3,'fire','Mark a unit and slag it down: +2 WEIGHT, +2 damage taken.'),
      A('Slag Wall','shield',2,6,2,'guard','Raise slag: shield an ally for 6.'),
      A('Slag Shove','push',1,2,3,'fire','Shove a unit 2 tiles with a slag-hot shoulder.')] },
  { id:'mirrorsage', name:'Mirror Sage', hp:12, move:3, armor:0, weight:1, color:'#FFF1CC', hat:'mirror', weapon:'disc',
    passive:['True Reflection','You slide 1 tile less than the tip level, minimum 0.'],
    abilities:[
      A('Disc of Dawn','strike',3,4,0,'glass','A spinning bronze disc.'),
      A('Still Point','brace',4,0,2,'glass','An ally holds the still point: no slide this tip.'),
      A('Heave the Mirror','heave',4,2,3,'glass','An ally gains +2 WEIGHT until the garden tips.'),
      A('Still Water','cleanse',3,0,2,'song','Cleanse an ally and shield them for 3.'),
      A('Mirror Swap','swap',3,0,3,'glass','Swap places with any unit in range 3.')] },
  { id:'lantern', name:'Lantern Scout', hp:12, move:4, armor:0, weight:1, color:'#FFDF9B', hat:'lantern', weapon:'bow',
    passive:['Far Sight','+1 range on lantern and high tiles.'],
    abilities:[
      A('Lantern Arrow','strike',4,4,0,'light','A long, true shot.'),
      A('Flare Mark','mark',4,0,2,'light','Mark an enemy: +2 damage from every source.'),
      A('Guiding Light','dash',0,2,2,'light','Gain 2 move; allies beside you gain 1.'),
      A('Snuff','root',3,1,3,'light','Blind and root an enemy for a round.'),
      A('Lantern Ward','shield',3,5,2,'guard','Lantern light shields an ally for 5.')] },
  { id:'shepherd', name:'Cloud Shepherd', hp:14, move:3, armor:0, weight:2, color:'#E8E4F5', hat:'cloud', weapon:'crook',
    passive:['Soft Landing','If you slide off the edge, you land in the clouds at 1 HP instead of falling.'],
    abilities:[
      A('Crook Hook','pull',2,1,0,'cloud','Hook and pull a unit 1 tile.'),
      A('Gathering Mist','shield',2,5,2,'guard','Mist shields an ally for 5.'),
      A('Downpour','blast',2,3,3,'cloud','Rain hammers a tile and its neighbours for 3.'),
      A('Drift','swap',4,0,3,'cloud','Swap places with any unit in range 4 — trade the edge for safety.'),
      A('Cloud Draught','heal',2,5,2,'cloud','Heal an ally for 5 with gathered cloud-water.')] },
  { id:'archivist', name:'Archivist', hp:12, move:3, armor:0, weight:1, color:'#4D9388', hat:'scroll', weapon:'brush',
    passive:['Marginalia','You see every intent, including the ones aimed at the chains.'],
    abilities:[
      A('Ink Stroke','strike',2,4,0,'ink','A brushstroke that cuts.'),
      A('Footnote','brace',5,0,2,'ink','A footnote holds an ally fast: no slide this tip.'),
      A('Errata','heave',3,2,2,'ink','Rewrite the ledger: an ally gains +2 WEIGHT until the tip.'),
      A('Index of Wounds','mark',3,0,2,'ink','Mark an enemy: +2 damage from every source.'),
      A('Margin Pull','pull',3,2,3,'ink','Pull a unit 2 tiles into the margin — off the edge.')] },
  { id:'bloomcaller', name:'Bloomcaller', hp:13, move:3, armor:0, weight:2, color:'#F2A7C3', hat:'bloom', weapon:'staff',
    passive:['First Flower','Shrine and bloom tiles heal you 2.'],
    abilities:[
      A('Thorn Staff','strike',1,4,0,'bloom','A staff of living thorn.'),
      A('Briar Grasp','root',3,1,2,'bloom','Roots hold an enemy fast — and hold it on the slope.'),
      A('Bloom Ward','heal',2,5,1,'bloom','Heal an ally for 5 among the flowers.'),
      A('Petal Storm','blast',2,3,3,'bloom','Petals scour a tile and its neighbours for 3.'),
      A('Rootbrace','brace',2,0,2,'bloom','Roots brace an ally: no slide this tip.')] },
];

// enemy: name, hp, move, dmg, range, armor, weight, note
const E = (name, hp, move, dmg, range, armor, weight, note) => ({ name, hp, move, dmg, range, armor, weight, note });
export const ENEMIES = [
  E('Rust Husk',10,3,3,1,0,2,'A hollow gardener of rusted tin. Drags the chains.'),
  E('Cinder Imp',8,4,3,2,0,1,'Throws embers from the kiln rows.'),
  E('Glass Wasp',7,5,2,1,0,1,'Fast, fragile, and drawn to the chain winches.'),
  E('Moss Brute',18,2,5,1,2,3,'Armoured in living moss and old tile. Shoves you to the edge.'),
  E('Chime Thief',9,4,3,1,0,1,'Steals balance: drags a chain your way.'),
  E('Petal Mauler',12,3,4,1,0,2,'A beast of thorn and blossom.'),
  E('Archive Moth',8,4,2,3,0,1,'Eats forecasts; marks your units.'),
  E('Slag Hound',11,4,4,1,1,2,'Runs the foundry rows, heavy with slag.'),
  E('Moonwell Shade',10,3,3,2,0,1,'Stands in water and cannot be rooted.'),
  E('Bronze Sentinel',16,2,4,1,3,3,'A terrace guard, near immovable — and very heavy.'),
  E('Rain Revenant',11,3,3,2,0,2,'Heals in rain and moonwell tiles.'),
  E('Thorn Archer',9,3,3,4,0,1,'Long shots from the orchard rows.'),
  E('Kiln Golem',20,2,6,1,2,3,'Shoves units toward the low edge.'),
  E('Mirror Wraith',10,3,3,2,0,1,'Drags chains against you.'),
  E('Cloud Serpent',12,4,3,2,0,2,'Swaps places with its prey, near the edge.'),
  E('Rootbound Ox',17,2,5,1,1,3,'Charges in straight lines. Very heavy.'),
  E('Lantern Eater',9,4,3,1,0,1,'Snuffs lanterns, roots scouts.'),
  E('Foundry Herald',13,3,4,2,1,2,'Heaves itself heavier at the worst moment.'),
  E('Bellwraith',9,4,3,2,0,1,'A tolling ghost that drags the chains toward your crowd.'),
  E('Terrace Behemoth',19,2,5,1,2,3,'A walking ballast mound. Shoves gardeners to the brink.'),
];

// boss: unique mechanic each, resolved in engine.bossRound()
export const BOSSES = [
  { name:'The Apricot Warden', region:0, hp:34, move:2, dmg:5, range:1, armor:2, weight:3,
    mechanic:'Drags the east chain every round: +3 lean toward your heavy side.' },
  { name:'The Drowned Librarian', region:1, hp:30, move:3, dmg:4, range:3, armor:1, weight:3,
    mechanic:'Floods a row: those tiles turn slick and slide +1.' },
  { name:'The Glass Matriarch', region:2, hp:32, move:3, dmg:5, range:2, armor:1, weight:3,
    mechanic:'Mirrors the slope: braced units slide, unbraced hold, one round in two.' },
  { name:'The Cinder Abbess', region:3, hp:36, move:2, dmg:6, range:1, armor:2, weight:3,
    mechanic:'Ignites the low edge: sliding there also burns.' },
  { name:'The Moonwell Leviathan', region:4, hp:40, move:2, dmg:5, range:2, armor:2, weight:3,
    mechanic:'Drags the nearest gardener 2 tiles toward the low edge each round.' },
  { name:'The Chainmother', region:5, hp:44, move:1, dmg:6, range:3, armor:3, weight:3,
    mechanic:'Heaves herself +1 WEIGHT every round. The garden answers.' },
];

export const REGIONS = [
  { name:'Apricot Terrace', sky:['#3A2450','#B96880','#F7A76E'], tile:'#8F5F72', tileAlt:'#66755C', edge:'#4A2C3E', tree:'#F2A7C3', accent:'#F7A76E' },
  { name:'Rain Archive', sky:['#1E2A4A','#2E4A6B','#4D9388'], tile:'#3E5A6B', tileAlt:'#35505F', edge:'#1E3040', tree:'#4D9388', accent:'#75ECD4' },
  { name:'Glass Orchard', sky:['#2A1E4A','#55406F','#75ECD4'], tile:'#5A6B7A', tileAlt:'#4E5F6E', edge:'#2E3A44', tree:'#BFE8DC', accent:'#75ECD4' },
  { name:'Cinder Cloister', sky:['#2B1420','#6B2E2E','#F7A76E'], tile:'#6B4A42', tileAlt:'#5D4038', edge:'#38231E', tree:'#FF776B', accent:'#FF9A5C' },
  { name:'Moonwell', sky:['#141E3A','#2E3A6B','#D294F5'], tile:'#3A4A6B', tileAlt:'#32405E', edge:'#1C2640', tree:'#D294F5', accent:'#B8C8FF' },
  { name:'Celestial Foundry', sky:['#271B3B','#6B3A2E','#FFDF9B'], tile:'#7A5A42', tileAlt:'#6B4E38', edge:'#42301E', tree:'#FFDF9B', accent:'#FFD166' },
];

// 24 terrain rules, each resolved in engine.tileEffect / moveCost / slide.
export const TERRAIN = [
  ['anchor','Anchor stone','Braced while you stand here: the slope cannot take you.'],
  ['winch','Chain winch','Stand here to count +2 WEIGHT on your side.'],
  ['slick','Slick moss','You slide 1 extra tile when the garden tips.'],
  ['cracked','Cracked tile','You slide 1 extra tile; the crack widens each tip.'],
  ['rootmat','Root mat','Roots hold you: no slide, but leaving costs 2 move.'],
  ['shrine','Shrine','Heal 3 at round end.'],
  ['high','High terrace','+2 damage and +1 range downhill.'],
  ['cover','Blossom cover','-2 damage from ranged attacks.'],
  ['moonwell','Moonwell water','Costs 2 move; roots wash away; slide stops here.'],
  ['cinder','Cinder bed','Burns for 2 at round end.'],
  ['glass','Glass tile','Slick as ice: slide +1, and 2 damage if you slide across it.'],
  ['lantern','Lantern post','+1 range; reveals every intent.'],
  ['cloud','Cloud bank','Concealed: ranged attacks deal -2.'],
  ['vent','Kiln vent','Pushes the unit standing here 1 tile at round end.'],
  ['roots','Root tangle','Costs 2 move; rooted units stay rooted.'],
  ['bloom','Bloom flowers','Heal 1 at round end; bloomcallers heal 2.'],
  ['shelf','Archive shelf','Full cover: cannot be targeted at range; blocks slides.'],
  ['slag','Foundry slag','Burns for 3; armoured units take 1.'],
  ['petal','Petal drift','Heal 1 at round end.'],
  ['mirror','Mirror stone','Your slide direction reverses while you stand here.'],
  ['ballast','Ballast pile','You count +1 WEIGHT while you stand on the stones.'],
  ['updraft','Updraft','Rising air catches you: slide 1 tile less.'],
  ['thorns','Thorn bed','Costs 2 move; thorns root you and deal 1 at round end.'],
  ['dew','Dew basin','Heal 2 at round end and wash away burn.'],
];

// 48 combos: [name, trigger, effect] — engine.fireCombo fires these by name.
export const COMBOS = [
  ['Off the Edge','push','Push a unit off the terrace into the clouds.'],
  ['Crosswind + Slope','push','Push a unit downhill and the tip finishes the job.'],
  ['Shove + Slope','push','Shove a foe to the edge; the garden drops it.'],
  ['Pulled to Safety','pull','Pull an ally off the heavy edge before the tip.'],
  ['Pulled Into the Slope','pull','Pull a foe onto the heavy side so it slides.'],
  ['Counterweight','move','End a move on the light side and lower the tip level.'],
  ['Crowd the Edge','move','Three allies on one side raise the tip — on purpose.'],
  ['Anchor the Singer','brace','Brace an ally who would have fallen.'],
  ['Braced on the Brink','brace','End the tip braced on the last tile.'],
  ['Heave the Light Side','heave','Add WEIGHT to the light side to level the garden.'],
  ['Heave the Heavy Side','heave','Add WEIGHT to the heavy side to drop the foes.'],
  ['Weighted and Dropped','mark','A slag-weighted foe slides off the edge.'],
  ['Marked and Struck','mark','A marked enemy is struck by an ability: +2 damage.'],
  ['Rooted on the Slope','root','Root an enemy on the heavy side; it still slides.'],
  ['Rooted at the Edge','root','Root an enemy on the last tile before a tip.'],
  ['Stand Between','guard','A guard absorbs damage meant for an ally.'],
  ['Shield Song','shield','A shield fully absorbs a strike.'],
  ['Healer on the Brink','heal','Heal an ally standing on the low edge.'],
  ['Chorus Line','heal','Heal 3+ allies in one round.'],
  ['Swap the Edge','swap','Swap an ally off the low edge.'],
  ['Take the Winch','move','End a move standing on a chain winch.'],
  ['Anchor Stone','move','End the tip standing on an anchor stone.'],
  ['Slick Surprise','slide','A foe slides an extra tile on slick moss — off the edge.'],
  ['Glass Slide','slide','A foe slides across glass and off the terrace.'],
  ['Mirror Slide','slide','A unit on a mirror stone slides uphill to safety.'],
  ['Double Drop','slide','One tip drops 2+ foes into the clouds.'],
  ['Triple Drop','slide','One tip drops 3+ foes into the clouds.'],
  ['Clean Tip','slide','A tip drops foes and no gardener.'],
  ['Costly Tip','slide','A tip drops foes — and a gardener with them.'],
  ['High Note','strike','Strike downhill from a high terrace.'],
  ['Cover Broken','strike','Strike an enemy in blossom cover from beside it.'],
  ['Lantern Shot','strike','Strike at extended range from a lantern post.'],
  ['Cloud Ambush','strike','Strike from a cloud bank.'],
  ['Vent Rider','vent','A kiln vent pushes you onto an anchor stone.'],
  ['Boss Dropped','slide','A boss slides off the terrace into the clouds.'],
  ['Perfect Forecast','round','The tip lands exactly as the forecast promised.'],
  ['Shoved to the Brink','push','Push a foe onto the last two columns.'],
  ['Pulled to the Pivot','pull','Pull a unit onto the pivot column, where weight counts for neither side.'],
  ['Heaved to the Brink','heave','Add WEIGHT to an ally standing on the low edge.'],
  ['Braced Through the Tip','brace','An ally braced through a tip holds their tile.'],
  ['Shielded on the Slope','shield','Shield an ally standing on a heavy side.'],
  ['Rooted and Dropped','slide','A rooted foe still slides — into the clouds.'],
  ['Marked and Dropped','slide','A marked foe slides into the clouds.'],
  ['Winch Tip','slide','The garden tips while a unit stands on a chain winch.'],
  ['Shrine Recovery','heal','A shrine heals a gardener at round end.'],
  ['Vent Drop','vent','A kiln vent shoves a foe east.'],
  ['Swap with a Foe','swap','Swap places with an enemy — trade tiles, keep the edge.'],
  ['Blast on the Brink','blast','Blast a foe standing on the low edge.'],
];

export const DIFFICULTIES = [
  { name:'Gentle', enemyHp:0.85, enemyDmg:-1, rounds:+2 },
  { name:'Tilting', enemyHp:1, enemyDmg:0, rounds:0 },
  { name:'Vertiginous', enemyHp:1.2, enemyDmg:+1, rounds:-1 },
];

// Encounters are generated from these 30 authored specs (5 per terrace, boss last):
// objective text, round limit, starting chain lean (east +), foe roster.
const ENC = (name, objective, rounds, lean, foes, boss) =>
  ({ name, objective, rounds, lean, foes, boss: boss ?? -1 });
export const ENCOUNTERS = [
  ENC('The First Tip','Drop the Moss Brute into the clouds — save the Singer',6,0,[3,0,0],-1),
  ENC('Apricot Crossroads','Drop or silence every husk before the third tip',7,0,[0,0,2,5],-1),
  ENC('Blossom Ambush','Survive the ambush and clear the terrace',7,0,[5,5,2,0],-1),
  ENC('The Tolling Chain','Silence the Bellwraith before it drags the chains',7,1,[18,0,2],-1),
  ENC('The Warden\u2019s Chains','Take the chains from the Apricot Warden',8,2,[0,2,5],0),
  ENC('Rain on the Stacks','Keep the archive dry: defeat the moths',7,0,[6,6,10,0],-1),
  ENC('The Slick Aisle','Use the slick rows: slide the revenants off',8,1,[10,6,1],-1),
  ENC('Ink and Thunder','Defeat every revenant before round 8',8,0,[10,10,6,2],-1),
  ENC('Dew on the Ledgers','Hold the dew basins against the Bellwraith',8,1,[10,6,18],-1),
  ENC('The Drowned Librarian','Drain the Librarian\u2019s flood and bring her down',9,1,[6,10],1),
  ENC('Orchard of Panes','Break the wasps without sliding on the glass',7,0,[2,2,11],-1),
  ENC('The Mirrored Row','Turn the mirrors on the wraiths',8,1,[13,13,11],-1),
  ENC('Archer\u2019s Weather','Close with the thorn archers and clear the row',7,0,[11,11,5,2],-1),
  ENC('Behemoth in the Orchard','Drop the Behemoth — its weight is the weapon',8,1,[19,2,11],-1),
  ENC('The Glass Matriarch','Shatter the Matriarch\u2019s reflection',9,1,[2,13],2),
  ENC('Cloister of Embers','Cross the cinder beds and clear the cloister',7,0,[1,1,7],-1),
  ENC('The Kiln Yard','Do not let the golem shove you off the edge',8,1,[12,1,7],-1),
  ENC('Ash Procession','Stop the procession at the shrine',8,0,[7,7,1,0],-1),
  ENC('Bellwraith at the Vent','Mind the vents and the tolling ghost',8,2,[18,1,7],-1),
  ENC('The Cinder Abbess','Quench the Abbess before the low edge ignites',9,2,[1,7],3),
  ENC('Moonwell Steps','Hold the steps against the shades',7,0,[8,8,14],-1),
  ENC('The Serpent\u2019s Coil','Uncoil the cloud serpents',8,1,[14,14,8],-1),
  ENC('Lanterns Out','Relight the terrace: defeat the lantern eaters',7,0,[16,16,8,2],-1),
  ENC('Behemoth at the Well','Keep your footing: the Behemoth crowds the well',9,1,[19,8,14],-1),
  ENC('The Moonwell Leviathan','Keep your footing: defeat the Leviathan',10,1,[8,14],4),
  ENC('Foundry Floor','Clear the slag hounds from the chains',8,1,[7,7,17],-1),
  ENC('The Herald\u2019s Heave','Silence the Herald before he tips you out',8,2,[17,9,7],-1),
  ENC('Sentinel Row','Break the bronze sentinels — or drop them',9,2,[9,9,17],-1),
  ENC('The Tolling Foundry','The Bellwraith tolls for the foundry chains',9,2,[18,17,9],-1),
  ENC('The Chainmother','Answer the Chainmother — and level her garden',12,3,[17,9],5),
];
export const COUNTS = {
  battles: ENCOUNTERS.length, regions: REGIONS.length, classes: CLASSES.length,
  abilities: CLASSES.reduce((n, c) => n + c.abilities.length, 0),
  foes: ENEMIES.length, bosses: BOSSES.length,
  terrain: TERRAIN.length, combos: COMBOS.length,
};
