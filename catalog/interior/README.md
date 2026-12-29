# 四卷 Blender 长期资产库

电脑 Codex、手机 ChatGPT Work 共用[检索图册](https://ncu-qianhu.pages.dev/interior-catalog/)、[结构化清单](assets.csv)和[分类源包](https://github.com/CZD-123-hub/ncu-qianhu/releases/tag/interior-assets-v1)。用户于 2026-12-29 确认允许公开分发原始模型、预览及衍生模型。四卷合计 5,030 件，含尺寸和配色变体。第一卷重复的 Kit OPS 分件包已排除。

1. 按卷号、来源文件和资产名定位，优先看 57 件推荐。基础三角形数取自修改器应用前网格。9 件植物有未打包图像，使用前复查。
2. 图册详情读取 GitHub Release 下载状态。首次上传期间按已上传列表取用。命令行示例为 `gh release download interior-assets-v1 -R CZD-123-hub/ncu-qianhu -p vol02-plants.zip -D .ci-shots/share285`。源包含分类 blend 文件和 Blender 目录定义。通过 Blender 追加对象，禁用自动脚本。
3. 复核实景、朝向、单位与材质，生成独立 GLB 和手机轻量版，验证碰撞与加载。家具 UV 图集需要重铺才能用于外墙。
4. v285 复建需 vol01-curtains、vol01-decor、vol02-plants、vol03-electronics 四个 ZIP。运行 `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/blender/guard_kit.py -- .ci-shots/share285` 后执行 `node tools/blender/pack-library.mjs guard-kit guard-kit.lod`。两档生成物已随 Git 同步。
