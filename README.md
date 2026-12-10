# リバーシ（WASM + Web Worker）

[GitHub Pagesでリバーシを遊ぶ](https://sskrc.github.io/leo-tom.github.io/)

[元のリバーシ](https://github.com/leo-tom/leo-tom.github.io/tree/91cab739c6d84bb0c010a956816ec3867c61c558/Reversi) を単独で動かせるようにしたものです。キャラクターボイスは A.I.VOICE2 TSUNOSE KOTONE、イラストは GPT-Image を使用しています。

## 起動

このディレクトリで次のコマンドを実行し、ブラウザーで http://localhost:8000/ を開きます。ビルド済みの board.wasm を同梱しています。

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

## 計算

各対局に専用の Worker を一つ割り当て、探索木を対局中保持します。探索先の選択、評価値の伝播、相手の手番中の先読み、時間制限は元のロジックを使います。WASM は8方向に挟める相手の石をビット演算で調べ、合法手だけの子局面を評価します。辺評価では元の8本の走査方向をそのまま使い、評価値は倍精度で計算します。候補を盤面の行・列順に戻して探索木へ渡します。

## 再ビルドと検証

リポジトリのルートで実行します。検証には Node.js と元コミットを含む Git 履歴が必要です。

~~~sh
npx --yes --package=assemblyscript@0.28.8 asc board.ts -O3 --runtime stub --noAssert -o board.wasm
node tests/equivalence.cjs
~~~

検証は固定シードで生成した対局を元版と比較します。両色の合法手・順序・候補の評価値・終局を確認した後、同じ乱数列と展開条件で探索木と各ノードの評価値を照合します。表示する速度比は同じ探索処理にかかった時間の比で、端末や実行環境に依存します。通常の対局では経過時間と乱数で探索量や着手が変わります。
