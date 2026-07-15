#!/bin/bash

##############################################################################
# DNS Guard Install & Manager
# 用于安装、启动、停止、卸载 DNS 防护系统
##############################################################################

set -euo pipefail

# ============================================================================
# 配置
# ============================================================================

INSTALL_BASE_DIR="/Library/DNSGuard"
BIN_DIR="/usr/local/bin"
DAEMON_PLIST_DIR="/Library/LaunchDaemons"
LOG_DIR="/var/log/dnsguard"
VAR_DIR="/var/dnsguard"

DAEMON_PLIST_NAME="com.dnsguard.daemon.plist"
LOGROTATE_PLIST_NAME="com.dnsguard.logrotate.plist"

SCRIPT_NAME="dns_guard_core.sh"
SCRIPT_PATH="${INSTALL_BASE_DIR}/${SCRIPT_NAME}"

# ============================================================================
# 颜色和输出
# ============================================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_error() {
  echo -e "${RED}[ERROR]${NC} $1" >&2
}

print_success() {
  echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

print_warn() {
  echo -e "${YELLOW}[WARN]${NC} $1"
}

# ============================================================================
# 权限检查
# ============================================================================

check_sudo() {
  if [[ $EUID -ne 0 ]]; then
    print_error "This script must be run as root (use 'sudo')"
    exit 1
  fi
}

# ============================================================================
# 安装
# ============================================================================

install_system() {
  print_info "Installing DNS Guard..."
  
  # 检查权限
  check_sudo
  
  # 1. 获取脚本源
  local source_script
  if [[ -f "./dns_guard_core.sh" ]]; then
    source_script="./dns_guard_core.sh"
  elif [[ -f "$SCRIPT_PATH" ]]; then
    print_warn "DNS Guard already installed at $SCRIPT_PATH"
    read -p "Reinstall? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      return 0
    fi
    source_script="./dns_guard_core.sh"
  else
    print_error "dns_guard_core.sh not found in current directory"
    exit 1
  fi
  
  # 2. 创建安装目录
  print_info "Creating directories..."
  mkdir -p "$INSTALL_BASE_DIR"/{config,logs,state}
  mkdir -p "$LOG_DIR"
  mkdir -p "$VAR_DIR"
  
  # 3. 复制脚本
  print_info "Copying scripts..."
  cp "$source_script" "$SCRIPT_PATH"
  chmod 755 "$SCRIPT_PATH"
  
  # 创建符号链接（便于命令行访问）
  ln -sf "$SCRIPT_PATH" "$BIN_DIR/dns_guard" 2>/dev/null || true
  
  # 4. 复制 LaunchDaemon 配置
  print_info "Installing LaunchDaemon configs..."
  
  if [[ -f "./com.dnsguard.daemon.plist" ]]; then
    cp "./com.dnsguard.daemon.plist" "$DAEMON_PLIST_DIR/"
    chmod 644 "$DAEMON_PLIST_DIR/$DAEMON_PLIST_NAME"
  fi
  
  if [[ -f "./com.dnsguard.logrotate.plist" ]]; then
    cp "./com.dnsguard.logrotate.plist" "$DAEMON_PLIST_DIR/"
    chmod 644 "$DAEMON_PLIST_DIR/$LOGROTATE_PLIST_NAME"
  fi
  
  # 5. 设置权限
  print_info "Setting permissions..."
  chown -R root:wheel "$INSTALL_BASE_DIR"
  chmod -R 755 "$INSTALL_BASE_DIR"
  chown -R root:wheel "$LOG_DIR"
  chmod -R 755 "$LOG_DIR"
  
  # 6. 初始化日志文件
  touch "$LOG_DIR/dns_guard.log" "$LOG_DIR/dns_alerts.log" "$LOG_DIR/dns_events.json"
  chmod 644 "$LOG_DIR"/*
  
  print_success "DNS Guard installed successfully!"
  print_info "Installation directory: $INSTALL_BASE_DIR"
  print_info "Logs directory: $LOG_DIR"
}

# ============================================================================
# 启动守护进程
# ============================================================================

start_daemon() {
  print_info "Starting DNS Guard daemon..."
  
  check_sudo
  
  # 加载 LaunchDaemon
  launchctl load "$DAEMON_PLIST_DIR/$DAEMON_PLIST_NAME" 2>/dev/null || {
    print_warn "Daemon may already be running"
  }
  
  # 启动日志轮转
  launchctl load "$DAEMON_PLIST_DIR/$LOGROTATE_PLIST_NAME" 2>/dev/null || {
    print_warn "Log rotate may already be running"
  }
  
  sleep 2
  
  # 检查状态
  if launchctl list | grep -q "com.dnsguard.daemon"; then
    print_success "DNS Guard daemon started"
    print_info "Check status: sudo dns_guard status"
    print_info "View logs: tail -f $LOG_DIR/dns_guard.log"
  else
    print_error "Failed to start daemon"
    return 1
  fi
}

# ============================================================================
# 停止守护进程
# ============================================================================

stop_daemon() {
  print_info "Stopping DNS Guard daemon..."
  
  check_sudo
  
  launchctl unload "$DAEMON_PLIST_DIR/$DAEMON_PLIST_NAME" 2>/dev/null || {
    print_warn "Daemon not running"
  }
  
  launchctl unload "$DAEMON_PLIST_DIR/$LOGROTATE_PLIST_NAME" 2>/dev/null || true
  
  sleep 1
  
  if ! launchctl list | grep -q "com.dnsguard.daemon"; then
    print_success "DNS Guard daemon stopped"
  else
    print_warn "Daemon still running, try again"
  fi
}

# ============================================================================
# 重启守护进程
# ============================================================================

restart_daemon() {
  print_info "Restarting DNS Guard daemon..."
  stop_daemon
  sleep 2
  start_daemon
}

# ============================================================================
# 卸载
# ============================================================================

uninstall_system() {
  print_warn "Uninstalling DNS Guard..."
  
  check_sudo
  
  read -p "Are you sure? This will remove all DNS Guard files. (y/N): " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    print_info "Uninstall cancelled"
    return 0
  fi
  
  # 停止守护进程
  stop_daemon
  
  # 删除 LaunchDaemon 配置
  print_info "Removing LaunchDaemon configs..."
  rm -f "$DAEMON_PLIST_DIR/$DAEMON_PLIST_NAME"
  rm -f "$DAEMON_PLIST_DIR/$LOGROTATE_PLIST_NAME"
  
  # 删除符号链接
  rm -f "$BIN_DIR/dns_guard"
  
  # 删除安装目录
  print_info "Removing installation directory..."
  rm -rf "$INSTALL_BASE_DIR"
  
  # 备份日志（可选）
  if [[ -d "$LOG_DIR" ]]; then
    local backup_dir="/tmp/dnsguard_backup_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$backup_dir"
    cp -r "$LOG_DIR"/* "$backup_dir/" 2>/dev/null || true
    print_info "Logs backed up to: $backup_dir"
    rm -rf "$LOG_DIR"
  fi
  
  print_success "DNS Guard uninstalled"
}

# ============================================================================
# 显示状态
# ============================================================================

show_status() {
  print_info "DNS Guard Status"
  echo "=================="
  
  if launchctl list | grep -q "com.dnsguard.daemon"; then
    print_success "Daemon: Running"
  else
    print_warn "Daemon: Stopped"
  fi
  
  echo
  print_info "Installation: $INSTALL_BASE_DIR"
  print_info "Logs: $LOG_DIR"
  
  echo
  print_info "Recent activity:"
  if [[ -f "$LOG_DIR/dns_guard.log" ]]; then
    tail -5 "$LOG_DIR/dns_guard.log" | sed 's/^/  /'
  fi
  
  echo
  print_info "Recent alerts:"
  if [[ -f "$LOG_DIR/dns_alerts.log" ]]; then
    tail -3 "$LOG_DIR/dns_alerts.log" | sed 's/^/  /'
  else
    echo "  (no alerts)"
  fi
}

# ============================================================================
# 显示日志
# ============================================================================

show_logs() {
  if [[ -f "$LOG_DIR/dns_guard.log" ]]; then
    tail -f "$LOG_DIR/dns_guard.log"
  else
    print_error "Log file not found: $LOG_DIR/dns_guard.log"
  fi
}

# ============================================================================
# 手动运行单次检查
# ============================================================================

run_check() {
  print_info "Running single DNS check..."
  
  if [[ ! -x "$SCRIPT_PATH" ]]; then
    print_error "Script not found or not executable: $SCRIPT_PATH"
    print_info "Install first: sudo $0 install"
    return 1
  fi
  
  # 以 root 运行
  if [[ $EUID -ne 0 ]]; then
    sudo "$SCRIPT_PATH" check
  else
    "$SCRIPT_PATH" check
  fi
}

# ============================================================================
# 主菜单
# ============================================================================

main() {
  case "${1:-help}" in
    install)
      install_system
      ;;
    
    start)
      start_daemon
      ;;
    
    stop)
      stop_daemon
      ;;
    
    restart)
      restart_daemon
      ;;
    
    uninstall)
      uninstall_system
      ;;
    
    status)
      show_status
      ;;
    
    logs)
      show_logs
      ;;
    
    check)
      run_check
      ;;
    
    help|*)
      cat <<EOF

${BLUE}DNS Guard Installation & Management${NC}

Usage: $0 <command>

Commands:
  install      - Install DNS Guard system
  start        - Start daemon
  stop         - Stop daemon
  restart      - Restart daemon
  uninstall    - Uninstall DNS Guard
  status       - Show system status
  logs         - Show live logs (tail -f)
  check        - Run single DNS check
  help         - Show this help

Examples:
  sudo $0 install     # First time setup
  sudo $0 start       # Start monitoring
  sudo $0 status      # Check status
  tail -f /var/log/dnsguard/dns_guard.log  # View logs

EOF
      ;;
  esac
}

main "$@"
