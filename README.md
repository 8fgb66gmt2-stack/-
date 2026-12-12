# WARACIA — Portal

トランシルヴァニア大陸の総合魔導ネットワーク「WARACIA」の公式ポータル。

## Portal Ver. 0.3

- Responsive portal layout
- Official service directory loaded from JSON
- Client-side service search
- Individual service information pages (query-based)
- System notices loaded from JSON
- Mobile navigation
- Static hosting compatible with GitHub Pages

## Official services

| Service | Purpose |
| --- | --- |
| WARACIA POST | Short-form social network |
| WARACIA LIVE | Video with real-time overlay comments |
| WARACIA TUBE | Video sharing, channels and streaming |
| WARACIA BOARD | Anonymous threaded bulletin board |
| WARACIA GALLERY | Illustration, novel and comic sharing |
| WARACIA ENCYCLOPEDIA | Continent-wide knowledge archive |

The portal is an integrated gateway. Each service is planned as an independent application with its own screens and features.

## Project structure

```
index.html
service.html
assets/
  css/style.css
  js/app.js
  js/service.js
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

## Development status

現在のPORTALはサービス案内と各サービスへの導線を提供します。個別サービスの案内ページは実装済みですが、アカウント、投稿、コメント、動画アップロード、配信、データベース等の実機能は今後の開発対象です。画面上の NETWORK ONLINE 表示は演出であり、実際のネットワーク監視結果ではありません。
