// Type indexes match the class list. Weapon indexes always mean primary, SPAS, axe.
export const roles=['火箭兵','重机枪手','突击手','医疗兵','狙击手','火焰兵','工程兵']
export const launchers=[
 {name:'标准火箭筒',hp:235,speed:5.73,mag:4,reserve:30,special:'强力火箭弹',detail:'直飞触爆，瞄准脚下打溅射，右键空爆',alt:'空爆',reload:1.21},
 {name:'暴怒战将',hp:235,speed:5.73,mag:8,reserve:40,special:'强力火箭弹',detail:'命中后附着，最多六枚，右键一起引爆',alt:'引爆',reload:1.85}
]
export const kits=[
 launchers[0],
 {name:'涡轮七号',hp:285,speed:4.82,mag:100,reserve:300,special:'应急护甲',detail:'铆叔 · 预热枪管，持续压制',alt:'预热',reload:2.26},
 {name:'先锋步枪',hp:195,speed:6.46,mag:30,reserve:150,special:'疾行',detail:'开镜点射命中头部，疾行绕后',alt:'瞄准',reload:1.52},
 {name:'发条弩枪',hp:180,speed:6.18,mag:6,reserve:48,special:'急救波',detail:'右键对准受伤队友，持续治疗',alt:'治疗',reload:1.38},
 {name:'寒星长枪',hp:170,speed:5.91,mag:5,reserve:25,special:'鹰眼',detail:'白隼 · 开镜蓄力，远距点杀',alt:'开镜',reload:1.88},
 {name:'熔流喷射器',hp:180,speed:6.04,mag:80,reserve:240,special:'耐热装甲',detail:'炉岩 · 近身灼烧，气浪击退',alt:'气浪',reload:2},
 {name:'脉冲铆钉枪',hp:205,speed:5.72,mag:20,reserve:100,special:'超频补给',detail:'扳手 · 部署补给，支援队友',alt:'部署',reload:1.48}
]
export const weapons=[kits[0].name,'SPAS霰弹枪','消防斧']
export const masterySlots=[...kits.slice(0,3).map(k=>k.name),weapons[1],weapons[2],kits[0].special,...kits.slice(3).map(k=>k.name)]

export const hasShoulderCamera=type=>Number.isInteger(type)&&type>=0&&type<kits.length
export const primarySlot=type=>type<3?type:type+3
