#!/bin/bash
# Antigravity 2.13.0 (2.x) Chinese Localization Restore Tool
cd "$(dirname "$0")"
echo "====== 正在还原 macOS 版 Antigravity 官方英文 ======"
node localization_engine.js --huifu --install-dir /Applications/Antigravity.app
status=$?
echo ""
if [ "$status" -eq 0 ]; then
    echo "处理完成，签名与完整性校验已通过。按下任意键退出..."
else
    echo "处理失败，请保留上方错误信息。按下任意键退出..."
fi
read -n 1 -s
exit "$status"
