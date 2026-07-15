#!/bin/bash

##############################################################################
# DNS Guard Core - macOS DNS 防护系统核心脚本
# 环境：Clash TUN 全局 + macOS + 中国国内 ISP
# 功能：多层 DNS 检测、修复、日志、告警
##############################################################################

set -euo pipefail

# ============================================================================
# 1. 配置部分
# ============================================================================

# 脚本路径
SOURCE="${BASH_SOURCE[0]}"
while [ -h "$SOURCE" ]; do
  DIR="$( cd -P "$( dirname "$SOURCE" )" && pwd )"
  SOURCE="$(readlink "$SOURCE")"
  [[ $SOURCE != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$( cd -P "$( dirname "$SOURCE" )" && pwd )"
CONFIG_DIR="${SCRIPT_DIR}/config"
LOG_DIR="${SCRIPT_DIR}/logs"
STATE_DIR="${SCRIPT_DIR}/state"

# 确保目录存在
mkdir -p "$CONFIG_DIR" "$LOG_DIR" "$STATE_DIR"

# 日志文件
LOG_FILE="${LOG_DIR}/dns_guard.log"
ALERT_LOG="${LOG_DIR}/dns_alerts.log"
EVENT_LOG="${LOG_DIR}/dns_events.json"

# DNS 配置
EXPECTED_DNS_PRIMARY="127.0.0.1"  # Clash 本地 DNS
EXPECTED_DNS_SECONDARY=("1.1.1.1" "8.8.8.8")  # 备用 DNS

BLACKLIST_DNS=(
  # 中国 ISP DNS（需要屏蔽）
  "114.114.114.114" "114.114.115.115"  # 114 DNS
  "202.106.0.20" "202.106.1.20"        # 教育网 DNS
  "210.21.196.6" "210.21.196.7"        # 中国双线 DNS
  "219.150.32.132" "219.150.33.132"    # 广东电信 DNS
  "233.5.5.5" "233.6.6.6"              # Ali DNS (CN版)
  "180.76.76.76"                       # 百度 DNS
  "123.125.81.12" "123.125.81.13"      # CNNIC DNS
)

# 检查间隔（秒）
CHECK_INTERVAL=30

# 日志保留天数
LOG_RETENTION_DAYS=30

# 告警阈值（触发次数）
ALERT_THRESHOLD=3

# ============================================================================
# 2. 日志与告警
# ============================================================================

# 颜色定义（仅供 console 输出）
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志级别
LOG_LEVEL_ERROR=0
LOG_LEVEL_WARN=1
LOG_LEVEL_INFO=2
LOG_LEVEL_DEBUG=3
CURRENT_LOG_LEVEL=${CURRENT_LOG_LEVEL:-$LOG_LEVEL_INFO}

# 添加日志（带时间戳）
log_message() {
  local level="$1"
  local message="$2"
  local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
  
  # 输出到文件
  echo "[$timestamp] [$level] $message" >> "$LOG_FILE"
  
  # 控制台输出（带颜色）
  case "$level" in
    "ERROR")
      echo -e "${RED}[ERROR]${NC} $message" >&2
      ;;
    "WARN")
      echo -e "${YELLOW}[WARN]${NC} $message"
      ;;
    "INFO")
      echo -e "${GREEN}[INFO]${NC} $message"
      ;;
    "DEBUG")
      if [[ $CURRENT_LOG_LEVEL -ge $LOG_LEVEL_DEBUG ]]; then
        echo -e "${BLUE}[DEBUG]${NC} $message"
      fi
      ;;
  esac
}

# 记录事件（JSON 格式，用于分析）
log_event() {
  local event_type="$1"
  local service="$2"
  local details="$3"
  local timestamp=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
  
  local event_json=$(cat <<EOF
{
  "timestamp": "$timestamp",
  "event_type": "$event_type",
  "service": "$service",
  "details": "$details"
}
EOF
)
  
  echo "$event_json" >> "$EVENT_LOG"
}

# 触发告警（记录到告警日志）
trigger_alert() {
  local alert_type="$1"
  local service="$2"
  local details="$3"
  local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
  
  echo "[$timestamp] [ALERT] Type=$alert_type Service=$service Details=$details" >> "$ALERT_LOG"
  
  log_message "ERROR" "ALERT: $alert_type on [$service] - $details"
  
  # 可选：发送系统通知
  send_system_notification "DNS Guard Alert" "$alert_type: $service - $details"
}

# 系统通知（macOS）
send_system_notification() {
  local title="$1"
  local message="$2"
  
  osascript -e "display notification \"$message\" with title \"$title\"" 2>/dev/null || true
}

# ============================================================================
# 3. DNS 检查函数
# ============================================================================

# 规范化 DNS 输出
normalize_dns() {
  local input="$1"
  echo "$input" \
    | grep -E '^([0-9a-fA-F:.]+)$' 2>/dev/null \
    | tr '\n' ' ' \
    | sed -E 's/[[:space:]]+/ /g; s/^ //; s/ $//' \
    || echo ""
}

# 方法 A：通过 networksetup 获取 DNS
get_dns_via_networksetup() {
  local service="$1"
  local raw_dns
  
  raw_dns=$(networksetup -getdnsservers "$service" 2>/dev/null || echo "")
  normalize_dns "$raw_dns"
}

# 方法 B：通过 scutil 获取系统级 DNS（更准确）
get_dns_via_scutil() {
  local service="$1"
  local scutil_output
  
  # 获取特定服务的 DNS
  scutil_output=$(scutil -d -v <<< "show State:/Network/Service/$service/DNS" 2>/dev/null || echo "")
  
  # 提取 ServerAddresses
  echo "$scutil_output" | grep -oE '\b([0-9]{1,3}\.){3}[0-9]{1,3}\b|\b([0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}\b' 2>/dev/null | tr '\n' ' ' || echo ""
}

# 方法 C：检查 /etc/resolv.conf（系统级）
get_dns_via_resolv() {
  local nameservers
  
  nameservers=$(cat /etc/resolv.conf 2>/dev/null | grep "^nameserver" | awk '{print $2}' | tr '\n' ' ' 2>/dev/null || echo "")
  echo "$nameservers"
}

# 综合获取 DNS（多层检查）
get_current_dns() {
  local service="$1"
  local dns_via_ns dns_via_scutil dns_via_resolv
  
  dns_via_ns=$(get_dns_via_networksetup "$service")
  dns_via_scutil=$(get_dns_via_scutil "$service")
  dns_via_resolv=$(get_dns_via_resolv)
  
  # 优先返回非空结果（从最准确到最通用）
  [[ -n "$dns_via_scutil" ]] && echo "$dns_via_scutil" && return 0
  [[ -n "$dns_via_ns" ]] && echo "$dns_via_ns" && return 0
  [[ -n "$dns_via_resolv" ]] && echo "$dns_via_resolv" && return 0
  
  echo ""
}

# 检查 DNS 是否在黑名单中
is_dns_blacklisted() {
  local dns_list="$1"
  
  for bl_dns in "${BLACKLIST_DNS[@]}"; do
    if [[ "$dns_list" == *"$bl_dns"* ]]; then
      echo "$bl_dns"
      return 0
    fi
  done
  
  return 1
}

# 检查 DNS 是否为空
is_dns_empty() {
  local dns_list="$1"
  [[ -z "$dns_list" ]] || [[ "$dns_list" == "There aren't any DNS Servers"* ]]
}

# 检查主 DNS 是否为 127.0.0.1（Clash 本地）
has_primary_dns() {
  local dns_list="$1"
  [[ "$dns_list" == *"127.0.0.1"* ]]
}

# ============================================================================
# 4. DNS 修复函数
# ============================================================================

# 通过 networksetup 修复 DNS（用户级）
fix_dns_via_networksetup() {
  local service="$1"
  
  # 构建 DNS 列表
  local dns_array=("$EXPECTED_DNS_PRIMARY")
  dns_array+=("${EXPECTED_DNS_SECONDARY[@]}")
  
  log_message "INFO" "Setting DNS via networksetup for [$service]: ${dns_array[*]}"
  
  if networksetup -setdnsservers "$service" "${dns_array[@]}" 2>&1; then
    log_message "INFO" "Successfully set DNS for [$service]"
    log_event "dns_fixed_networksetup" "$service" "DNS set to ${dns_array[*]}"
    return 0
  else
    log_message "ERROR" "Failed to set DNS via networksetup for [$service]"
    return 1
  fi
}

# 通过 scutil 修复 DNS（系统级，需要 root）
fix_dns_via_scutil() {
  local service="$1"
  
  log_message "INFO" "Setting DNS via scutil for [$service] (requires root)"
  
  # 需要 root 权限
  if [[ $EUID -ne 0 ]]; then
    log_message "ERROR" "scutil requires root. Please run with sudo."
    return 1
  fi
  
  # 使用 scutil 设置全局 DNS
  scutil -d -v <<EOF 2>/dev/null
open
show State:/Network/Global/DNS
d.init
d.add ServerAddresses * 127.0.0.1 1.1.1.1 8.8.8.8
set State:/Network/Global/DNS
quit
EOF
  
  if [[ $? -eq 0 ]]; then
    log_message "INFO" "Successfully set DNS via scutil"
    log_event "dns_fixed_scutil" "$service" "Global DNS updated"
    return 0
  else
    log_message "ERROR" "Failed to set DNS via scutil"
    return 1
  fi
}

# 修复 DHCP DNS 选项（禁用 DHCP 下发的 DNS）
disable_dhcp_dns_override() {
  local service="$1"
  
  if [[ $EUID -ne 0 ]]; then
    log_message "WARN" "Cannot disable DHCP DNS override without root"
    return 1
  fi
  
  log_message "INFO" "Disabling DHCP DNS override for [$service]"
  
  # 使用 ipconfig 禁用 DHCP DNS
  if ipconfig set "$service" MANUAL 2>/dev/null; then
    log_message "INFO" "DHCP DNS override disabled for [$service]"
    return 0
  else
    log_message "WARN" "Failed to disable DHCP DNS override"
    return 1
  fi
}

# ============================================================================
# 5. 核心检查与修复逻辑
# ============================================================================

check_and_fix_dns_for_service() {
  local service="$1"
  local need_fix=false
  local fix_reason=""
  local blacklisted_dns=""
  
  # 获取当前 DNS
  local current_dns
  current_dns=$(get_current_dns "$service")
  
  # 记录当前状态
  log_message "DEBUG" "Service [$service] current DNS: $current_dns"
  
  # 检查 1：黑名单 DNS
  if blacklisted_dns=$(is_dns_blacklisted "$current_dns"); then
    need_fix=true
    fix_reason="Blacklisted DNS detected: $blacklisted_dns"
    trigger_alert "BLACKLIST_DNS" "$service" "$blacklisted_dns"
  fi
  
  # 检查 2：DNS 为空
  if [[ "$need_fix" = false ]] && is_dns_empty "$current_dns"; then
    need_fix=true
    fix_reason="No DNS servers configured"
  fi
  
  # 检查 3：缺少主 DNS (127.0.0.1)
  if [[ "$need_fix" = false ]] && ! has_primary_dns "$current_dns"; then
    need_fix=true
    fix_reason="Primary DNS (127.0.0.1) not found"
  fi
  
  # 执行修复
  if [[ "$need_fix" = true ]]; then
    log_message "WARN" "DNS anomaly detected on [$service]: $fix_reason"
    log_event "dns_anomaly_detected" "$service" "$fix_reason"
    
    # 尝试修复（多层策略）
    if ! fix_dns_via_networksetup "$service"; then
      log_message "WARN" "Fallback to scutil"
      fix_dns_via_scutil "$service" || log_message "ERROR" "All DNS fix attempts failed"
    fi
  else
    log_message "DEBUG" "DNS check passed for [$service]"
  fi
}

# 检查所有网络服务
check_all_services() {
  log_message "INFO" "Starting DNS check cycle..."
  
  local services
  services=$(networksetup -listallnetworkservices 2>/dev/null | grep -v "^\*" | grep -v "denotes" || echo "")
  
  if [[ -z "$services" ]]; then
    log_message "ERROR" "No network services found"
    return 1
  fi
  
  while IFS= read -r service; do
    [[ -z "$service" ]] && continue
    
    # 跳过不相关的服务
    case "$service" in
      "Bluetooth"*|"FireWire"*|"iPhone"*) continue ;;
    esac
    
    check_and_fix_dns_for_service "$service"
  done <<< "$services"
  
  log_message "INFO" "DNS check cycle completed"
}

# ============================================================================
# 6. 监控守护进程模式
# ============================================================================

run_as_daemon() {
  log_message "INFO" "DNS Guard daemon started (PID: $$, Interval: ${CHECK_INTERVAL}s)"
  
  # 注册清理函数
  trap 'log_message "INFO" "DNS Guard daemon stopped"; exit 0' SIGTERM SIGINT
  
  # 无限循环
  while true; do
    check_all_services
    update_state_file
    sleep "$CHECK_INTERVAL"
  done
}

# ============================================================================
# 7. 日志轮转
# ============================================================================

rotate_logs() {
  log_message "INFO" "Starting log rotation..."
  
  for log in "$LOG_FILE" "$ALERT_LOG" "$EVENT_LOG"; do
    if [[ -f "$log" ]]; then
      # 备份当前日志
      local backup="${log}.$(date +%Y%m%d)"
      if [[ ! -f "$backup" ]]; then
        cp "$log" "$backup"
        > "$log"  # 清空原日志
        log_message "INFO" "Rotated log: $log -> $backup"
      fi
    fi
  done
  
  # 删除过期日志
  find "$LOG_DIR" -name "*.log.*" -mtime +"$LOG_RETENTION_DAYS" -delete 2>/dev/null || true
  
  log_message "INFO" "Log rotation completed"
}

# ============================================================================
# 8. 权限检查
# ============================================================================

check_permissions() {
  # 某些操作需要 root
  if [[ $EUID -ne 0 ]]; then
    log_message "WARN" "Some features require root (use 'sudo' for full functionality)"
    log_message "WARN" "Current user: $(whoami)"
  fi
}

# ============================================================================
# 9. 状态文件管理
# ============================================================================

update_state_file() {
  local state_file="${STATE_DIR}/last_check.json"
  local timestamp=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
  
  cat > "$state_file" <<EOF
{
  "last_check": "$timestamp",
  "pid": $$,
  "version": "1.0"
}
EOF
}

# ============================================================================
# 10. 主入口
# ============================================================================

main() {
  case "${1:-check}" in
    check)
      # 单次检查
      log_message "INFO" "Running single DNS check..."
      check_all_services
      update_state_file
      ;;
    
    daemon)
      # 守护进程模式
      check_permissions
      run_as_daemon
      ;;
    
    start)
      # 启动服务
      echo "Starting DNS Guard..."
      sudo launchctl load /Library/LaunchDaemons/com.dnsguard.daemon.plist 2>/dev/null || echo "Service already running or plist missing."
      ;;

    stop)
      # 停止服务
      echo "Stopping DNS Guard..."
      sudo launchctl unload /Library/LaunchDaemons/com.dnsguard.daemon.plist 2>/dev/null || echo "Service not running."
      ;;

    restart)
      # 重启服务
      echo "Restarting DNS Guard..."
      sudo launchctl unload /Library/LaunchDaemons/com.dnsguard.daemon.plist 2>/dev/null
      sleep 1
      sudo launchctl load /Library/LaunchDaemons/com.dnsguard.daemon.plist
      echo "Restart completed."
      ;;

    rotate-logs)
      # 日志轮转
      rotate_logs
      ;;
    
    status)
      # 显示状态
      if [[ -f "${STATE_DIR}/last_check.json" ]]; then
        echo "=== DNS Guard Status ==="
        cat "${STATE_DIR}/last_check.json"
      else
        echo "DNS Guard has not been run yet"
      fi
      ;;
    
    logs)
      # 显示最近日志
      echo "=== Recent Logs ==="
      tail -20 "$LOG_FILE"
      ;;
    
    alerts)
      # 显示告警
      echo "=== Recent Alerts ==="
      tail -20 "$ALERT_LOG"
      ;;
    
    *)
      echo "Usage: $0 {check|daemon|rotate-logs|status|logs|alerts}"
      exit 1
      ;;
  esac
}

# 执行主函数
main "$@"
