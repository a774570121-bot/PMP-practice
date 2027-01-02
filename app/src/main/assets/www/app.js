/* PMP 刷题 · 离线单页应用 */
(function(){
'use strict';

var BANK = (window.BANK || []).slice();
var DM = {
  P:{n:'人员', r:33, c:'#5B8DFF', d:'团队、干系人、冲突、领导力'},
  R:{n:'过程', r:41, c:'#2FD48B', d:'范围、进度、成本、质量、风险、采购'},
  B:{n:'业务环境', r:26, c:'#FFB43A', d:'战略、合规、收益、治理、变革'},
  M:{n:'模拟卷', r:0, c:'#B36CFF', d:'7 套考场模拟卷，成套刷'}
};
var byId = {};
BANK.forEach(function(q){ byId[q.id] = q; });

/* ---------- 中文译文（bank_zh） ---------- */
/* ---------- 版本更新记录（每次升版在最前面加一条，n 为要点数组） ---------- */
var APP_VER = '6.9';
var VERSIONS = [
  {v:'6.9', d:'2027-01-02', t:'首页错题入口与「继续上次练习」都能点进去刷题', n:[
    '「待攻克错题」那张数字卡原来只是显示，点了没反应；现在整张卡可点，点一下直接开刷错题，卡上还多了「点此开刷 ›」的提示',
    '「继续上次练习」卡片改成由全局点击统一接管（原先挂在卡片上的单次绑定，页面重绘或个别机型上会丢），点卡片任意位置——图标、文字、进度条、右边的「继续」——都能进',
    '恢复上次练习时会先校验存档：题目已不在题库的自动跳过、记录的题号越界或落在已答过的题上，自动跳到最近一道没答的题，不再出现「点了没反应」或停在空页',
    '上次那批题已经全部答完或都已失效时，不再白点：弹一句提示并清掉旧会话，回首页重新挑',
    '答对即标记掌握、退回首页错题数立刻减一，这两点与上一版一致；练习、模拟考试入口未动',
    '版本：versionCode 60 / versionName 6.9'
  ]},
  {v:'6.8', d:'2027-01-02', t:'首页「错题重做」一键直达做题页', n:[
    '原来首页点「错题重做」只是跳到错题本列表，还得再点一次「开始重做」才进题页；现在点一下就开刷，第一题直接铺开',
    '入口上直接写明还剩几道：「待攻克 7 道，点一下直接开刷，直到全对」，不用先进列表数一遍',
    '报错不会闷响：一道错题都没有时点它，弹提示「当前没有待攻克的错题，先去练几道」并落到错题本，不会进到空题页',
    '错题本里的「开始重做」按钮也统一走这套直达逻辑，两处行为一致；收藏的「顺序复习」保持原样',
    '题页标题会显示「错题重做」而不是「练习」，一眼知道自己在清错题；答对即标记掌握，返回首页错题数立刻减一',
    '练习、模拟考试两个入口未改动',
    '版本：versionCode 59 / versionName 6.8'
  ]},
  {v:'6.7', d:'2027-01-02', t:'「视频提取」扩成 5 套真实录音音效', n:[
    '上一版只从视频里挑了 1 组（叮咚 + 答题错误），这次把整支视频 16.9 秒里 20 多个音效逐帧（0.5 秒精度）按屏幕标签对齐，重新切了 10 段出来',
    '音效风格从 7 套变 11 套：前 5 套都是视频里的真实录音——叮咚 / 提示正确 / 任务完成 / 捡金币 / 警报，每套都有独立的答对音和答错音',
    '所有切片统一 loudnorm 到 -18 LUFS、峰值 -1.5dB，并在首尾加 15/50 毫秒淡入淡出，连着答十几题也不会忽大忽小、不会爆音',
    '第 1 套「视频·叮咚」保持原样（就是你上次确认有声音的那组），升级后默认还是它，不会突然换成别的声',
    '设置里点「音效风格」可在 11 套之间循环，点「答对 / 答错」当场试听比对；随机模式也覆盖到 11 套',
    '版本：versionCode 58 / versionName 6.7'
  ]},
  {v:'6.6', d:'2027-01-02', t:'修「视频提取」音效没声音（改用 audio 标签播放）', n:[
    '根因：页面跑在 file:///android_asset 下，WebView 默认不允许 file:// 页面发 XHR，v6.5 用 XHR 读 mp3 被直接拒掉，解码从未成功，所以试听一点声都没有',
    '改成 <audio> 标签播放：媒体加载走资源通道，不受 file:// 同源限制；启动仍预加载两段 mp3',
    '加了兜底：万一某台设备还是播不出来，自动退回第 1 套合成音，答对答错绝不会完全静音',
    '音量档（小/中/大）同步映射到音频元素音量，听感与合成音对齐，不再一个炸一个闷',
    'WebView 的 file 访问一并放开（允许 file:// 读同目录资源），离线 App 只加载自带 assets，没有远程内容',
    '版本：versionCode 57 / versionName 6.6'
  ]},
  {v:'6.5', d:'2027-01-02', t:'新增「视频提取」音效包：真实录音提示音', n:[
    '从音效视频里按屏幕标签逐帧对齐，切出两段真实提示音：答对用「成功胜利提示音-叮咚」（0.94 秒），答错用「答题错误」（0.52 秒）',
    '两段都做了响度归一（-17 LUFS）与首尾 20/40 毫秒淡入淡出，峰值对齐后不会一个炸耳、一个发闷',
    'mp3 直接随包打在 assets/www/sfx 里，用同一个 AudioContext 解码、共用音量档与压缩器，不额外申请权限，离线可用',
    '音效风格从 6 套变 7 套，第 1 套就是「视频提取」；设置里能循环切换，也能点「答对 / 答错」直接试听',
    '版本：versionCode 56 / versionName 6.5'
  ]},
  {v:'6.4', d:'2027-01-02', t:'练习页新增每日任务达成进度条', n:[
    '练习页顶部加了一条「每日目标」细进度条：左「每日目标」标签、中间进度、右「47 / 20 题」，今天还要刷多少题一眼可见',
    '进度取自同一份今日计数与「我的 → 每日目标」设置（默认 20 题），改目标后按新目标即时重算，不会出现两套口径',
    '达成后整条填充转绿并显示「已达成」，不用只盯数字判断今天任务完成没',
    '刻意做细一号的灰轨道，不抢题干与「本题」读秒的注意力，任何主题都用各自的强调色，不加额外装饰',
    '版本：versionCode 55 / versionName 6.4'
  ]},
  {v:'6.3', d:'2027-01-02', t:'练习页顶部显示今日刷题数', n:[
    '练习、错题重做、模拟考试的标题副行改成「346 / 2569 · 今日 47 题」，今天已经刷了多少，一进页面就能看到',
    '口径与首页「今日已完成」完全一致（同一份今日计数），两边数字永远对得上，不会出现两个今日数',
    '答完一题判分即刷新，数字立刻 +1，不用退回首页确认进度',
    '版本：versionCode 54 / versionName 6.3'
  ]},
  {v:'6.2', d:'2026-12-30', t:'冷兔新年主题收边：顶部标题栏与底部导航改成干净样式', n:[
    '顶部标题栏去掉那排白色雪堆波浪，改成天空色到透明的柔和渐隐，滚动时不再出现一层密麻的圆点线',
    '底部导航去掉整条橙砖墙，改成白色毛玻璃 + 橘红选中项，与卡片同一套质感，不再有一条突兀的黄橙色横条',
    '全页雪点、桃粉花瓣与金色碎屑的透明度从 90% 降到 50%，背景更干净，不抢文字',
    '主题其余部分保持不动：晴空蓝底、粉紫气泡 hero、灯笼橘红按钮、首卡红包橘 / 第三张元宝金',
    '版本：versionCode 53 / versionName 6.2'
  ]},
  {v:'6.1', d:'2026-12-30', t:'新增第 10 套主题「冷兔新年」：晴空蓝底 + 雪地白 + 灯笼橘红（节庆风）', n:[
    '主题扩到 10 套，新增节庆系列「冷兔新年」，取色对齐主题包截图：天蓝 #D6E8F8 作底、桃粉 #F8C3D6 作花瓣、灯笼橘红 #E8552F 作主强调、元宝金 #F5B93C 作点缀、砖墙橙 #E8883F 作底栏',
    '整页背景换成晴空渐变（顶部偏蓝、底部压白），右上叠一团烟花暖光、左上叠一团桃粉光，最底一层白色柔光当作雪地，滚动时底色不动',
    '全页撒雪点、桃粉花瓣与金色爆竹屑（纯 CSS 平铺纹理，不额外带任何图片文件，安装包体积几乎不涨）',
    '标题栏下沿接一条白色雪堆波浪边，底栏换成橙砖墙（横缝 + 橙红渐变），选中项用白字高亮，贴合参考图的砖墙底栏',
    '首页 hero 换成气泡粉紫三段渐变（粉→紫→蓝紫），右上光斑转金元宝黄，正文用深紫蓝，像聊天气泡落在雪地上',
    '主按钮改灯笼橘红胶囊，答对绿 / 答错朱红，首张统计卡走红包橘、第三张走元宝金，其余卡片为白色毛玻璃',
    '版本：versionCode 52 / versionName 6.1'
  ]},
  {v:'6.0', d:'2026-12-30', t:'逐题计时 + 平均每题用时 + 奶油玻璃主题上背景色', n:[
    '练习页读秒改成「每题单独计时」：换题就归零，题目上方显示「本题 00:00」，一眼看出这题琢磨了多久',
    '每题用时逐题累计存本机（新的 qt 字段），退出、继续上次练习都保留；交卷/答题时把首答用时计入平均',
    '首页统计卡再加一张「平均每题」：用全部首答用时求平均，不足 1 分钟按秒显示，超过按「X 分 Y 秒」',
    '「我的 → 学习档案」同步显示平均每题用时，与首页同一口径',
    '奶油玻璃主题按参考图补上背景色：整页蓝紫→淡紫→淡粉的空气感渐变，配右上粉、左下绿的柔光斑，不再是平灰底',
    '卡片改成半透明玻璃（毛玻璃模糊 + 白色细描边 + 柔投影），hero 与首末两张数据卡渐变加浓，贴近参考图的双渐变数据卡与玻璃浮层',
    '版本：versionCode 51 / versionName 6.0'
  ]},
  {v:'5.9', d:'2026-12-30', t:'练习页实时读秒 + 首页累计学时', n:[
    '练习、错题重做时，题目上方进度条右侧多一个实时读秒（00:00 逐秒走），本次练习已花多久一眼看得见；切题不归零，退出或回首页才结算',
    '读秒只在答题时走：离开练习页、切到后台（App 进后台 / 屏幕切换）立即停表，回来继续从原数往下走，不会把挂机时间算进去',
    '首页统计从 3 张卡扩到 4 张（改 2×2 排列）：新增「累计学时（小时）」，累计练习与考试的真实答题时长，0.1 小时精度',
    '学时口径只算真在答：练习按实际停留累计、考试按交卷用时累计；模拟考试中途退出不计入（那一轮本来也不保存）',
    '累计学时存本机 dur 字段，覆盖安装与升版都保留；「我的 → 学习档案」同时多一行累计学时（不足 1 小时按分钟显示）',
    '版本：versionCode 50 / versionName 5.9'
  ]},
  {v:'5.8', d:'2026-12-30', t:'新增「奶油玻璃」主题：后台看板风（第 9 套配色）', n:[
    '主题扩到 9 套，新增「奶油玻璃」浅色主题，色调取自后台运营看板：冷调乳白底 + 细边框纯白卡片 + 近乎纯黑的正文',
    '主按钮改成黑色胶囊（黑底白字、细柔投影），选中态用黑色描边 + 荧光黄绿光晕，呼应参考图里黑胶囊标签页与荧光绿高亮点缀',
    '首页顶部 hero 卡换成柔和绿→乳白→暖橙三段渐变，文字转深色，右侧光斑用荧光黄绿，进度条槽与填充一并跟随（不再用白色，浅底上不会看不见）',
    '强调色配对：主强调黑 #111418、点缀荧光黄绿 #C8E85B、答对绿 #2E9E62、答错暖橙 #E2643F，绿橙两色都压了饱和度，接近参考图的数据卡',
    '圆角统一放大到 20px、卡片加 1px 级极轻投影，接近参考图那种「白卡浮在浅灰底上」的层次，又没有厚阴影',
    '设置页主题入口与面板的说明改成按系列自动统计（基础 / 商务 / 运营），以后再加主题不用改文案',
    '版本：versionCode 49 / versionName 5.8'
  ]},
  {v:'5.7', d:'2026-12-29', t:'题库新增 7 题：第7章范围绩效域 / 第8章进度绩效域', n:[
    '新增 7 道单选真题（截图识别收录，V17–V23），主题落在第7章范围绩效域与第8章进度绩效域，全部归入「过程」领域，可在练习与分领域刷题里刷到',
    '进度类 5 题：德尔菲技术消除新人乐观偏差、规划扑克做相对估算、资源平滑削峰不延期、赶工加资源换工期、滚动式规划加速混合项目交付',
    '范围类 2 题：团队只做低优先级工作的优先级纪律问题、新功能是否挤进本次发布的决策权归属（产品负责人）',
    '入库前逐题查重：题干与现有 2683 题做字符二元组比对，最高相似度 0.11，无重复题；仅个别题与模考卷撞了选项组合，情境与答案均不同',
    '题库总量 2683 → 2690；解析统一补齐「正确答案 + 考点任务 + 各干扰项为什么不对」，可直接当考点复习卡看',
    '版本：versionCode 48 / versionName 5.7'
  ]},
  {v:'5.6', d:'2026-12-29', t:'设置新增「答对后跳题」三档：1 秒 / 2 秒 / 3 秒', n:[
    '「我的 → 设置」新增「答对后跳题」一行，三档按钮 1秒 / 2秒 / 3秒，点一下即切换并记住，默认仍是 3 秒（升级后习惯不变）',
    '只作用于练习与错题重做的「答对自动跳题」：答错照旧停住等你看解析；跳题前的倒计时条仍可点任意处取消',
    '倒计时提示与进度线自动按所选秒数走，选 1 秒时显示「1 秒后自动进入下一题」并只走一格',
    '档位存本机 cfg.autoSec，覆盖安装、升级都保留；老存档没有这个字段时按 3 秒处理，不会突然变快',
    '版本：versionCode 47 / versionName 5.6'
  ]},
  {v:'5.5', d:'2026-12-29', t:'「关于我们」新增 GitHub 项目地址（点开仓库 / 一键复制）', n:[
    '「我的 → 关于我们」新增「开源地址」一栏，显示 https://github.com/a774570121-bot/PMP-practice，地址完整可读（自动换行，不会被截断）',
    '点整行用系统浏览器打开仓库：安卓端走原生桥 AppBridge.open 抛 Intent 给外部浏览器，不在 App 内顶掉刷题页面；没有原生桥的环境退回 window.open',
    '右侧「复制」按钮单独复制地址，弹「GitHub 地址已复制」提示；与 QQ 群号共用同一套三级复制兜底（原生剪贴板 → Clipboard API → execCommand）',
    '配套新增一键发布脚本 push_github.ps1：每次升版后跑一条命令，全部源码与 APK 自动同步到仓库并建 Release',
    '版本：versionCode 46 / versionName 5.5'
  ]},
  {v:'5.4', d:'2026-12-29', t:'换桌面图标：渐变球体作主视觉，保留白色 PMP 字母', n:[
    '桌面图标整套重绘：底图换成细长渐变的球体视觉（蓝紫→品红→亮粉，带一圈白色高光环），五个密度 48 / 72 / 96 / 144 / 192 px 逐一重新生成，不是简单缩一张图',
    '原来的白色「PMP」三个字母保留：从旧图标按像素提取（低饱和 + 高亮度判定），叠到新底图顶部，字形、倾斜角、位置比例都没动，只是底下的背景换了',
    '旧图标下方那条细弧线勾没有保留——新底图中下部是高亮粉白色，白线叠上去几乎看不见，留着反而像脏点',
    '圆角与透明度跟旧版一致（圆角半径 22%），四角改成全透明，贴在任何颜色的壁纸上都不会露出白边',
    '版本：versionCode 45 / versionName 5.4'
  ]},
  {v:'5.3', d:'2026-12-29', t:'「我的」新增「关于我们」页（作者 / QQ 群可复制 / 版本号）', n:[
    '「我的 → 设置」新增「关于我们」菜单项，点进去显示项目部作者「东东」、题库总量、当前版本号 v5.3',
    '联系我们：QQ 群号 887575218，点一下整行即复制到剪贴板，并弹出「QQ 群号已复制：887575218」提示',
    '复制三级兜底：安卓端走原生剪贴板（AppBridge.copy，WebView 里 navigator.clipboard 在 asset 页面不可用），网页环境退回 Clipboard API，再不支持则用 execCommand 方案',
    '关于页的版本号读 APP_VER 常量，每次升版自动跟着变，不用手改任何文案',
    '版本：versionCode 44 / versionName 5.3'
  ]},
  {v:'5.2', d:'2026-12-28', t:'版本号改回「满 10 进主版本」，新增 3 道治理绩效域题（V14–V16）', n:[
    '版本号规则统一：恢复 1.0–3.9 时代的老规矩——次版本到 9 之后进主版本，不再出现 4.10 这类两位次版本；原 4.10 / 4.11 / 4.12 依次更名为 5.0 / 5.1 / 5.2，往后 5.9 之后就是 6.0（versionCode 不变，仍是连续整数，覆盖安装不受影响）',
    '从做题截图录入 3 道「第 6 章 治理绩效域」单选题，考试领域均标注为过程（R），开发方法均为预测',
    'V14：收尾时发现交付物满足技术规格但用户可用性差、收益无法实现，漏掉了哪个治理环节（答：启动时未定义价值）',
    'V15：项目在计划完成日期前终止，项目经理的正确收尾活动（答：调查并记录提前终止的原因）',
    'V16：供应商核心资源长期休假，替代方案会产生额外成本，下一步该做什么（答：启动整体变更控制流程）',
    '入库前与全库 2680 题做了查重（题干二元组 Dice 与选项重合率加权），三题最高相似度仅 0.171，均远低于 0.62 阈值，属新增题',
    '题库总量 2680→2683（中文 1558→1561），过程领域练习池 1773→1776；新建 bank_v4.json 并接入 gen_bank 打包清单'
  ]},
  {v:'5.1', d:'2026-12-28', t:'「继续上次练习」改到第二位，今日完成回到首位', n:[
    '按使用习惯重排：首页第一张卡仍是「今日已完成 / 连续打卡」hero 卡，第二张卡才是「继续上次练习」',
    '上一版把继续练习顶到了最上面，今日完成被挤下去；这次两者位置对调，两个都还在首屏可见范围内',
    '继续练习卡的内容与交互不变：范围名 · 已完成 x / y 题 · 还剩 z 题 · 进度条，点卡片回到上次那道题',
    '仍只在有未作答题目时出现，全部答完或无历史练习时不出卡；之后的「累计答题 / 总正确率 / 待攻克错题」顺序也不变'
  ]},
  {v:'5.0', d:'2026-12-28', t:'「继续上次练习」提到首页最顶部', n:[
    '练习没做完退出后，下次打开 App 首页第一张卡就是「继续上次练习」，不必再往下翻到领域掌握度后面',
    '卡片信息更全：所属范围（如「人员」「模考A卷」）· 已完成 x / y 题 · 还剩几题，并带一条完成进度条',
    '样式加主色描边与左侧圆形播放图标，与下面的「今日已完成」hero 卡区分得开，一眼能看出是接着上次继续',
    '只有确实存在未作答题目时才出现；全部答完或没有历史练习时首页保持原样，不会留一张空卡',
    '点击卡片任意位置即回到上次那道题继续作答，答题记录、收藏、掌握状态都不变'
  ]},
  {v:'4.9', d:'2026-12-27', t:'模拟卷题目并入三个领域，模拟卷栏目保留', n:[
    '1445 道模考卷题目（A卷 374 · B卷 332 · C卷 200 · D卷 149 · E卷 197 · I卷 193）按考点自动归入人员 / 过程 / 业务环境',
    '归类结果：人员 91 道 · 过程 1250 道 · 业务环境 104 道；「模拟卷」栏目与六套分卷入口一律保留，题数不变',
    '练习池扩大：人员 524→615 · 过程 523→1773 · 业务环境 188→292，全部领域仍 2680 题（同一题在模拟卷与所属领域各出现一次）',
    '一题两处共享掌握状态：在模拟卷里答对，人员 / 过程 / 业务环境里也一并标记已掌握，不会重复出现第二次',
    '题页与列表标注来源：模考卷题目显示「模拟卷」主标签 + 紫色「人员 · 归类」副标签，错题本显示「模拟卷 · 人员 归类 · A卷」',
    '考试结果的分领域统计把模考卷题目一并计入所属领域（各领域题数合计会大于本次题量，已在结果页注明）',
    '归类按题干特征词与选项动作词自动判定，非官方考点标签；边界题可能有偏差，后续可人工修正'
  ]},
  {v:'4.8', d:'2026-12-27', t:'英文原题并入各领域，取消单独栏目', n:[
    '练习页不再有「英文原题」这一栏，1122 道英文题按领域并入人员 / 过程 / 业务环境，也进入「全部领域」',
    '练习池从此完整：全部领域 2680 题（人员 524 · 过程 523 · 业务环境 188 · 模拟卷 1445），原先英文题只在小栏目里出现',
    '领域掌握度与总正确率把英文题一并计入，不再把 1122 道排除在统计之外；首页三领域进度条会随英文题一起推进',
    '题页的「EN 原题」标记和「中文 / 中英对照 / 英文原文」三态切换都保留，刷到英文题时照旧可切中文',
    '模拟考试仍只从中文题库组卷（真实考场节奏），说明文案改为「英文原题已并入练习各领域」'
  ]},
  {v:'4.7', d:'2026-12-27', t:'修复「答对后点任意处取消」失效', n:[
    '问题：练习答对后底部会显示「3 秒后自动进入下一题（点任意处取消）」，但点哪儿都不停，照样跳题',
    '原因：倒计时条上的这句提示一直没接上任何监听，倒计时只有「到点跳题」一条路径，没有任何地方能打断它',
    '修复：在 document 上以捕获阶段监听 touchstart / mousedown，倒计时进行中任意一次按下立即清掉定时器并收起倒计时条',
    '细节：监听放在捕获阶段，回答本题的那次点击（先按下→再判分→才起倒计时）不会被自己误取消；点「下一题 / 上一题」这类真实操作照旧正常执行',
    '回归：新增 test_v47_cancel.js（按下即取消、取消后 3.6 秒不再跳题、不作任何操作时仍会 3 秒自动跳）'
  ]},
  {v:'4.6', d:'2026-12-27', t:'新增 6 道项目经理角色与原则题', n:[
    '按你发来的六张答题报告截图（第 4-5 章 项目经理角色、项目管理原则）入库 6 道新题：质量维度归类、地铁增掘进机的连锁影响、高危地区安全培训如何落地、主管与技工冲突怎么化解、缺合规标签先查什么、抬高成本收益选哪两项',
    '逐题与全库 2674 题比对（题干二元组 Dice + 选项集合重合），最高相似度 0.241、选项重合 0/4，六道都是新题',
    '首次收录中文多选题（V13，5 选项 / 正确答案 A+D），走已有的「选中全部正确项后点提交答案」判分逻辑',
    '考纲映射：2.7 质量（2 道）、3.5 规划和管理风险、3.2 合规性、1.2 管理冲突、2.3 基于价值的交付；领域为过程 3 / 业务环境 2 / 人员 1',
    '解析全部改写为完整版（结论 + 逐项排除），266–328 字',
    '题库 2674 → 2680 题'
  ]},
  {v:'4.5', d:'2026-12-27', t:'新增 4 道项目生命周期题', n:[
    '按你发来的四张答题报告截图（第 3 章 项目生命周期）入库 4 道新题：成本超支属哪个关注领域、三期临床疗效不达标该建议什么、层级分明老企业选什么开发方法、混合需求的项目经理第一步做什么',
    '逐题与全库 2670 题比对（题干字符二元组 Dice + 选项集合重合），最高相似度 0.208、选项重合 0/4，四道都是新题',
    '按截图里的考纲映射打标：2.9 评估项目状态、3.7 为组织变更提供支持（2 道）、2.1 制定综合项目管理计划并规划交付',
    '解析全部重写为完整版（结论 + 逐项排除），198–230 字，不沿用截图里的简评',
    '题库 2670 → 2674 题'
  ]},
  {v:'4.4', d:'2026-12-27', t:'App 内置打卡提醒（系统通知）', n:[
    '提醒做进 App 自己：每天 12:25 / 18:25 / 22:25 三个时间点，用安卓系统通知叫你刷题',
    '当天已经答过题就不再打扰——每答一题前端就把「今天已打卡」写进原生侧，后面几次提醒自动跳过',
    '三条文案递进：午间喊你开工、傍晚问进度、22:25 提醒连续打卡要断（刷 10 题也算）',
    '设置页新增「打卡提醒」开关，可以不点就试一条通知看效果；Android 13 以上首次会申请通知权限',
    '重启手机后自动恢复提醒（开机广播重新摆闹钟），覆盖安装也不会丢设置'
  ]},
  {v:'4.3', d:'2026-12-27', t:'新增 5 套商务高级配色主题', n:[
    '主题从「深色 / 浅色 / 粉色」3 套扩到 8 套：新增典雅深蓝、石墨灰、墨绿、勃艮第 4 套深色商务主题，外加象牙白 1 套浅色商务主题',
    '配色思路统一：低饱和底色 + 贵金属点缀（金 / 银 / 铜），避免高饱和色块，长时间刷题不刺眼',
    '典雅深蓝为海军蓝底 + 香槟金；石墨灰为炭黑底 + 铂银；墨绿为祖母绿底 + 黄铜；勃艮第为酒红底 + 香槟金；象牙白为米白底 + 古铜',
    '设置页「主题」改成配色面板：8 个色卡一次看全（底色、卡片、强调色三色预览），点一下即切换并记住，不再需要循环点',
    '主按钮、答题卡当前题号、选中选项字母等跟随强调色自动换成深色字，金色按钮上不再是白字糊成一片'
  ]},
  {v:'4.2', d:'2026-12-27', t:'新增 3 道价值交付系统题', n:[
    '按你发来的三张答题报告截图入库 3 道新题：资源被上级紧急项目抽调后怎么办、战略方向重设该由谁拍板、高层与外部干系人观点冲突怎么应对',
    '逐题与全库 2667 题比对（题干字符二元组相似度 + 选项集合重合），最高相似度 0.27、选项重合 0%，确认三道都是新题，没有重复',
    '按截图里的考纲映射打标：2.4 规划和管理资源（过程）、3.7 为组织变更提供支持（业务环境）、3.1 定义并建立项目治理（业务环境）',
    '解析全部重写为完整版（结论 + 逐项排除），不沿用截图里一两句的简评',
    '题库 2667 → 2670 题'
  ]},
  {v:'4.1', d:'2026-12-27', t:'新增 1445 道考场模拟卷真题', n:[
    '从小鹅通 8 套 PMP 考场模拟卷（A/新A/B/C/D/E/I 及旧 A 卷）里提取 2600 条原始题目，逐条清洗后入题库',
    '去重：题干归一化 + 选项集合比对聚类，2600 → 1445 题（同题跨卷重复 1155 条），与已有 1222 题零重叠',
    '修数据：源文件有 93 处汉字乱码，用同题另一份副本做字符级对齐回填，剩余 16 处按上下文手工补字，现在全库 0 乱码',
    '纠错：3 道源答案与解析自相矛盾（商业论证、发起人重大变更、机会型小变更）按 PMP 标准更正并重写解析',
    '全部自带原卷解析（中位 86 字），无需翻译；题干、选项、答案、解析均为中文',
    '新增「模拟卷」领域分组：首页领域掌握度、练习页都能看到，且可按 A/B/C/D/E/I 单卷进入整套练习',
    '题库 1222 → 2667 题：保留严格出处与卷别，每题都带「模考A卷」这类来源标签'
  ]},
  {v:'4.0', d:'2026-12-27', t:'全库筛选去重：删除 32 道重复题', n:[
    '用两套指纹（题干字符二元组重叠率 + 选项集合 Dice 相似度）扫描全库 1254 题，逐对人工判定',
    '查出 32 道真重复：30 道是中文原创题在英文系列里的孪生（题干、选项、答案一致，仅措辞与编号不同），另有 R21↔PP012（合同类型）、PP060↔T2065（七点规则）两组同题异源',
    '核对中还拦下 1 组误判：R13↔EN068 同为 PERT 三点估算但数值不同（7 天 / 8 天），属练习变式，已恢复保留',
    '处理原则：保留中文原创题（领域分类更准），删掉重复的英文副本，并把英文版更完整的解析（29 道，平均长 60 字以上）并入保留题',
    '题库 1254 → 1222 题：中文原创 100 不变，英文原题 1154 → 1122（其中 1117 道有中译，5 道损坏题仍不译）',
    '同型不同数（EAC/EMV/沟通渠道/三点估算等同公式换数值）一律保留，属练习变式而非重复；全表已列入 tools/dup_report.json',
    '新增本地记录清洗：升级后自动清掉指向已删题目的错题/收藏/未完成练习记录，计数不再虚高'
  ]},
  {v:'3.9', d:'2026-12-27', t:'1139/1154：仅剩 5 道损坏题未译', n:[
    'OL 系列全部收尾（OL198–OL200），OL 171/171 全部译完',
    'BR 系列（Brolly Academy）57 道一次开完并全部译完，BR 57/57',
    '中译累计 1149 道（99.6%），唯一未译的是 TS 系列 5 道源数据损坏题（选项与题干不匹配，译出来也是错的）',
    'BR 解析原为英文短注，全部改写为中文完整解析；OL 关联度、干系人立方体等术语逐题核准'
  ]},
  {v:'3.8', d:'2026-12-27', t:'中译破 92%：OL 译完 150 道', n:[
    '继续精译 OL 系列 36 道（批次 49–50），OL 累计 150/171，仅剩 21 道',
    '中译累计 1071 道（92.8%），剩余 83 道：TS 5 道损坏 + OL 21 + BR 57',
    '本版含多道计算与判断题：OL159 上市公司 CPI 0.76 须报重大财务事项、OL173 挣值不得越过数据日期、OL174 控制界限与规格界限之别'
  ]},
  {v:'3.7', d:'2026-12-27', t:'OL 过半：中译逼近九成', n:[
    '继续精译 OL 系列 54 道（批次 46–48），OL 累计 114/171 已过半',
    '中译累计 1035 道（89.7%），剩余 119 道：TS 5 道损坏 + OL 57 + BR 57',
    '更新日志、版本号与 README 同步到 v3.7，历史记录第 28 条'
  ]},
  {v:'3.6', d:'2026-12-27', t:'OL 系列开译：中译达 85%', n:[
    '进入第四组英文题 OL（Oliver Lehmann），本版译完 60 道，OL 累计 60/171',
    '中译累计 981 道（85.0%），剩余 173 道：TS 5 道损坏 + OL 111 + BR 57',
    'OL 原题只有选项没有解析，60 道解析全部重新撰写（依据 PMBOK 说明为什么选它、为何排除其他）'
  ]},
  {v:'3.5', d:'2026-12-27', t:'TS 系列译完：中译破 900 道', n:[
    '继续精译 TS 系列 58 道（批次 40–42），TS 累计 134/139，已译部分英文残留扫描 0',
    '中译累计 921 道（79.8%），突破 900 道关口',
    '剩余 233 道：TS 5 道源数据损坏、OL 171、BR 57，下一版转 OL'
  ]},
  {v:'3.4', d:'2026-12-27', t:'开始 TS 系列：新增 76 道中译', n:[
    '主攻第三组英文题 TS（TutorialsPoint 题库），本版译完 76 道，TS 累计 76/139',
    '中译累计 863 道（74.8%），剩余 291 道：TS 63、OL 171、BR 57',
    '顺手清掉 4 道源数据损坏的题（选项与题干不匹配），不强行翻译成错误中文'
  ]},
  {v:'3.3', d:'2026-12-27', t:'PP 系列全部译完', n:[
    '继续精译：PP321–PP407 共 87 道英文原题转中文，PP 系列 407 道全部译完，无缺口',
    '中译累计 787 道（68.2%），英文原题只剩 TS 139、OL 171、BR 57 三组共 367 道',
    '英文残留扫描（连续英文单词 + 专业缩写白名单）结果为 0'
  ]},
  {v:'3.2', d:'2026-12-27', t:'精译破 60%', n:[
    '继续精译：PP281–PP320 共 40 道英文原题转中文，中译累计 700 道（60.7%）',
    'PP 系列已译到 320/407，剩余 PP321–PP407（87 道）与 TS / OL / BR 三组',
    '英文残留扫描（连续英文单词 + 专业缩写白名单）结果为 0'
  ]},
  {v:'3.1', d:'2026-12-27', t:'更新日志上线', n:[
    '新增「我的 → 更新日志」页：把 v1.0 到现在每个版本改了什么、题库加到多少题，全部记在里面',
    '更新日志内置在 App 里，离线可见；以后每次升版都往这份记录最前面加一条',
    '继续精译：PP241–PP280 共 40 道英文原题转中文，中译累计 660 道（57.2%）'
  ]},
  {v:'3.0', d:'2026-12-27', t:'精译过半', n:[
    '精译 PP161–PP240 共 80 道，中译累计 620 道，首次超过 1154 道英文题的半数（53.7%）',
    '清理 PP217 里夹带的英文括注（coaching / mentoring 改为「辅导」「导师制」）',
    '英文残留扫描（连续英文单词 + 专业缩写白名单）结果为 0'
  ]},
  {v:'2.9', d:'2026-12-27', t:'精译 46.8%', n:[
    '精译 PP081–PP160 共 80 道，中译累计 540 道（46.8%）',
    '修正 PP126 解析中夹带的英文括注（validation / verification）'
  ]},
  {v:'2.8', d:'2026-12-27', t:'精译 39.9%', n:[
    '精译 PP001–PP080 共 80 道，中译累计 460 道（39.9%）',
    'PP038 的纯数字选项改成「15 条」这类带单位表述，避免选项过短无法判读'
  ]},
  {v:'2.7', d:'2026-12-27', t:'EN 全部译完', n:[
    '精译 EN081–EN200 共 120 道，中译累计 380 道（32.9%）',
    'EN 系列 200 道全部译完，英文原题只剩 PP / TS / OL / BR 四组待译'
  ]},
  {v:'2.6', d:'2026-12-27', t:'SG 全部译完', n:[
    '精译 SG141–SG180（SG 系列 180 道全部译完）与 EN001–EN080，中译累计 260 道（22.5%）',
    '合并脚本升级为校验全部 6 个英文源文件，可一次传多个批次文件'
  ]},
  {v:'2.5', d:'2026-12-27', t:'答对的题不再重复出现', n:[
    '练习池剔除已答对的题（之前只是排到队尾，练完还会再来一遍），答错的题一直留在池里',
    '一个范围全部掌握后进入收尾页，可「重练这个范围」（只清掌握标记，保留做题次数与错题记录）',
    '练习列表改为显示「待练题数」，待练为 0 时按钮变灰显示「已完成」'
  ]},
  {v:'2.4', d:'2026-12-27', t:'音效随机但不串', n:[
    '设置新增「音效随机」开关：每题从 6 套里随机挑一套播放',
    '随机只决定用哪一套，播「对」还是「错」仍由答题结果决定，二者不可能混淆',
    '避免连续两次随机到同一套；开着随机时按风格按钮会退出随机并固定为经典'
  ]},
  {v:'2.3', d:'2026-12-27', t:'六套音效六条旋律', n:[
    '把原来「同一段琶音换音色」的六套重写成六条独立旋律，音阶、节奏型、走向、音区全部错开：经典 / 顿音 / 三连音 / 五声 / 进行曲 / 八度',
    '答错一律换成不同的下行方案：半音级进、三连下行、三全音、附点下行、宽音域增四度',
    '按「相对首音的半音偏移 + 相邻音间隔」算旋律指纹，答对 6 组唯一、答错 6 组唯一'
  ]},
  {v:'2.2', d:'2026-12-27', t:'目标达成庆祝', n:[
    '每日目标达成时播 3.55 秒胜利号角（27 个音、频率跨度 65–3136Hz）',
    '全屏撒花 3.6 秒：120–240 个纸片带重力、飘摆与翻转，收尾淡出；屏中央弹「今日目标达成」',
    '同一天只庆祝一次；设置页加了「预演」按钮，不用刷满目标也能看效果'
  ]},
  {v:'2.1', d:'2026-12-27', t:'六套音效可选', n:[
    '音效从一套写死改为 6 套音效包，设置页循环切换并自动试听',
    '新增「答对 / 答错」两个试听按钮',
    '额外导出离线试听 WAV 文件，每个含「答对音 → 停顿 → 答错音」'
  ]},
  {v:'2.0', d:'2026-12-27', t:'精译 12.1% + 全库去重', n:[
    '精译 SG101–SG140 共 40 道，中译累计 140 道（12.1%），SG 前 140 道连续无缺口',
    '计算题译文复核算例并在解析里保留算式关系（挣值、ETC、PERT、WSJF 等）',
    '全库 1254 题去重复核：按字面相似度 0.72 与 0.40 两档扫描，均为 0 组重复',
    '本机 Python 不可用，校验/合并/去重脚本全部改为 Node 实现'
  ]},
  {v:'1.9', d:'2026-12-27', t:'精译 8.7%', n:[
    '精译 SG061–SG100 共 40 道，中译累计 100 道（8.7%）',
    '译文覆盖题干、全部选项（含多选 5 选项）与解析中的逐项辨析'
  ]},
  {v:'1.8', d:'2026-12-27', t:'题库扩到 1254 题', n:[
    '新增 367 道英文原题：TutorialsPoint 139、Oliver Lehmann 171、Brolly Academy 57',
    '去重：题干归一化后先完全匹配，再对前 5 词相同桶内做词集合相似度≥0.88 的近似判重，最终 0 重复',
    '丢弃 39 条图表题、跨页截断题、选项不全题',
    '题库总量 887 → 1254'
  ]},
  {v:'1.7', d:'2026-12-27', t:'粉红主题', n:[
    '主题从「深色开关」改为三态：深色 → 浅色 → 粉色，入口在「我的 → 设置 → 主题」',
    '粉色下重写首页主视觉、顶部渐隐、卡片与提示条配色，答题判分与反馈动画照常',
    '旧存档读不到主题时按原深/浅设置推断，升级不丢设置'
  ]},
  {v:'1.6', d:'2026-12-27', t:'音效加响加长', n:[
    '原来的提示音又轻又短（振幅 0.09、0.13 秒就衰减完），听感几乎听不见',
    '加总线增益与压缩器，振幅提到 0.28–0.30，整体响度约提升 4 倍且不爆音',
    '答对音约 1.0 秒四音上行琶音，答错音约 0.9 秒失谐下滑 + 低音收尾',
    '新增「音效音量」三档小 / 中 / 大，默认大，点一下即试听'
  ]},
  {v:'1.5', d:'2026-12-27', t:'答对自动进下一题', n:[
    '练习答对后底部弹出「3 秒后自动进入下一题」倒计时条，带收缩进度线，到点自动跳',
    '答错不跳，停在本题看解析；最后一题不跳；模拟考试不参与',
    '点选项、上一题、收藏、切语言、退出都会立刻取消倒计时，不会看着解析被跳走'
  ]},
  {v:'1.4', d:'2026-12-27', t:'答题音效与对错动画', n:[
    '答对 / 答错音效用 WebAudio 实时合成，不引入音频文件，安装包只大了 4 KB',
    '答对弹绿色光环 + 「✓」爆点，答错项左右抖动 + 「✕」爆点，解析区上滑淡入',
    '只在练习与错题重做时触发，模拟考试不响；设置里可关掉音效只留动画'
  ]},
  {v:'1.3', d:'2026-12-27', t:'中文译文 + 双语切换', n:[
    '英文原题开始配中文精译，首批 60 道（SG001–SG060）',
    '题目页右上角可切「中文 / 中英对照 / 英文原文」三态，未翻译的题自动保持英文',
    '术语按 PMP 标准译法统一：干系人、可交付成果、待办列表、每日站会、责任分配矩阵等'
  ]},
  {v:'1.2', d:'2026-12-26', t:'题库扩到 887 题', n:[
    '新增 180 道（sagnikbhattacharya.com，含多选）与 407 道（preppass.org）英文原题',
    '支持 5 选项多选题：多选后点「提交答案」判分，需完全命中才计正确',
    '英文题共 787 道，其中 27 道为多选题；不参与中文领域掌握度统计，也不进考试组卷'
  ]},
  {v:'1.1', d:'2026-12-26', t:'接入英文原题', n:[
    '新增 200 道英文原题（sikhanaseekho.com），题库 100 → 300',
    '练习页增加「英文原题」专项，题目带「EN 原题」标记'
  ]},
  {v:'1.0', d:'2026-12-26', t:'首个可用版本', n:[
    '100 道中文原创题，按 PMI 2026 版考纲配比：人员 33 / 过程 41 / 业务环境 26',
    '首页今日进度与领域掌握度、练习（选完即判分 + 解析）、错题本、收藏、我的',
    '模拟考试支持 20 / 50 / 100 题随机组卷，按 1.33 分钟/题倒计时，交卷出成绩与逐题解析',
    '离线 Android WebView 壳，手工 aapt2 流水线打包，安装包 189 KB'
  ]}
];
var ZH = (window.BANK_ZH || {});
function zhOf(q){ return ZH[q.id] || null; }
function langMode(){ var m = S && S.cfg && S.cfg.lang; return (m==='both'||m==='en') ? m : 'zh'; }
function orig(s){ return '<div class="orig">'+esc(s)+'</div>'; }
function zhStem(q){ var z = zhOf(q); return (z && langMode()!=='en') ? z.q : q.q; }
function fullStem(q){
  var z = zhOf(q); if(!z) return esc(q.q);
  var m = langMode();
  if(m==='en') return esc(q.q);
  if(m==='both') return esc(z.q)+orig(q.q);
  return esc(z.q);
}
function fullOpt(q,i){
  var z = zhOf(q); if(!z || !z.o || !z.o[i]) return esc(q.o[i]);
  var m = langMode();
  if(m==='en') return esc(q.o[i]);
  if(m==='both') return esc(z.o[i])+orig(q.o[i]);
  return esc(z.o[i]);
}
function fullExp(q){
  var z = zhOf(q); if(!z || !z.e) return esc(q.e);
  var m = langMode();
  if(m==='en') return esc(q.e);
  if(m==='both') return esc(z.e)+orig(q.e);
  return esc(z.e);
}
function langLabel(){ var m = langMode(); return m==='zh' ? '中文' : (m==='both' ? '中英对照' : '英文原文'); }
function cycleLang(){ var o=['zh','both','en'], m=langMode(); S.cfg.lang = o[(o.indexOf(m)+1)%3]; save(); }
function langBtn(q){ return zhOf(q) ? '<button class="btn sm ghost" id="btnLang">'+langLabel()+'</button>' : ''; }
function zhStat(){
  var en=0, tr=0;
  BANK.forEach(function(q){ if(q.lang==='en'){ en++; if(zhOf(q)) tr++; } });
  return {en:en, tr:tr};
}

/* ---------- 答题音效与动画 ---------- */
var AC = null;      // 共用一个 AudioContext
var FX = null;      // 本次渲染要播放的反馈动画：'ok' | 'bad'
var FXAUTO = false; // 答对后是否触发自动下一题
var autoT = null;   // 自动跳题倒计时句柄
function clearAutoNext(){
  if(autoT){ clearInterval(autoT); autoT = null; }
  var tip = document.getElementById('autoTip');
  if(tip){ tip.classList.remove('on'); tip.innerHTML = ''; }
}
function startAutoNext(sec){
  clearAutoNext();
  var tip = document.getElementById('autoTip');
  if(!tip) return;
  tip.innerHTML = '<span id="autoTipTxt"></span><i></i>';
  tip.classList.add('on');
  var line = tip.querySelector('i');
  var left = sec;
  var draw = function(){
    var t = tip.querySelector('#autoTipTxt');
    if(t) t.innerHTML = '答对了 · <b>'+left+'</b> 秒后自动进入下一题（点任意处取消）';
    if(line) line.style.transform = 'scaleX(' + (left/sec) + ')';
  };
  if(line) line.style.transform = 'scaleX(1)';
  draw();
  autoT = setInterval(function(){
    left--;
    if(left <= 0){
      clearAutoNext();
      var b = document.getElementById('btnNext');
      if(b) b.click();
      return;
    }
    draw();
  }, 1000);
}
/* 倒计时期间「点任意处取消」：捕获阶段监听按下动作。
   回答本题的那一次点击是「先按下、后触发 click → 判分 → 才开始倒计时」，
   所以捕获时 autoT 还是 null，不会被自己误取消；随后任何一次按下都能打断跳转。 */
function cancelAutoByTap(){
  if(autoT) clearAutoNext();
}
document.addEventListener('touchstart', cancelAutoByTap, true);
document.addEventListener('mousedown', cancelAutoByTap, true);
function soundOn(){ return S.cfg.sound !== 0; }
function audioCtx(){
  if(!soundOn()) return null;
  try{
    var C = window.AudioContext || window.webkitAudioContext;
    if(!C) return null;
    if(!AC) AC = new C();
    if(AC.state === 'suspended' && AC.resume) AC.resume();
    return AC;
  }catch(e){ return null; }
}
function soundVol(){ var v = S.cfg.vol; return (v === 0.8 || v === 1.3 || v === 1.9) ? v : 1.9; }
function volLabel(){ var v = soundVol(); return v <= 0.9 ? '小' : (v <= 1.4 ? '中' : '大'); }
function cycleVol(){ var o = [0.8, 1.3, 1.9], v = soundVol(); S.cfg.vol = o[(o.indexOf(v)+1) % 3]; save(); }
function master(c){
  if(!c._mg){                                   // 总音量 + 压缩器，防止调大后爆音
    var g = c.createGain(), comp = c.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 24; comp.ratio.value = 4;
    comp.attack.value = 0.004; comp.release.value = 0.25;
    g.connect(comp); comp.connect(c.destination);
    c._mg = g;
  }
  c._mg.gain.value = soundVol();
  return c._mg;
}
/* 快起 → 长保持 → 快速收尾，听起来更"实"、更长 */
function beep(c, freq, at, dur, type, vol, to){
  var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + at, t1 = t0 + dur;
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if(to) o.frequency.exponentialRampToValueAtTime(to, t1);
  var holdTo = t1 - 0.03;
  if(holdTo < t0 + 0.05) holdTo = t0 + 0.05;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.014);
  g.gain.exponentialRampToValueAtTime(vol * 0.6, holdTo);
  g.gain.exponentialRampToValueAtTime(0.0001, t1);
  o.connect(g); g.connect(master(c));
  o.start(t0); o.stop(t1 + 0.05);
}
/* ---------- 每日目标达成：庆祝音效（约 3.5 秒）+ 全屏撒花 ---------- */
function fanfare(){
  var c = audioCtx(); if(!c) return;
  // ① 开场：定音鼓 + 号角三连上行（0 → 0.5s）
  beep(c, 65.41, 0.00, 0.42, 'sine',     0.34);            // C2 鼓
  beep(c, 130.81, 0.00, 0.30, 'triangle', 0.16);           // C3 鼓体
  beep(c, 392.00, 0.02, 0.26, 'triangle', 0.24);           // G4
  beep(c, 392.00, 0.02, 0.26, 'square',   0.09);
  beep(c, 523.25, 0.12, 0.30, 'triangle', 0.26);           // C5
  beep(c, 659.25, 0.22, 0.34, 'triangle', 0.26);           // E5
  // ② 冲刺上行琶音（0.30 → 1.0s）
  beep(c, 783.99, 0.30, 0.30, 'triangle', 0.26);           // G5
  beep(c, 1046.5, 0.38, 0.32, 'triangle', 0.28);           // C6
  beep(c, 1318.5, 0.46, 0.34, 'triangle', 0.28);           // E6
  beep(c, 1568.0, 0.54, 0.40, 'triangle', 0.30);           // G6 登顶
  // ③ 顶点大和弦持续（0.62 → 2.3s），五层叠加 + 微失谐加厚
  beep(c, 261.63, 0.62, 1.60, 'triangle', 0.22);           // C4
  beep(c, 523.25, 0.62, 1.70, 'triangle', 0.26);           // C5
  beep(c, 659.25, 0.63, 1.66, 'triangle', 0.24);           // E5
  beep(c, 783.99, 0.64, 1.62, 'triangle', 0.24);           // G5
  beep(c, 1046.5, 0.65, 1.58, 'triangle', 0.28);           // C6
  beep(c, 1048.0, 0.66, 1.50, 'sine',     0.14);           // 微失谐加厚
  beep(c, 2093.0, 0.66, 1.30, 'sine',     0.14);           // C7 亮片
  // ④ 中段铃音点缀（1.2 → 2.4s）
  beep(c, 1568.0, 1.20, 0.70, 'sine', 0.14);               // G6
  beep(c, 2093.0, 1.55, 0.80, 'sine', 0.13);               // C7
  beep(c, 2637.0, 1.90, 0.60, 'sine', 0.11);               // E7
  // ⑤ 收束：第二记鼓 + 终止和弦（2.3 → 3.5s）
  beep(c, 65.41, 2.28, 0.50, 'sine',     0.32);            // C2 鼓
  beep(c, 523.25, 2.30, 1.20, 'triangle', 0.26);           // C5
  beep(c, 659.25, 2.31, 1.16, 'triangle', 0.24);           // E5
  beep(c, 783.99, 2.32, 1.12, 'triangle', 0.24);           // G5
  beep(c, 1046.5, 2.33, 1.10, 'triangle', 0.28);           // C6
  beep(c, 2093.0, 2.36, 0.90, 'sine',     0.15);           // C7 收尾亮片
  beep(c, 3136.0, 2.60, 0.70, 'sine',     0.09);           // G7 最后一点星屑
  try{ if(navigator.vibrate) navigator.vibrate([0, 40, 70, 40, 70, 90]); }catch(e){}
}

var CF_TIMERS = [];
function confetti(ms){
  ms = ms || 3600;
  var cv = document.getElementById('confetti');
  if(!cv){
    cv = document.createElement('canvas');
    cv.id = 'confetti';
    document.body.appendChild(cv);
  }
  cv.style.opacity = '1';
  var ctx = null;
  try{ ctx = cv.getContext('2d'); }catch(e){ ctx = null; }
  if(!ctx){ return; }                                      // 没有 canvas 能力时只留浮层，不崩
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = window.innerWidth || 360, H = window.innerHeight || 640;
  function fit(){
    W = window.innerWidth || W; H = window.innerHeight || H;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  var COLORS = ['#FF5C8A','#FFD166','#4CC9F0','#7BD88F','#B388FF','#FF9F1C','#FF4D6D','#FFFFFF'];
  var N = Math.max(120, Math.min(240, Math.round(W * H / 7000)));
  var ps = [];
  for(var i = 0; i < N; i++){
    ps.push({
      x: Math.random() * W,
      y: -30 - Math.random() * H * 0.9,
      w: 5 + Math.random() * 8,
      h: 8 + Math.random() * 12,
      vx: (Math.random() - 0.5) * 90,
      vy: 80 + Math.random() * 160,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 9,
      sway: Math.random() * Math.PI * 2,
      c: COLORS[i % COLORS.length]
    });
  }
  var t0 = 0, last = 0, raf = 0;
  function frame(now){
    if(!t0){ t0 = now; last = now; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    for(var i = 0; i < ps.length; i++){
      var p = ps[i];
      p.sway += dt * 2.2;
      p.vy += 220 * dt;                                  // 重力
      p.x += (p.vx + Math.sin(p.sway) * 70) * dt;        // 左右飘
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if(p.y > H + 40){                                  // 循环补给，保证全程满屏
        p.y = -30 - Math.random() * 80;
        p.x = Math.random() * W;
        p.vy = 80 + Math.random() * 150;
      }
      if(p.x < -40) p.x = W + 40; else if(p.x > W + 40) p.x = -40;
      var flip = Math.abs(Math.cos(p.rot * 1.7));         // 纸片翻转
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = 0.92;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.3 + 0.7 * flip));
      ctx.restore();
    }
    if(now - t0 < ms) raf = requestAnimationFrame(frame);
    else{
      cv.style.opacity = '0';
      var t = setTimeout(function(){
        if(cv && cv.parentNode) cv.parentNode.removeChild(cv);
      }, 420);
      CF_TIMERS.push(t);
    }
  }
  raf = requestAnimationFrame(frame);
}

function celebrateText(){
  var old = document.getElementById('celebrate');
  if(old && old.parentNode) old.parentNode.removeChild(old);
  var d = document.createElement('div');
  d.id = 'celebrate';
  d.innerHTML = '<div class="cbox"><div class="ct1">🎉 今日目标达成</div>'
    + '<div class="ct2">'+((S.days[today()] && S.days[today()].n) || 0)+' 题 · 坚持就是复利</div></div>';
  document.body.appendChild(d);
  setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 3400);
}

/* 达成判定：每天只在跨过目标时庆祝一次 */
function maybeCelebrate(delay, force){
  var k = today();
  if(!S.days[k]) S.days[k] = {n:0, c:0};
  var goal = S.cfg.goal || 20;
  if(!force && (S.days[k].n < goal || S.days[k].cel)) return;
  if(!force) { S.days[k].cel = 1; save(); }
  setTimeout(function(){
    fanfare();
    confetti(3600);
    celebrateText();
  }, delay || 0);
}

/* 视频提取的真实音效：mp3 打包在 assets/www/sfx/ 下
   页面是 file:///android_asset/www/index.html，WebView 默认拦 file:// 的 XHR，
   所以不能用 XHR+decodeAudioData（v6.5 就是这样没声的），改用 <audio> 标签播放：
   媒体加载走的是资源通道，不受这个同源限制。万一某台设备仍播不出来，自动退回合成音，绝不静音 */
var SFXAUD = {};
function sfxFileSrcs(){
  var list = [];
  PACKS.forEach(function(p){ if(p.file){ list.push(p.file.ok); list.push(p.file.bad); } });
  return list;
}
function sfxAudioEl(src){
  var a = SFXAUD[src];
  if(a) return a;
  try{
    a = new Audio();
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.addEventListener('error', function(){ a.__bad = 1; });
    a.src = src;
    try{ a.load(); }catch(e){}
  }catch(e){ return null; }
  SFXAUD[src] = a;
  return a;
}
function preloadSfx(){
  if(!soundOn()) return;
  sfxFileSrcs().forEach(function(src){ sfxAudioEl(src); });
}
/* 音量档（0.8 / 1.3 / 1.9）映射到 audio 元素的 0–1，对齐合成音的听感，不一个炸一个闷 */
function fileVol(){
  return Math.min(1, Math.max(0.2, soundVol() / 1.9));
}
/* 兜底：文件播不出来就用第 1 套合成音顶上，答对答错照样有反馈 */
function sfxFallback(kind){
  var c = audioCtx(); if(!c) return;
  for(var i = 0; i < PACKS.length; i++){
    var p = PACKS[i];
    if(p && p.ok){ if(kind === 'ok') p.ok(c); else p.bad(c); return; }
  }
}
function playSfxFile(src, kind){
  if(!soundOn()) return;
  var a = sfxAudioEl(src);
  if(!a || a.__bad){ sfxFallback(kind); return; }
  try{
    a.volume = fileVol();
    a.currentTime = 0;
    var p = a.play();
    if(p && p.catch) p.catch(function(){ sfxFallback(kind); });
  }catch(e){ sfxFallback(kind); }
}

/* 设计约束：振幅 0.16–0.30，时长 0.85–1.0 秒，3–6 个音的短乐句，答对上行/明亮、答错下行/失谐 */
var PACKS = [
  /* 前 5 套都是从那支音效视频里切出来的真实录音，按屏幕标签逐段定位，响度统一到 -18 LUFS */
  /* 0 视频·叮咚：对「成功胜利提示音-叮咚」0.94s / 错「答题错误」0.52s */
  { n:'视频·叮咚', file:{ ok:'sfx/ok.mp3', bad:'sfx/bad.mp3' } },
  /* 1 视频·提示正确：对「提示正确声」0.94s / 错「啊哦音效」0.45s */
  { n:'视频·提示正确', file:{ ok:'sfx/s2_ok.mp3', bad:'sfx/s2_bad.mp3' } },
  /* 2 视频·任务完成：对「任务完成」0.58s / 错「颤抖」0.90s */
  { n:'视频·任务完成', file:{ ok:'sfx/s3_ok.mp3', bad:'sfx/s3_bad.mp3' } },
  /* 3 视频·捡金币：对「超级玛丽捡起金币」0.60s / 错「我的世界掉血」0.40s */
  { n:'视频·捡金币', file:{ ok:'sfx/s4_ok.mp3', bad:'sfx/s4_bad.mp3' } },
  /* 4 视频·警报：对「正确回答问题」0.48s / 错「斗地主警报声」0.42s */
  { n:'视频·警报', file:{ ok:'sfx/s5_ok.mp3', bad:'sfx/s5_bad.mp3' } },

  /* 1 经典：连续上行琶音（原有） */
  { n:'经典', ok:function(c){
      beep(c, 523.25, 0.00, 0.30, 'triangle', 0.28);          // C5
      beep(c, 659.25, 0.08, 0.32, 'triangle', 0.28);          // E5
      beep(c, 783.99, 0.16, 0.34, 'triangle', 0.28);          // G5
      beep(c, 1046.5, 0.24, 0.46, 'triangle', 0.30);          // C6
      beep(c, 1046.5, 0.26, 0.72, 'sine',     0.18);          // C6 延音
      beep(c, 1568.0, 0.28, 0.50, 'sine',     0.11);          // G6 亮片
    }, bad:function(c){
      beep(c, 196.0, 0.00, 0.34, 'sawtooth', 0.26, 98);       // G3→G2
      beep(c, 185.0, 0.02, 0.34, 'sawtooth', 0.22, 92);       // 失谐
      beep(c, 110.0, 0.16, 0.50, 'square',   0.18);           // A2
      beep(c, 98.0,  0.30, 0.56, 'sine',     0.16, 70);       // G2→D2
    } },

  /* 2 顿音：同音重复 + 大跳，全部短促断奏（节奏型 A） */
  { n:'顿音', ok:function(c){
      beep(c, 659.25, 0.00, 0.13, 'triangle', 0.28);          // E5
      beep(c, 659.25, 0.16, 0.13, 'triangle', 0.28);          // E5 同音重复
      beep(c, 783.99, 0.32, 0.14, 'triangle', 0.28);          // G5
      beep(c, 1046.5, 0.50, 0.42, 'triangle', 0.30);          // C6 收
      beep(c, 2093.0, 0.56, 0.30, 'sine',     0.12);          // C7 回声
    }, bad:function(c){
      beep(c, 440.0, 0.00, 0.13, 'square', 0.24);             // A4
      beep(c, 415.3, 0.14, 0.13, 'square', 0.24);             // Ab4 半音下行
      beep(c, 392.0, 0.28, 0.14, 'square', 0.24);             // G4
      beep(c, 329.63, 0.46, 0.48, 'square', 0.26, 164.81);    // E4→E3 拖尾下沉
    } },

  /* 3 三连音：两组三连音级进上行（节奏型 B），最"连贯" */
  { n:'三连音', ok:function(c){
      beep(c, 392.0,  0.00, 0.17, 'sine', 0.26);              // G4
      beep(c, 440.0,  0.10, 0.17, 'sine', 0.26);              // A4
      beep(c, 493.88, 0.20, 0.17, 'sine', 0.26);              // B4
      beep(c, 523.25, 0.34, 0.17, 'sine', 0.27);              // C5
      beep(c, 587.33, 0.44, 0.17, 'sine', 0.27);              // D5
      beep(c, 659.25, 0.54, 0.17, 'sine', 0.27);              // E5
      beep(c, 783.99, 0.70, 0.38, 'triangle', 0.30);          // G5 收
    }, bad:function(c){
      beep(c, 349.23, 0.00, 0.17, 'triangle', 0.26);          // F4
      beep(c, 329.63, 0.10, 0.17, 'triangle', 0.26);          // E4
      beep(c, 311.13, 0.20, 0.17, 'triangle', 0.26);          // Eb4
      beep(c, 233.08, 0.38, 0.24, 'triangle', 0.26);          // Bb3
      beep(c, 220.0,  0.58, 0.30, 'triangle', 0.26, 207.65);  // A3→Ab3 颤
    } },

  /* 4 五声：五声音阶之字形（上-下-上），跳跃感 */
  { n:'五声', ok:function(c){
      beep(c, 587.33, 0.00, 0.24, 'sine', 0.26);              // D5
      beep(c, 659.25, 0.12, 0.24, 'sine', 0.26);              // E5
      beep(c, 880.0,  0.24, 0.24, 'sine', 0.28);              // A5 上
      beep(c, 659.25, 0.36, 0.22, 'sine', 0.26);              // E5 下
      beep(c, 987.77, 0.48, 0.52, 'sine', 0.30);              // B5 再上收
      beep(c, 493.88, 0.00, 0.40, 'triangle', 0.14);          // B4 低衬
    }, bad:function(c){
      beep(c, 440.0, 0.00, 0.26, 'sine', 0.26);               // A4
      beep(c, 392.0, 0.13, 0.26, 'sine', 0.26);               // G4
      beep(c, 311.13, 0.26, 0.26, 'sine', 0.26);              // Eb4 三全音，刺耳
      beep(c, 293.66, 0.40, 0.55, 'sine', 0.28);              // D4 收在暗处
      beep(c, 146.83, 0.42, 0.50, 'triangle', 0.16);          // D3 低衬
    } },

  /* 5 进行曲：附点节奏，大三和弦分解下行再回勾（节奏型 C，铜管感） */
  { n:'进行曲', ok:function(c){
      beep(c, 1046.5, 0.00, 0.30, 'triangle', 0.28);          // C6 附点长
      beep(c, 1046.5, 0.00, 0.30, 'square',   0.09);
      beep(c, 783.99, 0.16, 0.15, 'triangle', 0.26);          // G5
      beep(c, 659.25, 0.30, 0.15, 'triangle', 0.26);          // E5
      beep(c, 523.25, 0.44, 0.15, 'triangle', 0.26);          // C5
      beep(c, 783.99, 0.56, 0.42, 'triangle', 0.30);          // G5 回勾收
      beep(c, 783.99, 0.56, 0.42, 'square',   0.09);
    }, bad:function(c){
      beep(c, 466.16, 0.00, 0.30, 'triangle', 0.26);          // Bb4
      beep(c, 440.0,  0.16, 0.15, 'triangle', 0.26);          // A4
      beep(c, 392.0,  0.30, 0.15, 'triangle', 0.26);          // G4
      beep(c, 369.99, 0.44, 0.15, 'triangle', 0.26);          // F#4
      beep(c, 293.66, 0.56, 0.44, 'triangle', 0.28, 146.83);  // D4→D3 收
      beep(c, 293.66, 0.58, 0.40, 'sawtooth', 0.12);          // 失谐加噪
    } },

  /* 6 八度：宽音域跨越两个八度（C5→G6），与前面全部不同 */
  { n:'八度', ok:function(c){
      beep(c, 523.25, 0.00, 0.22, 'sine', 0.26);              // C5
      beep(c, 783.99, 0.10, 0.22, 'sine', 0.26);              // G5
      beep(c, 1046.5, 0.20, 0.22, 'sine', 0.28);              // C6
      beep(c, 1318.5, 0.30, 0.22, 'sine', 0.28);              // E6
      beep(c, 1568.0, 0.42, 0.58, 'sine', 0.30);              // G6 收
      beep(c, 261.63, 0.00, 0.34, 'triangle', 0.14);          // C4 低衬
    }, bad:function(c){
      beep(c, 659.25, 0.00, 0.24, 'sine', 0.26);              // E5
      beep(c, 523.25, 0.12, 0.24, 'sine', 0.26);              // C5
      beep(c, 415.3,  0.26, 0.26, 'sine', 0.26);              // Ab4 增四度
      beep(c, 349.23, 0.40, 0.55, 'sine', 0.28, 174.61);      // F4→F3 沉底
      beep(c, 174.61, 0.42, 0.50, 'triangle', 0.16);          // F3 低衬
    } }
];
function sfxPack(){ var p = S.cfg.sfxp; return (typeof p === 'number' && p >= 0 && p < PACKS.length) ? (p|0) : 0; }
function sfxRandomOn(){ return S.cfg.sfxrnd === 1; }
function packName(){ return sfxRandomOn() ? '随机' : PACKS[sfxPack()].n; }
function cyclePack(){
  if(sfxRandomOn()){ S.cfg.sfxrnd = 0; S.cfg.sfxp = 0; save(); return; }   // 手动指定即退出随机
  if(sfxPack() >= PACKS.length - 1){ S.cfg.sfxrnd = 1; S.cfg.sfxp = 0; }   // 转一圈后进入随机
  else S.cfg.sfxp = sfxPack() + 1;
  save();
}
function toggleRandomSfx(){ S.cfg.sfxrnd = sfxRandomOn() ? 0 : 1; save(); }
/* 随机时避免连续两次同一套，听感才有变化 */
var LAST_PACK = -1;
function pickPack(){
  if(!sfxRandomOn()) return sfxPack();
  var i = Math.floor(Math.random() * PACKS.length);
  if(PACKS.length > 1 && i === LAST_PACK) i = (i + 1 + Math.floor(Math.random() * (PACKS.length - 1))) % PACKS.length;
  LAST_PACK = i;
  return i;
}
function sfx(kind){
  // 关键：随机只决定"用哪一套"，对/错仍由 kind 决定，二者不会混淆
  var p = PACKS[pickPack()];
  var vib = function(){ try{ if(navigator.vibrate) navigator.vibrate(kind === 'ok' ? 45 : [0, 45, 60, 45]); }catch(e){} };
  if(p.file){ playSfxFile(kind === 'ok' ? p.file.ok : p.file.bad, kind); vib(); return; }   // 文件型：播真实录音
  var c = audioCtx(); if(!c) return;
  if(kind === 'ok') p.ok(c); else p.bad(c);                                       // 合成型：WebAudio 实时合成
  vib();
}

var KEY = 'pmp_app_v1';
var S = load();
function load(){
  try{
    var raw = localStorage.getItem(KEY);
    if(raw){ var o = JSON.parse(raw); o.rec=o.rec||{}; o.fav=o.fav||[]; o.days=o.days||{}; o.cfg=o.cfg||{}; o.dur=o.dur||0; o.qsum=o.qsum||0; o.qcount=o.qcount||0; return o; }
  }catch(e){}
  return {rec:{}, fav:[], days:{}, cfg:{dark:1, fs:16, goal:20, autoSec:3}, practice:null, exam:null, dur:0, qsum:0, qcount:0};
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
/* 答对后自动跳题的等待秒数：只认 1 / 2 / 3，老存档没这个字段时按 3 秒（与升级前行为一致） */
function autoSec(){
  var n = parseInt((S.cfg && S.cfg.autoSec), 10);
  return (n === 1 || n === 2 || n === 3) ? n : 3;
}
function setAutoSec(n){
  n = parseInt(n, 10);
  if(n !== 1 && n !== 2 && n !== 3) return;
  S.cfg.autoSec = n;
  save();
}
/* 题库去重后：清掉指向已删题目的记录，避免错题/收藏计数虚高、进练习时出现空题 */
(function pruneState(){
  var drop = 0;
  Object.keys(S.rec || {}).forEach(function(id){ if(!byId[id]){ delete S.rec[id]; drop++; } });
  if(S.fav) S.fav = S.fav.filter(function(id){ return !!byId[id]; });
  if(S.practice && S.practice.ids){
    var n = S.practice.ids.length;
    S.practice.ids = S.practice.ids.filter(function(id){ return !!byId[id]; });
    if(S.practice.ids.length !== n) drop++;
  }
  if(drop) save();
})();

var $ = function(s){ return document.querySelector(s); };
var screen = $('#screen'), hTitle = $('#hTitle'), hSub = $('#hSub'), hRight = $('#hRight');
var cur = 'home';
var Q = null;          // 当前答题会话
var tick = null;       // 计时器

/* ---------- 工具 ---------- */
function today(){
  var d = new Date(), p = function(n){ return n<10?'0'+n:''+n; };
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
}
function fmt(sec){
  sec = Math.max(0, sec|0);
  var m = Math.floor(sec/60), s = sec%60;
  return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;
}
/* ---------- 学时：练习/错题按停留时长累加，考试按交卷用时累加 ---------- */
function qElapsed(){
  if(!Q) return 0;
  return Math.round(((Q.ms || 0) + (Q.t0 ? (Date.now() - Q.t0) : 0)) / 1000);
}
/* 本题用时：换题就归零，同一题反复看解析只累加停留时长 */
function qQElapsed(){
  if(!Q) return 0;
  var base = (Q.qt && Q.qt[Q.i]) || 0;
  return Math.round((base + (Q.qi ? (Date.now() - Q.qi) : 0)) / 1000);
}
function flushQuestion(){               // 把当前题从上次结算到现在的时长记到 Q.qt[Q.i]
  if(!Q || Q.mode === 'exam' || !Q.qi) return;
  var dt = Date.now() - Q.qi;
  Q.qi = Date.now();
  if(dt <= 0) return;
  Q.qt = Q.qt || {};
  Q.qt[Q.i] = (Q.qt[Q.i] || 0) + dt;
}
function recordQTime(){                 // 判分那一刻：该题首答用时计入平均（同题不重复计）
  if(!Q || Q.mode === 'exam') return;
  flushQuestion();
  var t = (Q.qt && Q.qt[Q.i]) || 0;
  Q.qdone = Q.qdone || {};
  if(Q.qdone[Q.i]) return;
  Q.qdone[Q.i] = 1;
  if(t > 0){ S.qsum = (S.qsum || 0) + t; S.qcount = (S.qcount || 0) + 1; save(); }
}
function avgQSec(){ return S.qcount ? Math.round((S.qsum || 0) / S.qcount / 1000) : 0; }
function avgQText(){
  if(!S.qcount) return '暂无';
  var s = avgQSec(), m = Math.floor(s / 60), r = s % 60;
  return m ? (m + ' 分 ' + (r < 10 ? '0' + r : r) + ' 秒') : (s + ' 秒');
}
function beginSession(){                 // 开始（或继续）一轮练习：总表与逐题表一起走
  if(!Q || Q.mode === 'exam') return;
  Q.ms = Q.ms || 0;
  Q.qt = Q.qt || {};
  Q.qdone = Q.qdone || {};
  Q.t0 = Date.now();
  Q.qi = Date.now();
}
function flushSession(){                 // 停表并结算进本机累计学时；重复调用不会重复计
  if(!Q || Q.mode === 'exam' || !Q.t0) return;
  flushQuestion();
  var dt = Date.now() - Q.t0;
  Q.t0 = Date.now();
  if(dt <= 0) return;
  Q.ms = (Q.ms || 0) + dt;
  S.dur = (S.dur || 0) + dt;
  save();
}
function durMs(){ return Math.max(0, S.dur || 0); }
function durHours(){ return durMs() / 3600000; }
function durText(){                      // 学习档案里的口语化写法：不足 1 小时按分钟
  var m = Math.round(durMs() / 60000);
  if(m < 60) return m + ' 分钟';
  var h = Math.floor(m / 60), mm = m % 60;
  return h + ' 小时' + (mm ? ' ' + mm + ' 分' : '');
}
function toast(msg){
  var t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(function(){ t.classList.remove('show'); }, 1800);
}
function stats(){
  var ids = Object.keys(S.rec), right = 0, wrong = 0;
  ids.forEach(function(id){ if(S.rec[id].c) right++; else wrong++; });
  var answered = ids.length;
  return {answered:answered, right:right, wrong:wrong, acc: answered? Math.round(right/answered*100):0};
}
/* 一道题归属的领域：本体领域 + 模考卷按考点自动归类的领域（模拟卷栏目照旧保留，一题可两处出现） */
function belong(q){
  var a = [q.d];
  if(q.dm && q.dm !== q.d && DM[q.dm]) a.push(q.dm);
  return a;
}
function domainStats(){
  var out = {};
  Object.keys(DM).forEach(function(k){ out[k] = {n:0, right:0, total:0}; });
  BANK.forEach(function(q){ belong(q).forEach(function(k){ out[k].total++; }); });
  Object.keys(S.rec).forEach(function(id){
    var q = byId[id]; if(!q) return;
    belong(q).forEach(function(k){ out[k].n++; if(S.rec[id].c) out[k].right++; });
  });
  return out;
}
function streak(){
  var n = 0, d = new Date();
  for(var i=0;i<400;i++){
    var p = function(x){ return x<10?'0'+x:''+x; };
    var key = d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    if(S.days[key] && S.days[key].n > 0){ n++; d.setDate(d.getDate()-1); }
    else break;
  }
  return n;
}
function mark(id, ok){
  var r = S.rec[id] || {c:0, n:0};
  r.c = ok?1:0; r.n = (r.n||0)+1; r.t = Date.now();
  S.rec[id] = r;
  var k = today();
  if(!S.days[k]) S.days[k] = {n:0, c:0};
  S.days[k].n++; if(ok) S.days[k].c++;
  save();
  // 通知原生层：今天已打卡，当天的剩余提醒不再推
  try{ if(window.AppBridge && window.AppBridge.markActive) window.AppBridge.markActive(k); }catch(e){}
  // 跨过每日目标时触发庆祝（练习中答题，延迟 0.95s 让答对音先播完）
  if(Q && Q.mode === 'practice') maybeCelebrate(950);
}
function isFav(id){ return S.fav.indexOf(id) > -1; }
function toggleFav(id){
  var i = S.fav.indexOf(id);
  if(i>-1) S.fav.splice(i,1); else S.fav.push(id);
  save();
}
function header(title, sub, rightHtml){
  hTitle.textContent = title; hSub.textContent = sub || '';
  hRight.innerHTML = rightHtml || '';
}
function setNav(tab){
  document.querySelectorAll('#tabbar a').forEach(function(a){
    a.classList.toggle('on', a.getAttribute('data-tab')===tab);
  });
}
function inQuiz(on){
  document.body.classList.toggle('quiz', !!on);
  $('#tabbar').style.display = on ? 'none' : 'flex';
}

/* ---------- 首页 ---------- */
function viewHome(){
  cur='home'; inQuiz(false); setNav('home');
  header('PMP 刷题', '2026 新版考纲 · 共 '+BANK.length+' 题', '');
  var st = stats(), ds = domainStats(), sk = streak();
  var dk = today(), dn = (S.days[dk]&&S.days[dk].n)||0, goal = S.cfg.goal||20;
  var pct = Math.min(100, Math.round(dn/goal*100));
  var h = '';
  h += '<div class="card hero">'
     + '<div class="row between"><div><div class="lab">今日已完成</div>'
     + '<div class="big">'+dn+'<span style="font-size:15px;font-weight:600;opacity:.85"> / '+goal+' 题</span></div></div>'
     + '<div style="text-align:right"><div class="lab">连续打卡</div><div style="font-size:22px;font-weight:800">'+sk+' 天</div></div></div>'
     + '<div class="pbar" style="background:var(--heroTrack,rgba(255,255,255,.22));margin-top:14px"><i style="width:'+pct+'%;background:var(--heroFill,#fff)"></i></div>'
     + '</div>';

  h += resumeCard();          // 今日完成之后、三个统计数字之前：第二张卡，一打开就看得见

  h += '<div class="stats st4">'
     + '<div class="stat"><div class="v">'+st.answered+'</div><div class="k">累计答题</div></div>'
     + '<div class="stat"><div class="v">'+st.acc+'%</div><div class="k">总正确率</div></div>'
     + '<div class="stat tap" data-act="redoWrong" role="button" aria-label="待攻克错题，点一下直接开刷"><div class="v" style="color:var(--bad)">'+st.wrong+'</div>'
     + '<div class="k">待攻克错题'+(st.wrong? '<span class="tap-hint">点此开刷 ›</span>' : '')+'</div></div>'
     + '<div class="stat"><div class="v">'+durHours().toFixed(1)+'</div><div class="k">累计学时（小时）</div></div>'
     + '<div class="stat wide"><div class="v">'+avgQText()+'</div><div class="k">平均每题用时 · 共 '+(S.qcount||0)+' 题计次</div></div>'
     + '</div>';

  // 三个入口
  h += '<div class="sec-title"><span>开始学习</span></div>';
  h += '<div class="card pad0">'
     + entry('练习模式','按领域逐题精练，即时看解析','practice')
     + entry('模拟考试','随机组卷 · 计时 · 交卷算分','exam')
     + entry('错题重做', st.wrong ? '待攻克 '+st.wrong+' 道，点一下直接开刷，直到全对' : '当前没有待攻克的错题，先去练几道', 'wrong', 'redoWrong')
     + '</div>';

  h += '<div class="sec-title"><span>领域掌握度</span></div><div class="card pad0">';
  Object.keys(DM).forEach(function(k){
    var d = ds[k], p = d.n? Math.round(d.right/d.n*100):0;
    h += '<div class="domain"><div class="grow">'
       + '<div class="row between"><div class="b" style="font-size:14px">'+DM[k].n
       + (DM[k].r? ' <span class="chip" style="margin-left:6px">考试占 '+DM[k].r+'%</span>' : ' <span class="chip" style="margin-left:6px">真实考场题</span>')+'</div>'
       + '<div class="small muted">'+(d.n? p+'% · '+d.right+'/'+d.n : '未开始')+'</div></div>'
       + '<div class="pbar"><i style="width:'+p+'%;background:'+DM[k].c+'"></i></div>'
       + '<div class="xs dim" style="margin-top:6px">'+DM[k].d+'</div>'
       + '</div></div>';
  });
  h += '</div>';
  h += '<div class="card" style="margin-top:10px"><div class="xs dim">模拟卷的 1445 道题已按考点自动归入人员 / 过程 / 业务环境，并同时保留在「模拟卷」栏目；两处共享掌握状态。</div></div>';

  screen.innerHTML = h;
  /* 「继续上次练习」与「待攻克错题」的点击统一由 document 上的委托处理（见文件末尾），
     这里不再单独绑定 onclick：卡片重绘、换主题、个别机型的绑定丢失都不会再出现点不动 */
}
/* 首页顶部「继续上次练习」：只在真有未作答的题时出现，位置在 hero 卡之前 */
function resumeCard(){
  var sp = S.practice;
  if(!(sp && sp.ids && sp.ids.length)) return '';
  var total = sp.ids.length, done = 0;
  sp.ids.forEach(function(id,i){ if(sp.ans[i] !== undefined) done++; });
  var left = total - done;
  if(left <= 0) return '';
  var p = Math.round(done/total*100);
  var nm = sp.title || '练习';
  return '<div class="card resume" data-act="resume">'
    + '<div class="resume-row"><div class="resume-ic">▶</div>'
    + '<div class="grow"><div class="b" style="font-size:15px">继续上次练习</div>'
    + '<div class="xs dim" style="margin-top:3px">'+nm+' · 已完成 '+done+' / '+total+' 题 · 还剩 '+left+' 题</div>'
    + '<div class="pbar" style="margin-top:9px"><i style="width:'+p+'%;background:linear-gradient(90deg,var(--acc),var(--acc2))"></i></div>'
    + '</div><div class="btn sm">继续</div></div></div>';
}
function entry(t, d, tab, act){
  /* 带 act 的入口不挂 data-go：点了直接执行动作（如错题重做直达做题页），不先落列表 */
  var attr = act ? ('data-act="'+act+'"') : ('data-go="'+tab+'"');
  return '<div class="item" '+attr+'><div class="grow"><div class="b" style="font-size:14px">'+t+'</div>'
       + '<div class="small muted">'+d+'</div></div>'
       + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></div>';
}

/* ---------- 练习 ---------- */
function viewPractice(){
  cur='practice'; inQuiz(false); setNav('practice');
  header('章节练习','按领域刷题，答完即看解析','');
  var ds = domainStats();
  var h = '<div class="card pad0">' + domRow('ALL','全部领域', BANK.length, ds) ;
  Object.keys(DM).forEach(function(k){ h += domRow(k); });
  /* 模拟卷按卷拆分：7 套考场模拟卷分别可练 */
  var mPapers = [];
  BANK.forEach(function(q){ if(q.d==='M' && mPapers.indexOf(q.t) < 0) mPapers.push(q.t); });
  mPapers.forEach(function(t){
    var ids = rangeIds('M#'+t);
    var lf = ids.filter(function(id){ return !mastered(id); }).length;
    h += '<div class="item" data-dom="M#'+t+'" style="padding-left:38px">'
       + '<div class="grow"><div class="b" style="font-size:13px">'+t+'</div>'
       + '<div class="xs dim">'+ids.length+' 题 · 待练 '+lf+' 题</div></div>'
       + '<div class="btn sm ghost">'+(lf?'开始':'已完成')+'</div></div>';
  });
  h += '</div>';
  h += '<div class="sec-title"><span>说明</span></div>';
  h += '<div class="card"><div class="small muted">练习模式按题库顺序出题，选中即判分并展示解析。<b>答对过一次的题会被标记为已掌握，之后不再进入练习池</b>；答错或未作答的题会一直保留，做错的同时自动进错题本。某范围全部答对后会给出「重练这个范围」的入口。当前练习池共 '+BANK.length+' 题：人员 / 过程 / 业务环境三个领域的题<b>已包含英文原题</b>（'+zhStat().en+' 道，其中 '+zhStat().tr+' 道配了中文精译，题页右上角可切「中文 / 中英对照 / 英文原文」），另有 <b>考场模拟卷 '+BANK.filter(function(q){ return q.d==='M'; }).length+' 题</b>（A卷 / B卷 / C卷 / D卷 / E卷 / I卷六套真实模考，可整套连做）。<b>模拟卷的题也按考点自动归入了三个领域</b>（题页与列表里带「+模考」标记的即为此类），因此它会同时出现在「模拟卷」和对应领域里；同一道题两处共享掌握状态，答对一次即两处都标记掌握。</div></div>';
  screen.innerHTML = h;
  screen.querySelectorAll('[data-dom]').forEach(function(el){
    el.onclick = function(){ startPractice(el.getAttribute('data-dom')); };
  });
}
function domRow(k, all){
  var ds = domainStats();
  var leftIn = function(d){ return rangeIds(d).filter(function(id){ return !mastered(id); }).length; };
  if(k==='ALL'){
    var st = stats(), lf = leftIn('ALL');
    return '<div class="item" data-dom="ALL"><div class="dot" style="background:linear-gradient(135deg,#5B8DFF,#7C6CFF)"></div>'
      + '<div class="grow"><div class="b" style="font-size:14px">全部领域</div>'
      + '<div class="xs dim">全部 '+BANK.length+' 题（含英文原题） · 待练 '+lf+' 题 · 总正确率 '+st.acc+'%</div></div>'
      + '<div class="btn sm ghost">'+(lf?'开始':'已完成')+'</div></div>';
  }
  var d = ds[k];
  var p = d.n? Math.round(d.right/d.n*100):0;
  var lf2 = leftIn(k);
  var mxN = BANK.filter(function(q){ return q.dm===k; }).length;
  return '<div class="item" data-dom="'+k+'"><div class="dot" style="background:'+DM[k].c+'"></div>'
    + '<div class="grow"><div class="b" style="font-size:14px">'+DM[k].n+(mxN? '<span class="chip mxdm">+模考 '+mxN+'</span>':'')+'</div>'
    + '<div class="xs dim">'+d.total+' 题 · 待练 '+lf2+' 题'+(d.n? ' · '+d.right+'/'+d.n+' 正确 ('+p+'%)':'')+'</div></div>'
    + '<div class="btn sm ghost">'+(lf2?'开始':'已完成')+'</div></div>';
}
/* 已答对过一次即视为掌握，不再进入练习池（答错不会有此标记，答错后再答错也不会） */
function mastered(id){ return !!(S.rec[id] && S.rec[id].c); }
function rangeIds(dom){
  if(dom && dom.indexOf('M#')===0){
    var tt = dom.slice(2);
    return BANK.filter(function(q){ return q.d==='M' && q.t===tt; }).map(function(q){ return q.id; });
  }
  return BANK.filter(function(q){
    /* 英文原题已并入各领域与「全部领域」，不再单独成栏 */
    if(dom==='ALL' || q.d===dom) return true;
    /* 模考卷题目按考点自动归入人员 / 过程 / 业务环境；模拟卷栏目依旧保留 */
    return !!q.dm && q.dm===dom;
  }).map(function(q){ return q.id; });
}
function rangeTitle(dom){
  if(dom && dom.indexOf('M#')===0) return dom.slice(2);
  return dom==='ALL' ? '全部领域' : (dom && DM[dom] ? DM[dom].n : '专项练习');
}
function resetRange(dom){
  rangeIds(dom).forEach(function(id){
    if(S.rec[id]) S.rec[id].c = 0;          // 只清"掌握"标记，保留做题次数与错题记录
  });
  save();
}
function startPractice(dom, ids){
  var pool = ids;
  if(!pool){
    var base = rangeIds(dom);
    var left = base.filter(function(id){ return !mastered(id); });
    if(!left.length){ practiceDone(dom, base.length); return; }   // 全掌握 → 不再出题
    // 没做过的优先，其次做错过的（做过的已答对的根本不在池里）
    var fresh = left.filter(function(id){ return !S.rec[id]; });
    var retry = left.filter(function(id){ return !!S.rec[id]; });
    pool = fresh.concat(retry);
  }
  if(!pool.length){ toast('该范围内暂无题目'); return; }
  Q = {mode:'practice', ids:pool, i:0, ans:{}, sub:{}, feedback:true, title: rangeTitle(dom)};
  renderQuiz();
}
/* 该范围全部答对时的收尾页 */
function practiceDone(dom, n){
  cur='practice'; inQuiz(true); setNav(null);
  header('本范围已全部掌握','', '<button class="btn sm ghost" id="btnHome2">返回首页</button>');
  var h = '<div class="card" style="text-align:center;padding:28px 16px">'
        + '<div style="font-size:44px">🎯</div>'
        + '<div class="b" style="margin-top:10px">「'+rangeTitle(dom)+'」已经全部答对</div>'
        + '<div class="small muted" style="margin-top:6px">'+n+' 题全部掌握，之后不会再重复出现在练习里</div></div>'
        + '<button class="btn" id="btnResetRange">重练这个范围（'+n+' 题）</button>'
        + '<button class="btn ghost" id="btnGoWrong" style="margin-top:10px">去错题本</button>';
  screen.innerHTML = h;
  document.querySelectorAll('.bottombar').forEach(function(b){ b.remove(); });
  $('#btnHome2').onclick = function(){ go('home'); };
  $('#btnGoWrong').onclick = function(){ wrongTab='wrong'; go('wrong'); };
  $('#btnResetRange').onclick = function(){
    resetRange(dom); toast('已重置，可重新练这一范围'); startPractice(dom);
  };
}

/* ---------- 考试 ---------- */
function viewExam(){
  cur='exam'; inQuiz(false); setNav('exam');
  header('模拟考试','计时 · 交卷 · 分领域成绩','');
  var last = S.lastExam;
  var h = '';
  if(last){
    h += '<div class="card"><div class="row between"><div><div class="b">上次成绩分布</div>'
       + '<div class="xs dim">'+last.date+' · '+last.n+' 题 · 用时 '+fmt(last.used)+'</div></div>'
       + '<div style="font-size:26px;font-weight:800;color:'+(last.score>=70?'var(--ok)':'var(--warn)')+'">'+last.score+'%</div></div>'
       + '<div class="small muted" style="margin-top:8px">参考线 70%（PMP 不公布固定及格分，此线仅用于自测）</div></div>';
  }
  h += '<div class="sec-title"><span>选择题量</span></div><div class="card pad0">';
  var zhN = BANK.filter(function(q){ return q.lang!=='en'; }).length;
  [[20,'20 题 · 约 27 分钟'],[50,'50 题 · 约 67 分钟'],[zhN,'全套 '+zhN+' 题 · 约 '+Math.round(zhN*1.33)+' 分钟']].forEach(function(a){
    h += '<div class="item" data-n="'+a[0]+'"><div class="grow"><div class="b" style="font-size:14px">'+a[1]+'</div>'
      + '<div class="xs dim">按真实考试节奏：平均 1.33 分钟/题</div></div>'
      + '<div class="btn sm ghost">开始</div></div>';
  });
  h += '</div>';
  h += '<div class="card"><div class="small muted">考试模式下不即时反馈，可随时改答案、标记待定；倒计时结束自动交卷。真实考试为 180 题 / 240 分钟，含单选、多选、匹配、图形等多种题型；本 App 目前为单选情景题，组卷取自中文题库（英文原题已并入练习各领域，可在练习里刷）。</div></div>';
  screen.innerHTML = h;
  screen.querySelectorAll('[data-n]').forEach(function(el){
    el.onclick = function(){ startExam(parseInt(el.getAttribute('data-n'),10)); };
  });
}
function startExam(n){
  var pool = BANK.filter(function(q){ return q.lang!=='en'; });
  n = Math.min(n, pool.length);
  pool = pool.slice();
  for(var i=pool.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)); var t = pool[i]; pool[i]=pool[j]; pool[j]=t; }
  var ids = pool.slice(0,n).map(function(q){ return q.id; });
  Q = {mode:'exam', ids:ids, i:0, ans:{}, sub:{}, flags:{}, feedback:false, dur:Math.round(n*80), left:Math.round(n*80), t0:Date.now()};
  renderQuiz();
}
function startRedo(){
  var ids = BANK.filter(function(q){ return S.rec[q.id] && !S.rec[q.id].c; }).map(function(q){ return q.id; });
  if(!ids.length){ toast('当前没有错题，先去练习吧'); return; }
  startPractice(null, ids);
}

/* ---------- 多选题工具 ---------- */
var LET = 'ABCDE';
function isMulti(q){ return Array.isArray(q.a); }
function isAns(v){ return v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0); }
function isRight(q, v){
  if(!isAns(v)) return false;
  if(isMulti(q)) return Array.isArray(v) && v.length === q.a.length && q.a.every(function(x){ return v.indexOf(x) > -1; });
  return v === q.a;
}
function ansLabel(q){ return isMulti(q) ? q.a.map(function(i){ return LET[i]; }).join(' + ') : LET[q.a]; }

/* ---------- 答题界面 ---------- */
function renderQuiz(){
  inQuiz(true); setNav(null);
  if(Q.mode !== 'exam' && !Q.t0) beginSession();          // 新开的练习或旧存档继续：从此刻起走表
  var q = byId[Q.ids[Q.i]];
  var total = Q.ids.length, idx = Q.i;
  var multi = isMulti(q), cur = Q.ans[idx];
  var fx = FX; FX = null;                                  // 取出并清空，避免翻页重播
  var autojump = FXAUTO; FXAUTO = false;                   // 只在刚答对那一次触发
  clearAutoNext();
  var answered = multi ? !!Q.sub[idx] : cur !== undefined;
  var correct = answered && isRight(q, cur);
  var showFb = Q.feedback && answered;
  var chosenIn = function(i){ return multi ? (cur || []).indexOf(i) > -1 : cur === i; };
  var rightIn = function(i){ return multi ? q.a.indexOf(i) > -1 : i === q.a; };

  /* 今日刷题数：与首页「今日已完成」同一口径（S.days[今天].n），练习/考试页顶部随时能看到 */
  var dkToday = today(), dnToday = (S.days[dkToday] && S.days[dkToday].n) || 0;
  header(Q.mode==='exam' ? '模拟考试' : (Q.redo ? '错题重做' : (Q.mode==='practice'?'练习' : '错题重做')),
         (idx+1)+' / '+total+'  ·  今日 '+dnToday+' 题', '<button class="btn sm ghost" id="btnQuit">退出</button>');

  var h = '<div class="quizbar">';
  if(Q.mode==='exam'){
    h += '<div class="progress"><i style="width:'+Math.round((idx+1)/total*100)+'%"></i></div>'
       + '<div class="timer" id="timer">'+fmt(Q.left)+'</div>';
  }else{
    h += '<div class="progress"><i style="width:'+Math.round((idx+1)/total*100)+'%"></i></div>';
    h += '<div class="timer live" id="timer"><span class="tl">本题</span>'+fmt(qQElapsed())+'</div>';
    h += '<button class="btn sm ghost" id="btnFav">'+(isFav(q.id)?'★ 已收藏':'☆ 收藏')+'</button>';
  }
  h += langBtn(q);
  h += '</div>';

  /* 每日任务达成进度条：今日已刷 / 每日目标（沿用首页同一份今日计数与 S.cfg.goal），达成后整条转绿并标「已达成」 */
  var goalToday = Math.max(1, S.cfg.goal || 20);
  var goalPct = Math.min(100, Math.round(dnToday / goalToday * 100));
  var goalDone = dnToday >= goalToday;
  h += '<div class="goalbar' + (goalDone ? ' done' : '') + '">'
     + '<span class="gl">每日目标</span>'
     + '<div class="gp"><i style="width:' + goalPct + '%"></i></div>'
     + '<span class="gt">' + dnToday + ' / ' + goalToday + (goalDone ? ' · 已达成' : ' 题') + '</span>'
     + '</div>';

  h += '<div class="chips" style="margin-bottom:12px">'
     + '<span class="chip acc">'+DM[q.d].n+'</span>'
     + (q.dm && q.dm!==q.d && DM[q.dm] ? '<span class="chip mxdm">'+DM[q.dm].n+' · 归类</span>' : '')
     + (q.lang==='en' ? '<span class="chip" style="color:#B9C2D6;border-color:#B9C2D6">EN 原题</span>' : '')
     + '<span class="chip">'+q.t+'</span>'
     + '<span class="chip">'+q.ap+'</span>'
     + (Q.mode==='exam' && Q.flags[idx] ? '<span class="chip" style="color:var(--warn);border-color:var(--warn)">已标记</span>' : '')
     + '</div>';

  h += '<div class="qtext">'+fullStem(q)+'</div>';

  if(multi){ h += '<div class="xs dim" style="margin-bottom:8px">多选题：选中全部正确项后点「提交答案」（一共 '+q.a.length+' 项正确）</div>'; }
  q.o.forEach(function(o,i){
    var cls = 'opt';
    if(showFb){
      if(rightIn(i)) cls += ' ok' + (fx==='ok' ? ' anim-ok' : '');
      else if(chosenIn(i)) cls += ' bad' + (fx==='bad' ? ' shake' : '');
      else cls += ' dim2';
    }else if(chosenIn(i)){
      cls += ' sel';
    }
    h += '<div class="'+cls+'" data-opt="'+i+'"><div class="k">'+LET[i]+'</div><div class="grow">'+fullOpt(q,i)+'</div></div>';
  });
  if(multi && Q.feedback && !Q.sub[idx]){
    h += '<button class="btn" id="btnSubmitAns" style="margin-top:6px">提交答案</button>';
  }

  if(showFb){
    if(fx) h += '<div class="fxburst '+(fx==='ok'?'ok':'bad')+'">'+(fx==='ok'?'✓':'✕')+'</div>';
    h += '<div class="explain'+(fx?' anim-in':'')+'"><div class="hd '+(correct?'good':'wrong')+'">'
       + (correct? '✓ 回答正确' : '✕ 回答错误 · 正确答案 '+ansLabel(q))
       + '</div>'+fullExp(q)+'</div>';
  }
  screen.innerHTML = h;
  $('#btnQuit').onclick = function(){
    if(Q.mode==='exam'){
      if(confirm('退出后本次考试作答不会保存，确定退出？')){ stopTick(); S.exam=null; save(); go('exam'); }
    }else{
      if(Q.mode==='practice'){ S.practice = Q; save(); }
      go('home');
    }
  };
  var fb = $('#btnFav'); if(fb) fb.onclick = function(){ toggleFav(q.id); renderQuiz(); };
  var lb = $('#btnLang'); if(lb) lb.onclick = function(){ cycleLang(); renderQuiz(); };

  screen.querySelectorAll('[data-opt]').forEach(function(el){
    el.onclick = function(){
      clearAutoNext();                                        // 用户自己动手就取消自动跳
      var i = parseInt(el.getAttribute('data-opt'),10);
      if(Q.feedback && answered) return;                     // 已判分不可改
      if(multi){
        var arr = (Q.ans[Q.i] || []).slice();
        var k = arr.indexOf(i);
        if(k > -1) arr.splice(k,1); else arr.push(i);
        arr.sort(function(x,y){ return x-y; });
        Q.ans[Q.i] = arr;
        if(Q.mode==='practice'){ S.practice = Q; save(); }
        renderQuiz();
        if(Q.mode==='exam') renderQuizBar();
        return;
      }
      Q.ans[Q.i] = i;
      if(Q.feedback){
        var ok = isRight(q, i);
        recordQTime(); mark(q.id, ok);
        if(Q.mode==='practice'){ S.practice = Q; save(); }
        FX = ok ? 'ok' : 'bad';
        FXAUTO = ok;                                        // 答对才自动跳，答错停住
        sfx(FX);                                            // 练习/错题重做才出音效
      }
      renderQuiz();
      if(Q.mode==='exam') renderQuizBar();
    };
  });
  var subBtn = $('#btnSubmitAns');
  if(subBtn) subBtn.onclick = function(){
    if(!isAns(Q.ans[Q.i])){ toast('至少选一项'); return; }
    Q.sub[Q.i] = true;
    var mok = isRight(q, Q.ans[Q.i]);
    recordQTime(); mark(q.id, mok);
    if(Q.mode==='practice'){ S.practice = Q; save(); }
    FX = mok ? 'ok' : 'bad';
    FXAUTO = mok;
    sfx(FX);
    renderQuiz();
  };

  // 底部操作
  var bar = document.createElement('div');
  bar.className = 'bottombar';
  var left = '<button class="btn ghost" id="btnPrev"'+(idx===0?' disabled':'')+'>上一题</button>';
  var right;
  if(Q.mode==='exam'){
    var isLast = idx===total-1;
    right = '<button class="btn" id="btnNext">'+(isLast?'答题卡':'下一题')+'</button>';
  }else{
    right = (idx===total-1)
      ? '<button class="btn" id="btnNext">完成</button>'
      : '<button class="btn" id="btnNext">下一题</button>';
  }
  bar.innerHTML = '<div class="autotip" id="autoTip"></div>' + left + right;
  document.getElementById('app').appendChild(bar);
  var old = document.querySelectorAll('.bottombar'); if(old.length>1) old[0].remove();

  $('#btnPrev').onclick = function(){ if(Q.i>0){ flushQuestion(); Q.i--; renderQuiz(); if(Q.mode==='exam') renderQuizBar(); } };
  $('#btnNext').onclick = function(){
    if(Q.mode==='exam'){
      if(idx===total-1){ showCard(); return; }
      Q.i++; renderQuiz(); renderQuizBar();
    }else{
      if(!isAns(Q.ans[Q.i])){ toast(multi ? '至少选一项再提交' : '先选一个答案'); return; }
      if(multi && !Q.sub[Q.i]){ toast('先点「提交答案」判分'); return; }
      if(idx===total-1){ finishPractice(); return; }
      flushQuestion(); Q.i++; renderQuiz(); renderQuizBar();
    }
  };
  startTick();                                            // 考试走倒计时，练习走实时读秒
  if(Q.mode==='exam') renderQuizBar();
  if(autojump && Q.mode==='practice' && idx < total-1) startAutoNext(autoSec());
}
function renderQuizBar(){ /* 考试中预留：答题卡入口在最后一题 */ }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function startTick(){
  stopTick();
  tick = setInterval(function(){
    if(!Q){ stopTick(); return; }
    var el = $('#timer');
    if(Q.mode === 'exam'){
      Q.left = Q.dur - Math.round((Date.now()-Q.t0)/1000);
      if(el){ el.textContent = fmt(Q.left); el.classList.toggle('warn', Q.left < 300); }
      if(Q.left <= 0){ stopTick(); toast('时间到，自动交卷'); submitExam(); }
    }else if(Q.mode === 'practice'){
      if(el) el.innerHTML = '<span class="tl">本题</span>' + fmt(qQElapsed());   // 练习/错题重做：本题用时（逐题归零）
    }else{
      stopTick();
    }
  }, 1000);
}
function stopTick(){ if(tick){ clearInterval(tick); tick=null; } }

function showCard(){
  var wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  var h = '<div class="sheet"><div class="row between" style="margin-bottom:14px">'
        + '<div class="b">答题卡</div><div class="small muted">已答 '+Object.keys(Q.ans).length+' / '+Q.ids.length+'</div></div>'
        + '<div class="keypad">';
  Q.ids.forEach(function(id,i){
    var cls = '';
    if(isAns(Q.ans[i])) cls+=' done';
    if(Q.flags[i]) cls+=' flags';
    if(i===Q.i) cls+=' cur';
    h += '<button class="'+cls+'" data-jump="'+i+'">'+(i+1)+'</button>';
  });
  h += '</div><div class="row" style="gap:10px;margin-top:18px">'
     + '<button class="btn ghost" id="btnClose">继续答题</button>'
     + '<button class="btn" id="btnSubmit">交卷</button></div>'
     + '<button class="btn ghost" id="btnFlag" style="margin-top:10px">'+(Q.flags[Q.i]?'取消标记本题':'标记本题待定')+'</button>'
     + '</div>';
  wrap.innerHTML = h;
  document.body.appendChild(wrap);
  wrap.querySelector('#btnClose').onclick = function(){ wrap.remove(); };
  wrap.querySelector('#btnSubmit').onclick = function(){ wrap.remove(); confirmSubmit(); };
  wrap.querySelector('#btnFlag').onclick = function(){ Q.flags[Q.i] = !Q.flags[Q.i]; wrap.remove(); renderQuiz(); };
  wrap.querySelectorAll('[data-jump]').forEach(function(b){
    b.onclick = function(){ Q.i = parseInt(b.getAttribute('data-jump'),10); wrap.remove(); renderQuiz(); };
  });
  wrap.onclick = function(e){ if(e.target===wrap) wrap.remove(); };
}
function confirmSubmit(){
  var un = Q.ids.length - Object.keys(Q.ans).length;
  if(confirm(un>0 ? ('还有 '+un+' 题未作答，确定交卷？') : '确定交卷？')) submitExam();
}
function submitExam(){
  stopTick();
  var total = Q.ids.length, right = 0, dm = {}, used = Q.dur - Math.max(0, Q.left||0);
  Object.keys(DM).forEach(function(k){ dm[k] = {t:0,c:0}; });
  Q.ids.forEach(function(id,i){
    var q = byId[id], a = Q.ans[i];
    var bl = belong(q);
    bl.forEach(function(k){ dm[k].t++; });
    var ok = isRight(q, a);
    if(ok){ right++; bl.forEach(function(k){ dm[k].c++; }); }
    if(isAns(a)) mark(id, ok);
  });
  var score = Math.round(right/total*100);
  S.dur = (S.dur||0) + Math.max(0, used) * 1000;          // 考试用时计入累计学时
  S.lastExam = {date:today(), n:total, right:right, score:score, used:used, dm:dm};
  S.practice = null; S.exam = null; save();
  viewResult(score, right, total, used, dm);
}
function viewResult(score, right, total, used, dm){
  inQuiz(true); setNav(null);
  header('考试结果','', '<button class="btn sm ghost" id="btnHome">完成</button>');
  var verdict = score>=70 ? '达到参考线' : '未达参考线';
  var color = score>=70 ? 'var(--ok)' : 'var(--warn)';
  var h = '<div class="card" style="text-align:center;padding:26px 16px">'
        + '<div style="font-size:52px;font-weight:800;color:'+color+';letter-spacing:-2px">'+score+'<span style="font-size:22px">%</span></div>'
        + '<div class="small muted" style="margin-top:6px">答对 '+right+' / '+total+' 题 · 用时 '+fmt(used)+' · '+verdict+'</div>'
        + '<div class="xs dim" style="margin-top:10px">参考线 70%，仅用于自测（PMP 不公布固定及格分）</div></div>';
  h += '<div class="sec-title"><span>分领域</span></div><div class="card pad0">';
  Object.keys(DM).forEach(function(k){
    var d = dm[k], p = d.t? Math.round(d.c/d.t*100):0;
    h += '<div class="domain"><div class="grow"><div class="row between"><div class="b" style="font-size:14px">'+DM[k].n+'</div>'
       + '<div class="small muted">'+d.c+'/'+d.t+' · '+p+'%</div></div>'
       + '<div class="pbar"><i style="width:'+p+'%;background:'+DM[k].c+'"></i></div></div></div>';
  });
  h += '</div>';
  h += '<div class="card" style="margin-top:10px"><div class="xs dim">模考卷题目按考点归入对应领域，会同时计入「模拟卷」和该领域，故各领域题数合计大于本次考试的题量。</div></div>';
  h += '<div class="card"><div class="b" style="margin-bottom:6px">建议</div><div class="small muted">'
     + (score>=70 ? '整体达标。再把错题本清一遍，重点看“过程”领域里变更控制与挣值计算题的解析。'
                  : '先回到错题本逐题精读解析，再按领域弱项做章节练习；优先补正确率最低的领域。')
     + '</div></div>';
  h += '<button class="btn" id="btnReview" style="margin-top:4px">逐题看解析</button>';
  screen.innerHTML = h;
  document.querySelectorAll('.bottombar').forEach(function(b){ b.remove(); });
  $('#btnHome').onclick = function(){ go('home'); };
  $('#btnReview').onclick = function(){
    Q = {mode:'review', ids:Q.ids, i:0, ans:Q.ans, feedback:true, title:'解析'};
    renderReview();
  };
}
function renderReview(){
  inQuiz(true);
  var q = byId[Q.ids[Q.i]], total = Q.ids.length, idx = Q.i;
  var a = Q.ans[idx], ok = isRight(q, a);
  var chosenIn = function(i){ return isMulti(q) ? (Array.isArray(a) && a.indexOf(i) > -1) : a === i; };
  var rightIn = function(i){ return isMulti(q) ? q.a.indexOf(i) > -1 : i === q.a; };
  header('逐题解析', (idx+1)+' / '+total, '<button class="btn sm ghost" id="btnQuit">退出</button>');
  var h = '<div class="quizbar"><div class="progress"><i style="width:'+Math.round((idx+1)/total*100)+'%"></i></div>'+langBtn(q)+'</div>';
  h += '<div class="chips" style="margin-bottom:12px"><span class="chip acc">'+DM[q.d].n+'</span>'
     + (q.dm && q.dm!==q.d && DM[q.dm] ? '<span class="chip mxdm">'+DM[q.dm].n+' · 归类</span>' : '')
     + '<span class="chip">'+q.t+'</span><span class="chip">'+q.ap+'</span>'
     + '<span class="chip '+(ok?'ok':'bad')+'">'+(!isAns(a)?'未作答':(ok?'正确':'错误'))+'</span></div>';
  h += '<div class="qtext">'+fullStem(q)+'</div>';
  q.o.forEach(function(o,i){
    var cls='opt'; if(rightIn(i)) cls+=' ok'; else if(chosenIn(i)) cls+=' bad'; else cls+=' dim2';
    h += '<div class="'+cls+'"><div class="k">'+LET[i]+'</div><div class="grow">'+fullOpt(q,i)+'</div></div>';
  });
  h += '<div class="explain"><div class="hd '+(ok?'good':'wrong')+'">'+(ok?'✓ 你答对了':'✕ 正确答案 '+ansLabel(q))+'</div>'+fullExp(q)+'</div>';
  screen.innerHTML = h;
  $('#btnQuit').onclick = function(){ go('home'); };
  var rlb = $('#btnLang'); if(rlb) rlb.onclick = function(){ cycleLang(); renderReview(); };
  var bar = document.createElement('div'); bar.className='bottombar';
  bar.innerHTML = '<button class="btn ghost" id="btnPrev"'+(idx===0?' disabled':'')+'>上一题</button>'
                + '<button class="btn" id="btnNext">'+(idx===total-1?'完成':'下一题')+'</button>';
  document.getElementById('app').appendChild(bar);
  var old = document.querySelectorAll('.bottombar'); if(old.length>1) old[0].remove();
  $('#btnPrev').onclick = function(){ if(Q.i>0){ flushQuestion(); Q.i--; renderReview(); } };
  $('#btnNext').onclick = function(){ if(idx===total-1) go('home'); else { Q.i++; renderReview(); } };
}
function finishPractice(){
  var wrongs = Q.ids.filter(function(id,i){ return isAns(Q.ans[i]) && !isRight(byId[id], Q.ans[i]); });
  var rightN = Q.ids.length - (Q.ids.length - Object.keys(Q.ans).length) - wrongs.length;
  var total = Object.keys(Q.ans).length;
  flushSession();
  S.practice = null; save();
  inQuiz(true); setNav(null);
  header('本轮完成','', '<button class="btn sm ghost" id="btnHome">返回首页</button>');
  var p = total? Math.round(rightN/total*100):0;
  var h = '<div class="card" style="text-align:center;padding:26px 16px">'
        + '<div style="font-size:46px;font-weight:800;letter-spacing:-1px">'+rightN+'<span style="font-size:20px;color:var(--txt2)"> / '+total+'</span></div>'
        + '<div class="small muted" style="margin-top:6px">本轮正确率 '+p+'%</div></div>';
  if(wrongs.length){
    h += '<div class="card"><div class="b" style="margin-bottom:8px">本轮错题 '+wrongs.length+' 道，已进入错题本</div>'
       + wrongs.map(function(id){ return '<div class="small muted" style="padding:6px 0;border-bottom:1px solid var(--line)">'+esc(zhStem(byId[id])).slice(0,46)+'…</div>'; }).join('')
       + '</div>';
    h += '<button class="btn" id="btnRedo" style="margin-bottom:10px">立即重做错题</button>';
  }
  h += '<button class="btn ghost" id="btnAgain">再练一轮</button>';
  screen.innerHTML = h;
  maybeCelebrate(260);                                   // 本轮结束若刚好达标也庆祝
  document.querySelectorAll('.bottombar').forEach(function(b){ b.remove(); });
  $('#btnHome').onclick = function(){ go('home'); };
  if($('#btnRedo')) $('#btnRedo').onclick = function(){
    Q = {mode:'practice', ids:wrongs, i:0, ans:{}, feedback:true, title:'错题重做'}; renderQuiz();
  };
  $('#btnAgain').onclick = function(){ startPractice('ALL'); };
}

/* 首页「继续上次练习」：从存档恢复未完成的练习/错题重做。
   坏存档会自愈——题库里没有的题跳过、题号越界或落在已答过的题上自动跳到下一道没答的题，
   全部答完或全部失效时给提示并清掉旧会话，不再出现「点了没反应」。 */
function resumePractice(){
  var sp = S.practice;
  if(!(sp && sp.ids && sp.ids.length)){ toast('没有未完成的练习，挑个领域开始吧'); go('practice'); return; }
  var keep = [], map = {};
  sp.ids.forEach(function(id, j){ if(byId[id]){ map[j] = keep.length; keep.push(id); } });
  if(!keep.length){ S.practice = null; save(); toast('上次那批题已经不在题库里了'); go('home'); return; }
  var oldAns = sp.ans || {}, oldSub = sp.sub || {}, ans = {}, sub = {};
  Object.keys(oldAns).forEach(function(k){ var j = +k; if(map[j] !== undefined) ans[map[j]] = oldAns[k]; });
  Object.keys(oldSub).forEach(function(k){ var j = +k; if(map[j] !== undefined) sub[map[j]] = oldSub[k]; });
  var done = function(j){ return ans[j] !== undefined || sub[j] !== undefined; };
  var left = 0;
  keep.forEach(function(id, j){ if(!done(j)) left++; });
  if(!left){ S.practice = null; save(); toast('上次的练习已经全部答完了'); go('home'); return; }
  var i = parseInt(sp.i, 10); if(isNaN(i) || i < 0 || i >= keep.length) i = 0;
  if(done(i)){                                        // 记录的题号落在已答过的题上：顺序找最近一道没答的
    for(var k = 1; k <= keep.length; k++){
      var j2 = (i + k) % keep.length;
      if(!done(j2)){ i = j2; break; }
    }
  }
  flushSession(); stopTick(); clearAutoNext();
  document.querySelectorAll('.bottombar').forEach(function(b){ b.remove(); });
  document.querySelectorAll('.sheet-wrap').forEach(function(b){ b.remove(); });
  Q = {mode:'practice', ids:keep, i:i, ans:ans, sub:sub, feedback:true, redo:!!sp.redo,
       title:(sp.title || '练习'), ms:(sp.ms || 0), qdone:{}, qi:0, t0:0};
  renderQuiz();
}

/* 首页「错题重做」直达做题：一点就开刷，不再先落到错题列表里让用户再点一次 */
function redoWrong(ids){
  var list = (ids && ids.length ? ids.slice()
    : BANK.filter(function(q){ return S.rec[q.id] && !S.rec[q.id].c; }).map(function(q){ return q.id; })
  ).filter(function(id){ return !!byId[id]; });                // 题库里已经没有的题直接跳过，避免进到空题页
  if(!list.length){ toast('当前没有待攻克的错题，先去练几道'); go('wrong'); return; }
  flushSession(); stopTick(); clearAutoNext();                  // 若从别的页跳来，先把旧会话结算掉
  document.querySelectorAll('.bottombar').forEach(function(b){ b.remove(); });
  document.querySelectorAll('.sheet-wrap').forEach(function(b){ b.remove(); });
  Q = {mode:'practice', ids:list, i:0, ans:{}, feedback:true, redo:true, title:'错题重做'};
  renderQuiz();
}

/* ---------- 错题 / 收藏 ---------- */
var wrongTab = 'wrong';
function viewWrong(){
  cur='wrong'; inQuiz(false); setNav('wrong');
  header('错题本','', '');
  var wrongIds = BANK.filter(function(q){ return S.rec[q.id] && !S.rec[q.id].c; }).map(function(q){ return q.id; });
  var ids = wrongTab==='wrong'? wrongIds : S.fav.slice();
  var h = '<div class="seg" style="margin-bottom:14px">'
        + '<button class="'+(wrongTab==='wrong'?'on':'')+'" data-tab2="wrong">错题 ('+wrongIds.length+')</button>'
        + '<button class="'+(wrongTab==='fav'?'on':'')+'" data-tab2="fav">收藏 ('+S.fav.length+')</button></div>';
  if(!ids.length){
    h += '<div class="empty"><div class="em">✓</div><div>'+ (wrongTab==='wrong'?'没有待攻克的错题':'还没有收藏题目') +'</div>'
       + '<div class="xs dim" style="margin-top:8px">'+(wrongTab==='wrong'?'练习中答错的题会自动出现在这里':'做题时点右上角 ☆ 即可收藏')+'</div></div>';
  }else{
    h += '<div class="card pad0">';
    ids.forEach(function(id){
      var q = byId[id]; if(!q) return;
      h += '<div class="item" data-open="'+id+'"><div class="grow"><div class="q">'+esc(zhStem(q))+'</div>'
         + '<div class="xs dim" style="margin-top:5px">'+DM[q.d].n+(q.dm && q.dm!==q.d && DM[q.dm] ? ' · '+DM[q.dm].n+' 归类' : '')+' · '+q.t+'</div></div>'
         + '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></div>';
    });
    h += '</div>';
    h += '<button class="btn" id="btnRedoAll" style="margin-top:6px">'+(wrongTab==='wrong'?'开始重做':'顺序复习')+'</button>';
  }
  screen.innerHTML = h;
  screen.querySelectorAll('[data-tab2]').forEach(function(b){ b.onclick = function(){ wrongTab = b.getAttribute('data-tab2'); viewWrong(); }; });
  screen.querySelectorAll('[data-open]').forEach(function(el){
    el.onclick = function(){
      var id = el.getAttribute('data-open');
      Q = {mode:'practice', ids:[id], i:0, ans:{}, feedback:true, title:'单题'}; renderQuiz();
    };
  });
  if($('#btnRedoAll')) $('#btnRedoAll').onclick = function(){
    if(wrongTab === 'wrong'){ redoWrong(ids); return; }        // 错题：与首页入口同一套直达逻辑
    Q = {mode:'practice', ids:ids.slice(), i:0, ans:{}, feedback:true, title:'收藏复习'};
    renderQuiz();
  };
}

/* ---------- 我的 ---------- */
/* ---------- 更新日志 ---------- */
function viewLog(){
  cur='log'; inQuiz(false); setNav('me');
  header('更新日志', 'v1.0 → v'+APP_VER+' · 共 '+VERSIONS.length+' 个版本', '<button class="btn sm ghost" id="btnLogBack">返回</button>');
  var h = '<div class="card"><div class="small muted">这里记录每个版本改了什么、题库加到多少题。App 每次升版，都会在最前面加一条新记录。</div></div>';
  VERSIONS.forEach(function(o, i){
    h += '<div class="card">'
       + '<div class="row between" style="align-items:baseline">'
       + '<div class="b" style="font-size:15px">v'+o.v+(i===0?'<span class="xcur">当前</span>':'')+'</div>'
       + '<div class="xs dim">'+esc(o.d)+'</div></div>'
       + (o.t ? '<div class="vtag">'+esc(o.t)+'</div>' : '')
       + '<ul class="loglist">';
    o.n.forEach(function(s){ h += '<li>'+esc(s)+'</li>'; });
    h += '</ul></div>';
  });
  screen.innerHTML = h;
  $('#btnLogBack').onclick = function(){ go('me'); };
  try{ window.scrollTo(0,0); }catch(e){}
}

/* ---------- 关于我们 ---------- */
var QQ_GROUP = '887575218';
var QQ_AUTHOR = '东东';
var GITHUB_URL = 'https://github.com/a774570121-bot/PMP-practice';

// 复制到剪贴板：原生桥 → Clipboard API → execCommand，逐级兜底
function legacyCopy(s){
  try{
    var ta = document.createElement('textarea');
    ta.value = s;
    ta.setAttribute('readonly','');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0';
    ta.style.width = '1px'; ta.style.height = '1px';
    ta.style.padding = '0'; ta.style.border = 'none';
    ta.style.opacity = '0'; ta.style.zIndex = '-1';
    document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, s.length);
    var ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return !!ok;
  }catch(e){ return false; }
}
function copyText(s, okMsg, failMsg){
  var done = function(){ toast(okMsg); };
  var fail = function(){ toast(failMsg); };
  try{
    if(window.AppBridge && typeof window.AppBridge.copy === 'function'){
      if(window.AppBridge.copy(s)){ done(); return; }
    }
  }catch(e){}
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(s).then(done).catch(function(){ legacyCopy(s) ? done() : fail(); });
    return;
  }
  legacyCopy(s) ? done() : fail();
}
function copyQQGroup(){
  copyText(QQ_GROUP, 'QQ 群号已复制：' + QQ_GROUP, '复制失败，请长按号码手动选择');
}
function copyGithubUrl(){
  copyText(GITHUB_URL, 'GitHub 地址已复制：' + GITHUB_URL, '复制失败，请长按地址手动选择');
}
// 打开外部链接：优先交给系统浏览器（原生桥），否则退回 window.open
function openExternal(url){
  try{
    if(window.AppBridge && typeof window.AppBridge.open === 'function'){
      if(window.AppBridge.open(url)) return true;
    }
  }catch(e){}
  try{
    var w = window.open(url, '_blank');
    if(w) return true;
  }catch(e){}
  return false;
}

function viewAbout(){
  cur='about'; inQuiz(false); setNav('me');
  header('关于我们', '作者与联系方式', '<button class="btn sm ghost" id="btnAboutBack">返回</button>');
  var h = '<div class="card"><div class="row between">'
        + '<div><div class="b" style="font-size:16px">PMP 刷题</div>'
        + '<div class="xs dim" style="margin-top:3px">离线可用的 PMP 备考刷题工具 · 数据只存本机</div></div>'
        + '<div style="text-align:right"><div style="font-size:20px;font-weight:800;color:var(--acc)">v'+APP_VER+'</div>'
        + '<div class="xs dim">当前版本</div></div></div>'
        + '<div style="margin-top:14px">'
        + kv('项目部作者', QQ_AUTHOR)
        + kv('题库总量', BANK.length + ' 题')
        + kv('版本号', 'v' + APP_VER + '（每次升级自动更新）')
        + '</div></div>';

  h += '<div class="sec-title"><span>联系我们</span></div>'
     + '<div class="card pad0">'
     + '<div class="item" id="rowQQ">'
     + '<div class="grow"><div class="b" style="font-size:14px">QQ 群号</div>'
     + '<div class="xs dim">点一下整行复制，复制成功会弹提示</div></div>'
     + '<div class="row" style="gap:8px;align-items:center">'
     + '<span class="b" style="font-size:17px;letter-spacing:1px;color:var(--acc)">' + QQ_GROUP + '</span>'
     + '<span class="btn sm ghost" style="pointer-events:none">复制</span></div>'
     + '</div></div>';

  h += '<div class="sec-title"><span>开源地址</span></div>'
     + '<div class="card pad0">'
     + '<div class="item" id="rowGH">'
     + '<div class="grow"><div class="b" style="font-size:14px">GitHub 项目地址</div>'
     + '<div class="xs dim">点整行用浏览器打开仓库，点右侧「复制」只复制地址</div>'
     + '<div class="small" style="margin-top:5px;color:var(--acc);word-break:break-all;line-height:1.45">' + GITHUB_URL + '</div></div>'
     + '<div class="row" style="gap:8px;align-items:center">'
     + '<span class="btn sm ghost" id="btnGHCopy">复制</span></div>'
     + '</div></div>';

  h += '<div class="card"><div class="small muted">题库纠错、解析补充、新题建议都欢迎进群提。'
     + '版本变化可以回「我的 → 更新日志」查看，每条都写明了改了什么。</div></div>';
  h += '<div class="xs dim" style="text-align:center;margin:16px 0 4px">PMP 刷题 v'+APP_VER+' · 项目部作者 '+QQ_AUTHOR+'</div>';
  screen.innerHTML = h;

  $('#btnAboutBack').onclick = function(){ go('me'); };
  $('#rowQQ').onclick = function(){ copyQQGroup(); };
  $('#rowGH').onclick = function(){ openExternal(GITHUB_URL); };
  $('#btnGHCopy').onclick = function(e){
    if(e && e.stopPropagation) e.stopPropagation();
    copyGithubUrl();
  };
  try{ window.scrollTo(0,0); }catch(e){}
}

function viewMe(){
  cur='me'; inQuiz(false); setNav('me');
  header('我的','', '');
  var st = stats(), ds = domainStats();
  var h = '<div class="card"><div class="row between"><div><div class="b" style="font-size:15px">学习档案</div>'
        + '<div class="xs dim" style="margin-top:3px">数据保存在本机，卸载即清空</div></div>'
        + '<div style="text-align:right"><div style="font-size:24px;font-weight:800">'+st.acc+'%</div><div class="xs dim">正确率</div></div></div>'
        + '<div style="margin-top:14px">'
        + kv('累计答题', st.answered+' / '+BANK.length+' 题')
        + kv('答对 / 答错', st.right+' / '+st.wrong)
        + kv('收藏题目', S.fav.length+' 题')
        + kv('连续打卡', streak()+' 天')
        + kv('累计学时', durText())
        + kv('平均每题用时', avgQText())
        + '</div></div>';

  // 最近7天
  h += '<div class="sec-title"><span>最近 7 天</span></div><div class="card"><div class="row" style="align-items:flex-end;gap:8px;height:96px">';
  var days = [], max = 1;
  for(var i=6;i>=0;i--){
    var d = new Date(); d.setDate(d.getDate()-i);
    var p = function(x){ return x<10?'0'+x:''+x; };
    var key = d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    var n = (S.days[key]&&S.days[key].n)||0; if(n>max) max=n;
    days.push({k:key, n:n, lab:(d.getMonth()+1)+'/'+d.getDate()});
  }
  days.forEach(function(o){
    var hgt = Math.max(4, Math.round(o.n/max*76));
    h += '<div class="grow" style="text-align:center"><div class="xs dim" style="margin-bottom:4px">'+(o.n||'')+'</div>'
       + '<div style="height:'+hgt+'px;border-radius:6px;background:linear-gradient(180deg,var(--acc),var(--acc2))"></div>'
       + '<div class="xs dim" style="margin-top:6px">'+o.lab+'</div></div>';
  });
  h += '</div></div>';

  h += '<div class="sec-title"><span>设置</span></div><div class="card pad0">'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">题目语言</div><div class="xs dim">已译 '+zhStat().tr+' / '+zhStat().en+' 道英文题</div></div>'
     + '<button class="btn sm '+(langMode()==='zh'?'':'ghost')+'" id="btnLangSet">'+langLabel()+'</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">答题音效</div><div class="xs dim">答对/答错的提示音与动画，共 '+PACKS.length+' 套可选：5 套视频提取的真实录音 + 6 套合成音</div></div>'
     + '<button class="btn sm '+(soundOn()?'':'ghost')+'" id="btnSound">'+(soundOn()?'已开启':'已关闭')+'</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">音效音量</div><div class="xs dim">当前「'+volLabel()+'」· 点按试听</div></div>'
     + '<button class="btn sm '+(soundVol()>=1.7?'':'ghost')+'" id="btnVol">'+volLabel()+'</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">音效随机</div><div class="xs dim">每题从 '+PACKS.length+' 套里随机一套；答对只用「对」段，答错只用「错」段，不会串</div></div>'
     + '<button class="btn sm '+(sfxRandomOn()?'':'ghost')+'" id="btnRnd">'+(sfxRandomOn()?'已开启':'已关闭')+'</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">音效风格</div><div class="xs dim">'+(sfxRandomOn()?'随机播放中 · 点按可指定固定风格':'第 '+(sfxPack()+1)+' / '+PACKS.length+' 套 ·「'+packName()+'」· 点按循环切换')+'</div></div>'
     + '<button class="btn sm" id="btnPack">'+packName()+'</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">试听</div><div class="xs dim">当前风格「'+packName()+'」的两种提示音</div></div>'
     + '<div class="row" style="gap:8px"><button class="btn sm ghost" id="btnPreviewOk">答对</button><button class="btn sm ghost" id="btnPreviewBad">答错</button></div></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">目标达成庆祝</div><div class="xs dim">达标时 3.5 秒胜利号角 + 全屏撒花（3.6 秒）</div></div>'
     + '<button class="btn sm ghost" id="btnCeleb">预演</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">主题配色</div><div class="xs dim">'+THEMES.length+' 套 · '+themeGroups()+' · 点按选择</div></div>'
     + '<button class="btn sm '+(theme()==='dark'?'ghost':'')+'" id="btnTheme">'+themeLabel()+'</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">打卡提醒</div><div class="xs dim" id="remDesc">'+remDesc()+'</div></div>'
     + '<div class="row" style="gap:8px"><button class="btn sm ghost" id="btnRemTest">试一条</button>'
     + '<button class="btn sm '+(remOn()?'':'ghost')+'" id="btnRem">'+remLabel()+'</button></div></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">正文字号</div><div class="xs dim">当前 '+S.cfg.fs+'px</div></div>'
     + '<div class="row" style="gap:8px"><button class="btn sm ghost" id="fsDown">A-</button><button class="btn sm ghost" id="fsUp">A+</button></div></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">每日目标</div><div class="xs dim">当前 '+S.cfg.goal+' 题</div></div>'
     + '<div class="row" style="gap:8px"><button class="btn sm ghost" id="goalDown">-10</button><button class="btn sm ghost" id="goalUp">+10</button></div></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">答对后跳题</div>'
     + '<div class="xs dim">答对后 '+autoSec()+' 秒自动进入下一题，点任意处可取消（答错不跳）</div></div>'
     + '<div class="row" style="gap:6px">'
     + '<button class="btn sm '+(autoSec()===1?'':'ghost')+'" data-sec="1">1秒</button>'
     + '<button class="btn sm '+(autoSec()===2?'':'ghost')+'" data-sec="2">2秒</button>'
     + '<button class="btn sm '+(autoSec()===3?'':'ghost')+'" data-sec="3">3秒</button>'
     + '</div></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">关于我们</div><div class="xs dim">作者、QQ 群号、GitHub 地址、当前版本 v'+APP_VER+'</div></div>'
     + '<button class="btn sm ghost" id="btnAbout">查看</button></div>'
     + '<div class="item"><div class="grow"><div class="b" style="font-size:14px">更新日志</div><div class="xs dim">v1.0 → v'+APP_VER+' 全部版本变化 · 每次更新都会记录</div></div>'
     + '<button class="btn sm ghost" id="btnLog">查看</button></div>'
     + '</div>';

  h += '<div class="card"><div class="small muted">共 '+BANK.length+' 题。中文题按 PMI《PMP 考试内容大纲》2026 年 7 月版编排：人员 33%、过程 41%、业务环境 26%，约 40% 预测型 / 60% 敏捷与混合情景，为依据公开模拟题与官方考纲改写的情景题。'
     + '英文原题为抓取自公开免费模拟题（sikhanaseekho.com / sagnik / preppass.com，2026 版）的原文，保留原解析。其中 '+zhStat().tr+' 道已配中文精译，覆盖 EN / SG / PP 三个系列并按英文题号顺序逐批补全，可在题页右上角切换「中文 / 中英对照 / 英文原文」；「更新日志」里能看到每次升版译到哪一批。'
     + '两者均非 PMI 官方真题，仅供自测练习。</div></div>';

  h += '<button class="btn danger" id="btnReset" style="margin-top:4px">清空全部学习数据</button>';
  h += '<div class="xs dim" style="text-align:center;margin:16px 0 4px">PMP 刷题 v'+APP_VER+' · 离线可用</div>';
  screen.innerHTML = h;

  $('#btnTheme').onclick = function(){ themeSheet(); };
  $('#btnRem').onclick = function(){ toggleReminder(); };
  $('#btnRemTest').onclick = function(){ previewReminder(); };
  $('#fsUp').onclick = function(){ S.cfg.fs = Math.min(20, S.cfg.fs+1); applyCfg(); save(); viewMe(); };
  $('#fsDown').onclick = function(){ S.cfg.fs = Math.max(14, S.cfg.fs-1); applyCfg(); save(); viewMe(); };
  $('#goalUp').onclick = function(){ S.cfg.goal = Math.min(100, S.cfg.goal+10); save(); viewMe(); };
  $('#goalDown').onclick = function(){ S.cfg.goal = Math.max(10, S.cfg.goal-10); save(); viewMe(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-sec]'), function(b){
    b.onclick = function(){
      var n = parseInt(b.getAttribute('data-sec'), 10);
      if(n === autoSec()){ toast('已经是 ' + n + ' 秒'); return; }
      setAutoSec(n);
      toast('答对后 ' + n + ' 秒自动跳题');
      viewMe();
    };
  });
  $('#btnLangSet').onclick = function(){ cycleLang(); viewMe(); };
  $('#btnSound').onclick = function(){ S.cfg.sound = soundOn()?0:1; save(); if(soundOn()) sfx('ok'); viewMe(); };
  $('#btnVol').onclick = function(){ cycleVol(); save(); if(soundOn()) sfx('ok'); viewMe(); };
  $('#btnPack').onclick = function(){
    var wasRnd = sfxRandomOn();
    cyclePack();
    if(wasRnd) toast('已退出随机，改为固定风格');
    if(soundOn()) sfx('ok');
    viewMe();
  };
  $('#btnRnd').onclick = function(){ toggleRandomSfx(); if(soundOn()) sfx('ok'); viewMe(); };
  $('#btnPreviewOk').onclick = function(){ if(!soundOn()){ toast('音效已关闭，先开启'); return; } sfx('ok'); };  $('#btnPreviewBad').onclick = function(){ if(!soundOn()){ toast('音效已关闭，先开启'); return; } sfx('bad'); };
  $('#btnCeleb').onclick = function(){
    if(soundOn()) fanfare();
    confetti(3600); celebrateText();
  };
  $('#btnLog').onclick = function(){ go('log'); };
  $('#btnAbout').onclick = function(){ go('about'); };
  $('#btnReset').onclick = function(){
    if(confirm('将清空做题记录、错题、收藏与设置，确定？')){
      localStorage.removeItem(KEY); S = load(); applyCfg(); toast('已清空'); go('home');
    }
  };
}
function kv(k,v){ return '<div class="kv"><span class="muted">'+k+'</span><span class="b">'+v+'</span></div>'; }

/* ---------- 路由 ---------- */
function go(tab){
  flushSession();                          // 离开答题会话先结算学时，再换页
  stopTick();
  clearAutoNext();
  document.querySelectorAll('.bottombar').forEach(function(b){ b.remove(); });
  document.querySelectorAll('.sheet-wrap').forEach(function(b){ b.remove(); });
  if(tab==='home') viewHome();
  else if(tab==='practice') viewPractice();
  else if(tab==='exam') viewExam();
  else if(tab==='wrong') viewWrong();
  else if(tab==='me') viewMe();
  else if(tab==='about') viewAbout();
  else if(tab==='log') viewLog();
}
/* ---------- 主题 ---------- */
var THEMES = [
  {k:'dark',    n:'深色',     meta:'#0B1120', p:['#0B1120','#151F35','#5B8DFF'], g:'基础'},
  {k:'light',   n:'浅色',     meta:'#F4F6FB', p:['#F4F6FB','#FFFFFF','#2F6BFF'], g:'基础'},
  {k:'pink',    n:'粉色',     meta:'#FFF2F7', p:['#FFF2F7','#FFFFFF','#FF5C8A'], g:'基础'},
  {k:'navy',    n:'典雅深蓝', meta:'#0A111E', p:['#0A111E','#142134','#C8A45C'], g:'商务'},
  {k:'graphite',n:'石墨灰',   meta:'#141518', p:['#141518','#202329','#B7C1D0'], g:'商务'},
  {k:'emerald', n:'墨绿',     meta:'#0A1A16', p:['#0A1A16','#142D26','#CBB173'], g:'商务'},
  {k:'wine',    n:'勃艮第',   meta:'#170D12', p:['#170D12','#2A1822','#C9A24E'], g:'商务'},
  {k:'ivory',   n:'象牙白',   meta:'#F7F3EB', p:['#F7F3EB','#FFFFFF','#9A7434'], g:'商务'},
  {k:'cream',   n:'奶油玻璃', meta:'#EEF1F4', p:['#EEF1F4','#FFFFFF','#B6DC3F'], g:'运营'},
  {k:'rabbit',  n:'冷兔新年', meta:'#DCEBF8', p:['#DCEBF8','#FFFFFF','#E8552F'], g:'节庆'}
];
function themeGroups(){
  var m = {}, order = [];
  THEMES.forEach(function(t){ if(m[t.g] === undefined){ m[t.g] = 0; order.push(t.g); } m[t.g]++; });
  return order.map(function(k){ return k + ' ' + m[k]; }).join(' + ');
}
function themeKeys(){ return THEMES.map(function(t){ return t.k; }); }
function theme(){
  var t = S.cfg.theme;
  for(var i=0;i<THEMES.length;i++){ if(THEMES[i].k === t) return THEMES[i].k; }
  return S.cfg.dark === 0 ? 'light' : 'dark';   // 兼容旧设置
}
function themeLabel(){
  for(var i=0;i<THEMES.length;i++){ if(THEMES[i].k === theme()) return THEMES[i].n; }
  return '深色';
}
function setTheme(k){
  S.cfg.theme = k; save(); applyCfg();
}
function cycleTheme(){
  var keys = themeKeys(), t = theme();
  S.cfg.theme = keys[(keys.indexOf(t)+1) % keys.length];
  save();
}
function applyCfg(){
  var t = theme();
  themeKeys().forEach(function(k){ document.body.classList.toggle(k, t === k); });
  document.documentElement.style.setProperty('--fs', (S.cfg.fs||16)+'px');
  var m = document.querySelector('meta[name=theme-color]');
  if(m){
    var meta = '#0B1120';
    for(var i=0;i<THEMES.length;i++){ if(THEMES[i].k === t) meta = THEMES[i].meta; }
    m.setAttribute('content', meta);
  }
}
function themeSheet(){
  var wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  var cur = theme();
  var h = '<div class="sheet"><div class="row between" style="margin-bottom:14px">'
        + '<div class="b">主题配色</div><div class="small muted">'+THEMES.length+' 套 · 点按即切换</div></div>'
        + '<div class="theme-grid">';
  THEMES.forEach(function(x){
    h += '<button class="tsw'+(x.k===cur?' on':'')+'" data-th="'+x.k+'">'
       + '<span class="tprev" style="background:'+x.p[0]+'">'
       +   '<em style="background:'+x.p[1]+'"></em>'
       +   '<u></u>'
       +   '<i class="a" style="background:'+x.p[2]+'"></i>'
       +   '<i class="b" style="background:'+x.p[2]+'"></i>'
       + '</span>'
       + '<span class="tnm">'+x.n+'</span></button>';
  });
  h += '</div><div class="xs dim" style="text-align:center;margin-top:14px;line-height:1.7">'
     + '商务系列：典雅深蓝 · 石墨灰 · 墨绿 · 勃艮第（深色）／象牙白（浅色）<br>金、银、铜做点缀，正文用低饱和底色，长时间刷题不刺眼<br>'
     + '运营系列：奶油玻璃（浅色）—— 后台看板风：乳白细边框白卡 + 黑色胶囊按钮 + 荧光黄绿点缀 + 绿橙柔和渐变<br>'
     + '节庆系列：冷兔新年（浅色）—— 晴空蓝底 + 雪地白边 + 桃粉花瓣 + 灯笼橘红 + 金元宝 + 粉紫气泡 + 橙砖底栏</div>'
     + '<button class="btn ghost" id="btnThClose" style="margin-top:12px">关闭</button></div>';
  wrap.innerHTML = h;
  document.body.appendChild(wrap);
  wrap.querySelector('#btnThClose').onclick = function(){ wrap.remove(); };
  wrap.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-th]') : null;
    if(!b) return;
    var k = b.getAttribute('data-th');
    setTheme(k);
    if(soundOn()) sfx('ok');
    wrap.remove();
    toast('主题已切换：'+themeLabel());
    viewMe();
  });
}

/* ---------- 打卡提醒（安卓系统通知） ---------- */
function remBridge(){ return (window.AppBridge && window.AppBridge.state) ? window.AppBridge : null; }
function remState(){
  var b = remBridge(); if(!b) return null;
  try{ return JSON.parse(b.state()); }catch(e){ return null; }
}
function remTimesLabel(rs){
  return (rs && rs.times) ? rs.times.replace(/,/g,' / ') : '12:25 / 18:25 / 22:25';
}
function remOn(){ var rs = remState(); return rs ? !!rs.enabled : false; }
function remLabel(){ var rs = remState(); if(!rs) return '仅 App'; return rs.enabled ? '已开启' : '已关闭'; }
function remDesc(){
  var rs = remState();
  if(!rs) return '提醒由 App 自己弹系统通知，网页预览里看不到；装到手机上即可用';
  var base = '每天 '+remTimesLabel(rs)+' · 当天没答题才提醒，最多 3 次';
  if(!rs.enabled) return base + ' · 当前已关闭';
  if(rs.doneToday) return base + ' · 今天已打卡，不再打扰';
  if(!rs.canNotify) return base + ' · 系统通知权限没开，去手机设置里允许「PMP 刷题」通知';
  return base;
}
function toggleReminder(){
  var b = remBridge();
  if(!b){ toast('系统通知只在安卓 App 里生效'); return; }
  try{ if(b.setEnabled) b.setEnabled(!remOn()); }catch(e){}
  setTimeout(function(){ viewMe(); }, 300);
}
function previewReminder(){
  var b = remBridge();
  if(!b){ toast('系统通知只在安卓 App 里生效'); return; }
  try{ if(b.preview) b.preview(2); }catch(e){}
  toast('约 1 秒后弹一条示例通知');
}
window.refreshReminderRow = function(){
  var d = document.getElementById('remDesc'); if(d) d.textContent = remDesc();
  var t = document.getElementById('btnRem'); if(t) t.textContent = remLabel();
};

document.querySelectorAll('#tabbar a').forEach(function(a){
  a.onclick = function(e){ e.preventDefault(); go(a.getAttribute('data-tab')); };
});
document.addEventListener('click', function(e){
  var act = e.target.closest('[data-act]');
  if(act){
    var a = act.getAttribute('data-act');
    if(a === 'redoWrong'){ e.preventDefault(); redoWrong(); return; }
    if(a === 'resume'){ e.preventDefault(); resumePractice(); return; }
  }
  var el = e.target.closest('[data-go]');
  if(el){ go(el.getAttribute('data-go')); }
});
// 切到后台就停表：挂机的时间不计入学时，回来继续从原数往下走
document.addEventListener('visibilitychange', function(){
  if(document.hidden){
    flushSession();
    if(Q && Q.mode==='practice') stopTick();
  }else if(Q && Q.mode==='practice'){
    startTick();
  }
});
// 安卓返回键：交给原生处理（window.AppBridge）
window.AppBack = function(){
  if(document.querySelector('.sheet-wrap')){ document.querySelector('.sheet-wrap').remove(); return true; }
  if(Q){ flushSession(); Q = null; stopTick(); go('home'); return true; }
  if(cur==='log'){ go('me'); return true; }
  if(cur!=='home'){ go('home'); return true; }
  return false;
};
// 调试/自动化入口：按题目 id 直接开练（不影响正常使用）
window.__pmpStartIds = function(ids){ startPractice(null, ids); };
applyCfg();
preloadSfx();          // 启动即预解码「视频提取」的音效，第一次答题就有声，不用等第二次
go('home');
})();



