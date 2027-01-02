// Scripted role-play scenes: these work offline. With an API key, the same scene can run as a free conversation.
export interface Step { them: string; kana: string; en: string; cue: string; say: string[]; keys: string[] }
export interface Scene { id: string; icon: string; title: string; where: string; level: string; role: string; steps: Step[] }

const st = (them: string, kana: string, en: string, cue: string, say: string[], keys: string[]): Step => ({ them, kana, en, cue, say, keys });

export const SCENES: Scene[] = [
  { id: "bus", icon: "🚌", title: "A seat on the bus", where: "On a crowded bus", level: "N4",
    role: "an elderly passenger on a crowded city bus. The learner may offer their seat or ask about stops.",
    steps: [
      st("すみません、この バスは 駅に 行きますか。", "すみません、このバスはえきにいきますか。", "Excuse me, does this bus go to the station?", "Say yes, it goes there, about three stops.", ["はい、行きますよ。三つ目です。", "はい、駅に行きます。三つ目のバス停です。"], ["行き"]),
      st("ああ、よかった。立っているのは ちょっと 大変で…", "ああ、よかった。たっているのはちょっとたいへんで…", "Oh good. Standing is a bit hard for me…", "Offer your seat: please sit here.", ["よかったら、どうぞ座ってください。", "ここにどうぞ。座ってください。"], ["座"]),
      st("え、いいんですか。ありがとうございます。", "え、いいんですか。ありがとうございます。", "Oh, are you sure? Thank you.", "Say it's no problem, you get off soon anyway.", ["大丈夫です。私もすぐ降りますから。", "いえいえ、次で降りるので大丈夫です。"], ["大丈夫", "降り"]),
      st("ご親切に どうも。駅に 着いたら 教えて もらえますか。", "ごしんせつにどうも。えきについたらおしえてもらえますか。", "That's kind of you. Could you tell me when we reach the station?", "Agree: sure, you'll let them know.", ["はい、着いたら教えますね。", "もちろんです。着いたらお知らせします。"], ["教え", "知らせ"]),
    ] },
  { id: "dir", icon: "🗺️", title: "Asking for directions", where: "On the street", level: "N5",
    role: "a friendly local on the street. The learner is looking for the nearest station or a shop.",
    steps: [
      st("どうしましたか。", "どうしましたか。", "Is everything all right?", "Say excuse me, you're looking for the station.", ["すみません、駅を探しているんですが。", "すみません、駅はどこですか。"], ["駅"]),
      st("駅ですか。この 道を まっすぐ 行って、二つ目の 信号を 右です。", "えきですか。このみちをまっすぐいって、ふたつめのしんごうをみぎです。", "The station? Go straight down this road and turn right at the second light.", "Check: straight, then right at the second light?", ["まっすぐ行って、二つ目の信号を右ですね。", "二つ目の信号を右ですか。"], ["右"]),
      st("そうです。歩いて 五分ぐらいですよ。", "そうです。あるいてごふんぐらいですよ。", "That's right. It's about five minutes on foot.", "Thank them politely.", ["ありがとうございます。助かりました。", "どうもありがとうございました。"], ["ありがとう"]),
    ] },
  { id: "pharm", icon: "💊", title: "At the pharmacy", where: "Drugstore counter", level: "N4",
    role: "a pharmacist at a Japanese drugstore. Ask about symptoms and recommend medicine.",
    steps: [
      st("いらっしゃいませ。何か お探しですか。", "いらっしゃいませ。なにかおさがしですか。", "Welcome. Are you looking for something?", "Say you have a headache and a slight fever since yesterday.", ["昨日から頭が痛くて、少し熱があります。", "昨日から頭痛と少し熱があるんです。"], ["頭", "熱"]),
      st("そうですか。せきは 出ますか。", "そうですか。せきはでますか。", "I see. Do you have a cough?", "Say no cough, but your throat hurts a little.", ["せきは出ませんが、のどが少し痛いです。", "せきはないですけど、のどがちょっと痛いです。"], ["のど"]),
      st("では、この 薬が いいと 思います。一日 三回、食後に 飲んで ください。", "では、このくすりがいいとおもいます。いちにちさんかい、しょくごにのんでください。", "Then I'd suggest this medicine. Please take it three times a day, after meals.", "Confirm: three times a day after meals. Ask if it makes you sleepy.", ["一日三回、食後ですね。眠くなりますか。", "食後に三回ですね。眠くなりませんか。"], ["三回", "眠"]),
      st("少し 眠く なるかも しれないので、運転は しないで ください。", "すこしねむくなるかもしれないので、うんてんはしないでください。", "It may make you a little drowsy, so please don't drive.", "Say understood, you'll take it.", ["分かりました。これをください。", "分かりました。じゃあ、これにします。"], ["分かり"]),
    ] },
  { id: "hotel", icon: "🏨", title: "Hotel check-in", where: "Front desk", level: "N4 · keigo",
    role: "a hotel receptionist using polite keigo. The learner is checking in.",
    steps: [
      st("いらっしゃいませ。ご予約の お名前を お願いいたします。", "いらっしゃいませ。ごよやくのおなまえをおねがいいたします。", "Welcome. May I have the name on the reservation?", "Say you have a reservation under your name (use any name).", ["予約しているスミスです。", "スミスで予約しています。"], ["予約"]),
      st("スミス様ですね。二泊で ございますね。", "スミスさまですね。にはくでございますね。", "Mr/Ms Smith. That's two nights, correct?", "Say yes, and ask what time breakfast is.", ["はい、そうです。朝ご飯は何時からですか。", "はい。朝食は何時からですか。"], ["朝"]),
      st("朝食は 七時から 十時まで、二階の レストランで ございます。", "ちょうしょくはしちじからじゅうじまで、にかいのレストランでございます。", "Breakfast is from 7 to 10 in the restaurant on the second floor.", "Ask if you can leave your luggage after check-out.", ["チェックアウトの後、荷物を預けてもいいですか。", "チェックアウトしたら、荷物を預かってもらえますか。"], ["荷物", "預"]),
      st("はい、フロントで お預かり いたします。", "はい、フロントでおあずかりいたします。", "Yes, we'll keep it at the front desk.", "Thank them.", ["ありがとうございます。よろしくお願いします。", "助かります。ありがとうございます。"], ["ありがとう"]),
    ] },
  { id: "job", icon: "💼", title: "Job interview", where: "Interview room", level: "N3 · keigo",
    role: "an interviewer at a Japanese company, formal and polite. Ask about background, motivation and strengths.",
    steps: [
      st("本日は お越しいただき、ありがとうございます。では、自己紹介を お願いします。", "ほんじつはおこしいただき、ありがとうございます。では、じこしょうかいをおねがいします。", "Thank you for coming today. Please introduce yourself.", "Introduce yourself formally: name, and that you've worked in IT for three years.", ["スミスと申します。IT業界で三年間働いております。よろしくお願いいたします。", "スミスと申します。三年間ITの仕事をしてまいりました。"], ["申"]),
      st("なぜ 弊社を 志望されたのですか。", "なぜへいしゃをしぼうされたのですか。", "Why did you apply to our company?", "Say you want to use your skills in Japan and your products interest you.", ["御社の製品に興味があり、日本で自分の経験を生かしたいと思ったからです。", "日本で経験を生かしたいと思い、御社を志望いたしました。"], ["御社", "生か"]),
      st("あなたの 強みは 何ですか。", "あなたのつよみはなんですか。", "What are your strengths?", "Say your strength is that you never give up on problems.", ["私の強みは、問題があっても最後まであきらめないところです。", "最後まであきらめないことが強みです。"], ["強み", "あきらめ"]),
      st("分かりました。何か 質問は ありますか。", "わかりました。なにかしつもんはありますか。", "I see. Do you have any questions?", "Ask politely what the team is like.", ["はい。チームの雰囲気について伺ってもよろしいでしょうか。", "チームはどんな雰囲気か、伺ってもよろしいですか。"], ["伺", "チーム"]),
    ] },
  { id: "boss", icon: "🏢", title: "Talking to your manager", where: "The office", level: "N3 · keigo",
    role: "the learner's manager (部長) at a Japanese office. The learner needs to ask for time off and report on work.",
    steps: [
      st("どうした？", "どうした？", "What's up?", "Ask if they have a moment now.", ["部長、今ちょっとよろしいでしょうか。", "今、お時間よろしいですか。"], ["よろしい"]),
      st("ああ、いいよ。", "ああ、いいよ。", "Sure.", "Ask to take next Friday off for a family matter.", ["来週の金曜日、家族の用事で休ませていただけないでしょうか。", "家族の用事があるので、来週の金曜日に休ませていただきたいのですが。"], ["休ませ"]),
      st("金曜日か。例の 資料は 間に合う？", "きんようびか。れいのしりょうはまにあう？", "Friday, huh. Will that document be ready in time?", "Say you'll finish it by Thursday.", ["はい、木曜日までに仕上げておきます。", "木曜日までに終わらせておきます。"], ["木曜日までに"]),
      st("じゃあ、いいよ。", "じゃあ、いいよ。", "Then that's fine.", "Thank them in a humble way.", ["ありがとうございます。よろしくお願いいたします。", "ありがとうございます。助かります。"], ["ありがとう"]),
    ] },
  { id: "event", icon: "🎪", title: "Event info desk", where: "Festival information tent", level: "N4",
    role: "staff at a festival information desk. Answer questions about times, places and lost items.",
    steps: [
      st("こんにちは。何か お困りですか。", "こんにちは。なにかおこまりですか。", "Hello. Can I help you?", "Ask what time the fireworks start.", ["花火は何時から始まりますか。", "すみません、花火は何時からですか。"], ["花火"]),
      st("七時半からです。川の 近くが よく 見えますよ。", "しちじはんからです。かわのちかくがよくみえますよ。", "From 7:30. You can see well near the river.", "Say also you lost your wallet. Ask if one has been handed in.", ["それと、財布をなくしてしまったんですが、届いていませんか。", "財布を落としたんですが、届いていますか。"], ["財布"]),
      st("どんな 財布ですか。", "どんなさいふですか。", "What kind of wallet is it?", "Describe it: small, black, leather.", ["小さくて黒い革の財布です。", "黒い革の小さい財布です。"], ["黒"]),
      st("あ、これですか。", "あ、これですか。", "Ah, is this it?", "Say yes, that's it, thank you so much.", ["はい、それです！本当にありがとうございます。", "それです！助かりました。"], ["それ"]),
    ] },
  { id: "konbini", icon: "🏪", title: "Returning an item", where: "Convenience store", level: "N4",
    role: "a convenience store clerk. The learner wants to exchange or return something.",
    steps: [
      st("いらっしゃいませ。", "いらっしゃいませ。", "Welcome.", "Say you bought this earlier, but the bottle was cracked.", ["すみません、さっきこれを買ったんですが、ボトルが割れていました。", "さっき買ったんですけど、割れていたんです。"], ["買", "割れ"]),
      st("大変 申し訳ございません。レシートは お持ちですか。", "たいへんもうしわけございません。レシートはおもちですか。", "We're very sorry. Do you have the receipt?", "Say yes, here it is.", ["はい、これです。", "はい、ここにあります。"], ["はい"]),
      st("新しい ものと 交換 いたしましょうか。", "あたらしいものとこうかんいたしましょうか。", "Shall I exchange it for a new one?", "Say yes please, exchange it.", ["はい、交換してください。", "お願いします。交換してもらえますか。"], ["交換"]),
    ] },
  { id: "small", icon: "☕", title: "Small talk with a colleague", where: "Office break room", level: "N3 casual",
    role: "a friendly coworker in the break room, speaking casually. Chat about the weekend and plans.",
    steps: [
      st("おつかれ！週末 何してた？", "おつかれ！しゅうまつなにしてた？", "Hey! What did you do at the weekend?", "Say (casually) you went hiking with friends.", ["友達と山に登ってきたよ。", "友達とハイキングに行ってた。"], ["友達"]),
      st("へえ、いいね！どこ 行ったの？", "へえ、いいね！どこいったの？", "Oh nice! Where'd you go?", "Say Mt Takao, it was crowded but fun.", ["高尾山。混んでたけど楽しかったよ。", "高尾山に行った。人が多かったけど、楽しかった。"], ["楽しかった"]),
      st("今度 一緒に 行こうよ。", "こんどいっしょにいこうよ。", "We should go together sometime.", "Agree: sure, let's go when it gets cooler.", ["いいね、涼しくなったら行こう。", "うん、涼しくなったら一緒に行こう！"], ["行こう"]),
    ] },
  { id: "city", icon: "🏛️", title: "At the city office", where: "Residents' counter", level: "N2",
    role: "a polite clerk at the residents' counter of a Japanese city office. The learner has just moved and needs to register their address.",
    steps: [
      st("本日は どのような ご用件でしょうか。", "ほんじつはどのようなごようけんでしょうか。", "What can we do for you today?", "Say you've moved here and want to register your new address.", ["引っ越してきたので、転入届を出したいのですが。", "引っ越したので、住所変更の手続きをお願いします。"], ["引っ越"]),
      st("では、こちらの 用紙に ご記入ください。本人確認書類は お持ちですか。", "では、こちらのようしにごきにゅうください。ほんにんかくにんしょるいはおもちですか。", "Please fill in this form. Do you have some identification?", "Say you have your residence card, and ask if that's enough.", ["はい、在留カードがあります。これで大丈夫ですか。", "在留カードを持っています。これでいいですか。"], ["在留カード"]),
      st("はい、結構です。三十分ほど かかりますが、よろしいですか。", "はい、けっこうです。さんじゅっぷんほどかかりますが、よろしいですか。", "Yes, that's fine. It will take about thirty minutes. Is that all right?", "Say that's fine, and ask where you should wait.", ["はい、大丈夫です。どこで待てばいいですか。", "構いません。どちらで待てばいいでしょうか。"], ["待"]),
      st("番号で お呼びしますので、あちらで お待ちください。", "ばんごうでおよびしますので、あちらでおまちください。", "We'll call you by number, so please wait over there.", "Say you understand and thank them.", ["分かりました。ありがとうございます。", "分かりました。よろしくお願いします。"], ["分かり"]),
    ] },
  { id: "call", icon: "📞", title: "Taking a call at work", where: "Your office phone", level: "N2 · keigo",
    role: "a client, Sato from Midori Shoji, phoning the learner's office and asking for the learner's colleague Tanaka, who is out. Speak business keigo.",
    steps: [
      st("いつも お世話に なって おります。みどり商事の 佐藤と 申します。", "いつもおせわになっております。みどりしょうじのさとうともうします。", "Hello, this is Sato from Midori Shoji.", "Return the set business greeting.", ["いつもお世話になっております。", "お世話になっております。"], ["世話"]),
      st("恐れ入りますが、田中様は いらっしゃいますか。", "おそれいりますが、たなかさまはいらっしゃいますか。", "Excuse me, is Mr/Ms Tanaka there?", "Apologise and say Tanaka is away from their desk. No さん: Tanaka is on your side.", ["申し訳ございません。田中はただいま席を外しております。", "申し訳ございません。田中は今、席を外しております。"], ["外し"]),
      st("そうですか。何時ごろ お戻りに なりますか。", "そうですか。なんじごろおもどりになりますか。", "I see. Around what time will they be back?", "Say around three, and offer to have Tanaka call back.", ["三時ごろ戻る予定です。戻り次第、お電話いたしましょうか。", "三時ごろには戻ります。折り返しお電話するように伝えましょうか。"], ["三時"]),
      st("お手数ですが、お願い できますか。", "おてすうですが、おねがいできますか。", "Sorry to trouble you, but could you do that?", "Say certainly, and ask for their number just in case.", ["かしこまりました。念のため、お電話番号を伺ってもよろしいでしょうか。", "承知いたしました。念のため、お電話番号をお願いできますか。"], ["番号"]),
    ] },
  { id: "meeting", icon: "📊", title: "Giving your view in a meeting", where: "Project meeting", level: "N1",
    role: "the chair of a project meeting at a Japanese company, asking the learner for an opinion about a new booking system. Formal but friendly.",
    steps: [
      st("それでは、新しい 予約システムに ついて、ご意見を お願いします。", "それでは、あたらしいよやくシステムについて、ごいけんをおねがいします。", "Now, please tell us what you think about the new booking system.", "Say you're broadly in favour, but the cost worries you a little.", ["基本的には賛成ですが、費用の面が少し心配です。", "反対というわけではないのですが、費用が気になります。"], ["費用"]),
      st("なるほど。具体的には、どのような 点でしょうか。", "なるほど。ぐたいてきには、どのようなてんでしょうか。", "I see. What exactly concerns you?", "Say that last time, costs went well over the estimate.", ["前回は、費用が見積もりを大きく上回ってしまいました。", "前回、予算を大幅に超えてしまった点です。"], ["前回"]),
      st("確かに そうでしたね。では、どう 進めれば いいと お考えですか。", "たしかにそうでしたね。では、どうすすめればいいとおかんがえですか。", "That's true. So how do you think we should go about it?", "Taking last time into account, suggest starting small.", ["前回の反省を踏まえて、まずは小さく始めてはいかがでしょうか。", "前回の結果を踏まえ、一部の店舗から始めるのがいいと思います。"], ["踏まえ"]),
      st("いいですね。では、来週までに 案を まとめて いただけますか。", "いいですね。では、らいしゅうまでにあんをまとめていただけますか。", "Good idea. Could you put together a proposal by next week?", "Accept, and say you'll share it as soon as it's ready.", ["承知しました。まとまり次第、共有いたします。", "承知いたしました。でき次第、お送りします。"], ["次第"]),
    ] },
];
export const SCENE_BY_ID = Object.fromEntries(SCENES.map(s => [s.id, s]));
