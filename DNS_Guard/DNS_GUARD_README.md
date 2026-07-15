# DNS Guard for macOS - 完整安装和使用指南

> **中国国内环境专用**：Clash TUN 全局代理 + DNS 防护

---

## 目录

1. [系统要求](#系统要求)
2. [快速开始](#快速开始)
3. [详细安装](#详细安装)
4. [使用说明](#使用说明)
5. [监控和告警](#监控和告警)
6. [故障排除](#故障排除)
7. [高级配置](#高级配置)
8. [FAQ](#faq)

---

## 系统要求

- **操作系统**：macOS 10.15 (Catalina) 或更新
- **权限**：需要 `sudo` 权限（某些操作需要 root）
- **依赖**：基础 bash、networksetup、scutil（macOS 自带）
- **Clash**：已安装并配置 TUN 模式（全局）

---

## 快速开始（3 分钟）

### 1. 下载所有文件

```bash
# 创建工作目录
mkdir -p ~/dns_guard_setup
cd ~/dns_guard_setup

# 将以下文件复制到此目录：
# - dns_guard_core.sh
# - dns_guard_install.sh
# - dns_guard_monitor.sh
# - dns_guard_config.sh
# - com.dnsguard.daemon.plist
# - com.dnsguard.logrotate.plist
```

### 2. 安装

```bash
# 进入目录
cd ~/dns_guard_setup

# 给脚本添加执行权限
chmod +x dns_guard_*.sh

# 运行安装（需要 sudo）
sudo ./dns_guard_install.sh install
```

### 3. 启动

```bash
# 启动守护进程
sudo ./dns_guard_install.sh start

# 查看状态
sudo ./dns_guard_install.sh status
```

### 4. 验证

```bash
# 查看实时日志
tail -f /var/log/dnsguard/dns_guard.log

# 查看告警
tail -f /var/log/dnsguard/dns_alerts.log
```

---

## 详细安装

### 步骤 1：准备环境

```bash
# 创建工作目录
mkdir -p ~/dns_guard_setup
cd ~/dns_guard_setup

# 下载所有脚本和配置文件
# 确保文件在 ~/dns_guard_setup 中
```

### 步骤 2：检查权限

```bash
# 验证 sudo 权限
sudo -v

# 应该看到：
# [sudo] password for username:
```

### 步骤 3：运行安装

```bash
# 添加执行权限
chmod +x dns_guard_*.sh

# 执行安装
sudo ./dns_guard_install.sh install

# 输出示例：
# [INFO] Installing DNS Guard...
# [INFO] Creating directories...
# [INFO] Copying scripts...
# [SUCCESS] DNS Guard installed successfully!
```

### 步骤 4：验证安装

```bash
# 检查安装目录
ls -la /Library/DNSGuard/
# 应该看到：
# config/
# logs/
# state/

# 检查日志目录
ls -la /var/log/dnsguard/
# 应该看到：
# dns_guard.log
# dns_alerts.log
# dns_events.json

# 检查命令行工具
which dns_guard
# 应该输出：/usr/local/bin/dns_guard
```

---

## 使用说明

### 基本命令

```bash
# 安装系统
sudo ./dns_guard_install.sh install

# 启动守护进程
sudo ./dns_guard_install.sh start

# 停止守护进程
sudo ./dns_guard_install.sh stop

# 重启守护进程
sudo ./dns_guard_install.sh restart

# 查看状态
sudo ./dns_guard_install.sh status

# 查看日志
sudo ./dns_guard_install.sh logs

# 运行单次检查
sudo ./dns_guard_install.sh check

# 卸载系统
sudo ./dns_guard_install.sh uninstall
```

### 命令行工具（安装后可用）

```bash
# 查看状态
sudo dns_guard status

# 运行检查
sudo dns_guard check

# 守护进程模式
sudo dns_guard daemon

# 查看日志
sudo dns_guard logs

# 查看告警
sudo dns_guard alerts

# 日志轮转
sudo dns_guard rotate-logs
```

### 监控工具

```bash
# 实时监控（每 5 秒更新）
./dns_guard_monitor.sh monitor

# 日志分析和统计
./dns_guard_monitor.sh analyze

# 查看所有告警
./dns_guard_monitor.sh alerts

# 系统健康检查
./dns_guard_monitor.sh health

# 打印原始日志
./dns_guard_monitor.sh dump-logs

# 打印原始告警
./dns_guard_monitor.sh dump-alerts
```

---

## 监控和告警

### 1. 实时监控

```bash
# 启动实时监控
./dns_guard_monitor.sh monitor

# 输出示例：
# === DNS Guard Real-time Monitor ===
# Timestamp: 2024-01-15 14:30:45
# [●] Daemon: Running
# 
# === Recent Activity (Last 10 lines) ===
#   [2024-01-15 14:30:45] [INFO] Starting DNS check cycle...
#   [2024-01-15 14:30:46] [INFO] DNS check cycle completed
```

### 2. 日志分析

```bash
# 查看统计信息
./dns_guard_monitor.sh analyze

# 输出示例：
# === DNS Guard Analytics ===
# 
# Log Statistics:
#   Total log entries: 1234
#   Errors: 2
#   Warnings: 5
#   Info: 1227
#   Debug: 0
# 
# Alert Statistics:
#   Total alerts: 5
#   By type:
#     BLACKLIST_DNS: 3
#     ANOMALY: 2
```

### 3. 健康检查

```bash
# 运行健康检查
./dns_guard_monitor.sh health

# 输出示例：
# === DNS Guard Health Check ===
# 
# Daemon Status:
#   ✓ Daemon running
# 
# Installation:
#   ✓ Command line tool installed
# 
# Logs:
#   ✓ Log directory exists (2.5M)
# 
# Overall Status:
#   ✓ System healthy
```

### 4. 告警查看

```bash
# 查看所有告警
./dns_guard_monitor.sh alerts

# 或直接查看告警文件
cat /var/log/dnsguard/dns_alerts.log

# 实时查看告警
tail -f /var/log/dnsguard/dns_alerts.log
```

---

## 故障排除

### 问题 1：权限被拒绝

**症状**：`Permission denied` 错误

**解决方案**：
```bash
# 确保使用 sudo
sudo ./dns_guard_install.sh install

# 检查权限
ls -la /Library/DNSGuard/
# 应该显示 root:wheel 所有者
```

### 问题 2：守护进程无法启动

**症状**：`Failed to start daemon`

**解决方案**：
```bash
# 检查 LaunchDaemon 配置
ls -la /Library/LaunchDaemons/com.dnsguard.*

# 检查脚本权限
ls -la /usr/local/bin/dns_guard_core.sh
# 应该有 755 权限

# 手动启动守护进程（调试）
sudo /usr/local/bin/dns_guard_core.sh daemon

# 查看错误日志
cat /var/log/dnsguard/daemon.err
```

### 问题 3：DNS 未被修复

**症状**：检测到 DNS 异常但未被修复

**解决方案**：
```bash
# 检查权限
sudo -v

# 手动运行检查
sudo ./dns_guard_install.sh check

# 查看详细日志
tail -50 /var/log/dnsguard/dns_guard.log

# 尝试手动修复
networksetup -listallnetworkservices
networksetup -setdnsservers "Wi-Fi" 127.0.0.1 1.1.1.1 8.8.8.8
```

### 问题 4：告警过多

**症状**：告警数量异常多

**解决方案**：
```bash
# 检查当前 DNS 配置
networksetup -getdnsservers "Wi-Fi"

# 手动修复
sudo networksetup -setdnsservers "Wi-Fi" 127.0.0.1 1.1.1.1 8.8.8.8

# 检查 Clash TUN 是否正常运行
ps aux | grep clash

# 重启 Clash 和 DNS Guard
sudo ./dns_guard_install.sh restart
```

### 问题 5：日志文件过大

**症状**：日志文件占用大量磁盘空间

**解决方案**：
```bash
# 手动轮转日志
sudo ./dns_guard_install.sh rotate-logs

# 或手动删除
sudo rm /var/log/dnsguard/dns_guard.log
sudo rm /var/log/dnsguard/dns_alerts.log

# 重新启动守护进程
sudo ./dns_guard_install.sh restart
```

---

## 高级配置

### 自定义 DNS 列表

编辑 `dns_guard_config.sh`：

```bash
# 修改期望的 DNS 服务器
EXPECTED_DNS_SECONDARY=(
  "1.1.1.1"     # 自定义
  "8.8.8.8"     # 自定义
)

# 修改黑名单
BLACKLIST_DNS=(
  "114.114.114.114"
  "你的本地ISP_DNS"
)
```

### 修改检查间隔

```bash
# 编辑核心脚本
nano /Library/DNSGuard/dns_guard_core.sh

# 找到以下行并修改
CHECK_INTERVAL=30  # 改为你的时间间隔（秒）
```

### 启用调试日志

```bash
# 编辑脚本，修改日志级别
CURRENT_LOG_LEVEL=$LOG_LEVEL_DEBUG

# 或在运行时设置
CURRENT_LOG_LEVEL=3 sudo ./dns_guard_install.sh check
```

### 修改告警敏感度

在 `dns_guard_config.sh` 中：

```bash
# 降低告警阈值（更容易触发告警）
ALERT_THRESHOLD=1  # 默认为 3

# 增加告警冷却时间（防止告警轰炸）
ALERT_COOLDOWN=600  # 默认为 300 秒
```

---

## FAQ

### Q1：DNS Guard 会影响网络性能吗？

**A**：不会。DNS Guard 每 30 秒检查一次，占用资源极少（<1% CPU）。

### Q2：如何验证 127.0.0.1 确实连接到 Clash？

**A**：
```bash
# 测试 DNS 查询
dig @127.0.0.1 google.com

# 应该返回结果，证明 Clash 正常工作
```

### Q3：如果 Clash 崩溃了怎么办？

**A**：
DNS Guard 会检测到 127.0.0.1 不可用，自动切换到备用 DNS（1.1.1.1, 8.8.8.8）。

### Q4：能否禁用特定服务的 DNS 检查？

**A**：可以。编辑 `dns_guard_core.sh`，在 `check_all_services()` 函数中添加：

```bash
case "$service" in
  "Bluetooth"*|"VPN"*) continue ;;  # 跳过这些服务
esac
```

### Q5：如何完全卸载？

**A**：
```bash
sudo ./dns_guard_install.sh uninstall

# 手动清理
sudo rm -rf /Library/DNSGuard
sudo rm -rf /var/log/dnsguard
sudo rm /usr/local/bin/dns_guard
```

### Q6：支持 IPv6 DNS 吗？

**A**：不推荐。中国 ISP 通常不支持 IPv6 DNS。脚本默认禁用 IPv6 DNS。

### Q7：如何设置邮件告警？

**A**：编辑 `dns_guard_config.sh`：

```bash
ALERT_EMAIL="your-email@example.com"
```

并配置系统邮件（需要额外设置）。

### Q8：日志文件在哪里？

**A**：
```bash
# 主日志
/var/log/dnsguard/dns_guard.log

# 告警日志
/var/log/dnsguard/dns_alerts.log

# 事件日志（JSON）
/var/log/dnsguard/dns_events.json

# 守护进程日志
/var/log/dnsguard/daemon.log
```

### Q9：如何在开机时自动启动？

**A**：已配置。LaunchDaemon 会在系统启动时自动启动 DNS Guard。

### Q10：是否与其他 DNS 工具兼容？

**A**：不推荐同时运行多个 DNS 工具。如果有冲突，请先卸载其他工具。

---

## 性能指标

| 指标 | 值 |
|------|-----|
| 检查间隔 | 30 秒 |
| CPU 占用 | <1% |
| 内存占用 | ~5-10 MB |
| 磁盘（日志） | ~1 MB/天 |
| 日志保留 | 30 天自动清理 |

---

## 日志示例

### 正常日志

```
[2024-01-15 14:30:45] [INFO] Starting DNS check cycle...
[2024-01-15 14:30:45] [DEBUG] Service [Wi-Fi] current DNS: 127.0.0.1 1.1.1.1 8.8.8.8
[2024-01-15 14:30:45] [DEBUG] DNS check passed for [Wi-Fi]
[2024-01-15 14:30:46] [INFO] DNS check cycle completed
```

### 异常日志（需要修复）

```
[2024-01-15 14:31:45] [DEBUG] Service [Ethernet] current DNS: 114.114.114.114
[2024-01-15 14:31:45] [WARN] DNS anomaly detected on [Ethernet]: Blacklisted DNS detected: 114.114.114.114
[2024-01-15 14:31:45] [ERROR] ALERT: BLACKLIST_DNS on [Ethernet] - 114.114.114.114
[2024-01-15 14:31:45] [INFO] Setting DNS via networksetup for [Ethernet]: 127.0.0.1 1.1.1.1 8.8.8.8
[2024-01-15 14:31:46] [INFO] Successfully set DNS for [Ethernet]
```

---

## 支持和反馈

如遇问题，请：

1. 查看日志：`tail -f /var/log/dnsguard/dns_guard.log`
2. 运行健康检查：`./dns_guard_monitor.sh health`
3. 检查配置：`cat /Library/DNSGuard/config/dns_guard_config.sh`

---

## 版本历史

- **v1.0** (2024-01-15)
  - 初始版本
  - 支持多层 DNS 检查和修复
  - LaunchDaemon 守护进程
  - 实时监控和分析工具
  - 完整日志和告警系统

---

**最后更新**：2024-01-15
**维护者**：DNS Guard Team
**许可证**：MIT
