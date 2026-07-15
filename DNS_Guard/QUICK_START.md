# DNS Guard - 快速启动指南

**适用环境**：macOS + Clash TUN + 中国国内网络

---

## 📦 文件清单

```
dns_guard_setup/
├── dns_guard_core.sh              # 核心防护脚本
├── dns_guard_install.sh           # 安装和管理脚本
├── dns_guard_monitor.sh           # 监控和分析工具
├── dns_guard_config.sh            # 配置文件
├── com.dnsguard.daemon.plist      # 守护进程配置
├── com.dnsguard.logrotate.plist   # 日志轮转配置
├── quick_deploy.sh                # 快速部署脚本（推荐）
├── DNS_GUARD_README.md            # 完整文档
└── QUICK_START.md                 # 本文件
```

---

## ⚡ 最快安装（3 分钟）

### 方案 A：快速部署（推荐）

```bash
# 1. 进入文件目录
cd ~/dns_guard_setup

# 2. 一键安装（会自动检查、安装、启动）
chmod +x quick_deploy.sh
./quick_deploy.sh

# 3. 完成！系统会自动验证和启动
```

### 方案 B：手动安装

```bash
# 1. 添加执行权限
chmod +x dns_guard_*.sh

# 2. 安装
sudo ./dns_guard_install.sh install

# 3. 启动
sudo ./dns_guard_install.sh start

# 4. 验证
sudo ./dns_guard_install.sh status
```

---

## 🔍 验证安装是否成功

```bash
# 查看运行状态
sudo dns_guard status

# 应该看到类似：
# ✓ Daemon: Running
# ✓ Log directory exists (X.XMB)
# ✓ System healthy
```

---

## 📊 日常使用

### 查看实时监控

```bash
./dns_guard_monitor.sh monitor
# 每 5 秒更新一次，显示最新的 DNS 检查结果
```

### 查看系统状态

```bash
./dns_guard_monitor.sh health
# 显示守护进程、日志、告警等综合健康状态
```

### 查看日志

```bash
# 实时查看日志
tail -f /var/log/dnsguard/dns_guard.log

# 查看所有告警
tail -f /var/log/dnsguard/dns_alerts.log

# 统计分析
./dns_guard_monitor.sh analyze
```

### 手动运行检查

```bash
# 立即执行一次检查（不用等 30 秒）
sudo dns_guard check
```

---

## 🛠️ 常见操作

| 操作 | 命令 |
|------|------|
| **启动守护进程** | `sudo ./dns_guard_install.sh start` |
| **停止守护进程** | `sudo ./dns_guard_install.sh stop` |
| **重启守护进程** | `sudo ./dns_guard_install.sh restart` |
| **查看状态** | `sudo ./dns_guard_install.sh status` |
| **手动检查** | `sudo ./dns_guard_install.sh check` |
| **实时监控** | `./dns_guard_monitor.sh monitor` |
| **健康检查** | `./dns_guard_monitor.sh health` |
| **查看告警** | `./dns_guard_monitor.sh alerts` |
| **日志分析** | `./dns_guard_monitor.sh analyze` |
| **完全卸载** | `sudo ./dns_guard_install.sh uninstall` |

---

## ⚠️ 常见问题

### Q：DNS Guard 在做什么？

**A**：每 30 秒自动检查一次系统 DNS 设置：
- ✓ 检查是否被运营商 DNS（如 114.114.114.114）劫持
- ✓ 检查是否缺少 127.0.0.1（Clash TUN）
- ✓ 如果检测到异常，自动修复
- ✓ 记录所有活动到日志

### Q：为什么看不到效果？

**A**：系统正常工作的话就是"没有效果"。只有在 DNS 被污染时才会看到告警。
强制测试：
```bash
# 手动设置坏 DNS
sudo networksetup -setdnsservers "Wi-Fi" 114.114.114.114

# 几秒内会被自动修复
```

### Q：日志文件在哪里？

**A**：
```bash
/var/log/dnsguard/dns_guard.log    # 主日志
/var/log/dnsguard/dns_alerts.log   # 告警日志
/var/log/dnsguard/dns_events.json  # 事件日志（JSON 格式）
```

### Q：如何检查 Clash 是否与 DNS Guard 兼容？

**A**：
```bash
# 测试 127.0.0.1:53 是否响应
dig @127.0.0.1 google.com

# 如果返回 IP，表示 Clash 的 DNS 正常
# 如果超时，检查 Clash 配置中的 DNS 设置
```

### Q：能否修改 DNS 列表？

**A**：可以。编辑 `dns_guard_config.sh`：
```bash
# 修改期望的 DNS
EXPECTED_DNS_SECONDARY=(
  "1.1.1.1"     # Cloudflare
  "8.8.8.8"     # Google
)

# 修改黑名单
BLACKLIST_DNS=(
  "114.114.114.114"
  "你的本地ISP_DNS"
)
```

修改后重启守护进程：
```bash
sudo ./dns_guard_install.sh restart
```

### Q：如何禁用警报？

**A**：编辑 `dns_guard_config.sh`：
```bash
ENABLE_SYSTEM_NOTIFICATION=false
ALERT_THRESHOLD=999  # 设置很高的数字
```

### Q：占用多少硬盘空间？

**A**：
- 程序本身：~100 KB
- 日志（30 天）：~30 MB
- 总计：~50 MB

日志会自动轮转（超过 30 天自动删除）。

### Q：会不会拖慢网速？

**A**：不会。DNS Guard 的检查很轻量：
- CPU：<1%
- 内存：~5-10 MB
- 网络：0（只是本地检查）

---

## 🚀 常用快捷命令

```bash
# 一句话查看整体状态
sudo dns_guard status && ./dns_guard_monitor.sh health

# 快速诊断问题
echo "=== Daemon ===" && launchctl list | grep dnsguard
echo "=== Recent Errors ===" && grep ERROR /var/log/dnsguard/dns_guard.log | tail -5
echo "=== Recent Alerts ===" && tail -5 /var/log/dnsguard/dns_alerts.log

# 快速修复（如果怀疑有问题）
sudo ./dns_guard_install.sh restart

# 彻底重置
sudo ./dns_guard_install.sh uninstall
sudo ./dns_guard_install.sh install
sudo ./dns_guard_install.sh start
```

---

## 📈 性能数据

| 指标 | 数值 |
|------|------|
| 检查周期 | 30 秒 |
| CPU 占用 | <1% |
| 内存占用 | ~5 MB |
| 日志大小 | ~1 MB/天 |
| 日志保留 | 自动清理（30 天） |
| 启动延迟 | <2 秒 |

---

## 🔐 安全说明

- ✅ 所有操作都记录到日志
- ✅ 自动检测到 ISP 劫持 DNS 的行为
- ✅ 自动修复恢复到安全设置
- ✅ 支持灰名单 DNS（可用但不推荐）
- ✅ 完全离线运行（不上传任何数据）

---

## 📚 深入了解

更详细的配置和故障排除，请阅读：

```bash
# 打开完整文档
open DNS_GUARD_README.md

# 或在命令行查看
cat DNS_GUARD_README.md | less
```

---

## 💬 快速支持

### 重启守护进程（解决大部分问题）

```bash
sudo ./dns_guard_install.sh restart
```

### 查看完整错误信息

```bash
cat /var/log/dnsguard/daemon.err
```

### 完全重新安装

```bash
sudo ./dns_guard_install.sh uninstall
./quick_deploy.sh  # 重新开始
```

---

## ✅ 安装成功标志

安装成功的几个信号：

```
✓ 不再出现以下警告：
  - "Your DNS has been hijacked"
  - "ISP DNS detected"
  
✓ 可以正常访问 Google、YouTube 等（通过 Clash）

✓ 日志显示定期的检查：
  grep "DNS check cycle completed" /var/log/dnsguard/dns_guard.log
  
✓ 没有持续的告警信息
```

---

## 🎯 下一步

1. **监控**：`./dns_guard_monitor.sh monitor`
2. **了解**：阅读 `DNS_GUARD_README.md`
3. **配置**：编辑 `dns_guard_config.sh` 自定义设置
4. **集成**：将命令加入到你的日常脚本

---

**最后更新**：2024-01-15  
**版本**：1.0  
**维护**：DNS Guard Team
