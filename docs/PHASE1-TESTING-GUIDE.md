# フェーズ1 テストガイド

## 📋 事前準備

### 必要なターミナル

- **ターミナル A**: 開発サーバー実行用（ブロックされる）
- **ターミナル B**: テストコマンド実行用

---

## 🚀 クイックスタート（推奨）

最も簡単な方法：テストデータ生成スクリプトを使用

### ステップ 1: 依存関係のインストール

```bash
cd /workspaces/my-podcast-station
npm install
```

### ステップ 2: テスト用 MP3 ファイルの自動生成

```bash
# ID3タグ付きテストMP3ファイルを自動生成
node create-test-files.mjs
```

**出力例:**

```
✓ /data/2024/01/episode-001.mp3 (1260 bytes) - Episode 001: Getting Started
✓ /data/2024/01/episode-002.mp3 (1680 bytes) - Episode 002: Advanced Topics
✓ /data/2024/01/episode-003.mp3 (1680 bytes) - Episode 003: Q&A Session
✓ /data/2024/02/episode-004.mp3 (1680 bytes) - Episode 004: Special Guest
✓ /data/2024/02/episode-005.mp3 (1260 bytes) - Episode 005: Wrap Up
```

### ステップ 3: 開発サーバーの起動（ターミナル A）

```bash
# ターミナル A
npm run dev
```

**正常起動の確認:**

```
  ➜ Local:    http://localhost:3000/
  ➜ Network:  use --host to expose
```

**⚠️ ターミナル A はブロックされます。Ctrl+C で停止するまでそのまま！**

---

## 🧪 基本テスト（ターミナル B で実行）

### テスト 1: エピソード API の確認

```bash
# ターミナル B
curl -s http://localhost:3000/api/episodes | jq '.'
```

**期待される応答:**

```json
[
  {
    "title": "Episode 005: Wrap Up",
    "url": "https://example.com/episode-005",
    "genre": "Tech",
    "series": "My Podcast Series",
    "published_at": "2024-02-10",
    "filepath": "2024/02/episode-005.mp3"
  },
  ...
]
```

**確認ポイント:**

- JSON配列で5エピソードが返される
- `title`, `url`, `genre`, `series`, `published_at`, `filepath` が含まれる
- `published_at` の降順でソートされている

**ターミナル A のログを確認:**

```
Scanning audio files...
Found 5 audio files
Cache stats: 0 hits, 5 misses
Cache written successfully.
```

### テスト 2: キャッシュファイルの確認

```bash
# ターミナル B
cat /data/metadata_cache.json | jq '.'
```

**期待される内容:**

```json
{
  "schemaVersion": 1,
  "entries": {
    "2024/01/episode-001.mp3": {
      "filepath": "2024/01/episode-001.mp3",
      "lastModified": 1735776000000,
      "metadata": {
        "title": "Episode 001: Getting Started",
        ...
      }
    },
    ...
  },
  "timestamp": 1735776000000
}
```

**確認ポイント:**

- `schemaVersion: 1`
- `entries` オブジェクトに5ファイルのエントリ
- 各エントリに `filepath`, `lastModified`, `metadata` が含まれる

### テスト 3: キャッシュヒットの確認

```bash
# ターミナル B - 2回目のAPIリクエスト
curl -s http://localhost:3000/api/episodes > /dev/null
```

**ターミナル A のログ:**

### テスト 4: オーディオファイルのダウンロード（200 OK）

```bash
# ターミナル B
curl -s -o /tmp/test.mp3 http://localhost:3000/audio/2024/01/episode-001.mp3
ls -lh /tmp/test.mp3
```

**期待される応答:**

```
-rw-r--r-- 1 user user 1.2K Jan 1 12:00 /tmp/test.mp3
```

### テスト 5: Range リクエスト（206 Partial Content）

```bash
# ターミナル B - 最初の100バイトのみ取得
curl -i -H "Range: bytes=0-99" http://localhost:3000/audio/2024/01/episode-001.mp3
```

**期待される応答:**

```
HTTP/1.1 206 Partial Content
Content-Type: audio/mpeg
Content-Length: 100
Content-Range: bytes 0-99/1260
Accept-Ranges: bytes
```

### テスト 6: セキュリティ - パストラバーサル防止

```bash
# ターミナル B - 不正なパスアクセス試行
curl -i http://localhost:3000/audio/../../../../etc/passwd
```

**期待される応答:**

```
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"statusCode":403,"statusMessage":"Forbidden","message":"Access denied"}
```

---

## 🔄 差分更新キャッシュのテスト

### シナリオ 1: ファイル変更時の自動更新

```bash
# ターミナル B - ファイルのタイムスタンプを更新
touch /data/2024/01/episode-001.mp3

# APIを再度呼び出し
curl -s http://localhost:3000/api/episodes > /dev/null
```

**ターミナル A のログ:**

```
Cache stats: 4 hits, 1 miss
Cache written successfully.
```

### シナリオ 2: ファイル削除時のクリーンアップ

```bash
# ターミナル B
rm /data/2024/02/episode-005.mp3

# APIを再度呼び出し
curl -s http://localhost:3000/api/episodes | jq 'length'
```

**期待される応答:** `4`

**ターミナル A のログ:**

```
Cleaned up 1 stale cache entries (5 -> 4)
Cache stats: 4 hits, 0 misses
```

---

## 📚 詳細テスト（オプション）

### ffmpeg を使った実際のMP3生成

`create-test-files.mjs` の代わりに、ffmpeg で実際の音声ファイルを生成する方法：

````bash
# 基本的なMP3ファイルを生成
ffmpeg -f lavfi -i sine=frequency=1000:duration=3 -q:a 9 -acodec libmp3lame /data/2024/01/episode1.mp3

# 複数ファイルを一括生成
for i in {1..5}; do
  ffmpeg -f lavfi -i sine=frequency=$((1000+i*100)):duration=2 -q:a 9 -acodec libmp3lame /data/2024/01/episode$i.mp3
done
```🛑 サーバーの停止

```bash
# ターミナル A で Ctrl+C を押す
^C
````

---

## ✅ テスト完了チェックリスト

全テストが成功したことを確認：

- [ ] API が5エピソード情報を返す（`/api/episodes`）
- [ ] キャッシュファイルが作成される（`/data/metadata_cache.json`）
- [ ] 2回目のAPI呼び出しでキャッシュがヒットする（5 hits, 0 misses）
- [ ] オーディオファイルのダウンロードが成功する（200 OK）
- [ ] Rangeリクエストが正しく動作する（206 Partial Content）
- [ ] パストラバーサル攻撃が防止される（403 Forbidden）
- [ ] ファイル変更時にキャッシュが無効化される（4 hits, 1 miss）
- [ ] ファイル削除時にキャッシュがクリーンアップされる

**全てのチェックが完了したら、Phase 1 は完了です！** ✅

---

## 🔧 トラブルシューティング

### `Cannot find module 'music-metadata'`

```bash
npm install
```

### `/data` ディレクトリが見つからない

```bash
mkdir -p /data/2024/01 /data/2024/02
chmod 755 /data
```

### キャッシュファイルが作成されない

```bash
# 権限を確認
ls -ld /data

# 書き込み権限がなければ修正
chmod 755 /data
```

### APIが404を返す

```bash
# ビルドエラーを確認
npm run build

# サーバーログでエラーを確認（ターミナル A）
```

### テストファイルが見つからない

```bash
# テストファイルを再生成
node create-test-files.mjs

# 確認
ls -la /data/2024/01/
```

---

## 🎯 次のステップ

全テストが成功したら、**Phase 2（フロントエンドUI実装）** に進みます。

- AudioPlayer コンポーネント（固定位置プレイヤー）
- EpisodeTable コンポーネント（検索・フィルタ・ソート機能）

4. `/api/episodes` リクエスト
   - ステータス: 200
   - レスポンス: JSON メタデータ配列
5. `/audio/...` リクエスト
   - ステータス: 206（Range リクエスト）または 200（通常リクエスト）
   - Content-Type: audio/mpeg

---

## トラブルシューティング

### `Cannot find module 'music-metadata'`

```bash
# 再度インストール
npm install
```

### `/data` ディレクトリが見つからない

```bash
# ディレクトリを作成
sudo mkdir -p /data
sudo chown $USER:$USER /data
```

### キャッシュファイルが作成されない

1. `/data` ディレクトリの書き込み権限を確認
2. サーバーログでエラーメッセージを確認
3. 必要に応じて権限を修正: `chmod 755 /data`

---

## 次のステップ

全テストが成功したら、フェーズ2（フロントエンド UI）の実装に進みます。
