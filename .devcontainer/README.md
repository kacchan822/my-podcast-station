# Dev Container Setup Guide

## VS Code Dev Container セットアップ

このプロジェクトでは、VS Code Dev Containers を使用してコンテナ化された開発環境を提供します。

### 前提条件

- **VS Code** の最新版
- **Docker Desktop** がインストール・実行中
- **Remote - Containers** 拡張機能 (VS Code が自動インストール)

### クイックスタート

1. **VS Code でプロジェクトを開く**
   ```bash
   code /Users/skatsuya/Git/my-podcast-station
   ```

2. **コマンドパレットを開く** (`Cmd + Shift + P`)

3. **Dev Container を開く**
   ```
   "Reopen in Container" コマンドを実行
   ```

4. **自動セットアップ（初回のみ）**
   - Docker コンテナが起動
   - `npm install` が自動実行
   - VS Code 拡張機能が自動インストール
   - **約 2-3 分で完了**

5. **開発開始**
   ```bash
   npm run dev
   ```
   - ホット リロード (HMR) が有効です
   - `http://localhost:3000` でアクセス可能

### 利用可能な VS Code 拡張機能

自動インストール:
- **Volar**: Vue 3 言語サポート
- **Vue Peek**: Vue コンポーネントナビゲーション
- **ESLint**: JavaScript リンター
- **Prettier**: コード整形
- **Tailwind CSS IntelliSense**: Tailwind クラス補完
- **TypeScript**: TypeScript 統合
- **GitHub Copilot**: AI コード生成

### ポートフォワーディング

- **ポート 3000**: Nuxt dev server (自動フォワード)
  - `http://localhost:3000` でアクセス可能

### npm スクリプト

コンテナ内で以下のコマンドが利用可能:

```bash
npm install          # 依存関係をインストール
npm run dev         # 開発サーバー起動 (HMR有効)
npm run build       # 本番ビルド
npm run preview     # ビルド結果のプレビュー
npm run lint        # ESLint 実行
npm run format      # Prettier で自動整形
```

### データボリューム設定

ローカル開発時、ホスト側の `podcast_data/` を `/data` にマウントする場合:

```bash
# コンテナ内でシェルを開いて、ボリュームをマウント
docker run -it -v ./podcast_data:/data my-podcast-station-dev /bin/sh
```

### 環境変数

以下が自動設定:
- `NODE_ENV=development`

### Node.js バージョン

このプロジェクトは **Node.js 24 LTS** を使用しています。

```bash
# コンテナ内で確認
node --version
npm --version
```

## トラブルシューティング

**問題**: Docker デーモンが起動していない
```
→ Docker Desktop を起動してください
```

**問題**: ポート 3000 が既に使用中
```
VS Code コマンドパレット → "Forward a Port" で別ポートを指定
```

**問題**: npm install が失敗する
```
→ コンテナシェルで以下を実行:
$ rm -rf node_modules package-lock.json
$ npm install
```

**問題**: TypeScript エラーが表示される
```
→ VS Code コマンドパレット → "TypeScript: Restart TS Server" を実行
```

### さらに詳しく

- [VS Code Dev Containers ドキュメント](https://code.visualstudio.com/docs/devcontainers/containers)
- [Devcontainer.json 仕様](https://containers.dev/)
