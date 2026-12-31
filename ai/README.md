# 南大前湖双端 AI 技能

电脑 Codex 与手机 ChatGPT Work 使用同一提交的技能。项目源文件位于本目录，均不进入网站发布包。先读根目录 [AGENTS.md](../AGENTS.md)，再按任务加载所需入口。第三方正文保留原语言。

## 使用方法

- 电脑端已安装时可点名技能，例如「用 $ncu-campus-reconstruction 核对图书馆西墙和红道仰视比例」。同名技能与仓库不一致时先检查差异，以当前项目分支为准。
- 手机 Work 能读仓库时直接打开下表对应 SKILL.md，按其内容工作。相对引用从该技能目录解析，项目路径从仓库根目录解析。只有网页仓库访问权限也可以用这种方式。没有文件访问权限时说明限制，不声称自动加载。
- 有 Python 3.9+ 的新环境可在仓库根运行 `python3 ai/check_skills.py` 核验，支持本地技能目录时运行 `python3 ai/check_skills.py --install`。Windows 可用 python 或 py -3。默认目标是 CODEX_HOME 下的 skills，未设置时为 ~/.codex/skills。已有文件不同会停止，绝不自动覆盖。临时环境重建后可再次使用仓库版。
- 技能只提供开发方法。用户要求仅规划或审查时不改场景、不发布。不要因为示例调用外部服务、读取密钥、安装依赖或重建项目。以项目 package.json 与锁文件为准，Three.js 示例可能针对其他版本。网页手机界面和手机真机测试是两件事。

## 按任务选择

Blender 建模、材质、烘焙、动画和验收见 [28 项技能与安全说明](BLENDER.md)。

| 任务 | 首选入口 | 需要时补充 |
| --- | --- | --- |
| 照片、道路、地标比例 | [前湖实景还原](skills/ncu-campus-reconstruction/SKILL.md) | [写实画面与材质评估](skills/threejs-aaa-graphics-builder/SKILL.md) |
| 人流、作息、座位、上下楼 | [前湖人物行为](skills/ncu-campus-life/SKILL.md) | [寻路和行为决策](skills/game-ai/SKILL.md)、[骨骼动画](skills/threejs-animation/SKILL.md) |
| 视觉与功能验收 | [前湖真实感验收](skills/ncu-realism-audit/SKILL.md) | [性能诊断](skills/optimize-threejs-games/SKILL.md) |
| 世界分块、树木复用、阴影跟随 | [开放世界加载](skills/threejs-open-world-streaming/SKILL.md) | [性能测量](skills/threejs-performance/SKILL.md) |
| 相机、资源加载、物理和运行循环 | [OpenAI WebGL 开发](skills/three-webgl-game/SKILL.md) | [基础](skills/threejs-fundamentals/SKILL.md)、[交互](skills/threejs-interaction/SKILL.md)、[加载器](skills/threejs-loaders/SKILL.md) |
| 几何与资产 | [几何](skills/threejs-geometry/SKILL.md)、[资产处理](skills/threejs-asset-pipeline/SKILL.md) | [纹理](skills/threejs-textures/SKILL.md)、[材质](skills/threejs-materials/SKILL.md) |
| 光照及着色 | [光照](skills/threejs-lighting/SKILL.md)、[着色器](skills/threejs-shaders/SKILL.md) | [后处理](skills/threejs-postprocessing/SKILL.md) |
| 仅限明确的 React Three Fiber 任务 | [React Three Fiber](skills/threejs-react-three-fiber/SKILL.md) | 当前项目以原生 Three.js 为主，不主动迁移 |

## 来源与审查

[sources.json](sources.json) 固定六个上游仓库的提交、子目录及 18 个入口。另有三个项目技能。[sha256.json](sha256.json) 覆盖所有分发文件，文本统一 LF 校验。上游原始文件与 Git blob 逐一核对，再制作下列项目适配。检查覆盖文件类型、外部请求、凭据、命令、执行脚本及跨技能引用，不代表全面安全审计。

1. majidmanzarpour/threejs-game-skills 仅选画质技能。移除凭据探测、默认外部生成及委派要求，评分改用项目截图。可选特效工具不在本包。
2. Skyrant/gamedev-agent-skills 仅选 game-ai，保留 Apache-2.0 和 NOTICE。
3. nicksonthc/ghibli-threejs 仅选流式加载。三份 JavaScript 为示例，已检查语法，不作为业务代码执行。河谷模型参数不适合直接套用前湖地形。
4. MengTo/Skills 仅选性能优化，先固定可重复的测试条件。
5. CloudAI-X/threejs-skills 收录完整 13 项。涉及 npx 或 CDN 的示例只作参考，不在安装时执行。
6. OpenAI game-studio 仅选 three-webgl-game，依据插件清单的 MIT 声明保留许可，附八份参考材料，修正相对路径。可选同级技能改为固定提交链接。

7. EL4CTEO/blender-skills 共 28 项，限制外部代码执行，详见 [Blender 审查记录](BLENDER.md)。

除 game-ai 外均为 MIT。保留各自许可。升级时重新审查对应提交与本地差异，确认后更新清单与摘要，重新做格式、引用和案例检查。不要用重写摘要来消除未经调查的校验失败。
