// Grouped by source coverage. Dates on archive pages do not establish a map's launch date.
const encyclopedia=['百度百科 · 地图介绍','https://bkso.baidu.com/item/%E5%A4%A7%E5%86%B2%E9%94%8B/6888415?fromModule=lemma_inlink']
const catalog=['中关村在线 · 地图目录','https://game.zol.com.cn/260/2608268.html']
const first=['新浪 · 地图图集上篇','https://games.sina.com.cn/o/z/dcf/2011-12-14/1145434227.shtml']
const second=['新浪 · 地图图集下篇','https://games.sina.com.cn/o/z/dcf/2011-12-14/1145434227_2.shtml']
const opening=['17173 · 首轮测试','https://news.17173.com/content/2011-07-11/20110711094703402,1.shtml']
const beta=['新浪 · 二测地图','https://games.sina.com.cn/o/n/2011-09-15/0938530730.shtml']
const positions=['新浪 · 实战点位','https://games.sina.com.cn/o/n/2012-02-17/1404584157.shtml']
const desert=['新浪 · 开放测试','https://games.sina.com.cn/n/2011-12-15/0938561679.shtml']
const update=['央视网 · 体验服公告','https://news.cntv.cn/20120509/105776.shtml']
const alien=['新浪 · 全新出击','https://games.sina.com.cn/o/n/2014-02-21/1234765319.shtml']

export const historicalMaps=[
 {
  name:'风车小镇',
  description:'红蓝基地车分居街道两头。中路在喷泉处与横街相交，侧路有木栅栏和楼梯。占点战围绕喷泉展开。',
  links:[encyclopedia,catalog,['出口与高台','https://games.sina.com.cn/o/n/2014-09-23/1544818728.shtml'],['两翼补给','https://games.sina.com.cn/o/n/2012-03-05/1136590120.shtml'],['喷泉占点','https://games.sina.cn/gn/ol/2014-09-24/detail-ianfzhni9819371.d.html']]
 },
 {
  name:'金色农场',
  description:'以收割后的田野为背景，双方争夺农场资源。首轮测试公告同时列出了金色农场和风车小镇。',
  links:[opening,first,encyclopedia]
 },
 {
  name:'乡间伐木场',
  description:'中路的长集装箱可以跳上去。另一条路线穿过地下通道，从对面基地附近的小楼出来。',
  links:[['团队路线','https://games.sina.com.cn/o/n/2014-09-19/1453816918.shtml'],positions,first]
 },
 {
  name:'夜晚小镇',
  description:'月光与零星路灯照亮街道。二测把这张夜战图单列，资料没有给出它与白天版逐处对应的尺寸。',
  links:[beta,first,encyclopedia]
 },
 {
  name:'盛夏农场',
  description:'楼房夹着堆放木材的广场，基地前的阁楼通向两翼。旧攻略记录了团队、占点、推车和歼灭四种玩法。',
  links:[['阁楼与模式','https://games.sina.com.cn/o/n/2012-02-22/1059585526.shtml'],beta,first]
 },
 {
  name:'法老神殿',
  description:'推车轨道跨过坡道，失去护送的小车会顺坡回滑。终点附近的高台能观察中部战场。',
  links:[positions,first,encyclopedia]
 },
 {
  name:'神庙遗迹',
  description:'两方基地沿对角布置。红方左侧是带柱子的高台，蓝方从右门出来就能看见推车。',
  links:[positions,beta,first]
 },
 {
  name:'神殿广场',
  description:'双方从高处相望，广场中央的石柱会阻隔视线。早期资料把这里列为近战武器专用场地。',
  links:[second,catalog,encyclopedia]
 },
 {
  name:'阿拉伯古城',
  description:'沙地旁分布着波斯风格的建筑。歼灭战攻略专门分析了双方平台之间的远距离交火。',
  links:[['歼灭战平台','https://games.sina.com.cn/o/n/2014-09-19/1445816908.shtml'],second,encyclopedia]
 },
 {
  name:'夜晚农场',
  description:'轨道穿过夜色中的农场。基地前的楼房有多扇二楼窗口，外侧屋顶也能站人。',
  links:[positions,second,encyclopedia]
 },
 {
  name:'阴霾教堂',
  description:'早期 BOSS 战场地。教堂附近有墓地，周围密集的房屋给人类一方提供遮蔽。',
  links:[['BOSS 战前瞻','https://game.zol.com.cn/265/2659649.html'],second,encyclopedia]
 },
 {
  name:'沙之吊桥',
  description:'沙城里的吊桥连接两侧战区。开放测试报道将其列为结构较复杂的大图，支持团队竞技和歼灭战。',
  links:[['地图模式','https://game.zol.com.cn/264/2649207.html'],['职业走位','https://news.17173.com/content/2012-05-21/20120521111859741.shtml'],desert]
 },
 {
  name:'埃及古墓',
  description:'与沙之吊桥同期公布的紧凑型地图。开放测试报道提到团战和歼灭，未提供可量测的平面图。',
  links:[desert,second,encyclopedia]
 },
 {
  name:'红岩谷',
  description:'西部小镇道路环绕中央仓库，能从屋顶进入据点。春节版资料列有团队竞技、歼灭战和占领模式。',
  links:[['据点与补给','https://game.zol.com.cn/270/2708881.html'],positions,second]
 },
 {
  name:'九龙街区',
  description:'沿街能看到药铺和多种店招。2012 年 5 月体验服公告将这张香港街景图配给英雄模式。',
  links:[update,catalog]
 },
 {
  name:'风暴都城',
  description:'蓝色房屋和古石墙是显眼的路标。2012 年 5 月体验服公告列有团队、歼灭和爆破三种模式。',
  links:[update,catalog]
 },
 {
  name:'宫廷回廊',
  description:'推车路线穿过白色庭院。两排拱窗面向水池，二层横桥连接两侧，最后一段上坡通向闸门。',
  links:[['推车路线','https://games.sina.com.cn/o/n/2012-03-09/1210592217.shtml'],encyclopedia]
 },
 {
  name:'末日街区',
  description:'黄昏的废弃城镇中，机甲能从宽街和低矮屋顶上方追击。人类可以利用沿街门窗躲避。',
  links:[['机甲追击战','https://game.zol.com.cn/380/3803790.html']]
 },
 {
  name:'祭祀圣坛',
  description:'团队竞技地图。石板路绕着祭坛形成环线，古树和祭坛上方的蓝色光雾是辨认位置的线索。',
  links:[alien]
 },
 {
  name:'极地兵团',
  description:'坦克国战使用的雪地基地。钢结构建筑周围留着履带痕迹，战斗目标涉及黑晶石资源。',
  links:[alien]
 }
]
