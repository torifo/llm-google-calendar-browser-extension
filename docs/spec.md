# LLM Google Calendar Extension 仕様書

**対象:** Codex / 実装担当エンジニア  
**版:** v0.2  
**更新日:** 2026-04-15  
**対象ブラウザ:** Chrome / Edge  
**技術前提:** Plasmo + React + TypeScript + Manifest V3

---

## 1. 目的

`LLM Google Calendar Extension` は、**JAPAN AI（JAI）を使って自然言語から Google Calendar に予定候補を作成し、確認後に登録するブラウザ拡張機能**である。

本仕様では、一般向けのマルチ LLM 製品ではなく、**JAI 利用者向けの社内寄りユースケース**を主対象とする。主フローは以下とする。

1. Google ログインを行う
2. JAI を使って自然言語から予定候補を生成する
3. AI の解析結果を仮予定として表示する
4. ユーザーが内容を確認・修正する
5. Google Calendar に登録する

AI の解析結果はそのまま登録してはならない。**必ず仮予定レビューを経由し、人が確認してから登録する**。

また、将来の provider 追加に備えて抽象化は残すが、現時点の主メッセージから「どの LLM でも使える」は外す。**JAI が主役、Gemini は補助・代替手段**として扱う。

---

## 2. 想定ユーザー

### 2.1 主対象

1. **JAI のアカウントを持ち、API Key を発行済み、または発行可能なユーザー**
   - 最短導線で API Key を貼り、自然言語入力をすぐ使いたい
   - 本プロダクトの最優先対象

2. **JAI のアカウントはあるが、API Key 発行手順に不慣れなユーザー**
   - JAI 利用前提のまま、設定画面や初回導線で発行方法をガイドしてほしい
   - 「アカウントはあるが設定が分からない」状態を UI とフローで補う

3. **JAI を使っているが、クレジット制限・一時的な利用不可・運用都合で補助手段が必要なユーザー**
   - 主利用は JAI
   - 補助・代替として Gemini の無料 API Key を設定したい

### 2.2 副次対象

4. **AI 連携は使わず、手入力だけ使いたいユーザー**
   - 利用は可能
   - ただし主対象ではない

### 2.3 対象外に近い扱い

- 一般公開向けの「好みの LLM を自由に選べる拡張」としての訴求
- 多数 provider を横並びに比較して選ばせる UX

---

## 3. プロダクト要件

### 3.1 必須要件

- Google ログインを必須とする
- Google Calendar の登録先カレンダーを選択できる
- JAI を用いた自然言語入力を主機能として提供する
- AI 解析結果は必ず仮予定として表示する
- 仮予定はユーザーが編集・確認した後のみ Google Calendar に登録できる
- 手入力モードも提供する
- JAI API Key の設定を最短で完了できる UI を提供する
- JAI API Key 未設定時は、発行ガイドまたは入力ガイドを表示する
- JAI が使えない場合の補助導線として Gemini API Key を設定できる
- Chrome / Edge で基本動作する

### 3.2 UX 要件

- 初回表示から JAI 利用前提で案内する
- JAI API Key をすでに持っているユーザーは、**余計な説明を読まずにすぐ貼れる**
- JAI API Key の発行方法を知らないユーザーには、**設定方法・確認先・補足説明**を画面内で提供する
- Gemini は「無料で試せる主役」ではなく、**JAI の補助手段**として表現する
- 手入力モードは残すが、UI 上の主導線は自然言語入力に置く

### 3.3 非機能要件

- UI は popup / options で完結できる構成を優先する
- 認証とカレンダー操作はフロントエンド完結で実装する
- Google OAuth 設定に必要な `アイテム ID` には Chrome 拡張 ID を使う
- Chrome Web Store 未公開でも、開発中の拡張を Chrome に読み込んで拡張 ID を取得できることを前提にする
- Google OAuth 実装前に、対象拡張の ID を固定または確定させる
- provider 抽象化を残し、将来 provider を追加しやすくする
- エラー時は次の行動が分かる文言を返す
- API Key 保存先は `chrome.storage.local` とし、保存対象であることを明示する

---

## 4. 機能一覧

### 4.1 Google 認証・カレンダー機能

- Google OAuth ログイン
- ログイン状態の表示
- カレンダー一覧取得
- 登録先カレンダー選択
- Google Calendar への予定登録
- 登録成功 / 失敗通知
- OAuth 用 Chrome 拡張 ID の確認と設定ガイド

### 4.2 JAI 自然言語入力機能

- JAI API Key 入力・保存
- 自然言語テキスト入力
- JAI への解析リクエスト送信
- 構造化された予定候補の生成
- 仮予定レビュー画面への反映
- 編集後の登録

### 4.3 Gemini 補助機能

- Gemini API Key 入力・保存
- JAI が未設定・一時利用不可・クレジット制限時の補助導線表示
- JAI の代替としての自然言語解析

### 4.4 手入力機能

- タイトル
- 日付
- 開始時刻
- 終了時刻
- 参加者
- 場所
- 説明
- 手入力からの登録

### 4.5 設定・ガイド機能

- 既定モード設定
- 既定 provider 設定
- API Key 保存
- JAI API Key 発行ガイド表示
- JAI 利用不可時の Gemini 案内表示

---

## 5. ユーザーフロー

### 5.1 初回利用フロー

1. ユーザーが拡張機能を開く
2. 開発・初期設定時は、Chrome に読み込まれた拡張の ID を確認できる状態にする
3. Google OAuth にその拡張 ID をアイテム ID として登録する
4. Google ログインを求める
5. ログイン後、カレンダー一覧を取得する
6. 登録先カレンダーを選択する
7. 初回案内で以下を表示する
   - JAI を使って自然言語から予定候補を作れること
   - JAI API Key を持っているなら貼るだけで始められること
   - API Key の発行方法が不明な場合のガイドがあること
   - JAI が使えない場合に Gemini を補助利用できること
8. 既定入力モードは `ai` を推奨値として表示する
9. 既定 provider は `japan-ai` を選択済みで表示する

### 5.2 JAI 主フロー

1. ユーザーが `JAPAN AI で自然言語入力` を選ぶ
2. JAI API Key が保存済みなら、そのまま入力画面へ進む
3. 未保存なら設定欄を表示する
4. ユーザーが自然言語で予定内容を入力する
5. JAI が予定候補を解析する
6. 仮予定レビュー画面に候補を表示する
7. ユーザーが不足項目や誤認識を修正する
8. ユーザーが登録を確定する
9. Google Calendar にイベントを作成する

### 5.3 JAI API Key 未設定フロー

1. JAI API Key 未設定を検知する
2. 以下の 2 導線を同時に表示する
   - すでに API Key を持っている人向け: `API Key を貼る`
   - 発行方法が分からない人向け: `API Key の発行方法を見る`
3. 発行ガイドでは、JAI アカウント前提で必要な操作と確認事項を案内する
4. ガイド確認後、そのまま設定画面に戻って入力できるようにする

### 5.4 Gemini 補助フロー

1. JAI が未設定、利用不可、またはクレジット制限中である
2. 補助案内として Gemini 設定導線を表示する
3. ユーザーが Gemini API Key を設定する
4. 自然言語解析は Gemini で継続できる
5. 以後もレビュー画面を経由して登録する

### 5.5 手入力フロー

1. ユーザーが `手入力で追加` を選ぶ
2. 必須項目を入力する
3. 確認画面または最終確認 UI を表示する
4. Google Calendar に登録する

---

## 6. UI 要件

### 6.1 画面一覧

- Popup メイン画面
- Google ログイン状態表示
- カレンダー選択 UI
- AI 自然言語入力 UI
- 仮予定レビュー UI
- 手入力 UI
- 設定画面
- OAuth / 拡張 ID ガイド
- JAI API Key 発行ガイド UI
- 成功 / エラー通知

### 6.2 メイン画面の優先順位

Popup の主表示順は以下とする。

1. Google ログイン状態
2. 登録先カレンダー選択
3. `JAPAN AI で自然言語入力` セクション
4. 仮予定レビュー
5. `手入力で追加` セクション

### 6.3 AI 入力画面要件

- Provider 選択 UI は残してよい
- 初期選択は必ず `japan-ai`
- Provider 文言は JAI 主導で表示する
- Gemini は補助・代替として説明する
- `custom` は UI から外すか、表示しても将来拡張扱いに留める

### 6.4 設定画面要件

- JAI API Key 入力欄を最上部に配置する
- JAI API Key を既に持っている人がすぐ貼れる構成にする
- 発行方法が不明な人向けに、短い説明とガイド導線を配置する
- Gemini API Key 欄は JAI の後に表示する
- Gemini 欄の説明は「JAI の補助・代替」の位置づけで書く

### 6.5 仮予定レビュー要件

- AI の解析結果は編集可能なフォームで表示する
- `タイトル / 日付 / 開始 / 終了 / 参加者 / 場所 / 説明` を確認できる
- 必須項目不足時は登録ボタンを無効にする
- 低信頼項目は UI 上で注意表示してよい
- 登録ボタンの前に「確認して登録」であることが分かる文言を置く

### 6.6 文言サンプル

#### 初回メイン

- `JAPAN AIで自然言語から予定候補を作成`
- `まずは JAI API Key を設定してください`
- `すでに API Key を持っている場合は、貼り付けるだけで始められます`
- `発行方法が分からない場合はガイドを確認してください`
- `JAI が使えない場合は Gemini を補助的に利用できます`

#### JAI 未設定時

- `JAI API Key が未設定です`
- `JAI アカウントをお持ちで、API Key を発行済みの場合はそのまま貼り付けてください`
- `API Key の発行方法が分からない場合は、ガイドを開いて確認できます`

#### OAuth / 拡張 ID ガイド

- `OAuth 設定には Chrome 拡張 ID が必要です`
- `Chrome に読み込んだ拡張の ID をコピーして、OAuth のアイテム ID に登録してください`
- `Chrome Web Store に公開していなくても設定できます`

#### Gemini 案内

- `JAI が利用できない場合の補助手段として Gemini を設定できます`
- `Gemini は無料 API Key で試せますが、本製品の主利用は JAI を前提とします`

#### 仮予定レビュー

- `AI が作成した予定候補です。内容を確認してから登録してください`
- `この内容はまだ Google Calendar に登録されていません`
- `確認して登録`

---

## 7. Provider 設計

### 7.1 方針

- 主実装対象は `japan-ai`
- 補助実装対象は `gemini`
- `custom` は現行仕様から外す
- ただし provider abstraction は残す

### 7.2 Provider 一覧

- `japan-ai`
- `gemini`

### 7.3 将来拡張

- `custom` や追加 provider は将来拡張として扱う
- 型や factory は拡張可能に設計してよい
- ただし現時点の UI と README では主役扱いしない

### 7.4 型定義例

```ts
export type LLMProviderType = "japan-ai" | "gemini"

export interface ParsedEventCandidate {
  title?: string
  date?: string
  startTime?: string
  endTime?: string
  attendees?: string[]
  location?: string
  description?: string
  confidence?: Record<string, number>
}

export interface LLMProvider {
  parseEventText(
    input: string,
    options?: Record<string, unknown>
  ): Promise<ParsedEventCandidate>
}
```

### 7.5 実装ポリシー

- UI のデフォルト provider は `japan-ai`
- provider factory は `japan-ai` を既定分岐にしてよい
- Gemini は fallback 的に扱う
- `custom` 実装ファイルが存在しても、初期版仕様では非表示または未使用でよい

---

## 8. 設定画面の文言

### 8.1 画面タイトル

- `LLM Google Calendar Extension 設定`

### 8.2 説明文

- `Google ログイン後、JAPAN AI を使って自然言語から予定候補を作成できます`
- `AI の解析結果はそのまま登録されず、仮予定として確認してから Google Calendar に追加されます`

### 8.3 JAI セクション

- 見出し: `JAPAN AI API Key`
- 補助文:
  - `すでに API Key を持っている場合は、ここに貼り付けて保存してください`
  - `JAI アカウントはあるが API Key の発行方法が分からない場合は、ガイドを確認してください`
- ボタン:
  - `JAI API Key を保存`
  - `API Key の発行方法を見る`

### 8.4 Gemini セクション

- 見出し: `Gemini API Key（補助用）`
- 補助文:
  - `JAI が使えない場合や一時的に切り替えたい場合に設定します`
  - `Gemini は補助・代替手段であり、主利用は JAI を前提とします`

### 8.5 Provider 選択文言

- 見出し: `AI Provider`
- 選択肢:
  - `JAPAN AI`
  - `Gemini（補助用）`

### 8.6 OAuth / 拡張 ID ガイド文言

- 見出し: `Google OAuth 設定`
- 補助文:
  - `OAuth のアイテム ID には Chrome 拡張 ID を設定します`
  - `まだ Chrome Web Store に公開していなくても問題ありません`
  - `開発中の拡張を Chrome に読み込むと、拡張 ID を確認できます`
- 手順文:
  - `1. 拡張を build する`
  - `2. chrome://extensions/ で「パッケージ化されていない拡張機能を読み込む」を実行する`
  - `3. 表示された拡張 ID をコピーする`
  - `4. OAuth 設定のアイテム ID にその値を登録する`

### 8.7 既定モード文言

- `おすすめ: JAPAN AI で入力`
- `手入力も利用できます`

---

## 9. 受け入れ基準

### 9.1 必須受け入れ基準

1. Chrome で拡張機能が起動する
2. Edge で基本動作する
3. 開発環境で Chrome 拡張 ID を確認できる
4. OAuth 設定のアイテム ID に Chrome 拡張 ID を利用する前提が仕様と実装に反映されている
5. Google ログインが必須になっている
6. Google Calendar のカレンダー一覧を取得できる
7. `japan-ai` をデフォルト provider として表示する
8. JAI API Key を保存できる
9. JAI API Key を設定すると、自然言語から仮予定を作成できる
10. 仮予定を編集して Google Calendar に登録できる
11. AI 解析結果は確認前に自動登録されない
12. JAI 未設定または利用困難時に Gemini 設定導線が見える
13. Gemini を設定すると補助的に自然言語解析できる
14. 手入力でも予定登録できる

### 9.2 UI 受け入れ基準

- 初回画面で JAI 利用前提の文言が表示される
- JAI API Key を既に持っているユーザーが、最小操作で設定完了できる
- API Key 発行方法が分からない人向けのガイド導線が存在する
- Gemini が主役として見えない
- 仮予定レビュー画面で「まだ未登録」であることが分かる

### 9.3 エラー系受け入れ基準

- Google 認証失敗時に再ログイン導線を出す
- JAI API Key 未設定時に設定画面または入力欄へ誘導する
- JAI の利用失敗時に、必要に応じて Gemini 補助導線を出す
- 必須項目不足時は登録不可にする

---

## 10. Codex 実装指示

### 10.1 実装優先順位

1. Google ログインとカレンダー選択
2. JAI API Key 設定導線
3. JAI 自然言語入力
4. 仮予定レビューと編集
5. Google Calendar 登録
6. Gemini 補助導線
7. 手入力モード

### 10.2 実装ルール

- Plasmo + React + TypeScript + Manifest V3 前提で実装する
- popup / options / background を分離する
- Google OAuth を実装する前に、Chrome 拡張 ID を確定させる
- OAuth の `アイテム ID` には Chrome 拡張 ID を登録する
- Chrome Web Store 未公開でも、ローカルで読み込んだ拡張 ID を使って設定する
- Google 認証は `chrome.identity.getAuthToken()` を使う
- Google Calendar は `calendarList.list` と `events.insert` を実装する
- `japan-ai` を主 provider として実装する
- `gemini` を補助 provider として実装する
- provider abstraction は維持する
- `custom` は初期版 UI から外すか、将来拡張コメントに留める
- AI 結果は必ず `EventPreview` 相当のレビュー UI を経由させる
- 確認前に直接 `events.insert` しない
- API Key は `chrome.storage.local` に保存する

### 10.3 設計指示

- `StoredSettings` の `aiProvider` 既定値は `japan-ai`
- 初回 UX は JAI セクションを最上位に置く
- 開発者向けガイドとして、拡張 ID の取得手順を `README` または設定補足に明記する
- 必要であれば manifest の `key` により拡張 ID を固定できる構成を検討する
- JAI API Key を持っているユーザー向けに、最短入力導線を用意する
- API Key 発行方法が分からないユーザー向けに、設定画面内でガイド文またはヘルプ導線を設ける
- Gemini は JAI のクレジット制限・利用不可時の補助手段として表示する
- README / UI / options の説明文は「JAI 推奨」ではなく「JAI をメインとして使う」前提に修正する

### 10.4 OAuth / 拡張 ID 手順

1. Plasmo で拡張を build する
2. `chrome://extensions/` を開く
3. `パッケージ化されていない拡張機能を読み込む` から build 済み拡張を読み込む
4. 表示された Chrome 拡張 ID を確認する
5. Google OAuth 設定の `アイテム ID` にその拡張 ID を登録する
6. この拡張 ID に紐づく OAuth 設定で `chrome.identity.getAuthToken()` を使う

### 10.5 データ構造指示

```ts
export type StoredSettings = {
  selectedCalendarId?: string
  defaultMode?: "manual" | "ai"
  aiProvider?: "japan-ai" | "gemini"
  apiKeys?: {
    "japan-ai"?: string
    gemini?: string
  }
}
```

### 10.6 実装メモ

- 既存コードに `custom` 実装があっても、初期版の仕様上は主導線から外してよい
- provider 追加余地を残したい場合は、union 拡張しやすい構造を維持する
- JAI / Gemini の API エラーは、ユーザーが次に何をすべきか分かる形で表示する

---

## 11. 実装対象外

- 複数 provider の同格比較 UI
- 一般公開向けの provider マーケットプレイス的設計
- recurring event 対応
- Google Contacts 連携
- 会議室候補自動検索
- Firefox / Safari 正式対応
- サーバー側中継 API

---

## 12. 将来拡張

- provider の追加
- `custom` provider の再導入
- FreeBusy API による空き時間提案
- Meet / Teams URL 自動付与
- 組織向け管理機能
- API Key をクライアント保持しない構成への移行
