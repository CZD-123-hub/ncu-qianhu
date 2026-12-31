# Blender 双端使用与审查

[上游固定提交](https://github.com/EL4CTEO/blender-skills/tree/b41afe28b202d88502666979493aaf093e3fccef) · MIT · 2026-12-31 11:18 北京时间。每项保留许可。只收录 skills 下的 28 项，未安装上游插件、MCP、自动更新器或全局命令。项目版与原版的差异见下文。

## 手机 Work 和电脑

能读仓库时从 [核心调度](skills/blender-core/SKILL.md) 和下方专项入口恢复上下文，不需要手机系统安装 Blender。将上游示例中的 skills/ 替换为仓库根目录下的 ai/skills/。只读会话可用文档和脚本进行设计或审查，运行 bpy 还需要有 Python 和 Blender 的执行环境。Work 无此环境时保留可复现脚本和测试状态，交给电脑复验，不能声称已完成渲染。

在仓库根目录运行以下命令。Windows 可将 python3 换为本机 Python 3.12 的完整路径。检查需 Python 3.9+。仅在需要本地注册时运行最后一行，安装后重启 Codex。

```sh
python3 ai/check_skills.py
python3 ai/skills/blender-core/scripts/run_in_blender.py --list
python3 ai/skills/blender-core/scripts/run_in_blender.py --which
python3 ai/skills/blender-core/scripts/run_in_blender.py --tool env_report
python3 ai/check_skills.py --install --blender-only
```

本机技能运行器优先使用显式 BLENDER_EXE，其次选择用户目录 LocalAppData/NCUBlender/blender-5.3.1-windows-x64/blender.exe，再按上游规则查找。未修改 PATH、文件关联或正式模型脚本。既有校园工程仍用 Blender 4.2 LTS，5.3 的输出放独立目录，不覆盖旧源文件。原生高斯点云需 5.3。

## 审查范围

- 用官方技能安装器下载固定提交，155 个上游文件与单独检出比对一致（规范化换行）。检查链接、入口、脚本导入、网络及进程调用、动态加载、文件操作和指令。78 个 Python 文件已通过语法检查。未发现自动上传、凭据收集或安装时执行远端代码的证据。未做全面渗透或所有输入组合测试。
- 项目版 run_in_blender.py 限定 ncu_tools.txt 的 45 个工具，禁用 .blend 自动执行、任意表达式、直接脚本路径及加载用户偏好。check_addon.py 仅允许静态构建检查，拒绝 --exercise。batch_process.py 保留报告和转换，拒绝外部脚本操作。上游示例中的这些调用在项目版不可用。
- 这些限制不构成沙箱。只处理可信数据，输出到独立目录，注意批处理写入和覆盖风险。不运行第三方插件，不自动安装外部服务。更新先重新审查，再核对 ai/sha256.json。
- 在 Blender 4.2.16 LTS 和 5.3.1 均加载 45 项帮助入口，实测环境报告、网格统计、立方体 GLB 导出和 12 三角形回读。未逐项验证所有模式，4.2 仅部分兼容。官方 Windows 便携包按[官方校验文件](https://download.blender.org/release/Blender5.3/blender-5.3.1.sha256)核对后解压。

## 技能入口

- [插件开发 · blender-addon-development](skills/blender-addon-development/SKILL.md)
- [动画 · blender-animation](skills/blender-animation/SKILL.md)
- [资产验收 · blender-asset-qa](skills/blender-asset-qa/SKILL.md)
- [镜头构图 · blender-camera-framing](skills/blender-camera-framing/SKILL.md)
- [角色绑定 · blender-character-rigging](skills/blender-character-rigging/SKILL.md)
- [服装 · blender-clothing](skills/blender-clothing/SKILL.md)
- [合成 · blender-compositing](skills/blender-compositing/SKILL.md)
- [核心调度 · blender-core](skills/blender-core/SKILL.md)
- [环境套件 · blender-environment-kits](skills/blender-environment-kits/SKILL.md)
- [导出管线 · blender-export-pipelines](skills/blender-export-pipelines/SKILL.md)
- [面部形态键 · blender-facial-shapekeys](skills/blender-facial-shapekeys/SKILL.md)
- [游戏优化 · blender-game-optimization](skills/blender-game-optimization/SKILL.md)
- [高斯点云 · blender-gaussian-splats](skills/blender-gaussian-splats/SKILL.md)
- [几何节点 · blender-geometry-nodes](skills/blender-geometry-nodes/SKILL.md)
- [毛发 · blender-hair-grooming](skills/blender-hair-grooming/SKILL.md)
- [硬表面建模 · blender-hardsurface-modeling](skills/blender-hardsurface-modeling/SKILL.md)
- [灯光与外观 · blender-lighting-lookdev](skills/blender-lighting-lookdev/SKILL.md)
- [PBR材质 · blender-pbr-materials](skills/blender-pbr-materials/SKILL.md)
- [批处理 · blender-pipeline-automation](skills/blender-pipeline-automation/SKILL.md)
- [渲染 · blender-rendering](skills/blender-rendering/SKILL.md)
- [重拓扑与UV · blender-retopology-uv](skills/blender-retopology-uv/SKILL.md)
- [场景设置 · blender-scene-setup](skills/blender-scene-setup/SKILL.md)
- [雕刻 · blender-sculpting](skills/blender-sculpting/SKILL.md)
- [模拟 · blender-simulation](skills/blender-simulation/SKILL.md)
- [风格化 · blender-stylized-npr](skills/blender-stylized-npr/SKILL.md)
- [纹理烘焙 · blender-texture-baking](skills/blender-texture-baking/SKILL.md)
- [剪辑 · blender-video-editing](skills/blender-video-editing/SKILL.md)
- [天气特效 · blender-weather-fx](skills/blender-weather-fx/SKILL.md)
