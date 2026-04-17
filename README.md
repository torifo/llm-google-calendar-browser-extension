# LLM Google Calendar Extension

JAPAN AI（JAI）を使って自然言語から Google Calendar の予定候補を作成し、確認後に登録する Chrome / Edge 向けブラウザ拡張です。

AI の解析結果はそのまま登録せず、必ず仮予定として確認してから Google Calendar に登録します。

## 主な機能

- Google ログイン
- Google Calendar 一覧取得と登録先カレンダー選択
- JAI を使った自然言語解析
- Gemini の補助利用
- 手入力での予定登録
- AI 確認画面での内容修正
- 参加者の社内検索
  - Google People API / Directory 検索
  - 手入力と AI 確認画面の両方で利用可能
- 予定時間帯の競合表示

## 技術スタック

- Plasmo
- React
- TypeScript
- Manifest V3

## 動作前提

- Chrome または Edge
- Google Workspace 環境
- Google OAuth client ID
- JAI を使う場合:
  - JAPAN AI API Key
  - JAI User ID
    - 組織 Google アカウントのメールアドレス

## 現在の前提

- 主利用 provider は `japan-ai`
- `gemini` は補助用
- JAI API Key と JAI User ID は各ユーザーが settings で入力します
- 社内ユーザー検索は `directory.readonly` scope を使います

## セットアップ

1. 依存関係を入れます。

```bash
npm install
```

2. `.env.example` をもとに `.env` を作成します。

必要な主な値:

- `PLASMO_PUBLIC_GOOGLE_CLIENT_ID`
- `PLASMO_PUBLIC_JAPAN_AI_BASE_URL`
- `JAPAN_AI_BASE_URL`
- `JAPAN_AI_MODEL`
- `PLASMO_PUBLIC_GEMINI_BASE_URL`
- `PLASMO_PUBLIC_ORG_EMAIL_DOMAIN`

任意:

- `JAPAN_AI_USER_ID`
- `PLASMO_PUBLIC_JAPAN_AI_PORTAL_URL`
- `PLASMO_PUBLIC_GEMINI_PORTAL_URL`

3. env を確認します。

```bash
npm run env:check
```

4. 開発起動またはビルドします。

```bash
npm run build
```

## OAuth と拡張 ID

この拡張は固定の拡張 ID を使う構成です。

- 拡張 ID: `daokhhfffiphkcnikboheikakdnlcdhl`

Google OAuth の設定では、Chrome 拡張用 client ID を使用してください。  
`PLASMO_PUBLIC_GOOGLE_CLIENT_ID` には `.apps.googleusercontent.com` で終わる OAuth client ID を設定します。

## 権限

manifest では次を利用します。

- `identity`
- `storage`

OAuth scopes:

- `https://www.googleapis.com/auth/calendar`
- `https://www.googleapis.com/auth/directory.readonly`

host permissions:

- `https://www.googleapis.com/*`
- `https://people.googleapis.com/*`
- `https://api.japan-ai.co.jp/*`
- `https://generativelanguage.googleapis.com/*`

## 使い方

### 1. 初回設定

1. 拡張を開く
2. Google ログインする
3. 右上の `Settings` を開く
4. 必要に応じて以下を入力する
   - `JAPAN AI API Key`
   - `JAI User ID`
   - `Gemini API Key`

### 2. JAI API Key の発行

設定画面の `API Key` リンクから JAI のページを開けます。  
JAI のトップページの左下のアカウント → 設定 → 左下の Chat API から新規発行してください。

### 3. AI で入力

入力例:

```text
来週火曜 15時から16時 渋谷オフィスで田中さんと打ち合わせ
```

含めると解析しやすい情報:

- 日付
- 開始時間
- 終了時間
- 所要時間
- 場所
- 参加者
- 説明

補足:

- 参加者名は、ひらがなまたはローマ字で入力してください
- 説明を入れたい場合は改行して書くと整理されやすくなります
- AI の解析後、確認画面で参加者を検索・修正できます

### 4. 参加者検索

参加者は確認画面や手入力画面で検索できます。

- 社内ユーザーを検索
- 候補を選択して追加
- 必要ならメールアドレスを直接追加

AI 解析後の参加者は、組織ドメイン補完と People API による照合を行い、存在するユーザーだけを候補に反映します。

### 5. 競合表示

仮予定確認画面では、同時間帯の予定を表示します。

- 競合あり:
  - 予定名
  - 開始時刻
  - 終了時刻
- 競合なし:
  - `被っている予定はないです。`

重なっていても登録は可能です。

## ビルドと配布

ビルド:

```bash
npm run build
```

配布用 zip:

```bash
npm run package
```

生成物:

- 展開版: [build/chrome-mv3-prod](/Users/akito-shoji/dev/extension/browser/llm-google-calendar/build/chrome-mv3-prod)
- zip: [build/chrome-mv3-prod.zip](/Users/akito-shoji/dev/extension/browser/llm-google-calendar/build/chrome-mv3-prod.zip)

## 開発メモ

- `.env` は git 管理しません
- `client_secret_*.json` は git 管理しません
- ユーザー固有値である API Key / User ID は settings で保持します
- `.env.example` には公開して問題ない値だけを置きます

## 関連ファイル

- 仕様書: [docs/spec.md](/Users/akito-shoji/dev/extension/browser/llm-google-calendar/docs/spec.md)
- 環境変数チェック: [scripts/validate-env.mjs](/Users/akito-shoji/dev/extension/browser/llm-google-calendar/scripts/validate-env.mjs)
