import sqlite3
import os
import glob
import shutil
import subprocess
import sys

# --- 配置區：白名單域名 ---
# 這些域名的 Cookies、登錄狀態和本地存儲將被保留。
WHITELIST = [
    'google.com',
    'openai.com', 'chatgpt.com',
    'anthropic.com', 'claude.ai',
    'perplexity.ai', 'huggingface.co',
    'x.com', 'twitter.com', 'youtube.com',
    'facebook.com', 'instagram.com', 'whatsapp.com',
    'discord.com','reddit.com',
    'telegram.org', 't.me',
    'github.com', 'github.io',
]

# Chrome 數據路徑 (macOS)
CHROME_PATH = os.path.expanduser('~/Library/Application Support/Google/Chrome')
# Chrome 快取路徑 (macOS)
CHROME_CACHE_PATH = os.path.expanduser('~/Library/Caches/Google/Chrome')

def is_chrome_running():
    """檢查 Google Chrome 是否正在運行"""
    try:
        subprocess.check_output(['pgrep', '-x', 'Google Chrome'])
        return True
    except subprocess.CalledProcessError:
        return False

def check_chrome_closed():
    """確保 Chrome 已關閉，避免數據庫鎖定或損壞"""
    if is_chrome_running():
        print("[!] 檢測到 Google Chrome 正在運行！")
        print("[!] 請先按下 Command + Q 徹底關閉 Chrome，然後再按 Enter 鍵繼續...")
        if sys.stdin.isatty():
            input(">> 關閉後請按 Enter：")
            if is_chrome_running():
                print("[-] Chrome 仍未關閉，腳本已終止。")
                sys.exit(1)
        else:
            print("[-] 非交互模式檢測到 Chrome 運行，自動跳過清理。")
            sys.exit(0)

def should_keep_by_domain(path):
    """
    決定一個路徑是否屬於應該保護的範疇。
    - 擴展程序 (chrome-extension://): 始終保留，確保 Keptab 等工具正常。
    - 白名單域名: 保留數據，維持登錄狀態。
    """
    if 'chrome-extension' in path:
        return True
    for domain in WHITELIST:
        if domain in path:
            return True
    return False

def clean_sqlite_db(db_path, tasks):
    """通用 SQLite 處理流程：備份 -> 執行任務 -> 壓縮空間"""
    if not os.path.exists(db_path):
        return
    
    backup_path = db_path + ".bak"
    try:
        shutil.copy2(db_path, backup_path)
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        for task in tasks:
            task(cursor)
        conn.commit()
        cursor.execute("VACUUM")
        conn.close()
        os.remove(backup_path)
    except Exception as e:
        print(f"    - [!] 數據庫處理失敗 ({os.path.basename(db_path)}): {e}")
        if os.path.exists(backup_path):
            shutil.move(backup_path, db_path)

# --- 清理模塊 ---

def clean_cookies():
    """清理白名單以外的 Cookies (防止跨站追蹤)"""
    print("\n[*] 正在清理 Cookies (保留白名單)...")
    def cookie_task(cursor):
        cursor.execute("SELECT COUNT(*) FROM cookies")
        initial = cursor.fetchone()[0]
        where_clauses = ["(host_key != ? AND host_key NOT LIKE ?)"] * len(WHITELIST)
        params = []
        for d in WHITELIST:
            params.extend([d, f"%.{d}"])
        query = f"DELETE FROM cookies WHERE " + " AND ".join(where_clauses)
        cursor.execute(query, params)
        cursor.execute("SELECT COUNT(*) FROM cookies")
        final = cursor.fetchone()[0]
        print(f"    - Cookies: 刪除 {initial - final} 筆, 保留 {final} 筆。")

    paths = glob.glob(os.path.join(CHROME_PATH, '**/Cookies'), recursive=True) + \
            glob.glob(os.path.join(CHROME_PATH, '**/Network/Cookies'), recursive=True)
    for p in set(paths):
        if os.path.isfile(p) and not p.endswith(('-journal', '-wal')):
            clean_sqlite_db(p, [cookie_task])

def clean_history_and_downloads():
    """清理所有網頁瀏覽記錄與下載紀錄"""
    print("\n[*] 正在清理瀏覽歷史與下載紀錄...")
    def history_task(cursor):
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [row[0] for row in cursor.fetchall() if row[0] != 'meta']
        for table in tables:
            try: cursor.execute(f"DELETE FROM {table}")
            except: pass
    
    paths = glob.glob(os.path.join(CHROME_PATH, '**/History'), recursive=True)
    for p in paths:
        if os.path.isfile(p) and not p.endswith(('-journal', '-wal')):
            clean_sqlite_db(p, [history_task])

def clean_tracking_and_fingerprint():
    """清理高風險追蹤文件與指紋數據 (不清理自動填寫，保護擴展數據)"""
    print("\n[*] 正在清理高風險追蹤數據 (不影響自動填寫與擴展)...")
    
    # 1. 刪除會暴露行為蹤跡的小文件
    # Favicons (圖標緩存), Top Sites (常用網站), Shortcuts (地址欄自動補全), Predictor (動作預測紀錄)
    privacy_files = ['**/Favicons', '**/Top Sites', '**/Shortcuts', '**/Network Action Predictor']
    for pattern in privacy_files:
        for p in glob.glob(os.path.join(CHROME_PATH, pattern), recursive=True):
            try:
                if os.path.isfile(p): os.remove(p)
                elif os.path.isdir(p): shutil.rmtree(p)
            except: pass
            
    # 2. 按域名清理本地存儲 (IndexedDB/Service Worker)
    # 僅針對非白名單、非擴展程序的存儲進行清理，以保護 Keptab 等工具的數據
    storage_patterns = ['**/IndexedDB/*.indexeddb.leveldb', '**/IndexedDB/*.indexeddb.blob', '**/Service Worker/**/*']
    for pattern in storage_patterns:
        for p in glob.glob(os.path.join(CHROME_PATH, pattern), recursive=True):
            if not should_keep_by_domain(p):
                try:
                    if os.path.isfile(p): os.remove(p)
                    else: shutil.rmtree(p)
                except: pass
    print("    - 指紋與域名存儲清理完成。")

def clean_cache():
    """清理圖片與網頁緩存文件 (Web Cache)"""
    print("\n[*] 正在清理網頁緩存文件...")
    
    # 1. 清理主快取目錄 (HTTP 請求緩存)
    if os.path.exists(CHROME_CACHE_PATH):
        for root, dirs, files in os.walk(CHROME_CACHE_PATH, topdown=False):
            for n in files:
                try: os.remove(os.path.join(root, n))
                except: pass
            for n in dirs:
                try: shutil.rmtree(os.path.join(root, n))
                except: pass

    # 2. 清理渲染與臨時數據 (GPU/著色器等硬件指紋數據)
    cache_dirs = ['**/GPUCache', '**/ShaderCache', '**/GrShaderCache', '**/blob_storage']
    for pattern in cache_dirs:
        for d in glob.glob(os.path.join(CHROME_PATH, pattern), recursive=True):
            if not should_keep_by_domain(d):
                try: shutil.rmtree(d)
                except: pass
    print("    - 快取文件清理完成。")

if __name__ == "__main__":
    print("="*50)
    print("   Google Chrome 精準隱私清理工具 (macOS)")
    print("   目標：最大化隱私保護，保留擴展數據與白名單登錄")
    print("   (已移除自動填寫清理，以保留使用便利性)")
    print("="*50)
    
    check_chrome_closed()
    
    clean_cookies()                # 清理非白名單 Cookies
    clean_history_and_downloads()  # 清理歷史與下載紀錄
    clean_tracking_and_fingerprint() # 清理追蹤文件與域名存儲
    clean_cache()                  # 清理圖片與網頁緩存
    
    print("\n" + "="*50)
    print("[✔] 清理完成。您的自動填寫、擴展程序設置與白名單登錄已安全保留。")
    print("="*50)
