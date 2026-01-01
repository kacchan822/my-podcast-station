# フェーズ 1: バックエンド基盤

## 1.1 TypeScript 型定義 (`server/types/index.ts`)

- [ ] `Episode` インターフェース定義（title, url, genre, series, published_at, filepath）
- [ ] `CacheEntry` インターフェース定義（filepath, lastModified, metadata）
- [ ] `MetadataCache` インターフェース定義（schemaVersion, entries, timestamp）

## 1.2 ファイルユーティリティ (`server/utils/file-utils.ts`)

- [ ] 再帰的なファイルスキャン関数（`.mp3`, `.m4a` のみ対象）
- [ ] ファイル統計情報の取得
- [ ] パス正規化関数

## 1.3 セキュリティ検証 (`server/utils/validation.ts`)

- [ ] パストラバーサル防止（`..`, 絶対パス, ドライブレター検出）
- [ ] シンボリックリンク検出と拒否
- [ ] ファイルタイプ検証（MP3, M4A のみ許可）
- [ ] ファイルディレクトリ判定（ファイルのみ許可）
- [ ] URL フォーマット検証

## 1.4 キャッシュロジック (`server/utils/cache.ts`)

- [ ] キャッシュファイル読み込み
- [ ] キャッシュスキーマ検証
- [ ] キャッシュのクリーンアップ（削除ファイル検出）
- [ ] アトミック書き込み（一時ファイル → リネーム）

## 1.5 メタデータ抽出 (`server/utils/metadata.ts`)

- [ ] `music-metadata` ライブラリを使用したタグ抽出
- [ ] ID3 タグを Episode スキーマにマッピング
- [ ] フォールバック処理（パース失敗時はファイル名を使用）
- [ ] フィールド値のサニタイズ（長さ制限、URL 検証）

## 1.6 エピソード API (`server/api/episodes.get.ts`)

- [ ] `/data` ディレクトリのスキャン
- [ ] キャッシュを読み込み
- [ ] 差分更新（新規・変更・削除の検出）
- [ ] キャッシュを保存
- [ ] JSON レスポンスを返却

## 1.7 オーディオストリーミングルート (`server/routes/audio/[...path].get.ts`)

- [ ] パス検証の適用
- [ ] ファイルの存在確認
- [ ] HTTP Range ヘッダーの解析
- [ ] Range リクエストへの 206 応答
- [ ] 通常リクエストへの 200 応答
- [ ] 適切な Content-Type, Content-Length ヘッダー設定
