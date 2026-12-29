# 四卷 Blender 长期资产库

电脑 Codex、手机 ChatGPT Work 共用[检索图册](https://ncu-qianhu.pages.dev/interior-catalog/)、[结构化清单](assets.csv)和[分类源包](https://github.com/CZD-123-hub/ncu-qianhu/releases/tag/interior-assets-v1)。用户于 2026-12-29 确认允许公开分发原始模型、预览及衍生模型。四卷合计 5,030 件，含尺寸和配色变体。第一卷重复的 Kit OPS 分件包已排除。

[源文件发布页](https://github.com/CZD-123-hub/ncu-qianhu/releases/tag/interior-assets-v1)中 campus-picks-57.zip 为按原始卷号和文件名组织的 57 件精选合集，含 23 个 Blender 文件。首次同步时以实际可下载列表为准。48 份分类源包全部上传后，以 SHA256SUMS.txt 校验。精选包优先用于网络受限的 Work 环境。手机端可直接用图册查找，处理 blend 需运行环境提供 Blender。

1. 按卷号、来源文件和资产名定位，优先看 57 件推荐。基础三角形数取自修改器应用前网格。9 件植物有未打包图像，使用前复查。
2. 图册详情读取 GitHub Release 下载状态。首次上传期间按已上传列表取用。命令行示例为 `gh release download interior-assets-v1 -R CZD-123-hub/ncu-qianhu -p vol02-plants.zip -D .ci-shots/share285`。源包含分类 blend 文件和 Blender 目录定义。通过 Blender 追加对象，禁用自动脚本。
3. 复核实景、朝向、单位与材质，生成独立 GLB 和手机轻量版，验证碰撞与加载。家具 UV 图集需要重铺才能用于外墙。
4. v289 复建优先下载 [57 件精选包](https://github.com/CZD-123-hub/ncu-qianhu/releases/download/interior-assets-v1/campus-picks-57.zip) 到 .ci-shots/share285，无需解压。也可用 vol01-curtains、vol01-decor、vol01-plants、vol02-plants、vol03-electronics、vol04-decor 六个分类 ZIP。运行 `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/blender/guard_kit.py -- .ci-shots/share285` 后执行 `node tools/blender/pack-library.mjs guard-kit guard-kit.lod`。两档生成物已随 Git 同步。
