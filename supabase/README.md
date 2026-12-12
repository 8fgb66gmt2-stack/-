# WARACIA BOARD — Supabase 接続手順

この掲示板は GitHub Pages（画面）+ Supabase（匿名認証・データベース）で動作します。

## 1. Supabase プロジェクトを作る
1. https://supabase.com/ で無料プロジェクトを作成します。
2. Project Settings → API から Project URL と publishable key（旧 anon key）を取得します。
3. Authentication → Sign In / Providers で **Allow anonymous sign-ins** を有効にします。

## 2. データベースを作る
Supabase の SQL Editor を開き、リポジトリ内の `supabase/schema.sql` を全文貼り付けて実行します。

## 3. 接続情報を設定する
`assets/js/board-config.js` の次の2項目を置き換えます。
- `YOUR_SUPABASE_PROJECT_URL`
- `YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY`

ここに設定してよいのは公開用の publishable / anon key だけです。**service_role key は絶対にブラウザやGitHubへ置かないでください。**

## 4. 動作確認
GitHub Pages の `/board.html` を開きます。匿名セッションが作られ、匿名IDが表示されます。スレッド作成・返信はデータベースへ保存され、他の端末からも同じ内容を閲覧できます。

## 現在の実装範囲
- 9つの板、スレッド一覧・検索・並べ替え
- 匿名認証と日替わり匿名ID
- スレッド作成、返信、ページ分割読み込み
- スレッド・個別レスの通報
- Supabase Realtimeによる新規投稿・スレッド更新の反映
- DB側の入力制限と簡易投稿レート制限
- RLSによる公開閲覧・匿名ユーザー投稿の権限分離
- 初期サンプルスレッド

## まだ必要な運営機能
通報画面、管理者モデレーション画面、投稿の編集・削除、スレッドロック、画像添付、リアルタイム更新は次段階です。現在の通報テーブルは保存先のみ用意しています。公開前に管理者用の処理と利用規約・プライバシー案内を整備してください。


## 公開前の確認
- Supabase SQL Editorで更新版の `schema.sql` を再実行してください（既存テーブルを削除せず、関数・拡張・サンプル初期化を追加します）。
- Realtimeを使う場合、Database → Replicationで `threads` と `posts` の変更配信を有効にしてください。
- 通報記録は保存されますが、管理者用の審査・削除画面は未実装です。通報を受け付けるだけで自動削除は行いません。
