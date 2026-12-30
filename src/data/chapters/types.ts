import type { Goal, WorldEnv } from '../worlds'

export const ADVENTURE_TOTAL_DAYS = 365 as const
export const ADVENTURE_LEVELS_PER_DAY = 2 as const
export const ADVENTURE_TOTAL_LEVELS = 730 as const

/** 关号、章节标注日均从 1 开始，world 沿用 worlds.ts 的下标。区间含两端。 */
export const CHAPTERS = {
  1: { world: 0, levels: [1, 122], days: [1, 61], bosses: [16, 36, 54, 78, 100, 122] },
  2: { world: 1, levels: [123, 244], days: [62, 122], bosses: [140, 162, 182, 204, 222, 244] },
  3: { world: 2, levels: [245, 366], days: [123, 183], bosses: [264, 280, 304, 322, 344, 366] },
  4: { world: 3, levels: [367, 488], days: [184, 244], bosses: [382, 406, 428, 446, 466, 488] },
  5: { world: 4, levels: [489, 609], days: [245, 305], bosses: [508, 530, 546, 570, 590, 609] },
  6: { world: 5, levels: [610, 730], days: [306, 365], bosses: [626, 646, 670, 688, 710, 730] },
} as const

export type PackId = keyof typeof CHAPTERS
type Chapter<P extends PackId> = (typeof CHAPTERS)[P]
export type BossNumber<P extends PackId = PackId> = Chapter<P>['bosses'][number]

// 按十进制位构造长度，最多展开 3 位，避免递归保留 730 个越来越长的中间元组。
type Units<N extends number, A extends unknown[] = []> = A['length'] extends N ? A : Units<N, [...A, 0]>
type Tenfold<A extends unknown[]> = [...A, ...A, ...A, ...A, ...A, ...A, ...A, ...A, ...A, ...A]
type Slots<
  S extends string,
  A extends unknown[] = [],
> = S extends `${infer D extends number}${infer Rest}` ? Slots<Rest, [...Tenfold<A>, ...Units<D>]> : A
type NumericKey<K> = K extends `${infer N extends number}` ? N : never
type Below<N extends number> = NumericKey<keyof Slots<`${N}`>>

/** 每包只接受其闭区间内的整数键。 */
export type LevelNumber<P extends PackId = PackId> = P extends PackId
  ? Exclude<Below<Chapter<P>['levels'][1]>, Below<Chapter<P>['levels'][0]>> | Chapter<P>['levels'][1]
  : never

/** 实玩日按全局关号推导。第 305 天的两关分别由第 5、6 包提供。 */
export function adventureSlot(level: LevelNumber) {
  return {
    stage: level - 1,
    day: Math.ceil(level / ADVENTURE_LEVELS_PER_DAY),
    slot: level % ADVENTURE_LEVELS_PER_DAY ? 1 : 2,
  } as const
}

type NonEmpty<T> = readonly [T, ...T[]]
export type Anchor = 'A' | 'B' | 'C'
/** 0 追踪、1 射手、2 冲锋。3 保留给首领控制器，语义成员供年度波次使用。 */
export type EnemyKind =
  0 | 1 | 2 | 'grazer' | 'shooter' | 'charger' | 'splitter' | 'sniper' | 'mimic' | 'warden' | 'elite'

/** variant 选择连通方式，laneWidthPx 指通道净宽。模板须产出三个可达地标 A/B/C。 */
export type Route<Kind extends string, Variant extends string> = {
  readonly kind: Kind
  readonly variant: Variant
  readonly laneWidthPx: number
  /** 编译器要求模板声明三个可达地标，运行时还要做图搜索验证。 */
  readonly landmarks: readonly [Anchor, Anchor, Anchor]
  readonly obstacleBudget: number
}

export interface Routes {
  1:
    | Route<'clearing', 'fan' | 'crescent' | 'banks'>
    | Route<'cross', 'elbow' | 'fork' | 'bypass'>
    | Route<'twinIslands', 'bridge' | 'ferry' | 'reef'>
    | Route<'clover', 'stem' | 'chain' | 'petals'>
    | Route<'orchard', 'alleys' | 'diamond' | 'terraces'>
  2:
    | Route<'iceChutes', 'merge' | 'split' | 'slalom'>
    | Route<'switchbacks', 'shelf' | 'hairpin' | 'cut'>
    | Route<'ringCorridor', 'spokes' | 'offset' | 'nested'>
    | Route<'floes', 'steps' | 'raft' | 'causeway'>
    | Route<'braid', 'ladder' | 'knot' | 'loop'>
  3:
    | Route<'diagonalCanyon', 'saddle' | 'fault' | 'scree'>
    | Route<'bunker', 'pillars' | 'pockets' | 'baffles'>
    | Route<'caldera', 'rim' | 'crater' | 'tongues'>
    | Route<'lavaDelta', 'tributaries' | 'levee' | 'estuary'>
    | Route<'foundry', 'forge' | 'chimneys' | 'kilns'>
  4:
    | Route<'portalRooms', 'mirror' | 'corners' | 'lobby'>
    | Route<'figureEight', 'waist' | 'overpass' | 'lobes'>
    | Route<'orbitalRings', 'tangent' | 'eccentric' | 'moons'>
    | Route<'starHub', 'spokes' | 'satellites' | 'binary'>
    | Route<'cometFan', 'tail' | 'wings' | 'shards'>
  5:
    | Route<'sandChannels', 'ford' | 'meander' | 'islets'>
    | Route<'oasisChain', 'arc' | 'triangle' | 'wells'>
    | Route<'spiralWell', 'breach' | 'double' | 'terrace'>
    | Route<'ruins', 'courts' | 'arches' | 'vault'>
    | Route<'duneLadder', 'rungs' | 'ridge' | 'ravine'>
  6:
    | Route<'laserGrid', 'rows' | 'checker' | 'shutters'>
    | Route<'arcGrid', 'relays' | 'coils' | 'insulators'>
    | Route<'conveyor', 'return' | 'junction' | 'sorter'>
    | Route<'pistonHall', 'jaws' | 'stairs' | 'crank'>
    | Route<'relayCircuit', 'parallel' | 'series' | 'bridge'>
}

export interface BossAltar<P extends PackId = PackId> {
  readonly kind: 'bossAltar'
  readonly floor: Routes[P]
  readonly refuge: 'outerRing' | 'sideBays' | 'center' | 'diagonal'
}

export type TerrainTemplate<P extends PackId = PackId> = Routes[P] | BossAltar<P>
export type TerrainTopology = TerrainTemplate['kind']

export interface Ecologies {
  1: 'sugarRain' | 'nectarBelt' | 'bloom'
  2: 'frost' | 'glide' | 'thaw'
  3: 'eruption' | 'lavaTide' | 'steam'
  4: 'wormhole' | 'gravity' | 'meteors'
  5: 'quicksand' | 'shrink' | 'oasis'
  6: 'emp' | 'overdrive' | 'discharge'
}

/** 一个周期内依次预警、生效、休息，时间都以模拟秒计。 */
export interface Ecology<P extends PackId = PackId> {
  readonly kind: Ecologies[P]
  readonly periodSec: number
  readonly warningSec: number
  readonly activeSec: number
}

export interface Modifiers {
  1:
    | { kind: 'fruitTrail'; spacingPx: number }
    | { kind: 'honeyGate'; foodCost: number }
    | { kind: 'picnic'; radiusPx: number }
    | { kind: 'sugarRush'; combo: number }
  2:
    | { kind: 'iceWake'; lifetimeSec: number }
    | { kind: 'brakePad'; radiusPx: number }
    | { kind: 'snowBridge'; openSec: number }
    | { kind: 'coldSnap'; freezeSec: number }
  3:
    | { kind: 'heatSink'; coolSec: number }
    | { kind: 'aftershock'; delaySec: number }
    | { kind: 'blastDoor'; kills: number }
    | { kind: 'emberFruit'; powerSec: number }
  4:
    | { kind: 'returnGate'; cooldownSec: number }
    | { kind: 'slingshot'; speedFactor: number }
    | { kind: 'echoCache'; lifetimeSec: number }
    | { kind: 'orbitShield'; radiusPx: number }
  5:
    | { kind: 'sandAnchor'; calmSec: number }
    | { kind: 'caravan'; stopSec: number }
    | { kind: 'mirage'; revealPx: number }
    | { kind: 'windWall'; gapPx: number }
  6:
    | { kind: 'grounding'; safeSec: number }
    | { kind: 'polarity'; flipSec: number }
    | { kind: 'fuse'; kills: number }
    | { kind: 'battery'; charge: number }
}

export type Mutator<P extends PackId = PackId> = Readonly<Modifiers[P]>
export type Assist =
  | { readonly kind: 'supply'; readonly everySec: number }
  | { readonly kind: 'reprieve'; readonly quietSec: number }

/** 计数与连击按段重置。visit 按序触碰，hold 在同一段内累计停留时间。 */
export type Objective =
  | { readonly goal: Exclude<Goal, 'boss' | 'kill'>; readonly target: number }
  | { readonly goal: 'kill'; readonly target: number; readonly enemy?: EnemyKind }
  | { readonly goal: 'visit'; readonly route: readonly [Anchor, Anchor, ...Anchor[]] }
  | { readonly goal: 'hold'; readonly anchor: Anchor; readonly seconds: number }
  | { readonly goal: 'captureZones'; readonly target: number; readonly seconds: number }
  | { readonly goal: 'destroyTotems'; readonly target: number }
  | { readonly goal: 'escortSeed'; readonly anchor: Anchor; readonly seconds: number }
  | { readonly goal: 'reachGates'; readonly target: number }

export type ObjectivePhase =
  | { readonly mode: 'single'; readonly goals: readonly [Objective] }
  | { readonly mode: 'all' | 'any'; readonly goals: readonly [Objective, Objective, ...Objective[]] }

export interface EnemyWave {
  /** 相对于循环开始的出场秒数。 */
  readonly atSec: number
  readonly entry: 'north' | 'east' | 'south' | 'west' | 'far'
  readonly enemies: NonEmpty<EnemyKind>
}

export interface WavePlan {
  readonly rhythm: 'drip' | 'pincer' | 'volley' | 'rush' | 'escort' | 'ambush' | 'relay' | 'siege'
  readonly periodSec: number
  readonly warningSec: number
  readonly maxAlive: number
  readonly waves: NonEmpty<EnemyWave>
}

interface BossMoves {
  1: 'jellyRing' | 'sprinkleFan' | 'crumbGuard'
  2: 'frostNova' | 'iceLance' | 'avalanche'
  3: 'magmaMark' | 'cinderWall' | 'lavaSlam'
  4: 'blink' | 'satellite' | 'starfall'
  5: 'vortex' | 'sandVeil' | 'scarabs'
  6: 'blackout' | 'laserSweep' | 'droneRush'
}

export interface BossPhase<P extends PackId = PackId> {
  readonly move: BossMoves[P]
  readonly warningSec: number
  readonly recoverySec: number
}

export interface BossVariant<P extends PackId = PackId> {
  readonly id:
    | 'groveMatriarch'
    | 'frostColossus'
    | 'cinderBehemoth'
    | 'portalJellyfish'
    | 'dunePharaoh'
    | 'gearTyrant'
    | 'mirrorHydra'
    | 'tideSerpent'
    | 'arcArchon'
    | 'meteorDragon'
    | 'rootQueen'
    | 'clockworkOracle'
  readonly name: string
  /** 沿用击杀、进食、超时任一触发的召唤方式，含血量、半径、技能间隔。 */
  readonly env: Readonly<WorldEnv>
  /** 出场、半血、可选的 25% 血量阶段。 */
  readonly phases:
    readonly [BossPhase<P>, BossPhase<P>] | readonly [BossPhase<P>, BossPhase<P>, BossPhase<P>]
  readonly summonKinds: readonly [EnemyKind, ...EnemyKind[]]
  readonly arenaRule: 'summon' | 'rotate' | 'invert' | 'collapse' | 'overload' | 'split'
}

export type StarChallenge =
  | { readonly kind: 'minHp' | 'maxHits' | 'bestCombo' | 'treasure'; readonly target: number }
  | { readonly kind: 'finishWithin'; readonly seconds: number }
  | { readonly kind: 'noSprint' }

interface LevelBase<P extends PackId> {
  readonly name: string
  readonly seed: number
  readonly ecology: Ecology<P>
  readonly mutators: readonly [Mutator<P>] | readonly [Mutator<P>, Assist]
  readonly waves: WavePlan
  /** 限时通关得一星，其余两项各加一星。 */
  readonly stars: { readonly second: StarChallenge; readonly third: NonEmpty<StarChallenge> }
}

export type RegularLevel<P extends PackId> = LevelBase<P> & {
  readonly kind: 'regular'
  readonly terrain: Routes[P]
  readonly objectives: NonEmpty<ObjectivePhase>
  readonly boss?: never
}

export type BossLevel<P extends PackId> = LevelBase<P> & {
  readonly kind: 'boss'
  readonly terrain: BossAltar<P>
  /** 可选的召唤前练习。召唤成功后结束练习，击败首领是唯一结算目标。 */
  readonly leadInObjectives?: NonEmpty<ObjectivePhase>
  readonly objectives: readonly [{ readonly goal: 'boss'; readonly target: 1 }]
  readonly boss: BossVariant<P>
}

/** 分配到单个包后再组合字段，防止跨世界混搭。 */
export type AdventureLevel<P extends PackId = PackId> = P extends PackId
  ? RegularLevel<P> | BossLevel<P>
  : never

/** 用对象字面量 satisfies ChapterPack<包号>，缺关、多关、首领放错位置均报错。 */
export type ChapterPack<P extends PackId> = {
  readonly [N in LevelNumber<P>]: N extends BossNumber<P> ? BossLevel<P> : RegularLevel<P>
}

export type AdventureYear = { readonly [P in PackId]: ChapterPack<P> }
