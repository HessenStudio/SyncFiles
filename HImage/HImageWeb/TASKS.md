# HImageWeb 開發任務拆分

> 基於已確認的產品規劃方案，將開發過程拆分為可執行的具體任務。
> 每個任務包含：目標、輸入/輸出、驗收標準、預計依賴。

---

## Phase 0: 可行性驗證 (P0)

**目標**: 驗證 magick-wasm 能否完整支持 HImageTools 的 ImageMagick 命令鏈。

### 任務 0.1: 搭建 magick-wasm 測試環境
- **描述**: 初始化 Vite + React + TypeScript 項目，集成 magick-wasm，建立基礎 WASM 加載與調用框架
- **輸入**: PLAN.md 技術方案
- **輸出**: 
  - 可運行的 Vite 項目骨架
  - magick-wasm 成功初始化的 Demo 頁面
  - `engine/magick-bridge.ts` 初始版本
- **驗收**: 能夠在瀏覽器中載入 magick-wasm，對一張測試圖片執行 `autoOrient()` + `resize()` + `write()` 並顯示結果

### 任務 0.2: 命令映射表建立 (operations-map)
- **描述**: 逐一對照 HImageTools 所有 styles/*.zsh 中使用的 magick 命令參數，建立 CLI→WASM API 的完整映射表
- **輸入**: 19 個 styles/*.zsh 文件 + 其他 .zsh 文件中的 magick 調用
- **輸出**: 
  - `engine/operations-map.ts` — 完整映射表（操作名 → WASM API 簽名 + 參數轉換邏輯）
  - `docs/operations-coverage.md` — 操作覆蓋率報告（哪些已支持、哪些需替代方案、哪些暫不支持）
- **驗收**: 映射表覆蓋所有 HImageTools 中使用的 ImageMagick 操作，標記每個操作的支持狀態

### 任務 0.3: 代表性風格驗證 (3 個風格)
- **描述**: 選取 oil:classical（最複雜的命令鏈）、cartoon:anime（多層合成+網點）、popart:warhol（2×2 拼貼）三個風格，在 magick-wasm 中完整實現並對比 CLI 輸出
- **輸入**: styles/oil.zsh、styles/cartoon.zsh、styles/popart.zsh 中的對應函數
- **輸出**: 
  - `styles/oil.ts`、`styles/cartoon.ts`、`styles/popart.ts` 初始風格定義
  - 3 組對比圖（CLI 輸出 vs WASM 輸出）
- **驗收**: WASM 輸出與 CLI 輸出的視覺差異在可接受範圍內（結構一致，色彩偏差 <5%）

### 任務 0.4: 命令轉譯引擎原型
- **描述**: 基於驗證結果，實現 `command-translator.ts` 原型，將風格定義的 pipeline 轉換為 magick-wasm ImageCommand 序列
- **輸入**: 任務 0.2 的映射表 + 任務 0.3 的風格定義格式
- **輸出**: `engine/command-translator.ts` 原型
- **驗收**: 能將 oil:classical 的完整 pipeline（~15 步操作）正確轉換並執行

---

## Phase 1: 核心引擎 (P1)

**目標**: 建立完整的圖片處理引擎，包括命令轉譯、管線執行、參數系統、Worker 通信。

**依賴**: Phase 0 完成

### 任務 1.1: 完善命令轉譯層
- **描述**: 基於 Phase 0 原型，完善 `command-translator.ts`，支持所有已確認可映射的操作；添加錯誤處理與降級邏輯
- **輸出**: 
  - 完整的 `engine/command-translator.ts`
  - 操作映射單元測試 (Vitest)
- **驗收**: 所有已支持操作 100% 單元測試覆蓋；不支持操作有明確的降級路徑和警告

### 任務 1.2: 管線執行器 (Pipeline Runner)
- **描述**: 實現完整的預處理→風格渲染→後處理管線，支持進度回調
- **輸出**: `engine/pipeline-runner.ts`
- **驗收**: 能執行完整三階管線，準確報告進度（預處理 10%、風格渲染 80%、後處理 10%）

### 任務 1.3: Web Worker 架構
- **描述**: 將 magick-wasm 運行移至 Web Worker，實現主線程→Worker 的消息通信
- **輸出**: 
  - `workers/magick-worker.ts` — Worker 線程代碼
  - `hooks/useMagickEngine.ts` — 主線程 Hook
- **驗收**: 處理 1920×1080 圖片時 UI 主線程無阻塞（FPS 保持 60）；進度信息正確傳遞

### 任務 1.4: 參數系統
- **描述**: 實現風格參數的定義、驗證、合併與映射系統；用戶參數值自動注入 pipeline 對應位置
- **輸出**: 
  - `engine/params-resolver.ts`
  - 每個風格定義的 `params` 字段標準化
- **驗收**: 修改 oil:classical 的 brushStrength 參數後，pipeline 中對應的 paint 數值正確變化

### 任務 1.5: 圖片輸入/輸出工具
- **描述**: 實現圖片格式檢測、尺寸讀取、Blob/File/Base64 轉換、IndexedDB 存儲工具
- **輸出**: 
  - `utils/image-utils.ts`
  - `utils/file-utils.ts`
  - `utils/indexeddb.ts`
- **驗收**: 支持 JPG/PNG/WebP/TIFF 輸入；能正確讀取圖片尺寸和格式；IndexedDB 讀寫正常

---

## Phase 2: 風格遷移 (P2)

**目標**: 分批將 100+ 種風格從 Zsh 腳本遷移為 TypeScript 風格定義。

**依賴**: Phase 1 完成（引擎就緒）

### 任務 2.1: 經典繪畫類 (20 風格)
- **描述**: 遷移 oil(7)、watercolor(4+4)、sketch(3)、charcoal(3)、ballpoint、vin-wc(5)、handpaint(4)、marker 風格
- **文件**: `styles/oil.ts`, `styles/watercolor.ts`, `styles/sketch.ts`, `styles/handpaint.ts`, `styles/marker.ts`
- **驗收**: 每個子風格能通過 pipeline-runner 執行並輸出正確結果

### 任務 2.2: 漫畫與插畫類 (16 風格)
- **描述**: 遷移 cartoon(8)、illust(3)、handpaint 其餘子風格
- **文件**: `styles/cartoon.ts`, `styles/illust.ts`
- **驗收**: 同上

### 任務 2.3: 現代與普普類 (20 風格)
- **描述**: 遷移 popart(11)、abstract(2)、pixelate(4)、mosaic(3)、duotone(7)、tritone(1)
- **文件**: `styles/popart.ts`, `styles/pixelate.ts`, `styles/duotone.ts`, etc.
- **驗收**: 同上

### 任務 2.4: 復古與底片類 (15 風格)
- **描述**: 遷移 vintage(3)、sepia(5)、antique、aged-photo、lomo、night(5)、neon、twilight
- **文件**: `styles/vintage.ts`, `styles/sepia.ts`, `styles/night.ts`, etc.
- **驗收**: 同上

### 任務 2.5: 蝕刻與特效類 (22 風格)
- **描述**: 遷移 etching(4)、vignette(6)、swirl(4)、solarize(3)、chromatic(3)、monochrome(3)、emboss(2)、posterize(3)、edge(2)、invert
- **文件**: `styles/etching.ts`, `styles/effects.ts`, etc.
- **驗收**: 同上

### 任務 2.6: 風格註冊中心
- **描述**: 實現 `styles/registry.ts` 和 `styles/categories.ts`，將所有遷移完成的風格統一分類註冊
- **輸出**: 
  - 風格查詢 API（按分類、ID、關鍵詞）
  - 分類層級結構（對應 menu_manifest 的層級式導航）
- **驗收**: 能按分類列出所有風格；風格搜索功能正確

---

## Phase 3: UI 開發 (P3)

**目標**: 實現完整的前端界面。

**依賴**: Phase 1 完成（引擎就緒），Phase 2 可並行進行

### 任務 3.1: 設計系統落地
- **描述**: 將 PLAN.md 中的設計 Token 轉換為 Tailwind 配置 + CSS 變量；建立基礎 UI 組件庫
- **輸出**: 
  - `tailwind.config.ts` 自定義主題
  - `index.css` 全局樣式與 CSS 變量
  - `components/shared/` 基礎組件 (Button, Select, Toast, etc.)
- **驗收**: 色彩、字體、間距正確應用到全局樣式

### 任務 3.2: App Shell + 路由
- **描述**: 實現全局佈局（Header + Content Area）、React Router 路由配置、頁面間導航
- **輸出**: 
  - `components/layout/AppShell.tsx`
  - `components/layout/Header.tsx`
  - `App.tsx` 路由配置
- **驗收**: 5 個路由正常切換；Header 導航正確高亮當前頁面

### 任務 3.3: 首頁 (Hero + DropZone)
- **描述**: 實現首頁的拖拽上傳區域、示例圖片入口、熱門風格預覽卡片
- **輸出**: 
  - `pages/HomePage.tsx`
  - `components/hero/HeroSection.tsx`
  - `components/hero/DropZone.tsx`
- **驗收**: 拖拽圖片進入 DropZone 後自動跳轉到 Studio 頁面；粘貼圖片支持

### 任務 3.4: 藝術化工作室頁面
- **描述**: 實現工作室核心 UI：原圖預覽、風格分類選擇器、風格卡片網格、參數調節面板、結果預覽+對比滑塊、操作按鈕
- **輸出**: 
  - `pages/StudioPage.tsx`
  - `components/studio/` 全部組件
  - `stores/image-store.ts`
  - `stores/style-store.ts`
- **驗收**: 
  - 用戶能上傳圖片 → 選擇分類 → 選擇風格 → 調整參數 → 查看結果
  - 原圖/結果對比滑塊拖動流暢
  - 處理進度正確顯示
  - 移動端佈局切換為上下堆疊

### 任務 3.5: 畫廊頁面
- **描述**: 實現畫廊網格、篩選（按風格/日期）、燈箱查看、多選批量操作
- **輸出**: 
  - `pages/GalleryPage.tsx`
  - `components/gallery/` 全部組件
  - `stores/gallery-store.ts`
- **驗收**: 
  - 作品正確從 IndexedDB 加載顯示
  - 篩選功能正常
  - 燈箱支持原圖/結果切換和鍵盤導航
  - 批量下載生成 ZIP

### 任務 3.6: 風格探索頁面
- **描述**: 實現風格預覽網格、風格搜索、多風格對比模式（2×2 / 3×3）
- **輸出**: 
  - `pages/ExplorePage.tsx`
  - `components/explore/` 全部組件
- **驗收**: 
  - 每種風格有示例預覽圖
  - 對比模式能使用同一張測試圖同時展示多風格結果
  - 搜索正確篩選

### 任務 3.7: 響應式與動畫
- **描述**: 移動端適配（≤768px 上下堆疊佈局）；核心交互動畫（頁面切換、卡片 hover、進度條）；無障礙基礎
- **輸出**: 各組件的響應式樣式 + 動畫定義
- **驗收**: 
  - 移動端所有核心功能可用
  - `prefers-reduced-motion` 正確禁用動畫
  - Tab 鍵盤導航可用

---

## Phase 4: 優化與測試 (P4)

**目標**: 性能優化、兼容性測試、錯誤處理完善。

**依賴**: Phase 3 完成

### 任務 4.1: WASM 加載優化
- **描述**: Service Worker 預緩存 magick-wasm；加載畫面設計；首次訪問體驗優化
- **驗收**: 首次加載 ≤5s（3G 網絡）；二次訪問 ≤1s（Service Worker 緩存命中）

### 任務 4.2: 大圖處理測試
- **描述**: 測試不同尺寸圖片的處理時間和內存佔用；設定合理的尺寸閾值
- **驗收**: 8000×8000 圖片不導致崩潰（自動降級）；處理時間在可接受範圍

### 任務 4.3: 瀏覽器兼容性測試
- **描述**: Chrome、Firefox、Safari、Edge 最新版本的完整功能測試
- **驗收**: 四大瀏覽器核心功能正常

### 任務 4.4: 錯誤處理完善
- **描述**: 統一錯誤處理策略；用戶友好的錯誤提示；處理失敗的自動重試
- **驗收**: 所有已知錯誤場景有對應的用戶提示和恢復路徑

---

## Phase 5: 部署上線 (P5)

**目標**: 生產環境部署。

### 任務 5.1: CI/CD 配置
- **描述**: GitHub Actions 自動構建 + Cloudflare Pages 自動部署
- **驗收**: Push to main → 自動部署到生產環境

### 任務 5.2: 性能監控
- **描述**: Web Vitals 監控；WASM 加載時間追蹤；錯誤上報
- **驗收**: LCP < 3s, FID < 100ms, CLS < 0.1

### 任務 5.3: 用戶文檔
- **描述**: 使用說明、風格指南、FAQ
- **輸出**: `docs/user-guide.md`

---

## 任務依賴關係圖

```
Phase 0 (可行性驗證)
├── 0.1 測試環境搭建
├── 0.2 命令映射表 ← 0.1
├── 0.3 代表性風格驗證 ← 0.2
└── 0.4 命令轉譯引擎原型 ← 0.2, 0.3
         │
Phase 1 (核心引擎) ← Phase 0
├── 1.1 完善命令轉譯層 ← 0.4
├── 1.2 管線執行器 ← 1.1
├── 1.3 Web Worker ← 1.2
├── 1.4 參數系統 ← 1.1
└── 1.5 圖片 I/O 工具 (獨立)
         │
    ┌────┴────┐
    │         │
Phase 2       Phase 3 (UI) ← Phase 1
(風格遷移)    ├── 3.1 設計系統落地
├── 2.1-2.5  ├── 3.2 App Shell + 路由 ← 3.1
│   風格批次  ├── 3.3 首頁 ← 3.2
└── 2.6      ├── 3.4 工作室 ← 3.2, Phase 2.6
    註冊中心  ├── 3.5 畫廊 ← 3.2
              ├── 3.6 風格探索 ← 3.2, Phase 2.6
              └── 3.7 響應式與動畫 ← 3.3-3.6
                   │
Phase 4 (優化測試) ← Phase 2, Phase 3
Phase 5 (部署) ← Phase 4
```

---

*文檔版本: v1.0 · 日期: 2026-07-15*