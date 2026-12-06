export const pageLabels = {
  home: '活动首页', experience: '认识一下', make: '制作我的生活名片', profile: '生活名片',
  intent: '登记意向', partners: '合作方', wall: '展品墙', riddles: '关系灯谜台', join: '提交参展作品', me: '我的展位',
  center: '个人中心', chat: '聊天室', analysis: '契合度',
};

export const publicSiteUrl = 'https://loveathon.tongyimoheai.top';

export const intentSurveyUrls = Object.freeze({
  visit: 'https://pcnn9fg0x1wv.feishu.cn/share/base/shrcntpCE0l3sg9uENJOn0AYyQc',
  booth: 'https://pcnn9fg0x1wv.feishu.cn/share/base/shrcnSoAtMtqQXSqaEfFpkbWrVe',
});

export const partnershipSurveyUrl = 'https://pcnn9fg0x1wv.feishu.cn/share/base/form/shrcnMvc2ZBgYUkfRyJfMbGA9Od';

export const formats = {
  room: '理想房间与饭盒',
  story: '影像与故事',
  web: '可玩网页 / 游戏',
  letter: '情书与二创',
};

export const vessels = {
  room: {
    label: '理想冬日房间',
    image: 'assets/room.webp',
    alt: '黄铜灯下的书桌、书架和一只蜷着睡觉的猫',
  },
  bento: {
    label: '深夜治愈饭盒',
    image: 'assets/bento.webp',
    alt: '木质饭盒里摆着玉子烧、三文鱼和一只小纸鹤',
  },
};

export const tracks = [
  { word: '网页', title: '心动小游戏与网页', copy: '做一个双人小游戏，帮刚认识的人找到第一句话。' },
  { word: '应用', title: '真实关系解谜工具', copy: '做一个约会企划、破冰工具，或把吵架写成能演的关卡。' },
  { word: '信物', title: '碰一碰实体信物', copy: '用电子名片、行动卡或 NFC 做一个双方都愿意打开的邀请。' },
  { word: '故事', title: '零代码 · 情书与二创', copy: '用短片、绘本或一封冬夜情书，讲一个只有你能讲的故事。' },
];

export const samples = [
  {
    id: 'sample-story', medium: 'story', title: '天台的最后一盏灯',
    quote: '那天说完晚安，我们都没有急着走。北京的风很冷，话却越聊越多。',
    detail: '可以用一段影像、一页故事书，或者一段很短的独白来展出一个瞬间。',
  },
  {
    id: 'sample-web', medium: 'web', title: '第一句话练习室',
    quote: '看见一张喜欢的生活名片，试着从一个你真想知道的问题开始。',
    detail: '在关系灯谜台试一轮开口练习。网页作品也可以从这样一个小交互开始。',
    route: '#/riddles',
  },
  {
    id: 'sample-letter', medium: 'letter', title: '写给还没见过的人',
    quote: '等天气再冷一点，我们去那家还亮着灯的小店，慢慢吃完一碗面。',
    detail: '试着写一件你想和同路人一起做的小事。具体的事更容易让人产生好奇。',
  },
];

export const riddles = [
  {
    id: 'first-signal', kind: 'real', topic: '开口', title: '想认识一个人，第一句说什么？',
    story: '展墙上有一张饭盒卡，里面插着一只纸鹤。你很想认识它的作者，又怕冒冒失失。',
    choices: [
      { text: '问问那只纸鹤的来历', signal: '从一件小事开口', note: '说出你真的留意到的细节，让对方决定想分享多少。', say: '我记住了你饭盒里的那只纸鹤。它有什么故事吗？' },
      { text: '分享一个自己的小习惯', signal: '先交出一点真实', note: '简短地分享相似的经历，给对方一个轻松接话的机会。', say: '我家也会在饭盒里塞小便签。你平时也喜欢留字条吗？' },
      { text: '留一枚回声，等到现场再聊', signal: '选一个舒服的节奏', note: '慢一点也可以。见面时先确认对方愿不愿意聊。', say: '我很喜欢你的卡片。你现在方便聊两句吗？' },
    ],
  },
  {
    id: 'long-distance-support', kind: 'real', topic: '异地相处',
    title: '异地恋里，对方生病了，你赶不过去。',
    story: '对方发消息说今天不舒服，想让你陪一会儿。你今晚赶不回去，手机就在手边。',
    choices: [
      { text: '先问现在最需要什么', signal: '先听听对方的需要', note: '先让对方说出此刻想要的陪伴，再一起决定怎么做。', say: '你现在最需要什么？我想陪你想个办法。' },
      { text: '约个时间打电话', signal: '留一段专心听的时间', note: '先问现在方不方便，如果对方想休息，就约个彼此都方便的时间。', say: '你现在方便通话吗？想先休息的话，我晚点再打给你。' },
      { text: '问问能帮忙安排什么', signal: '把关心落到一件小事', note: '问对方愿意接受哪种帮助，让对方自己决定需要什么。', say: '有没有一件事我现在能帮你处理？你可以直接告诉我。' },
    ],
  },
  {
    id: 'after-argument', kind: 'real', topic: '修复误会', title: '异地吵架后，谁来结束沉默？',
    story: '昨晚你们因为一句误会挂了电话。第二天下午，谁也没发消息。你点开对话框，又退出去了。',
    choices: [
      { text: '发条语音，说清楚自己感受到什么', signal: '把感受说清楚', note: '先说你经历了什么和你在意什么，给对方留下解释的空间。', say: '昨晚挂电话时我挺委屈。等你方便，我想听听你当时是怎么想的。' },
      { text: '约一个都缓过来的时间', signal: '暂停，也给出归期', note: '说明你需要多久，并约个双方可以接受的时间继续谈。', say: '我想先缓一缓。今晚八点如果你有空，我们打十分钟电话，好吗？' },
      { text: '用一点幽默打开话题', signal: '先让气氛松下来', note: '幽默适合已经熟悉彼此的场合。说完玩笑，把刚才真正介意的事讲清楚。', say: '我先举手申请停火。昨晚的事我还放在心上，可以找时间聊聊吗？' },
    ],
  },
  {
    id: 'winter-invite', kind: 'real', topic: '表达好感', title: '你想再见一面，对方还没想好。',
    story: '散场时聊得很舒服。你想约周末见面，对方说这周挺忙，过几天再看看。',
    choices: [
      { text: '给出一个轻量的邀请', signal: '邀请要留出选择', note: '说出一件具体的小事，也让对方容易调整或婉拒。', say: '我周天下午会去喝咖啡。想来的话告诉我，哪天方便也可以。' },
      { text: '先说今天很开心', signal: '诚实表达今天的感受', note: '把喜欢停留在你自己能确定的感受里，给彼此一点时间。', say: '今天和你聊天我很开心。等你有空，可以再约。' },
    ],
  },
  {
    id: 'orbit-offline', kind: 'cosmic', topic: '等待回复', title: '双人星轨另一端突然掉线。',
    story: '你们约好点亮两条星轨。你的星星已经亮了近一夜，另一端还是暗的。',
    choices: [
      { text: '确认情况，发一个温和的信号', signal: '把猜测留到核实之后', note: '没收到回音时先问发生了什么。一次关心和清楚的请求就够了。', say: '昨晚没等到你，我有一点担心。看到消息时跟我说一声就好。' },
      { text: '各自运行，把相聚时间调到合适的位置', signal: '协商彼此的节奏', note: '可以约定什么情况需要报平安，什么情况等各自忙完再回复。', say: '要不我们约一下什么事值得马上回？平时你忙完再找我就好。' },
    ],
  },
  {
    id: 'promise-pieces', kind: 'cosmic', topic: '重新约定', title: '约定碎成星尘，要拼回去吗？',
    story: '一次爽约让你们的约定碎在星轨缝里。地上全是亮晶晶的碎片，还有下一班飞船要赶。',
    choices: [
      { text: '捡回最在乎的那一块', signal: '先说明落空的是什么', note: '让对方知道受影响的是你的时间、期待，还是信任，再决定怎么弥补。', say: '我为了见面调整了安排。临时改计划的话，希望你能提前告诉我。' },
      { text: '一起写一个小一点的约定', signal: '把承诺写到能做到', note: '用小而明确的行动重建一点信任，留意它最后有没有发生。', say: '这周只有半小时也可以。我们定个能做到的时间，到时候一起散步。' },
    ],
  },
  {
    id: 'leaky-dome', kind: 'cosmic', topic: '相处边界', title: '双人结界开始漏风。',
    story: '每条外部消息都会穿过保护罩，你们说话时总有人被叫走。风很冷，也不知道是谁该先修。',
    choices: [
      { text: '和对方一起定下新的边界', signal: '把隐含规则说出来', note: '提出一个双方都能改变的小安排，先试一次再讨论。', say: '晚饭这半小时，我们把手机放一边试试？有急事就先说一声。' },
      { text: '先给彼此一刻钟独处，再回来', signal: '给各自留一个位置', note: '说明你要去做什么、什么时候回来。休息可以成为双方都懂的约定。', say: '我先出去走十五分钟。回来以后我想和你把刚才那句聊完。' },
    ],
  },
];
