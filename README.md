# Christmas Tree

GitHub のユーザー名を入れると、その人の今年のコントリビューションから、ドット絵のクリスマスツリーが育ちます。

- 活動するほど、木が高く育ち、飾りが増えます。
- 木の下のプレゼントを開けると、今年の記録が見られます。
- 別の形での作り直しや、PNG での保存ができます。

## 動かし方

`.env.local` に GitHub のトークンを書いて、開発サーバーを起動します。

```bash
GITHUB_TOKEN=github_pat_xxxxxxxx
```

```bash
npm install
npm run dev
```
