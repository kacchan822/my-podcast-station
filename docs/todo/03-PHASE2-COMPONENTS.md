# フェーズ 2: フロントエンド UI コンポーネント

## ✅ 完了日: 2026-01-01

全てのUIコンポーネントが実装・テスト済みです。

---

## 2.1 AudioPlayer コンポーネント (`app/components/AudioPlayer.vue`)

- [x] 固定位置（画面下部）のプレイヤーレイアウト
- [x] `<audio>` 要素の実装
- [x] 現在再生中のエピソード情報表示（title, series, published_at）
- [x] 再生/一時停止ボタン
- [x] 前/次トラックボタン
- [x] 再生時間プログレスバー（シークバー）
- [x] ボリュームコントロール
- [x] URL ボタン（メタデータ `url` が存在する場合のみ表示）
- [x] スタイリング（Tailwind CSS + Nuxt UI）

**Props**:

- `currentEpisode`: Episode | null
- `isPlaying`: boolean

**Emits**:

- `play`
- `pause`
- `next`
- `previous`
- `ended`
- `timeupdate`

## 2.2 EpisodeTable コンポーネント (`app/components/EpisodeTable.vue`)

- [x] `<UTable>` ベースのテーブル実装
- [x] 列定義：title, series, genre, published_at

**テーブル機能**:

- [x] クライアントサイド検索（title フィールド）
- [x] シリーズ フィルタ（USelect - unique series 値）
- [x] ジャンル フィルタ（USelect - unique genre 値）
- [x] 公開日ソート（昇順/降順切り替えボタン）
- [x] 行クリック時にエピソード選択

**Props**:

- `episodes`: Episode[]
- `searchQuery`: string
- `selectedSeries`: string | null
- `selectedGenre`: string | null
- `sortOrder`: 'asc' | 'desc'

**Emits**:

- `update:searchQuery`
- `update:selectedSeries`
- `update:selectedGenre`
- `update:sortOrder`
- `select`: Episode
