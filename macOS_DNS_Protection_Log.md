# macOS DNS 強制鎖死與隱私保護實施紀錄

**最後更新日期：** 2026-03-19
**目標：** 徹底防止運營商 (ISP) 或第三方軟體篡改 DNS（如回退到 114.114.114.114），確保全球安全、無審查的 DNS 優先級。

---

## 1. 問題背景 (2026-03-19 更新)
用戶發現即使設置了守護腳本，在電腦喚醒或切換網絡後，DNS 仍可能被篡改為 `114.114.114.114`。
**原因分析：**
1. 舊腳本僅監控 "Wi-Fi" 介面，漏掉了其他虛擬或隱藏服務介面。
2. 舊腳本在 Wi-Fi 未連網或搜尋信號時不執行，給了 DHCP 劫持「鑽空子」的機會。
3. 部分描述文件引入的域名 DNS 導致 `networksetup` 指令因參數失效而報錯。

---

## 2. 解決方案：無條件盲鎖 (Blind Lock) 策略
升級後的方案採用「無條件盲鎖」邏輯，不再依賴網路連網狀態，強制對所有有效介面執行 DNS 鎖死，並嚴格校驗 DNS 排序。

### 核心組件：
1. **升級版修復腳本 (`~/dns_lock.sh`)**：支持全介面監控與嚴格順序檢查。
2. **守護進程 (`~/Library/LaunchAgents/com.user.dnslock.plist`)**：每 60 秒循環執行。

---

## 3. 技術實施細節

### A. 升級版修復腳本內容 (`~/dns_lock.sh`)
該腳本會遍歷系統所有網路服務，確保 `1.1.1.1` 和 `1.0.0.1` 永遠佔據前兩位。

```bash
#!/bin/bash

# --- 定制的安全 DNS 清單 (前兩位強制為 1.1.1.1 和 1.0.0.1) ---
TARGET_DNS_1="1.1.1.1"
TARGET_DNS_2="1.0.0.1"
IPV4_DNS="$TARGET_DNS_1 $TARGET_DNS_2 8.8.8.8 8.8.4.4 9.9.9.9 149.112.112.112 119.29.29.29"
IPV6_DNS="2606:4700:4700::1111 2606:4700:4700::1001 2001:4860:4860::8888 2001:4860:4860::8844 2620:fe::fe 2620:fe::9"
ALL_DNS="$IPV4_DNS $IPV6_DNS"

# 獲取所有網絡服務名稱，並逐行處理
networksetup -listallnetworkservices | grep -v "\*" | grep -v "denotes" | while read -r SERVICE; do
    [ -z "$SERVICE" ] && continue

    # 獲取該服務當前的 DNS (過濾非 IP 內容)
    RAW_DNS=$(networksetup -getdnsservers "$SERVICE" 2>/dev/null)
    [ $? -ne 0 ] && continue
    
    # 轉為數組以便檢查順序
    CURRENT_DNS_ARRAY=($(echo "$RAW_DNS" | grep -E '^([0-9a-fA-F:.]+)$'))

    NEED_FIX=false

    # 核心邏輯：
    # 1. 如果 DNS 清單為空
    if [ ${#CURRENT_DNS_ARRAY[@]} -eq 0 ]; then
        NEED_FIX=true
    # 2. 前兩位順序不對 (不是 1.1.1.1 和 1.0.0.1)
    elif [ "${CURRENT_DNS_ARRAY[0]}" != "$TARGET_DNS_1" ] || [ "${CURRENT_DNS_ARRAY[1]}" != "$TARGET_DNS_2" ]; then
        NEED_FIX=true
    # 3. 包含 114 等垃圾 DNS
    elif [[ "${CURRENT_DNS_ARRAY[*]}" == *"114.114.114.114"* ]]; then
        NEED_FIX=true
    fi

    if [ "$NEED_FIX" = true ]; then
        # 無視狀態，強制寫入系統配置
        networksetup -setdnsservers "$SERVICE" $ALL_DNS 2>/dev/null
        echo "$(date): Forced DNS lock for $SERVICE" >> /tmp/dnslock.out
    fi
done
```

---

## 4. 驗證與維護命令

### 查看修復日誌：
```bash
cat /tmp/dnslock.out
```
*如果日誌有輸出，表示腳本成功攔截並修正了一次 DNS 篡改行為。*

### 檢查當前 Wi-Fi DNS：
```bash
networksetup -getdnsservers "Wi-Fi"
```

---

## 5. 總結 (2026-03-19)
通過「無條件盲鎖」與「全介面監控」，我們徹底封堵了 DNS 被篡改的路徑。
- **無縫銜接**：Wi-Fi 連接前 DNS 就已設好，連網即生效。
- **順序保證**：嚴格鎖定 `1.1.1.1` 為首選，確保解析速度與安全。
- **健壯性**：自動過濾虛擬介面與描述文件帶來的無效參數。
