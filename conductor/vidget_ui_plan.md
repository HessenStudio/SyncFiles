# vidget UI & Shortcut 實作計劃

## 1. 目標 (Objective)
在現有 `video-download` 專案基礎上，新增一個本地網頁介面 (HTML) 以及一個 macOS 捷徑 (Shortcut)，實現一鍵解析與下載功能。

## 2. 檔案結構 (Proposed Structure)
```text
video-download/
├── server.py              # 新增：輕量級 API 伺服器
└── web/                   # 新增：前端資源
    └── index.html         # 前端介面
```

## 3. 實作細節 (Implementation Details)

### 3.1 本地伺服器 (`server.py`)
- 使用 Python 內置的 `http.server` 與 `threading` 模組。
- 提供 `/api/download` 接口，接收 POST 請求。
- 調用現有的 `PlatformRouter` 與 `downloader` 實例。
- 捕獲 `yt-dlp` 的輸出並實時回傳（或記錄到 logs）。

### 3.2 前端介面 (`web/index.html`)
- **UI 框架**: 使用 Tailwind CSS (CDN) 快速構建。
- **功能**:
    - URL 輸入框。
    - 點擊下載按鈕。
    - 進度日誌滾動顯示。
    - 下載目錄顯示 (預設為 `~/Movies`)。

### 3.3 macOS 捷徑集成
- **捷徑名稱**: "Vidget 下載器"。
- **流程**:
    1. 獲取剪貼簿。
    2. 如果為 URL，則執行 Shell 指令：`python3 main.py -u [URL]`。
    3. 如果為空，則開啟瀏覽器訪問 `http://localhost:8000`。
    4. 下載完成後發送系統通知。

## 4. 驗證步驟 (Verification)
1. 啟動伺服器: `python3 server.py`。
2. 瀏覽器訪問 `http://localhost:8000` 並粘貼網址測試。
3. 執行捷徑，驗證是否能正確處理剪貼簿 URL。

---
**此計劃已準備就緒。我將先開始建立 `web/index.html`。**
