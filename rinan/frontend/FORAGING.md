# 日南生根｜七星瓢蟲

進入 /#/wall?view=bug 可觀看自主飛行、降落、休息與沿葉脈行走。搖桿或拖曳可改為手動，選「自由飛行」可恢復。投影仍使用步行導覽。減少動態效果設定下預設不自動飛行。

## 模型

使用 Blender 4.3.2 在 rinan/frontend 執行以下指令，即可重建網頁模型。

```sh
blender -b -t 2 --factory-startup --python scripts/ladybird.py
node --test --test-concurrency=1 tests/*.test.js
npm run build:forest
```

public/forest/ladybird-v3.glb 共 15 個物件，50,000 個三角面，公尺制。左右鞘翅、後翅與翅脈各自繞基部旋轉。六足依三足步態交替活動。src/three/ladybird.js 會核對模型總面數和可動部件數。只在開啟瓢蟲視角時載入，下載期間或失敗時保留輕量模型。已移除原本的獵物、進食、飢餓、追蹤和食物偏好機制。

## 飛行與葉面

背景分區選點改編自 Wang 等人 2013，https://pmc.ncbi.nlm.nih.gov/articles/PMC3872433/ 。採用截斷冪律距離與相關方向擾動。啟動時序參考 Pristurus 實拍 https://commons.wikimedia.org/wiki/File:Coccinella_septempunctata.ogv 。動作速度為展示設定。

先確認落點上方淨空，升高後橫移，再下降至葉脈。樹幹使用近似範圍。休息與行走期間鏡頭保持方向，瓢蟲獨立轉動。低能量時延長停留。瀏覽器記憶只使用虛擬植株位置和造訪時間，最多 128 筆，讀入時略過一天前的紀錄。

## 回復

對這次提交執行 git revert 可回復上一版，原始基準為 5033365eee9fe7d9569f84036ef43b98996592f4。
