// Grammar points in plan order. Ids (`n4-12`) match the old study hub so backups import cleanly.
const GR = `n5|は vs が|topic vs subject
n5|を・に・で・へ|core particles
n5|から・まで|from / until
n5|〜たい|want to
n5|〜ている|ongoing action
n5|〜てください|please do
n5|〜てもいい|it's OK to
n5|〜てはいけない|must not
n5|〜ないでください|please don't
n5|〜たことがある|have done before
n5|〜たり〜たりする|do things like A and B
n5|〜まえに|before doing
n5|〜てから|after doing
n5|〜ほうがいい|had better
n5|〜でしょう|probably / right?
n5|〜つもり|intend to
n5|〜くなる・〜になる|become
n5|〜と思(おも)う|I think
n5|〜という|called / that says
n5|〜けど・〜が|but
n5|〜ましょう・〜ませんか|let's / won't you
n5|〜より〜のほうが|comparison
n5|〜がほしい|want (a thing)
n4|〜ている (状態)|resulting state
n4|〜てある|has been done on purpose
n4|〜ておく|do in advance
n4|〜てしまう・〜ちゃう|finish / end up doing
n4|〜てみる|try doing
n4|〜ていく・〜てくる|change over time
n4|あげる・くれる・もらう|giving and receiving
n4|〜てあげる・〜てくれる・〜てもらう|doing favours
n4|〜ば|if (conditional)
n4|〜たら|if / when
n4|〜なら|if that's the case
n4|〜と (条件)|whenever / naturally leads to
n4|〜ても|even if
n4|〜のに|even though
n4|〜ので|because (soft)
n4|〜し|and also (reasons)
n4|〜ながら|while doing
n4|〜ために (目的)|in order to
n4|〜ように (目的)|so that
n4|〜ようにする|make an effort to
n4|〜ようになる|come to do, come to be able to
n4|〜ことにする|decide to
n4|〜ことになる|it's been decided
n4|可能形 (〜られる)|potential form
n4|意向形 (〜よう)|volitional form
n4|〜ようと思う|thinking of doing
n4|受身形|passive
n4|使役形|causative: make / let
n4|使役受身形|causative-passive: be made to
n4|〜そうだ (様態)|looks like
n4|〜そうだ (伝聞)|I heard that
n4|〜らしい|apparently
n4|〜ようだ・〜みたいだ|seems like
n4|〜はずだ|should be (expected)
n4|〜かもしれない|might
n4|〜すぎる|too much
n4|〜やすい・〜にくい|easy / hard to
n4|〜方 (かた)|way of doing
n4|〜かどうか|whether or not
n4|〜までに|by (deadline)
n4|〜間 (あいだ)・〜間に|while / during
n4|〜場合 (ばあい)|in case of
n4|〜なければならない|must
n4|〜なくてもいい|don't have to
n4|〜てほしい|want someone to
n4|〜たがる|someone wants to
n4|〜させてください|please let me
n4|〜ところだ|about to / in the middle of / just did
n4|〜たばかり|just did
n4|〜の (名詞化)|nominaliser の
n4|〜ことがある|sometimes happens
n4|〜だろう|probably (plain)
n4|〜しか〜ない|only
n4|〜でも (例示)|or something
kd|今(いま)、ちょっといいですか|is now a good time?
kd|〜てもらえると助(たす)かります|it'd really help if you could
kd|〜てくれるとうれしい|I'd love it if you
kd|急(いそ)がなくて大丈夫(だいじょうぶ)です|there's no rush
kd|無理(むり)なら大丈夫(だいじょうぶ)です|it's fine if you can't
kd|わざわざ|going out of your way
kd|助(たす)かりました|that really helped
kd|〜てくれてうれしい|I'm so happy you
kd|〜ところが素敵(すてき)です|I love how you
kd|そう言(い)ってもらえるとうれしいです|accepting a compliment
kd|気(き)にかけてくれてありがとう|thanks for thinking of me
kd|大変(たいへん)でしたね|that must have been hard
kd|つらかったね|that must have hurt
kd|無理(むり)しないでね|don't push yourself
kd|いつでも話(はなし)を聞(き)くよ|I'm here to listen
kd|何(なに)かできることがあれば|if there's anything I can do
kd|応援(おうえん)しています|I'm rooting for you
kd|お互(たが)い様(さま)です|we all need help sometimes
kd|気持(きも)ちはうれしいんですが|I appreciate it, but
kd|また誘(さそ)ってください|please ask me again
kd|気持(きも)ちは分(わ)かります|I understand how you feel
kd|勘違(かんちが)いかもしれませんが|I may be wrong, but
kd|〜ともっとよくなると思(おも)います|it'd be even better if
kd|嫌(いや)な思(おも)いをさせて|sorry for upsetting you
n3|〜ことにしている|make it a rule to
n3|〜ようにしている|try to, habitually
n3|〜わけだ|no wonder / that means
n3|〜わけではない|it's not that
n3|〜わけがない|no way that
n3|〜はずがない|can't possibly be
n3|〜べきだ|should
n3|〜ことはない|no need to
n3|〜ほど|to the extent that
n3|〜ば〜ほど|the more... the more
n3|〜くらい・〜ぐらい|about / to the degree
n3|〜として|as (a role)
n3|〜にとって|for (someone)
n3|〜について|about
n3|〜に対(たい)して|toward / in contrast to
n3|〜によって・〜による|by / depending on
n3|〜によると|according to
n3|〜に比(くら)べて|compared to
n3|〜に関(かん)して|regarding
n3|〜たびに|every time
n3|〜うちに|while (before it changes)
n3|〜最中(さいちゅう)に|in the middle of
n3|〜ついでに|while you're at it
n3|〜とおりに|exactly as
n3|〜みたいな・〜のような|like (example)
n3|〜っぽい|-ish
n3|〜らしい (典型)|typical of
n3|〜ふりをする|pretend
n3|〜おかげで|thanks to
n3|〜せいで|because of (blame)
n3|〜ため (原因)|due to
n3|〜から〜にかけて|from... through
n3|〜を中心(ちゅうしん)に|centred on
n3|〜を通(とお)して|through / via
n3|〜とともに|together with / as
n3|〜にしたがって|in accordance with / as
n3|〜につれて|as (gradual change)
n3|〜だけでなく|not only
n3|〜しかない|no choice but
n3|〜ずに|without doing
n3|〜わけにはいかない|can't (socially)
n3|〜てたまらない|unbearably
n3|〜てしょうがない|can't help it
n3|〜っけ|was it...?
n3|〜って|casual quote / topic
n3|〜なんて|such a thing as
n3|〜こそ|precisely
n3|〜さえ|even
n3|〜さえ〜ば|if only
n3|〜まま|as is
n3|〜きり|only / ever since
n3|〜ところだった|almost happened
n3|〜たところ|when I did (result)
n3|〜ばよかった|should have
n3|〜たらいい|it would be good to
n3|〜てもかまわない|don't mind if
n3|〜ことだ (忠告)|you should (advice)
n3|〜ということだ|I hear / that means
n3|〜というより|rather than
n3|〜とは限(かぎ)らない|not necessarily
n3|〜に違(ちが)いない|must be
n3|〜たとたん|the moment
n3|〜わりに|considering
n3|〜くせに|even though (critical)
n3|〜ものだ|used to / naturally
n3|〜もの・〜もん|because (casual)
n3|〜ていただけませんか|could you please (polite)
n3|〜ずつ|each
n3|〜おきに|at intervals of, every other
n3|〜がち|tend to
n3|〜気味(ぎみ)|slightly
n3|〜向(む)け|aimed at
n3|〜ないことはない|not that it isn't
n3|〜一方(いっぽう)だ|more and more (one direction only)
n2|〜あげく|after all that (bad result)
n2|〜以上(いじょう)は|now that / since
n2|〜上(うえ)で|after / in doing
n2|〜一方(いっぽう)で|on the other hand
n2|〜うえに|on top of
n2|〜得(う)る・〜得ない|can / cannot possibly
n2|〜おそれがある|there's a risk
n2|〜限(かぎ)り|as long as
n2|〜がたい|hard to (emotionally)
n2|〜かねる|can't (polite refusal)
n2|〜かねない|might well (bad)
n2|〜かのように|as if
n2|〜からこそ|precisely because
n2|〜からといって|just because
n2|〜からには|now that
n2|〜かわりに|instead of
n2|〜きる|do completely
n2|〜げ|seeming
n2|〜ことから|from the fact that
n2|〜ことなく|without
n2|〜ことに|what's ... is (feeling)
n2|〜際(さい)に|when (formal)
n2|〜ざるを得(え)ない|have no choice but
n2|〜次第(しだい)|as soon as
n2|〜次第だ・〜次第で|depends on
n2|〜末(すえ)に|after (long effort)
n2|〜すら|even
n2|〜だけあって|as expected of
n2|〜だけに|precisely because
n2|〜たところで|even if (no use)
n2|〜つつ|while (formal)
n2|〜つつある|in the process of
n2|〜っこない|no way
n2|〜て以来(いらい)|ever since
n2|〜てからでないと|not until
n2|〜てならない|can't help feeling
n2|〜というものだ|that's what ... is
n2|〜というものではない|not always true that
n2|〜といっても|although I say
n2|〜としたら・〜とすれば|supposing
n2|〜ないことには|unless
n2|〜ずにはいられない|can't help doing
n2|〜ながらも|although
n2|〜にあたって|on the occasion of
n2|〜において|in / at (formal)
n2|〜に応(おう)じて|in response to
n2|〜にかかわらず|regardless of
n2|〜に限(かぎ)って|only when / of all
n2|〜にかけては|when it comes to
n2|〜に加(くわ)えて|in addition to
n2|〜にこたえて|in response to (requests)
n2|〜に際(さい)して|on the occasion of
n2|〜に先立(さきだ)って|prior to
n2|〜にしては|for (unexpected)
n2|〜にしても|even if
n2|〜に過(す)ぎない|merely
n2|〜に沿(そ)って|in line with
n2|〜に反(はん)して|contrary to
n2|〜にほかならない|nothing but
n2|〜にもかかわらず|despite
n2|〜に基(もと)づいて|based on
n2|〜にわたって|over / throughout
n2|〜抜(ぬ)きで|without
n2|〜抜(ぬ)く|do to the end
n2|〜のみならず|not only
n2|〜はともかく|setting aside
n2|〜ばかりか|not only... but
n2|〜ばかりに|simply because (bad)
n2|〜はもちろん|not to mention
n2|〜反面(はんめん)|on the other hand
n2|〜ほかない|no choice but
n2|〜まい|won't / probably not
n2|〜までもない|no need to
n2|〜もかまわず|without caring
n2|〜ものがある|there's something
n2|〜ものだから|because (excuse)
n2|〜ものなら|if (unlikely)
n2|〜ものの|although
n2|〜をきっかけに|triggered by
n2|〜を問(と)わず|regardless of
n2|〜をめぐって|surrounding (a debate)
n2|〜をもとに|based on
n2|〜を込(こ)めて|with (feeling)
n2|〜を除(のぞ)いて|except
n2|〜をはじめ|starting with
n2|〜ようがない|no way to
n2|〜どころか|far from
n2|〜どころではない|no time for
n2|〜はさておき|setting aside
n2|〜ずに済(す)む|get by without
n2|〜ないうちに|before (something happens)
n2|〜に決(き)まっている|surely
n2|〜からすると|judging from
n2|〜ことになっている|it's arranged that
kg|いらっしゃる|be / go / come (honorific)
kg|おっしゃる|say (honorific)
kg|召(め)し上(あ)がる|eat / drink (honorific)
kg|ご覧(らん)になる|see (honorific)
kg|なさる|do (honorific)
kg|くださる|give me (honorific)
kg|ご存(ぞん)じだ|know (honorific)
kg|お〜になる|honorific pattern
kg|お〜ください|please (honorific)
kg|参(まい)る|go / come (humble)
kg|申(もう)す・申し上げる|say (humble)
kg|いたす|do (humble)
kg|いただく|receive / eat (humble)
kg|拝見(はいけん)する|see (humble)
kg|伺(うかが)う|visit / ask (humble)
kg|存(ぞん)じる|know / think (humble)
kg|おる|be (humble)
kg|お目(め)にかかる|meet (humble)
kg|差(さ)し上(あ)げる|give (humble)
kg|お〜する・お〜いたす|humble pattern
kg|〜させていただく|humbly do
kg|〜でございます|polite copula
kg|恐(おそ)れ入(い)りますが|cushion: excuse me, but
kg|お手数(てすう)ですが|cushion: sorry for the trouble
kg|申(もう)し訳(わけ)ございませんが|cushion: I'm very sorry, but
kg|差(さ)し支(つか)えなければ|cushion: if it's no trouble
kg|お忙(いそが)しいところ恐縮(きょうしゅく)ですが|cushion: sorry to bother you when busy
kg|よろしければ|cushion: if you'd like
kg|内(うち)と外(そと)|humbling your own side to outsiders
n1|〜あっての|only possible because of
n1|〜いかんで・〜いかんによらず|depending on / regardless of
n1|〜う(よう)が|no matter
n1|〜うが〜まいが|whether or not
n1|〜かたがた|while also (visiting)
n1|〜かたわら|alongside (main work)
n1|〜がてら|while (on the way)
n1|〜が早(はや)いか|no sooner than
n1|〜からある|as much as (size)
n1|〜きらいがある|a tendency to (bad)
n1|〜極(きわ)まる・〜極まりない|extremely
n1|〜ごとき・〜ごとく|like / as
n1|〜こととて|since (apologising)
n1|〜ことなしに|without
n1|〜始末(しまつ)だ|ended up (bad)
n1|〜ずくめ|nothing but
n1|〜ずにはおかない|will surely (make)
n1|〜ずにはすまない|can't get away without
n1|〜そばから|as soon as (again)
n1|〜だに|even (just thinking)
n1|〜たりとも|not even one
n1|〜たる|as a (worthy)
n1|〜つ〜つ|back and forth
n1|〜であれ|whatever / whether
n1|〜てからというもの|ever since (changed)
n1|〜でなくてなんだろう|if not ... what is
n1|〜てやまない|never stop (wishing)
n1|〜と相(あい)まって|combined with
n1|〜とあって|since (special situation)
n1|〜とあれば|if it's for
n1|〜といい〜といい|both ... and
n1|〜というところだ|at most / roughly
n1|〜といえども|even though
n1|〜といったらない|indescribably
n1|〜と思(おも)いきや|just when I thought
n1|〜ときたら|as for (complaint)
n1|〜ところを|when (you're busy)
n1|〜とはいえ|although
n1|〜とばかりに|as if to say
n1|〜ともなると|once it comes to
n1|〜ないまでも|even if not
n1|〜ないものでもない|not impossible
n1|〜ながらに|while remaining / since
n1|〜なくして(は)|without (impossible)
n1|〜なしに|without
n1|〜ならでは|unique to
n1|〜なり|as soon as
n1|〜なりに|in one's own way
n1|〜にあって|in (a situation)
n1|〜に至(いた)って|only when it reached
n1|〜に至るまで|down to / even
n1|〜にかかわる|affecting (serious)
n1|〜にかたくない|easy to (imagine)
n1|〜に即(そく)して|in line with (facts)
n1|〜にたえない|can't bear / deeply
n1|〜に足(た)る|worthy of
n1|〜にひきかえ|in contrast to
n1|〜にもまして|more than
n1|〜の至(いた)り|utmost
n1|〜の極(きわ)み|height of
n1|〜はおろか|let alone
n1|〜ばこそ|precisely because
n1|〜ばそれまでだ|that's the end of it
n1|〜べからず|must not (signs)
n1|〜べく|in order to
n1|〜まじき|unbecoming of
n1|〜までだ・〜までのことだ|will just / only
n1|〜まみれ|covered in
n1|〜めく|show signs of
n1|〜もさることながら|not only ... but even more
n1|〜ものを|if only (regret)
n1|〜や否(いな)や|the moment
n1|〜ゆえ(に)|because (formal)
n1|〜をおいて|other than (no one but)
n1|〜を限(かぎ)りに|as of (the last time)
n1|〜を皮切(かわき)りに|starting with
n1|〜をもって|with / as of
n1|〜をものともせず|undaunted by
n1|〜を余儀(よぎ)なくされる|be forced to
n1|〜をよそに|ignoring
n1|〜んがため|in order to (formal)
n1|〜んばかり|as if about to
n1|〜ずじまい|never got to
n1|〜とて|even / even if
n1|〜にして|only at / even
n1|〜を禁(きん)じ得(え)ない|can't help (feeling)
n1|〜手前(てまえ)|since (to save face)
n1|〜ともなく|without meaning to
n1|〜にはあたらない|no need to
n1|〜を踏(ふ)まえて|taking into account
n1|〜なりとも|at least a little
n1|〜だの〜だの|things like (complaint)
n1|〜ではあるまいし|it's not as if
n1|〜ならいざしらず|it's one thing if
po|木漏(こも)れ日(び)|sunlight through the leaves
po|花冷(はなび)え|the chill of blossom season
po|花吹雪(はなふぶき)|a blizzard of petals
po|蝉時雨(せみしぐれ)|cicadas singing like rain
po|小春日和(こはるびより)|a warm spell in early winter
po|黄昏(たそがれ)|dusk, when faces blur
po|切(せつ)ない|a tender ache
po|儚(はかな)い|fleeting
po|名残惜(なごりお)しい|sorry to part
po|面影(おもかげ)|a trace of how it used to be
po|余韻(よいん)|what lingers afterwards
po|一期一会(いちごいちえ)|this meeting comes only once
po|心(こころ)に染(し)みる|to sink into your heart
po|心(こころ)が洗(あら)われる|to feel washed clean
po|目頭(めがしら)が熱(あつ)くなる|to be close to tears
po|後(うし)ろ髪(がみ)を引(ひ)かれる|to leave with a heavy heart
po|胸(むね)が躍(おど)る|your heart dances
po|水(みず)に流(なが)す|to let it flow away
po|旅立(たびだ)つ|to set out on a journey
po|息(いき)を引(ひ)き取(と)る|to breathe one's last
po|帰(かえ)らぬ人(ひと)となる|to become one who won't return
po|虹(にじ)の橋(はし)を渡(わた)る|to cross the rainbow bridge
po|月(つき)が綺麗(きれい)ですね|a quiet "I love you"
po|ご縁(えん)がなかった|it wasn't meant to be
po|考(かんが)えておきます|I'll think about it (often "no")
po|微妙(びみょう)|hmm, not great
po|おいとまする|to take your leave
po|席(せき)を外(はず)す|to step away
po|一身上(いっしんじょう)の都合(つごう)|personal reasons
po|大人(おとな)の事情(じじょう)|reasons nobody says out loud
po|情(なさ)けは人(ひと)のためならず|kindness comes back to you
po|雨降(あめふ)って地固(じかた)まる|after rain, firmer ground
po|袖振(そでふ)り合(あ)うも多生(たしょう)の縁(えん)|even brushing sleeves is fate
po|明日(あした)は明日(あした)の風(かぜ)が吹(ふ)く|tomorrow is another day
po|人間万事塞翁(にんげんばんじさいおう)が馬(うま)|you never know which luck is good
po|住(す)めば都(みやこ)|anywhere can become home
po|縁(えん)の下(した)の力持(ちからも)ち|the one holding things up unseen
po|高嶺(たかね)の花(はな)|a flower on a high peak
po|花(はな)より団子(だんご)|dumplings over blossoms
po|言(い)わぬが花(はな)|better left unsaid
po|立(た)つ鳥(とり)跡(あと)を濁(にご)さず|leave no mess behind
po|実(みの)るほど頭(こうべ)を垂(た)れる稲穂(いなほ)かな|the fuller the ear, the lower it bows`;

export type Level = "n5" | "n4" | "n3" | "n2" | "n1" | "kg" | "kd" | "po";
export interface Point { id: string; s: Level; p: string; m: string; n: number }
export const LEVELS: Record<Level, string> = { n5: "N5 review", n4: "N4", n3: "N3", n2: "N2", n1: "N1", kg: "Keigo", kd: "Kind words", po: "Poetic" };

const cnt: Record<string, number> = {};
export const POINTS: Point[] = GR.split("\n").map((l, i) => {
  const [s, p, m] = l.split("|");
  cnt[s] = (cnt[s] || 0) + 1;
  return { id: s + "-" + cnt[s], s: s as Level, p, m, n: i };
});
export const BY_ID: Record<string, Point> = Object.fromEntries(POINTS.map(g => [g.id, g]));
/** The pattern without reading hints, e.g. "〜に比(くら)べて" -> "〜に比べて". */
export const plain = (p: string) => p.replace(/\(([぀-ゟ]+)\)/g, "");
