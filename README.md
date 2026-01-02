# My Podcast Station 🎙️

自宅サーバー（Docker）で運用する**自分専用のポッドキャスト再生 Web アプリケーション**

Nuxt 3 (SSR) + TypeScript + Node.js で構築された、軽量でプライベートな音声コンテンツ管理・再生プラットフォームです。

---

## ✨ 主な機能

### 📚 エピソード管理

- **自動スキャン**: `/data` ディレクトリ以下の MP3/M4A ファイルを再帰的に探索
- **メタデータ抽出**: ID3 タグから自動的にタイトル・シリーズ・ジャンル・公開日を取得
- **差分更新キャッシュ**: 変更のないファイルは再解析をスキップ（超高速）

### 🔍 検索・フィルタ・ソート

- **タイトル検索**: リアルタイム検索
- **シリーズ絞り込み**: Album フィールドをシリーズ名として使用
- **ジャンル絞り込み**: Genre フィールドで分類
- **並べ替え**: 公開日の昇順/降順切り替え

### 🎵 音声再生

- **固定プレイヤー**: 画面下部にプレイヤーを常時表示
- **シーク対応**: Range Request により、どの位置からでも再生可能
- **連続再生**: 1 曲終了時に、フィルタ・ソート順に基づいて次の曲を自動再生
- **メタデータ表示**: タイトル・シリーズ・公開日を表示、URL があればリンクボタン

---

## 🚀 セットアップ

### 前提条件

- **Node.js 24+** （ローカル開発の場合）
- **Docker & Docker Desktop** （コンテナ実行の場合）
- **npm 10+**

### オプション 1: VS Code Dev Container（推奨）

最も簡単な開発環境セットアップ方法です：

```bash
# 1. VS Code でプロジェクトを開く
code /Users/skatsuya/Git/my-podcast-station

# 2. コマンドパレット (Cmd+Shift+P) を開いて以下を実行
# "Reopen in Container"

# 3. コンテナが起動し、依存関係が自動インストール
# 詳細は .devcontainer/README.md を参照
```

### オプション 2: ローカル開発

```bash
# 依存関係をインストール
npm install

# 開発サーバー起動（HMR 有効）
npm run dev

# ブラウザで http://localhost:3000 を開く
```

### オプション 3: Docker 本番運用

```bash
# イメージをビルド
docker build -t my-podcast-station .

# コンテナを実行
# podcast_data/ ディレクトリに MP3/M4A ファイルを配置
docker run -p 3000:3000 \
  -v ./podcast_data:/data \
  my-podcast-station

# http://localhost:3000 でアクセス
```

### オプション 4: docker-compose（本番推奨）

```bash
# イメージのビルドと起動
docker-compose up -d

# ログ確認
docker-compose logs -f

# 停止
docker-compose down
```

### テストデータ生成（任意）

```bash
# 100件のテスト MP3 を作成（/data に書き込み）
node create-test-files.mjs

# 生成後にブラウザで確認
docker-compose up -d
open http://localhost:3000
```

---

## 📁 ディレクトリ構造

```
my-podcast-station/
├── server/                      # サーバーサイドコード
│   ├── api/
│   │   └── episodes.get.ts      # エピソード一覧 API（差分キャッシュ機能）
│   └── routes/
│       └── audio/
│           └── [...path].get.ts # 音声ストリーミング API（Range Request 対応）
├── app/                         # フロントエンドコード
│   ├── app.vue                  # ルートコンポーネント
│   ├── pages/
│   │   └── index.vue            # メインプレイヤーページ
│   └── components/
│       ├── EpisodeTable.vue      # エピソード表（検索・フィルタ・ソート）
│       └── AudioPlayer.vue       # 音声プレイヤーコンポーネント
├── public/                      # 静的ファイル
├── .devcontainer/               # VS Code Dev Container 設定
├── nuxt.config.ts               # Nuxt 設定
├── tsconfig.json                # TypeScript 設定
├── package.json                 # 依存関係管理
├── docker-compose.yml           # Docker Compose 設定
├── Dockerfile                   # Docker イメージ定義
└── README.md                    # このファイル
```

### データディレクトリ構成

```
/data/ （Docker ボリュームマウント）
├── 2024/
│   ├── 01/
│   │   ├── episode1.mp3
│   │   └── episode2.m4a
│   └── 02/
│       └── episode3.mp3
├── 2025/
│   ├── 01/
│   │   └── special.mp3
│   └── ...
└── metadata_cache.json          # 差分キャッシュ（自動生成・更新）
```

---

## 📦 npm スクリプト

```bash
npm install          # 依存関係をインストール
npm run dev         # 開発サーバー起動（ホットリロード有効）
npm run build       # 本番用ビルド
npm run preview     # ビルド結果をプレビュー
npm run lint        # ESLint でコード検査
npm run format      # Prettier で自動整形
```

---

## 🔧 技術スタック

| 用途                | 技術           | バージョン    |
| ------------------- | -------------- | ------------- |
| フレームワーク      | Nuxt 3         | ^3.x          |
| ランタイム          | Node.js        | 24 LTS        |
| 言語                | TypeScript     | ^5.x          |
| UI フレームワーク   | Nuxt UI        | ^2.x          |
| スタイリング        | Tailwind CSS   | (via Nuxt UI) |
| 音声メタデータ      | music-metadata | ^8.x          |
| HTTP ユーティリティ | h3             | (via Nuxt)    |

---

## 📖 詳細ドキュメント

### 開発者向け

- **[.github/copilot-instructions.md](.github/copilot-instructions.md)** - AI エージェント向けの詳細な実装仕様書
  - アーキテクチャ設計
  - 実装パターン（差分キャッシュ、ストリーミング、検索機能）
  - セキュリティ考慮事項（パストラバーサル対策など）

### 開発環境

- **[.devcontainer/README.md](.devcontainer/README.md)** - VS Code Dev Container セットアップガイド
  - クイックスタート
  - トラブルシューティング

---

## 🔐 セキュリティ機能

個人利用プロダクトでもあっても、ファイルベースストレージを扱うため以下の対策を実装：

### ✅ 実装済み機能

- **パストラバーサル防止**: `/data` ディレクトリの外へのアクセスをブロック
- **シンボリックリンク対策**: リンクを検出して拒否
- **ファイルタイプ検証**: MP3/M4A 以外のファイルを拒否
- **ID3 タグサニタイゼーション**: 不正な値を検出・除外
- **キャッシュ整合性検証**: スキーマ版管理で互換性を保証

詳細は [.github/copilot-instructions.md#security-considerations](.github/copilot-instructions.md#security-considerations) を参照

---

## 🎯 使用シナリオ

### シナリオ 1: 自宅サーバーで常時運用

```bash
# NAS や家庭用 Linux サーバーで Docker Compose で起動
docker-compose up -d

# ローカルネットワークから http://server-ip:3000 でアクセス
```

### シナリオ 2: Raspberry Pi で軽量運用

```bash
# arm64v8/node:24-alpine イメージを使用
docker build --platform linux/arm64 -t my-podcast-station .
docker run -p 3000:3000 -v ./podcast_data:/data my-podcast-station
```

### シナリオ 3: 開発時のローカル開発

```bash
# VS Code Dev Container で開発
# または npm run dev でホット再読み込み開発

# 同期的にプレイヤーの動作を確認しながら実装
```

---

## 🐛 トラブルシューティング

### ポート 3000 が既に使用中

```bash
# 別ポートで起動（Docker Compose の場合）
docker-compose.yml の ports を変更:
# ports:
#   - "3001:3000"

docker-compose up -d
```

### メタデータが取得できない

```bash
# 1. /data ディレクトリが存在・マウントされているか確認
docker exec <container-id> ls -la /data

# 2. metadata_cache.json の内容確認
docker exec <container-id> cat /data/metadata_cache.json

# 3. キャッシュをリセット
docker exec <container-id> rm /data/metadata_cache.json
# コンテナを再起動すれば再スキャン開始
```

### Node.js メモリ不足エラー

大量のファイルを扱う場合、メモリリミットを増やす：

```bash
docker run -p 3000:3000 \
  -m 2g \
  -v ./podcast_data:/data \
  my-podcast-station
```

### ファイルパーミッションエラー

```bash
# podcast_data ディレクトリのパーミッション確認
chmod 755 ./podcast_data

# Docker コンテナ内のユーザーが読み取れるか確認
docker run -it -v ./podcast_data:/data node:24-alpine ls -la /data
```

---

## 📝 開発ワークフロー

### 新機能開発の例

1. **ブランチ作成**

   ```bash
   git checkout -b feature/new-feature
   ```

2. **VS Code Dev Container で開発**
   - コンテナ内で `npm run dev` 実行
   - HMR でリアルタイム確認

3. **コード整形とテスト**

   ```bash
   npm run format
   npm run lint
   npm run build  # 本番ビルド確認
   ```

4. **コミット・プッシュ**
   ```bash
   git add .
   git commit -m "feat: Add new feature"
   git push origin feature/new-feature
   ```

---

## 📄 ライセンス

このプロジェクトは個人利用を想定しています。  
ライセンス情報は LICENSE ファイルを参照してください。

---

## 📧 フィードバック・改善提案

改善案やバグ報告は、GitHub Issues で受け付けています。

---

**Happy podcasting! 🎧**
