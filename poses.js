'use strict';

// Four curated stretch routines and minimal architectural SVG pose diagrams.
// Zero external images, zero cartoon icons, zero href/src attributes.
const ROUTINES = [
  {
    id: 'morning',
    poses: [
      { id: 'neckTilt', duration: 25, bilateral: false },
      { id: 'shoulderRoll', duration: 30, bilateral: true },
      { id: 'sideBend', duration: 25, bilateral: false },
      { id: 'chestOpen', duration: 30, bilateral: true },
      { id: 'catCow', duration: 40, bilateral: true },
      { id: 'ragdoll', duration: 35, bilateral: true }
    ]
  },
  {
    id: 'desk',
    poses: [
      { id: 'chinTuck', duration: 30, bilateral: true },
      { id: 'levatorNeck', duration: 25, bilateral: false },
      { id: 'wristFlex', duration: 20, bilateral: false },
      { id: 'seatedTwist', duration: 25, bilateral: false },
      { id: 'seatedFig4', duration: 30, bilateral: false },
      { id: 'overheadReach', duration: 30, bilateral: true }
    ]
  },
  {
    id: 'postRun',
    poses: [
      { id: 'calfWall', duration: 30, bilateral: false },
      { id: 'quadPull', duration: 30, bilateral: false },
      { id: 'hipFlexor', duration: 30, bilateral: false },
      { id: 'hamstringFold', duration: 30, bilateral: false },
      { id: 'pigeon', duration: 35, bilateral: false },
      { id: 'childPose', duration: 40, bilateral: true }
    ]
  },
  {
    id: 'bedtime',
    poses: [
      { id: 'childPose', duration: 45, bilateral: true },
      { id: 'threadNeedle', duration: 30, bilateral: false },
      { id: 'reclinedTwist', duration: 35, bilateral: false },
      { id: 'happyBaby', duration: 40, bilateral: true },
      { id: 'butterfly', duration: 40, bilateral: true },
      { id: 'legsWall', duration: 60, bilateral: true }
    ]
  }
];

// Each entry returns clean SVG markup inside viewBox="0 0 140 140".
// Ground line sits around y=116. Right side mirrors unilateral diagrams via CSS scaleX(-1).
const POSE_SVGS = {
  neckTilt: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M70 84L57 116M70 84L83 116"/>
    <path class="pose-body" d="M70 84V56"/>
    <path class="pose-limb-soft" d="M70 60L53 79"/>
    <path class="pose-limb-soft" d="M70 60L84 44L66 36"/>
    <circle class="pose-head" cx="62" cy="40" r="8.5"/>
    <circle class="pose-joint" cx="72" cy="51" r="6"/>
    <path class="pose-arrow" d="M78 30C69 22 54 24 47 34"/>`,

  shoulderRoll: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M70 82L57 116M70 82L83 116"/>
    <path class="pose-body" d="M70 82V52M48 56H92"/>
    <path class="pose-limb-soft" d="M48 56L44 82M92 56L96 82"/>
    <circle class="pose-head" cx="70" cy="36" r="8.5"/>
    <circle class="pose-joint" cx="48" cy="56" r="6"/>
    <circle class="pose-joint" cx="92" cy="56" r="6"/>
    <path class="pose-arrow" d="M36 46A14 14 0 1 1 36 66M104 66A14 14 0 1 1 104 46"/>`,

  sideBend: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M64 116L68 82L80 116"/>
    <path class="pose-body" d="M68 82Q62 62 49 46"/>
    <path class="pose-limb-soft" d="M61 62L78 78"/>
    <path class="pose-limb-soft" d="M56 54Q42 36 33 26"/>
    <circle class="pose-head" cx="43" cy="40" r="8"/>
    <circle class="pose-joint" cx="72" cy="64" r="6.5"/>
    <path class="pose-arrow" d="M84 42Q74 26 52 20"/>`,

  chestOpen: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M68 84L57 116M68 84L79 116"/>
    <path class="pose-body" d="M68 84Q75 64 72 48"/>
    <path class="pose-limb-soft" d="M70 57L46 66L39 81"/>
    <path class="pose-limb-soft" d="M70 57L96 54"/>
    <circle class="pose-head" cx="73" cy="36" r="8.2"/>
    <circle class="pose-joint" cx="76" cy="58" r="7"/>
    <path class="pose-arrow" d="M90 36L106 44"/>`,

  catCow: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-limb-soft" d="M40 116L44 82"/>
    <path class="pose-limb-soft" d="M96 116L94 82"/>
    <path class="pose-body" d="M44 82Q70 54 94 82"/>
    <circle class="pose-head" cx="105" cy="76" r="8"/>
    <circle class="pose-joint" cx="69" cy="69" r="7"/>
    <path class="pose-arrow" d="M69 52V38M63 44L69 38L75 44"/>`,

  ragdoll: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M58 116L62 66"/>
    <path class="pose-limb-soft" d="M68 116L70 66"/>
    <path class="pose-body" d="M62 66Q84 58 88 86"/>
    <path class="pose-limb-soft" d="M84 74L79 102"/>
    <circle class="pose-head" cx="89" cy="95" r="8"/>
    <circle class="pose-joint" cx="66" cy="64" r="6.5"/>
    <path class="pose-arrow" d="M100 72V96"/>`,

  chinTuck: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-prop" d="M42 94H74V116"/>
    <path class="pose-body" d="M58 92H84L88 116"/>
    <path class="pose-body" d="M58 92V56"/>
    <path class="pose-limb-soft" d="M58 66L78 82"/>
    <circle class="pose-head" cx="58" cy="39" r="8.5"/>
    <circle class="pose-joint" cx="58" cy="51" r="5.5"/>
    <path class="pose-arrow" d="M80 39H68M72 35L68 39L72 43"/>`,

  levatorNeck: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-prop" d="M48 92H86V116"/>
    <path class="pose-body" d="M68 90H92L94 116"/>
    <path class="pose-body" d="M68 90V58"/>
    <path class="pose-limb-soft" d="M68 62L82 40L64 38"/>
    <path class="pose-limb-soft" d="M68 62L50 86"/>
    <circle class="pose-head" cx="60" cy="43" r="8.2"/>
    <circle class="pose-joint" cx="76" cy="58" r="6.5"/>
    <path class="pose-arrow" d="M52 34L44 48"/>`,

  wristFlex: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M36 92V56"/>
    <path class="pose-body" d="M36 62H88"/>
    <path class="pose-limb-soft" d="M88 62L92 84"/>
    <path class="pose-limb-soft" d="M56 76L88 76"/>
    <circle class="pose-head" cx="36" cy="40" r="8"/>
    <circle class="pose-joint" cx="88" cy="62" r="7"/>
    <path class="pose-arrow" d="M104 66Q106 80 96 89"/>`,

  seatedTwist: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-prop" d="M44 90H86V116"/>
    <path class="pose-body" d="M66 90H92L94 116"/>
    <path class="pose-body" d="M66 90L62 56"/>
    <path class="pose-limb-soft" d="M63 62L88 68"/>
    <path class="pose-limb-soft" d="M63 62L44 76"/>
    <circle class="pose-head" cx="60" cy="40" r="8.2"/>
    <circle class="pose-joint" cx="64" cy="74" r="6.5"/>
    <path class="pose-arrow" d="M42 52Q66 44 88 52"/>`,

  seatedFig4: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-prop" d="M36 88H76V116"/>
    <path class="pose-body" d="M56 88H84L86 116"/>
    <path class="pose-limb-soft" d="M56 88L78 72L86 86"/>
    <path class="pose-body" d="M56 88Q64 62 72 48"/>
    <circle class="pose-head" cx="76" cy="36" r="8"/>
    <circle class="pose-joint" cx="64" cy="84" r="7"/>
    <path class="pose-arrow" d="M84 44L98 54"/>`,

  overheadReach: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M70 84L58 116M70 84L82 116"/>
    <path class="pose-body" d="M70 84V52"/>
    <path class="pose-limb-soft" d="M70 56L58 22M70 56L82 22"/>
    <circle class="pose-head" cx="70" cy="40" r="8"/>
    <circle class="pose-joint" cx="70" cy="56" r="6"/>
    <path class="pose-arrow" d="M70 30V14M64 20L70 14L76 20"/>`,

  calfWall: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <line class="pose-prop" x1="104" y1="24" x2="104" y2="116"/>
    <path class="pose-body" d="M40 116L68 78L88 116"/>
    <path class="pose-body" d="M68 78L84 48"/>
    <path class="pose-limb-soft" d="M82 54L103 52"/>
    <circle class="pose-head" cx="88" cy="34" r="8"/>
    <circle class="pose-joint" cx="49" cy="103" r="7"/>
    <path class="pose-arrow" d="M56 106L34 106"/>`,

  quadPull: `
    <line class="mat-line" x1="22" y1="116" x2="118" y2="116"/>
    <path class="pose-body" d="M66 116V78"/>
    <path class="pose-limb-soft" d="M66 78L52 96L42 74"/>
    <path class="pose-body" d="M66 78V48"/>
    <path class="pose-limb-soft" d="M66 56L42 74"/>
    <circle class="pose-head" cx="67" cy="34" r="8"/>
    <circle class="pose-joint" cx="58" cy="88" r="6.5"/>
    <path class="pose-arrow" d="M36 90L32 72"/>`,

  hipFlexor: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M34 114L62 114L64 82"/>
    <path class="pose-limb-soft" d="M64 82L96 86L98 116"/>
    <path class="pose-body" d="M64 82V50"/>
    <path class="pose-limb-soft" d="M64 56L84 30"/>
    <circle class="pose-head" cx="65" cy="36" r="8"/>
    <circle class="pose-joint" cx="64" cy="86" r="7"/>
    <path class="pose-arrow" d="M74 96L92 96"/>`,

  hamstringFold: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M34 114L104 114"/>
    <path class="pose-body" d="M38 114L72 68"/>
    <path class="pose-limb-soft" d="M68 74L100 108"/>
    <circle class="pose-head" cx="80" cy="59" r="8"/>
    <circle class="pose-joint" cx="70" cy="112" r="7"/>
    <path class="pose-arrow" d="M84 82L98 96"/>`,

  pigeon: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M26 114H74"/>
    <path class="pose-limb-soft" d="M72 114Q92 96 106 112"/>
    <path class="pose-body" d="M68 110Q72 78 96 76"/>
    <path class="pose-limb-soft" d="M88 80L116 108"/>
    <circle class="pose-head" cx="104" cy="70" r="7.8"/>
    <circle class="pose-joint" cx="70" cy="108" r="7"/>
    <path class="pose-arrow" d="M98 86L108 98"/>`,

  childPose: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M28 114H56"/>
    <path class="pose-body" d="M34 112Q46 80 86 98"/>
    <path class="pose-limb-soft" d="M86 98L116 112"/>
    <circle class="pose-head" cx="88" cy="106" r="7.6"/>
    <circle class="pose-joint" cx="56" cy="96" r="6.5"/>
    <path class="pose-arrow" d="M98 94L116 100"/>`,

  threadNeedle: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M34 116L42 84L88 104"/>
    <path class="pose-limb-soft" d="M88 104L58 114"/>
    <path class="pose-limb-soft" d="M88 104L112 72"/>
    <circle class="pose-head" cx="96" cy="109" r="7.5"/>
    <circle class="pose-joint" cx="88" cy="102" r="6.5"/>
    <path class="pose-arrow" d="M72 110L48 112"/>`,

  reclinedTwist: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M36 108H74"/>
    <path class="pose-body" d="M74 108L98 84L110 112"/>
    <path class="pose-limb-soft" d="M46 108L30 92"/>
    <circle class="pose-head" cx="26" cy="106" r="7.6"/>
    <circle class="pose-joint" cx="74" cy="104" r="6.5"/>
    <path class="pose-arrow" d="M88 76Q102 82 108 98"/>`,

  happyBaby: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M38 110H88"/>
    <path class="pose-body" d="M88 110L100 76L76 58"/>
    <path class="pose-limb-soft" d="M52 110L76 58"/>
    <circle class="pose-head" cx="28" cy="104" r="7.8"/>
    <circle class="pose-joint" cx="88" cy="106" r="6.5"/>
    <path class="pose-arrow" d="M84 48L84 64"/>`,

  butterfly: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <path class="pose-body" d="M42 114L62 104L74 114"/>
    <path class="pose-limb-soft" d="M42 114Q70 100 96 114"/>
    <path class="pose-body" d="M42 114Q62 72 86 78"/>
    <circle class="pose-head" cx="94" cy="76" r="7.8"/>
    <circle class="pose-joint" cx="62" cy="108" r="6.5"/>
    <path class="pose-arrow" d="M78 62L92 70"/>`,

  legsWall: `
    <line class="mat-line" x1="18" y1="116" x2="122" y2="116"/>
    <line class="pose-prop" x1="94" y1="22" x2="94" y2="116"/>
    <path class="pose-body" d="M38 112H86"/>
    <path class="pose-body" d="M86 112V34"/>
    <path class="pose-limb-soft" d="M48 112L36 96"/>
    <circle class="pose-head" cx="28" cy="108" r="7.6"/>
    <circle class="pose-joint" cx="86" cy="106" r="6.5"/>
    <path class="pose-arrow" d="M76 58V38"/>`
};

if (typeof module !== 'undefined') module.exports = { ROUTINES, POSE_SVGS };
