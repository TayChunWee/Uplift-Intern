// 任务结束后，每个村落去向的一句话（评估表的附件）。按这个村最常把礼物认成什么来选；none = 一件都没收到过（新手常常只投一两个村，所以要有六句，和村子最多的时候一样多，才不会重样）。
// 文案为 AI 草稿。成功和失败的局都会用到，所以只写村里的小事，不提文明有没有成功。
export const EPILOGUES = {
  tool: [
    { en: 'They wrote instructions for everything. Some of the instructions are longer than the thing.', zh: '他们给每样东西都写了说明书。有的说明书比东西还长。', ja: '彼らはあらゆる物に説明書をつけた。物より長い説明書もある。' },
    { en: 'There is a sign at the gate: put things back where you found them.', zh: '村口立了块牌子：东西用完，放回原处。', ja: '村の入り口に札が立った。「使った物は元の場所に戻すこと」。' },
    { en: 'Their well is deeper than anyone else\'s. Mostly they wanted to see how deep it would go.', zh: '他们的井挖得比谁都深，主要是想看看能挖多深。', ja: '彼らの井戸はどの村より深い。どこまで掘れるか、見てみたかったらしい。' },
    { en: 'Other villages may borrow things from them. There is a form.', zh: '别的村可以来借东西。要先填一张表。', ja: 'ほかの村も物を借りられる。まず申請書を書くことになっている。' },
    { en: 'They opened a school. The first lesson is how to stand in line.', zh: '他们办了一所学校，第一课教怎么排队。', ja: '彼らは学校を開いた。最初の授業は、列の並び方だ。' },
    { en: 'They fix the lamp, take it apart to see why it works, and fix it again.', zh: '他们把灯修好，又拆开看它为什么会亮，然后再修好。', ja: '彼らは明かりを直し、なぜ灯るのか知りたくて分解し、また直している。' },
  ],
  toy: [
    { en: 'They made a holiday for the days that have no holiday.', zh: '他们定了一个节日，专门庆祝没有节日的日子。', ja: '彼らは、祝日のない日を祝うための祝日を作った。' },
    { en: 'Supper there is often late. The game is not over yet.', zh: '那里的晚饭常常推迟，因为比赛还没结束。', ja: 'あそこの夕食はよく遅れる。試合がまだ終わっていないからだ。' },
    { en: 'The children made up the rules. The adults are still learning them.', zh: '规则是孩子们定的，大人到现在还没学会。', ja: '決まりは子どもたちが作った。大人たちはまだ覚えきれていない。' },
    { en: 'There is a swing in their council hall.', zh: '他们的议事厅里挂着一架秋千。', ja: '彼らの集会所には、ぶらんこがひとつ下がっている。' },
  ],
  weapon: [
    { en: 'They built three walls. The third one is there because of the second.', zh: '他们修了三道围墙。第三道防的是第二道。', ja: '彼らは壁を三重に築いた。三番目の壁は、二番目の壁に備えたものだ。' },
    { en: 'People there greet each other by comparing what they are holding.', zh: '那里的人见了面，先看看对方手里拿的是什么。', ja: 'あそこの人々は、会うとまず互いが手にしている物を見比べる。' },
    { en: 'They keep a list of who to fight next. It is alphabetical.', zh: '他们有一张名单，写着接下来跟谁打，按笔画排的。', ja: '次に戦う相手の名簿がある。五十音順だ。' },
    { en: 'Every weapon there has a name. It took them longer to name the children.', zh: '那里的每件武器都有名字。孩子的名字是后来才想到要起的。', ja: '武器にはひとつ残らず名前がある。子どもに名前をつけることは、あとになって思いついた。' },
  ],
  relic: [
    { en: 'They wave at the sky every morning. You have missed most of them.', zh: '他们每天早上朝天上挥手。大多数时候你没看见。', ja: '彼らは毎朝、空に手を振っている。君はほとんど気づいていない。' },
    { en: 'Everything you sent is still there. Unused, and very well dusted.', zh: '你送的东西都还在。一次也没用过，擦得很干净。', ja: '贈り物は全部残っている。一度も使われず、ほこりひとつない。' },
    { en: 'They built it a house. They sleep outside.', zh: '他们给它盖了一座房子，自己睡在外面。', ja: '彼らはそれのために家を建てた。自分たちは外で寝ている。' },
    { en: 'Their history starts on the day you arrived.', zh: '他们的历史，是从你来的那天开始记的。', ja: '彼らの歴史は、君が来た日から始まっている。' },
  ],
  none: [
    { en: 'You never sent them anything. They asked once.', zh: '你从来没给过他们什么。他们问过一次。', ja: '彼らには何も贈らなかった。一度だけ、たずねられた。' },
    { en: 'They always thought the other villages were making it up.', zh: '他们一直以为，天上的事是别的村编出来的。', ja: '空の話は、ほかの村の作り話だとずっと思っていた。' },
    { en: 'They put out a basket for whatever falls from the sky. So far, rain.', zh: '他们摆了个筐，接天上掉下来的东西。到现在接到的都是雨。', ja: '空から降ってくるものを受けるかごを出してある。今のところ、雨しか入っていない。' },
    { en: 'They kept a spot clear in the square, just in case. The children nap there.', zh: '他们在村子中间留了一块空地，以防万一。现在是孩子们在那儿午睡。', ja: '念のため、村の真ん中に場所をあけてある。今は子どもたちの昼寝場所だ。' },
    { en: 'They got by on their own. Nobody told them that was unusual.', zh: '他们靠自己过下来了。没人告诉他们，这其实很少见。', ja: '彼らは自分たちだけでやってきた。それが珍しいことだとは、誰も教えなかった。' },
    { en: 'They have a word for you. It also means weather.', zh: '他们有一个词专门用来称呼你，也用来称呼天气。', ja: '彼らには君を指す言葉がある。天気を指すときも同じ言葉を使う。' },
  ],
};
