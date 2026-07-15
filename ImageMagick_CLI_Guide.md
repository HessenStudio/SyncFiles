# ImageMagick 命令行批量處理工具指南 (macOS M4 終極版)

本指南旨在詳盡說明部署於 `~/.image_tools.sh` 中的高級圖片處理工具集。這套工具針對 **Apple M4 芯片** 進行了指令集優化，並完全適配 **ImageMagick 7 (IM7)** 的最新語法，解決了複雜合成中的內存堆棧與競爭問題。

---

## 1. 環境配置與自動化

### 1.1 安裝核心依賴
本工具集依賴於 ImageMagick 7 及其底層庫，以及用於 AI 去背的 Python 環境：
```bash
brew install imagemagick
pip install rembg
```

### 1.2 自動加載機制
所有功能已模組化部署於 `~/Apps-Dev/ImageMagickTools/`。為了在終端隨時調用，需在 `~/.zshrc` 末尾添加：
```bash
source ~/Apps-Dev/ImageMagickTools/loader.sh
```
*   **模組結構**: 包含 `config.zsh` (配置), `basic.zsh` (基礎), `rembg.zsh` (去背), 及 `styles/` (藝術風格模組)。
*   **生效指令**: `source ~/.zshrc` 或 `source ~/Apps-Dev/ImageMagickTools/loader.sh`。

---

## 2. 基礎批量工具詳解

所有基礎指令均採用 `mogrify` 引擎，支持自動創建 `processed/` 目錄並保留原圖。

### 2.1 尺寸與格式轉換
*   **`img-resize [寬度]`**: 批量縮放。默認 1920px，自動保持長寬比。
*   **`img-to-png` / `img-to-jpg`**: 基礎格式轉換。
*   **`img-to-webp`**: **macOS 兼容性優化版**。使用 `webp:method=6` 高質量編碼，且不移除元數據，確保 Finder 預覽圖正常顯示。
*   **`img-lossless [png|webp]`**: 無損壓縮。推薦使用 `webp` 模式，其體積通常僅為 PNG 的 10%，且畫質完全一致。

### 2.2 專業剪裁與合成
*   **`img-crop [幾何參數]`**: `img-crop 500x500+10+10`。
    *   **技術特點**: 引入 `-gravity NorthWest` 與 `+repage`，解決了剪裁後畫布偏移導致的定位錯誤。
*   **`img-to-gif [延遲] [文件名]`**: 批量合併為 GIF。延遲單位為百分之一秒（如 20 = 0.2s）。

---

## 3. 背景移除 (Remove Background)

本工具提供兩種方案，分別應對不同複雜度的需求：

| 指令 | 技術原理 | 適用場景 |
| :--- | :--- | :--- |
| **`img-rembg`** | 顏色偏移法 (Fuzz Color) | **純色背景**。如白底商品圖，速度極快。 |
| **`img-ai-rembg`** | **AI 智慧識別 (U2Net 模型)** | **複雜背景**。自動識別主體（人、寵物、雜亂背景），邊緣處理平滑。 |

---

## 4. 藝術風格生態系統 (img-artify)

`img-artify` 採用了**「子風格系統」**，支持 `基礎風格:細分效果` 語法。

### 4.1 核心風格矩陣

#### 🎨 繪畫類 (Painterly)
*   **`oil` (專業油畫)**: 
    *   `oil` (標準) / `oil:heavy` (厚塗) / `oil:fine` (細膩)。
    *   **技術**: 放棄舊版 `paint`，改用 **Mode (眾數) 統計算法** 產生穩定的塊狀感，並疊加 **Emboss (浮雕)** 紋理層。
*   **`watercolor` (渲染水彩)**:
    *   `watercolor` (標準) / `watercolor:wet` (強暈染) / `watercolor:sketch` (重墨線) / `watercolor:soft` (柔和)。
    *   **技術**: 結合 **Bilateral Blur (雙邊濾鏡)** 保持邊緣，並用 **Sobel 算子** 提取手繪線稿進行乘法合成。

#### ✍️ 素描與炭筆 (Drawing)
*   **`sketch` (鉛筆素描)**:
    *   採用 **Color Dodge (顏色減淡)** 算法。通過將原圖與反相模糊後的圖層合成，精確提取照片的光影線條。支持 `:fine` 與 `:heavy` 子風格。
*   **`charcoal` (質感炭筆)**:
    *   在炭筆濾鏡基礎上，疊加了模擬碳粉顆粒的 **Gaussian Noise**，消除了數碼濾鏡的塑料感。

#### 🕰️ 復古混合類 (Vintage & Mixed)
*   **`vintage` (膠片復古)**:
    *   使用 **3x3 顏色矩陣** 實現專業色偏，並加入 **1x2 平鋪條紋** 模擬真實的老電影掃描線。
*   **`vin-wc` (旗艦級：復古水彩混合)**:
    *   **設計哲學**: 以水彩為視覺靈魂，以物理質感體現陳舊，徹底**杜絕了大面積發黃**。
    *   `vin-wc` (標準): 輕微褪色，帶有纖維紋理。
    *   `vin-wc:decay` (殘破): **(高階)** 疊加隨機生成的 **物理破損遮罩**，模擬顏料剝落與畫紙受損。
    *   `vin-wc:heavy` (濃厚): 低亮度、高飽和、帶有朦朧光霧效果。

---

## 5. 技術架構與性能優化 (M4 專項修復)

### 5.1 解決輸出全黑圖片 (Black Image Fix)
在 Apple M4 芯片上，ImageMagick 7 處理複雜的括號嵌套 `\( ... \)` 與合成（Compose）時，默認的 OpenMP 多線程可能導致圖片堆棧崩潰，產生全黑圖。
*   **解決方案**: 在所有 `img-artify` 專業風格的 `magick` 指令中顯式加入 `-limit thread 1`。
*   **效果**: 強制單線程順序處理像素塊，確保合成精度，徹底消除全黑圖現象。

### 5.2 模組化設計
本工具集已從單一腳本重構為模組化架構，各子風格 (如 `watercolor`, `oil_sketch`) 均擁有獨立腳本文件，便於維護與擴展。

### 5.3 物理質感生成算法

本工具集棄用了 IM 內置的 `sepia-tone` (因其會導致白色區塊變黃)，改用以下邏輯體現老化：
1.  **飽和度淡化**: 使用 `-modulate` 模擬顏料自然褪色。
2.  **物理凹凸**: 通過 `Noise + Emboss` 在不改變圖片顏色的前提下，注入紙張纖維感。
3.  **邊緣老化**: 使用高品質的暗角遮罩實現自然的光影過渡。

### 5.3 文件安全性
*   **Extended Globbing**: 腳本啟用了 Zsh 的擴展匹配 `(#i)`，確保 `.JPG` 與 `.jpg` 同時被選中。
*   **Null Glob**: 當目錄下沒有圖片時，指令會優雅提示「找不到文件」而不會觸發 Shell 報錯。

---

## 6. 快捷調用手冊

| 需求 | 指令建議 |
| :--- | :--- |
| **製作高品質商品透明圖** | `img-ai-rembg` |
| **模擬百年博物館畫作** | `img-artify vin-wc:decay` |
| **將照片轉為精細線稿** | `img-artify sketch:fine` |
| **極致節省空間且不損畫質** | `img-lossless webp` |
| **製作社交媒體動態圖** | `img-to-gif 15 my_memes` |

---
*文檔版本: 3.5.0*
*最後更新: 2026年3月25日*
*系統適配: macOS Sequoia / ImageMagick 7.1.1-x (M4 Chip)*
