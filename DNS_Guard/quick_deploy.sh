#!/bin/bash

##############################################################################
# DNS Guard Quick Deploy Script
# 一键完整安装、配置和验证
##############################################################################

set -euo pipefail

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m'

# 脚本信息
SCRIPT_VERSION="1.0"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ============================================================================
# 输出函数
# ============================================================================

header() {
  clear
  echo -e "${MAGENTA}"
  cat <<'EOF'
╔═══════════════════════════════════════════════════════════╗
║         DNS Guard for macOS - Quick Deploy                ║
║    Clash TUN + DNS Protection for China Network           ║
╚═══════════════════════════════════════════════════════════╝
EOF
  echo -e "${NC}"
}

print_step() {
  echo -e "${BLUE}▶ $1${NC}"
}

print_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_warn() {
  echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
  echo -e "${RED}✗ $1${NC}" >&2
}

print_info() {
  echo -e "${BLUE}ℹ $1${NC}"
}

# ============================================================================
# 前置检查
# ============================================================================

check_prerequisites() {
  header
  echo -e "${BLUE}=== Pre-flight Checks ===${NC}\n"
  
  local all_ok=true
  
  # 1. macOS 版本
  print_step "Checking macOS version..."
  if [[ "$(uname)" == "Darwin" ]]; then
    local macos_version=$(sw_vers -productVersion)
    print_success "macOS $macos_version"
  else
    print_error "Not running on macOS!"
    return 1
  fi
  
  # 2. 权限
  print_step "Checking for sudo access..."
  if sudo -n true 2>/dev/null; then
    print_success "sudo access available (no password needed)"
  elif sudo -v 2>/dev/null; then
    print_success "sudo access available"
  else
    print_error "sudo access required but not available"
    return 1
  fi
  
  # 3. 必要命令
  print_step "Checking required commands..."
  local required_cmds=("bash" "networksetup" "launchctl" "scutil" "logger")
  for cmd in "${required_cmds[@]}"; do
    if command -v "$cmd" &> /dev/null; then
      echo -e "  ${GREEN}✓${NC} $cmd"
    else
      echo -e "  ${RED}✗${NC} $cmd (missing)"
      all_ok=false
    fi
  done
  
  # 4. 所需文件
  print_step "Checking required files..."
  local required_files=(
    "dns_guard_core.sh"
    "dns_guard_install.sh"
    "dns_guard_monitor.sh"
    "dns_guard_config.sh"
    "com.dnsguard.daemon.plist"
    "com.dnsguard.logrotate.plist"
  )
  
  for file in "${required_files[@]}"; do
    if [[ -f "$SCRIPT_DIR/$file" ]]; then
      echo -e "  ${GREEN}✓${NC} $file"
    else
      echo -e "  ${RED}✗${NC} $file (missing)"
      all_ok=false
    fi
  done
  
  # 5. Clash 检查
  print_step "Checking Clash installation..."
  if pgrep -i clash > /dev/null 2>&1; then
    print_success "Clash is running"
  else
    print_warn "Clash is not running (not critical)"
  fi
  
  # 6. 网络连接
  print_step "Checking network connectivity..."
  if ping -c 1 -t 2 8.8.8.8 > /dev/null 2>&1; then
    print_success "Network is reachable"
  else
    print_warn "Network may be unreachable (not critical for installation)"
  fi
  
  echo ""
  
  if [[ "$all_ok" == true ]]; then
    print_success "All pre-flight checks passed!"
    return 0
  else
    print_error "Some checks failed. Please fix issues above."
    return 1
  fi
}

# ============================================================================
# 安装前确认
# ============================================================================

confirm_installation() {
  echo ""
  echo -e "${BLUE}=== Installation Summary ===${NC}"
  echo ""
  echo "This will install DNS Guard with:"
  echo "  • Core protection script"
  echo "  • System daemon (LaunchDaemon)"
  echo "  • Log rotation"
  echo "  • Monitoring tools"
  echo ""
  echo "Installation directory: /Library/DNSGuard"
  echo "Logs directory: /var/log/dnsguard"
  echo ""
  
  read -p "Continue? (y/N): " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    print_info "Installation cancelled"
    return 1
  fi
  
  return 0
}

# ============================================================================
# 执行安装
# ============================================================================

execute_installation() {
  header
  echo -e "${BLUE}=== Installing DNS Guard ===${NC}\n"
  
  print_step "Setting execute permissions..."
  chmod +x "$SCRIPT_DIR"/dns_guard_*.sh
  print_success "Permissions set"
  
  echo ""
  print_step "Running installation script..."
  if sudo "$SCRIPT_DIR/dns_guard_install.sh" install; then
    print_success "Installation completed"
  else
    print_error "Installation failed"
    return 1
  fi
  
  return 0
}

# ============================================================================
# 启动服务
# ============================================================================

start_services() {
  echo ""
  echo -e "${BLUE}=== Starting Services ===${NC}\n"
  
  print_step "Starting DNS Guard daemon..."
  if sudo "$SCRIPT_DIR/dns_guard_install.sh" start; then
    print_success "Daemon started"
  else
    print_error "Failed to start daemon"
    return 1
  fi
  
  sleep 3
  
  return 0
}

# ============================================================================
# 验证安装
# ============================================================================

verify_installation() {
  echo ""
  echo -e "${BLUE}=== Verifying Installation ===${NC}\n"
  
  local verification_ok=true
  
  # 1. 脚本存在
  print_step "Checking installation..."
  if [[ -f "/usr/local/bin/dns_guard_core.sh" ]]; then
    print_success "Core script installed"
  else
    print_error "Core script not found"
    verification_ok=false
  fi
  
  # 2. LaunchDaemon 存在
  if [[ -f "/Library/LaunchDaemons/com.dnsguard.daemon.plist" ]]; then
    print_success "LaunchDaemon configured"
  else
    print_error "LaunchDaemon not found"
    verification_ok=false
  fi
  
  # 3. 日志目录
  if [[ -d "/var/log/dnsguard" ]]; then
    print_success "Log directory exists"
  else
    print_error "Log directory not found"
    verification_ok=false
  fi
  
  # 4. 守护进程状态
  echo ""
  print_step "Checking daemon status..."
  sleep 2
  
  if sudo launchctl list | grep -q "com.dnsguard.daemon"; then
    print_success "Daemon is running"
  else
    print_warn "Daemon not running (may start automatically)"
  fi
  
  # 5. 首次检查日志
  echo ""
  print_step "Checking DNS protection..."
  sleep 2
  
  if [[ -f "/var/log/dnsguard/dns_guard.log" ]] && [[ -s "/var/log/dnsguard/dns_guard.log" ]]; then
    print_success "DNS protection is active"
    echo ""
    echo "Recent DNS check results:"
    tail -3 "/var/log/dnsguard/dns_guard.log" | sed 's/^/  /'
  else
    print_warn "No check results yet (first check will run soon)"
  fi
  
  return $([ "$verification_ok" = true ] && echo 0 || echo 1)
}

# ============================================================================
# 后续步骤
# ============================================================================

show_next_steps() {
  echo ""
  echo -e "${BLUE}=== Next Steps ===${NC}\n"
  
  cat <<EOF
1. ${GREEN}Monitor in real-time:${NC}
   $SCRIPT_DIR/dns_guard_monitor.sh monitor

2. ${GREEN}Check system health:${NC}
   $SCRIPT_DIR/dns_guard_monitor.sh health

3. ${GREEN}View logs:${NC}
   tail -f /var/log/dnsguard/dns_guard.log

4. ${GREEN}View alerts:${NC}
   tail -f /var/log/dnsguard/dns_alerts.log

5. ${GREEN}Analyze statistics:${NC}
   $SCRIPT_DIR/dns_guard_monitor.sh analyze

6. ${GREEN}Get status:${NC}
   sudo dns_guard status

${YELLOW}For complete documentation, see: DNS_GUARD_README.md${NC}

EOF
}

# ============================================================================
# 故障排除
# ============================================================================

show_troubleshooting() {
  echo ""
  echo -e "${RED}=== Troubleshooting ===${NC}\n"
  
  cat <<EOF
If something went wrong:

1. Check installation directory:
   ls -la /Library/DNSGuard/

2. Check logs:
   tail -50 /var/log/dnsguard/dns_guard.log

3. Check daemon status:
   launchctl list | grep dnsguard

4. View detailed errors:
   cat /var/log/dnsguard/daemon.err

5. Reinstall:
   sudo ./dns_guard_install.sh uninstall
   sudo ./dns_guard_install.sh install
   sudo ./dns_guard_install.sh start

For more help, see DNS_GUARD_README.md

EOF
}

# ============================================================================
# 主函数
# ============================================================================

main() {
  # 检查前置条件
  if ! check_prerequisites; then
    print_error "Pre-flight checks failed. Please fix issues above."
    exit 1
  fi
  
  # 确认安装
  if ! confirm_installation; then
    exit 0
  fi
  
  # 执行安装
  if ! execute_installation; then
    show_troubleshooting
    exit 1
  fi
  
  # 启动服务
  if ! start_services; then
    show_troubleshooting
    exit 1
  fi
  
  # 验证安装
  if ! verify_installation; then
    print_warn "Some verification checks failed, but installation may still be OK"
  fi
  
  # 显示后续步骤
  show_next_steps
  
  # 最终总结
  echo -e "${GREEN}"
  cat <<'EOF'
╔═══════════════════════════════════════════════════════════╗
║                   Installation Complete!                 ║
║                                                           ║
║  DNS Guard is now protecting your system's DNS.          ║
║  The daemon runs in the background and will:             ║
║  • Monitor DNS settings every 30 seconds                 ║
║  • Detect and block blacklisted DNS                      ║
║  • Auto-repair DNS if tampering is detected              ║
║  • Log all activity and alerts                           ║
║                                                           ║
║  Your system is protected against ISP DNS hijacking.      ║
╚═══════════════════════════════════════════════════════════╝
EOF
  echo -e "${NC}"
}

# 处理信号
trap 'echo ""; print_error "Installation interrupted"; exit 1' SIGINT SIGTERM

# 执行主函数
main "$@"
