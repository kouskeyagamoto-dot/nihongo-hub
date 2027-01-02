// Slang and net words, six a week (see src/views/net.tsx). Blocks are separated by blank lines:
//   word | reading | meaning | who it's for: any (everyday), friends, care (know it, but be careful saying it)
//   explanation
//   e: sentence with {the word} | full reading | English   (two of these)
//   l: site name | link to read more (optional; without one it links to Weblio, and "-" means no page is known)
const RAW = `
〇〇すぎて滅|〜すぎてめつ|so ~ I'm done for|friends
"So much that I'm destroyed." Nearly always a good feeling: too cute, too beautiful, too loved. It spread from M!LK's song 好きすぎて滅！ and came near the top of slang rankings in 2026.
e: 推しの新曲、良{すぎて滅}。|おしのしんきょく、よすぎてめつ。|My fave's new song is so good I'm done for.
e: うちの猫、かわい{すぎて滅}。|うちのねこ、かわいすぎてめつ。|My cat is so cute I can't cope.
l: Hiragana Times|https://hiraganatimes.com/new-expressions-buzzwords/too-xx-to-survive

草|くさ|lol|friends
Written laughter. (笑) was shortened to w, and a row of www looks like grass, so people write 草. 草生える and 大草原 are stronger. It can also be mocking, so don't drop it on someone's mistake.
e: 寝ぼけて、冷蔵庫にスマホ入れてた。{草}。|ねぼけて、れいぞうこにスマホいれてた。くさ。|I was half asleep and put my phone in the fridge. lol
e: それは{草}。|それはくさ。|OK, that's hilarious.
l: Weblio|https://www.weblio.jp/content/草

それな|それな|exactly, so true|friends
Quick agreement: "that's just it". With someone senior, say そうですね or おっしゃる通りです instead.
e: 「月曜って長くない？」「{それな}。」|「げつようってながくない？」「それな。」|"Aren't Mondays long?" "Right?"
e: {それな}！私も同じこと思ってた。|それな！わたしもおなじことおもってた。|Exactly! I was thinking the same thing.

推し|おし|your favourite|any
The person, group or character you support, from 推す, "to back". It's common enough now for small talk at work.
e: {推し}は誰ですか。|おしはだれですか。|Who's your favourite?
e: {推し}のライブがあるから、仕事をがんばれる。|おしのライブがあるから、しごとをがんばれる。|My fave has a concert coming up, so I can get through work.

既読スルー|きどくスルー|leaving someone on read|any
既読 is the "read" mark in LINE, and スルー comes from "through": seen, but not answered. People also say 既読無視. Leaving it unopened is 未読スルー.
e: 昨日から{既読スルー}されてる。|きのうからきどくスルーされてる。|I've been left on read since yesterday.
e: {既読スルー}しちゃってごめん。忙しかったんだ。|きどくスルーしちゃってごめん。いそがしかったんだ。|Sorry for leaving you on read. I was busy.

ワンチャン|ワンチャン|maybe, with luck|friends
From "one chance": not likely, but not impossible. It works like an adverb, for things you want and things you don't.
e: 走れば、{ワンチャン}間に合うかも。|はしれば、ワンチャンまにあうかも。|If we run, there's a chance we'll make it.
e: 明日、{ワンチャン}雪降るかも。|あした、ワンチャンゆきふるかも。|It might just snow tomorrow.
l: ダイヤモンド・オンライン|https://diamond.jp/articles/-/320760

ドパガキ|ドパガキ|a kid hooked on dopamine|care
Short for ドーパミン中毒のガキ, "brat addicted to dopamine": someone who keeps jumping to the next short video or game. Fine as a joke about yourself, rude about anyone else. It topped a big Gen Z ranking in 2026 and got the most public votes for Sanseido's New Word.
e: 動画見ながらゲームしてる。完全に{ドパガキ}だわ。|どうがみながらゲームしてる。かんぜんにドパガキだわ。|I'm gaming while watching videos. I'm a total dopamine addict.
e: {ドパガキ}だから、映画を二時間見るのがつらい。|ドパガキだから、えいがをにじかんみるのがつらい。|My attention span is so shot that a two-hour film is hard work.
l: ニコニコ大百科|https://dic.nicovideo.jp/a/ドパガキ

バズる|バズる|to go viral|any
"Buzz" plus る, so it changes like any other verb: バズった, バズってる. Normal in news and marketing too.
e: うちの犬の動画が{バズった}。|うちのいぬのどうががバズった。|A video of my dog went viral.
e: あの店、SNSで{バズって}から、いつも行列だよ。|あのみせ、エスエヌエスでバズってから、いつもぎょうれつだよ。|There's always been a queue at that place since it blew up on social media.

りょ|りょ|got it|friends
了解 cut short, and some people cut it again to り. Only for people you're close to. At work, 承知しました is the safe reply.
e: 「七時に駅ね。」「{りょ}！」|「しちじにえきね。」「りょ！」|"Station at seven, yeah?" "Got it!"
e: {りょ}、今から出る。|りょ、いまからでる。|OK, leaving now.
l: ウィクショナリー|https://ja.wiktionary.org/wiki/りょ

尊い|とうとい|too precious for words|friends
The ordinary meaning is "noble" or "precious". Fans say it when a person, a scene or a friendship moves them so much that words fail.
e: 二人の友情が{尊い}。|ふたりのゆうじょうがとうとい。|Their friendship is too precious.
e: 推しの笑顔が{尊すぎて}、泣いた。|おしのえがおがとうとすぎて、ないた。|My fave's smile was so precious I cried.

黒歴史|くろれきし|a past you'd rather erase|any
From the anime ∀ガンダム, where it's a history that was buried. Now it's the embarrassing things you once did.
e: 中学生の時に書いた詩は、私の{黒歴史}だ。|ちゅうがくせいのときにかいたしは、わたしのくろれきしだ。|The poems I wrote in middle school are a past I'd rather forget.
e: その写真、{黒歴史}だから消して！|そのしゃしん、くろれきしだからけして！|That photo is so embarrassing. Delete it!
l: ピクシブ百科事典|https://dic.pixiv.net/a/黒歴史

ネタバレ|ネタバレ|spoiler|any
ネタ (the material, the trick) plus ばれる (to come out). Considerate posts start with ネタバレ注意 or ネタバレあり.
e: まだ見てないから、{ネタバレ}しないで。|まだみてないから、ネタバレしないで。|I haven't seen it yet, so no spoilers.
e: この記事は{ネタバレ}を含みます。|このきじはネタバレをふくみます。|This article contains spoilers.

メロい|メロい|so attractive you melt|friends
From メロメロ, "head over heels", with い added. Mostly about someone's looks, voice or manner. It began to spread around 2024, and the verb is メロつく.
e: 今日のステージ、{メロすぎた}。|きょうのステージ、メロすぎた。|They were unbearably gorgeous on stage today.
e: あの声、ほんと{メロい}。|あのこえ、ほんとメロい。|That voice makes me melt.
l: 文藝春秋 (a dictionary editor's column)|https://bunshun.jp/bungeishunju/articles/h11601

炎上|えんじょう|a storm of online anger|any
Literally "going up in flames": a flood of angry comments. The news uses it too.
e: 社長の発言が{炎上}した。|しゃちょうのはつげんがえんじょうした。|The president's remark caused an uproar online.
e: {炎上}しないように、投稿する前に読み直す。|えんじょうしないように、とうこうするまえによみなおす。|I reread things before posting so I don't start a storm.

とりま|とりま|anyway, for now|friends
とりあえず、まあ squeezed into one word. For chats, not email.
e: {とりま}、駅で会おう。|とりま、えきであおう。|Let's just meet at the station for now.
e: {とりま}写真送るね。|とりましゃしんおくるね。|I'll send the photos first, anyway.

沼|ぬま|a "swamp" you can't get out of|friends
A hobby, show or person that pulls you in. 沼にはまる and 沼る are both used, usually with happy regret about the time and money.
e: カメラの{沼}にはまって、レンズを三本買った。|カメラのぬまにはまって、レンズをさんぼんかった。|I fell down the camera rabbit hole and bought three lenses.
e: このドラマ、一話見たら{沼る}よ。|このドラマ、いちわみたらぬまるよ。|Watch one episode of this drama and you'll be hooked.

コミュ障|コミュしょう|bad at talking to people|care
Short for コミュニケーション障害. People say it lightly about themselves when talking makes them nervous. It borrows a medical-sounding word, so don't use it about others.
e: {コミュ障}だから、電話が苦手なんだよね。|コミュしょうだから、でんわがにがてなんだよね。|I'm hopeless at talking to people, so I don't like phone calls.
e: 初対面だと{コミュ障}になる。|しょたいめんだとコミュしょうになる。|I get awkward with people I've just met.

知らんけど|しらんけど|...but don't quote me|friends
A Kansai way to end a claim you aren't sure of. It spread online through the 2010s and was one of Japan's top ten buzzwords of 2022. Playful, so don't use it when someone needs a real answer.
e: あの店、来月閉まるらしいよ。{知らんけど}。|あのみせ、らいげつしまるらしいよ。しらんけど。|I hear that place is closing next month. Don't quote me, though.
e: たぶん大丈夫。{知らんけど}。|たぶんだいじょうぶ。しらんけど。|It's probably fine. But what do I know?
l: 現代ビジネス|https://gendai.media/articles/-/151442

ギュられる|ギュられる|to lose your job to AI|friends
From シンギュラリティー ("singularity") plus られる, the passive for something bad done to you. Dictionary editors at Sanseido made it their New Word of 2026. It's new, so many people will ask what it means.
e: この仕事も、いつか{ギュられる}のかな。|このしごとも、いつかギュられるのかな。|I wonder if AI will take this job too someday.
e: {ギュられない}ように、新しいことを勉強している。|ギュられないように、あたらしいことをべんきょうしている。|I'm learning new things so AI doesn't replace me.
l: 三省堂 今年の新語2026|https://dictionary.sanseido-publ.co.jp/shingo/2026/

エモい|エモい|moving in a way you can't name|friends
From "emotional" plus い. For a song, a photo or a view that stirs something in you, often nostalgia.
e: 夕方の海って、{エモい}ね。|ゆうがたのうみって、エモいね。|There's something moving about the sea in the evening.
e: フィルムカメラの写真、{エモくて}好き。|フィルムカメラのしゃしん、エモくてすき。|I love how nostalgic film photos feel.

わかりみ|わかりみ|"I feel that"|friends
わかる turned into a noun with み, like 楽しみ. Often わかりみが深い. It was popular in the late 2010s, so it can sound a little dated.
e: 「布団から出たくない。」「{わかりみ}が深い。」|「ふとんからでたくない。」「わかりみがふかい。」|"I don't want to get out of bed." "I feel that so much."
e: この歌詞、{わかりみ}しかない。|このかし、わかりみしかない。|I relate to every word of these lyrics.
l: 現代ビジネス|https://gendai.media/articles/-/53455

箱推し|はこおし|backing the whole group|friends
Supporting a whole group instead of one member. Backing just one is 単推し.
e: 私は{箱推し}だから、一人に決められない。|わたしははこおしだから、ひとりにきめられない。|I love the whole group, so I can't pick just one.
e: このチームは{箱推し}です。|このチームははこおしです。|I support everyone on this team.

タイパ|タイパ|value for your time|any
Short for タイムパフォーマンス, modelled on コスパ ("value for money"). It's behind habits like watching dramas at double speed, and it's common in news and ads.
e: {タイパ}がいいから、動画は倍速で見る。|タイパがいいから、どうがはばいそくでみる。|I watch videos at double speed because it's a better use of time.
e: 料理は、{タイパ}より味でしょ。|りょうりは、タイパよりあじでしょ。|With cooking, taste beats saving time, surely.

映える|ばえる|to look great in photos|any
From インスタ映え, "looking good on Instagram". The standard reading is はえる, but in this sense people say ばえる.
e: この店のケーキ、めっちゃ{映える}。|このみせのケーキ、めっちゃばえる。|The cakes here look amazing in photos.
e: {映える}場所を探して、一日歩いた。|ばえるばしょをさがして、いちにちあるいた。|I walked around all day looking for photogenic spots.

フレネミー|フレネミー|a friend who's secretly a rival|care
Friend plus enemy: warm to your face, hostile underneath. The English word is old and has been around in Japan since the 2010s. It came back with young people in 2025 and 2026. Using it about a real person is an accusation.
e: あの二人、仲良く見えて、実は{フレネミー}らしい。|あのふたり、なかよくみえて、じつはフレネミーらしい。|Those two look close, but apparently they're frenemies.
e: {フレネミー}とは、少し距離を置きたい。|フレネミーとは、すこしきょりをおきたい。|I'd like to keep some distance from frenemies.
l: 文藝春秋 (a dictionary editor's column)|https://bunshun.jp/bungeishunju/articles/h11481

〇〇界隈|〜かいわい|the ~ crowd|friends
界隈 is the area around a place, as in 浅草界隈. Online it's a crowd of people who share a hobby or a habit.
e: カメラ{界隈}で話題のレンズを買った。|カメラかいわいでわだいのレンズをかった。|I bought the lens the whole camera crowd is talking about.
e: 朝ご飯を食べない{界隈}です。|あさごはんをたべないかいわいです。|I'm one of the no-breakfast crowd.
l: HugKum|https://hugkum.sho.jp/742457

おつ|おつ|nice work, see you|friends
お疲れさま cut short, also typed 乙. Friends say it after a game, a shift or an exam. Typed 乙, it can be sarcastic.
e: 今日も{おつ}！ゆっくり休んでね。|きょうもおつ！ゆっくりやすんでね。|Nice work again today! Get some rest.
e: テスト{おつ}〜。|テストおつ〜。|Well done getting through the exam!

解釈違い|かいしゃくちがい|not how I see them|friends
When a story or a fan work shows a character in a way that doesn't match yours. Gentler than calling it bad. The happy opposite is 解釈一致.
e: あの実写版は、私には{解釈違い}だった。|あのじっしゃばんは、わたしにはかいしゃくちがいだった。|The live-action version didn't match how I see the characters.
e: {解釈違い}だけど、絵はきれい。|かいしゃくちがいだけど、えはきれい。|It's not my version of them, but the art is lovely.
l: -

マウントを取る|マウントをとる|to one-up someone|care
To show you're above the other person: a better job, more trips, a bigger flat. It's a criticism, so take care who you say it about. Also マウンティング.
e: すぐ{マウントを取って}くる人が苦手。|すぐマウントをとってくるひとがにがて。|I can't stand people who always have to one-up you.
e: {マウントを取る}つもりはなかったんだ。ごめん。|マウントをとるつもりはなかったんだ。ごめん。|I didn't mean to show off. Sorry.

飯テロ|めしテロ|a cruelly tasty food photo|friends
飯 ("food") plus テロ ("terror"): posting delicious food late at night, when nobody can resist. It's a joke, though some people dislike the テロ part.
e: 夜中のラーメンの写真は{飯テロ}だよ。|よなかのラーメンのしゃしんはめしテロだよ。|Posting ramen in the middle of the night is just cruel.
e: 深夜に{飯テロ}しないで！おなかすいた。|しんやにめしテロしないで！おなかすいた。|Don't post food this late! Now I'm hungry.

冷笑|れいしょう|sneering at people who care|care
A bookish word for a cold, mocking smile. Online it means looking down on people who are earnest or excited. 冷笑系 is someone who posts like that. It came third in a 2026 Gen Z ranking.
e: がんばっている人を{冷笑}するのはやめよう。|がんばっているひとをれいしょうするのはやめよう。|Let's not sneer at people who are trying hard.
e: {冷笑}系の投稿は、読むと疲れる。|れいしょうけいのとうこうは、よむとつかれる。|Posts that sneer at everything wear me out.
l: KAI-YOU|https://kai-you.net/article/97242

ガチ|ガチ|for real, serious|friends
Said to come from ガチンコ, an all-out bout in sumo. ガチで is "seriously", and ガチ勢 are the people who take something very seriously.
e: これ、{ガチ}でおいしい。|これ、ガチでおいしい。|This is seriously good.
e: 姉はパズルの{ガチ}勢だ。|あねはパズルのガチぜいだ。|My sister is hardcore about puzzles.
l: HugKum|https://hugkum.sho.jp/385179

ぴえん|ぴえん|boo-hoo|friends
The sound of a small sob, for little sorrows and sometimes for being touched. It was Sanseido's New Word of 2020, and now it's often said half as a joke.
e: 電車、行っちゃった。{ぴえん}。|でんしゃ、いっちゃった。ぴえん。|The train left without me. Boo-hoo.
e: 限定のケーキ、売り切れだった。{ぴえん}。|げんていのケーキ、うりきれだった。ぴえん。|The limited-edition cake was sold out. Sob.
l: 文藝春秋 (a dictionary editor's column)|https://bunshun.jp/bungeishunju/articles/h2046

同担|どうたん|a fan of the same favourite|friends
Someone who supports the same person or character as you. Profiles often say 同担歓迎 (fellow fans welcome) or 同担拒否 (I'd rather not mix with them).
e: {同担}の友達ができてうれしい。|どうたんのともだちができてうれしい。|I'm happy I made a friend who loves the same member.
e: プロフィールに「{同担}歓迎」と書いてあった。|プロフィールに「どうたんかんげい」とかいてあった。|Their profile said "fellow fans welcome".

中の人|なかのひと|the person behind it|any
The person inside: whoever runs a company's account, or plays or voices a character.
e: この公式アカウント、{中の人}が面白い。|このこうしきアカウント、なかのひとがおもしろい。|Whoever runs this official account is funny.
e: {中の人}は、入社二年目の社員だそうです。|なかのひとは、にゅうしゃにねんめのしゃいんだそうです。|The person behind the account is apparently in their second year at the company.

課金|かきん|paying inside a game or app|any
Strictly, it means charging someone a fee. In everyday use, it's the player who 課金する. Playing for free is 無課金.
e: 今月、ゲームに五千円{課金}しちゃった。|こんげつ、ゲームにごせんえんかきんしちゃった。|I ended up spending 5,000 yen in a game this month.
e: {課金}しなくても、十分楽しめるよ。|かきんしなくても、じゅうぶんたのしめるよ。|You can enjoy it plenty without paying.

ビジュ|ビジュ|looks, visuals|friends
Short for ビジュアル. ビジュがいい praises how someone looks, often on one particular day. It was Sanseido's New Word of 2025. Keep it for stars and friends: comments on a coworker's looks may not be welcome.
e: 今日の推し、{ビジュ}が良すぎる。|きょうのおし、ビジュがよすぎる。|My fave looks incredible today.
e: 今日、{ビジュ}いいね！|きょう、ビジュいいね！|You look great today!
l: KAI-YOU|https://kai-you.net/article/94043

やばい|やばい|wow, or oh no|friends
It used to mean only "dangerous" or "bad". Now it can be awful or wonderful, and only the situation tells you which. Skip it with your boss.
e: 締め切り、明日だ。{やばい}。|しめきり、あしただ。やばい。|The deadline's tomorrow. I'm in trouble.
e: この景色、{やばい}ね。|このけしき、やばいね。|This view is unreal.

あざす|あざす|thanks|friends
ありがとうございます worn down. It has ます in it somewhere, but it isn't polite enough for a boss.
e: お、{あざす}！助かる。|お、あざす！たすかる。|Oh, cheers! That helps.
e: 「これ、使っていいよ。」「{あざす}！」|「これ、つかっていいよ。」「あざす！」|"You can use this." "Thanks!"

リアコ|リアコ|truly in love with your favourite|friends
Short for リアルに恋してる: a fan whose feelings are real romantic love. ガチ恋 is close in meaning. People say it about themselves, and teasing someone for it can hurt.
e: 推しだけど、もう{リアコ}かもしれない。|おしだけど、もうリアコかもしれない。|They're my fave, but I might actually be in love.
e: {リアコ}だから、結婚のニュースはつらい。|リアコだから、けっこんのニュースはつらい。|I really am in love with them, so the wedding news hurts.

オワコン|オワコン|something past its time|care
Short for 終わったコンテンツ: a game, app or trend whose time has passed. The word is from around 2010. It stings if someone still loves the thing.
e: あのゲーム、{オワコン}って言われてるけど好き。|あのゲーム、オワコンっていわれてるけどすき。|People say that game's dead, but I like it.
e: 「{オワコン}」と言われたアプリが、また人気になった。|「オワコン」といわれたアプリが、またにんきになった。|An app everyone called finished is popular again.

ググる|ググる|to google|friends
Google plus る, and it changes like a normal verb: ググって, ググれば. The bare command ググれ is rude. At work, 検索する or 調べる fits better.
e: 場所が分からなければ、{ググって}みて。|ばしょがわからなければ、ググってみて。|If you can't find the place, try googling it.
e: {ググって}も出てこなかった。|ググってもでてこなかった。|I googled it, but nothing came up.

エッホエッホ|エッホエッホ|hup, hup, gotta tell everyone|friends
The huffing sound of someone hurrying along. In 2025 it became a meme with a photo of a running baby owl, usually followed by 〇〇って伝えなきゃ ("gotta tell them that...").
e: {エッホエッホ}、今日は給料日って伝えなきゃ。|エッホエッホ、きょうはきゅうりょうびってつたえなきゃ。|Hup, hup, gotta tell everyone it's payday!
e: {エッホエッホ}、会議に遅れちゃう。|エッホエッホ、かいぎにおくれちゃう。|Hup, hup, I'll be late for the meeting!
l: ニコニコ大百科|https://dic.nicovideo.jp/a/エッホエッホ

蛙化現象|かえるかげんしょう|suddenly going off someone|friends
It has two meanings. In psychology, it's losing interest once the person you like likes you back. Online, it's going off someone over one small thing they did. The name turns the Frog Prince story around.
e: 店員さんへの態度を見て、{蛙化現象}が起きた。|てんいんさんへのたいどをみて、かえるかげんしょうがおきた。|I saw how they treated the staff and went right off them.
e: 両思いになった途端、{蛙化}してしまった。|りょうおもいになったとたん、かえるかしてしまった。|The moment it turned out to be mutual, I lost interest.
l: スタディサプリ進路|https://shingakunet.com/journal/trend/20231017000007/

詰んだ|つんだ|I'm done for|friends
From 詰み, checkmate in shogi: no moves left. Usually an exaggeration.
e: 財布、忘れた。{詰んだ}。|さいふ、わすれた。つんだ。|I forgot my wallet. I'm done for.
e: 充電、あと三パーセント。{詰んだ}。|じゅうでん、あとさんパーセント。つんだ。|Three percent battery left. It's over.

推し活|おしかつ|things you do for your favourite|any
推し plus 活動: concerts, goods, trips, even decorating a bag. Shops and the news use the word too, so it's a safe answer to "What do you do for fun?"
e: 週末は{推し活}で忙しい。|しゅうまつはおしかつでいそがしい。|My weekends are busy with fan stuff.
e: 趣味は{推し活}です。|しゅみはおしかつです。|My hobby is following my favourite artists.

垢|あか|account|friends
アカウント became アカ, then people typed the kanji that sounds the same, which really means "dirt". 鍵垢 is a locked account and 裏垢 a secret one.
e: 新しい{垢}作ったから、フォローして。|あたらしいあかつくったから、フォローして。|I made a new account, so follow me.
e: 趣味用の{垢}は別にあるよ。|しゅみようのあかはべつにあるよ。|I have a separate account for my hobbies.

スルー|スルー|letting it pass|any
From "through": not reacting to something. スルースキル is the knack of not letting comments get to you.
e: 嫌なコメントは{スルー}しよう。|いやなコメントはスルーしよう。|Let's just ignore nasty comments.
e: 大事な連絡を{スルー}されて、困った。|だいじなれんらくをスルーされて、こまった。|An important message of mine got ignored, and it caused problems.

ドパる|ドパる|to get a dopamine rush|friends
ドーパミン turned into a verb: to be excited and completely absorbed. Sanseido ranked it second among the new words of 2026.
e: 新曲を聞いて{ドパった}。|しんきょくをきいてドパった。|The new song gave me such a rush.
e: 短い動画ばかり見て{ドパって}いる。|みじかいどうがばかりみてドパっている。|I keep watching short videos for the buzz.
l: 三省堂 今年の新語2026|https://dictionary.sanseido-publ.co.jp/shingo/2026/

マルハラ|マルハラ|full-stop harassment|any
マル (the 。) plus ハラスメント. Some younger people feel that a message from someone older ending in 。 is cold or angry. Others say the whole thing is overblown. Dropping it in chats is common, but keep it in email.
e: 「了解です。」って、{マルハラ}になるのかな。|「りょうかいです。」って、マルハラになるのかな。|I wonder if my "Understood." counts as full-stop harassment.
e: {マルハラ}と言われても、句点は普通に使うよ。|マルハラといわれても、くてんはふつうにつかうよ。|Call it harassment if you like, but I still use full stops.
l: PRESIDENT Online|https://president.jp/articles/-/86972

〇〇しか勝たん|〜しかかたん|nothing beats ~|friends
"Only ~ wins": your favourite is the best, no contest. It spread from idol fans around 2020, so it can sound a bit dated.
e: 冬は、こたつ{しか勝たん}。|ふゆは、こたつしかかたん。|In winter, nothing beats a kotatsu.
e: やっぱり推し{しか勝たん}。|やっぱりおししかかたん。|My fave is the best, as always.
l: Oggi.jp|https://oggi.jp/6320357

神|かみ|amazing, a lifesaver|friends
"God" as praise. Put it before a noun, as in 神対応 (amazing service) or 神曲 (a perfect song), or say it alone.
e: あの店員さん、{神}対応だった。|あのてんいんさん、かみたいおうだった。|That shop assistant was amazing.
e: 充電器、貸してくれるの？{神}！|じゅうでんき、かしてくれるの？かみ！|You'll lend me your charger? You're a lifesaver!

陰キャ・陽キャ|いんキャ・ようキャ|the quiet type, the outgoing type|care
陰 is shade and 陽 is sun, plus キャラクター. They're labels for people: fine about yourself, unkind about others.
e: 私は{陰キャ}だから、パーティーは苦手。|わたしはいんキャだから、パーティーはにがて。|I'm the quiet type, so parties aren't my thing.
e: 新しいクラス、{陽キャ}が多くて緊張する。|あたらしいクラス、ようキャがおおくてきんちょうする。|My new class is full of outgoing people, and it makes me nervous.

フラグ|フラグ|a sign of what's coming|friends
From the programming "flag" that sets off an event. フラグが立つ is a clear hint of what comes next, and フラグ回収 is when it really happens.
e: 「すぐ終わる」は、残業の{フラグ}だよ。|「すぐおわる」は、ざんぎょうのフラグだよ。|"It'll be quick" is a sure sign of overtime.
e: 「今日は降らない」って言ったら、雨。{フラグ}回収、早すぎ。|「きょうはふらない」っていったら、あめ。フラグかいしゅう、はやすぎ。|I said it wouldn't rain today, and now it's raining. That was quick.
l: ピクシブ百科事典|https://dic.pixiv.net/a/フラグ

言語化|げんごか|putting it into words|any
Once an academic word, now a compliment: 言語化がうまい means someone says just what you felt. It was Sanseido's New Word of 2024, and it's fine at work.
e: 私の気持ちを{言語化}してくれて、ありがとう。|わたしのきもちをげんごかしてくれて、ありがとう。|Thank you for putting my feelings into words.
e: この映画の良さを、うまく{言語化}できない。|このえいがのよさを、うまくげんごかできない。|I can't quite put into words what makes this film so good.
l: 文藝春秋 (a dictionary editor's column)|https://bunshun.jp/bungeishunju/articles/h11453

風呂キャンセル界隈|ふろキャンセルかいわい|the skip-the-bath crowd|friends
A joke about being too tired to bathe tonight. People now swap in other words before キャンセル界隈. Someone who says it every day may be worn out, so be gentle.
e: 疲れたから、今日は{風呂キャンセル界隈}で。|つかれたから、きょうはふろキャンセルかいわいで。|I'm worn out, so I'm joining the skip-the-bath crowd tonight.
e: 雨だから、外出{キャンセル界隈}です。|あめだから、がいしゅつキャンセルかいわいです。|It's raining, so I'm in the not-going-out crowd.
l: J-CASTニュース|https://www.j-cast.com/2025/01/26500869.html

秒で|びょうで|in no time|friends
"In seconds." Nobody is timing it.
e: 布団に入ったら、{秒で}寝た。|ふとんにはいったら、びょうでねた。|I fell asleep the second I got into bed.
e: チケット、{秒で}売り切れた。|チケット、びょうでうりきれた。|The tickets sold out in no time.

語彙力|ごいりょく|"I have no words"|friends
It really means "vocabulary". Fans say they've lost theirs when something is so good that all they can write is やばい.
e: やばい、すごい、好き。{語彙力}、失った。|やばい、すごい、すき。ごいりょく、うしなった。|Wow, amazing, love it. I've lost the ability to speak.
e: 良すぎて、{語彙力}がなくなる。|よすぎて、ごいりょくがなくなる。|It's so good that words fail me.

親ガチャ|おやガチャ|the parent lottery|care
ガチャ is a capsule-toy machine, or a random draw in a game: you can't choose your parents. The word comes up in serious talk about luck and inequality, and it can hurt parents who hear it.
e: 「{親ガチャ}」という言葉について、授業で話し合った。|「おやガチャ」ということばについて、じゅぎょうではなしあった。|We discussed the phrase "parent lottery" in class.
e: 母に「{親ガチャ}」と言ったことを、後悔している。|ははに「おやガチャ」といったことを、こうかいしている。|I regret saying "parent lottery" to my mother.
l: ニコニコ大百科|https://dic.nicovideo.jp/a/親ガチャ

ステマ|ステマ|hidden advertising|any
Short for ステルスマーケティング: paid praise made to look like an ordinary opinion. Japan has restricted it by law since October 2023, so honest posts are marked PR or 広告.
e: あの口コミ、{ステマ}っぽいね。|あのくちコミ、ステマっぽいね。|That review looks like hidden advertising.
e: {ステマ}じゃなくて、本当に好きなんです。|ステマじゃなくて、ほんとうにすきなんです。|This isn't an ad. I really do love it.
`;

export type Tone = "any" | "friends" | "care";
export interface SlangEx { pre: string; w: string; post: string; jp: string; kana: string; en: string }
export interface Slang { w: string; r: string; m: string; tone: Tone; x: string; ex: SlangEx[]; link?: { name: string; url: string } | null }
export const TONES: Record<Tone, string> = { any: "Everyday word", friends: "Friends and online", care: "Use with care" };

export const SLANG: Slang[] = RAW.trim().split(/\n\s*\n/).map(b => {
  const ls = b.split("\n");
  const head = ls.shift()!.split("|");
  const ex = ls.filter(l => l.startsWith("e: ")).map(l => {
    const [s, kana, en] = l.slice(3).split("|"); const [, pre, w, post] = s.match(/^(.*?)\{(.+?)\}(.*)$/)!;
    return { pre, w, post, jp: pre + w + post, kana, en };
  });
  const l = ls.find(x => x.startsWith("l: "))?.slice(3).split("|");
  return { w: head[0], r: head[1], m: head[2], tone: head[3] as Tone, x: ls.filter(x => !/^[el]: /.test(x)).join(" "), ex, link: l && (l[1] ? { name: l[0], url: l[1] } : null) };
});

export const PER_WEEK = 6;
/** Monday (this device's time) of the week `back` weeks ago. */
export function monday(back = 0, now = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 7 * back); return d;
}
/** The six words for a week. The list starts on 28 December 2026 and begins again once every word has had its turn. */
export function weekWords(mon = monday()): Slang[] {
  const n = Math.ceil(SLANG.length / PER_WEEK), k = Math.round((mon.getTime() - new Date(2026, 11, 28).getTime()) / (7 * 864e5));
  const i = ((k % n) + n) % n; return SLANG.slice(i * PER_WEEK, (i + 1) * PER_WEEK);
}

/** Places to read real net Japanese. `lv` is roughly the level where it starts to be fun. */
export const PLACES: { name: string; url: string; lv: string; x: string }[] = [
  { name: "NHK やさしいことばニュース", url: "https://news.web.nhk/news/easy/", lv: "N4", x: "News in easy Japanese with readings. It may ask you to register for NHK ONE first." },
  { name: "Hiragana Times", url: "https://hiraganatimes.com/", lv: "N3", x: "A magazine in Japanese and English, with a column on new expressions." },
  { name: "デイリーポータルZ", url: "https://dailyportalz.jp/", lv: "N3", x: "Silly experiments and small discoveries, in relaxed, chatty Japanese." },
  { name: "ロケットニュース24", url: "https://rocketnews24.com/", lv: "N2", x: "Writers try things out and tell you about it. Good for a casual first-person voice." },
  { name: "ねとらぼ", url: "https://nlab.itmedia.co.jp/", lv: "N2", x: "What people are talking about online, from the publisher ITmedia. Start with the headlines." },
  { name: "withnews", url: "https://withnews.jp/", lv: "N2", x: "The Asahi Shimbun's site for stories that start from questions on social media." },
  { name: "毎日ことばplus", url: "https://salon.mainichi-kotoba.jp/", lv: "N2", x: "Newspaper proofreaders on tricky words, and polls on how people really use them." },
  { name: "ことば研究館", url: "https://kotoba.ninjal.ac.jp/", lv: "N2", x: "The national language institute answers everyday questions about Japanese." },
  { name: "三省堂「今年の新語」", url: "https://dictionary.sanseido-publ.co.jp/shingo/2026/", lv: "N1", x: "Dictionary editors choose the new words of the year and write real definitions for them." },
  { name: "KAI-YOU", url: "https://kai-you.net/", lv: "N1", x: "News on pop and net culture: music, anime, creators and memes." },
  { name: "ニコニコ大百科", url: "https://dic.nicovideo.jp/", lv: "N1", x: "Look up any meme. Users write it, so check facts elsewhere, and some pages cover adult topics." },
];
