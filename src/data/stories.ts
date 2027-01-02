import type { Line } from "../lib/subs";

// Short original graded stories, so the reader has something to open offline.
export interface Story { id: string; title: string; level: string; lines: Line[] }
const L = (jp: string, en: string): Line => ({ jp, en });

export const STORIES: Story[] = [
  { id: "story-konbini", title: "朝のコンビニ", level: "N4", lines: [
    L("ケンさんは毎朝七時に起きます。", "Ken gets up at seven every morning."),
    L("顔を洗ってから、近くのコンビニに行きます。", "After washing his face, he goes to the convenience store nearby."),
    L("コンビニの店員さんは、いつも元気に「おはようございます」と言います。", "The clerk always says \"good morning\" cheerfully."),
    L("ケンさんはおにぎりを二つとお茶を買います。", "Ken buys two rice balls and some tea."),
    L("「温めますか」と聞かれましたが、おにぎりなので「大丈夫です」と答えました。", "He was asked \"Shall I heat it up?\", but since it was onigiri he said \"No, thanks.\""),
    L("ある朝、財布を家に忘れてしまいました。", "One morning, he left his wallet at home."),
    L("困っていると、店員さんが「スマホで払えますよ」と教えてくれました。", "While he stood there stuck, the clerk told him, \"You can pay with your phone.\""),
    L("ケンさんはほっとしました。", "Ken was relieved."),
    L("次の日、ケンさんはお礼にお菓子を持って行きました。", "The next day, Ken brought some sweets as thanks."),
    L("店員さんは少し驚いて、笑いながら「ありがとうございます」と言いました。", "The clerk was a little surprised and thanked him with a laugh."),
    L("それから二人は、毎朝少しずつ話すようになりました。", "After that, the two of them began to chat a little every morning."),
  ] },
  { id: "story-ame", title: "雨の日の約束", level: "N4", lines: [
    L("土曜日、ミナさんは友達と映画を見に行く約束をしていました。", "On Saturday, Mina had plans to see a film with a friend."),
    L("でも、朝起きると外はひどい雨でした。", "But when she woke up, it was pouring outside."),
    L("「どうしよう。駅まで歩いたら、びしょびしょになっちゃう。」", "\"What should I do? If I walk to the station, I'll get soaked.\""),
    L("ミナさんは友達にメッセージを送りました。", "Mina sent her friend a message."),
    L("「雨がすごいけど、本当に行く？」", "\"The rain is crazy. Are we really going?\""),
    L("すぐに返事が来ました。「映画館は駅の中にあるから、大丈夫だよ。」", "A reply came right away: \"The cinema is inside the station, so it's fine.\""),
    L("ミナさんは長靴をはいて、大きい傘を持って出かけました。", "Mina put on her rain boots, took a big umbrella and went out."),
    L("駅に着いたとき、友達はもう待っていました。", "When she got to the station, her friend was already waiting."),
    L("映画はとても面白くて、二人とも最後に少し泣いてしまいました。", "The film was really good, and they both ended up crying a little at the end."),
    L("映画館を出ると、雨はもうやんでいて、空に虹が出ていました。", "When they came out of the cinema, the rain had stopped and there was a rainbow in the sky."),
    L("「雨の日も悪くないね」と友達が言いました。", "\"Rainy days aren't so bad,\" her friend said."),
  ] },
  { id: "story-shokuba", title: "新しい職場", level: "N3", lines: [
    L("四月から、ユウタさんは東京の会社で働くことになりました。", "From April, Yuta was to start working at a company in Tokyo."),
    L("初日は緊張して、前の晩はあまり眠れませんでした。", "He was nervous about the first day and barely slept the night before."),
    L("会社に着くと、部長が「よく来てくれましたね」と迎えてくれました。", "When he arrived, the manager welcomed him: \"We're glad you're here.\""),
    L("自己紹介のとき、声が小さくなってしまいましたが、みんな優しく拍手してくれました。", "His voice went quiet during his self-introduction, but everyone clapped kindly."),
    L("隣の席の先輩は、パソコンの使い方を丁寧に教えてくれました。", "The senior colleague at the next desk carefully showed him how to use the computer."),
    L("「分からないことがあったら、遠慮しないで聞いてね」と先輩は言いました。", "\"If there's anything you don't understand, don't hesitate to ask,\" the senior said."),
    L("お昼には、みんなで近くの定食屋に行きました。", "At lunch, everyone went to a set-meal restaurant nearby."),
    L("仕事の話だけでなく、趣味や週末の話もして、少し緊張がほぐれました。", "They talked not only about work but about hobbies and weekends too, and his nerves eased a little."),
    L("午後は会議の資料をコピーしたり、メールを確認したりしました。", "In the afternoon he copied documents for a meeting and checked his email."),
    L("帰りの電車の中で、ユウタさんは「明日も頑張ろう」と思いました。", "On the train home, Yuta thought, \"I'll do my best tomorrow too.\""),
    L("新しい生活は大変そうですが、楽しみでもあります。", "His new life looks tough, but he's also looking forward to it."),
  ] },
];
