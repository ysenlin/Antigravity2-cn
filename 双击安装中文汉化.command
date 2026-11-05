#!/bin/bash
# Antigravity 2.14.0 (2.x) Chinese Localization Tool
cd "$(dirname "$0")"
echo "====== 正在安装 macOS 版 Antigravity 中文汉化 ======"
node localization_engine.js --install-dir /Applications/Antigravity.app "$@"
status=$?
echo ""
if [ "$status" -eq 0 ]; then
    echo "处理完成，签名与完整性校验已通过。按下任意键退出..."
else
    echo "处理失败，请保留上方错误信息。按下任意键退出..."
fi
read -n 1 -s
exit "$status"
