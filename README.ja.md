# Commitmas Tree

[English](README.md) | 日本語

GitHub のユーザー名を入れると、その人の今年のコントリビューションから、ドット絵のクリスマスツリーが育ちます。

- 活動するほど、木が高く育ち、飾りが増えます。
- 木の下のプレゼントを開けると、今年の記録が見られます。
- 別の形での作り直しや、PNG での保存ができます。
- X でシェアすると、投稿にツリーの画像のカードが出ます。

## 動かし方

`.env.local` に GitHub のトークンを書いて、開発サーバーを起動します。

```bash
GITHUB_TOKEN=github_pat_xxxxxxxx
```

```bash
npm install
npm run dev
```

Vercel 以外で公開するときは、シェアしたときのカードの画像の URL が正しくなるように、`SITE_URL`（例: `https://example.com`）も設定します。

## フォント

シェアしたときのカードの画像には、`assets/fonts/` の [DotGothic16](https://github.com/fontworks-fonts/DotGothic16) を使っています。ライセンスは [SIL Open Font License 1.1](assets/fonts/OFL.txt) です。

## 免責事項

本プロジェクトは個人開発による非公式のプロジェクトであり、
GitHubとの提携関係はなく、GitHubによる公式な承認を受けたものでもありません。
