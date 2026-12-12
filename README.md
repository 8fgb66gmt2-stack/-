# WARACIA — Portal

Transylvania Continent Magical Communication Network の公式ポータル開発リポジトリ。

## Portal Ver. 0.1

- Responsive portal layout
- Service directory loaded from JSON
- Client-side service search
- System notices loaded from JSON
- Mobile navigation
- Static hosting compatible with GitHub Pages

## Project structure

```
index.html
assets/
  css/style.css
  js/app.js
  favicon.svg
data/
  services.json
  notices.json
.nojekyll
```

## Local preview

JSONを `fetch()` で読み込むため、ファイルを直接開くよりローカルサーバーで配信して確認してください。

## GitHub Pages

Repository Settings → Pages → Build and deployment で Deploy from a branch を選択し、Branch を `main`、Folder を `/ (root)` に設定して保存します。

## Notes

現在のサービスカードはポータルの導線デモです。各サービス本体、アカウント、投稿、配信、アップロード機能はまだ実装されていません。画面上の NETWORK ONLINE 表示は演出であり、実際のネットワーク監視結果ではありません。
