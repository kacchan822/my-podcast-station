# My Podcast Station - 実装計画

## プロジェクト概要

Nuxt 3 SSR で構築されたセルフホスト型ポッドキャスト再生WEBアプリケーション。
Docker コンテナで動作し、`/data` ボリュームにマウントされたオーディオファイルを再生します。

## 実装フェーズ

### フェーズ 1: バックエンド基盤 (API & ストリーミング)

- エピソードメタデータ API の実装（差分更新キャッシュ機能付き）
- オーディオストリーミングルートの実装（Range リクエスト対応）
- セキュリティ対策（パストラバーサル防止など）

### フェーズ 2: フロントエンド UI コンポーネント

- AudioPlayer コンポーネント（固定位置）
- EpisodeTable コンポーネント（検索・フィルタ・ソート機能）

### フェーズ 3: 状態管理とページ実装

- Nuxt state 管理の実装
- メインプレイヤーページの実装
- 相互連携のテスト

### フェーズ 4: 本番対応

- Docker イメージのビルドとテスト
- エラーハンドリングの強化
- ドキュメント整備

## 実装順序の理由

1. **バックエンド優先**: フロントエンドはバックエンド API に依存しているため
2. **低レイヤーから上層へ**: ルーティング → API → UI コンポーネント → ページレベル の順
3. **セキュリティ対策は早期に**: パストトラバーサル防止は重要な機能

## ファイル作成・編集リスト

```
server/
├── api/
│   └── episodes.get.ts           [NEW] メタデータ API + キャッシュ
└── routes/
    └── audio/
        └── [...path].get.ts      [NEW] オーディオストリーミング

server/utils/
├── file-utils.ts                 [NEW] ファイル操作ユーティリティ
├── validation.ts                 [NEW] パス検証・セキュリティ
└── cache.ts                       [NEW] キャッシュロジック

types/
└── index.ts                       [NEW] TypeScript インターフェース

app/
├── app.vue                        [EDIT] ルートレイアウト
├── components/
│   ├── AudioPlayer.vue            [NEW] プレイヤーコンポーネント
│   └── EpisodeTable.vue           [NEW] エピソードテーブル
└── pages/
    └── index.vue                  [NEW] メインページ

app/composables/
├── useEpisodes.ts                [NEW] エピソード管理
└── usePlayer.ts                  [NEW] プレイヤー状態管理
```
