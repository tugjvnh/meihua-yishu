/**
 * 周易六十四卦完整数据（按文王卦序 1–64）
 * upper / lower 使用先天八卦数：1乾 2兑 3离 4震 5巽 6坎 7艮 8坤
 */
export const HEXAGRAMS = [
  { id: 1, upper: 1, lower: 1, name: '乾为天', shortName: '乾', guaCi: '元，亨，利，贞。', xiang: '天行健，君子以自强不息。', hint: '纯阳至健，气势宏开，宜秉正进取、戒亢盈。' },
  { id: 2, upper: 8, lower: 8, name: '坤为地', shortName: '坤', guaCi: '元，亨，利牝马之贞。君子有攸往，先迷后得主。', xiang: '地势坤，君子以厚德载物。', hint: '柔顺包容，后发而稳，宜顺势承接、积厚待时。' },
  { id: 3, upper: 6, lower: 4, name: '水雷屯', shortName: '屯', guaCi: '元，亨，利，贞。勿用，有攸往，利建侯。', xiang: '云雷，屯；君子以经纶。', hint: '草创维艰，生机初萌，宜稳扎根基、广聚助力。' },
  { id: 4, upper: 7, lower: 6, name: '山水蒙', shortName: '蒙', guaCi: '亨。匪我求童蒙，童蒙求我。初筮告，再三渎，渎则不告。利贞。', xiang: '山下出泉，蒙；君子以果行育德。', hint: '初涉未明，启蒙养正，宜虚心问学、循序渐明。' },
  { id: 5, upper: 6, lower: 1, name: '水天需', shortName: '需', guaCi: '有孚，光亨，贞吉。利涉大川。', xiang: '云上于天，需；君子以饮食宴乐。', hint: '时运将至，静待云雨，宜养精蓄锐、不躁不急。' },
  { id: 6, upper: 1, lower: 6, name: '天水讼', shortName: '讼', guaCi: '有孚，窒。惕中吉。终凶。利见大人，不利涉大川。', xiang: '天与水违行，讼；君子以作事谋始。', hint: '意见相左，慎防争执，宜退让求和、谨始防微。' },
  { id: 7, upper: 8, lower: 6, name: '地水师', shortName: '师', guaCi: '贞，丈人吉，无咎。', xiang: '地中有水，师；君子以容民畜众。', hint: '统众任事，纪律为先，宜择贤领衔、师出有名。' },
  { id: 8, upper: 6, lower: 8, name: '水地比', shortName: '比', guaCi: '吉。原筮元永贞，无咎。不宁方来，后夫凶。', xiang: '地上有水，比；先王以建万国，亲诸侯。', hint: '亲比相依，和合得众，宜主动结盟、切忌迟疑。' },
  { id: 9, upper: 5, lower: 1, name: '风天小畜', shortName: '小畜', guaCi: '亨。密云不雨，自我西郊。', xiang: '风行天上，小畜；君子以懿文德。', hint: '蓄势尚微，云密未雨，宜细水长流、小步蓄积。' },
  { id: 10, upper: 1, lower: 2, name: '天泽履', shortName: '履', guaCi: '履虎尾，不咥人，亨。', xiang: '上天下泽，履；君子以辨上下，定民志。', hint: '如履薄冰，以礼行之，宜敬慎守分、化险为夷。' },
  { id: 11, upper: 8, lower: 1, name: '地天泰', shortName: '泰', guaCi: '小往大来，吉，亨。', xiang: '天地交，泰；后以财成天地之道，辅相天地之宜。', hint: '上下交感，气运通泰，宜乘时展布、防盛转衰。' },
  { id: 12, upper: 1, lower: 8, name: '天地否', shortName: '否', guaCi: '否之匪人，不利君子贞，大往小来。', xiang: '天地不交，否；君子以俭德辟难。', hint: '上下闭塞，暂失交感，宜收敛锋芒、静守待通。' },
  { id: 13, upper: 1, lower: 3, name: '天火同人', shortName: '同人', guaCi: '同人于野，亨。利涉大川，利君子贞。', xiang: '天与火，同人；君子以类族辨物。', hint: '志同道合，群策群力，宜开诚布公、广结善缘。' },
  { id: 14, upper: 3, lower: 1, name: '火天大有', shortName: '大有', guaCi: '元亨。', xiang: '火在天上，大有；君子以遏恶扬善，顺天休命。', hint: '日中天明，丰盈大成，宜谦逊守成、广施惠泽。' },
  { id: 15, upper: 8, lower: 7, name: '地山谦', shortName: '谦', guaCi: '亨，君子有终。', xiang: '地中有山，谦；君子以裒多益寡，称物平施。', hint: '内高外卑，谦受益满，六爻皆吉、宜低调笃行。' },
  { id: 16, upper: 4, lower: 8, name: '雷地豫', shortName: '豫', guaCi: '利建侯行师。', xiang: '雷出地奋，豫；先王以作乐崇德。', hint: '春雷奋起，顺时悦豫，宜乘势启动、切忌逸乐忘忧。' },
  { id: 17, upper: 2, lower: 4, name: '泽雷随', shortName: '随', guaCi: '元亨利贞，无咎。', xiang: '泽中有雷，随；君子以向晦入宴息。', hint: '顺势而从，随机应变，宜审时度势、择善而随。' },
  { id: 18, upper: 7, lower: 5, name: '山风蛊', shortName: '蛊', guaCi: '元亨，利涉大川。先甲三日，后甲三日。', xiang: '山下有风，蛊；君子以振民育德。', hint: '积弊当除，革故振新，宜果断整饬、方得新局。' },
  { id: 19, upper: 8, lower: 2, name: '地泽临', shortName: '临', guaCi: '元，亨，利，贞。至于八月有凶。', xiang: '泽上有地，临；君子以教思无穷，容保民无疆。', hint: '阳长势盛，亲临督导，宜趁盛推进、早备后患。' },
  { id: 20, upper: 5, lower: 8, name: '风地观', shortName: '观', guaCi: '盥而不荐，有孚颙若。', xiang: '风行地上，观；先王以省方，观民设教。', hint: '登高静察，观势审机，宜多看少动、明辨大局。' },
  { id: 21, upper: 3, lower: 4, name: '火雷噬嗑', shortName: '噬嗑', guaCi: '亨。利用狱。', xiang: '雷电，噬嗑；先王以明罚敕法。', hint: '中有梗阻，咬合乃通，宜直面症结、果决破障。' },
  { id: 22, upper: 7, lower: 3, name: '山火贲', shortName: '贲', guaCi: '亨。小利有攸往。', xiang: '山下有火，贲；君子以明庶政，无敢折狱。', hint: '文饰增辉，雅致有度，宜重质辅文、勿流浮华。' },
  { id: 23, upper: 7, lower: 8, name: '山地剥', shortName: '剥', guaCi: '不利有攸往。', xiang: '山附于地，剥；上以厚下安宅。', hint: '外剥内虚，势在消退，宜固本止损、静待复机。' },
  { id: 24, upper: 8, lower: 4, name: '地雷复', shortName: '复', guaCi: '亨。出入无疾，朋来无咎。反复其道，七日来复，利有攸往。', xiang: '雷在地中，复；先王以至日闭关。', hint: '一阳来复，转机初生，宜顺势重启、护养微苗。' },
  { id: 25, upper: 1, lower: 4, name: '天雷无妄', shortName: '无妄', guaCi: '元，亨，利，贞。其匪正有眚，不利有攸往。', xiang: '天下雷行，物与无妄；先王以茂对时育万物。', hint: '顺天真纯，忌起妄念，宜守正踏实、勿逐虚利。' },
  { id: 26, upper: 7, lower: 1, name: '山天大畜', shortName: '大畜', guaCi: '利贞，不家食吉，利涉大川。', xiang: '天在山中，大畜；君子以多识前言往行，以畜其德。', hint: '厚积大蓄，才德丰实，宜先蓄后发、终可大用。' },
  { id: 27, upper: 7, lower: 4, name: '山雷颐', shortName: '颐', guaCi: '贞吉。观颐，自求口实。', xiang: '山下有雷，颐；君子以慎言语，节饮食。', hint: '颐养身心，慎言节欲，宜自给自足、修身养正。' },
  { id: 28, upper: 2, lower: 5, name: '泽风大过', shortName: '大过', guaCi: '栋桡，利有攸往，亨。', xiang: '泽灭木，大过；君子以独立不惧，遁世无闷。', hint: '负重过常，栋梁承压，宜非常之举、及时减负。' },
  { id: 29, upper: 6, lower: 6, name: '坎为水', shortName: '坎', guaCi: '习坎，有孚，维心亨，行有尚。', xiang: '水洊至，习坎；君子以常德行，习教事。', hint: '重险叠波，心诚乃济，宜沉着定志、循理脱困。' },
  { id: 30, upper: 3, lower: 3, name: '离为火', shortName: '离', guaCi: '利贞，亨。畜牝牛，吉。', xiang: '明两作，离；大人以继明照于四方。', hint: '重明丽正，附丽得所，宜明理柔中、忌躁火焚身。' },
  { id: 31, upper: 2, lower: 7, name: '泽山咸', shortName: '咸', guaCi: '亨，利贞，取女吉。', xiang: '山上有泽，咸；君子以虚受人。', hint: '无心感应，灵犀相通，宜以诚相待、虚怀受纳。' },
  { id: 32, upper: 4, lower: 5, name: '雷风恒', shortName: '恒', guaCi: '亨，无咎，利贞，利有攸往。', xiang: '雷风，恒；君子以立不易方。', hint: '恒久守常，持之以恒，宜稳步深耕、贵在有常。' },
  { id: 33, upper: 1, lower: 7, name: '天山遁', shortName: '遁', guaCi: '亨，小利贞。', xiang: '天下有山，遁；君子以远小人，不恶而严。', hint: '知机退藏，明哲保身，宜审势暂避、以退为进。' },
  { id: 34, upper: 4, lower: 1, name: '雷天大壮', shortName: '大壮', guaCi: '利贞。', xiang: '雷在天上，大壮；君子以非礼弗履。', hint: '声势壮盛，刚健有余，宜守正节制、防鲁莽触藩。' },
  { id: 35, upper: 3, lower: 8, name: '火地晋', shortName: '晋', guaCi: '康侯用锡马蕃庶，昼日三接。', xiang: '明出地上，晋；君子以自昭明德。', hint: '旭日升腾，晋升明达，宜积极进取、借光扬名。' },
  { id: 36, upper: 8, lower: 3, name: '地火明夷', shortName: '明夷', guaCi: '利艰贞。', xiang: '明入地中，明夷；君子以莅众，用晦而明。', hint: '光明受损，晦暗暂蒙，宜韬光养晦、内明外柔。' },
  { id: 37, upper: 5, lower: 3, name: '风火家人', shortName: '家人', guaCi: '利女贞。', xiang: '风自火出，家人；君子以言有物而行有恒。', hint: '内和外顺，治内为先，宜修睦近亲、各安本分。' },
  { id: 38, upper: 3, lower: 2, name: '火泽睽', shortName: '睽', guaCi: '小事吉。', xiang: '上火下泽，睽；君子以同而异。', hint: '志向分歧，求同存异，宜处理小事、缓图大和。' },
  { id: 39, upper: 6, lower: 7, name: '水山蹇', shortName: '蹇', guaCi: '利西南，不利东北；利见大人，贞吉。', xiang: '山上有水，蹇；君子以反身修德。', hint: '前险后阻，行路维艰，宜止步反躬、借力贵人。' },
  { id: 40, upper: 4, lower: 6, name: '雷水解', shortName: '解', guaCi: '利西南，无所往，其来复吉。有攸往，夙吉。', xiang: '雷雨作，解；君子以赦过宥罪。', hint: '冰雪消融，困顿得解，宜速决落实、宽容释怀。' },
  { id: 41, upper: 7, lower: 2, name: '山泽损', shortName: '损', guaCi: '有孚，元吉，无咎，可贞，利有攸往。曷之用，二簋可用享。', xiang: '山下有泽，损；君子以惩忿窒欲。', hint: '先损后益，精简去冗，宜减省负担、诚心致远。' },
  { id: 42, upper: 5, lower: 4, name: '风雷益', shortName: '益', guaCi: '利有攸往，利涉大川。', xiang: '风雷，益；君子以见善则迁，有过则改。', hint: '风雷相助，增益兴旺，宜果断推进、利他亦利己。' },
  { id: 43, upper: 2, lower: 1, name: '泽天夬', shortName: '夬', guaCi: '扬于王庭，孚号，有厉，告自邑，不利即戎，利有攸往。', xiang: '泽上于天，夬；君子以施禄及下，居德则忌。', hint: '决断之时，明正祛弊，宜果敢有度、忌暴烈过激。' },
  { id: 44, upper: 1, lower: 5, name: '天风姤', shortName: '姤', guaCi: '女壮，勿用取女。', xiang: '天下有风，姤；后以施命诰四方。', hint: '不期而遇，微阴初生，宜慎察新缘、防微杜渐。' },
  { id: 45, upper: 2, lower: 8, name: '泽地萃', shortName: '萃', guaCi: '亨。王假有庙，利见大人，亨，利贞。用大牲吉，利有攸往。', xiang: '泽上于地，萃；君子以除戎器，戒不虞。', hint: '群贤荟萃，气聚势成，宜聚众成事、兼备应变。' },
  { id: 46, upper: 8, lower: 5, name: '地风升', shortName: '升', guaCi: '元亨，用见大人，勿恤，南征吉。', xiang: '地中生木，升；君子以顺德，积小以高大。', hint: '木生土中，稳步高升，宜积微成著、借势攀登。' },
  { id: 47, upper: 2, lower: 6, name: '泽水困', shortName: '困', guaCi: '亨，贞，大人吉，无咎，有言不信。', xiang: '泽无水，困；君子以致命遂志。', hint: '泽涸水枯，困顿试心，宜守志实干、少辩多行。' },
  { id: 48, upper: 6, lower: 5, name: '水风井', shortName: '井', guaCi: '改邑不改井，无丧无得，往来井井。汔至，亦未繘井，羸其瓶，凶。', xiang: '木上有水，井；君子以劳民劝相。', hint: '泉源不竭，惠泽常新，宜守本修能、慎终如始。' },
  { id: 49, upper: 2, lower: 3, name: '泽火革', shortName: '革', guaCi: '巳日乃孚，元亨利贞，悔亡。', xiang: '泽中有火，革；君子以治历明时。', hint: '水火相息，变革更新，宜顺时革新、谋定后动。' },
  { id: 50, upper: 3, lower: 5, name: '火风鼎', shortName: '鼎', guaCi: '元吉，亨。', xiang: '木上有火，鼎；君子以正位凝命。', hint: '鼎立烹新，稳重成器，宜革故鼎新、统筹协作。' },
  { id: 51, upper: 4, lower: 4, name: '震为雷', shortName: '震', guaCi: '亨。震来虩虩，笑言哑哑。震惊百里，不丧匕鬯。', xiang: '洊雷，震；君子以恐惧修省。', hint: '惊雷骤响，临危不乱，宜以静制动、因警得福。' },
  { id: 52, upper: 7, lower: 7, name: '艮为山', shortName: '艮', guaCi: '艮其背，不获其身，行其庭，不见其人，无咎。', xiang: '兼山，艮；君子以思不出其位。', hint: '重山稳峙，止所当止，宜静定自守、不妄越界。' },
  { id: 53, upper: 5, lower: 7, name: '风山渐', shortName: '渐', guaCi: '女归吉，利贞。', xiang: '山上有木，渐；君子以居贤德善俗。', hint: '循序渐进，步步为营，宜耐心积累、水到渠成。' },
  { id: 54, upper: 4, lower: 2, name: '雷泽归妹', shortName: '归妹', guaCi: '征凶，无攸利。', xiang: '泽上有雷，归妹；君子以永终知敝。', hint: '情动易急，礼序未全，宜克制冲动、顾念长远。' },
  { id: 55, upper: 4, lower: 3, name: '雷火丰', shortName: '丰', guaCi: '亨，王假之，勿忧，宜日中。', xiang: '雷电皆至，丰；君子以折狱致刑。', hint: '盛大丰明，光耀一时，宜趁盛决断、盛极防微。' },
  { id: 56, upper: 3, lower: 7, name: '火山旅', shortName: '旅', guaCi: '小亨，旅贞吉。', xiang: '山上有火，旅；君子以明慎用刑，而不留狱。', hint: '羁旅在外，变动流动，宜谦谨择栖、小事可通。' },
  { id: 57, upper: 5, lower: 5, name: '巽为风', shortName: '巽', guaCi: '小亨，利有攸往，利见大人。', xiang: '随风，巽；君子以申命行事。', hint: '重风柔入，潜移默化，宜谦顺借势、细致沟通。' },
  { id: 58, upper: 2, lower: 2, name: '兑为泽', shortName: '兑', guaCi: '亨，利贞。', xiang: '丽泽，兑；君子以朋友讲习。', hint: '双泽相润，悦人悦己，宜和悦交流、切忌轻诺。' },
  { id: 59, upper: 5, lower: 6, name: '风水涣', shortName: '涣', guaCi: '亨。王假有庙，利涉大川，利贞。', xiang: '风行水上，涣；先王以享于帝立庙。', hint: '风行水散，破冰化结，宜聚心散忧、跨步破局。' },
  { id: 60, upper: 6, lower: 2, name: '水泽节', shortName: '节', guaCi: '亨。苦节不可贞。', xiang: '泽上有水，节；君子以制数度，议德行。', hint: '张弛有度，节制得宜，宜立规守度、不过犹不及。' },
  { id: 61, upper: 5, lower: 2, name: '风泽中孚', shortName: '中孚', guaCi: '豚鱼吉，利涉大川，利贞。', xiang: '泽上有风，中孚；君子以议狱缓死。', hint: '至诚感通，信义孚众，宜推心置腹、大事可济。' },
  { id: 62, upper: 4, lower: 7, name: '雷山小过', shortName: '小过', guaCi: '亨，利贞，可小事，不可大事。飞鸟遗之音，不宜上宜下，大吉。', xiang: '山上有雷，小过；君子以行过乎恭，丧过乎哀，用过乎俭。', hint: '宜小不宜大，宜下不宜上，宜谨微低调、务实前行。' },
  { id: 63, upper: 6, lower: 3, name: '水火既济', shortName: '既济', guaCi: '亨，小利贞，初吉终乱。', xiang: '水在火上，既济；君子以思患而预防之。', hint: '水火相交，事已功成，宜守成防懈、居安思危。' },
  { id: 64, upper: 3, lower: 6, name: '火水未济', shortName: '未济', guaCi: '亨，小狐汔济，濡其尾，无攸利。', xiang: '火在水上，未济；君子以慎辨物居方。', hint: '功亏一篑，尚留余地，宜审慎收官、生生不息。' },
];

const HEX_BY_KEY = new Map();
for (const h of HEXAGRAMS) {
  h.unicode = String.fromCodePoint(0x4dc0 + h.id - 1);
  HEX_BY_KEY.set(`${h.upper}-${h.lower}`, h);
}

/** 通过先天上卦数、下卦数获取六十四卦对象 */
export function getHexagram(upperId, lowerId) {
  const hex = HEX_BY_KEY.get(`${upperId}-${lowerId}`);
  if (!hex) {
    throw new Error(`Hexagram not found for upper=${upperId}, lower=${lowerId}`);
  }
  return hex;
}
