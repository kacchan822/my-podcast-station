# フェーズ 3: 状態管理とページ実装

## 3.1 Composables - `useEpisodes()` (`app/composables/useEpisodes.ts`)

- [ ] API から episodes を取得
- [ ] ローディング状態の管理
- [ ] エラーハンドリング
- [ ] キャッシュ機能（必要に応じて）
- [ ] フィルタ・ソートされたエピソードリストの返却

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

- [ ] `currentEpisodeIndex` 状態管理
- [ ] `isPlaying` 状態管理
- [ ] `currentTime` 状態管理
- [ ] `duration` 状態管理
- [ ] 再生制御メソッド（play, pause, next, previous）
- [ ] トラック終了時に次のエピソードに自動遷移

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

## 3.3 ページレイアウト (`app/app.vue`)

- [ ] NuxtLayout, NuxtPage コンポーネント
- [ ] 共通スタイルの定義
- [ ] AudioPlayer の固定配置

## 3.4 メインページ (`app/pages/index.vue`)

- [ ] `useEpisodes()` Composable の使用
- [ ] `usePlayer()` Composable の使用
- [ ] 状態変数の定義（searchQuery, selectedSeries, selectedGenre, sortOrder）
- [ ] EpisodeTable コンポーネントの統合
- [ ] AudioPlayer コンポーネントの統合
- [ ] フィルタ・ソート・検索ロジック
- [ ] エピソード選択時の処理

**ページ構成**:

```
┌─────────────────────────┐
│  EpisodeTable           │
│  (検索・フィルタ・ソート)  │
└─────────────────────────┘
┌─────────────────────────┐
│   AudioPlayer (固定)     │
└─────────────────────────┘
```
