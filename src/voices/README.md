# 自然な日本語の声

このディレクトリには **VOICEVOX Nemo** で事前生成した日本語の音声が入っています。
音声提供元: [VOICEVOX Nemo](https://voicevox.hiroshiba.jp/nemo/)

アプリは事前生成した音声ファイルを再生します。API キー、クラウド音声サービス、
利用者の端末への音声合成モデルのインストールは不要です。選択した声を端末に保存すると、
次回からオフラインでも再生できます。

## クレジット・利用条件

**音声: VOICEVOX Nemo（女声1・女声2・男声1）**

この音声の利用には [VOICEVOX Nemo 利用規約](https://voicevox.hiroshiba.jp/nemo/term/) が適用されます。
生成音声はクレジットを明示して商用・非商用で利用できます。再利用・再配布の際も
「VOICEVOX Nemo」のクレジットを表示し、利用者に同規約の遵守を求めてください。
音声の機械学習への利用、権利侵害、著作情報を偽る利用などは同規約で禁止されています。
この音声ファイルには、アプリのプログラムと同じライセンスを一律に適用しないでください。

アプリの設定画面にも提供元と利用規約を表示します。音声合成モデルおよび
VOICEVOX ONNX Runtime は開発時だけ使用し、アプリには同梱していません。

## 再生成

Python 3.11 以降と、公式の VOICEVOX CORE 0.17.0 / Nemo 音声モデル 0.16.3 を使用します。
モデルの `n0.vvm` には Nemo の全話者が入っています。このアプリでは
女声1（style ID 10005）、女声2（10007）、男声1（10001）を使用します。

公式配布元:

- [VOICEVOX CORE 0.17.0](https://github.com/VOICEVOX/voicevox_core/releases/tag/0.17.0)
- [音声モデル 0.16.3](https://github.com/VOICEVOX/voicevox_vvm/releases/tag/0.16.3)
- [公式 Python サンプル](https://github.com/VOICEVOX/voicevox_core/tree/0.17.0/example/python)
- [モデルと話者 ID](https://github.com/VOICEVOX/voicevox_vvm/blob/0.16.3/README.md)

macOS Apple Silicon の例（他の OS では配布ファイル名を変更）:

```sh
python3 -m venv /tmp/math-youji-voicevox/venv
/tmp/math-youji-voicevox/venv/bin/python -m pip install \
  https://github.com/VOICEVOX/voicevox_core/releases/download/0.17.0/voicevox_core-0.17.0-cp310-abi3-macosx_11_0_arm64.whl \
  imageio-ffmpeg==0.6.0
curl -fL https://github.com/VOICEVOX/voicevox_core/releases/download/0.17.0/download-osx-arm64 \
  -o /tmp/math-youji-voicevox/download
chmod +x /tmp/math-youji-voicevox/download
/tmp/math-youji-voicevox/download --only onnxruntime models dict \
  --models-pattern n0.vvm --models-version 0.16.3 \
  --onnxruntime-version 1.17.3 -o /tmp/math-youji-voicevox/runtime

# 公式ダウンローダーで利用規約を確認してから実行する。
/tmp/math-youji-voicevox/venv/bin/python tools/generate-voices.py \
  --runtime /tmp/math-youji-voicevox/runtime
```

`phrases.json` はアプリの読み上げ文を集めたコーパスです。`text` は生成時に読む文、
`key` は全空白と末尾の句点・疑問符・感嘆符を取り除いた照合用文字列です。
新しい読み上げ文を追加したときはコーパスと音声を再生成してください。
音声が見つからない文には端末の日本語読み上げを使用します。

Playwright / Chromium を用意した開発環境で、コーパスの更新と画面操作からの照合ができます。

```sh
node tools/collect-speech.cjs
node tools/audit-speech.cjs
```

コーパスを更新してから上記の音声生成コマンドを実行し、`bash build.sh` で配布用ファイルを作成します。

生成済みの一文ごとの MP3 は OS の一時ディレクトリ内の `math-youji-voice-cache` に保存され、
再実行時は再利用されます（保存先は `--cache` で指定可能）。
キャッシュキーには文・話者 ID・生成設定を含みます。3 話者を並行生成し、
`--jobs 1 --threads 4` などでメモリ・CPU 使用量を調整できます。

変わった文だけを録り直すときは、いまの `manifest.json`・`phrases.json`・`.bin` を別のフォルダーに
写しておき、`--previous <フォルダー>` を付けます。文が同じクリップはそのまま使います。

### 文を足すだけのとき（`--add`）

いまの録音に無い文だけを録り、新しい `.bin` に入れます。前からある `.bin` はそのまま使うので、
利用者の端末は増えた分だけを読み込み、Git の履歴も増えた分だけ大きくなります。
3周目（しょうがっこうの さんすう）の文は2026-12-28に、それ以外の遊び・季節のイベント・ポケモンの
名前の文は2026-12-29に、この方法で足しました。

```sh
bash build.sh
node tools/collect-school-speech.cjs --write   # 3周目
node tools/collect-play-speech.cjs --write     # それ以外
/tmp/math-youji-voicevox/venv/bin/python tools/generate-voices.py \
  --runtime /tmp/math-youji-voicevox/runtime --add
bash build.sh
```

`collect-school-speech.cjs` は、3周目の問題を何千回も組み立て、画面でも操作して、読み上げる文を
1文ずつ集めます。`--write` を付けなければ何も書きかえず、未収録の文の数（`added`）を表示します。
`collect-play-speech.cjs` は、すごろく・季節のイベント・新しい遊び・からだで かぞえよう・本の復習・
冒険・レッスンなどを、時計を速めた画面で実際に遊び、読み上げた文を集めます。乱数で遊ぶので、
`--seed` を変えて何回か走らせると、めったに出ない文も集まります（`--seconds` で1つの遊びの長さ）。
数が入る文は、聞いた分から残りを補います。

ポケモンの名前と、数や場所が組み合わさる文（「ピカチュウを、木の実まで、歩かせよう」など）は、
まるごと録ると数が多すぎるので、部品に分けて録ります。アプリが部品をつないで1つの文にします
（`00-voice-packs.js` の `partsOf` と `join`）。

- 名前：556種すべてに「を・は・が・に・の・まで・と一緒に・には」を付けたもの。キーの最後は `、` です（`ピカチュウを、`）。
- 名前の前と後の言葉：`今度は、`・`木の実まで、歩かせよう` など。続きがある部品のキーは `、` で終わります。

数と日付の組み合わせも同じやり方です。部品は `と` と `がつ` の後でも切れます
（`すうじ11と、`＋`20のくらべ`、`くがつ、`＋`じゅうごにちまで`）。めったに出ない組み合わせまで録れるように、
`collect-play-speech.cjs` の `rare()` が、数・ものの数え方・くだもの・すごろくのマス・季節の行事の文を
すべて書き出します。数が入るせりふを新しく足したときは、ここにも足してください。

`、` のところでは短く息をつぎ、`、` のない所（「ピカチュウの」＋「ところだよ」）は詰めてつなぎます。
録音に無い言葉が1つでもあれば、その文は端末の声で読みます。`collect-play-speech.cjs` の `notSayable` に
文が出たら、部品が足りません。新しい名前入りのせりふを足したときは、これが空になるか確かめてください。

`collect-speech.cjs` は文章一覧を作り直すので、両方使うときは先に実行します。
文章一覧から消えた文があるときは `--add` は止まります。そのときは `--previous` で録り直します。

読みまちがいが見つかった文だけを録り直すときは、`READINGS` に読みを足し、`--add --redo '文のキー' …` を
使います。新しい録音は小さな別の `.bin` に入ります。前の録音は元のファイルに残りますが、もう鳴りません
（`manifest.json` の `retired`）。次に `--repack` したときに消えます。

### ファイルの大きさ

GitHub は 100 MiB を超えるファイルの push を受け付けません。そのため1つの声を、1つ 60 MiB 以下の
`.bin` に分けます。数は `generate-voices.py` が大きさから決めるので、文が増えれば自動で増えます。
60 MiB に収められないときは生成が失敗し、`src/voices/` に 60 MiB を超えるファイルがあれば
`build.sh` も失敗します（上限は `generate-voices.py` と `bundle-voices.cjs` の `MAX_FILE`。変えるときは両方）。

録り直さずに分け方だけをやり直すときは、次を使います。音声合成の準備は要りません。
クリップはバイト列のまま移し、変わっていないことも確かめます。

```sh
python3 tools/generate-voices.py --repack
```

使わなくなった `.bin` は「No longer used」と表示されます。コミットする前に消してください。

「れい」と「はち」は、かなのままだとエンジンが「例」や助詞の「は」と取りちがえます
（「いちとななで、はち」→わち）。`generate-voices.py` の `synthesis_text()` が、エンジンに渡すときだけ
「零」「ハチ」に置きかえます。`phrases.json` の文は変わりません。
フュ の音はエンジンにないので、「パフュートン」は「パヒュートン」と読ませています。
ほかに読みまちがえる言葉（「さんじはん」→サンジワン、「黄色」→オウショク など）は、同じファイルの
`READINGS` にあります。

### 圧縮

2026-12-29 までは 48 kbps の固定ビットレートでした。容量を減らすため、そのときの録音を VBR 品質7 に
圧縮し直しました（録り直しはしていません。約27%減）。これからの録音は、はじめから同じ形式になります。
圧縮をくり返すと音が悪くなるので、さらに小さくしたいときは録り直してください。

VBR の MP3 には、長さの情報（Xing ヘッダー）が必ず要ります。無いと Apple のデコーダーが長さを最大3割ほど
短く見積もり、Safari で文の終わりが切れるおそれがあります。`encode_mp3()` が付いているか確かめ、
`build.sh` も、付いていない録音があれば止まります。

## ファイル形式

- `manifest.json`: 声の表示名、ファイルの並び（`files`：名前・サイズ・SHA-256）、合計サイズ、一文ごとのバイト範囲。
  範囲は `files` を順につないだときの通し位置です。1つのクリップが2つのファイルにまたがることはありません。
- `nemo-*-<sha256 の先頭12桁>.bin`: 24 kHz / mono / 可変ビットレート（VBR 品質7）の独立した MP3 を連結。
  各クリップは完全な MP3 なので、manifest の範囲を切り出し Web Audio でデコードできます。
- `phrases.json`: 再生成用の文一覧。

アプリがメモリに持つ録音は合計 200MB までです（`00-voice-packs.js` の `MEMORY`）。それより大きい声は、
一部のファイルだけを持ち、ほかは必要になったときに端末の保存領域から読み直します。

ハッシュ付きのファイル名は更新前の音声キャッシュと混ざることを防ぎます。
音声合成では速さを 0.95 に設定し、声本来の高さと抑揚を維持しています。
