# 「かずの すごろく」を充実させるために足すもの：TOP3（2026-12-09）

調査日：2026-12-09。対象は main の現行ソース（9222c35）の `src/js/89-sugoroku.js`、ポケモンシール・あいぼう・島のコード（`04-pokemon.js`・`88-rewards.js`・`02-store.js`）、過去の調査メモ（2026-09-22・09-26・12-08）です。
アプリは変更していません。

確認の方法：

- iPad 横向き（1024×768）で、30マスのすごろくを実際に開いて大きさを測りました。
- 端末内の仮の状態（2か月半ほど続けた子：シール50枚、あいぼうはピカチュウ）で、ポケモンのマスとなかよしハートの様子を見ました。

実際のお子さんの記録や遊ぶ様子は見ていません。

## 結論

| 順位 | 足すもの | 子どもにとっての体験 | 今のすごろくにない部分 |
|---|---|---|---|
| 1 | **ねらって とまろう**（サイコロ2つから1つ選ぶ × 自分のポケモンのマス） | サイコロを2つ振り、どちらで進むかを自分で決める。ちょうど止まると、そのマスにいる自分のポケモンが仲間になって、うしろをついてくる | **自分で決める場面**。今は振ってタップするだけ。50枚のシールのうち、出てくるのは毎回同じ2〜3匹 |
| 2 | **たしざん サイコロと 50マス・100マスの すごろく**（10とびの はしご） | サイコロ2つの目をたして、とまるマスを先に当てる。たての はしごで「10 すすむ」。段ごとに、島のその場所に置いたポケモンがいる | 足し算と「10のまとまり」。今は1つのサイコロで30まで、数え足しだけ |
| 3 | **おうちのひとと もっと あそぶ** | 子どもが家族のコマを自分のポケモンから選んであげる。家族の番には、家族だけに小さな「声かけ」が出る | 家族と遊ぶとき、算数の会話を引き出すしかけ |

どの案も足すだけです。今の「1つのサイコロで20・30マス」の遊び方、ホームの入口、星・シール・確かめの判定は変えません（[変更は「足す」形で] の方針どおり）。
すごろくから星やシールは出しません。今と同じく、もらえるのは きのみ（1日の上限内）と なかよしハートだけです。

順位の根拠は次の5つです。

- 研究の強さ
- 遊びの中心のしかけそのものが算数になっているか
- 今の機能では埋まっていない部分の大きさ
- ポケモンシールとのつながりの深さ
- 制作の負担

## 今のすごろくで分かったこと

| 気づいたこと | どこで確かめたか |
|---|---|
| **遊ぶ間、子どもが決めることが無い。**「サイコロを ふる」を押し、光っているマスを順にタップするだけ。光っているマスがそのまま答えになっている | `89-sugoroku.js` の `showNext`（282行） |
| **特別なマスが毎回同じ場所にある。**20マスならジャンプは3と12、戻るは9と17、ポケモンは6と14。何回遊んでも同じ盤 | `BOARDS`（33行） |
| **ポケモンのマスに出るのは、毎回同じ2〜3匹。**選び方が「マスの番号×7 を持っている枚数で割った余り」なので、シールの枚数が変わらない限り同じポケモンになる。仮の状態（50枚）では、30マスの盤で毎回 同じ3匹 | `pokeFor`（167行） |
| **ポケモンのマスは「会えたね」と言うだけ。**止まっても、何も残らない | `landed`（354行） |
| **なかよしハートがあるのは、ほぼ あいぼうだけ。**仮の状態では、ピカチュウが82問ぶん、ほかの49匹は全部0。ほかのポケモンは、島で きのみをあげない限り増えない | `Store.bond`、`Buddy.addBond` |
| **算数の伸びしろ。**サイコロは1つ、盤は30まで、進み方は1つずつの数え足しだけ。お子さんはもう たしざん・10より大きい数の段階 | `start` と `roll` |
| **盤の広さ（横向き）は 999×504px。**30マス（3段）だと1マス86px。5段（50マス）なら同じ86pxで入る。10段（100マス）だと1マス約45pxで、指でタップするには小さめ。縦向きなら約62px | ブラウザで実測 |

まとめると、今のすごろくは研究どおり「横一列の数字マスを、次の数から数えて進む」形にはなっています。

楽しさの面では、次の3つが足りません。

- **選ぶこと**：遊びの中で自分が決める場面が無い。
- **毎回の違い**：何回遊んでも同じ盤になる。
- **ポケモンの意味**：ポケモンのマスに止まっても、何も残らない。

算数の面では、お子さんの今の段階（足し算・20までの数）に対して簡単すぎる、という点もあります。

## 1位：ねらって とまろう

### 子どもの体験

始める前の画面に「サイコロ：1つ／2つから えらぶ」が加わります。1つを選べば、今までと同じ遊び方です。

1. 盤には、毎回ちがう場所に、自分のシールのポケモンが3〜5匹いる。持っている50匹から毎回選び直すので、遊ぶたびに会えるポケモンが変わる。
2. サイコロを2つ振る（例：2と5）。
3. どちらかのサイコロをタップすると、その数だけ進んだ道すじが盤の上にうすく光る。とまるマスと、そこにいるポケモンが分かる。もう一方のサイコロをタップすれば、そちらの道すじに切り替わる。
4. 「これで すすむ」を押し、今までと同じように次のマスから1つずつタップして進む（数え足しはそのまま残る）。
5. ポケモンのマスに**ちょうど**止まると、そのポケモンが仲間になって自分のコマのうしろをついて歩き、なかよしハートが1問ぶん増える。
6. ゴールでは、ついてきたポケモンを並べて「3びき つれて きたね」と数える。家族と遊んだときは、2人の列を並べて「どっちが おおい？」も見る。

決めておくこと：

- まちがいは無い。どちらを選んでも、ふつうに進むだけ。止まれなかったポケモンは、その場に残っていて次の番でもねらえる。
- かずぴょんも選んで進む。ときどき、ポケモンに止まれない方を選ぶ。
- 「あと いくつで ピカチュウ？」は問題として出さない。道すじが光ることで、自分で見比べて決められる。
- 戻るマスも、ねらう対象になる。目がどちらも小さいと戻るマスに止まってしまう、という読みが生まれる。
- ハートは、1回の すごろくで多くても3〜5問ぶん。あいぼうの「一緒に解いた問題の数」より、ずっと小さい量にとどめる。

### 算数として何をしているか

- **数え足しの比較**：今のマスから、2つの数ぶん先を比べる（「7から2なら9、5なら12」）。
- **あと いくつ（たし算の逆）**：ポケモンが10にいて自分が7なら、3がほしい。これは「10の おともだち」「いくつと いくつ」と同じ考え方を、盤の上で使う場面です。
- **見て確かめる手立て**：道すじが光るので、数えられない子は光ったマスを指で数えて確かめられる。答えを見せるのではなく、自分で見比べて正解に着ける形で、アプリの方針どおりです。

### 研究の裏付け

- **遊びのしかけと学ぶことを一体にする**：かけ算・わり算のゲームで、学ぶ内容を戦い方そのものにした版は、問題を差しはさむだけの版より学びが大きかった。自由時間には約7倍長く遊ばれた（7〜11歳）。[Habgood & Ainsworth, 2011](https://shura.shu.ac.uk/3556)
  - ただし後の追試では、やる気の差は再現されなかった。この案では「楽しさが必ず増える」とまでは言いません。根拠は「算数を差しはさまない設計にできる」という点にとどめます。
- **選べることが学びとやる気を上げる**：算数のコンピューターゲームで、学習内容と関係のない小さな選択（コマの絵など）を与えるだけでも、やる気・取り組みの深さ・学んだ量が上がった。[Cordova & Lepper, 1996](https://www.kellogg.northwestern.edu/academics-research/research/detail/1996/intrinsic-motivation-and-the-process-of-learning-beneficial-effects/)
  - この案の選択は、算数そのものの選択なので、さらに強く結びつきます。
- **「多い方を選んで進む」ゲームの前例**：The Number Race は、2つの数の大きさを比べて進むゲームで、低所得家庭の幼稚園児53人に試された。[Wilson ら, 2009](https://typeset.io/pdf/effects-of-an-adaptive-game-intervention-on-accessing-number-1ka6r5uncw.pdf)
  - 低い数の力の子30人の比較研究では、数の比較は伸びたが、ほかの力への広がりは小さかった。[Räsänen ら, 2009](https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........6c81f5e7a72cf7615d2acb09ad2f4d41)
- **進み方は数え足しのまま**：今のマスの次から数えて進む方法で学びが大きかったことは、前回のとおりです。[Laski & Siegler, 2014](https://www.cmu.edu/dietrich/psychology/cs/research-teaching/docs/2013LaskiSieglerNumberBoardGames.pdf)
  - この案は、その「1つずつタップ」を残したまま、選ぶ場面を前に足すだけです。

### ポケモンシールとのつながり

- 持っている50匹すべてが、すごろくに出てくる可能性がある。今は毎回同じ2〜3匹。
- あいぼう以外のポケモンにも、なかよしハートが増える道ができる。今は、ほかの49匹が0のまま。
- 仲間になったポケモンは、ゴールで数えて終わり。シール・ボール・星は一切動かさない。くじ引きのように新しいポケモンが当たる形にはしない。

### 合う理由と限界

- 今のすごろくにいちばん足りない「自分で決める」を、算数の考え（どこに止まるか）で埋める案です。
- ポケモンシールとのつながりがいちばん深い案です。
- データの形は変わりません。仲間の列は1回の遊びの中だけで、保存するのは なかよしハート（今ある `bond`）だけです。
- 制作は中くらいです：サイコロ2つの表示、道すじの表示、ポケモンの置き方、列の表示、かずぴょんの選び方、回帰テスト。

限界：

- 選ぶ時間のぶん、1回が長くなります。目安は5分から7分ほど。
- 2つの目の差が小さいとき、どちらでも同じに見えて、選ぶ意味が薄くなります。
- 「選ぶすごろく」そのものの効果を調べた研究は見つかりませんでした。根拠は、ゲームと学びの一体化・選択の効果・数え足しの組み合わせです。

## 2位：たしざん サイコロと 50マス・100マスの すごろく

### 子どもの体験

たしざんを始めた子に、盤の選択肢が増えます（「もんだいを だそう」と同じく、たしざんの最初のレベルを始めると出ます）。

1. 盤は10マスずつの段を上から下へ並べる。1〜50（5段）が基本。
2. サイコロ2つの目を**たして**進む。目は今までと同じ点の並び。
3. 進む前に、とまるマスを**先に当てて**タップする（23にいて「4と3」なら30）。
4. 当たれば、コマはそのマスまで1つずつ跳んでいく。外れたら、今までどおり次のマスから1つずつタップして数え足しで進む（これがそのまま見て確かめるヒントになる）。
5. ところどころに「はしご」があり、まっすぐ下の段に下りる＝10すすむ（14→24）。まっすぐ上に上がる＝10もどる すべりだいもある。
6. 段ごとに、島の場所（そら・やま・もり・いけ・くさはら）の絵がある。子どもが島のその場所に置いたポケモンが、その段で待っている。

決めておくこと：

- 先に当てるのが難しいうちは、今までどおり1つずつ進んでよい（設定で選べる）。
- 「おおきい ほうから かぞえる」を、外れたときの2回目のヒントにする。大きい方の目を先にコマのところに置いて見せる。
- 100マスは縦向きのとき、または盤の今いるあたりを大きく見せられるようになってから。横向きでは1マスが約45pxで、タップには小さいため。

### 算数として何をしているか

- **2つの目のたし算**：点の並びを ぱっと見て、大きい方から数え足す（min 方略）。
- **20〜50の数の並びと、10のまとまり**：上から下に段が続くので、同じ列は「一の位が同じ、十の位が1つずつ増える」。はしごで「+10」をその目で見る。
- **数え足しから、たし算へ**：1つずつ数える（今の すごろく）から、とまるマスを先に当てる（暗算）へ、同じ盤の上で進める。外れたら1つずつに戻ればよい。

### 研究の裏付け

- **0〜100の盤は幼稚園児でも効く**：低所得家庭の幼稚園児が0〜100の すごろくを数え足しで遊ぶと、数直線の見積もり・数字の読み・数え足しの力が、1から数え直す遊び方より伸びた。盤を使わずに数字を練習しただけでは伸びなかった。[Laski & Siegler, 2014](https://kilthub.cmu.edu/articles/journal_contribution/Learning_from_number_board_games_you_learn_what_you_encode_/6616952)（要約：[CMU](https://www.cmu.edu/news/stories/archives/2013/november/nov19_kidscount.html)）
- **横一列の盤は、後の たし算の学びも助ける**：横一列の盤は効果があり、円形の盤では効果が出なかった。後に新しい たし算を学ぶ力にも差が出た。[Siegler & Ramani, 2009](https://www.cmu.edu/dietrich/psychology/cs/research-teaching/docs/SieglerBoardGamesCDPerp2009.pdf)
- **大きい方から数える方略は、幼児にも教えられる**：4〜5歳の多くは、いくつかの たし算のやり方を使い分けている。教えると、大部分の子が「大きい方から数え足す」やり方に移った。Siegler & Jenkins（1989）『How Children Discover New Strategies』
- **段は上から下へ**：100の表を上から下に数えた子は、下から上に数えた子より成績がよかった（主に1年生）。研究者は、上から下の並びが「10ずつ数える」ことを助けると述べている。[Concordia 大学の研究発表](https://www.eurekalert.org/news-releases/1003015)
- **メタ分析**：横一列の数字の すごろくの効果は、18研究で g=0.21 [0.08, 0.34]。小さいがはっきりしたプラス。[Nelson ら, 2025](https://researchconnect.buffalo.edu/en/publications/investigating-main-effects-and-moderators-of-linear-number-board-/)

### ポケモンシールとのつながり

- 島で「そら」に置いたポケモンは そらの段に、「いけ」に置いたポケモンは いけの段に出てくる。島の並べ方が、すごろくの盤に映る。
- 島にまだ置いていないときは、1位と同じく持っているシールから出す。
- 止まったときの扱い（仲間になる・ハートが1問ぶん）は1位と同じにする。

### 合う理由と限界

- お子さんの今の段階（たし算・20までの数）にちょうど合います。
- 1年生で習う「100までの かず」への橋渡しになります。
- 1位と同じサイコロ2つの表示を使い回せるので、1位のあとに作ると負担が下がります。

限界：

- 制作は大きめです：盤の配置・はしごの表示・先に当てるタップ・外れたときの切り替え・島の場所とのつなぎ。
- 50マスはサイコロ2つで、1人あたり約7回の番。かずぴょんの番も合わせて6〜8分ほどの見込みです。
- 100マスで、途中で やめて続きから遊べるようにするなら、保存データに1項目増えます。まずは50マスで、続きからは作らない想定です。

## 3位：おうちのひとと もっと あそぶ

### 子どもの体験

「おうちのひと」と遊ぶときだけ変わります。

1. 子どもが、家族のコマを自分のシールのポケモンから選んであげる（今は家族のコマは 🧑 の絵文字で決まっている）。
2. 家族の番には、盤の上の端に、家族だけが読む小さなカードが出る。読み上げはしない。例：
   - 「『つぎは なんばんに とまる？』と きいてみて」
   - 「『あと いくつで ゴール？』」
   - 「『どっちの サイコロが いい？ なんで？』」（1位の2つから選ぶ遊び方のとき）
   - 「ときどき わざと 1つ たりなく すすんで、きづくか みてみて」
3. カードは家族の番ごとに1枚。同じカードが続かないよう、その日の遊び方に合わせて選ぶ。

### 研究の裏付け

- **親と子で数のすごろくを遊ぶことに効果がある**：4歳児の親子162組の研究で、8週間ののち、親子で数の すごろくを遊んだ組だけが、何もしない組より約3点高かった。親だけが数の練習をした組には差がなかった。ただし差は、その後8週間で消えた。[Ribner ら, 2022](https://lrdc.pitt.edu/Departments/Communications/featured-briefs/Parent-child-Interaction-for-Early%20Math%20Intervention.cshtml)
- **すごろくは数の会話をいちばん引き出す**：低所得家庭33組で、数字の すごろくは、絵本や パズルより親子の数の会話が多かった。[Daubert ら, 2018](https://recyt.fecyt.es/index.php/BORDON/article/download/62452/40549/206201)
- **問いかけると、子どもは大きい数を口にする**：50組の親子（2〜4歳、ごっこ遊び）の研究で、親が問いかけたときの子どもの答えは、子どもから話し始めたときより大きい数を使っていた。ただ、ふだんの親の問いかけは少なかった。[Eason ら, 2021](https://dreme.stanford.edu/publication/prompting-young-childrens-numeracy-talk-in-play-the-role-of-parent-questions/)
  - ごっこ遊びでの研究で、すごろくでの研究ではありません。
- **研究の多くは「訓練を受けた大人」と一緒**：すごろくの研究のほとんどは、研究者や保育者が子どもと遊んでいる。[Ramani ら, 2012](https://kilthub.cmu.edu/articles/journal_contribution/Taking_It_to_the_Classroom_Number_Board_Games_as_a_Small_Group_Learning_Activity/6618383)
  - アプリだけで遊ぶより、家族が一緒のときに研究に近い形になります。カードは、家族をその「一緒に遊ぶ大人」に近づけるための手立てです。

### ポケモンシールとのつながり

- 家族のコマを自分のポケモンから選ぶこと自体が、シールを使う場面になります。
- 子どもが「おとうさんには リザードン」と決めてあげるのは、あいぼうを選ぶのと同じ楽しさを、家族に分けることになります。

### 合う理由と限界

- 制作は小さめです：家族のコマ選び、カードの文の一覧と選び方、表示の位置。
- 保存データは、家族のコマの選択を残すなら1項目増えます（残さなくても遊べます）。

限界：

- 効果は家族がカードを読んで実際に問いかけるかどうか次第です。
- Ribner らの研究でも、効果は遊ぶのをやめると消えています。続けて遊ぶ場面があってこその案です。

## 次点と、選ばなかったもの

| 候補 | 判断 |
|---|---|
| **光るマスを 消していく**（何回か遊んだら、次のマスを光らせず、まちがえたときだけ光らせる。または、ところどころ数字を「きり」で隠す） | 「数字に自分で注意を向けるほど学ぶ」という Laski & Siegler（2014）の考えに合う。今は光るマスが答えをそのまま見せている。ただ、それだけでは楽しさが増えにくいので、1位か2位を作るときの設定として入れるのがよい |
| **じぶんで すごろくを つくる**（ポケモンを好きなマスに置き、「ここは 3つ すすむ」を決める） | 作り手になる楽しさとシールの使い道はある。ただ、作り手になる遊びは「もんだいを だそう」を昨日足したばかり。研究も、作ることそのものの効果は弱い |
| **お正月の すごろく盤**（きせつの ぼうけん の お正月期間 12/26〜1/15 にだけ出る盤） | お正月に すごろくを遊ぶ習慣と重なり、時期としてはいちばん良い。中身は盤の絵の差し替えなので、1位を作るときに一緒に入れるのが現実的 |
| **まだ持っていないポケモンの かげ**（盤に かげが出て、止まると「◯◯の レベルを クリアすると なかまに なるよ」） | シールミッションへの橋渡しにはなる。ただ、遊びの途中で別の勉強へ誘う形になりやすく、すごろくを楽しむ場面に「宿題」が混ざる。入れるならゴールの画面だけ |
| **協力して ゴール**（あいぼうと2人で、雲が来る前に一緒にゴール） | 協力のゲームは幼児の協力的なふるまいを増やした（Bay-Hinitz ら, 1994、4〜5歳70人）。ただ、今のすごろくは「まけ」という言葉を使わず、相手が先に着いても最後まで遊べるので、負けのつらさの問題は小さい |
| すごろくで星・シール・ボールを出す | 採用しない。シールは「レベルをクリアした」の意味を保つ（`88-rewards.js` の冒頭の方針）。遊ぶこと自体へのごほうびは内発的なやる気を下げる、という Deci ら（1999、128研究）の結果とも合わない |
| くじ引きのように、止まると新しいポケモンが当たる | 採用しない。運で ごほうびが出る形は、幼児向けアプリの操作的な設計として問題になっている（Radesky ら, 2022） |

## 作るとしたら

1. 1位（ねらって とまろう）＋ 次点の「光るマスを消す」設定 ＋ お正月の盤の絵。お正月（12/26〜）に間に合わせるなら、ここまで。
2. 2位（たしざん サイコロと 50マス）。1位のサイコロ2つの表示を使い回す。
3. 3位（おうちのひと）。小さいので、1位か2位と一緒にしてもよい。

どの案も、新しい読み上げ文は音声データに未収録なので、端末の声で読まれます（これまでと同じ）。

## 出典

- Habgood, M. P. J., & Ainsworth, S. E. (2011). Motivating children to learn effectively: Exploring the value of intrinsic integration in educational games. *Journal of the Learning Sciences*. https://shura.shu.ac.uk/3556
- Cordova, D. I., & Lepper, M. R. (1996). Intrinsic motivation and the process of learning. *Journal of Educational Psychology, 88*(4), 715–730. https://www.kellogg.northwestern.edu/academics-research/research/detail/1996/intrinsic-motivation-and-the-process-of-learning-beneficial-effects/
- Wilson, A. J., Dehaene, S., Dubois, O., & Fayol, M. (2009). Effects of an adaptive game intervention on accessing number sense in low-SES kindergarten children. *Mind, Brain, and Education, 3*(4). https://typeset.io/pdf/effects-of-an-adaptive-game-intervention-on-accessing-number-1ka6r5uncw.pdf
- Räsänen, P. ら (2009). Computer-assisted intervention for children with low numeracy skills. https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........6c81f5e7a72cf7615d2acb09ad2f4d41
- Laski, E. V., & Siegler, R. S. (2014). Learning from number board games: You learn what you encode. *Developmental Psychology*. https://kilthub.cmu.edu/articles/journal_contribution/Learning_from_number_board_games_you_learn_what_you_encode_/6616952
- Siegler, R. S., & Ramani, G. B. (2009). Playing linear number board games—but not circular ones—improves low-income preschoolers' numerical understanding. *Journal of Educational Psychology*. https://www.cmu.edu/dietrich/psychology/cs/research-teaching/docs/SieglerBoardGamesCDPerp2009.pdf
- Siegler, R. S., & Jenkins, E. (1989). *How Children Discover New Strategies*. Erlbaum.（原典は未確認。後の研究での要約による）
- Concordia 大学 100の表を上から数える研究の発表：https://www.eurekalert.org/news-releases/1003015
- Nelson, G. ら (2025). Investigating main effects and moderators of linear number board games: A meta-analytic review. *Review of Educational Research*. https://researchconnect.buffalo.edu/en/publications/investigating-main-effects-and-moderators-of-linear-number-board-/
- Ribner, A. ら (2022). Exploring effects of an early math intervention: The importance of parent-child interaction. *Child Development*. https://lrdc.pitt.edu/Departments/Communications/featured-briefs/Parent-child-Interaction-for-Early%20Math%20Intervention.cshtml
- Daubert, E. N., Ramani, G. B., Rowe, M. L., Eason, S. H., & Leech, K. A. (2018). *Bordón*. https://recyt.fecyt.es/index.php/BORDON/article/download/62452/40549/206201
- Eason, S. H. ら (2021). Prompting young children's numeracy talk in play: The role of parent questions. *Journal of Experimental Child Psychology*. https://dreme.stanford.edu/publication/prompting-young-childrens-numeracy-talk-in-play-the-role-of-parent-questions/
- Ramani, G. B., Siegler, R. S., & Hitti, A. (2012). Taking it to the classroom: Number board games as a small group learning activity. *Journal of Educational Psychology, 104*(3), 661–672. https://kilthub.cmu.edu/articles/journal_contribution/Taking_It_to_the_Classroom_Number_Board_Games_as_a_Small_Group_Learning_Activity/6618383
- Bay-Hinitz, A. K., Peterson, R. F., & Quilitch, H. R. (1994). Cooperative games. *Journal of Applied Behavior Analysis, 27*, 435–446. https://pubmed.ncbi.nlm.nih.gov/7928788
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin*. https://pubmed.ncbi.nlm.nih.gov/10589297/
- Radesky, J. ら (2022). Prevalence and characteristics of manipulative design in mobile applications used by children. *JAMA Network Open*. https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/
