# 轉盤式批量切半機（互動解說圖）

用 [anatomy](https://github.com/wheresryan22/anatomy) 技能的 iso kit 生成的可互動等角視角圖，說明一台不用電的批量藥錠切半機：

- 倒置藥瓶把藥錠灌進料斗，12 穴轉盤（厚度 = 藥錠厚度）每穴只放得下一粒。
- 壓下手掌按鈕：刀沿直徑切開刀下那一粒。
- 放手回程：刀先抬離轉盤 2 mm（空行程），棘爪才推轉盤轉 30°；兩個半粒轉到下一格，從底座的孔掉進抽屜，下一粒同時轉到刀下。

打開 `pill-splitter-light.html`（淺色）或 `pill-splitter.html`（深色）。按住圖或空白鍵壓刀，放手回程；不操作時會自動示範。

重新生成：

```sh
node pill-splitter/build.mjs          # 深色
node pill-splitter/build.mjs --light  # 淺色
```

`parts.mjs` 是模型（尺寸、行程、空行程、轉位角度）和會動的零件；`build.mjs` 是靜態零件和頁面。`kit/iso-kit.mjs` 複製自 anatomy（MIT，見 `kit/LICENSE-anatomy`）。

![preview](preview.png)
