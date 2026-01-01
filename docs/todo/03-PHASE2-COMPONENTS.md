# フェーズ 2: フロントエンド UI コンポーネント

## 2.1 AudioPlayer コンポーネント (`app/components/AudioPlayer.vue`)

- [ ] 固定位置（画面下部）のプレイヤーレイアウト
- [ ] `<audio>` 要素の実装
- [ ] 現在再生中のエピソード情報表示（title, series, published_at）
- [ ] 再生/一時停止ボタン
- [ ] 前/次トラックボタン
- [ ] 再生時間プログレスバー（シークバー）
- [ ] ボリュームコントロール
- [ ] URL ボタン（メタデータ `url` が存在する場合のみ表示）
- [ ] スタイリング（Tailwind CSS + Nuxt UI）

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

- [ ] `<UTable>` ベースのテーブル実装
- [ ] 列定義：title, series, genre, published_at, url

**テーブル機能**:

- [ ] クライアントサイド検索（title フィールド）
- [ ] シリーズ フィルタ（USelect - unique series 値）
- [ ] ジャンル フィルタ（USelect - unique genre 値）
- [ ] 公開日ソート（昇順/降順）
- [ ] 行クリック時にエピソード選択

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
