# Claude Skills

個人用的 Claude Code skills。放在 `.claude/skills/` 底下，在這個 repo 開 Claude Code（含雲端 session）時會自動載入。

## 收錄

| Skill | 用途 | 來源 |
|---|---|---|
| `motionsites-web-builder` | 從真實設計出發，做電影感登陸頁／hero，截圖後修一輪 | [Motionsites-AI/claude-skill](https://github.com/Motionsites-AI/claude-skill) @ `a57e6d2` |

## 授權注意

`motionsites-web-builder` 的指令與程式碼為 MIT；`examples/` 與 `media/` 版權屬 MotionSites，只能用在以此 skill 製作的網站上。詳見該資料夾內的 `LICENSE`。

**本 repo 是公開的，因此 `examples/` 與 `media/` 已列入 `.gitignore`、不推上 GitHub。** 新環境需先用下方「更新 skill」指令補回，skill 才完整可用。

## 更新 skill

```
git clone --depth 1 https://github.com/Motionsites-AI/claude-skill /tmp/cs
rm -rf .claude/skills/motionsites-web-builder
cp -r /tmp/cs/plugins/motionsites-web-builder/skills/motionsites-web-builder .claude/skills/
cp /tmp/cs/LICENSE .claude/skills/motionsites-web-builder/
```

## 歷史

本 repo 原為「類固醇劑量換算計算機（for Notion）」，已停用；舊內容見 commit `a5a5893`。
