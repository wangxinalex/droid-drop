#!/bin/bash
set -euo pipefail

case "$(uname -m)" in
  arm64) native_arch="arm64" ;;
  x86_64) native_arch="x64" ;;
  *) echo "不支持的 macOS 架构：$(uname -m)" >&2; exit 1 ;;
esac

# scrcpy 必须与打包目标架构一致；目前只支持在对应架构的 Mac 上打包。
for argument in "$@"; do
  case "$argument" in
    --x64=*|--arm64=*|--universal=*|--ia32=*|--armv7l=*) echo "请使用本机架构打包，不支持指定架构参数值。" >&2; exit 1 ;;
    --universal|--ia32|--armv7l) echo "仅支持本机架构打包。" >&2; exit 1 ;;
    --x64) [[ "$native_arch" == x64 ]] || { echo "不支持交叉架构打包，请在 Intel Mac 上构建。" >&2; exit 1; } ;;
    --arm64) [[ "$native_arch" == arm64 ]] || { echo "不支持交叉架构打包，请在 Apple Silicon Mac 上构建。" >&2; exit 1; } ;;
  esac
done

npm run build
npm run prepare:scrcpy

# Without a Developer ID, seal the local app with an ad-hoc signature so its
# bundle remains internally consistent. This does not replace notarization.
signing_args=()
if [[ -z "${CSC_LINK:-}" && -z "${CSC_NAME:-}" ]] && \
   ! security find-identity -v -p codesigning | grep -q '"Developer ID Application:'; then
  signing_args+=(--config.mac.identity=- --config.mac.hardenedRuntime=false)
fi
npx electron-builder --mac "--$native_arch" "${signing_args[@]}" "$@"
