#!/bin/bash
set -euo pipefail

version="5.0.1"
case "$(uname -m)" in
  arm64) archive_arch="aarch64"; checksum="33611e51977a8289e2e124b220f727895181ef2eb9060e0987a4dc2db9cf0d6b" ;;
  x86_64) archive_arch="x86_64"; checksum="31a5467a9e907f162b093267cbbab1276b15c6e709c2ea8159566a8d165beb50" ;;
  *) echo "不支持的 macOS 架构：$(uname -m)" >&2; exit 1 ;;
esac

archive_name="scrcpy-macos-${archive_arch}-v${version}.tar.gz"
temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT
archive="$temp_dir/$archive_name"
if [[ -n "${SCRCPY_ARCHIVE:-}" ]]; then
  cp "$SCRCPY_ARCHIVE" "$archive"
else
  curl --fail --location --retry 3 \
    "https://github.com/Genymobile/scrcpy/releases/download/v${version}/${archive_name}" \
    --output "$archive"
fi
printf '%s  %s\n' "$checksum" "$archive" | shasum -a 256 -c -
mkdir -p "$temp_dir/extracted" build
tar -xzf "$archive" -C "$temp_dir/extracted" --strip-components=1
for file in scrcpy scrcpy-server adb LICENSE; do
  [[ -f "$temp_dir/extracted/$file" ]] || { echo "缺少 $file" >&2; exit 1; }
done
rm -rf build/scrcpy
mv "$temp_dir/extracted" build/scrcpy
