# 影片下載一鍵通 (vidget) 實作計劃

## 1. 核心設計架構 (Core Architecture)

採用 **Python 後端 + HTML 控制面板 + macOS 捷徑** 的三層架構：

- **後端 (Python)**: 基於 `yt-dlp` 的高度解耦路由系統。
- **介面 (HTML)**: 一個輕量級的靜態頁面，透過 API 或本地命令觸發下載。
- **觸發 (macOS Shortcut)**: 提供「一鍵獲取剪貼簿並下載」的系統級入口。

## 2. 技術規格 (Technical Specs)

- **語言**: Python 3.10+
- **核心庫**: `yt-dlp`, `requests`
- **外掛工具**: `ffmpeg` (畫質合併)
- **平台支持**: YouTube, X (Twitter), TikTok (無水印)

## 3. 下載策略與反爬 (Anti-Bot Strategies)

### 3.1 YouTube
- **畫質**: 優先 `1080p (mp4+m4a)`，回退 `720p`。
- **反爬**: 
  - 使用 `PO Token` (Proof of Origin) 應對 2024/2025 年後的 bot 偵測。
  - 默認不帶 cookie (訪客態)，僅在受限影片時提示。
  - 使用 `yt-dlp` 的 `impersonate` 功能模擬 Chrome/Safari 指紋。

### 3.2 X (Twitter)
- **反爬**: 優先使用 `syndication API` 獲取 guest token，無需登入即可下載大部分影片。

### 3.3 TikTok
- **反爬**: 使用 `tiktokv.com` 接口獲取無水印原片。
- **模擬**: 強制移動端 User-Agent。

## 4. 模組化目錄結構 (Modular Structure)

```text
vidget/
├── vidget.py            # 入口與 CLI
├── router.py            # 平台路由邏輯
├── config.py            # 全域設定 (目錄、畫質、Cookie 路徑)
├── web/                 # HTML 介面
│   └── index.html       # 本地控制台
└── engines/             # 下載引擎模組
    ├── base.py          # 抽象基類
    ├── youtube.py
    ├── twitter.py
    └── tiktok.py
```

## 5. macOS 捷徑集成 (Shortcut Integration)

1. **獲取內容**: 從剪貼簿或分享選單獲取 URL。
2. **執行指令**: `python3 /path/to/vidget.py -u [URL]`。
3. **通知結果**: 彈出系統通知顯示下載進度/成功。

## 6. 實作步驟 (Implementation Steps)

1. **Phase 1: 核心框架**: 建立 `BaseDownloader` 與 `Router`，實現多 URL 識別。
2. **Phase 2: 平台適配**: 逐一實現 YouTube, X, TikTok 的專用下載邏輯。
3. **Phase 3: Web UI**: 建立 `index.html`，支持拖拽 URL 或點擊下載。
4. **Phase 4: 捷徑與部署**: 提供一個 `.shortcut` 配置文件。

---
**請確認此設計是否符合您的預期？如果沒問題，我將開始編寫程式碼。**
