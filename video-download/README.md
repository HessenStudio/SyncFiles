# vidget 🎬 - 多平台影片下載工具

支援 **YouTube、X (Twitter)、TikTok (無水印)**。
提供 **CLI、Web UI、macOS 捷徑** 三種交互方式。

---

## 快速開始

### 1. 安裝依賴 (macOS)
```bash
brew install yt-dlp ffmpeg
```

### 2. 使用方法

#### A. 終端機 (CLI) - 推薦用於批次下載
```bash
# 下載剪貼簿中的所有 URL
./yt-video-dl.sh

# 手動指定 URL
./yt-video-dl.sh -u "URL"
```

#### B. 網頁控制面板 (Web UI) - 推薦用於監看進度
1. 啟動伺服器：
   ```bash
   python3 server.py
   ```
2. 瀏覽器訪問：`http://localhost:8000`
3. 頁面會自動讀取 macOS 剪貼簿中的 URL；下載任務在後台執行，可刷新頁面後自動恢復進度。

**Web API**
- `POST /api/download` — 提交下載任務，返回 `job_id`
- `GET /api/jobs/{id}` — 查詢任務狀態、進度與日誌
- `GET /api/jobs` — 列出最近任務
- `GET /api/clipboard` — 讀取 macOS 剪貼簿中的 URL

#### C. macOS 捷徑 - 一鍵背景下載
您可以手動建立一個捷徑：
1. **動作 1**: 取得剪貼簿內容。
2. **動作 2**: 如果內容包含 `http`，執行 Shell 指令：
   ```bash
   /bin/zsh -c "/Users/tesla/Apps-Dev/yt-video-dl.sh"
   ```
3. **動作 3**: 如果內容為空，開啟 URL `http://localhost:8000` (需先啟動 server.py)。

---

## 技術細節

- **畫質**: 優先下載 1080p MP4，自動使用 ffmpeg 合併音視頻。
- **反爬**: 整合了最新的 PO Token (YouTube) 與 Guest Token (X) 策略。
- **安全性**: 預設不使用帳號 Cookie，避免封號風險。
- **TikTok**: 若下載失敗，需安裝 `curl_cffi`（供 yt-dlp impersonate 使用），或匯出訪客 cookie 至 `~/.config/vidget/cookies/tiktok_cookies.txt`。

---

## 專案結構

- `main.py`: CLI 入口
- `server.py`: Web API 伺服器
- `web/index.html`: 前端介面
- `downloaders/`: 各平台解析引擎
- `utils/`: 剪貼簿、日誌、Cookie 管理
- `config/settings.py`: 下載目錄與畫質設定
