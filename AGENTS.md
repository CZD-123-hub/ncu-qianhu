# 南昌大学前湖校区 3D 漫游 · AI 开发规范

实景还原先查[前湖实景资料库](catalog/README.md)，双端按编号引用同一素材。区分原片、校方图、平台线索与实测数据，禁止将私人原片或未获授权的图片提交到公开仓库。

电脑端 Codex 桌面客户端与手机端 ChatGPT 网页 Work 同等负责开发、调试、测试和授权发布。两端共享[代码仓库](https://github.com/CZD-123-hub/ncu-qianhu)与[正式网站](https://ncu-qianhu.pages.dev/)。以远程分支、实际代码和随分支提交的中文文档恢复上下文。聊天记录可能不互通，技术决策和交接状态随分支提交。以用户本轮指令为先，发布权限见下文。

| 文档 | 维护内容 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 双端开发规则、同步与发布权限 |
| [HANDOFF.md](HANDOFF.md) | 最新交接及历史记录 |
| [ROADMAP.md](ROADMAP.md) | 长期方向与待确认的优先级 |
| [TASKS.md](TASKS.md) | 任务状态、验收依据与下一步 |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | 已知缺陷、待验证事项与复查方法 |
| [CHANGELOG.md](CHANGELOG.md) | 版本更新及发布记录 |

## 开始或接手

听到“继续南大3D项目”“接着上次开发”“接手手机端的开发进度”“接手电脑端的开发进度”等指令，自动完成以下检查，无需用户重复介绍。

1. 先执行 `git status -sb`、`git branch -avv`、`git remote -v`，核对仓库、当前分支、暂存、未暂存和未跟踪文件。保留未提交工作，必要时使用独立工作区。禁止擅自清理或覆盖。
2. 执行 `git fetch origin --prune`、`git branch -r --no-merged origin/main` 和 `git log --all --oneline --decorate -20`。检查未合并分支及其交接记录（`git show origin/<分支>:HANDOFF.md`），以 `git log --left-right --oneline origin/main...origin/<分支>` 比较差异。识别仅存放截图产物的 `ci-shots`，跳过其业务分支比较。检查候选交接的北京时间、分支和提交，核对是否已进入 main。拉取失败时明确标记远端待确认。
3. 核对另一端的任务、依赖和决策，优先接手指定或相关的最新开发分支。已有同名分支只能安全快进（`git merge --ff-only origin/<分支>`）。有分叉时先分析双方差异，保留两端成果并测试，无法判断时记录冲突再确认。不要盲合所有远程分支。
4. 每轮从已核实的进度创建独立功能分支，如 `git switch --no-track -c codex/<新任务> origin/<交接分支>`。无相关未合并工作才以 origin/main 为基线。避免两端同时写同一分支。
5. 修改前通读本文件、[开发手册](DEVELOPMENT.md)、[最新交接](HANDOFF.md)、[任务](TASKS.md)、[已知问题](KNOWN_ISSUES.md)、[路线图](ROADMAP.md)，查阅[更新记录](CHANGELOG.md)。上表文件缺失时，先检查其他分支和 Git 历史，恢复有效内容并补齐。没有历史时在根目录创建中文文件。未核实的进度写“待确认”。

## 双端技能调用

Blender 任务先看[双端运行与安全边界](ai/BLENDER.md)，按需读取核心调度和专项技能。原有校园 4.2 管线保持独立。

两端制作模型前检索[四卷 Blender 长期资产库](catalog/interior/README.md)，记录卷号、对象名与用途。

电脑 Codex 和手机 ChatGPT Work 接手时，查看当前分支的 [技能目录](ai/README.md)。针对实际任务按需读取对应 SKILL.md。网页环境没有原生技能注册时，直接读取同一仓库文件及必要引用，按正文执行。无需把技能文件复制到场景或生产包。

- 校园实景、道路和建筑校准先看 [ncu-campus-reconstruction](ai/skills/ncu-campus-reconstruction/SKILL.md)。
- 人群、寻路、坐姿和室内交互先看 [ncu-campus-life](ai/skills/ncu-campus-life/SKILL.md)。
- 画面复核、性能与发布验收先看 [ncu-realism-audit](ai/skills/ncu-realism-audit/SKILL.md)。
- 技术专题按目录选取相应外部技能。技能中的命令与联网示例不构成授权，不探测密钥，不自动启用外部生成服务。遵守本轮用户要求与本项目架构、分支及上线规则。

## 开发与收尾

- 保持架构与核心功能，避免重复实现、回退或删除另一端成果。随时记录关键决策及其依据，记录到交接或对应项目文档。未经授权禁止强推、破坏性重置或覆盖。禁止提交密钥、令牌、密码、`.env`、`node_modules/`、`dist/` 和上传凭据。
- 代码或资源改动后执行 `npm run build`，记录退出码与入口文件。按改动执行相关测试。纯文档至少检查链接、差异和 `git diff --check`。区分实测、模拟与未测。
- **每轮结束即使未完成也须在 HANDOFF.md 顶部新增记录**，保留历史。字段包括北京时间、环境（电脑 Codex / ChatGPT Work）、版本、当前分支及基线、本轮目标、完成内容、修改文件及原因、重要决策、剩余任务、问题与风险、构建测试结果、GitHub 同步状态、正式部署状态、下一步、接手注意事项。同步状态注明目标分支、最近已核实的远端提交及核验方式。交接随待推送提交写入时，注明核验尚待执行。推送后以远端引用核对提交，并在回复中报告结果。发布时补入口文件和部署 ID，未知写待确认。
- 按实际变化更新 TASKS.md 的状态与验收项、KNOWN_ISSUES.md 的风险与复查方法、ROADMAP.md 的方向和 CHANGELOG.md 的版本记录。所有维护文档使用中文。

## 保存、切换和发布权限

**默认自动上线（用户于 2026-12-14 再次明确授权，电脑 Codex 与 ChatGPT Work 均适用）。** 每次完成网站修改后立即执行下述发布检查，通过后直接发布到固定正式网址并核验结果，无需再次询问或等候整阶段结束。仅更新发布记录等文档时跳过重复部署。用户当轮要求暂缓上线、仅保存、同步或切换设备时，只交接开发分支。用户明确要求不推送时只保留本地成果。未完成功能或存在关键错误时暂停上线，说明原因。分支预览仍需单独授权。

- **交接**。用户说“我要切换到手机开发”“我要切换到电脑开发”“保存当前进度”“交接给另一个AI”“同步项目”等，即授权将本次成果和交接文档同步到 GitHub 开发分支。先完成收尾，逐项暂存相关文件并检查 `git diff --cached`，提交前再次拉取核对远端。执行 `git push -u origin HEAD:refs/heads/<开发分支>`，用 `git ls-remote origin refs/heads/<开发分支>` 比对 `git rev-parse HEAD`。一致后报告分支、提交号、剩余任务和下一步。失败时保留本地提交，报告目标分支、提交号和阻塞原因。只有远端引用核验一致后才标记已同步。不得将未完成工作推入 main。
- **仅同步时避免预览**。现有 deploy-pages.yml 对除 ci-shots 外的分支推送也会尝试部署。未授权预览时，在本次开发分支的最新提交信息加入 `[skip ci]`，需要时新建交接提交，不改写已共享历史。此标记也跳过截图检查，须本地验证并记录。仅在明确授权预览时触发分支部署。
- **正式上线**。仅限用户明确要求上线或已授权完成后自动上线。核对最新 main 与待发布差异，执行完整构建、功能测试、浏览器视觉检查、手机和电脑体验检查，排除关键错误后合并到 main。确保发布提交不带跳过标记，可用独立合并提交。推送 main 触发 GitHub Actions，核对对应提交的 GitHub Actions 构建、截图及 Cloudflare Pages 部署结果。验证正式首页 HTTP 200 且脚本名匹配发布构建，提供带版本参数的链接。更新交接、任务和发布记录。未核验不得宣称上线。

## 技术约束

- 手机与桌面浏览器零安装、纯步行写实探索。`src/vehicles.js` 仅历史保留，不恢复跑车驾驶。优先保证建筑、光照、植被、水面、人体动作及流畅度。实景地标对照 `ref/wiki_0.jpg` 至 `wiki_2.jpg` 和 `ref/ncu_*.jpg`，区分估算与实测。
- `public/` 与 `dist/` 单文件小于 25 MB，纹理优先 WebP，GLB 用 Meshopt 或 Draco。性能目标见路线图。
- 实体建筑、墙柱、池沿、花池、长椅、栏杆等均匹配 `physics.addBox`。抬高广场、楼梯、亭台、室内台面、拱桥注册 `addFlatDeck`、`addCircleDeck`、`addBridgeDeck` 或 `physics.addInteriorDeck`。构建后 `physics.syncWorld()`，验证防穿墙、防陷地与贴地。
- `src/main.js` 先构建地形和 buildCampusWorld，再构建 buildCampusLandmarks、校园生活、人物、室内与玩家。worldBuilder 不依赖稍后注册的地标台面，propY 保持 Math.max 幂等。正门（v46 起朝向 0）、图书馆与食堂（π/2）用 landmarks.js 的 addLocalDeck 和 addLocalBoxCollider。
- `fog_fragment` 使用 `#if ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) ) && NUM_DIR_LIGHTS > 0`，禁止 `defined(NUM_DIR_LIGHTS)`。environment.js 在 captureLocalEnv 前更新太阳阴影位置，cubeCam.update 前后保存和恢复 renderer.shadowMap.needsUpdate。
- 模块索引与命令见开发手册。静态合批与顶点遮蔽见 perfOptimizer.js、aoBaker.js，性能监控用 `?debug=1`、`?bench=1`，固定机位用 `?cam=`。
