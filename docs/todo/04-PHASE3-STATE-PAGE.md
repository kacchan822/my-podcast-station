# フェーズ 3: 状態管理とページ実装

## ✅ 完了日: 2026-01-01

全ての状態管理とページ実装が完了しました。

---

## 3.1 Composables - `useEpisodes()` (`app/composables/useEpisodes.ts`)

- [x] API から episodes を取得（`$fetch` を使用）
- [x] ローディング状態の管理（`useState` で管理）
- [x] エラーハンドリング（try-catchで実装）
- [x] `useState` による状態の永続化
- [x] エピソードリストの返却

**返却値**:

```typescript
{
  episodes: Ref<Episode[]>,
  loading: Ref<boolean>,
  error: Ref<Error | null>,
  refresh: () => Promise<void>
}
```

## 3.2 Composables - `usePlayer()` (`app/composables/usePlayer.ts`)

- [x] `currentEpisodeIndex` 状態管理
- [x] `isPlaying` 状態管理
- [x] `currentEpisode` 状態管理
- [x] `playlist` 状態管理（フィルタ済みエピソードリスト）
- [x] 再生制御メソッド（play, pause, resume, next, previous）
- [x] トラック終了時に次のエピソードに自動遷移（`ended`メソッド）

**返却値**:

```typescript
{
  currentEpisode: Ref<Episode | null>,
  isPlaying: Ref<boolean>,
  currentTime: Ref<number>,
  duration: Ref<number>,
  play: () => void,
  pause: () => void,
  next: () => void,
  previous: () => void,
  seek: (time: number) => void
}
```

## 3.3 ページレイアウト (`app.vue`)

- [x] `<NuxtPage />` コンポーネントの配置（プロジェクトルート）
- [x] ルーティング設定（`dir.pages: 'app/pages'`）

## 3.4 メインページ (`app/pages/index.vue`)

- [x] `useEpisodes()` Composable の使用
- [x] `usePlayer()` Composable の使用
- [x] 状態変数の定義（searchQuery, selectedSeries, selectedGenre, sortOrder）
- [x] EpisodeTable コンポーネントの統合
- [x] AudioPlayer コンポーネントの統合
- [x] フィルタ・ソート・検索ロジック（EpisodeTable内で実装）
- [x] エピソード選択時の処理（`onEpisodeSelect` メソッド）

**ページ構成**:

```
┌─────────────────────────┐
│  EpisodeTable           │
│  (検索・フィルタ・ソート)  │
└─────────────────────────┘
┌─────────────────────────┐
│   AudioPlayer (固定)     │
└─────────────────────────┘

---

## 追記 (2026-01-01)

- SSR と CSR の DOM 差分で発生していたハイドレーション警告を解消するため、メインコンテンツを `ClientOnly` でラップし、ローディング表示もクライアント側のみに限定。
- 初回クリック時に音声が再生されないバグを修正。`AudioPlayer` で `watchEffect` により `audioRef` と `currentEpisode` が揃ったタイミングで `src` 設定と `load()` を実行し、`isPlaying` 状態に応じて確実に `play()` を呼ぶよう調整。
```
