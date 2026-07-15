#!/bin/bash

##############################################################################
# DNS Guard Monitor & Analytics
# 实时监控、统计分析、可视化工具
##############################################################################

set -euo pipefail

# 配置
INSTALL_BASE_DIR="/Library/DNSGuard"
LOG_DIR="/var/log/dnsguard"
LOG_FILE="${LOG_DIR}/dns_guard.log"
ALERT_LOG="${LOG_DIR}/dns_alerts.log"
EVENT_LOG="${LOG_DIR}/dns_events.json"

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# ============================================================================
# 实时监控
# ============================================================================

monitor_realtime() {
  echo -e "${CYAN}=== DNS Guard Real-time Monitor ===${NC}"
  echo -e "${CYAN}Updating every 5 seconds (Press Ctrl+C to exit)${NC}\n"
  
  while true; do
    clear
    
    echo -e "${CYAN}=== DNS Guard Real-time Monitor ===${NC}"
    echo "Timestamp: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    
    # 显示守护进程状态
    if launchctl list | grep -q "com.dnsguard.daemon"; then
      echo -e "${GREEN}[●]${NC} Daemon: Running"
    else
      echo -e "${RED}[●]${NC} Daemon: Stopped"
    fi
    
    echo ""
    echo -e "${BLUE}=== Recent Activity (Last 10 lines) ===${NC}"
    if [[ -f "$LOG_FILE" ]]; then
      tail -10 "$LOG_FILE" | sed 's/^/  /'
    fi
    
    echo ""
    echo -e "${BLUE}=== Recent Alerts (Last 5) ===${NC}"
    if [[ -f "$ALERT_LOG" ]]; then
      local alert_count=$(wc -l < "$ALERT_LOG")
      if [[ $alert_count -gt 0 ]]; then
        echo -e "  ${RED}Total alerts: $alert_count${NC}"
        tail -5 "$ALERT_LOG" | sed 's/^/  /'
      else
        echo "  No alerts"
      fi
    fi
    
    echo ""
    echo -e "${CYAN}Press Ctrl+C to exit, updating in 5 seconds...${NC}"
    sleep 5
  done
}

# ============================================================================
# 统计分析
# ============================================================================

analyze_logs() {
  echo -e "${CYAN}=== DNS Guard Analytics ===${NC}\n"
  
  if [[ ! -f "$LOG_FILE" ]]; then
    echo "No logs found"
    return
  fi
  
  # 1. 日志行数
  local total_lines=$(wc -l < "$LOG_FILE")
  echo -e "${BLUE}Log Statistics:${NC}"
  echo "  Total log entries: $total_lines"
  
  # 2. 错误、警告、信息计数
  local error_count=$(grep -c "\[ERROR\]" "$LOG_FILE" || echo 0)
  local warn_count=$(grep -c "\[WARN\]" "$LOG_FILE" || echo 0)
  local info_count=$(grep -c "\[INFO\]" "$LOG_FILE" || echo 0)
  local debug_count=$(grep -c "\[DEBUG\]" "$LOG_FILE" || echo 0)
  
  echo -e "  Errors:   ${RED}$error_count${NC}"
  echo -e "  Warnings: ${YELLOW}$warn_count${NC}"
  echo -e "  Info:     ${GREEN}$info_count${NC}"
  echo -e "  Debug:    $debug_count"
  
  # 3. 告警统计
  echo ""
  echo -e "${BLUE}Alert Statistics:${NC}"
  if [[ -f "$ALERT_LOG" ]]; then
    local total_alerts=$(wc -l < "$ALERT_LOG" || echo 0)
    echo "  Total alerts: ${RED}$total_alerts${NC}"
    
    # 按告警类型统计
    echo "  By type:"
    grep -oP 'Type=\K[^ ]+' "$ALERT_LOG" 2>/dev/null | sort | uniq -c | sort -rn | while read count type; do
      echo "    $type: $count"
    done
  else
    echo "  No alerts"
  fi
  
  # 4. 检测到的异常
  echo ""
  echo -e "${BLUE}Detected Anomalies:${NC}"
  grep "DNS anomaly detected\|Blacklisted DNS\|No DNS servers" "$LOG_FILE" | sort | uniq -c | sort -rn | head -10 || echo "  None"
  
  # 5. 修复成功率
  echo ""
  echo -e "${BLUE}Repair Statistics:${NC}"
  local fix_attempts=$(grep -c "Setting DNS\|Attempting to fix" "$LOG_FILE" || echo 0)
  local fix_success=$(grep -c "Successfully\|set DNS" "$LOG_FILE" || echo 0)
  if [[ $fix_attempts -gt 0 ]]; then
    local success_rate=$((fix_success * 100 / fix_attempts))
    echo "  Repair attempts: $fix_attempts"
    echo "  Successful repairs: $fix_success"
    echo -e "  Success rate: ${GREEN}${success_rate}%${NC}"
  fi
  
  # 6. 时间统计
  echo ""
  echo -e "${BLUE}Time Statistics:${NC}"
  echo "  First log: $(head -1 "$LOG_FILE" | awk '{print $1, $2}')"
  echo "  Last log: $(tail -1 "$LOG_FILE" | awk '{print $1, $2}')"
  
  # 7. 受影响的网络服务
  echo ""
  echo -e "${BLUE}Affected Services:${NC}"
  grep -oP 'Service \[\K[^\]]+' "$LOG_FILE" 2>/dev/null | sort | uniq -c | sort -rn || echo "  None"
}

# ============================================================================
# 显示告警
# ============================================================================

show_alerts() {
  echo -e "${CYAN}=== DNS Guard Alerts ===${NC}\n"
  
  if [[ ! -f "$ALERT_LOG" ]]; then
    echo "No alerts recorded"
    return
  fi
  
  local total=$(wc -l < "$ALERT_LOG")
  echo -e "Total alerts: ${RED}$total${NC}\n"
  
  # 按类型显示
  echo -e "${BLUE}Critical Alerts (Recent):${NC}"
  cat "$ALERT_LOG" | tail -20 | while read line; do
    if [[ "$line" == *"BLACKLIST"* ]]; then
      echo -e "${RED}$line${NC}"
    elif [[ "$line" == *"FAILED"* ]]; then
      echo -e "${YELLOW}$line${NC}"
    else
      echo "$line"
    fi
  done
}

# ============================================================================
# DNS 健康检查
# ============================================================================

health_check() {
  echo -e "${CYAN}=== DNS Guard Health Check ===${NC}\n"
  
  # 1. 守护进程状态
  echo -e "${BLUE}Daemon Status:${NC}"
  if launchctl list | grep -q "com.dnsguard.daemon"; then
    echo -e "  ${GREEN}✓${NC} Daemon running"
  else
    echo -e "  ${RED}✗${NC} Daemon stopped"
  fi
  
  # 2. 脚本可访问性
  echo -e "${BLUE}Installation:${NC}"
  if [[ -f "/usr/local/bin/dns_guard" ]]; then
    echo -e "  ${GREEN}✓${NC} Command line tool installed"
  else
    echo -e "  ${YELLOW}⚠${NC} Command line tool not found"
  fi
  
  # 3. 日志目录
  echo -e "${BLUE}Logs:${NC}"
  if [[ -d "$LOG_DIR" ]]; then
    local log_size=$(du -sh "$LOG_DIR" | awk '{print $1}')
    echo -e "  ${GREEN}✓${NC} Log directory exists ($log_size)"
  else
    echo -e "  ${RED}✗${NC} Log directory missing"
  fi
  
  # 4. 最近活动
  echo -e "${BLUE}Recent Activity:${NC}"
  if [[ -f "$LOG_FILE" ]]; then
    local last_check=$(tail -1 "$LOG_FILE" | awk '{print $1, $2}')
    local seconds_ago=$(($(date +%s) - $(date -j -f "%Y-%m-%d %H:%M:%S" "$last_check" +%s 2>/dev/null || echo 0)))
    
    if [[ $seconds_ago -lt 120 ]]; then
      echo -e "  ${GREEN}✓${NC} Last check: $seconds_ago seconds ago"
    elif [[ $seconds_ago -lt 300 ]]; then
      echo -e "  ${YELLOW}⚠${NC} Last check: $(($seconds_ago / 60)) minutes ago"
    else
      echo -e "  ${RED}✗${NC} Last check: $(($seconds_ago / 60)) minutes ago (too old)"
    fi
  fi
  
  # 5. 告警统计
  echo -e "${BLUE}Alerts:${NC}"
  if [[ -f "$ALERT_LOG" ]]; then
    local alert_count=$(wc -l < "$ALERT_LOG")
    if [[ $alert_count -eq 0 ]]; then
      echo -e "  ${GREEN}✓${NC} No alerts"
    elif [[ $alert_count -lt 5 ]]; then
      echo -e "  ${YELLOW}⚠${NC} $alert_count alerts (minor)"
    else
      echo -e "  ${RED}✗${NC} $alert_count alerts (${RED}critical${NC})"
    fi
  fi
  
  echo ""
  echo -e "${BLUE}Overall Status:${NC}"
  
  # 综合判断
  local issues=0
  launchctl list | grep -q "com.dnsguard.daemon" || ((issues++))
  [[ ! -f "/usr/local/bin/dns_guard" ]] && ((issues++))
  [[ ! -d "$LOG_DIR" ]] && ((issues++))
  
  if [[ $issues -eq 0 ]]; then
    echo -e "  ${GREEN}✓ System healthy${NC}"
  elif [[ $issues -lt 3 ]]; then
    echo -e "  ${YELLOW}⚠ Minor issues detected${NC}"
  else
    echo -e "  ${RED}✗ Critical issues detected${NC}"
  fi
}

# ============================================================================
# 显示帮助
# ============================================================================

show_help() {
  cat <<EOF

${CYAN}DNS Guard Monitor & Analytics${NC}

Usage: $0 <command>

Commands:
  monitor      - Real-time monitoring (updates every 5s)
  analyze      - Log analysis and statistics
  alerts       - Show all alerts
  health       - System health check
  dump-logs    - Print raw logs
  dump-alerts  - Print raw alerts
  help         - Show this help

Examples:
  $0 monitor           # Real-time view
  $0 analyze           # Statistics
  $0 health            # Health check
  
Useful commands:
  tail -f /var/log/dnsguard/dns_guard.log     # Live logs
  tail -f /var/log/dnsguard/dns_alerts.log    # Live alerts
  grep ERROR /var/log/dnsguard/dns_guard.log  # Find errors

EOF
}

# ============================================================================
# 主函数
# ============================================================================

main() {
  case "${1:-help}" in
    monitor)
      monitor_realtime
      ;;
    
    analyze)
      analyze_logs
      ;;
    
    alerts)
      show_alerts
      ;;
    
    health)
      health_check
      ;;
    
    dump-logs)
      cat "$LOG_FILE"
      ;;
    
    dump-alerts)
      [[ -f "$ALERT_LOG" ]] && cat "$ALERT_LOG" || echo "No alerts"
      ;;
    
    help|*)
      show_help
      ;;
  esac
}

main "$@"
