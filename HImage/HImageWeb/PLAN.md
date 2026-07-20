# HImageWeb 產品規劃方案

> 將 HImageTools 100+ 種 ImageMagick 藝術濾鏡遷移至 Web 端，基於 magick-wasm 實現全客戶端圖片藝術化。

---

## 一、項目背景與目標

### 1.1 現狀

HImageTools 是一個基於 ImageMagick 7 的 Zsh 命令行工具集，通過插件化架構提供 100+ 種專業藝術風格濾鏡，涵蓋：

| 大類 | 風格數 | 代表風格 |
|------|--------|----------|
| 漫畫與插畫 (Cartoon & Illustration) | ~16 | 日系動漫、美系漫畫、歐系 ligne claire、手繪彩繪、馬克筆 |
| 經典繪畫 (Classic Painting) | ~20 | 古典油畫、印象派、表現主義、厚塗、文藝復興、水彩雙引擎、素描、炭筆、復古水彩手撕邊 |
| 復古與底片 (Retro & Vintage) | ~15 | 復古底片、棕褐色、舊照片、Lomo、夜景、霓虹、暮光 |
| 現代與普普 (Modern & Pop Art) | ~20 | 李希滕斯坦、沃荷拼貼、極簡普普、雙色調、三色調、像素藝術、馬賽克、抽象 |
| 蝕刻與材質 (Etching & Materials) | 4 | 畫紙蝕刻、石壁凹凸、沈木金雕、黑石板 |
| 特殊效果 (Special Effects) | ~18 | 暗角、漩渦、曝光過度、色散、黑白點陣、浮雕、色調分離、邊緣提取、負片反相 |

每個風格的實現在 `styles/*.zsh` 中以 `magick` 命令鏈實現，核心處理流程為：

1. **預處理**：圖片自動縮放至 1080P (1920x1080 max)，統一位深與色彩空間
2. **風格渲染**：通過 magick 命令鏈（median、bilateral-blur、canny、paint、compose、各種混合模式等）生成藝術效果
3. **後處理**：輸出優化後 WebP (Quality 80)，移除元數據

### 1.2 目標

**HImageWeb** 將上述 CLI 工具集完整遷移至瀏覽器端，核心目標：

- **零服務器依賴**：基於 magick-wasm (ImageMagick 的 WebAssembly 編譯版本)，所有圖片處理在瀏覽器本地完成
- **保持風格完整性**：將 Zsh 腳本中的 magick 命令鏈一比一映射為 magick-wasm API 調用
- **卓越用戶體驗**：設計直觀的 Web UI，讓非技術用戶也能輕鬆創作藝術化圖片
- **畫廊與分享**：提供作品管理、畫廊瀏覽與導出功能

### 1.3 目標用戶

- **普通用戶**：想要快速將照片轉換為藝術風格，無命令行經驗
- **設計師/創作者**：需要批量風格嘗試，比較不同濾鏡效果
- **社交媒體用戶**：製作獨特的頭像、封面圖或分享內容

---

## 二、產品規劃

### 2.1 產品定位

**"瀏覽器裡的藝術工作室"** — 一鍵將任何照片轉換為 100+ 種專業藝術風格，無需安裝、無需上傳、隱私安全（所有處理在本地完成）。

核心價值主張：
- **即時性**：打開瀏覽器即可使用，無需安裝任何軟件
- **隱私性**：圖片永不離開用戶設備，所有處理在 WebAssembly 沙箱中完成
- **專業性**：100+ 種精心調校的藝術風格，非簡單濾鏡疊加
- **可控性**：每種風格提供可調參數，用戶可微調效果

### 2.2 核心功能模塊

#### 模塊 A：圖片藝術化引擎 (Artify Studio)

這是產品的核心，用戶上傳圖片 → 選擇風格 → 調整參數 → 獲得結果。

**功能點：**
- 圖片上傳（拖拽/粘貼/文件選擇），支援 JPG/PNG/WebP/TIFF
- 風格分類瀏覽（6 大類，層級式導航，復刻 HImageTools 的 menu_manifest 結構）
- 預處理選項：自動 1080P 優化（可選關閉）、質量設定
- 風格參數調節：每種風格的關鍵參數可視化調整（如油畫筆觸強度、水彩濕度、像素塊大小等）
- 即時預覽（處理中顯示進度，完成後並排對比原圖 vs 結果）
- 批量處理：多張圖片同時套用同一風格
- 一鍵風格自檢（類似 img-artify-test）

#### 模塊 B：藝術畫廊 (Art Gallery)

管理用戶的藝術化作品。

**功能點：**
- 作品縮略圖網格瀏覽
- 按風格、日期分組篩選
- 全屏燈箱查看（帶原圖對比切換）
- 多選批量下載/刪除
- 作品元數據顯示（使用的風格、參數、處理時間）

#### 模塊 C：風格探索器 (Style Explorer)

幫助用戶快速找到想要的風格。

**功能點：**
- 風格預覽圖（每種風格的示例效果）
- 搜索與篩選（按名稱、類別）
- 風格對比模式：同一張圖同時展示多種風格結果（2×2 或 3×3 網格）
- 收藏常用風格

#### 模塊 C-1：風格預覽策略（混合方案）

風格預覽採用三層混合策略，平衡即時性與參考價值：

| 層級 | 觸發方式 | 內容 | 延遲 |
|------|----------|------|------|
| **L1 內置示例圖** | 風格卡片默認顯示 | 預先準備的高質量靜態 WebP 示例圖（每種風格一張精心挑選的圖片處理結果） | 0s（靜態資源） |
| **L2 用戶圖片渲染** | 用戶選中風格後 | 用用戶上傳的圖片完整執行風格處理（1080P 管線），在工作區展示結果 | 2-8s |
| **L3 Hover 微預覽** | 風格卡片 hover 1.5s 後觸發（可選增強） | 200px 縮略圖快速處理，在卡片旁彈出浮動預覽 | 0.3-0.8s |

各層級定位：
- **L1**（MVP 必須）：零延遲提供風格特徵參考，示例圖的生成可復用 HImageTools 的 `img-artify-all` 命令批量產出
- **L2** 是正常操作流程，用戶選中風格必然觸發，不屬於「預覽」範疇
- **L3** 為後續迭代的增強功能，MVP 階段可跳過

#### 模塊 D：導出與分享

**功能點：**
- 下載單張結果（WebP / PNG / JPG 可選格式）
- 批量打包下載（ZIP）
- 複製到剪貼板
- 輸出尺寸選項（原始尺寸 / 1080P / 自定義）

### 2.3 用戶流程

```
┌─────────────────────────────────────────────────────┐
│                    首頁 (Hero)                        │
│  拖拽圖片到此 → 開始創作                               │
│  [或者瀏覽風格畫廊獲得靈感]                              │
└─────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────┐
│              藝術化工作室 (Artify Studio)               │
│                                                       │
│  ┌──────────┐  ┌──────────────────────────────────┐  │
│  │ 原圖預覽  │  │         風格選擇面板               │  │
│  │          │  │  [分類標籤] [搜索]                 │  │
│  │          │  │  🎨 古典油畫                       │  │
│  │          │  │  🎭 日系動漫                       │  │
│  │          │  │  ...                               │  │
│  └──────────┘  └──────────────────────────────────┘  │
│                                                       │
│  ┌──────────────────────────────────────────────────┐ │
│  │              參數調節欄                            │ │
│  │  筆觸強度: ════════○════════ 70%                 │ │
│  │  色彩飽和: ═══════════○═════ 85%                 │ │
│  └──────────────────────────────────────────────────┘ │
│                                                       │
│  ┌──────────┐  ┌──────────────────────────────────┐  │
│  │ 結果預覽  │  │  操作按鈕                          │  │
│  │ (即時更新)│  │  [下載] [複製] [加入畫廊] [重試]   │  │
│  └──────────┘  └──────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### 2.4 信息架構

```
HImageWeb
├── /                    → 首頁 (Hero + 拖拽上傳)
├── /studio              → 藝術化工作室（主功能頁）
│   ├── 左側：圖片上傳/預覽區
│   ├── 右側：風格選擇 + 參數面板
│   └── 底部：結果展示 + 操作欄
├── /gallery             → 我的畫廊（作品管理）
├── /explore             → 風格探索（風格預覽與對比）
└── /about               → 關於（技術說明、致謝）
```

---

## 三、產品設計

### 3.1 設計理念

**關鍵詞：畫室感 · 工具性 · 專注 · 克制**

HImageWeb 的設計應傳達一種「數字畫室」的氛圍——既是一個專業創作工具，又有藝術空間的沉浸感。避免 SaaS 模板風格，採用源於繪畫工作室的材質語言。

### 3.2 視覺系統

#### 色彩方案

從繪畫工作室的物理環境提取色彩：

```
--canvas-white:    #FAF8F5   (畫布底色，主背景)
--charcoal-ink:    #2C2416   (炭筆墨色，主文字)
--oil-medium:      #4A3728   (調色油質感，輔助文字/邊框)
--vermilion:       #C84B31   (朱紅顏料，主強調色 — 用於 CTAs、選中狀態)
--cerulean:        #2D6A7B   (鈷藍顏料，次強調色 — 用於鏈接、信息標記)
--raw-umber:       #8B6F47   (生赭，暖灰調 — 用於卡片背景、分隔)
--warm-ochre:      #D4A843   (暖赭，金色點綴 — 用於特殊高亮、星標)
```

不使用常見的 SaaS 藍或科技紫。配色直接來自油畫顏料管上的名字。

#### 字體系統

選擇有「手工感」但依然清晰可讀的字體組合：

**Display**: [Fraunces](https://github.com/undercasetype/Fraunces) (Google Fonts)
- 用途：頁面標題、Hero、風格分類標題
- 特徵：Opera 級別的可變字體，有「軟襯線」的溫暖人文感，光學尺寸軸使其在大尺寸時展示精緻細節
- 權重：主要使用 Soft 實例 (wght 350-400, SOFT 100)

**Body**: [Instrument Serif](https://github.com/Instrument/instrument-serif) (Google Fonts)
- 用途：正文、說明文字、UI 控件標籤
- 特徵：簡潔過渡襯線，有鉛字印刷的痕跡感但不張揚

**UI/Code**: Inter (或系統 UI 字體棧)
- 用途：按鈕、輸入框、參數數值、進度指示
- 確保小字號清晰可讀

#### 佈局原則

- **非對稱工作室佈局**：主功能頁採用 1:1.4 的左右分欄（圖片:控制面板），而非 50:50
- **畫布感卡片**：風格選擇卡片帶有細微的紙紋理背景和軟陰影，模擬在畫布上排列色卡的感覺
- **充足的負空間**：讓圖片成為視覺焦點，UI 控件退居次要位置
- **響應式降級**：移動端切換為上下堆疊佈局，保留核心功能

### 3.3 核心頁面佈局

#### A. 首頁 (Hero)

```
┌─────────────────────────────────────────────────────────┐
│  [logo] HImage                              [畫廊] [關於] │
│                                                         │
│                                                         │
│             ┌─────────────────────────┐                 │
│             │                         │                 │
│             │    拖拽或粘貼圖片到此     │                 │
│             │    ──────────────────    │                 │
│             │    JPG / PNG / WebP      │                 │
│             │                         │                 │
│             │    [選擇文件]  [試試示例]  │                 │
│             │                         │                 │
│             └─────────────────────────┘                 │
│                                                         │
│    下方滾動 → 熱門風格快速入口 (6 個風格預覽卡片)          │
│                                                         │
│    100+ 種專業藝術風格 · 全本地處理 · 隱私安全             │
└─────────────────────────────────────────────────────────┘
```

Hero 的核心是一個大的拖拽區域，邊框使用虛線（1px dashed oil-medium），拖入時變為 vermilion 實線並有微妙的背景變化。不使用漸變背景或裝飾圖形，讓上傳區本身就是視覺焦點。

#### B. 藝術化工作室 (/studio)

桌面端採用 16:9 寬屏佈局（不使用傳統的 960px 居中寬度），充分利用顯示器橫向空間。左側為風格選擇區，右側為風格化前後對比區：

```
┌──────────────────────────────────────────────────────────────────┐
│  ← 換一張圖片  你的工作台 — {風格名稱}                              │
├──────────────────────────────────────────────────────────────────┤
│                        │                                          │
│  調色盤   {N} 種風格    │  完成作品                                │
│  [全部][經典繪畫][漫畫] │  拉動滑桿，細看改變                        │
│                        │                                          │
│  ┌──────┬──────┐      │  ┌────────────────────────────────────┐  │
│  │風格   │風格   │      │  │     ┌──────────────────────┐      │  │
│  │卡片   │卡片   │      │  │     │    CompareSlider      │      │  │
│  ├──────┼──────┤      │  │     │   原圖 ══●═══ 結果    │      │  │
│  │風格   │風格   │      │  │     └──────────────────────┘      │  │
│  │卡片   │卡片   │  ←縱 │  │                                    │  │
│  ├──────┼──────┤  向  │  │  [下載 WebP] [複製] [存入畫廊]       │  │
│  │風格   │風格   │  滾  │  └────────────────────────────────────┘  │
│  │卡片   │卡片   │  動  │                                         │
│  ├──────┼──────┤      │                                          │
│  │ ...  │ ...  │  無  │                                          │
│  │      │      │  橫  │                                          │
│  └──────┴──────┘  向  │                                          │
│                        │                                          │
│  ┌─ 微調筆觸 ────────┐ │                                          │
│  │ 筆觸強度 ═══○══ 70│ │                                          │
│  └──────────────────┘ │                                          │
└──────────────────────────────────────────────────────────────────┘
```

佈局要點：
- **左側（~340px）**：風格選擇區。上方橫向滾動的分類標籤，下方 2 列風格卡片網格，縱向滾動（無橫向滾動條）。底部為參數調節面板（選中風格且有可調參數時顯示）
- **右側（剩餘寬度）**：風格化前後對比區。僅展示 CompareSlider（拖動可對比原圖與結果），**移除原始圖片獨立預覽區域**。上方為操作按鈕（下載、複製、存入畫廊）
- **參數面板**：置於左側風格卡片下方，僅在當前風格有可調參數時顯示

移動端採用上下佈局，風格卡片在上方、對比區域在下方，優先選風格的移動端操作流程：

```
┌─────────────────────┐
│ 調色盤  {N} 種風格    │
│ [全部][經典繪畫][漫畫]│ ← 橫向滑動標籤
│                     │
│ ← 風格 | 風格 →     │ ← 2 列橫向滑動 (左右 swipe)
│ ← 卡片 | 卡片 →     │
│ ← 風格 | 風格 →     │
│ ← 卡片 | 卡片 →     │
│ ← 風格 | 風格 →     │
│                     │
│ 微調筆觸 (如有參數)   │
│ 筆觸強度 ═══○══ 70   │
├─────────────────────┤
│ [下載]  [複製]  [畫廊]│
├─────────────────────┤
│ ┌─────────────────┐ │
│ │  完成作品         │ │
│ │  拉動滑桿細看改變   │ │
│ │  CompareSlider   │ │
│ │  原圖 ══●═══ 結果 │ │
│ └─────────────────┘ │
└─────────────────────┘
```

佈局要點：
- **上方**：風格選擇區。分類標籤橫向滾動，風格卡片 2 列橫向滑動（左右 swipe），參數調節面板（如有參數時顯示）
- **中間**：操作按鈕行（下載、複製、存入畫廊）
- **下方**：風格化前後對比區（CompareSlider）

#### C. 畫廊 (/gallery)

```
┌──────────────────────────────────────────────────────────────┐
│  HImage Gallery                           [工作室] [探索風格] │
├──────────────────────────────────────────────────────────────┤
│  篩選：[全部風格 ▼] [本月 ▼]              [網格 ⬜⬜] [列表 ☰] │
│                                                              │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                       │
│  │      │ │      │ │      │ │      │                       │
│  │作品1 │ │作品2 │ │作品3 │ │作品4 │                       │
│  │      │ │      │ │      │ │      │                       │
│  │油畫  │ │動漫  │ │水彩  │ │普普  │                       │
│  └──────┘ └──────┘ └──────┘ └──────┘                       │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                       │
│  │      │ │      │ │      │ │      │                       │
│  │ ...  │ │ ...  │ │ ...  │ │ ...  │                       │
│  └──────┘ └──────┘ └──────┘ └──────┘                       │
│                                                              │
│  [選擇多張] [全選] [下載所選 (ZIP)] [刪除所選]                 │
└──────────────────────────────────────────────────────────────┘
```

### 3.4 交互細節

1. **風格選擇卡片**：hover 時輕微上浮 + 邊框變為 vermilion；選中時填充 vermilion 邊框 + 左側小豎線
2. **參數滑塊**：使用自定義滑塊樣式，滑塊軌道用 oil-medium，激活部分用 vermilion；拖動時數值字體變大
3. **處理進度**：顯示為畫筆刷過的動畫（水平進度條，帶輕微紋理）
4. **原圖/結果對比**：使用滑塊分割對比（drag-to-compare），用戶可拖動中線查看處理前後的差異
5. **畫廊燈箱**：點擊作品放大，左側原圖右側結果，支持鍵盤導航

### 3.5 空狀態與錯誤處理

- **無圖片時**：畫布區域顯示引導文字 "拖拽圖片到這裡，或點擊選擇文件"，帶一個輕柔的圖片圖標
- **處理失敗**：顯示具體錯誤原因（如 "圖片過大，請嘗試小於 8000×8000 的圖片"），並提供建議操作
- **畫廊為空**：顯示 "還沒有作品，去工作室創建第一幅吧" 帶一個指向工作室的 CTA 按鈕

---

## 四、技術方案

### 4.1 技術選型

| 層級 | 技術 | 理由 |
|------|------|------|
| **圖像處理引擎** | magick-wasm (v0.x) | ImageMagick 官方 WASM 編譯，CLI 命令可直接映射為 API 調用 |
| **前端框架** | React 18 + TypeScript | 生態成熟，狀態管理靈活，適合複雜交互 |
| **構建工具** | Vite 5 | 快速 HMR，對 WASM 資源加載有良好支持 |
| **樣式方案** | Tailwind CSS + CSS Modules (關鍵組件) | Tailwind 用於快速佈局，自定義視覺用 CSS Modules |
| **狀態管理** | Zustand | 輕量級，適合圖片處理結果的本地管理 |
| **圖片存儲** | IndexedDB (via idb-keyval) | 畫廊作品持久化，不佔用內存 |
| **路由** | React Router v6 | SPA 路由，支持 /studio、/gallery、/explore |
| **測試** | Vitest + React Testing Library | 風格映射邏輯需要充分測試 |
| **部署** | Cloudflare Pages / Vercel | 靜態站點部署，全球 CDN |

### 4.2 magick-wasm 適配策略

HImageTools 的每個風格本質上是一個 `magick` 命令鏈。magick-wasm 提供與 CLI 對應的 API，核心思路是建立一個 **命令轉譯層 (Command Translation Layer)**。

#### 架構設計

```
┌──────────────────────────────────────────────────────────┐
│                  Style Definition Registry                │
│  (每個風格定義為一個聲明式對象，而非命令字符串)              │
│                                                          │
│  oil_classical = {                                       │
│    pipeline: [                                           │
│      { op: "modulate", args: [110, 115, 100] },         │
│      { op: "gamma", args: [1.05] },                     │
│      { op: "statistic", args: ["Median", "7x7"] },      │
│      { op: "bilateralBlur", args: ["0x20"] },           │
│      { op: "paint", args: [3] },                        │
│      { op: "cloneAndComposite", ... },                  │
│      ...                                                │
│    ],                                                    │
│    params: {                                             │
│      brushStrength: { min: 0, max: 100, default: 70,    │
│                        mapsTo: "paint.amount" },         │
│      colorSaturation: { min: 0, max: 200, default: 115, │
│                         mapsTo: "modulate.saturation" }, │
│    }                                                     │
│  }                                                       │
└──────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────┐
│                Command Translation Engine                 │
│                                                          │
│  1. 接收 Style Definition                                │
│  2. 合併用戶參數覆寫                                       │
│  3. 轉換為 magick-wasm 的 ImageCommand 序列               │
│  4. 調用 magick-wasm 執行                                │
│  5. 返回處理後的 ImageBlob                               │
└──────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────┐
│                  magick-wasm Runtime                      │
│  ImageMagick 7.x compiled to WebAssembly                 │
│  - MagickImage API                                       │
│  - execute(command: ImageCommand[]) → MagickImage        │
│  - write(format: MagickFormat, blob: Blob)               │
└──────────────────────────────────────────────────────────┘
```

#### 關鍵技術決策

**1. 風格定義格式**

每種風格定義為一個 JSON/TS 對象，包含：
- `id`: 風格唯一標識（如 `oil:classical`）
- `category`: 所屬分類
- `pipeline`: 有序的 ImageMagick 操作序列
- `params`: 可調參數定義（名稱、範圍、默認值、映射關係）
- `description`: 風格描述（多語言）

**2. 操作映射表**

建立 CLI 參數 → magick-wasm API 的映射表：

| CLI 操作 | magick-wasm 對應 |
|----------|-----------------|
| `-auto-orient` | `MagickImage.autoOrient()` |
| `-modulate B,S,H` | `MagickImage.modulate(brightness, saturation, hue)` |
| `-gamma N` | `MagickImage.gamma(N)` |
| `-statistic Median WxH` | `MagickImage.statistic(StatisticType.Median, w, h)` |
| `-blur 0xR` | `MagickImage.blur(0, R)` |
| `-bilateral-blur 0xR` | 需用 `MagickImage.bilateralBlur()` 或自定義實現 |
| `-paint N` | `MagickImage.oilPaint(N)` |
| `-canny RxS+L%+H%` | `MagickImage.cannyEdge(R, S, L, H)` |
| `-colorspace gray` | `MagickImage.colorspace(ColorspaceType.Gray)` |
| `-edge N` | `MagickImage.edge(N)` |
| `-negate` | `MagickImage.negate()` |
| `-threshold N%` | `MagickImage.threshold(N)` |
| `-transparent color` | `MagickImage.transparent(color, false)` |
| `-fill color -opaque color` | `MagickImage.opaque(targetColor, fillColor)` |
| `-morphology Dilate Disk:N` | `MagickImage.morphology(MorphologyMethod.Dilate, Kernel.Disk, N)` |
| `+clone ... -compose mode -composite` | `MagickImage.composite(other, CompositeOperator.Mode)` |
| `-shade AzxEl` | `MagickImage.shade(azimuth, elevation)` |
| `-sigmoidal-contrast C,M%` | `MagickImage.sigmoidalContrast(true, C, M)` |
| `-emboss RxS` | `MagickImage.emboss(R, S)` |
| `-attenuate N +noise Gaussian` | `MagickImage.addNoise(NoiseType.Gaussian, N)` |

**3. 複雜操作的處理**

某些 HImageTools 使用的進階操作在 magick-wasm 中可能沒有直接對應的 API：

- `-connected-components` / `-define`：需要檢查 magick-wasm 是否暴露 `MagickImage.connectedComponents()` 或需用原生 WASM 調用
- `-function polynomial`：可能需通過 `MagickImage.function()` 或自定義像素操作
- `-sparse-color barycentric`：需驗證 magick-wasm 的支持情況
- `-ordered-dither`：需檢查對應 API
- `-shade` / `-compose hardlight` / `-compose softlight` 等混合模式：需要逐一確認對應的 CompositeOperator 枚舉值

**降級策略**：對於 magick-wasm 尚不支持的少數操作，先用近似替代方案，標記為 "實驗性" 風格，待 magick-wasm 更新後完善。

**4. 預處理管線**

在應用風格之前，統一執行預處理（對應 preprocess.zsh）：

```
autoOrient() → resize(1920, 1080, { onlyShrink: true }) → 
colorspace(sRGB) → depth(8) → strip()
```

用戶可選擇跳過預處理（保留原始尺寸）。

**5. 輸出管線**

風格處理完成後，執行輸出優化（對應 compress.zsh）：

```
strip() → quality(80) → write(MagickFormat.WebP)
```

用戶可選擇輸出格式（WebP / PNG / JPG）和質量。

### 4.3 前端架構

```
src/
├── engine/                    # magick-wasm 命令轉譯引擎
│   ├── magick-bridge.ts       # magick-wasm 初始化與生命周期管理
│   ├── command-translator.ts  # Style Definition → MagickImage 操作序列
│   ├── operations-map.ts      # CLI 操作 → WASM API 映射表
│   └── pipeline-runner.ts     # 完整管線執行器（預處理→風格→後處理）
│
├── styles/                    # 風格定義（參考 HImageTools/styles/）
│   ├── registry.ts            # 風格註冊中心
│   ├── categories.ts          # 分類定義
│   ├── cartoon.ts             # 漫畫風格定義
│   ├── oil.ts                 # 油畫風格定義
│   ├── watercolor.ts          # 水彩風格定義
│   ├── popart.ts              # 普普風格定義
│   ├── vintage.ts             # 復古風格定義
│   ├── etching.ts             # 蝕刻風格定義
│   ├── effects.ts             # 特殊效果定義
│   ├── handpaint.ts           # 手繪彩繪定義
│   ├── sketch.ts              # 素描定義
│   ├── sepia.ts               # 棕褐色定義
│   └── ...                    # 其他風格
│
├── components/                # React UI 組件
│   ├── layout/                # 佈局組件
│   │   ├── AppShell.tsx       # 全局佈局（Header + Content）
│   │   └── Header.tsx         # 導航標頭
│   ├── hero/                  # 首頁組件
│   │   ├── HeroSection.tsx    # Hero 區域
│   │   └── DropZone.tsx       # 拖拽上傳區
│   ├── studio/                # 工作室頁面組件
│   │   ├── StudioLayout.tsx   # 工作室主佈局
│   │   ├── ImagePreview.tsx   # 原圖/結果預覽（帶對比滑塊）
│   │   ├── StyleSelector.tsx  # 風格分類選擇器
│   │   ├── StyleCard.tsx      # 單個風格卡片
│   │   ├── ParamPanel.tsx     # 參數調節面板
│   │   ├── ParamSlider.tsx    # 自定義滑塊
│   │   ├── ProgressBar.tsx    # 處理進度
│   │   └── ActionBar.tsx      # 操作按鈕組
│   ├── gallery/               # 畫廊組件
│   │   ├── GalleryGrid.tsx    # 作品網格
│   │   ├── GalleryItem.tsx    # 單個作品卡片
│   │   ├── GalleryFilter.tsx  # 篩選欄
│   │   └── Lightbox.tsx       # 全屏燈箱
│   ├── explore/               # 風格探索組件
│   │   ├── StyleGrid.tsx      # 風格預覽網格
│   │   └── StyleCompare.tsx   # 多風格對比
│   └── shared/                # 共享組件
│       ├── Button.tsx
│       ├── Select.tsx
│       └── Toast.tsx
│
├── stores/                    # Zustand 狀態管理
│   ├── image-store.ts         # 當前處理圖片狀態
│   ├── style-store.ts         # 選中風格與參數狀態
│   ├── gallery-store.ts       # 畫廊作品狀態 (IndexedDB 持久化)
│   └── ui-store.ts            # UI 狀態（面板展開、主題等）
│
├── hooks/                     # 自定義 Hooks
│   ├── useMagickEngine.ts     # magick-wasm 初始化和調用
│   ├── useImageProcessing.ts  # 圖片處理流程控制
│   ├── useGallery.ts          # 畫廊 CRUD 操作
│   └── useDebounce.ts         # 參數防抖
│
├── pages/                     # 路由頁面
│   ├── HomePage.tsx
│   ├── StudioPage.tsx
│   ├── GalleryPage.tsx
│   ├── ExplorePage.tsx
│   └── AboutPage.tsx
│
├── utils/                     # 工具函數
│   ├── image-utils.ts         # 圖片尺寸、格式處理
│   ├── file-utils.ts          # Blob/File/Base64 轉換
│   └── indexeddb.ts           # IndexedDB 封裝
│
├── App.tsx                    # 路由配置
├── main.tsx                   # 入口
└── index.css                  # 全局樣式 (Tailwind + 自定義)
```

### 4.4 關鍵性能考量

| 問題 | 解決方案 |
|------|----------|
| **WASM 加載時間** | magick-wasm ~8MB，首次加載使用 loading screen；利用 Service Worker 緩存 |
| **大圖處理耗時** | 預處理強制 1080P；顯示進度條 + 預計剩餘時間；使用 Web Worker 避免阻塞 UI |
| **批量處理** | 串行隊列處理（WASM 單線程限制），每張完成即顯示 |
| **畫廊存儲** | IndexedDB 存儲縮略圖（200px）+ 原圖 WebP blob，限制總容量（用戶可清理） |
| **內存管理** | 處理完後立即釋放 MagickImage 對象；不保留中間步驟的圖像數據 |

### 4.5 Web Worker 架構

為避免主線程阻塞，magick-wasm 應在 Web Worker 中運行：

```
主線程 (UI)                          Worker 線程
─────────                           ──────────
用戶選擇風格 + 參數                   
     │                               
     ├── postMessage({               │
     │     image, style, params      │  初始化 magick-wasm (首次)
     │   }) ─────────────────────→   │
     │                               │  執行預處理管線
     │                               │  執行風格渲染
     │                               │  執行輸出優化
     │                               │  
     │   ←───────────────────────    │  postMessage({ 
     │   onmessage({ resultBlob,     │    type: "progress", percent })
     │     progress })               │  postMessage({ 
     │                               │    type: "complete", blob })
     │                               │
    顯示結果                                                   │
```

### 4.6 開發階段規劃

| 階段 | 範圍 | 預計工作 |
|------|------|----------|
| **Phase 0: 可行性驗證** | magick-wasm 核心能力驗證 | 選取 3 個代表性風格（oil:classical、cartoon:anime、popart:warhol）在 WASM 環境中實現，驗證命令映射完整性 |
| **Phase 1: 核心引擎** | 命令轉譯層 + 基礎流水線 | 完成 operations-map、command-translator、pipeline-runner，支持預處理和後處理 |
| **Phase 2: 風格遷移** | 分批實現 100+ 風格定義 | 按類別分批：先經典繪畫(20) → 漫畫(16) → 特效(18) → 普普(20) → 復古(15) → 蝕刻(4)，每批完成即測試 |
| **Phase 3: UI 開發** | 前端界面實現 | Hero、Studio、Gallery、Explore 四頁，參數面板，對比滑塊 |
| **Phase 4: 優化與測試** | 性能優化、兼容性測試 | WASM 加載優化、大圖處理、移動端適配、瀏覽器兼容 |
| **Phase 5: 部署上線** | CI/CD、部署、監控 | Cloudflare Pages 部署、性能監控、用戶反饋收集 |

### 4.7 技術風險與緩解

| 風險 | 影響 | 緩解措施 |
|------|------|----------|
| magick-wasm 不支持某些高級 ImageMagick 操作 | 部分風格無法完整復現 | Phase 0 先行驗證；記錄不支持的操作；尋找 WASM 層後備方案（如直接用 C API binding） |
| WASM 文件過大影響加載 | 首次訪問等待時間過長 | 展示加載動畫；Service Worker 預緩存；考慮 lazy load |
| 大圖處理導致瀏覽器 OOM | 崩潰或用戶體驗差 | 強制 1080P 預處理；內存監控；處理失敗時自動降級尺寸 |
| 瀏覽器兼容性 (Safari WASM) | 部分用戶無法使用 | Safari 對 WASM 支持已成熟(15+)，但需測試；提供不支持時的降級提示 |

---

## 五、優先級與 MVP 定義

### MVP (Minimum Viable Product)

第一版應包含：

1. **核心藝術化引擎**：支持至少 30 種精選風格（覆蓋全部 6 大類的代表性風格）
2. **基礎 UI**：Hero 上傳頁 + Studio 工作頁（風格選擇 + 參數調節 + 結果下載）
3. **預處理 + 輸出優化**：1080P 自動縮放 + WebP 輸出
4. **基礎畫廊**：IndexedDB 保存作品，簡單縮略圖瀏覽

### 後續迭代

- **V1.1**: 補全剩餘 70+ 風格
- **V1.2**: 完整畫廊功能（篩選、燈箱、批量操作）
- **V1.3**: 風格探索器 + 對比模式
- **V1.5**: 批量處理、風格收藏
- **V2.0**: 多語言、PWA 支持、分享功能

---

## 六、下一步行動

1. **方案審查**：確認產品規劃、設計方向、技術方案
2. **Phase 0 啟動**：搭建 magick-wasm 測試環境，驗證核心命令映射
3. **詳細任務拆分**：方案確認後，將各階段拆分為具體開發任務

---

## 變更記錄

| 版本 | 日期 | 變更內容 | 原因 |
|------|------|----------|------|
| v1.1 | 2026-07-17 | 新增模塊 C-1「風格預覽策略」— 採用 L1 內置示例圖 + L2 用戶觸發渲染 + L3 Hover 微預覽的三層混合方案 | 相比純即時處理預覽，內置示例圖技術風險更低、用戶體驗更好，MVP 階段可優先落地 L1+L2 |

---

*文檔版本: v1.1 · 日期: 2026-07-17*