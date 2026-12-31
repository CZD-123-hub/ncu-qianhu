# v332 全校建筑广场硬化铺装与直连路网补全 · 2026-12-31 22:02 北京时间

Antigravity，分支 `codex/v332-plazas-roads` 基于 `origin/main@988eb7fd7`（v331），未动主工作区未提交文件。新增 `campusAccessPaths`（40 条对齐 `world.json` 实有道路的直连引道与支路），扩建 `courtAprons` 为 22 处带路缘花岗岩大广场，在 `worldBuilder.js` 新增 1 DC 全校合批 `_buildBuildingApronsAndSpurs`（散水 + 最近路网 4.8m 干地引道），并在 `terrain.js` 严格屏蔽 `flatDecks`/`street` 草丛穿透。已通过 `verify-wings`、`npm run build`、同机位实景对比验收并推送 `origin/main` 触发部署。

# v331 五大北院核心地标 1:1 实拍重建 · 2026-12-31 21:45 北京时间

Antigravity，分支 `codex/v331-landmarks` 基于 `origin/main@3af372ab9`（v330），未触动主工作区 `src/player.js` 未提交试验。逐张比对 `.ci-shots/ncu_reference_pack/` 实拍图与 v330 渲染，通过 `tools/blender/build_wings.py` 重建 10 栋建筑（20 个 Meshopt 双档 GLB）：`office-atrium/north/south/edu`、`pool-drum/hall`、`zhihua-s/n`、`arts`、`concert`，同步更新 `src/corePlan.js`、`src/coreModels.js`、`src/modelLoader.js`（`?v=331`）与 `tools/verify-wings.mjs`。`verify-wings`、`npm run build` 与 `ci-screenshots`（5 处同机位 0 报错）均通过，并生成 5 组「实拍 vs 旧版 v330 vs 新版 v331」三栏对比图。已合并推送 `origin/main` 触发 Cloudflare Pages 部署。

# v330 发布核验 · 2026-12-31 20:15 北京时间

电脑 Codex，codex/v330-release-notes 基于 main@f7515607e，仅更新交接、任务及发布记录。git ls-remote 核实 codex/v330-axis@82fc5c0d3 与 main@f7515607e。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52962743862)，Pages 58c554ec，正式首页和 index-B9Pt_fDx.js 均 HTTP 200，脚本 SHA256 与本地一致。文档提交待核。下一步检查手机真机与湖岸高差。主工作区保留旧版未提交手臂试验，勿覆盖或叠加。

# v323–v330 中轴实景 · 2026-12-31 20:14 北京时间

电脑 Codex，codex/v330-axis 基于 git fetch 核实的 origin/main@7c90b5318。目标为正门、校训墙、图书馆中轴实景与步行。tools/axis-reference.py 复核正射边缘与无人机西立面，tools/blender 下图书馆、岗亭源与四份 GLB 更新双精度模型。src/libraryFacade、corePlan 修正塔楼与西楼模型优先级，landmarks、foliage、axisGarden、axisSurvey 调整绿化和铺装，config、main、walkGuide 新增 axis_walk。street-audit、axis-photos、axis-route 与立面测试复拍并检查碰撞。构建退出 0，入口 index-B9Pt_fDx.js，过街、立面、步态、v159 检查通过。浏览器自动引导走约 646 米至自动门前，未覆盖穿门、手机真机与长测。旧五层楼保留供回退。GitHub 开发分支与 main、部署待核。下一步复核水岸与西楼南段，勿覆盖主工作区人物试验，禁止公开原片及对照图。

# v322 发布核验 · 2026-12-31 19:48 北京时间

电脑 Codex，codex/v322-release-notes 基于 main@9e808e073，仅更新交接、任务及发布记录。git ls-remote 核实 codex/v322-avatar@09c82bdc2 与 main@9e808e073。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52958931577)，Pages efd70625，正式首页和 index-D0kRLA8r.js 均 HTTP 200，脚本 SHA256 与本地一致。文档提交待核。下一步检查手机真机与雨天交互。主工作区保留旧版未提交手臂试验，勿覆盖或叠加。

# v322 主角造型与动作 · 2026-12-31 19:46 北京时间

电脑 Codex，codex/v322-avatar 基于 git fetch 核实的 origin/main@04086266f。目标是只改造可操控角色。src/playerStyle.js 与 characterAppearance.js 为主角单独制作面部、镜框、拼色南大卫衣与裤型；player.js 与 motion.js 调整转向、冲刺前倾和各状态手臂、指节。tools/verify-gait.mjs 增加七状态手腕轨迹及裤脚回绕测试。沿用现有骨架与动作，未更换 NPC 资源。npm run build 退出 0，index-D0kRLA8r.js。步态、斜坡、雨具与通行回归通过，桌面和模拟手机检查第三人称。GitHub 开发分支与 main、正式部署待核。真机、持伞连续跳跃和多人极端贴身待复核。主工作区 player.js 有未提交的旧手臂试验，保留原样，不叠加两种修正，接手从远端 main 建独立工作区。

# v321 发布核验 · 2026-12-31 19:33 北京时间

电脑 Codex，codex/v321-release-notes 基于 main@7070e0ad8，仅补交接、任务、发布记录。git ls-remote 核实 codex/v321-grass@5f441b39e 和 main@7070e0ad8。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52956929316)，Pages 7543b951，正式首页和 index-eJeD4uqi.js 均 HTTP 200，脚本 SHA256 与本地一致。正门中档步行复测 17.7 和 23.4 FPS，波动原因未确认。文档提交待核。下步复核真机和传送时草地过渡，保留人物工作区改动。

# v321 草地连续显示 · 2026-12-31 19:30 北京时间

电脑 Codex，codex/v321-grass 基于 git fetch 核实的 origin/main@2a4acbba6。目标为路旁草坪连续显示。src/meadow.js 将三档草层独立预取、固定落点，按草根距离渐变，慢帧只缩短生成时间预算。src/terrain.js 用整块最近边裁剪基础草丛，延长地表细节过渡。tools/verify-meadow.mjs 检查跨格、折返、慢帧和容量。npm run build 退出 0，index-eJeD4uqi.js，verify-meadow、verify-shore、verify-v300 通过。Chrome 核显 1440×810 中档与 390×844 省电模拟视口检查校门、道路和湖岸。短测步行 FPS 湖边 45.5→46.3，道路 20.8→20.7，正门 19.8→14.4，首站掉帧原因待复测，不能推断整体性能改善。开发分支、main 推送和正式部署待核。后续复测真机、长距离奔跑与传送，保留主工作区人物改动。

# v320 院楼与道路发布核验 · 2026-12-31 18:51 北京时间

电脑 Codex，codex/v320-release-notes 基于 main@d41243768。仅补交接、任务和发布记录。ls-remote 核实 codex/v320-campus@45a3aa173 和 main@d41243768。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52951099802)，Pages 1f8aa510，正式首页和 index-DVR0cmkv.js 均 HTTP 200，Chrome 桌面和模拟手机五机位与连续通行通过，脚本和十个模型哈希与本地构建一致。文档提交待核。后续补单栋实拍、核对食品学院前湖独立教学点、道路实测线位和真机帧率，保留人物修改。

# v320 院楼辨址与主教接路 · 2026-12-31 18:49 北京时间

电脑 Codex，codex/v320-campus，基线 fetch 核对 origin/main@92b3cb851。目标为三院辨址及主教接路。核对依据和推定见 CAMPUS_REFERENCE。build_wings.py 与十个 GLB 分别重建材料学院东门、理生长廊和三处校外光伏楼，coreModels、modelLoader、config 同步碰撞、标牌、机位及缓存。districtPaths、districtLinks、worldBuilder、cartography 打通主教两端和材料院内支路。ci-screenshots、verify-wings 增加实走与碰撞回归。npm run build 退出 0，index-DVR0cmkv.js。v300、v301、verify-wings 及地图与岸线抽样通过。桌面及模拟手机中档各五图通过，西线 126.7 米、东线 219.3 米及材料门洞 66 米实走通过，随后仅补地图数据并重新构建、验证三档地图。功能分支、main 和正式站待核。后续先核实食品学院是否有前湖独立楼及主教道路准确轴线，真机性能待测。主工作区人物改动未动，校外模型文件名仍为兼容旧资源的历史编号。

# v319 主教发布核验 · 2026-12-31 18:37 北京时间

电脑 Codex，codex/v319-release-notes 基于 main@662c34d88。仅补交接、任务和发布记录。ls-remote 核实 codex/v319-huiyuan@8fbd585a0 和 main@662c34d88。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52949268233)，Pages cc3a7e8b，正式首页和 index-uNVirwAI.js 均 HTTP 200，Chrome 桌面和模拟手机主教截图通过，脚本和主教楼模型哈希与本地构建一致。文档提交待核。后续补单栋实拍、核对门前道路两端、东区楼名和真机帧率，保留人物修改。

# v319 主教门前实景 · 2026-12-31 18:36 北京时间

电脑 Codex，codex/v319-huiyuan，基线 origin/main@ac36b918（fetch、ls-remote 核实）。继承 v314–318 组团与 PBR 更新，未动主工作区人物改动。目标为按 T17、T2-G19 校准主教入口。build_wisdom_eye.py 与 wisdom_eye.glb 外移折返梯并补退入外廊，landmarks.js 以带隔栏车道替换门前双池，重做柱廊和碰撞，config.js、ci-screenshots.mjs 补机位。modelLoader.js 刷新缓存、省电及节流预览半径限 480 米，中高档不变。v313b 后台三项成功。npm run build 退出 0，index-uNVirwAI.js，verify-wings、v300、v301 通过。Chrome 中档桌面、模拟手机各三图，低档模拟手机实走中心通道 21.8 米，隔栏和门柱阻挡有效。GitHub 功能分支、main 核验和 Pages 部署待执行。未验证真机、外梯登楼、道路两端和东区楼名。接手按 CAMPUS_REFERENCE 补实景，勿将东区共模视为已核实。

# v313b 发布核验 · 2026-12-31 12:44 北京时间

电脑 Codex，codex/v313-release-notes 基于 main@3e9efd54。仅补交接、任务和发布记录。ls-remote 核实 codex/v313-textures@fcb70114 和 main@3e9efd54。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52903264848)，Pages 04f30b2e，正式首页和 index-DKX1pwZo.js 均 HTTP 200，Chrome 桌面和模拟手机主教截图通过，脚本和八个模型哈希与本地构建一致。文档提交待核。后续补单栋实拍、复查材料楼位置和真机帧率，保留人物修改。

# v313b 主教贴图 · 2026-12-31 12:41 北京时间

电脑 Codex，codex/v313-textures 基于 origin/main@21c699c1。上一版 codex/v313-faculty@0d1014be 与 main 经 ls-remote 核实，[部署 52902884998](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52902884998) 成功，Pages 9c831087，正式站 index-CH7XhzC4.js 返回 200。此轮仅将 wisdom_eye.glb 中八张 PNG 换回解码像素一致的 v312 WebP，modelLoader.js 仅更新该文件缓存键。模型 3237420 → 669836 字节，41 组几何数据一致。npm run build 退出 0，index-DKX1pwZo.js。双端浏览器检查见发布记录。分支、main 和新部署待核。再次导出时注意复用同名 WebP。后续接上条未核楼位、道路与真机性能，保留主工作区人物修改。

# v313 学院楼与门前道路 · 2026-12-31 12:37 北京时间

电脑 Codex，codex/v313-faculty 基于 fetch 核实的 origin/main@94e0cb74。目标为逐栋还原学院入口与楼下通行。Blender 的 build_core、build_wings、build_wisdom_eye 与八个 GLB 重做信工、理生、材料和慧源楼局部结构。coreModels、landmarks 同步碰撞、标牌与主教门前车道，districtPaths、districtLinks 共用接路和植被退让数据，config、modelLoader 补机位与缓存版本。核对依据见 CAMPUS_REFERENCE。npm run build 退出 0，index-CH7XhzC4.js。verify-wings、verify-v300、verify-v301 通过，Chrome 中档桌面和模拟手机截图通过。推送开发分支、合并 main 与 Pages 均待核。接手先复核材料楼坐标和食品楼身份，补背面和支路测绘，真机帧率待测。主工作区人物改动及备份未纳入。

# v312 教学区分楼建模 · 2026-12-31 12:22 北京时间

电脑 Codex，codex/v312-release-notes 基于 main@c463c02c。仅补交接、任务和发布记录。ls-remote 核实 codex/v312-teaching@8bbd10d4 和 main@c463c02c。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52900580463)，Pages 4c843ae0，正式首页和 index-Bi5TPzon.js 均 HTTP 200，脚本和六个模型哈希与本地构建一致。文档提交待核。后续补单栋实拍、复查北翼连接和真机帧率，保留人物修改。

# v312 教学区分楼建模 · 2026-12-31 12:17 北京时间

电脑 Codex，codex/v312-teaching 基于 git fetch 核实的 origin/main@0b22c435。目标是拆分教学楼重复外观。tools/blender/build_teaching_courts.py 分别建长楼、外廊、北翼，更新 public/models 六个 GLB。build_core.py 与 pack-core.mjs 跳过专用楼，复建见 CORE.md。src/config.js、teachingPlan.js、modelLoader.js 调整机位称呼、树列和缓存，coreModels.js 分离外廊柱墙碰撞，landmarks.js 恢复慧源楼雨廊与门柱。catalog/teaching.csv 和 CAMPUS_REFERENCE.md 记录 129 条轮廓与参考边界。tools/ci-screenshots.mjs 增加专项机位，verify-v301、verify-wings 验证档位、走廊和阻挡。npm run build 退出 0，入口 index-Bi5TPzon.js。中档桌面 8 景、竖屏模拟 4 景。消除精模门楣重复楼名后复测慧源楼入口。开发分支、main 及正式站部署 ID 待核。继续按正射轮廓匹配地面照片，缺少 T033、T042 正面和 T087 精确梯位，勿作实测。保留主目录角色改动。

# v311 校园环境 · 2026-12-31 12:00 北京时间

电脑 Codex，codex/v311-release-notes 基于 main@57cc0807。仅补交接、任务和发布记录。ls-remote 核实 codex/v311-campus@055dd600 和 main@57cc0807。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52897841866)，Pages c4dea223，正式首页和 index-XiUYqezG.js 均 HTTP 200，脚本哈希与本地构建一致。文档提交待核。后续查实体手机帧耗与树形切换，保留人物修改。

# v311 校园环境 · 2026-12-31 11:59 北京时间

电脑 Codex，codex/v311-campus 基于 git fetch 核实的 origin/main@26d11df9。优化全校共用环境。src/environment.js 用单通道周期噪声替代两张模糊云图，按太阳方向给云缘受光。src/foliage.js 按枝条调整冠形并补树下接触阴影，src/photoRealShader.js 降低干石反光。tools/verify-facade-finish.mjs 修复 v310 已有的旧枝团计数断言，补冠形测试。npm run build 退出 0，入口 index-XiUYqezG.js。光照、地面、立面、湖岸检查通过，Chrome 中档桌面与手机模拟各 14 景，补拍晴天正门和红道。开发分支、main 和 Pages ID 待核。下一步实测手机帧耗、沿街复查树冠与路灯重叠。保留主工作区人物改动。

# v310 默认中档 · 2026-12-31 11:50 北京时间

电脑 Codex，codex/v310-release-notes 基于 main@7c35d6ec。仅补交接、任务和发布记录。ls-remote 已核实 codex/v310-medium@b149092e 和 main@7c35d6ec。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52896635694)，Pages 2463be6e，正式首页和 index-Cp4c-BBM.js 均 HTTP 200，脚本哈希与验收构建一致。文档提交待核。后续复测低端手机持续帧率，保留本地主目录人物修改。

# v310 默认中档 · 2026-12-31 11:49 北京时间

电脑 Codex，codex/v310-medium 基于 git fetch 核对的 origin/main@7e839495。src/config.js 移除移动端硬件猜测，src/main.js 默认均衡，取消核显强制省电。保留显式档位、兼容启动与 WebGL 失败回退。npm run build 退出 0，入口 index-Cp4c-BBM.js。Chrome 桌面和竖屏模拟不指定画质启动，检查均衡、切省电再切回和正门、湖岸画面。GitHub 分支与 main 推送及 Pages 部署 ID 待核。后续在低内存手机实测发热和帧率，保留主目录人物改动。

# v309 图书馆 · 2026-12-31 11:44 北京时间

电脑 Codex，codex/v309-release-notes 基于 main@684e6836。仅补交接、任务和发布记录。ls-remote 已核实 codex/v309-library@db548b05 和 main@684e6836。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52895881384)，Pages f1749a18，正式首页和 index-fKgUucP8.js 均 HTTP 200，脚本哈希与验收构建一致。文档提交待核。后续查 CI 截图、实体手机持续帧率和窗距。回退可在新分支 revert -m 1 684e6836。保留本地主目录人物修改。

# v309 图书馆 · 2026-12-31 11:40 北京时间

电脑 Codex，codex/v309-library 基于 origin/main@a9a2202d，git fetch 核实。目标为恢复临水视线与裙楼进深。tools/blender/build_library.py 重建两端开间和屋面，替换 public/models/library 两档 GLB。src/landmarks.js、modelLoader.js 复用昼夜图集、法线与粗糙度并刷新缓存，lakeFacade.js 调整分层玻璃，foliage.js 调整湖岸树群。Blender 4.2 烘焙，mesh_stats、verify-v258、verify-v303 通过。npm run build 退出 0，入口 index-fKgUucP8.js，Chrome 桌面高画质、竖屏省电模拟各 11 景。开发分支和 main 推送、Pages 部署 ID 待核。下一步现场核实窗距、真机长测。主工作区人物改动独立保留，未纳入。回退基线 a9a2202d。

# v308 开发工具 · 2026-12-31 11:18 北京时间

电脑 Codex，codex/blender-skills-dual，基线 origin/main@3aa71a19。目标为双端 Blender 工具接入。ai/skills 新增 28 项，ai/check_skills.py、来源和摘要同步，AGENTS 与 ai/README 引导至 [验收与限制](ai/BLENDER.md)。桌面新增独立 5.3.1，保留 4.2。两版本帮助加载及立方体 GLB 往返通过。共 49 入口，250 文件。未修改业务代码，跳过网站构建和部署，仍为 v308 / 569d7914。ls-remote 确认开发分支 cf714824，GitHub 干净检出与临时用户目录安装 28 项、枚举 45 工具、GLB 回读、批处理报告和重复安装通过。同步 main 的记录提交待核。真实手机 Work 会话和未覆盖的工具模式待确认。

# v308 发布核验 · 2026-12-30 22:41 北京时间

电脑 Codex，codex/v308-release-notes 基于 main@fb34c671。ls-remote 已核实 codex/v308-faculties@52b0aca7 和 main@fb34c671。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52772218482)，Pages 569d7914，正式首页和 index-C7C5V1MB.js 均 HTTP 200，哈希与验收构建一致。仅补交接、任务和发布记录，文档提交待核。后续查看[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52772218618)和[双端](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52772218580)，核查实体手机、院楼归属及前庭连接。回退可在新分支 revert -m 1 fb34c671。保留本地人物修改。

# v308 第二批院楼 · 2026-12-30 22:39 北京时间

电脑 Codex，codex/v308-faculties，git fetch 核对 main@868d272a。第二批九个轮廓，包括建工塔冠及架空桥、机电两翼、理生塔楼和折梯、基础实验楼顶架、圆厅及两翼。回修艺术楼弧顶及标识、泳馆宽窗。两批共 18 个轮廓，精细 3,213,892 字节 / 117,736 三角形，轻量 1,136,176 字节 / 34,960 三角形。build_wings、build_core 和 manifest 分批生成双档，corePlan、coreModels 注册分翼碰撞与台面，ci-screenshots、verify-wings 增加复查。npm run build 退出 0，index-C7C5V1MB.js。verify-wings 解码、平地碰撞和台阶上下行通过。Chrome 高档 20 机位、触控省电 11 机位，圆厅减面后复测 3 景，均无页面和请求错误。材料楼、环境楼双翼与圆厅按院落形态推定，原覆盖表另标 1261,-764 为材料楼，未改其名称或覆盖原楼。实验楼位置、斜交翼分界、层高和题字仍需现场核实。仅外观，折梯未开放。部分窗格重复、前庭铺地未连路，机电正面易受邻栋遮挡。手机模拟不代表真机帧率。功能分支及 main 推送和 Pages 待核验。下一批核人文外经与宿舍组团，勿覆盖本机人物修改。v307 后台截图和双端测试此前仍在运行。

# v307 发布核验 · 2026-12-30 22:32 北京时间

电脑 Codex，codex/v307-release-notes 基于 main@065a566d。ls-remote 已核实 codex/v307-buildings@c85be96b 和 main@065a566d。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52770637403)，Pages 16d087cd，正式首页和 index-BDwE9Cj9.js 均 HTTP 200，哈希与验收构建一致。仅补交接、任务和发布记录，文档提交待核。后续查看[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52770637396)和[双端](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52770637476)，核查实体手机及艺术楼侧面树冠遮挡。回退可在新分支 revert -m 1 065a566d。保留本地人物修改。

# v307 第一批建筑 · 2026-12-30 22:30 北京时间

电脑 Codex，codex/v307-buildings 基于 origin/main@bec838dd。第一批补齐地标外观。办公楼中庭与南北翼、游泳馆双厅、智华双座连桥、艺术楼及音乐厅入口共九个描图轮廓。精细 1,271,176 字节 / 44,980 三角形，轻量 491,844 字节 / 14,656 三角形。build_wings.py 复用 build_core 导出、core-plan 定位、manifest 注册及 coreModels 碰撞、铺地和按需加载。worldBuilder 去重旧连桥和泳馆 OSM 外轮廓。ci-screenshots 与 verify-wings 复查。npm run build 退出 0，入口 index-BDwE9Cj9.js。verify-wings 解码及双档包围盒通过。Chrome 桌面高档 20 景、390×844 省电档 9 景无页面或请求错误。艺术楼及音乐厅按项目 -130,-152 分区暂配，原描图记为图书馆南翼。智华塔端方位、层高、泳馆柱距、玻璃及背面为估算。入口仅外观，未开放室内。手机仅触控模拟，实机帧率待测。同步目标功能分支及 main，远端发布与 Pages ID 待核。后续第二批先核实斜交轮廓，保留主工作区人物改动，禁止提交私人资料。

# v306 发布核验 · 2026-12-30 21:58 北京时间

电脑 Codex，codex/v306-release-notes 基于 main@03e8c770。ls-remote 已核实 codex/v306-map@cfeaf1ff 和 main@03e8c770。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52764669188)，Pages ef19f610，正式首页和 index-CzzGCvSy.js 均 HTTP 200，哈希与验收构建一致。仅补交接、任务和发布记录，文档提交待核。后续查看[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52764669249)和[双端](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52764669062)，核查实体手机手势和低档细节。回退可在新分支 revert -m 1 03e8c770。保留本地人物修改。

# v306 地图连续缩放 · 2026-12-30 21:56 北京时间

电脑 Codex，codex/v306-map，基线 origin/main@07638529。修复大地图先显示导览再切换航拍及放大突跳。terrain、main、ui 传入场景已解码底图，atlas 共享图片、保留视口并对按钮和滚轮插值，style 提供短入场过渡并尊重减少动态效果。v305 桌面省电档实测先画4次导览再切航拍。npm run build 退出0，index-CzzGCvSy.js。远端及部署待核验。真机流畅性待查，低档使用较低分辨率，底图失败时保持导览。不要夹带原工作区人物修改。下一步复查高倍清晰度与双指手势。

# v305 发布核验 · 2026-12-30 21:15 北京时间

电脑 Codex，codex/v305-release-notes 基于 main@8cbdd06b。git ls-remote 核实 codex/v305-links@fb529898 和 main@8cbdd06b。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52757458261)，Pages a801c77b，首页和 index-CvqVYXgy.js 均 HTTP 200，SHA-256 与隔离构建一致。补交接、任务和发布记录，文档提交待核。详见下条开发记录。下一步复查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52757458293)和[双端](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52757458265)，记录时仍运行中。手机为模拟，门廊尺寸为估算。保留本地人物修改，回退可另建分支 revert -m 1 8cbdd06b。

# v305 门区与南院步行连接 · 2026-12-30 19:30 北京时间

电脑 Codex，codex/v305-links，基线 origin/main@0229917a。目标是恢复五号门经嘉言路至南院湖心岛的步行连接。campusAxis 仅在保留段同时存在时去重公权路和霁光路。main、worldBuilder、districtLinks 将整栋门楼换为独立门柱、门盖和过街线，桥头、步桥、岛上及北区广场按历史图定位。landmarks 保留原坐墙，pavement、districtPaths、cartography 共用铺装和地图路点，config 增加 jiayan、medical_bridge、north_court。check-realism 和 verify-links 检查去重、桥栏、双向碰撞。

v304 实机正反向分别撞门楼及水岸。第一版过街单步最大高差0.817米并有行道树，已调齐车道、压低路缘、树木避让并按地形网格抬起门前路。npm run build 退出0，index-CvqVYXgy.js，verify-links、verify-ground-contact、verify-sports 通过。验收记录见 TASKS。19:33 北京时间复核，最终版桌面九机位、手机模拟六机位及约613米物理往返通过，最大单步高差约0.18米。九组对比见原工作区 .ci-shots/v305-compare.html。远端最后核验 origin/main@0229917a。自动审批额度耗尽，提交和推送命令未执行，未上线。21:13 恢复发布，远端 main 仍为 0229917a，构建哈希一致，推送与正式站待核。原工作区人物修改不在本次变更内。

下一步核南院二号门门面、沿街建筑和文法楼入口。实景定位限历史底图，禁把模拟长度当作实测。真机性能待测，不上传私人图像。

# v304 发布核验 · 2026-12-30 19:14 北京时间

电脑 Codex · codex/v304-release-notes 基于 main@05846fa0，仅补交接、任务和更新记录。git ls-remote 已核 codex/v304-sports@9d7aa324、main@05846fa0。[正式部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52738086707)，Cloudflare Pages a068280f。正式首页和 index-GLLzp113.js 均 HTTP 200，脚本 SHA-256 与本地构建一致。文档推送待核。v303 截图通过，双端回归 gate-light 默认状态假设已修，本机高档 noAO 复测通过。v304 [截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52738087033)及[双端](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52738086735)仍在后台。下一步核实结果、场边路网、广场和临水风险。保留人物本地文件。回退可在新分支 revert -m 1 05846fa0。

# v304 运动场与球场 · 2026-12-30 19:11 北京时间

电脑 Codex，codex/v304-sports 基于 origin/main@6d83942c，git fetch 及 rev-parse 已核。目标为补齐底图有而实机缺失的体育区。src/outdoorCourts.js 生成八个组团、网架与碰撞，main、worldBuilder 预整平和接入，athletics、landmarks 复用白帆弧线，config 增加 west_track、north_track、medical_track。tools/verify-sports.mjs 验证场地，verify-gate-light 修复 v303 后台 AO 初始值假设。原工作区未提交人物文件保持原状。

npm run build 退出 0，index-GLLzp113.js。verify-ground-contact、verify-sports 通过，Chrome 1100×720 高档12机位、390×844 低档触控模拟5机位。东北和南院两档均有跑道，西区桌面已核。南院高档96次绘制、279406三角形，低档55次、98469三角形，视口不同，不作帧率对比。新版本远端分支与 main、正式部署待核。回退以发布合并提交为准。

参考和推断见 CAMPUS_REFERENCE。西南近水网球场暂缓。真机性能、场边通道、围网、夜间照明待查，勿按生成数认定实地数量。下一步核北区和医学部广场及道路。不要提交原片或本地对照图。

# v303 正式发布核验 · 2026-12-30 16:41 北京时间

电脑 Codex，codex/v303-release-notes 基于 main@2ec53d4a。目标为核实发布并交接，改动仅 HANDOFF、TASKS、CHANGELOG，跳过重复部署。ls-remote 已核实 codex/v303-library-lake@5948bdc3 和 main@2ec53d4a。[发布成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52713716331)，Cloudflare Pages 部署 56f14d06。正式首页返回 HTTP 200，index-Daf3bxqr.js、library.glb?v=303、library.lod.glb?v=303 的 SHA-256 与隔离构建一致。[开始步行](https://ncu-qianhu.pages.dev/?release=Daf3bxqr&v=303&cam=library_walk&view=first&time=9&weather=clear&quality=low)。本机对比报告 62 张图片全部解码通过。文档同步待推送核验。

下一步查看[双端](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52713716317)和[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52713716400)后台结果，记录时仍运行中。首进长帧和桌面高档慢帧仍在，先复查实机再推广。勿夹带本地人物改动。若需回退，从最新 main 建分支执行 git revert -m 1 2ec53d4a，保留交接历史。

# v303 图书馆与湖岸 · 2026-12-30 16:38 北京时间

电脑 Codex，codex/v303-library-lake 基于 origin/main@2c909bdc。fetch、ls-remote 已核实。v302 截图与双端回归均成功。目标是验证湖岸多角度真实性与可步行性。Blender 外壳和两档 GLB 重做架空层，libraryFacade、landmarks、glassLight、modelLoader 更新幕墙、裙楼与缓存。lakeGrove、lakeEdge、foliage、bankPlanting、meadow、terrain、shoreDetails、water 负责枝形、遮蔽、步道和分段岸石。config、main、walkGuide 增加 ?cam=library_walk 专用往返导航。street-audit、library-route、library-review、verify-v303 支持固定机位、往返及计时。依据和决策见 [复核](V303_REVIEW.md)、[对比](docs/v303-comparison.jpg) 和 CAMPUS_REFERENCE。

独立工作区 npm run build 退出 0，index-Daf3bxqr.js。普通机位测量在 index-BQ2gN3gI.js 上完成，最终增加了 doorViews 仅桌面示范路线的三阶段预编译。v301、v302、v303、shore、library-facade、ground-contact 通过。本机 Chrome Iris Xe 1440×810，省电六点平均 67.2、高档正面 26.3、隔湖 35.4、完整后处理 16.6 FPS。手机仅 390×844 触控模拟。第一人称 334.7 米经门厅折返，首次广场进馆最长帧 3.94 秒、换区 1.39 秒，复访最长帧 68 毫秒，首进和高档慢帧仍待解决。灯窗、季节、接触和空间参数不按单张照片任意拉伸。下一步补摄入口和走廊，检查真机与室内冷启动。私人照片报告留本机 .ci-shots/library-v303.html。不要提交另一路的 player.js、人物备份、手臂脚本或 pyc。GitHub 开发分支与正式 main 推送待核验，部署 ID 待确认。

# v302 正式发布核验 · 2026-12-30 12:10 北京时间

电脑 Codex，codex/v302-release-notes 基于 main@392fa3ef。ls-remote 核实 codex/v302-eye-level@a1838cfa 和 main@392fa3ef。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52676671423)，Cloudflare Pages 2edcbd5e。[正式站](https://ncu-qianhu.pages.dev/?release=BNvAdTWi&v=302&cam=library_shore_photo&time=15&weather=clear&quality=low) HTTP 200，index-BNvAdTWi.js 及 camphor_cluster_diff.webp 的 SHA-256 与退出码 0 的本地构建一致。桌面和模拟手机快测见下。仅修改 HANDOFF、TASKS、CHANGELOG 记录核验，推送待核实，跳过重复部署。下一步看[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52676671371)和[双端回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52676671399)，核验时均运行中。关注省电档回退和真机负载。需要回退时从最新 main 另建分支执行 git revert -m 1 392fa3ef 并保留后续交接历史。

# v302 湖岸与第一人称高画质 · 2026-12-30 12:09 北京时间

电脑 Codex，codex/v302-eye-level 基于 fetch 核实 origin/main@770ca7e6。目标是实景复核和可复现的画质、性能对照。src/lakeEdge、shoreDetails、bankPlanting、foliage 依据湖岸实照和水域数据分层布置、校色并注册树干碰撞。environment 降低远山反差，main 调整核显高档，post=1 恢复完整后处理。tools/street-audit、compare-street、verify-distance、verify-v302 和稳定性工作流补第一人称、树距及岸坡测试。详见[报告与两张对照图](V302_REVIEW.md)。

npm run build 退出 0，index-BNvAdTWi.js。v302、shore、distance、v301、v300、ground-contact、axis、v286 验证通过。实机七点高档 11.8 → 27.2 FPS，六点省电 52.6 → 46.1。完整后处理湖边 14.7 → 12.7。模拟手机三点通过。真实手机未测。性能提升包含特效取舍，下一步查湖岸过绘和馆前慢帧，复测曲线路缘与塔楼比例。已有 pyc 未动。GitHub 与 Pages 待核验，上次正式版本 v301 b9737813。

# v301 最终发布核验 · 2026-12-30 11:35 北京时间

电脑 Codex，codex/v301-release-notes 基于 main@9592e329。目标是核实旧缓存修复。ls-remote 已确认 codex/v301-model-cache@9a429306 和 main@9592e329。[发布成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52672013452)，Cloudflare Pages b9737813。[正式站](https://ncu-qianhu.pages.dev/?release=9592e329&v=301&cam=teaching_1&time=15&weather=clear&quality=low) HTTP 200，index-Wp_-UYoM.js 和四份实际带版本号教学楼模型、校训墙 SHA-256 均匹配本地构建。构建退出 0，桌面及模拟手机各复查两处步行画面通过。HANDOFF、TASKS、CHANGELOG 记录验收，V301_REVIEW 补充回退顺序，文档同步待核验，跳过重复部署。接手先查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52672013488)和[双端稳定性](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52672013425)，核验时仍运行。真机、岗亭慢帧和门位待复核，避免直接全校推广。

# v301 资源缓存修复 · 2026-12-30 11:33 北京时间

电脑 Codex，codex/v301-model-cache 基于 main@6ff98166。ls-remote 核实首发分支 b880e795 与 main，首次[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52671514913) 820d0c54，HTTP 200、index-C715QLQz.js 和带发布参数的五个模型哈希匹配。无参数请求曾返回旧模型，模型缓存七天。src/modelLoader.js 给双楼四文件统一加 v=301，tools/verify-v301.mjs 检查预览和精模版本。线上这四个地址哈希已匹配。npm run build 退出 0，index-Wp_-UYoM.js，v300/v301 验证通过。修复推送、部署和最终入口待核验。后续换模型要同步换版本，性能与实测风险见下。

# v301 步行视角重构 · 2026-12-30 11:30 北京时间

电脑 Codex，codex/v301-campus-light 基于 fetch 核验的 origin/main@8e0853e7。目标是用实际步行画面验证技术路线。详见[审查和实机对照](V301_REVIEW.md)。tools/blender/facade-v301.mjs、四个教学楼 GLB、src/teachingPlan、corePlan、roomFronts、teachingCourt 统一立面和庭院尺度，foliage、terrain 改植被与地面，main、walkingShadows 增加缓存日影和人物近似影，coreModels、modelLoader 按距离载入。tools 下新增 verify-v301、street-audit、compare-street，稳定性工作流加入模型检查。保留旧版源与回退路径，勿用旧打包脚本覆盖。未提交私人航拍和已有 pyc 修改。

npm run build 退出 0，index-C715QLQz.js。v301、v300、v268、v286、v284、ground-contact、axis 检查通过。桌面十机位对照、黄昏两点、馆内载入和模拟手机五点通过。十点均值 72.08 → 65.42 FPS，下一步分离岗亭与馆前慢帧原因、复核真机和实景门位。教学楼入口仅外观。GitHub 分支与 main 推送待核验，正式站上次核验 v300，v301 部署 ID 待确认。

# v300 正式发布核验 · 2026-12-30 11:08 北京时间

电脑 Codex，codex/v300-release-notes 基于 main@a2b8f41e。仅更新 HANDOFF、TASKS、CHANGELOG，记录本轮发布。ls-remote 核验开发分支 codex/v292-v300-performance@be5e122d 与 main@a2b8f41e。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52668315686)，Cloudflare Pages 32970220。[正式首页](https://ncu-qianhu.pages.dev/?v=300&release=a2b8f41e) HTTP 200，入口 index-BTJN2bnj.js 和两栋楼双档、校训墙共五个 GLB 的 SHA-256 均与最终构建一致。构建退出 0，桌面、模拟手机与碰撞快测见下。自动省电保留近景，静置出现的约 1 FPS 仍待排查。楼栋对应关系未实测。接手查看[双端稳定性](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52668315716)和[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52668315655)，两者核验时均在运行。文档推送待核验，跳过重复部署。

# v300 双楼与校训墙集成 · 2026-12-30 11:06 北京时间

电脑 Codex，codex/v292-v300-performance 基于 origin/main@72be5ecf。接续下方性能专项，整合本地新增资产和代码。tools/blender/source300 保留四份原始导出，build_motto.py、build_teaching.py 为源脚本。用 node tools/blender/pack-v300.mjs 重建 public/models 五份 Meshopt 文件。corePlan、config、manifest、landmarks 接入 world.json 的五层楼轮廓与既有碰撞，三翼楼和双翼楼对应关系为推定。校训墙用石材主体替换草稿占位字块，保留原校徽、题字、斜边和花坛。无新增室内。main、perfBoost、environment 分摊环境更新，保留人物、门和碰撞逐帧运行。bench-v300、verify-v300 检查挂载、回调与累计时间。文档更新验收结果。

npm run build 退出 0，index-BTJN2bnj.js。verify-v300、v268、v286、v284、v283、ground-contact、axis 通过。最终构建桌面及手机模拟截图检查通过。Iris Xe 前台 Chrome 2560×1186 自动省电，WALK=1 每站 4 秒，正门、三翼楼、双翼楼分别 40.7、77.7、51.1 FPS，P95 34、15.6、28.7 毫秒。部分无输入前台测试出现持续 1 FPS，暂停场景后仍有，空白 WebGL 对照未持续复现，不能认定全程稳定。手机非真机。接手继续查静置限帧、实机发热、长距离步行和室内外切换。未包含本地 Python 字节码。开发分支和 main 推送、Pages 部署待核验，线上上一版 v291。

# v292–v300 核显性能专项 · 2026-12-29 23:03 北京时间

电脑 Codex，codex/v292-v300-performance 基于 fetch 核实的 origin/main@72be5ecf。目标为保留近景和交互、争取稳定 30 FPS。src/perfHud、main 调整统计、默认档位和像素预算，characters 只降低远距骨骼更新频率，modelLoader、perfOptimizer、foliage、water 优化加载、剔除、实例与反射。保留原碰撞及手动档位。tools/bench-v300、verify-v300、quick-v284 和 stability.yml 负责本机测量、回归及截图隔离。五份管理文档记录本轮结果。

npm run build 退出 0，入口 index-RpTCUMNA.js。verify-v300、v286、v268、v284、v283、ground-contact、axis 通过。本机独立前台 Chrome，Iris Xe，2560×1186，debug=1，默认选档，每站预热 1.8 秒后采样约 5 秒。v291 均衡正门、图书馆 20.4、22.4 FPS。v300 自动省电，六站平均 FPS / P95 毫秒分别为正门 38.3 / 49.4、图书馆 38.2 / 49.2、润溪桥 52.9 / 36、校训墙 47.4 / 38.4、正气广场 64.5 / 28.7、智慧之眼 53.7 / 30.3。结束 DPR 约 0.53–0.67，包含降低画质的收益。复测用 WIDTH=2560、HEIGHT=1186、QUERY=debug=1、CHROMIUM_BIN 指定本机 Chrome，运行 node tools/bench-v300.mjs。手机为模拟，非实机。

下一步查慢帧及早期末站约一秒间隔，复核连续行走、室内外和真机发热。不得据短测宣称全程稳定 30 FPS。GitHub 开发分支、main 和 Pages 部署待核验，上一版 v291。

# v291 浏览器实机排查 · 2026-12-29 22:41 北京时间

电脑 Codex，codex/v291-browser-diagnosis 基于 fetch 核验的 origin/main@72be5ecf。排查兼容链接持续启动失败。正式站在现有 Chrome 会话复现 GL_RENDERER = Disabled，图形子进程为 --use-gl=disabled。同机 Edge 用相同链接进入正校门并核验 3D 画面。仅在 HANDOFF、KNOWN_ISSUES 记录结论，未修改设置、重启浏览器或改动站点，未重新构建部署。线上仍为 v291，入口 index-C9CVrAcq.js，Pages 4ae37316。诊断仅本地保存，未推送。接手须区分新测试进程与实际用户会话。停用原因待核，保存工作并完整重启 Chrome 后复测，必要时检查图形诊断页。

# v291 发布核验 · 2026-12-29 22:32 北京时间

电脑 Codex，codex/v291-release-notes 基于 main@49561828。更新 HANDOFF、TASKS、CHANGELOG。ls-remote 已核对 codex/v291-webgl-recovery@af592df2 和 main@49561828。[v291 兼容启动](https://ncu-qianhu.pages.dev/?v=291&release=49561828&compat=1&quality=low&ao=0) 已核验，[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52541841273)，Pages 4ae37316。入口 index-C9CVrAcq.js 哈希与本地一致。首页、脚本、影集和首图 HTTP 200。快测见下，用户设备实际失败原因待确认。接手复查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52541841237)和[长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52541841216)。文档同步待核验，跳过重复部署。

# v291 图形启动恢复 · 2026-12-29 22:30 北京时间

电脑 Codex，codex/v291-webgl-recovery 基于 origin/main@52a0d6b5。目标是修复连续三次临时拒绝后无法进入 3D 的问题。src/graphicsBoot.js 增加延迟小画布重试、失败阶段和诊断信息。index.html、src/style.css 与 public/campus-view 增加无 WebGL 影集，使用本项目 v290 六张截图。tools/verify-v282.mjs 扩展错误、恢复与兼容参数验证。
npm run build 退出 0，入口 index-C9CVrAcq.js。Chrome 默认桌面、模拟手机连续三次失败后第四次恢复、持续失败重试和影集检查通过。单独禁用 WebGL 的 Chrome 仍可查看截图。真实用户设备原因待诊断，浏览器持续禁用无法进入 3D。fetch 核对主干 52a0d6b5，分支和 main 推送及 Pages ID 待确认。接手复核诊断、长测和 .ci-shots/retry290.log。

# v290 发布核验 · 2026-12-29 22:20 北京时间

电脑 Codex，codex/v290-release-notes 基于 main@0a14f27b。更新 HANDOFF、TASKS、CHANGELOG。ls-remote 已核对 codex/v290-gate-axis@4dca15cb 和 main@0a14f27b。[v290 已上线](https://ncu-qianhu.pages.dev/?v=290)，[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52539780464)，Pages 90cc8035。入口 index-Deb7Xj6r.js 和双档 GLB 哈希与本地一致。首页与脚本 HTTP 200，快测见下。接手复查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52539780400)、[长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52539780303)和 .ci-shots/retry290.log。椅子包逐个补传，完成后还需生成全量校验清单。真机及实测尺寸待补。仅文档同步待核验，跳过重复部署。

# v290 门岗屋面与中轴草坪 · 2026-12-29 22:18 北京时间

电脑 Codex，codex/v290-gate-axis 基于 origin/main@60ce3af0。目标为门区实景与手机加载。v289 模拟周、手机视角和完整回归通过，截图与双档长测在运行。Release 45/48 分类包及 57 件精选包已核对字节数。沙发包已完成，三份椅子包改为单路重试，跟进 .ci-shots/retry290.log。
tools/blender/guard_kit.py 和 public/models/guard-kit 双档复建屋面、调整出风口，src/coreModels.js 更新资源版本，src/gateGarden.js、landmarks.js 处理绿篱根部阴影及车道和门楣。catalog/interior 更新复建版本，估算见 CAMPUS_REFERENCE。npm run build 退出 0，入口 index-Deb7Xj6r.js。verify-v268、v283、v284、v286（含屋面高度）、ground-contact、axis 通过。quick-v284 双端各六步行机位和航拍对照通过。手机为 Chrome 模拟，真机温升和实测尺寸待补。fetch 核对主干 60ce3af0，开发分支、main 和 Pages ID 待核验。接手核对长测与素材清单。

# v289 发布核验 · 2026-12-29 21:07 北京时间

电脑 Codex，codex/v289-release-notes 基于 main@588a1682。更新 HANDOFF、TASKS、CHANGELOG。ls-remote 已核对 codex/v289-gate-windows@9974a330 和 main@588a1682。[v289 已上线](https://ncu-qianhu.pages.dev/?v=289)，[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52526825571)，Pages 5dfdd649。入口 index-C04UY9q9.js 和双档 GLB 的 SHA-256 与本地一致。首页与脚本 HTTP 200，快测见下。v288 完整回归也已通过，截图及长测仍在运行。已确认 27/48 分类包，椅子包仍待补传。接手复查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52526826012)、[稳定性](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52526825580)和源包进度。真机及现场尺寸待补。文档待同步核验，跳过重复部署。

# v289 门岗侧帘与过街线 · 2026-12-29 21:05 北京时间

电脑 Codex，codex/v289-gate-windows 基于 origin/main@d9739e66。目标为门区近景与低档加载。v288 模拟周与手机机位通过，截图、完整回归和双档长测仍在运行。Release 核实 24/48 分类包和 57 件精选包字节数。第 2–4 卷椅子包首轮失败，接手检查 .ci-shots/share285.log 和 finish285.log 的长超时补传。
tools/blender/guard_kit.py 及 public/models/guard-kit 双档改用单扇帘布，src/coreModels.js 分窗布置并在请求前判断网络档位。src/landmarks.js、gateGarden.js 调整门楣、玻璃、过街线和植被。catalog/interior 记录复建，估算见 CAMPUS_REFERENCE。npm run build 退出 0，入口 index-C04UY9q9.js。verify-v268、v283、v284、v286（窗口边界与网络切换）、ground-contact、axis、quick-v284 双端各六机位通过。手机为 Chrome 模拟，真机温升和现场尺寸待补。fetch 核实主干 d9739e66，分支、main 和 Pages ID 待核验。下一步核对长测与全量校验清单。

# v288 发布核验 · 2026-12-29 20:48 北京时间

电脑 Codex，codex/v288-release-notes 基于 main@48e73e0b。更新 HANDOFF、TASKS、CHANGELOG。ls-remote 已核对 codex/v288-gate-palms@c5858557 和 main@48e73e0b。[v288 已上线](https://ncu-qianhu.pages.dev/?v=288)，[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52523656961)，Pages f01c7ba0。入口 index-B17Nt0yq.js 和双档 GLB 的 SHA-256 与本地一致。首页和脚本 HTTP 200，快测见下。接手继续检查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52523656544)、[稳定性](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52523656571)及素材全量补传。真机和测绘仍待补。仅文档同步待核验，跳过重复部署。

# v288 门区植被与岗亭 · 2026-12-29 20:46 北京时间

电脑 Codex，codex/v288-gate-palms 基于 origin/main@ecedc6ed。目标为改进门区实景和移动端加载。v287 模拟周、手机视角已过，完整回归、截图和两项 120 分钟测试进行中。Release 已核实 19/48 个分类包及精选包字节数，后续看 .ci-shots/share285.log 与 finish285.log。
tools/blender/guard_kit.py、public/models/guard-kit 两档及 src/coreModels.js 改用单套工作台物件实例，新增文件托盘；src/gateGarden.js、landmarks.js 调整棕榈明暗、灌木、草坪、路面与门楣。catalog/interior 更新复建版本，估算见 CAMPUS_REFERENCE。npm run build 退出 0，入口 index-B17Nt0yq.js。verify-v268、v283、v284、v286（八窗台面与 30 次模拟进出）、ground-contact、axis 和 quick-v284 双端各六视角通过。手机为 Chrome 模拟，真机热测和现场尺寸仍待核实。fetch 核对主干 ecedc6ed，分支与 main 推送及 Pages ID 待核验。接手复查长测和上传。

# v287 发布核验 · 2026-12-29 20:39 北京时间

电脑 Codex，codex/v287-release-notes 基于 main@fb6c4b6d。更新 HANDOFF、TASKS、CHANGELOG。ls-remote 已核对 codex/v287-gate-landscape@614b928b 与 main@fb6c4b6d。[v287 已上线](https://ncu-qianhu.pages.dev/?v=287)，[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52522185390)，Pages a221c25d。入口 index-BT_Czapy.js 及双档 GLB 哈希与本地一致。首页和脚本 HTTP 200。快测见下。接手跟踪[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52522185379)、[长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52522185378)和分类包补传。真机性能、现场尺寸仍待验证。文档提交待同步核验，跳过重复部署。

# v287 门岗与绿篱 · 2026-12-29 20:37 北京时间

电脑 Codex，codex/v287-gate-landscape 基于 origin/main@ee102d50。目标为门区实景、加载回退和 v286 遗留排查。v286 步行回归、模拟周与手机机位通过，截图和两项 120 分钟长测进行中。Release 已核实 18/48 分类包及精选包字节数，继续跟踪 .ci-shots/share285.log 与 finish285.log。
tools/blender/guard_kit.py 与 public/models/guard-kit 双档从四卷精选包复建，增加雨眉和叶片原型。src/landmarks.js 合并重叠路肩、调整绿篱与校名边框，src/coreModels.js 回退同步减少实例。catalog/interior 补复建依赖，实景估算见 CAMPUS_REFERENCE。npm run build 退出 0，入口 index-BT_Czapy.js。verify-v268、v283、v284、v286（含 30 次模拟进出）、ground-contact、axis 通过。quick-v284 双端六机位通过。手机为 Chrome 模拟，真机温升和现场尺寸待补。fetch 核对主干 ee102d50，开发分支、main 与 Pages ID 待核。接手跟踪长测和素材校验清单。

# v286 正式发布 · 2026-12-29 20:15 北京时间

电脑 Codex，codex/v286-release-notes 基于 main@af4459bd，更新 HANDOFF、TASKS、CHANGELOG 记录上线结果。git ls-remote 核对开发分支 codex/v286-gate-detail@edecd857 与 main@af4459bd。[v286 正式站](https://ncu-qianhu.pages.dev/?v=286&cam=gate_booth) 已核验，[部署任务](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52518089765)成功，Pages 98fc4c6a。入口 index-B-mcbTu0.js 与双档岗亭模型 SHA-256 匹配。
快速测试见下。首页及脚本 HTTP 200，初取脚本哈希异常，随后两次核对一致。接手复查[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52518089711)及[稳定性](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52518089702)，真机性能待测。已确认 13/48 分类包及精选包字节数，继续跟踪后台上传和清单。仅文档同步待核验，跳过重复部署。

# v286 正门与草带 · 2026-12-29 20:12 北京时间

电脑 Codex，codex/v286-gate-detail 基于 origin/main@240e6dcf。目标为正门近景与手机加载。catalog/interior 与图册增加精选包入口，tools/blender/guard_kit.py 从四卷精选包重建 public/models/guard-kit 双档。src/landmarks.js 调整柱脚、分面玻璃、递件口、横幅及路肩。src/coreModels.js 复用单丛叶片并在慢网选低档。实景依据及估算见 CAMPUS_REFERENCE。
npm run build 退出 0，入口 index-B-mcbTu0.js。verify-v268、v283、v284、v286、ground-contact、axis 通过。quick-v284 手机模拟六机位通过，首次桌面加载轻量版与高清断言不符，固定 4G 档复测六机位通过。真机温升、实测尺寸待补。GitHub Release 已核实 12/48 分类包及 57 件精选包字节数，后台继续上传，接手检查 SHA256SUMS.txt 和截图长测。fetch 已核对主干基线，功能分支与 main 推送核验、Pages ID 待补。

# v285 正式站与素材同步 · 2026-12-29 19:58 北京时间

电脑 Codex，codex/v285-release-notes 基于 main@4fb462d3。更新 HANDOFF、TASKS、CHANGELOG 与素材说明。ls-remote 已核对 codex/v285-gate-booths@96c5b50f 及 main@4fb462d3。[v285 已部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52515021037)，Cloudflare Pages 42b8db97。[岗亭](https://ncu-qianhu.pages.dev/?v=285&cam=gate_booth)与 index-DnVKLkbM.js 返回 200，脚本、双档 GLB 哈希匹配。[素材图册](https://ncu-qianhu.pages.dev/interior-catalog/)及预览数据均返回 200，统一换行后 SHA-256 一致。
本地双端快速验收通过，接手核对[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52515020889)、[长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52515021367)与[源文件](https://github.com/CZD-123-hub/ncu-qianhu/releases/tag/interior-assets-v1)。本机 .ci-shots/share285.log 跟踪上传，finish285.log 跟踪补传和清单。等待 SHA256SUMS.txt 确认 48 类完成。真机测试待补。文档同步待核验。

# v285 岗亭与资产库 · 2026-12-29 19:52 北京时间

电脑 Codex，codex/v285-gate-booths 基于 origin/main@aca1ed24。目标为双端资产共享与正门近景。catalog/interior、public/interior-catalog、AGENTS 记录共享图册和来源。tools/blender/guard_kit.py 从四个对象复建双档 GLB，corePlan、coreModels、Blender 批处理脚本隔离按需加载，landmarks 调整路沟、岗亭收边与草色。config、截图及验证脚本补岗亭车道验收。
npm run build 退出 0，入口 index-DnVKLkbM.js。Chrome 双端模拟各六机位通过，图册检索通过。v268、v283、v284、ground-contact、axis 通过。真机热测、现场尺寸待核。最近 fetch 核对 main@aca1ed24，分支、主干及 Pages ID 待核验。源包上传进行中，接手核对 interior-assets-v1 的 48 类及后台测试。

# v284 发布核验 · 2026-12-29 19:12 北京时间

电脑 Codex，codex/v284-release-notes 基于 main@c89855ef。仅同步 HANDOFF、TASKS、CHANGELOG，跳过重复部署。git ls-remote 已核对 codex/v284-gate-island@a1428383 和 main@c89855ef。[v284 部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52508087808)，Cloudflare Pages 423f6067。[正式站](https://ncu-qianhu.pages.dev/?v=284&cam=gate_court)与 index-BWTiUZg6.js 返回 200，脚本和草岛双档 GLB 的 SHA-256 均与本地构建一致。

构建与双端快速检查通过，结果见下。[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52508087757)与[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52508087702)仍在运行，接手先核对。实测道路尺寸和真机热测仍待补，当前文档提交待推送核验。

# v284 正门半环草岛与铺装 · 2026-12-29 19:10 北京时间

电脑 Codex，codex/v284-gate-island 基于 origin/main@1c42749f。v283 两项后台检查均成功。本轮用航拍和实景图校准校门外场，详见 CAMPUS_REFERENCE。entranceProfile 共享草岛及灌木坐标，landmarks、gateGarden 调整直带、草色、球灌及碰撞。tools/blender 生成并压缩 gate-island 双档 GLB。corePlan、coreModels 处理资源版本、预取与回退。config 与 ci-screenshots 新增两机位，验证脚本与管理文档同步。
npm run build 退出 0，index-BWTiUZg6.js。首轮检查发现低档提前预取和球灌棱角，已收窄范围并平滑树冠。quick-v284 复测桌面与手机模拟各五机位、网络请求及车道采样通过。verify-v284、v283 含 v281、v268、v280、ground-contact、axis 通过。低档正门起点不下载新模型，靠近加载 22,704 字节。未实测真机及道路宽度。
最近 fetch 基线 main@1c42749f，开发分支和主干推送、Pages 部署 ID 待核验。接手复核双端后台测试、路缘近照和真机切后台重新进入。

# v283 发布核验 · 2026-12-29 16:24 北京时间

电脑 Codex，codex/v283-release-notes 基于 main@9afeb572。更新 HANDOFF、TASKS 和 CHANGELOG 记录核验，生产代码不变。ls-remote 已核对 codex/v283-gate-garden@9f23dc3f 和 main@9afeb572。[v283 已部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52480954026)，Cloudflare Pages 1e4b7797。[正式站](https://ncu-qianhu.pages.dev/?v=283&cam=gate_lawn)及 index-BYhqu6Ck.js 返回 200，脚本与四个 GLB 的 SHA-256 均匹配。

构建和快速测试见下。verify-gate-walk 双端模拟各走约 127.48 米，无页面错误。[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52480953972)及[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52480953979)仍在运行，接手时复查。旧设备可能缓存同名模型七天，复查时禁用缓存。真机性能和路缘尺寸待确认。文档提交待同步，跳过重复部署。

# v283 正门草坪与车道路缘 · 2026-12-29 16:22 北京时间

电脑 Codex，codex/v283-gate-garden 基于 origin/main@9ac6eaa6。目标是对照航拍优化门区与手机加载。参考依据见 CAMPUS_REFERENCE。tools/blender/gate_finish.py 与 CORE.md 记录双档复建，更新 arcade、gate-verge 四个 GLB。landmarks 改绿篱和草坪，保持车道和碰撞，coreModels 高清失败时改取轻量装饰，config、ci-screenshots 增加 gate_lawn。更新管理文档及 verify-v283。
首次构建变量重名已修复，npm run build 退出 0，index-BYhqu6Ck.js。v283 含 v281 模型预算与断连模拟、v268、v280、axis、ground-contact 通过。Chrome 桌面与手机模拟各四机位截图及 16 个车道采样通过。长距离步行复核、手机真机和地面尺寸待确认。接手关注弱网与真机发热，勿将模拟数据作实测。
最近 fetch 核实 main@9ac6eaa6，开发分支、main 推送及 Pages 部署 ID 待核验。

# v282 上线核验 · 2026-12-29 16:07 北京时间

电脑 Codex，codex/v282-release-notes 基于 main@82abc487。更新 HANDOFF、TASKS、CHANGELOG 记录上线，未改动生产代码。git ls-remote 已核对 codex/v282-webgl-start@3bcdb16a 与 main@82abc487。[v282 部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52478400080)，Cloudflare Pages dc932c77。[正式站](https://ncu-qianhu.pages.dev/?v=282)与 index-BNvaNxE5.js 均返回 HTTP 200，脚本 SHA-256 与本地构建一致。

构建和本地浏览器测试通过，详情见下。文档提交待同步核验，跳过重复部署。接手时检查[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52478399888)和[双端稳定性](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52478399863)，发布时仍在运行。用户设备未实测，持续禁用 WebGL 2 时只能看静态影像。

# v282 WebGL 启动兼容 · 2026-12-29 14:42 北京时间

电脑 Codex，codex/v282-webgl-start，基线 origin/main@22019163（fetch 核对）。针对截图中无法创建 WebGL 且显示 100% 的问题，src/graphicsBoot.js 与 src/main.js 在创建阶段最多尝试三次，复用成功的上下文，恢复后切低档并关闭 AO。index.html、src/style.css 分开呈现资源和图形失败，提供省电重试及静态校园影像。四份管理文档记录范围与未测项。

npm run build 退出 0，入口 index-BNvaNxE5.js。tools/verify-v282.mjs 在 Chrome 验证桌面首次成功，手机模拟先返回空再抛异常后第三次进入正门，持续失败时横竖屏提示和重试参数正确。已看截图，v280、v281 回归通过。GitHub 开发分支及 main 推送、Pages 部署 ID 待核验。下一步记录真机系统、浏览器与图形加速情况，另测后台恢复。设备禁用 WebGL 2 时无法强制进入 3D，未确定用户设备根因。

# v281 上线核验 · 2026-12-29 14:23 北京时间

电脑 Codex，codex/v281-release-notes 基于 main@18940520。更新 HANDOFF、TASKS、CHANGELOG 核验发布，保留之前的建模记录。北京时间 2026-12-29 14:23，[v281 部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52463650898)。main@18940520，Cloudflare Pages 50ca4a2d。[正式站](https://ncu-qianhu.pages.dev/?v=281&cam=gate_verge)和 index-CfHGqKer.js 返回 200，首次脚本哈希不符，重取正式域和部署域完整响应后均与本地 SHA-256 一致，正式站四个新增模型也匹配。
- ls-remote 确认开发分支 codex/v281-gate-landscape@fc8484d2 和 main@18940520。构建退出 0，双端模拟和 7 项回归通过。仅同步文档，推送后核对远端。
- 接手复查[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52463650930)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52463651004)。岗亭与车道设施实景尺寸、手机真机长时间性能待核。

## v281 正门弧廊与桥头绿化 · 2026-12-29 14:21 北京时间

电脑 Codex，main 安全快进至 v280@6cc5f118，功能分支 codex/v281-gate-landscape。目标为对照实景精修正校门与道路植被，兼顾手机。
- Blender 复建见 tools/blender/CORE.md。gate_finish、build_core、配色、位置表与压缩脚本生成 arcade、gate-verge 双档，corePlan 与 coreModels 控制加载。保持 v280 门楼本体，靠近时显示翼廊包板、岗亭与绿化细节。
- landmarks、meadow、main 补种弧廊树池及绿岛、调整绿篱和截图草层。campusAxis、worldBuilder 让岗亭后原有沥青支路连续露出。参考依据见 CAMPUS_REFERENCE，更新项目管理文档。config、ci-screenshots 增加 gate_verge、gate_exit。
- npm run build 退出 0，index-CfHGqKer.js。axis、ground-contact、shore、v268、v279、v280、v281 通过。首轮双端各 7 机位，修正棕榈叶鞘和取景后 quick-v281 桌面与手机模拟各 4 机位，16 处车道高度采样、近景切换与网络检查通过。未做手机真机热测。
- 提交前 fetch 确认 origin/main@6cc5f118。待推送功能分支、主干，Pages 部署 ID 待核验。接手检查远端长测、弧廊接头和雨天车道分流，侧立面与道路设施属于推定。

## v280 正式上线 · 2026-12-29 13:54 北京时间

已发布 main@65d6bc88，[Cloudflare Pages 部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52459884421)，部署编号 58a2151e。固定首页和[正校门直达页](https://ncu-qianhu.pages.dev/?v=280&cam=gate_front) 均返回 200。index-GlhYyOH4.js 与 models/portal.glb 逐字节匹配本地构建。

ChatGPT Work，经用户明确授权合入 codex/v280-gate-stone@26e14495，已 fetch 验证发布内容一致。verify-v279、verify-v280 通过。codex/v280-release-notes 仅同步发布记录，待复核远端。继续关注[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52459884383)和[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52459884380)，低档横缝细亮边和真机表现待复核。

## v280 门楼板材 · 2026-12-29 13:47 北京时间

ChatGPT Work，codex/v280-gate-stone，基于 main@0a304896，ls-remote 已复核。目标为改善近景石材与细边。tools/blender/build_core.py 逐板展开 UV，lib_arch.py 提供烘焙后回调，仅门楼使用。public/models/portal.glb 已重新导出，src/landmarks.js 和 coreModels.js 复用原贴图。脚本见 tools/blender/CORE.md。
- npm run build 退出 0，index-GlhYyOH4.js。verify-v268、verify-v279、verify-v280、verify-ground-contact 通过。基于 verify-gate-walk 增加正面截图和近景等待，两端均低档。电脑 127.48 米，触屏模拟 127.47 米，无脚本错误。横缝仍可见细亮边。未测真机，后续查斜视与两翼接点。
- 开发分支同步待远端核验，发布授权待确认，正式站 v279，v280 部署编号待确认。上轮长测、截图仍需核对。

## v279 上线核验 · 2026-12-29 13:38 北京时间

ChatGPT Work 经用户确认发布，codex/v279-gatehouse@bf1ab009 已合入 main@194ccf50。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52457859104)，Cloudflare Pages 69b07f7d。固定首页与[正门入口](https://ncu-qianhu.pages.dev/?v=279&cam=gate_front) 返回 200。index-BgTMIOzm.js 与 models/portal.glb 均为 200，逐字节匹配本地构建。

codex/v279-release-notes 基于已 fetch 核对的 main@194ccf50，仅更新交接、任务与更新记录，推送后待核。verify-v279 复跑通过。接手复查[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52457859151)及[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52457859075)，核验时仍运行中。低档亮点与手机真机温升待核。

# v279 双端复测 · 2026-12-29 13:12 北京时间

ChatGPT Work，codex/v279-gatehouse@5e60cf37，基线 main@c75c72ad，已用 ls-remote 及 fetch 核对。此提交仅更新交接和任务，待复核分支。自动审批拒绝更新 main，需用户明确授权发布。正式站仍为 v278，v279 无部署 ID。
- npm run build 退出 0，index-BgTMIOzm.js。Chromium 软件渲染低档电脑与触屏模拟 gate_front、gate_detail 均通过，无资源失败或脚本错误。verify-gate-walk 电脑与手机分别走完 127.48、127.47 米，最大单步均小于 0.094 米，无报错。步测启动于补衬板前，碰撞未变。旧版并行浏览器崩溃，未取得可靠同机位基线。
- 低档远处部分接缝仍有亮点。后续核对侧背照片、真机表现及近景石材纹理。获准后核对 main 最新提交后发布，复核入口与模型散列。

# v279 正校门石材 · 2026-12-29 13:07 北京时间

ChatGPT Work，codex/v279-gatehouse，基于 origin/main@c75c72ad（fetch、ls-remote 已核对）。目标为正校门首轮 Blender 精修。
- tools/blender/build_core.py 与 public/models/portal.glb 更新两侧门柱、檐口、题字槽和梁底。正面参考 wiki_0，侧背面推定，未改轴线。src/landmarks.js 去掉叠加描线，按面层厚度更新柱身碰撞。复建见 tools/blender/CORE.md，依据和风险见 CAMPUS_REFERENCE、KNOWN_ISSUES。后续核对两翼与门岗。
- npm run build 退出 0，index-BgTMIOzm.js。verify-v279、verify-v268、verify-ground-contact 通过，压缩模型 356504 字节、11304 三角面、6 批次。手机版初测发现亮缝后增加衬板。并行软件渲染出现浏览器崩溃，双端重测与穿行结果见后续验收。未测真机。
- 提交前开发分支同步待核，正式部署和 ID 待确认。交接时核对远端 SHA、主分支及正式站模型，勿用旧版截图验收。

# v278 上线核验 · 2026-12-29 11:42 北京时间

电脑 Codex，codex/v278-release-notes 基于 main@340be0eb。更新 HANDOFF、TASKS、CHANGELOG 核验发布，保留之前的建模记录。北京时间 2026-12-29 11:42，[v278 部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52442446208)。main@340be0eb，Cloudflare Pages ca33eb8d。[正式站](https://ncu-qianhu.pages.dev/?v=278&cam=red_path)和 index-C5FHyIsA.js 返回 200，脚本 SHA-256 与本地构建一致。
- ls-remote 确认开发分支 codex/v269-278-landscape@f33805e5 和 main@340be0eb。构建退出 0，双端模拟和 9 项回归通过。仅同步文档，推送后核对远端。
- 接手复查[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52442446141)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52442446086)。其余支路现场位置、手机真机长时间性能待核。

# v269–v278 道路、草地与校园地图 · 2026-12-29 11:37 北京时间

电脑 Codex，codex/v269-278-landscape，基线 origin/main@c7c75c6b。目标为对照航拍校准道路、制作 Blender 草地并重建地图。
- campusAxis、worldBuilder、characters 共同修订门区、广场横路、际銮路及图书馆等步道，保留原过街点和导航。photoRealShader 与道路实例增加修补接缝和井盖。CAMPUS_REFERENCE 记录原片时间和影像配准方法。
- tools/blender/build_meadow.py、五个公开 GLB、terrain、landmarks、meadow 和 main 按渲染三角形贴地，分档加载草簇，脚步压弯。改正长方形场地按圆排除误伤林下草地，矮草简模改窄并增加分段。
- index、style、ui、atlas、cartography 实现影像、导览、立体地图，分类缩略图和触控。check-realism、verify-v278 与项目文档同步。原片未上传。
- npm run build 退出 0，入口 index-C5FHyIsA.js。9 项回归通过。Chromium 桌面 940×620、触屏模拟 390×844 复查草地、三图层、旋转、模拟双指手势、缩放、搜索分类和传送。四条路面中心采样均覆盖，未核实现场尺寸。待查真机帧时、长时间移动与校园其他支路。接手按 CORE.md 复建，避免用估算数据替代实测。
- 提交前 fetch 确认 origin/main@c7c75c6b。功能分支、主干推送和正式站待核验，部署 ID 待确认。截图与稳定性长测随主干部署触发。

# v268 上线核验 · 2026-12-29 11:09 北京时间

电脑 Codex，codex/v268-release-notes 基于 main@93d22d61，更新 HANDOFF、TASKS、CHANGELOG 记录发布。北京时间 2026-12-29 11:09 已核验 [v268 发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52438248697)。main@93d22d61，Pages 部署 8a461b06。[正式入口](https://ncu-qianhu.pages.dev/?v=268&cam=exchange_west)与 index-Hya48-M3.js 均为 HTTP 200，脚本与 26 个更新模型 SHA-256 均与本地一致，清单统一换行后相同。
- ls-remote 核对 codex/v259-268-core@147aa39c 和 main@93d22d61。构建退出 0。候选版桌面 12 个机位、手机模拟 7 个机位，西塔取景与图书馆预载修正后双端各补拍 2 个机位，均无请求或控制台错误。文档提交待推送核对。
- 后续查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52438248866)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52438248773)。关注交流中心层高、院楼朝向、道路边缘贴地与手机真机性能。

# v259–v268 核心地标一期 · 2026-12-29 11:03 北京时间

电脑 Codex，codex/v259-268-core 基于 origin/main@248b30ce。目标为核心室外地标精建、图书馆第二轮和手机分级加载。
- tools/blender 共享材质、生成器与压缩流程，public/models 保留 7 组新建筑双档、9 组近景、图书馆轻量档及内装修订。详见 tools/blender/CORE.md 和 CAMPUS_REFERENCE。没有上传原片。
- src/corePlan、coreModels、worldBuilder、main、modelLoader、landmarks 接入碰撞、台面、日夜玻璃、按距细节和回退。config 与 ci-screenshots 新增机位，verify-v268 检查压缩资产、档位切换与净空。同步任务、路线、风险与更新记录。
- npm run build 退出 0，index-Hya48-M3.js。v255–258、v268、athletics、axis、facade-finish、ground-contact、library-facade、shore 通过。八组轻量档 1,454,840 字节，精细档 4,349,316 字节，不含独立附加件。初检后修正西塔竖屏取景和暂停时的门厅预载。
- 远端最近 fetch 核对 main@248b30ce。功能分支、主干和 Pages 待推送核验。接手先核对后台截图及稳定性。手机仅模拟，新建筑外观不代表已开放室内，核实楼层、校内朝向和路网后再扩展。

# v258 上线核验 · 2026-12-28 20:36 北京时间

电脑 Codex，codex/v258-release-notes 基于 main@7e60300e，更新 HANDOFF、TASKS、CHANGELOG 记录发布。北京时间 2026-12-28 20:36 已核验 [v258 发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52296144629)。main@7e60300e，Pages 部署 1015d621。[正式入口](https://ncu-qianhu.pages.dev/?v=258&cam=library_door)与 index-CBh7iyj-.js 均为 HTTP 200，脚本及三套 GLB 的 SHA-256 与本地一致。
- ls-remote 核对 codex/v258-library-blender@4c144fad 和 main@7e60300e。构建退出 0。桌面第三人称、手机模拟第一人称各 64 帧，复查进出门和修复后的近门清晰度。三套 GLB 共 2707408 字节。文档提交待推送核对。
- 后续查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52296144627)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52296144609)。关注近门斜视角、真机帧耗时和高层布局。手机为模拟，真机待测。

# v258 图书馆 Blender 精建 · 2026-12-28 20:33 北京时间

电脑 Codex，codex/v258-library-blender 基于 main@708a4268。目标是实景建模和连续步行进出。
- tools/blender 下 build_library.py、library-plan.mjs、pack-library.mjs 复用校准窗格并生成三套模型。public/models 下 GLB 和 manifest 与 landmarks、modelLoader 接入米制外壳、动态幕墙及回退。保留原有动态门、题字、塔冠楼梯、桌椅、路人和电梯。
- interiors、propLibrary、passages 预载与复用内壳。doorViews 统一第一人称预览位移并裁切近门画面。两套坐标继续通过门洞映射，无需点击。高层布局仍为推定，详见 CAMPUS_REFERENCE、任务、问题、路线及版本记录。
- npm run build 退出 0，index-CBh7iyj-.js。verify-v258 检查压缩几何和净空，library-facade、v160、v200、v255–257、ground-contact 和双端模拟 thresholds 通过。首轮浏览器四机位无网络和控制台错误。record-library 录制桌面第三人称和模拟手机第一人称，按首轮录像修复近门模糊。产物在 .ci-shots/v258，原片未提交。
- 最近核实 origin/main@708a4268。开发分支、main 和 Pages 部署待推送核验。接手先查上线记录与后台双端长测，再测真机与高层布局。

# v257.1 上线核验 · 2026-12-28 20:12 北京时间

电脑 Codex，codex/v257-release-notes 基于 main@d11dc616，更新 HANDOFF、TASKS、CHANGELOG 记录发布。北京时间 2026-12-28 20:12 已核验 [v257.1 发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52292144674)。main@d11dc616，Pages 部署 2e24127e。[正式入口](https://ncu-qianhu.pages.dev/?v=257.1&cam=library_door)与 index-CTWISU2c.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- ls-remote 核对 codex/v257-library-rain@2454c159 和 main@d11dc616。构建退出 0。桌面雨天伞面投影交叠由 v256 的 11 帧降至 0 帧，仅为包围圆采样。合并后桌面和合并前手机模拟 64 帧录像均完整解码。按相邻采样计算镜头距离最大变化分别为 0.017 米和 0.011 米。文档提交待推送核对。
- 后续查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52292144758)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52292144655)。关注出口久候、密集背包及雨天伞沿碰撞。手机为模拟，真机待测。

# v257.1 图书馆雨天交会 · 2026-12-28 20:08 北京时间

电脑 Codex，codex/v257-library-rain 基于 origin/main@e1d6aa96。本轮从 b459583a 开始，保留另一端 v257 并快进至 e1d6aa96，故发布为 v257.1。目标是减少雨天近身穿插、改进过门动作与手机渲染。
- rainGear、main、player、routines 统一玩家与通勤者收伞净空，按朝向预留背包厚度，并在路人停步时继续收臂。doorViews 检查四角视线通过出口的时机，省去完全不可见的大厅绘制。
- record-library 增加雨天录像、关节、背包和伞沿采样。verify-v257 覆盖不同步速、帧率与背包方向。录像留本地 .ci-shots/v257。任务、问题及版本记录已更新。
- 构建退出 0，index-CTWISU2c.js。v156、159、160、200、255、256、257、body-shape、distance 通过。合并后 verify-athletics 与双端 verify-thresholds 通过。合并前双端模拟雨天各 64 帧，合并后重录桌面。伞沿指标为水平包围圆估计。
- 后续复查低端真机负载与极端人群接触。接入远端 v257 的四座 Blender 地标后重建，未修改模型或提交参考视频。已确认 main@e1d6aa96，开发分支、主干推送和正式部署 ID 待核实。接手先看后台回归与发布记录。

# v257 第一批 Blender 4.2 核心地标真模型精建（体育馆、白帆体育场、正气广场、慧源楼）· 2026-12-28 16:35 北京时间

基于 `main@b459583`（v256），建立本机 Blender 4.2 Python (`bpy`) 建筑建模 + Cycles 顶点色 AO 烘焙 + Meshopt/WebP 轻量化 `.glb` 生产流水线（`tools/blender/`），完成第一批 4 座最具辨识度核心地标 1:1 实景真模型替换：
- **Blender 建模与压缩管线**：新增 `tools/blender/bake-signage.mjs`、`lib_arch.py`、`build_gym.py`、`build_stadium.py`、`build_zhengqi.py`、`build_wisdom_eye.py`，经 `tools/optimize-glb.mjs` 压缩输出 4 个超轻量真模型（总计仅 **2.86 MB**，全部 `< 1 MB`）：
  - `public/models/gym_arena.glb`（0.88 MB / 20.8k tris / 8 DC）：双波峰 S 形起伏银灰金属立边屋顶、双侧标志性白色混凝土 W/V 形巨型斜撑柱廊、正面微弧檐口与外八字角框、退进蓝灰玻璃幕墙、双跑花岗岩台阶与居中阶梯绿植花池及金色「体 育 馆」标识，保留原可进室内门厅与全部碰撞台面；
  - `public/models/stadium.glb`（0.51 MB / 24.0k tris / 12 DC）：360° 椭圆看台与分层蓝/沙/陶红座椅、9 跨白色 Y 形树状钢柱 + 弧形空间管桁架 + 透光鼓帆状白帆 PTFE 张拉膜顶、西看台退进通道与主席台「爱国 自强 创新 唯实」红色标语、4 座高耸泛光灯塔，完整保留原 400m 塑胶跑道、足球场与球门；
  - `public/models/zhengqi_amphitheater.glb`（0.96 MB / 25.8k tris / 10 DC）+ 对齐 `zhengqi_dragon.glb`：西/北/东三段式 240° 12 级弧形花岗岩大看台、中央同心圆灰石广场与红石环道、升旗台与三根不锈钢旗杆、南侧弧形滨水花岗岩步道与不锈钢护栏、新月形实时倒影水池及居中暗红褐花岗岩「中华正气龙 / 《正气歌》」底座，同步校准 `seating.js` 观景椅与 `characters.js` 巡游路径；
  - `public/models/wisdom_eye.glb`（0.51 MB / 9.4k tris / 9 DC）：对称 5 层陶红砖砌教学双翼、深凹白框多格教室窗与空调外机、端部镂空陶红折跑楼梯塔、中庭通高蓝灰幕墙与浅灰竖向楼梯间、银白「慧 源 楼」立体字与圆形蓝白青花樟树校徽、弧形背院教学楼与天桥，保留原可进教室门厅与双倒影池。
- **加载器与验收**：`src/modelLoader.js` 新增 `preserveOrigin: true`（1:1 原点挂载零偏移缩放）与 Cycles `COLOR_0` 顶点色 AO / 玻璃环境反射校准；`npm run build`（含 `check-realism` 与 `mobile-assets`）及 `verify-athletics` 全绿；实机 Edge 1280×720 多视角复核 4 大地标（`gym_front` 236 DC、`stadium` 204 DC、`zhengqi` 250 DC、`wisdom_eye` 207 DC），体育馆与慧源楼室内门厅双向进出通过，**0 控制台报错、0 网络失败请求**。
- **下一步建议**：可按同流水线继续推进第二批北院标志学院楼 Blender 真模型（理科生命大楼斜跨室外楼梯、环境/材料楼半圆玻璃中庭、信工/机电/建工楼、国际学术交流中心与游泳馆）。

# v256 上线核验 · 2026-12-28 11:28 北京时间

电脑 Codex，codex/v256-release-notes 基于 main@4532111d，更新 HANDOFF、TASKS、CHANGELOG 记录发布。北京时间 2026-12-28 11:28 已核验 [v256 发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52217044000)。main@4532111d，Pages 部署 ca8371f9。[正式入口](https://ncu-qianhu.pages.dev/?v=256&cam=library_door)与 index-D_RA0khy.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- ls-remote 核对 codex/v256-library-crowd@675975c7 和 main@4532111d。构建退出 0。桌面和手机模拟 64 帧录像均完整解码。按相邻采样计算镜头距离最大变化分别为 0.017 米和 0.011 米。文档提交待推送核对。
- 后续查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52217043967)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52217044043)。关注出口久候、密集背包及雨天伞沿碰撞。手机为模拟，真机待测。

# v256 图书馆门口分流与镜头 · 2026-12-28 11:27 北京时间

电脑 Codex，codex/v256-library-crowd 基于 origin/main@a5bedabe。目标是减少近距离遮挡与肢体交叠，改善进出镜头及移动端开销。
- routines 检查两侧出口占用、沿净空门廊散开，近身收肩。passages 标记门框，player 按距离缓动肩侧偏移并在通勤者近身时收臂。doorViews 为低档门景限制着色区域，斜切近面时保守回退。
- tools/record-library.mjs 增加通勤者位置与绘制区域，tools/verify-v256.mjs 检查分流及离场障碍。录像仅留本地 .ci-shots/v256。同步更新任务、问题和更新记录。
- 构建退出 0，index-D_RA0khy.js。v156、159、160、body-shape、distance、v200、v255、v256 与双端 verify-thresholds 均通过。64 帧同路线桌面样本内门口通勤学生中心间距小于 0.7 米的帧数从 48 降到 0，竖屏模拟新版也为 0。24 帧过门离屏着色矩形较全纹理累计面积桌面减少约 21%，竖屏模拟减少约 11%，不等同帧率增幅。
- 未核实真机发热、密集背包与雨伞极限间距。接手时继续查后台长测与录像。已核对 origin/main@a5bedabe，开发分支、主干推送及正式部署 ID 待核验。

# v255 上线核验 · 2026-12-28 11:08 北京时间

电脑 Codex，codex/v255-release-notes 基于 main@f65b6b0e，更新 HANDOFF、TASKS、CHANGELOG 记录发布。北京时间 2026-12-28 11:08 已核验 [v255 发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52214485192)。main@f65b6b0e，Pages 部署 51e493ce。[正式入口](https://ncu-qianhu.pages.dev/?v=255&cam=library_door)与 index-C23dKEo1.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- ls-remote 核对 codex/v255-library-camera@39a049b9 和 main@f65b6b0e。构建退出 0。桌面和手机模拟 64 帧录像均完整解码。按相邻采样计算镜头距离最大变化分别为 0.017 米和 0.011 米。文档提交待推送核对。
- 后续查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52214485261)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52214485310)。关注极近路人显隐、斜视清晰度与双场景渲染开销。手机为模拟，真机待测。

# v255 图书馆转身与门口行人 · 2026-12-28 11:07 北京时间

电脑 Codex，codex/v255-library-camera 基于 origin/main@dcd47713。目标是改善急转模糊、门口行人突然消失和手机过门成本。
- doorViews 直接按屏幕投影，裁剪面与门平齐，过门低档纹理预算约 20.8 万像素。贴门路人沿视线等比变换并在绘制后还原。main 和 routines 分离观察点和避让位置，玩家入馆不再让门外通勤者全部失去观察点。
- tools/record-library.mjs 录制进出、转身，记录附近角色编号和渲染统计。tools/verify-v255.mjs 验证横竖屏正面和斜视、行人投影、像素预算及异常恢复。同步维护任务、问题和更新记录。本地录像位于 .ci-shots/v255，不入库。
- 构建退出 0，index-C23dKEo1.js。verify-distance、v200、v255 通过。verify-thresholds 双端五处入口直行、斜走与冲刺通过。桌面及竖屏模拟录像对比第 18、28、44 帧，急转细节改善，出馆前后附近通勤者编号一致。
- 下一步需复查多人极近遮挡与低端真机负载。模拟不能确认实际帧率。已核对 origin/main@dcd47713，开发分支、主干推送及正式部署 ID 待核验。接手查看发布记录及后台结果。

# v254 上线核验 · 2026-12-28 10:57 北京时间

电脑 Codex，codex/v254-release-notes 基于 main@3b797eca，更新 HANDOFF、TASKS、CHANGELOG 记录发布。北京时间 2026-12-28 10:57 已核验 [v254 发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52213162196)。main@3b797eca，Pages 部署 ad118479。[正式入口](https://ncu-qianhu.pages.dev/?v=254&cam=library_door)与 index-JnajDob4.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- ls-remote 核对 codex/v254-library-walk@677aa731 和 main@3b797eca。构建退出 0。最终 verify-thresholds 双端直行、斜走、冲刺通过。文档提交待推送核对。
- 后续查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52213162166)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52213162136)。关注极近路人显隐、斜视清晰度与双场景渲染开销。手机为模拟，真机待测。

# v254 图书馆进出镜头 · 2026-12-28 10:56 北京时间

电脑 Codex，codex/v254-library-walk 基于 origin/main@696e4aa9。目标是复现并缓解第三人称进出图书馆画面跳切。
- v253 录像在第 18、44 帧（从 0 开始）显示角色过门时门框直接消失。慢转身复测另发现镜头从 3.15 米缩到 2.04 米。
- passages 保存门两侧变换，player 在门边转身时延续门墙裁剪，main 与 doorViews 在镜头越过门前继续绘制原门框，按可见范围分配纹理。保留原碰撞、步幅和控制。新增 tools/record-library.mjs，使用 QA_FFMPEG 编码本地 WebM，未提交影像。任务、问题和更新记录同步维护。
- 构建退出 0，index-JnajDob4.js。verify-distance、v200 通过。最终桌面和手机模拟各 64 帧完整解码，最大相邻镜头距离变化分别为 0.017、0.011 米。快速回头时局部门景仍有清晰度变化。
- 继续复查高速斜穿、近门行人显隐和真机负载。ls-remote 最近确认 main@696e4aa9，开发分支与 main 待推送核对，正式部署 ID 待确认。接手先看最新核验记录。

# v253 上线核验 · 2026-12-28 10:41 北京时间

电脑 Codex，codex/v253-release-notes 基于 main@fd55652f，更新 HANDOFF、TASKS、CHANGELOG 记录正式部署。北京时间 2026-12-28 10:41，[发布流程](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52211214948)成功。main@fd55652f，Pages 部署 740888df。[正式入口](https://ncu-qianhu.pages.dev/?v=253&cam=library_door)与 index-BQg6UxIu.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- ls-remote 已核对 codex/v244-v253-campus@68abfa1d 和 main@fd55652f。构建退出 0，双端快测见下。文档提交待推送核对。
- 下一步查看[稳定性长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52211214927)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52211215004)。留意急转窗景、雨伞交叠与手机真机负载，模拟检查不能替代实测。

# v244–v253 校园与人物联动 · 2026-12-28 10:39 北京时间

电脑 Codex，codex/v244-v253-campus 基于 origin/main@87797c0a。目标是接续 v243，恢复食堂行程并改善近景人物、图书馆与湖岸。
- routines 修复玩家先到食堂时离屏推进抢跑，加入候餐顺序、选座偏好与熟人注视。bodyShape、characterAppearance、characters、motion 调整体型、衣料、配件、制动与雨天间距。
- roomLight、glassLight、libraryFacade、publicRooms、shoreDetails、landmarks、windowViews 分别改进室内采光、分片玻璃、窗框、桌边设施、芦苇、路口排水与移动窗景。依据与估算见 CAMPUS_REFERENCE，状态见任务、问题、路线和更新记录。
- 构建退出 0，index-BQg6UxIu.js。v156、159、160、200 和 verify-body-shape 通过。verify-arrivals 加严食堂可见性检查，verify-v241 分开保存双端画面。桌面白天与手机模拟雨天快速浏览器测试通过，食堂桌面 1461 次、手机模拟 1417 次观测到目标学生。
- 尚缺独立新人体扫描、实录动捕、高层测绘和手机真机长测。继续复查伞沿、急转窗景及连续借阅。已核对基线 main@87797c0a，开发分支、主干推送和正式部署 ID 待核实，接手先查最新发布和后台测试。

# v243 上线核验 · 2026-12-27 22:30 北京时间

电脑 Codex，codex/v243-release-notes 基于 main@7f1b18aa，核实正式站及测试状态。北京时间 2026-12-27 22:30，[v243 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52122963123)成功，提交 7f1b18aa，Cloudflare Pages 部署 bb09c684。[图书馆入口](https://ncu-qianhu.pages.dev/?v=243&cam=library_door)及 index-qp7I51lJ.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v243-motion-windows@4c35dd9c 与 main@7f1b18aa。构建退出 0，脚本散列 2AC5B3A6757BAB06DC3155A7E28CAE690DA0719A4D1616D52006F2ADCBFFDFF8。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52122963254)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52122963115)，需跟进连续急转、伞沿接触和真机负载。

# v243 人物近景与快速移动窗景 · 2026-12-27 22:28 北京时间

电脑 Codex，codex/v243-motion-windows 基于已 fetch 核对的 origin/main@d9a31ec5。接续 v242 肢体交叠、窗景延迟和手机性能。v242 的手机截图、整周模拟已通过。

- src/characterAppearance.js、characters.js、motion.js 调整眼球与头部材质识别、视线节奏、骨架收臂及伞柄握持。src/interiors.js、player.js、routines.js 处理近身避让，隐藏者跳过骨骼更新，保留行程模拟和座位交互。
- src/doorViews.js、windowViews.js 随相机位移调整门厅更新节奏，按约 36 米的参考平面重投影整排窗格，超出留边或天气变化时重绘。低画质门外远窗像素每次少约 57%，进屋恢复原分辨率。
- tools/verify-body-shape.mjs、verify-v200.mjs、verify-v241.mjs 增加手腕、伞柄、快速横移及纹理尺寸校验。任务、变更、实景依据、已知问题和路线同步更新。
- npm run build 退出 0，index-qp7I51lJ.js，public 和 dist 无单文件达到 25 MB。v156、v159、v160、v200（26 项）和两套模型四种体型通过。每套骨架各取 32 帧，最大手腕横向偏移男 27.8→22.5 厘米、女 20.7→17.8 厘米。正窗和侧窗每秒 2.7 米横移模拟各 60 步，含首帧各完整渲染 5 次。
- Chromium 桌面白天、手机模拟夜雨复查五处入口。肩宽修正后复跑手机夜雨和骨架检查。预览像素减少不等于真机帧率增幅。下一步核实高密度伞沿、贴窗近树、真机热负载。
- GitHub 开发分支、main、正式站和部署 ID 待推送后核验。接手先查顶部发布记录与 Actions 深度测试，保留左右手和两种窗墙方向回归。

# v242 上线核验 · 2026-12-27 22:12 北京时间

电脑 Codex，codex/v242-release-notes 基于 main@e6d073f1，核实正式站及测试状态。北京时间 2026-12-27 22:12，[v242 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52120771917)成功，提交 e6d073f1，Cloudflare Pages 部署 8e4ca06b。[图书馆入口](https://ncu-qianhu.pages.dev/?v=242&cam=library_door)及 index-Ddmjn1Kz.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v242-continuity@6af20cd2 与 main@e6d073f1。构建退出 0，脚本散列 1259C5E835291144D186DEDB7B972B8EA2381C92FA887F7CAA4A6178EC1B396D。刚切换时一次响应散列不符，之后两次独立请求均与本地一致。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52120771920)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52120771881)，需跟进连续急转、伞沿接触和真机负载。

# v242 交会动作与窗景连贯性 · 2026-12-27 22:10 北京时间

电脑 Codex，codex/v242-continuity 基于已 fetch 核对的 origin/main@c47aecdb。目标是排查 v241 同类面部、窗景和人群穿插问题。

- src/characters.js、motion.js、player.js、routines.js 调整发肤和眼睛反射、动作速率与交会转肩。对向行人重叠时收步，门口按相对速度预判，换侧先横移，忽略传送速度。夜雨双端重现入馆读者遮挡镜头并阻碍离场。读者、访客及用餐者在玩家占用落点时等待，未在场者不参与推挤。
- src/main.js、doorViews.js、windowViews.js 将映射后的门洞相机传给窗景渲染，恢复室外剔除状态，复用纹理并限频。缺少锚点时保留静态兜底。
- tools/verify-v200.mjs、verify-v241.mjs 增加左右斜穿、实时窗格和图书馆过门检查，QA_RAIN=1 可复查夜雨。同步任务、问题、路线、变更和实景依据。
- npm run build 退出 0，index-Ddmjn1Kz.js，public 与 dist 无单文件达到 25 MB。两套模型四种体型回归通过。行为 24/24，含晴雨各 30/60/100 人窄门模拟。快速斜穿此前最近约 0.59 米，调整后两侧均约 1.18 米，慢速约 0.82 米，均为中心间距。
- 双端 Chromium 白天复查五处门厅，最终构建夜雨复查图书馆并双向通过五处门，手机为 390×844 模拟。外墙锚点仍为估算，预览可能滞后。继续检查突变方向、伞沿交叠和真机负载。
- GitHub 开发分支、main、正式站和部署 ID 待提交后核验。接手先看顶部发布记录与 Actions 长测，保留两套门窗相机坐标系。

# v241 上线核验 · 2026-12-27 21:15 北京时间

电脑 Codex，codex/v241-release-notes 基于 main@704169f5，核实正式站及测试状态。北京时间 2026-12-27 21:15，[v241 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52114010269)成功，提交 704169f5，Cloudflare Pages 部署 0a3ba5c7。[图书馆入口](https://ncu-qianhu.pages.dev/?v=241&cam=library_door)及 index-DS0TLh2t.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v241-entrance@fb488a3c 与 main@704169f5。构建退出 0，脚本散列 856A6898B550EA3E3BFE36DCB418B4C1AF0A0E51A09B46DA28D7C594A0113175。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52114010264)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52114010283)，需跟进夜雨窗景、斜向抢道和真机负载。

# v241 人物近景与入口修复 · 2026-12-27 21:14 北京时间

电脑 Codex，codex/v241-entrance 基于 origin/main@24c8d273，两次 fetch 核对，未合并仅历史 v17 和截图。任务为复现用户入口截图，修复并排查相似问题。v240 回归、整周和手机截图通过，长测另查。

- characters、bodyShape 避免在归一化短整数属性上重算法线，保留非躯干部位的平滑表面。characterAppearance 按模型鼻梁深度调整镜架。doorViews、landmarks、interiors 用连续窗景与整幅玻璃预览，临时隐藏重叠门框，保留地垫。routines 增加门口择侧与让行。更新管理和参考文档。
- npm run build 退出 0，index-DS0TLh2t.js，无超限文件。verify-body-shape 复现男女头部旧算法分别 646 和 668 个异常顶点，新算法两模型四体型均通过。verify-v200 通过 19 项。verify-v241 双端模拟复拍人物与五处入口，发现镜框和门槛问题后修正，最终构建重拍图书馆并复测五处正向进出。stability 加入模型与入口检查。
- 目标 codex/v241-entrance、main 待推送并用 ls-remote 核对，正式站上次为 v240，部署 ID 待确认。下一步查后台稳定性与截图。门外窗景仍是静态近似，真机性能及动态人群挤压待验证。用户截图不提交。

# v240 上线核验 · 2026-12-27 19:58 北京时间

电脑 Codex，codex/v240-release-notes 基于 main@708ec718，核实正式站及测试状态。北京时间 2026-12-27 19:58，[v240 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52104932900)成功，提交 708ec718，Cloudflare Pages 部署 dfb6a2f5。[图书馆入口](https://ncu-qianhu.pages.dev/?v=240&cam=library_door)及 index-BQ3jJBRs.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v240-library@084e1e0e 与 main@708ec718。构建退出 0，脚本散列 5C9C8A7D3B19A35885874BFAB1358899E6CAFE41E3E04E905F58817DC2B40437。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52104932891)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52104932954)，需跟进食堂高峰吞吐、玩家挡门、高层实拍和真机验证。

# v240 阅览层资料柜与梯口分流 · 2026-12-27 19:56 北京时间

电脑 Codex，codex/v240-library 基于 origin/main@9896824e，两次 fetch 核实，未合并仅旧 v17 和截图。v239 后台五项通过。目标为高层布局、密集挡门与手机减负。

- publicRooms 依据实验十三增加分格资料柜及碰撞、接触阴影和导览。interiors 回收独占标牌图集。crossFloorReader 将下梯、分流、候位和找座分开，满座时不继续占用轿厢。更新参考、任务、路线、问题及发布说明。
- npm run build 退出 0，入口 index-BQ3jJBRs.js，未发现超限文件。扩展 verify-v237，双端重放九楼三名行人挡路、两席占用、解除阻挡后找座和同乘到十七楼，核对资料柜与十块标牌单批。verify-v238 空梯及返程调度通过。手机为 390×844 模拟。
- 开发分支和 main 待推送及 ls-remote 核对。正式站上次为 v239，本次部署 ID 待确认。跟进后台测试、长队双向流动及真机负载。柜体位置推定，不提交私人原片。

# v239 上线核验 · 2026-12-27 13:44 北京时间

电脑 Codex，codex/v239-release-notes 基于 main@6cc39635，核实正式站及测试状态。北京时间 2026-12-27 13:44，[v239 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52064389609)成功，提交 6cc39635，Cloudflare Pages 部署 726c845c。[图书馆入口](https://ncu-qianhu.pages.dev/?v=239&cam=library_door)及 index-BC6QW0uq.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v239-library@a4f3e145 与 main@6cc39635。构建退出 0，脚本散列 8F47FEDAD757DA5D0B020AFCD6F0C9175183B1456112AF11F1F1EE3FDB1BCCB1。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52064389635)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52064389641)，需跟进食堂高峰吞吐、玩家挡门、高层实拍和真机验证。

# v239 阅览桌距和候梯通道 · 2026-12-27 13:43 北京时间

电脑 Codex，codex/v239-library 基于 origin/main@2d3b1c19，两次 fetch 核对，未合并仅旧 v17 及截图。v238 整周与手机截图通过，其余待核对。本轮目标为高层分区、候梯通行与手机负载。

- publicRooms 统一桌位坐标、阴影和导览，调整高层东侧长桌与读者，同步增加候梯标线。interiors 合批窗框并在缓存换出时回收独占的导览纹理。crossFloorReader 让空梯连续接近呼叫层，passages 在候梯时留出横向下客通道。参考、任务、问题、路线及更新记录已补充。
- npm run build 退出 0，index-BC6QW0uq.js，无超限文件。扩展 verify-v237 和 verify-v238，双端门前候梯经十三至十七层、空梯上下行和返程调度通过。检查东区画面、十二席和五窗三十件单批次。手机为 390×844 模拟，未测真机。
- 目标 codex/v239-library、main，待推送及 ls-remote 核实。正式站上次核验为 v238，部署 ID 待确认。接手跟进后台长测和五楼多人挡门，桌位未实测，原片不入库。

# v238 上线核验 · 2026-12-27 13:38 北京时间

电脑 Codex，codex/v238-release-notes 基于 main@f53fec23，核实正式站及测试状态。北京时间 2026-12-27 13:38，[v238 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52063831498)成功，提交 f53fec23，Cloudflare Pages 部署 6353e2c9。[图书馆入口](https://ncu-qianhu.pages.dev/?v=238&cam=library_door)及 index-DW0ghEen.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v238-library@82bfca7d 与 main@f53fec23。构建退出 0，脚本散列 B842E2463337ACC5CF8F3028CBCA7D3CCD621E1C474708635FCEE3EA9FEED94B。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52063831433)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52063831442)，需跟进食堂高峰吞吐、玩家挡门、高层实拍和真机验证。

# v238 阅览层与返程接人 · 2026-12-27 13:37 北京时间

电脑 Codex，codex/v238-library 基于 origin/main@66996e75，已 fetch 核对两次，仅历史 v17 和截图未合并。v237 后台五项通过。本轮目标为高层分区、多人返程与手机减负。

- publicRooms 调整西排矮架和碰撞，导览读同一批家具坐标，手机减小导览纹理、精简家具细节。crossFloorReader 按方向与剩余站点接候梯读者，乘员上车后再出发。更新参考、任务、路线、问题与版本记录。原片不入库。
- 构建退出 0，index-DW0ghEen.js，未发现超限文件。verify-v237 双端浏览器通过九楼外呼、停十三至十七层、取消与超时，复核导览、窗边书架画面。390×844 手机模拟十七层静态家具 14 批 656 件。verify-v238 调度测试覆盖同向、反向、已越过和玩家同行，加入 stability。
- 待推送 codex/v238-library、main 并用 ls-remote 核对。正式站上次为 v237，v238 部署 ID 待确认。下一步查截图及后台长测。未测真机帧率，楼层用途有校方证据，家具坐标暂为推定。接手关注读者挡门与重复换层。

# v237 上线核验 · 2026-12-27 10:06 北京时间

电脑 Codex，codex/v237-release-notes 基于 main@042b02fc，核实正式站及测试状态。北京时间 2026-12-27 10:06，[v237 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52042027078)成功，提交 042b02fc，Cloudflare Pages 部署 ce0370d3。[图书馆入口](https://ncu-qianhu.pages.dev/?v=237&cam=library_door)及 index-Byo0Hx6A.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v237-library@1a66de41 与 main@042b02fc。构建退出 0，脚本散列 EEC7F855819AB0AF72D98C0085160E4E4BD4059CD79BEBAB2822A64C9289F3DD。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52042027082)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52042027089)，需跟进食堂高峰吞吐、玩家挡门、高层实拍和真机验证。

# v237 中途叫梯和高层阅览 · 2026-12-27 10:05 北京时间

电脑 Codex，codex/v237-library 基于 origin/main@531cb7e0。两次 fetch 核对，未合并仅旧 v17 及截图。本轮目标为玩家外呼、读者停站、高层布局与手机减负。

- crossFloorReader、passages、index.html、style.css 增加可取消的外呼。先让读者离开，顺向插站，反向等空梯。publicRooms、interiors 沿用实验十三分区，新增带碰撞的站读台与书册，手机仅合并相同材质参数的纯色静物。五份管理及参考文档记录依据与待查问题。
- npm run build 退出 0，入口 index-Byo0Hx6A.js，无超限文件。verify-v237 接入 stability。独立验证直达途中插站与反向等待。桌面与手机模拟均通过九楼叫梯、取消、同乘经十三至十七层、超时和离开释放，已检查两端窗边视图。手机模拟十七层 153 个纯色实例，未测真机帧率。
- 目标分支 codex/v237-library 和 main 待推送及 ls-remote 核实，正式站仍为 v236，部署 ID 待确认。接手先查发布和长测，跟踪食堂吞吐、弱机连续切层及挡门。高层家具为推定，勿作实测或提交原片。

# v236 上线核验 · 2026-12-27 09:57 北京时间

电脑 Codex，codex/v236-release-notes 基于 main@0301c3b9，核实正式站及测试状态。北京时间 2026-12-27 09:57，[v236 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52041075693)成功，提交 0301c3b9，Cloudflare Pages 部署 6a3c5561。[图书馆入口](https://ncu-qianhu.pages.dev/?v=236&cam=library_door)及 index-BDm5LtMY.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v236-library@9feb4cee 与 main@0301c3b9。构建退出 0，脚本散列 5683AA401D0E4ECD34B2972260A8E36F353E6E0193D6CA7358C118898DF17CDD。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52041075675)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52041075692)，需跟进食堂高峰吞吐、中途叫梯和真机验证。

# v236 玩家同乘与高层陈列 · 2026-12-27 09:56 北京时间

电脑 Codex，codex/v236-library 基于 origin/main@549b835a，两次 fetch 核实，未合并仅旧 v17 与截图。目标为玩家加入读者同向行程、迁移实验十三高层陈列和家具遮蔽，降低指示灯绘制量。v235 整周和手机截图通过，长测待核实。

- crossFloorReader 和 passages 合并玩家与读者停站、进门留梯、靠站保留视角。publicRooms 增加柜体和碰撞、接触阴影、灯带与导览，避免逐帧重复修改灯具，八格中仅当前格绘制发光面。CAMPUS_REFERENCE、TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG 记录依据和后续事项。
- 新增 verify-v236 并接入 stability。npm run build 退出 0，入口 index-BDm5LtMY.js，无超限文件。双端实测五楼进梯后在九、十三、十七楼停靠，读者随站下梯，玩家成功返回门厅。复查手机首轮画面时发现门板几乎占满视野，已调整同乘站位和自绘导览，双端复测通过。手机为 390×844 模拟，未测真机。
- 待推送开发分支和核实主干，目前已核实正式版本为 v235。下一步核对上线脚本与后台回归。尚无运行中拦梯，高层布局和梯内导览为示意，原片不公开。

# v235 上线核验 · 2026-12-27 09:47 北京时间

电脑 Codex，codex/v235-release-notes 基于 main@20807bbd，核实正式站及测试状态。北京时间 2026-12-27 09:47，[v235 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52040022098)成功，提交 20807bbd，Cloudflare Pages 部署 d4dff741。[图书馆入口](https://ncu-qianhu.pages.dev/?v=235&cam=library_door)及 index-DSo8WLYx.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v235-library@050b6b9d 与 main@20807bbd。构建退出 0，脚本散列 CB12928D4003098F4E0C045A1B7DBA3B2E04F7D705CFAE8C289106C33D9BF62A。双端快速测试记录见下。
- 仅更新 HANDOFF、TASKS、CHANGELOG，交接分支与主干待推送后核对。下一步查看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52040022101)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/52040022109)，需跟进食堂高峰吞吐、玩家与读者同乘和真机验证。

# v235 双人同乘和期刊展示 · 2026-12-27 09:45 北京时间

电脑 Codex，codex/v235-library 基于 origin/main@5c414ff。两次 fetch 核实远端，仅旧 v17 和截图分支未合并。接续 v234，改进同乘、室内陈列与低档负载，排查食堂接续失败。v234 双端 120 分钟、整周和手机截图通过，arrivals 在第 4 路点受阻。

- crossFloorReader、passages 实现五楼同向双人上行、左右站位和逐站下客，楼层灯显示读者行程。publicRooms 使用六款自绘封面图集，低档不生成逐本书体。routines 统一食堂东侧单通道的占用周期。CAMPUS_REFERENCE、TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG 记录示意和风险。
- npm run build 退出 0，入口 index-DSo8WLYx.js，无超限文件。verify-arrivals 桌面和模拟手机、verify-week-routing 四组通过。扩展 verify-v233 检查同乘步数与轿厢通行权，手机模拟 67 步同乘，七次归还，两人间距最小 0.94 米，九、十三、十七楼分别为 625、616、625 个静态合批实例。桌面同样通过，同乘和归还统计一致。
- 同名开发分支待推送并以 ls-remote 核验。目前核实正式版 v234，下一步核实部署与新一轮 CI，重点复查食堂通道和长测。高层与期刊为示意，返程分别呼梯，玩家独立选层。真实手机及繁忙期吞吐待测。

# v234 正式发布核验 · 2026-12-26 13:09 北京时间

电脑 Codex，codex/v234-release-notes 基于 main@2e28753。目标为核对上线结果和后台任务。北京时间 2026-12-26 13:09，[v234 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51900942308)成功，发布提交 2e28753，Cloudflare Pages 部署 cca9f4a7。[图书馆入口](https://ncu-qianhu.pages.dev/?v=234&cam=library_door)及 index-Bx0i0nqF.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v234-library@064d301 和 main@2e28753。最终 npm run build 退出 0，桌面与模拟手机各完成 15 次运送、7 次归还，复看十三楼和十七楼。脚本散列 56D0E44ACD6CEF3F487DA44D27CAB86F513064BFA6B24FDB66DA2FC6EDA7F3D8。
- 仅补 HANDOFF、TASKS 和 CHANGELOG，跳过重复部署，交接分支和主干待推送后用 ls-remote 核验。接手核对[整周及双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51900942311)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51900942231)。仍需实测高层、真机和玩家同乘，复查食堂回收路线及高峰候梯。

# v234 多人借阅与电梯 · 2026-12-26 13:07 北京时间

电脑 Codex，codex/v234-library 基于 origin/main@d090b2e。两次 fetch 核对，未合并仅旧 v17 与截图。目标是将跨层读者扩展为两人，改进候梯、高层和低档表现。v233 整周和手机截图通过，arrivals 回收前拐点失败，长测待确认。

- crossFloorReader、interiors 维护两套读者身份与单轿厢队列，按呼叫顺序空梯调层，先出后进，目标层错开，保留玩家选层。publicRooms 参考实验十三的分格柜增加期刊架、标识与碰撞，压缩低档立体书脊。routines 为回收前拐点增加可行绕行，保留到台还盘检查。CAMPUS_REFERENCE、TASKS、CHANGELOG、ROADMAP、KNOWN_ISSUES 同步依据和风险。
- npm run build 退出 0，入口 index-Bx0i0nqF.js，无超限单文件。扩展 verify-v233 逐步核对两人和队列，手机模拟各访问三层、完成 4 和 3 次归还。九、十三、十七楼的静态合批实例分别为 655、631、655，上版均为 695。verify-week-routing 四组、verify-arrivals 双端通过，未复现原 CI 卡点。桌面与模拟手机均完成 15 次运送，两位跨层读者同层最小间距约 1.03 米，队列峰值 2。
- 待推送同名开发分支并核对远端引用。当前核实正式站 v233。下一步核实新部署及后台测试，特别关注 arrivals、玩家堵门和真机负载。尚无多人同乘，平面与期刊架位置是示意，原片不公开。

# v233 正式发布核验 · 2026-12-26 11:19 北京时间

电脑 Codex，codex/v233-release-notes 基于 main@1990eb2。目标为核对上线结果和后台任务。北京时间 2026-12-26 11:19，[v233 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51889424505)成功，发布提交 1990eb2，Cloudflare Pages 部署 1d531da0。[图书馆入口](https://ncu-qianhu.pages.dev/?v=233&cam=library_door)及 index-BlQsJwTL.js 均为 HTTP 200，脚本 SHA-256 与本地一致。

- 已用 ls-remote 核实 codex/v233-library@05b93ad 和 main@1990eb2。最终 npm run build 退出 0，调整分类牌后桌面和模拟手机再次各完成四次跨层借还，复看九楼和十三楼。脚本散列 CCA1D850F34797B2C28E2643B4A239CCE115E7127DB3FDB33ECD8242F0C2DA65。
- 仅补 HANDOFF、TASKS 和 CHANGELOG，跳过重复部署，交接分支和主干待推送后用 ls-remote 核验。接手核对[整周及双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51889424399)与[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51889424429)。仍需实测高层、真机和多人调度，勿把单名读者的流程等同全体通勤。

# v233 高层阅览与跨层借还 · 2026-12-26 11:17 北京时间

电脑 Codex，codex/v233-library 基于 origin/main@2d3cf8b。两次 fetch 核实，未合并仅截图及旧 v17。v232 整周和手机截图已通过，长测待确认。本轮目标是迁移十三轮实验的分层布置，打通自主跨层阅读，减轻手机绘制负担。

- publicRooms 和 libraryReaders 根据实验十三 upper.js 分开高层桌组，独立阅览位有单独的预约，五楼保留旧通勤路径。低档压缩书脊和书标，非通勤楼层的座椅合批。CAMPUS_REFERENCE、TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG 记录依据与限制。
- crossFloorReader、interiors、passages 复用同一人物和图书，五楼西排取书，轮流前往九、十三、十七楼选座，再回五楼。离屏推进状态和路点，只挂载所在层，离馆暂停。层间计时，尚无多人轿厢调度，玩家堵住必经处会等候。高层布局示意，未引入私人原片。
- verify-v233 加入 stability，双端模拟各通过三次跟随、一次留守五楼，含占座改选和切换恢复。桌面每层静态实例 1005、手机模拟 695，三个目标层一致。驻留家具缓冲分别 4、2 层，仍保留房间对象，不代表真机帧率。另测模拟手机原有五层借还和四组改道通过。复看九楼与十三楼后将书架分类牌前移。npm run build 退出 0，入口 index-BlQsJwTL.js。
- 开发分支待推送并以 ls-remote 确认，当前核实线上 v232。下一步核对正式入口与部署编号，跟进整周、截图与长测，复查真机和多人混行。

# v232 上线核验 · 2026-12-26 11:10 北京时间

电脑 Codex，codex/v232-release-notes 基于 main@8c699bf。目标为核实发布并交接。北京时间 2026-12-26 11:09，[v232 正式发布](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51888363261)成功，提交 8c699bf，Cloudflare Pages 部署 7bddf485。[图书馆入口](https://ncu-qianhu.pages.dev/?v=232&cam=library_door)及 index-BDPyW9eQ.js 均为 HTTP 200，脚本 SHA-256 与本地构建一致。

- 已用 ls-remote 核实 codex/v232-library@231596e 及 main@8c699bf。npm run build 退出 0，补充桌面四景和模拟手机三景均无控制台或网络错误，另见下条五层借还记录。实测入口散列 07AA13891ECDFEE94AF485756B237A635F6255144903A6F4DA81C0C9D8BF499F。
- 仅更新 HANDOFF、TASKS、CHANGELOG，跳过重复部署。待推送同名交接分支并快进 main，推送后核对远程引用。接手先看[整周与双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51888363151)和[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51888363147)，未完成前勿标记通过。真实手机、室内实测及跨层借还待验证，私人原片留本地。

# v232 图书馆细节与通勤 · 2026-12-26 11:08 北京时间

电脑 Codex，codex/v232-library 基于 origin/main@34377ea，两次 fetch 核实，未合并仅 v17 历史分支和 ci-shots。目标是继续迁移十三轮图书馆实验、处理 v231 到楼折返问题。

- libraryEntrance、publicRooms 参照实验十三的 east 和 upper 做雨棚承托、灯带、分格书架、窗饰与桌面。libraryReaders 增加查找动作、阅读时长差异和高层三本轮换。routines 调整到楼停留与寻路重试，verify-week-routing 增加防折返断言。
- CAMPUS_REFERENCE、CHANGELOG、TASKS、ROADMAP 和 KNOWN_ISSUES 记录依据与后续安排。沿用校方公开用途，尺寸与室内陈设为示意。实验素材不公开。读者仍为同层活动，未测真实手机。
- npm run build 退出 0，入口 index-BDPyW9eQ.js，单文件小于 25 MB。立面、v160、四组改道通过。桌面中档和模拟手机低档 verify-v231 均通过，五个楼层各两人完成借还、玩家占座后改选并恢复首层。已看九楼取书、坐读与手机入口，手机三景通过。
- 开发分支与 main 待推送并用 ls-remote 核验。当前已核验线上为 v231，下一步核对 v232 发布入口和部署编号，跟踪整周、双端长测和截图。勿把模拟手机结果当真机数据。

# v231 正式发布核验 · 2026-12-26 10:40 北京时间

电脑 Codex，codex/v231-release-notes 基于 main@6193cc3。目标是完成发布核验、排查整周测试漏记与交接。v231 于北京时间 2026-12-26 10:25 正式部署，发布提交 6193cc3，Cloudflare Pages 部署编号 ca0fad73。[正式站](https://ncu-qianhu.pages.dev/?v=231)首页和入口 index-CYodAqXc.js 均返回 HTTP 200，脚本 SHA-256 与本地构建一致。 GitHub 的[发布工作流](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51883687807)成功。实测散列 255898A015873F0A723795DF0642F860BC531AEB2A17A59E9B9858542B0F1C3C。

- 已用 fetch 及 ls-remote 核实 codex/v231-library@484bbba 与 main@6193cc3。[图书馆门前直达](https://ncu-qianhu.pages.dev/?v=231&cam=library_door)也已核实 HTTP 200 且入口文件匹配。本次只修测试和文档，使用 [skip ci]，不重复部署。待推送同名交接分支并快进 main，推送后用 ls-remote 核对两端。
- HANDOFF、CHANGELOG、TASKS 记录实测结果，KNOWN_ISSUES 追踪[稳定性检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51883687843)。手机截图与[步行、人群、读者、楼梯等回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51883687843/job/160408784795)成功。[整周仿真](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51883687843/job/160408784642)报桌面首日 55/60、第三日 59/60，其他五天 60/60。手机整周在该任务中未执行。不能将部署成功理解为整周测试通过。
- tools/verify-campus-week.mjs 从每 20 步改为每步检查当日新入楼、异常坐标与寻路失败，保留身份人数及全员入楼断言。压缩课表下迟到者可能只停一帧。对同一次仿真计数，桌面首日原采样 54/60、逐步 60/60，模拟手机第七日原采样 8/24、逐步 24/24。该对照能证实漏记机制，不能证明所有历史失败均由此造成。
- 本地同场采样对照后，独立运行修改后的 node tools/verify-campus-week.mjs 退出 0，连续七天每天桌面 60/60、模拟手机 24/24。两次本地结果一致。node tools/verify-week-routing.mjs 四组通过。ROADMAP 和 KNOWN_ISSUES 补充复查迟到者进门后立刻折返的行为。按发布提交跟进[全景截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/51883687953)与双端 120 分钟长测，另需实际手机验证。勿将私人原片和被忽略的离线实验包上传。

# v231 图书馆正式版接入 · 2026-12-26 10:24 北京时间

电脑 Codex，开发分支 codex/v231-library，基于 origin/main@7f3ab3d。目标是将图书馆离线实验中可公开的场景与行为迁入正式模拟器。两次直连 fetch 核实主干未变，未合并仅旧 v17 与截图分支。保留前十三轮本机交接，不同步被忽略的实验文件、图片或私人航拍。

- landmarks、libraryEntrance、libraryCourt 完成东入口竖幅、局部玻璃和雨棚、台阶扶手与碰撞、四株树池乔木。详见 CAMPUS_REFERENCE。保留旧窗心及五级台面。
- index、style、passages、main、publicRooms、windowViews、audio、roomActivities 和 interiors 接入首层、五、九、十三、十七楼。靠近电梯可点选或用方括号键切换目的地，默认首层往返五楼。上层平面与楼高估算，楼梯只到五楼。lighting、roomLight 改为室内和门窗绘制时切换到同天气天空，绘制后恢复室外反射，修复中画质发黑。
- libraryReaders、motion、study 实现各层各两名读者的寻书、持书、选座、翻页与归还。离层缓存暂停，原跨层通勤仍然独立。routines 调整长途途中改道，增加 verify-week-routing、verify-v231、verify-room-light 并接入双端稳定性工作流。
- npm run build 退出 0，入口 index-CYodAqXc.js。调整前后分段复测。桌面中档和手机模拟低档固定 6 景各通过，发现局部反射导致高层异常后修正，最终双端选层和借还复测均通过。每端 10 名新读者均完成归还，每层另测玩家占座改选、首层恢复，检查九楼坐读和取书画面。原 reader-trip、静态立面、v160、v230、分档途中改道、灯光恢复通过。未测手机真机，整周实际校园回归和长测待后台核验。
- 开发分支将推送至同名远端并用 ls-remote 校验，正式合并和部署编号待核验。此前正式站 v230。后续先查新提交的稳定性工作流并对比 v230 整周失败记录，勿把合成测试当作全量通过。切勿将 .ci-shots/library-lab 放入 public。

# 图书馆实验十三 · 2026-12-25 20:30 北京时间

电脑 Codex，v230，codex/library-thirteen，基于本机 codex/library-twelve 和历次离线实验。直连 git fetch origin --prune 核对 origin/main@7f3ab3d，未合并仅旧 v17 及截图分支。本轮目标为查找可重建的 4K 原片、提升馆体与人物真实感并扩展自主借阅。本机离线成果在 .ci-shots/library-lab/thirteen/，按本轮要求暂不上线。未推送、未部署预览、未合并，正式站和生产代码未改。实验未随分支同步，勿删除本机历次目录或公开上传含私人航拍及校方素材的成果。
- research/README.md、selected.json 记录新增校方环境图 9 张，散列核验通过，7 张长边至少 3840，其中 5 张至少 4096。没有取得可标定的馆体 4K 连续多角度原片。architecture.js、east.js、grove.js、sky.js、details.js 加强入口构件、枝干树冠和晨昏天光。indirect.js 补高层遮挡。三机位局部立面 RGB 平均绝对误差仍为 24.74，西面贴图与局部高斯沿用，未重新训练。
- 依据南大开放通知 https://www.ncu.edu.cn/info/1046/229641.htm 区分学科文献阅览室。upper.js、tower.js、room.js、service.mjs、reading.js、walk.js 实现首层及五、九、十三、十七楼同层选书、找座、阅读与归还。高层按层独立保存、离层暂停。修正误用首层座标和玩家占位反复选座。app.js、page.py 提供切层和跟拍。viewer.html 可直接打开，floor9.webp 含九楼实际场景 156 帧双倍速跟拍，history.jpg 和 comparison.png 为历次对照，Qianhu-XIII.zip 已校验。
- 独立 node build.mjs、桌面 Chromium、npm run build 均退出 0，生产入口 dist/assets/index-DTwHedLF.js，仅校验基线。levels13.mjs 逐层各 120 秒，共 10 名移动读者 29 次归还、零重复占座，5 次占座改选通过。motionProbe.mjs 独立握点及书页探针通过。indoor13.mjs 在 1280 与 390 宽度各 48 组图像解码和布局通过，另测进出、门禁、书架碰撞、状态续接和跟拍暂停。390 为模拟视口，手机真机帧率未测。
- 下轮优先取得有权使用且可标定的塔楼环绕原片、室内实测和窗外全景，再验证跨楼层路径、混行拥堵、手指与书页接触。当前仍为估算平面、分区寻路与近似光照。重建与复核需要本机上级实验数据和依赖，打开离线版只需 viewer.html。

# 图书馆实验十二 · 2026-12-25 20:06 北京时间

电脑 Codex，v230，codex/library-twelve，承接本机第十一轮。直连 fetch 核对 origin/main@7f3ab3d，未合并仅旧 v17 和截图分支。目标是核实 4K 来源、改进外景与日照、打通取阅归还。仅维护交接和 .ci-shots/library-lab/twelve/，未推送或部署，正式站未改。
- sources.json、index.json 记录 89 份校方候选，含 8 张宽 4000 像素的环境照，排除新实验大楼。四条商用航拍页面标明 3840×2160，未取得原片。east.js、architecture.js、details.js 细化窗格、树冠、蕨类和日照。indirect.js 更新分区三次漫反射和人体简化遮挡。西墙默认沿用十轮，十一轮融合可切换。三机位立面色差均值 24.91 → 24.74，远景采集后另补入口枝叶和椅背修正。
- service.mjs、room.js、reading.js、tower.js 和 app.js 新增两名首层分区寻位、持书坐读和原位归还的读者，修正椅背朝向，保留原有行人和定点读者。viewer.html 点「跟随借阅」，journey.jpg 为场景截图，cycle.webp 为简化场景双倍速动作。Qianhu-XII.zip 含私人及校方衍生物，仅本机研究，勿上传或清理历次实验。
- 独立构建和 ZIP 校验通过，未执行正式网站生产构建。中断后分开复测，修正旧握点断言把未持书行人也算入的问题。regression12.mjs 在 1280 / 390 宽度各 45 组对照、纹理、楼层和通行通过。桌面另测握点、归还和改位。full.mjs 从初始状态模拟 110 秒两人各完成两次，网页续跑 110 秒每人新增三次归还。
- 待解决楼层实测、4K 环绕原片、跨层寻路、拥堵和手指接触，光照为近似，手机真机性能未测。下轮先在原机位检查持书绕行与座位改选。

# 图书馆实验十一 · 2026-12-22 23:42 北京时间

电脑 Codex，v230，codex/library-eleven，承接本机第十轮。直连 fetch 复核 origin/main@7f3ab3d，未合并仅旧 v17 和截图。目标为原片融合、书库实景、渲染与取阅交互。仅改交接和本机 .ci-shots/library-lab/eleven/，未改正式站，未推送、未部署。
- sources.json、index.json 收录 82 份校方候选，23 份长边至少 1500 像素，含无关题材。053 书库 1728×1296 无楼层标定。stackroom.js、tower.js、walk.js 在九楼示意金属书架、色带玻璃门与碰撞、即时平面反射。非精确复原，未测真机帧率。
- fusion.py 从 960×544 原片重新对齐 21 帧，app.js 可关闭融合恢复旧西墙。三机位误差 21.50 / 25.36 / 27.87，均值从 24.87 至 24.91，未整体改善。无新高分辨率标定航拍。
- reading.js、architecture.js、room.js 提供两位固定读者肩肘腕解算、开书翻页归架和时间轴。probe.mjs 20 Hz 取放采样两人最大握点误差 3.9 和 8.1 毫米，不代表手指表面接触。四位走动读者仍独立选点，五分钟完成 75 次，无同目标冲突。stage.js 用同一动作单独布光渲染 96 帧 interaction.gif。
- 独立 build.mjs 构建通过，未跑正式站构建。Chromium 软件渲染 1280 / 390 宽度各 42 组图像解码、布局、纹理切换、局部高斯、楼梯与进出回归通过。 桌面另测玻璃隔断、门感应通行、书架阻挡、让行及归架通过。viewer.html、comparison.png、reading.jpg、light.jpg、Qianhu-XI.zip（CRC 通过）含私人及校方衍生资料，仅本机研究，保留历轮目录。
- 后续优先补充原始高清视频和馆内实测尺度，修正窗端过亮、遮挡及翻页手指动作，再让移动读者到架取书。勿将本地实验打入生产包。

# 图书馆实验十 · 2026-12-22 23:25 北京时间

电脑 Codex，v230，codex/library-ten，从第九轮工作区接续。直连 fetch 核对 origin/main@7f3ab3d，未合并分支为旧 v17 及截图。目标为实景资产、材质光照、人物自主决策和历轮对照。仅维护交接和本机 .ci-shots/library-lab/ten/，未改正式网站、未推送或部署。
- sources.json、index.json 记录校方网页和 28 份候选（含无关题材）。校方建筑摄影 002 书架图 1264×948 用于书脊与端板参照，楼层未标定。room.js、architecture.js、details.js、app.js 补书架、叶片与分枝、楼板材质和反射，indirect.js 加桌架简化遮挡。应用原有航拍，未获得新的标定航拍。
- crowd.mjs 首层四人按需求、距离、目标占用选点，遇阻让行或重新选择。simulate.mjs 和 routes.mjs 五分钟模拟到达 75 次，同点争用 0，最小中心距 0.84 米。routes.html 已验证暂停和拖动。非全馆寻路，查阅仍为站姿。人体未参与全局光遮挡。
- 独立 build.mjs 构建通过，未运行正式站生产构建。Chromium 软件渲染 1280 和 390 宽度各 39 组对照解码、布局、局部高斯、楼层和楼梯回归通过，桌面另测让行、到架、改选、九楼书架碰撞通过。 三机位立面误差 21.48 / 25.25 / 27.89，均值 24.87 与九轮一致。最后移除旧树悬空枝条后重拍入口和正面，历史立面对照取自移除细枝前。手机真机帧率未测。
- 本机 viewer.html 勾选自主读者，routes.html 查看轨迹。Qianhu-X.zip 通过 CRC，含私人衍生和校方资料，仅本地研究，不上传。保留历史与当前实验目录。下一步补实测尺度和多角度玻璃，改进树形、楼层亮度和读者手部交互。

# 图书馆实验九 · 2026-12-22 23:10 北京时间

电脑 Codex，v230，codex/library-nine，继承本机第八轮，直连 fetch 核对 origin/main@7f3ab3d。仅修改交接和本机 .ci-shots/library-lab/nine/，未推送、未部署，正式站未改，未运行生产构建。
- 目标为改进光照、植被、建筑、室内与人物。index.json、pages.json 索引 46 张校方候选图（含无关题材），045 作书架条灯参考。README.md 附楼层用途依据，无新标定航拍。indirect.js 按楼层和天气近似三次漫反射，未计算动态遮挡。details.js 增补树冠、窗框和窗台。room.js 加共享桌、书架和两名沿固定通道避让、停留的读者。布局估算，人物活动需手动开启。
- build.mjs 独立构建及截图完成。comparison.png 和 metrics.json 对比三机位，立面平均颜色误差八轮 25.49 → 九轮 24.87，二轮 17.82 仍最低。changes.jpg、reading.jpg 记录内外景。viewer.html 和 Qianhu-IX.zip（CRC 校验通过）仅限本机，含私人衍生及校方素材，勿上传或清理。
- validate.mjs 在 Chromium 软件渲染 1280 与 390 宽度通过 36 组对照解码、布局、切换、楼层、楼梯和边界检查。桌面另测让行、停留、往返及九楼书架碰撞通过。首次在 14 秒提前检查，距目标尚有 0.20 米，改到 15 秒重测通过。
- 下一步补齐多角度玻璃、室内尺度与树种参照，处理树冠边缘、动态遮挡和多人取书交会，真机性能待测。接手须保留历轮本机目录及交接。

# 图书馆实验八 · 2026-12-22 21:39 北京时间

电脑 Codex，v230，codex/library-eight，直连 fetch 核对 origin/main@7f3ab3d。保留前七轮交接。仅更新交接与本机 .ci-shots/library-lab/eight/，未推送、未部署、未改正式网站。
- 目标为补充实景与高精度入口还原。筛查 71 张候选，002 正立面 1633×2175 参与纹理，066 校方 985×2135 复核比例，011 侧墙辅助细节。east.js 拆分立面、题字、挑窗、外梯、雨棚和大台阶，补地面接触阴影，改步行入口。README.md 记录来源。viewer.html、entrance.jpg、comparison.png、tour.jpg、Qianhu-VIII.zip 含私人衍生或未授权公开素材，仅供本机，不推送或清理。
- 独立构建、Chromium 1280 和模拟 390 宽各 33 组对照、大台阶往返、侧栏和原楼梯到三层、抽查 1/5/21 层及压缩包 CRC 通过。三个旧机位 25.49，上轮 25.84，不覆盖主立面。未测真机帧率。台阶 27 级与二层连接、比例和内部均为估算。下一步核对正门标高、侧面及室内实拍。HTML 约 35 MB，禁止直接放进 public，正式版本保持 v230。

# 图书馆实验七 · 2026-12-22 21:20 北京时间

电脑 Codex，v230，codex/library-seven，直连 fetch 核对 origin/main@7f3ab3d。保留前六轮记录。本轮仅更新交接与本机 .ci-shots/library-lab/seven/，正式站未改动、未构建、未推送、未部署。
- 目标为提升重建、资产与光照。七帧正射光流融合西墙，北玻璃引入五视角色彩，加入实例树叶、蕨类、书籍、待机人物、矩形面光源、三种光照和乘梯过渡。高层陈设有变化但仍是示意。viewer.html、comparison.png、tour.jpg、changes.jpg、light.jpg、Qianhu-VII.zip 仅本机研究，勿分发或清理。
- 独立构建、21 层落点、乘梯与动作开关、门口和楼梯回归、Chromium 1280 与模拟 390 宽各 30 组配对、压缩包 CRC 通过。立面误差 25.84，上轮 27.61。未测真机帧率。无实测楼层、连续井道或完整人物行为，未达到照片级。下一步采集实景与尺度，压缩及分区加载，再评估实时性能。离线 HTML 超 25 MB，勿直接复制进 public。

# 图书馆实验六 · 2026-12-22 21:09 北京时间

电脑 Codex，v230，codex/library-six。直连 fetch 核对 origin/main@7f3ab3d。保留前五轮交接。本轮只更新交接和本机 .ci-shots/library-lab/six/，正式网站未改动、未重新构建、未推送或部署。
- 目标为改善反射、近景植被、家具与光影，开放塔楼。viewer.html 使用项目 GLB、局部平面反射、接触阴影和大气雾，1–3 层保留楼梯，4–21 层按两种示意布局切换选层，层内步行与边界碰撞。无连续乘梯或实测平面。comparison.png、changes.jpg、tour.jpg、Qianhu-VI.zip 含私人衍生素材，限本机，不清理、不公开。
- 离线构建、浏览器 21 层落点与高层窗边、门口及楼梯回归、1280 和 390 宽各 27 组对照、压缩包 CRC 通过。三机位平均误差 27.61，上一轮 27.77；幕墙近景 32.44 升至 32.93。未测手机真机或帧率。楼层复用、树冠贴片、远景和反射精度仍有限。下轮优先获取真实窗外与楼层导览、幕墙近景，复核帧耗后再考虑接入。

# 图书馆第五轮 · 2026-12-22 21:01 北京时间

电脑 Codex，v230，codex/library-five，直连 fetch 核对 origin/main@7f3ab3d。保留前四轮交接。只更新交接和本机 .ci-shots/library-lab/five/，未动正式项目、未推送、未部署。
- 目标为改善幕墙、材质、树木和室内并实现行走碰撞。viewer.html 含晴天 HDR、原有材质和树木贴片、幕墙细框、裙房三层与两段楼梯。walk.js 实现分步移动、楼梯采样和滑墙，1873 个简化碰撞盒。comparison.png、changes.jpg、walk.jpg、Qianhu-V.zip 仅供本机研究，含私人素材衍生物，勿公开或清理。
- 独立构建、浏览器 1280 和模拟 390 宽各 24 组对照、键盘及触摸模拟、门口往返、上下三层、书架、桌椅区、柱子、花池碰撞、压缩包 CRC 通过。正式站未重新构建。三机位立面误差 27.77，第四轮 29.52。未做真机测试。
- 楼梯与阅览区非实测，塔楼上层未开放，玻璃不反射动态物体，树木近景有贴片感。后续补拍、核对真实动线及手机性能，保留正式站碰撞和模型。

# 图书馆第四轮 · 2026-12-22 20:46 北京时间

电脑 Codex，v230，codex/library-four，直连 fetch 核对 origin/main@7f3ab3d。保留前三轮交接。只更新交接与本机忽略目录 .ci-shots/library-lab/four/，未改动或构建正式网站，未推送、未部署。
- 目标为校窗、材质、反射、补全外形及连续入馆。四视角修正 53 个窗洞边界，融合实拍色彩和程序石材，环境贴图随视角反射。补三层裙房、架空区、屋顶、东侧和首层示意，入口到阅览区仅预设路线。查看 viewer.html、comparison.png、tour.jpg 和 Qianhu-IV.zip。含私人衍生素材，勿公开或清理。
- 独立构建、Chromium 1280 和模拟 390 宽各 21 组图、路径采样及高斯开关、压缩包 CRC 通过。三帧误差 29.52，第三轮 33.14，第二轮 17.82。近景反射仍偏亮，未测手机真机。下一步补拍背面、门厅、幕墙及尺度，校核室内动线和碰撞，保留 v230 正式模型。

# 图书馆混合实验三 · 2026-12-22 20:39 北京时间

电脑 Codex，v230，codex/library-hybrid-lab。直连 fetch 核对 origin/main@7f3ab3d。只更新本交接并保留前两轮未提交记录，未推送、未部署，未修改或重建正式网站。
- 目标为比较精细窗洞、实拍纹理和局部高斯。仅本机 .ci-shots/library-lab/hybrid/ 存放脚本、模型、viewer.html、comparison.png 和 Qianhu-Hybrid.zip，不公开原片与衍生物。
- 西墙 88 个窗洞，三面共 1166 个三角形，两侧复用第二轮 106848 个局部高斯，沿幕墙切面近似合成。三机位平均像素误差 33.14，关高斯 34.36，第二轮 17.82。窗深估算，近景混色、窗位偏差仍在。缺背面屋顶、裙房、入口、室内。下一步补交叉近景和尺度，先校相机再评估替换。
- 独立查看器打包成功，Chromium 1280 与模拟 390 宽度各 18 组对照及高斯开关、压缩包 CRC 通过。未测真机。保留三轮本机目录，不接入正式包。

# 图书馆 GPU 实验二 · 2026-12-22 20:35 北京时间

电脑 Codex，v230，codex/library-gpu-lab，直连 fetch 核对 origin/main@7f3ab3d。未推送、未预览、未上线。仅更新本交接，保留上轮记录。站点及依赖未变，未重新构建。
- 目标为提高图书馆可见立面精度并和上轮及 v230 比较。本地 .ci-shots/library-lab/gpu/ 保存核对过的校方 1080p 航拍、候选照片索引、OpenCL 深度扫描程序、融合版 PLY、viewer.html 和 Qianhu-GPU.zip。均不入库，不公开分发。
- Iris Xe 计算深度和颜色，CPU 合成 293040 个高斯。三帧立面平均绝对误差由上轮 23.34 到 17.82，融合版窗格较直但误差 31.10。非几何精度，非全流程 GPU 训练。校方远景仅核对形态。浏览器 18 组配对和两种旋转模式、PLY 长度、压缩包 CRC 通过。
- 仍有转角重影、玻璃偏色，背面及裙房缺近景。下轮先补多角度可配准照片和尺度，保留 v230 模型与碰撞，勿清理本地实验目录。

# 图书馆重建实验一 · 2026-12-20 22:38 北京时间

电脑 Codex，v230 本地分支 codex/library-reconstruction-lab，基线 origin/main@7f3ab3d。仅实验，无业务代码、正式资源、依赖清单或部署改动。GitHub 开始前 fetch 核对，未推送。正式站沿用 v230，本轮未上线。

- 目标为比较摄影测量、3D 高斯和现有塔楼。局部程序、隔离依赖、原片抽帧及成果只在本机 .ci-shots/library-lab/，不随仓库同步。README.md 记录方法，comparison.png、viewer.html、Qianhu-library-lab.zip 为本地交付。仅修改根目录 HANDOFF.md 记录结果。不得公开原片及未获授权衍生物。
- 原片 960×544，PyCOLMAP 主解 46 帧、5097 稀疏点，另做西北两立面多视图深度筛选得到 22966 点。手工角点拟合三面外壳，局部细分，制作 OBJ。CPU 训练 79768 个各向异性高斯，32 个视角，固定尺度和转向。3 个留出帧用于选轮和对照。校方 P00-02、P18-15 仅作形态参照。
- 使用已有 index-DTwHedLF.js 本地中档构建按恢复相机取景，未重建网站。验证浏览器查看器三种模式和三组对照、压缩包 CRC。相机和尺寸是估算，缺少背面、裙房、入口、室内和现场尺度，高斯有重影。下一步保留原模型与碰撞，优先复核玻璃反射、架空层和裙房高度。接手注意先保留本地实验目录，避免清理截图时丢失。

# v230 发布核验 · 2026-12-20 21:36 北京时间

电脑 Codex，codex/v230-release-notes 基于 main@dbd9600。仅更新 HANDOFF、TASKS、CHANGELOG，跳过重复部署。ls-remote 核实开发 a92e11c、发布 dbd9600。文档提交后快进核验 main。

v230 于北京时间 21:36 正式上线，部署 2c38a345，入口 index-DTwHedLF.js。正式首页和脚本 HTTP 200，脚本 SHA-256 与本地一致。 构建退出 0，双端 17 景和 24 次步行通过。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50632091073)成功。下一步复核[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50632091135)和[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50632091051)，真机及绘制预算风险见下方。接手按发布提交查询整周模拟和全量截图。

# v221–v230 · 2026-12-20 21:35 北京时间

电脑 Codex，codex/v221-v230-campus 基于 origin/main@4e1c440。目标为实景主轴、学生行程及 v220 遗留。按用户授权先快验，正式核验后立即通知，深度检查在后台执行。

- CAMPUS_REFERENCE、survey-views、verify-campus-cycle 增补 30 个机位。landmarks、libraryFacade、foliage、water 按原片时码调整岗亭檐底、架空层、步道缝隙、树冠和浅滩光影，沿用现有主体碰撞。无现场复尺。
- dayPlan、routines、characters、travelLedger 将 60 / 24 名日程学生各自绑定行程，区分本地散步者，延迟创建额外骨骼，共享同起点路径，增加周末安排、失败重试、到店与容量控制。motion、player、audio 调整阅读、过门及宿舍音效。perfOptimizer 优化低档实例组和细节筛选。
- tools/verify-* 和 stability.yml 新增实例复测、周末、临时封路、持续人流、150 人楼梯、模拟手机截图和真实场景七日加速回归。ci-screenshots 处理 v210 润溪桥取景没人时等待折返。v220 的 crowd 曾报备用座位未生效，低档复测通过，中档复测见下。
- npm run build 退出 0，入口 index-DTwHedLF.js。分阶段双端 24 次步行、到店、11 张手机模拟图、480 组脚步及 150 人错峰楼梯通过。桌面 6 景通过，两档共 17 景无控制台及请求错误。160 人持续补流晴雨双步长均通过。中档食堂测试发现新访客可能阻挡前一位端盘，改为窄口错峰放行后重新构建，中档原用例和低档手机专项均通过，释放 5 个用餐位，端盘避让间距 0.92 米。已知问题见 KNOWN_ISSUES。GitHub fetch 核实 main@4e1c440，开发分支待推送并以 ls-remote 验证，正式站此前 v220，部署 ID 待核。接手先查新提交整周、压力、双端长测和截图，不以合成场地代替实地结果。

# v220 发布核验 · 2026-12-20 20:46 北京时间

电脑 Codex，codex/v220-release-notes 基于 main@d49c9bb。仅更新 HANDOFF、TASKS、CHANGELOG，跳过重复部署。ls-remote 核实开发 4ec9949、发布 d49c9bb。文档提交后快进核验 main。

v220 于北京时间 20:46 正式上线，部署 b5f824c4，入口 index-DWuQY49G.js。正式首页和脚本 HTTP 200，脚本 SHA-256 与本地一致。 构建退出 0，双端 16 景和 24 次步行通过。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50626930896)成功。下一步复核[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50626930978)和[双端长测](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50626930906)，真机及绘制预算风险见下方。原工作区已核对内容并快进到发布提交。

# v211–v220 · 2026-12-20 20:36 北京时间

电脑 Codex，codex/v211-v220-campus 基于 origin/main@6f5632f。目标为实景主轴、人物行为与 v210 遗留，按本轮授权先快验发布再后台长测。

- CAMPUS_REFERENCE、tools/survey-views 和 verify-campus-cycle 扩至 250 机位。landmarks、glassLight、lakeFacade 调整门岗檐口、塔楼玻璃与步道分缝，shoreProfile、foliage、worldBuilder 补湖西坡岸和树灌层次。原片仅作对照。
- travelLedger、routines、characters 共用分帧寻路和门到门里程，扩大通勤人数并补多人室内行为、门岗巡查和晴雨让行。interiors、audio、motion、player 同步球声、视线与过门镜头。perfOptimizer 减少低档透明物绘制。verify-v210、verify-v220、verify-landing 与 stability.yml 扩展回归。
- npm run build 退出 0，入口 index-DWuQY49G.js。手机模拟 10 景无控制台及网络错误，双端 continuity、地标和岸线、七日合成绕障、百人晴雨与 120 人错峰楼梯通过。桌面 6 景与到店复核通过，共 16 景、24 次步行。原工作区 Git 写入审批超时，已在 .ci-shots/release-v220 独立工作区核对 26 个文件后发布，原区改动保留。
- 未达到三处绘制预算，现场测量、全员实体跟随、真机温升待验证，详见 KNOWN_ISSUES。GitHub fetch 核实 main@6f5632f，开发分支待推送及 ls-remote 核验。正式站此前 v210，本轮部署 ID 待确认。下一步快验后核实正式入口，接手先查发布提交对应的截图和长测。

# v210 发布核验 · 2026-12-20 20:18 北京时间

电脑 Codex，codex/v210-release-notes 基于 main@b69e465。本轮仅补 HANDOFF、TASKS、CHANGELOG 的发布状态，跳过重复部署。ls-remote 核实开发 8291572、发布 b69e465。文档提交后快进并复核 main。

v210 已于北京时间 20:17 部署到正式站，部署 ID 93c9890c，入口 index-BnPvV1xk.js。双端 16 景及分阶段 24 次步行通过，完整版回归仍在后台。 构建退出 0，[部署任务](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50623955066)成功，首页与脚本均 HTTP 200，脚本 SHA-256 与本地构建一致。

接手先看[截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50623954977)和[长测及完整回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50623955030)，结果待确认。跟进下方性能、实测和全员通勤遗留。

# v201–v210 · 2026-12-20 20:11 北京时间

电脑 Codex，codex/v201-v210-campus 基于 origin/main@89767de。目标为实景主轴、人物日程及 v200 遗留，按本轮授权快验后上线，完整测试在后台进行。

- CAMPUS_REFERENCE 和 tools/survey-views 记录 12 个原片参照，landmarks、gateGarden、mottoGarden、libraryFacade、water 调整门岗、草坪、幕墙、红道和湖岸。素材只作参考，保留原有碰撞及路网。
- dayPlan、routines、characters 接通日程目的地、远处行程估算与近景通勤；motion、player、interiors 调整动作、进门镜头与室内灯光。perfOptimizer 减少低档远景开销。tools/verify-* 增加快验和百人楼梯；stability.yml 让主分支后台执行完整检查。
- npm run build 退出 0，index-BnPvV1xk.js。先前水面着色器变量冲突已修正，手机 10 景通过。分阶段双端步行 24 次、五栋门槛、到店、桌面道具接触、百人楼梯和投影检查通过。无障碍测试场上 12 / 6 人均到教室并返回宿舍，未逐人在真实路网跟随。百人错峰 50 毫秒步长晴雨最长停步 3.95 / 4.15 秒，总用时 107.95 / 112.95 秒。
- 低档绿岛、岗亭、图书馆西侧绘制调用 133 / 124 / 128，v200 为 141 / 127 / 119，未达新目标。后续检查新增通勤者和建筑影响。真机温升、全员全程跟随、现场复尺和室内精确布局待确认，详见 KNOWN_ISSUES。
- GitHub fetch 核实 main@89767de，开发分支待推送及 ls-remote 复核。正式站此前 v200，新部署 ID 待确认。桌面 6 景和手机 10 景最终均零控制台与请求错误，五室回访通过。下一步发布并核实脚本。接手时按发布提交查截图、压力及长测结果。

# v200 发布收尾 · 2026-12-20 19:39 北京时间

电脑 Codex，codex/v200-release-notes 基于 main@29948ee。目标为发布核验，仅更新 HANDOFF、TASKS、CHANGELOG，跳过重复部署。ls-remote 核对开发 ac9ddd7 和发布 29948ee，fetch 复核 main 一致。记录分支提交后快进 main 并核验。

- v200 正式部署 6bc76937，入口 index-DU-M8jg8.js，线上 200 次步行、609 景自动回归及两端各 120 分钟长测通过。 构建退出 0，任务 50613276154 成功，首页与脚本 HTTP 200，脚本 SHA-256 与本地一致。
- 50613276161 于 19:37 成功。ci-shots@f65e92e 的 [截图目录](https://github.com/CZD-123-hub/ncu-qianhu/tree/ci-shots/shots/main-29948ee) 核实 609 张，控制台和网络错误均为零。32 个离线脚本通过，20 项浏览器检查分阶段通过，含引导与门柱修复后复测。
- 50599685106 桌面中档 3410 帧，模拟手机低档 42408 帧，均未丢失上下文。低档绿岛、岗亭、图书馆绘制调用分别 141、127、119，绿岛仍超目标 6 次。
- 接手从最新 main 新建分支，优先复测绿岛与真机温升、通勤实体数量和塔楼现场尺寸。软件渲染无法代表真机帧率。其余取舍见下方记录。

# v191–v200 · 2026-12-20 16:04 北京时间

电脑 Codex，codex/v191-v200-campus 基于 origin/main@19b462d。目标为前湖实景、人物行为与 v190 性能遗留。按技能和资料库复看原片，详见 CAMPUS_REFERENCE.md。只提交索引与模拟机位。

- landmarks、libraryFacade、gateGarden、mottoGarden、water、photoRealShader 和 main 调整门岗、立面、绿化、水岸与高画质黑屏。现场尺度不足，保留路网和室内布局。
- dayPlan、characters、routines、doorQueue、stairRoute、player、motion 分离日程与近景人物，处理让行、雨天、楼梯和转向。interiors、worldBuilder、perfOptimizer 控制室内实例缓存、标牌和静态批次。tools 和 stability.yml 扩展机位、人群、双端回访和长测。
- 构建退出 0，index-DU-M8jg8.js。分阶段完成 200 次步行、500 人分批路口、72 人双向楼梯和五室回访。引导截图超时后独立复测通过，门柱黑屏修复后单景通过，全天候复核进行中。测试范围和耗时取舍见 KNOWN_ISSUES.md。
- GitHub 最近核实 main@19b462d，开发分支待推送及 ls-remote 复核。线上仍按 v190 记录，v200 部署 ID 待确认。下一步先验证两端长测及回归，再合并和核验正式站。接手注意模拟机位和课表不能代替测量与全员实体通勤。

# v190 发布收尾 · 2026-12-20 14:53 北京时间

电脑 Codex，codex/v190-release-notes 基于 main@3b6ad37。仅更新交接、任务和更新记录，保留网站构建。ls-remote 已核实开发 fa6c346、发布 09366bb、长测流程 3b6ad37。收尾文档提交后快进 main 并核对远端。

- 正式站 e2765702，入口 index-DZZx_B1v.js，双端线上 100 次步行通过。截图任务 50574470748 成功，fetch 后核实 ci-shots@095e42c 的 shots/main-09366bb 共 405 个 JPG，控制台和请求错误均为零。
- 手动任务 50576659897 在 GitHub Actions 完成两端各 90 分钟连续测试。桌面中档 800×450 共 1998 帧，模拟手机低档 360×640 共 31408 帧，均无上下文丢失。软件渲染仅验证持续运行，真机帧耗和温升仍未测。
- 接手从最新 main 建分支。优先复核三处高调用机位、地面尺寸和窄门双向人群，详见 KNOWN_ISSUES.md。勿将模拟镜头当作实测。

# v190 发布核验 · 2026-12-20 11:38 北京时间

电脑 Codex，codex/v190-stability 基于已核实的 main@09366bb，开发分支 fa6c346。Actions 50574470736 部署 e2765702 成功。首页与入口 index-DZZx_B1v.js HTTP 200，脚本 SHA-256 与本地一致，正式站双端共 100 次步行通过。截图任务 50574470748 待核实。

因本地进程多次中断，新增 .github/workflows/stability.yml 手动运行两端 90 分钟测试，仅授予仓库读取权限。未改网站，沿用下方构建，推送后核对远端及结果。其余风险及后续见下文。

# v181–v190 · 2026-12-20 11:12 北京时间

电脑 Codex，codex/v181-v190-campus，基线 origin/main@b2172e2。目标为校门至图书馆实景细化、人物行为和 v180 遗留回归。

- src 下 landmarks、gateGarden、photoRealShader 调整门区排水、绿岛修剪、红道路面，补体育馆中央台阶行走面。libraryFacade、lakeFacade、glassLight、water 细化幕墙、窗帘与雨滴。参考及估算见 [核对记录](CAMPUS_REFERENCE.md)。
- characters、campusRhythm、characterAppearance、motion、study 改进跟随、停步、侧让、眨眼、书写与键盘动作。doorQueue 与 routines 按门排队，轮换寻路计算顺序。保留原雨天间距阈值。perfOptimizer 只在静态相机矩阵相同时复用裁剪。
- tools 的 survey-views、ci-screenshots、verify-campus-cycle、verify-continuity、verify-landing、verify-study-contact、verify-surge、verify-v190 扩大巡查、连续步行、笔迹、楼梯、人流和镜头回归。同步任务、问题、路线、版本记录。
- npm run build 退出 0，入口 index-DZZx_B1v.js。31 项离线、12 项浏览器检查通过，含双端共 100 次步行。桌面与模拟手机各 20 景无控制台及请求错误。48 人楼梯模拟通过。300 人分批连续通过路口，晴雨最长停步分别 6.00 和 6.30 秒。
- 长测多次因本地环境中断，单次最长约 57 分钟，两端未见上下文丢失。90 分钟复测待核实。真机帧耗、地面测绘、全校个人日程及分区资源释放待补，优先复测门岗、绿岛和西墙。仅使用资料编号，勿上传私人原片。
- fetch 核实 origin/main@b2172e2。开发分支、main 推送及部署 ID 待核验，接手先查远端。

# v171–v180 · 2026-12-19 22:34 北京时间

电脑 Codex，分支 codex/v171-v180-campus，基线 origin/main@2a742cf。本轮目标为深化前湖实景、人物连续行为和低档性能，复核 v170 遗留项。

- src/axisSurvey、foliage、redBend、gateGarden、landmarks、libraryFacade、water、environment（均为 JS）处理门区、红道树列、曲线断面、塔楼窗洞与透空层、水线及补光。证据与估算范围见 [实景核对](CAMPUS_REFERENCE.md)。
- src/characters、characterAppearance、motion、study、player 改进巡岗、等候、步态、眨眼、握笔换行、抬手机及镜头缓动。src/campusLife、perfOptimizer 按当前视角裁剪远处动态物件，保留行为模拟，合批纯色静态表面。校正了会误隐藏窗带的早期距离筛选。
- tools 下更新 survey-views、ci-screenshots、verify-campus-cycle、verify-continuity、verify-landing、verify-study-contact、verify-survey、verify-west-photo，新增 verify-surge、verify-v180。同步任务、问题、路线和发布记录。
- npm run build 退出 0，入口 index-PLlieVw9.js。30 个离线脚本通过。四向预先排队 200 人均完成，晴天/雨天最长连续静止 5.95/6.30 秒。百人错峰最长 6.25 秒，v170 为 8.20 秒。不同测试场景不可混比。楼梯 12/24/36 人分批双向测试通过。
- 12 项浏览器回归通过（转角脚本端口冲突后独立重跑）。连续步行两端各 30 次。快速回放遇阻时推进原本暂停的行人，保留碰撞。桌面中档 800×450 和模拟手机低档 360×640 各完成 60 分钟 SwiftShader 长测，分别 679 和 13359 帧，无上下文丢失。结果仅表示持续更新，不代表真机帧率。
- 后续优先补地面与室内证据、真实手机帧耗、窄门拥堵、低档绘制调用。尚未全面重建全校道路、日程和资源流送，保持已有五栋可进入建筑。接手以最新 main 为准，勿将私人原片上传。
- GitHub 已用 ls-remote 核实 codex/v171-v180-campus@0775ac5、发布 main@5d9277a。Actions 部署 50496199689 成功，Cloudflare Pages dad094b0。首页和脚本 HTTP 200，入口 SHA-256 与本地一致，正式站连续步行两端各 30 次通过。截图任务 50496199610 成功，fetch 核实 ci-shots@21e15f1 的 shots/main-5d9277a 含 305 张截图，控制台与请求错误均为零。
- 收尾分支 codex/v180-release-notes 基于 5d9277a，仅写交接、任务和更新记录，推送并快进 main 后核对远端。

# v161–v170 · 前湖实景与校园人物 · 2026-12-19 19:26 北京时间

电脑 Codex，codex/v161-v170-campus，基线 origin/main@a363fb6。目标为利用第二阶段资料库优化校园实景、人物交会、室内行程与近景性能。

- src/gateGarden、landmarks、libraryFacade、worldBuilder、foliage、bankPlanting、water、environment、glassLight（均为 .js）调整入口双弧绿篱、石带、塔楼西侧窗位与相邻楼、树列及水岸光照。保留已有建筑占地和道路连接。航拍依据、机位限制与误差见 [实景核对记录](CAMPUS_REFERENCE.md)。
- src/characters、interiors、motion、study、routines、player、perfOptimizer（均为 .js）增加值守巡视与写笔记，优化排队、静态避让、楼梯恢复行走、离屏行程、第三人称镜头和远处细节。路口按队头等待时间有限让行，离屏按已走距离恢复。未改变步行玩法。
- tools 下更新 survey-views、compare-campus、ci-screenshots、verify-campus-cycle、verify-soak、verify-v160 和 verify-study-contact，新增 verify-evidence、verify-west-photo、verify-flow、verify-landing。同步任务、更新记录、问题、路线图与参考依据。
- npm run build 退出 0，入口 index-C4QY1llR.js。28 个离线脚本通过，含 480 组楼梯落脚。最终桌面与模拟手机各 12 景无控制台或请求错误，复跑 continuity、reader-trip、study-contact、thresholds、tower-corner、shore-photo、route 通过。百人四向错峰、晴雨各两种步长均通过，最长连续静止 8.20 秒，未模拟百人同时涌入。12 人楼梯平台模拟最小中心间距约 0.668 米。
- SwiftShader 桌面中档首次并发长测一分钟帧数不变而失败，复测 1280×720 连续 30 分钟每分钟均有新帧，累计 492 帧，无上下文丢失。早期候选版模拟手机低档 360×640 连续 30 分钟 3932 帧。只验证持续运行，不能证明实机流畅。
- 未完与风险：西侧窗位精度仅同帧复核。接手优先补地面多角度、门岗定位和极端拥堵。低档模拟手机绿篱近景 272 次绘制、366273 三角形，绘制调用超目标，需真机帧耗、发热复查。勿将模拟截图当实拍，不提交原片和本地测试产物。
- GitHub 与正式站：ls-remote 核实开发分支 9f3b867、main 发布提交 87ad471。部署任务 50478323884 成功，Cloudflare Pages 10a6adb3，正式首页与入口均 HTTP 200，入口 SHA-256 与本地一致。正式站桌面与模拟手机各 15 条步行路线通过。截图任务 50478322102 通过，fetch 核实 ci-shots@95c3338 的 shots/main-87ad471 下 229 张图，无控制台或请求错误。
- 发布记录分支 codex/v170-release-notes 基于 87ad471，仅更新交接、任务、更新记录，随提交同步并快进 main，远端文档提交待推送后核对。下一轮从最新 main 建分支。

# 高清实景资料第二阶段 · 2026-12-19 15:47 北京时间

电脑 Codex，网站 v160，codex/campus-reference-library，基线 fetch 核实 origin/main@0ee9de4。目标为双端复用校方图、高清航拍线索与原无人机视频。

- catalog/README.md 与 0–9、flight、high 分类页提供手机入口，index.json 供 AI 读取，view.html 离线检索、选本机视频定位，prepare.py 校验及按需恢复图片。AGENTS 增加资料入口，TASKS、KNOWN_ISSUES、CHANGELOG 记录验收和风险。
- 58 个校方网站页面筛得 306 张图，15 张长边至少 1920；10 张旧参考与 22 条外部线索单列。原片 320 个秒级样本与旧帧核对，分 87 段。公开同步元数据，原片和缓存留在本机。商业平台仅记录链接与标称规格。
- 校验原片及 306 张缓存均一致，空目录恢复 P33-04 通过。Chromium 390 和 1366 宽度下 425 条检索、高清筛选、图片读取、原片第 8880 帧跳转通过。本地链接和机位键检查通过。npm run build 退出 0，入口 index-D_sCXejK.js。
- 尚待核实手机真机、平台授权及地面机位。先查 catalog/README.md，重点补门岗、校训墙至图书馆和塔楼。05:12 不用于桥面推断。手机无原片时只读时间轴，不声称验片。
- GitHub 开发分支与 main 待推送后比对远端引用。仅资料工具，跳过 CI，未发布；上次正式部署 db027eb6。

# 双端 AI 技能第一阶段 · 2026-12-19 15:23 北京时间

电脑 Codex，网站版本 v160，codex/dual-ai-skills，基线 fetch 核实 origin/main@8cd2a7a。目标为六套技能审查安装和三项前湖专属技能共享。

- ai/skills 收录 18 个上游入口及 3 个专属入口，ai/README.md、AGENTS.md 定义任务选择与手机直接读取方式。ai/sources.json 固定提交，ai/sha256.json 和 ai/check_skills.py 校验、按需安装且不覆盖不同内容。TASKS、CHANGELOG 更新协作状态。
- 已移除画质技能的凭据探测要求。OpenAI 插件清单声明 MIT，八份配套参考已补齐。电脑用户目录 21 项安装及复核通过。模拟空目录安装、重复执行和冲突保护通过，21 项格式检查、三份 JS 语法检查通过。图书馆立面、17 人交会及地面接触用例通过。
- 未改网站、未构建或部署。线上仍为 v160，入口 index-D_sCXejK.js，部署 db027eb6。仅同步协作文件，开发分支和 main 推送待核实，使用跳过 CI 标记。
- 接手先同步远端并按目录选用。手机实际会话的自动识别未验证，网页可读仓库时可直接使用。下一步按需在 Work 对话中核对技能读取，保持 v160 后续任务不变。

# v160 正式发布 · 2026-12-19 15:05 北京时间

电脑 Codex，codex/v160-release-notes，基线 main@05d7b35。仅补 HANDOFF、TASKS、CHANGELOG 的核验结果，不重复部署。开发记录、构建与风险见下条。

- ls-remote 核实 codex/v160-campus@811dc4b 与 main@05d7b35，文件树一致。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50455700853)成功，Cloudflare db027eb6。正式首页、index-D_sCXejK.js 和 library-gallery.glb 均 HTTP 200，脚本和模型 SHA-256 与本地一致。
- 正式站红道竖屏、湖岸及双端 30 段路线通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50455700834)零控制台错误、零请求失败。fetch 核实 ci-shots@c52c667 的 shots/main-05d7b35 含 226 张图片及 226 份统计。
- 记录提交后核验 main。接手先 fetch，继续核查西侧相邻楼、错峰长队与实际手机性能。

# v160 开发 · 2026-12-19 14:41 北京时间

电脑 Codex，codex/v160-campus，fetch 核实基线 origin/main@d6f1b37。本轮校准图书馆多角度立面、改善密集交会、减少低档绘制。

- src/libraryFacade.js、landmarks.js 依 04:42–04:44 航拍重做西侧分组窗及北侧幕墙，src/config.js 加红道仰望机位。src/characters.js 让持续等候四秒的行人优先，保留路口内先行。src/perfOptimizer.js 在可见区间中跳过大段不可见几何，复用索引并在绘制后还原。
- tools/ci-screenshots.mjs 新增四机位，tools/verify-tower-corner.mjs 验证竖屏塔顶及转头复位，tools/verify-v160.mjs 检查窗带、索引还原与 17 人长队。更新 CAMPUS_REFERENCE、TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG。
- npm run build 退出 0，index-D_sCXejK.js。24 项离线检查和 10 组浏览器回归通过。双端各 12 机位检查后调整红道取景，重新构建复测湖岸、竖屏和双端各 6 个图书馆机位，零控制台错误和请求失败。横穿者起步到通过从 25.5–25.7 秒降至 11.1–11.3 秒。低档正门细节三角形 345712 → 338704，主轴持平。
- 接手需核对西侧相邻楼、错峰双向长队与手机真机帧耗。尺寸按图估算，实测待补。GitHub 开发分支与 main 推送核验待执行，部署状态与 ID 待确认。

# v159 正式发布 · 2026-12-19 13:40 北京时间

电脑 Codex，codex/v159-release-notes，基线 main@caeceed。仅补 HANDOFF、TASKS、CHANGELOG 的核验结果，跳过重复部署。开发范围、测试和风险见下条。

- ls-remote 核实 codex/v159-campus@5d94e22 与 main@caeceed，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50447951952)成功，Cloudflare f19cb819。正式首页、index-dQa-l8Rg.js 和 library-gallery.glb 均 HTTP 200，脚本和模型 SHA-256 与本地一致。
- 近景修正后本地复测湖岸和人群，正式站复测湖岸镜头及双端 30 段路线通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/50447951979)零控制台错误、零请求失败。fetch 核实 ci-shots@3701a15 的 shots/main-caeceed 含 222 张图片及 222 份统计。
- 记录提交后核验 main。接手先 fetch，继续核查多角度实景、斜交长队及真机性能。

# v159 开发 · 2026-12-19 13:15 北京时间

电脑 Codex，codex/v159-campus，fetch 核对 origin/main@acd3b8c。目标为塔楼地面视角、室外密集交会和手机绘制优化。

- src/libraryFacade.js、src/landmarks.js 按湖岸照片调整高空连廊、六列窗格、题字墙及突出方窗。tools/landmark-details.mjs 与 public/models/library-gallery.glb 去掉重复窗框，近远景共用立面。src/characters.js 改用原路线交点及稳定方向优先级，已进入路口的先过。src/perfOptimizer.js 对低档不透明合批按分区排列并收窄绘制区间，结束后恢复。
- tools/verify-v159.mjs 覆盖五点投影、绘制中断还原和 16 人四向交会。更新 CAMPUS_REFERENCE、TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG 记录依据与风险。
- npm run build 退出 0，index-dQa-l8Rg.js。23 项离线检查和 9 组浏览器回归通过，修正近景模型后重复构建，电脑及模拟手机各 8 机位零控制台错误和失败请求。低档岗亭三角形 356574 → 320732，主轴 262393 → 247801，主轴绘制调用 158 → 161。
- 下一步用其他地面实拍核验立面，测持续人流饥饿、室内平台和真机帧耗。勿将估算比例当实测。GitHub 开发分支和 main 待推送核对，正式部署及 ID 待确认。

# v158 正式发布 · 2026-12-16 15:54 北京时间

电脑 Codex，codex/v158-release-notes，基线 main@38851b9。本轮仅更新 HANDOFF、TASKS、CHANGELOG，补记核验结果，跳过重复部署。开发范围、测试和局限见下条。

- ls-remote 核实 codex/v158-campus@4153584 与 main@38851b9，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49743868792)成功，Cloudflare d736375b。正式首页及 index-DWwkQ2zn.js 均 HTTP 200，脚本 SHA-256 与本地一致。
- 正式站模拟双端 30 段路线及图书馆读者往返复测通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49743868744)零控制台错误、零请求失败。fetch 核实 ci-shots@236414a 的 shots/main-38851b9 含 222 张图片及 222 份统计。
- 记录提交后核验 main。接手先 fetch，优先核查楼梯平台多人交会、塔楼地面实景比例和真机性能。

# v158 开发 · 2026-12-16 15:26 北京时间

电脑 Codex，codex/v158-campus，fetch 核对基线 origin/main@0bfdb07。本轮改进正门近景、楼梯交会及手机负载。

- src/landmarks.js 补岗亭分缝和收边。src/stairRoute.js 和 src/routines.js 按现有楼梯布置让图书馆读者靠右通行，平台转弯，遇阻等待，保留大厅绕行。src/perfOptimizer.js 为低画质大型静态合批增加 18 米分区包围盒，全部不可见才跳过。
- tools/verify-reader-trip.mjs、tools/verify-v158.mjs 验证上行及下行挡路恢复、路线间距和视野恢复。同步 CAMPUS_REFERENCE、TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG 记录依据和限制。
- npm run build 退出 0，index-DWwkQ2zn.js。22 项离线检查、9 组浏览器测试通过。电脑及模拟手机各 8 个机位零控制台错误和请求失败。模拟手机主轴三角形 299817 → 262393，湖岸 240370 → 200918。
- 岗亭细节为估算，四跑为游戏模型。下一轮复核多人堵住平台、塔楼地面视角与真机帧耗，勿将单读者测试外推到全部人群。
- GitHub 开发分支及 main 推送核验待执行，正式部署和部署 ID 待确认。

# v157 正式发布 · 2026-12-15 22:08 北京时间

电脑 Codex，codex/v157-release-notes，基线 main@658a659。仅补 HANDOFF、TASKS、CHANGELOG 正式发布结果，不重复部署。具体改动、测试范围和风险见下条。

- ls-remote 核实 codex/v157-campus@e1a5ea5 与 main@658a659，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49553319969)成功，Cloudflare 98865515。正式首页和 index-BMrx6PDE.js HTTP 200，脚本 SHA-256 与本地一致。
- 湖岸相机复位、线上双端 30 段路线、读者上下楼、室内访客及端盘绕行复测通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49553320204)零控制台错误、零请求失败。fetch 核实 ci-shots@69983a7 的 shots/main-658a659 含 222 张图片及 222 份统计。
- 记录提交后核对 main。接手先拉取最新远端。下一步核查真实窄门、楼梯混行以及正门绘制和真机负载，裙房尺寸仍为估算。

# v157 · 2026-12-15 21:38 北京时间

电脑 Codex，codex/v157-campus，基线 origin/main@fe78edf。接续图书馆南翼实景、室内窄道及移动端绘制优化。

- src/libraryFacade.js、worldBuilder.js 按湖岸照片估算南翼楼梯间、廊带和阳台比例，同步更新碰撞。src/environment.js 跳过不可见的灯光面，单层光效只绘制一次。
- src/roomMap.js、routines.js 为普通通勤访客增加入口排队、近距离侧面退让和停留者让位。tools/verify-v157.mjs 检查几何、两种通道长度、更新顺序和帧率、三人同点进入。同步维护实景依据、风险、路线、任务及更新记录。
- npm run build 退出 0，index-BMrx6PDE.js。21 项离线检查、9 组浏览器回归、最终构建桌面与模拟手机各 10 个机位通过。合成窄道 8 组最小中心距 0.728 米。相同低档机位绘制次数图书馆前 185→166、湖岸 144→125、夜景 181→169、正门岗亭 241→240。
- 实际手机帧时、楼梯和端盘者混行待测。接手请保留原机位，侧向搜索上限 4 米，无净空不强穿。下一步重点核实裙房侧面和正门开销。
- fetch 核实 main@fe78edf。开发分支和 main 推送、正式入口及部署编号待核验。

# v156 正式发布 · 2026-12-15 20:59 北京时间

电脑 Codex，codex/v156-release-notes，基线 main@1d64a22。更新 HANDOFF、TASKS、CHANGELOG 发布记录和 tools/verify-shore-photo.mjs 的转向输入，不改网站，不重复部署。

- ls-remote 核实 codex/v156-campus@5a0b940、main@1d64a22，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49541177325)成功，Cloudflare d32e67ec。正式首页和 index-DON3ZSzR.js 返回 HTTP 200，脚本 SHA-256 与本地一致。
- 线上双端共 30 段路线、食堂绕行、阅览往返通过。湖岸转头首次超时，改用 targetYaw 驱动平滑转向后本地及线上复测均通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49541177369)无控制台错误或失败请求，fetch 核实 ci-shots@ce3cb52 的 shots/main-1d64a22 含 222 张图片和 222 份统计。
- 记录提交后核对 main。接手先拉取远端，保留照片与旧机位。八人交会为模拟，塔楼尺寸为估计。下一步关注多方向窄道、真机性能与低档绘制预算。

# v156 · 2026-12-15 20:34 北京时间

电脑 Codex，codex/v156-campus，基线 origin/main@9a96875。目标为塔楼地面视角、密集移动人群和低档性能。

- src/config.js、main.js、libraryFacade.js 增加湖岸实拍对照机位和立面细节，离开时恢复焦距。src/characters.js 按帧初位置预测对向、同向和交叉通行。src/seating.js、worldBuilder.js、perfOptimizer.js 同步筛选低档长椅和石球，距离切换保留缓冲。
- tools/ci-screenshots.mjs、verify-shore-photo.mjs、verify-v156.mjs 增加机位、浏览器复位、投影及移动交会回归。同步更新实景依据、任务、问题、路线及版本记录。
- npm run build 退出 0，index-DON3ZSzR.js。20 项离线、9 组浏览器、桌面及模拟手机各 8 个机位通过。八人交会最小中心距约 0.85 米。低档岗亭 414720→368988、图书馆前 322184→288590、中轴 345079→299833 三角形，绘制次数分别仍为 241、185、172。
- 七点投影误差和拍摄条件见 CAMPUS_REFERENCE。接手注意保留原机位，继续实测真机与室内窄门交汇，模型尺寸未经实地测量。
- fetch 核实 main@9a96875。目标开发分支、main 推送及正式部署编号和线上复测待核验。

# v155 正式发布 · 2026-12-15 19:54 北京时间

电脑 Codex，codex/v155-release-notes，基线 main@ac34504。仅更新 HANDOFF、TASKS、CHANGELOG 以交接发布结果，不重复部署。代码和测试细节见下条。

- ls-remote 核实 codex/v155-campus@d7175ec 与 main@ac34504，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49529014198)成功，Cloudflare 5ea169b6。正式首页与 index-DqMwjlbF.js 返回 HTTP 200，脚本 SHA-256 与本地一致。
- 正式站双端共 30 段路线、读者绕行与楼梯往返通过。人群复测首次导航 30 秒超时，临时改为等待 DOM 和场景就绪、延长导航时限后通过，食堂绕行及 4 个餐位释放与本地一致。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49529014420)零控制台错误、零请求失败。fetch 核实 ci-shots@b47e861 的 shots/main-ac34504 含 221 张图和 221 份统计。
- 记录提交后核对 main。接手先拉取最新远端，继续验证真机负载、窄通道移动人群与塔楼尺度。部分低档视角仍超过 150 次绘制。

# v155 · 2026-12-15 19:24 北京时间

电脑 Codex，codex/v155-campus，基线 origin/main@17d45bd。目标为树人广场实景、人物避让和承接 v154 手机优化。

- src/landmarks.js、axisGarden.js 调整旗杆、池沿、石带和低篱，依据见 CAMPUS_REFERENCE。src/campusLife.js、perfOptimizer.js 按距离同步筛选低档电动车车架、轮组与车漆。
- src/roomMap.js、interiors.js、routines.js 增加普通访客临时绕路、座位久占跳站、端盘减速和避障。src/motion.js 修正阅读手腕角度。tools/verify-crowd.mjs 逐座验证释放并插入挡路玩家，tools/verify-v155.mjs 检查三人挡路、长占用解除及实例往返。同步更新任务、风险、路线和版本记录。
- 构建退出 0，index-DqMwjlbF.js。19 项离线检查、8 组浏览器回归、桌面及模拟手机各 12 个机位通过。端盘最近中心距 0.92 米、侧移 1.21 米，4 个餐位完成释放。修正前食指末节最低低于表面约 2.2 厘米，复测书、键盘、手机最小间距约 4、12、11 毫米。
- 模拟手机图书馆前 188→185 次绘制，354056→322184 三角形。正门岗亭 243→241 次，446376→414720 三角形。尚未测真机。接手注意不要把指骨测量当作皮肤接触，后续检查移动人群交会与塔楼地面参照。
- fetch 核实 main@17d45bd，目标开发分支和 main 推送、部署编号及线上复测待核验。

# v154 正式发布 · 2026-12-15 11:49 北京时间

电脑 Codex，codex/v154-release-notes，基线 main@8ec2fc2。仅更新 HANDOFF、TASKS、CHANGELOG 的发布记录，跳过重复部署。开发明细和测试边界见下条。

- ls-remote 核实 codex/v154-campus@d76f5b2 与 main@8ec2fc2，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49454345866)成功，Cloudflare 7151f344。正式首页和 index-CMPHRz_a.js HTTP 200，入口 SHA-256 与本地一致。
- 正式站桌面和模拟手机各 15 段路线、读者大厅绕行及上下楼往返复测通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49454345810)无控制台错误或请求失败。fetch 核验 ci-shots@8830636 的 shots/main-8ec2fc2 含 221 张图片和 221 份统计。
- 文档推送后核对 main。接手先拉取远端。下一步检查密集人群交会和真机负载，低档若干机位仍超过 150 次绘制，塔楼比例和绿化位置为估算。

# v154 · 2026-12-15 11:21 北京时间

电脑 Codex，codex/v154-campus，基线 origin/main@0605d3b。目标为塔楼透视、植被、室内绕行和手机性能。

- src/landmarks.js、foliage.js、worldBuilder.js 细化窗洞、暗缝与屋顶，调整树冠枝团和林缘，新增树干碰撞。tools/survey-views.json、compare-campus.html 联合校准 05:02 水池及塔楼。只改对照镜头，保留地标位置。依据和误差见 CAMPUS_REFERENCE。
- src/roomMap.js、routines.js 对静态网格叠加临时障碍，通勤访客和读者遇阻等待后按可通行路径绕行。五楼规划计入活动椅。tools/verify-reader-trip.mjs 新增大厅挡路复测。
- src/environment.js、main.js、perfOptimizer.js、shoreProfile.js、terrain.js、worldBuilder.js 跳过无光灯晕，低档合批、补充包围盒筛选、按距离压缩灯具实例、保留边界简化平地。tools/verify-v154.mjs 回归投影、路径和剔除恢复。更新任务、风险、路线和变更记录。
- npm run build 退出 0，入口 index-CMPHRz_a.js。18 项离线、7 组浏览器检查通过，含 155304 帧鞋底、双端 30 段行程、7 区行人、大厅绕行及 89 对图片。桌面 6、模拟手机 7 个重点机位无控制台错误和失败请求。
- 同机位 390×844 低档 SwiftShader，v153 → v154 绘制次数及三角形数。岗亭 260 → 243、464838 → 446376。图书馆前 221 → 188、390960 → 354056。axis_302 为 189 → 174、418761 → 376911。survey_24_42 为 217 → 206、373375 → 335513。未达 150 次目标，未实测真机。下一步检查长时间占位、密集交会、实景比例和设备帧时，详见 KNOWN_ISSUES。
- fetch 核实 origin/main@0605d3b。开发分支推送、main 发布和部署 ID 待核验。接手先检查远端和顶部更新。

# v153 正式发布 · 2026-12-15 10:53 北京时间

电脑 Codex，codex/v153-release-notes，基线 main@7fc6c7d。仅更新 HANDOFF、TASKS、CHANGELOG 的发布记录，跳过重复部署。开发明细和测试边界见下条。

- ls-remote 核实 codex/v153-plaza-grip@04da056 与 main@7fc6c7d，文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49445614464)成功，Cloudflare dda83bc0。正式首页和 index-B-A8WObj.js HTTP 200，入口 SHA-256 与本地一致。
- 正式站桌面和模拟手机各 15 段路线、三栋建筑双视角、读者上下楼及握杯复测通过。[截图检查](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49445614457)无控制台错误或请求失败。fetch 核验 ci-shots@e427cb1 的 shots/main-7fc6c7d 含 221 张图片和 221 份统计。
- 文档推送后核对 main。接手先拉取远端。下一步检查塔楼透视、动态椅绕行和真机负载，手部接触仍是骨骼近似。

# v153 · 2026-12-15 10:17 北京时间

电脑 Codex，codex/v153-plaza-grip，基线 origin/main@c1b67b1。目标为树人广场地被与读者握杯。

- src/axisGarden.js、landmarks.js 按本地原片 00:24 和 05:02 调整石带与四角 12 块低篱。起伏网格共用原材质，碰撞跟随，分带尺寸估算。characters.js、motion.js 跟踪五指骨节，按杯轴弯指，按眼骨估计嘴部并反推杯底，保留无眼骨回退。
- tools/verify-campus-cycle.mjs 检查网格边界，verify-reader-trip.mjs 测四指第三节半径，ci-screenshots.mjs 增加 study_sip。同步 TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG、CAMPUS_REFERENCE。
- npm run build 退出 0，index-B-A8WObj.js。17 项离线检查通过，后续调整杯子倾角，最终构建通过读者往返、双端桌面接触、30 段步行、人群通行、桌面 5 个及模拟手机 3 个机位检查。五楼读者 33 帧举杯，杯底抬高 18.3 厘米，指节相对目标半径最大偏差 3.53 毫米。
- 风险和下一步见 KNOWN_ISSUES。接手先核对远端，新建独立分支。fetch 核实 origin/main@c1b67b1，功能分支推送、main 发布及部署 ID 待核验。

# v152 正式发布 · 2026-12-14 22:58 北京时间

电脑 Codex，codex/v152-release-notes，基线 main@d59dc0a。本轮仅更新 HANDOFF、TASKS、CHANGELOG 的发布验收记录，跳过重复部署。完整开发说明见下条。

- ls-remote 核实 codex/v143-152-campus@ff0604c 和 main@d59dc0a，合并前后文件树一致。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49310662323)成功，Cloudflare 92287865。正式首页与 index-CWsKZxhP.js HTTP 200，脚本 SHA-256 与本地一致。
- 正式站桌面和模拟手机各 15 段步行、三栋建筑双视角、读者上下楼往返、拉椅、离屏和饮水通过。[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49310662275) 220 个机位无控制台错误、无请求失败，所有构建文件小于 25 MB。fetch 核对 ci-shots@f1ead48 的 shots/main-d59dc0a 中有 220 张图与 220 份统计。
- 文档推送后核对 main。接手先检查新分支，保留原片在本地。优先实测手机性能、复核塔楼透视、补访客避让和手指握持。其余限制见 KNOWN_ISSUES。

# v143–v152 · 2026-12-14 22:34 北京时间

电脑 Codex，分支 codex/v143-152-campus，基线 origin/main@d287025。目标为航拍实景、人物行为与上轮遗留验证。

- tools/track-plaza.py、survey-views、compare-campus、ci-screenshots 和 src/main.js 支持连续帧复核、两组视角拟合、80 个区域机位与标记导出。仅提交工具与数值，资料依据见 CAMPUS_REFERENCE。
- src/landmarks、gateGarden、plazaFold、libraryFacade、shoreDetails 更新正门、树人广场、门厅及岸边。aoBaker、roomLight、glassLight、perfOptimizer 调整局部遮蔽、反射和小物件裁剪。
- characters、campusRhythm、routines、motion、footing、physics、interiors 改进人物身形、分区人流、离屏往返、相遇、步态、活动座椅、伸手与手掌朝向。离屏仅保存路线与状态。512 人是日程统计人数。
- tools/verify-* 扩展回归。npm run build 退出 0，入口 index-CWsKZxhP.js。17 项离线检查通过，480 组 155304 帧鞋底检测无超过 2 厘米穿入。桌面和模拟手机各 15 段路线、课堂与排队、7 区人群、阅览、门槛、读者及 89 对图片工具测试通过。44 桌面、6 手机截图通过，修复 7 个机位和腕部朝向后重测 10 桌面和 3 手机、桌面物品与读者。座椅移动 0.19 米，24 帧触发伸手检查。
- 腕部修正前 index-Kth2hIhU.js 在 SwiftShader 模拟手机上运行 3611 秒，14967 帧，未丢失上下文。末次几何体 726、纹理 427、浏览器报告 JS 堆 148 MB。未排除长期缓慢增长。模拟手机图书馆前 222 次绘制，岗亭 262，未达 150。未测真机。剩余塔楼透视、完整室内与逐指抓握等见 KNOWN_ISSUES、TASKS、ROADMAP。接手先核对远端和发布记录，优先补真机性能、实测参照和人群拥堵。
- fetch 已核对 origin/main@d287025，开发分支推送、main 发布、Actions、正式入口及部署 ID 待核验。

# v142 已上线 · 2026-12-14 21:04 北京时间

电脑 Codex，codex/v142-release-notes，基线 main@2caa6fa。目标为记录部署和线上测试，仅改 HANDOFF、TASKS、CHANGELOG，跳过重复部署。功能变更及决策见下条。

- ls-remote 核实 codex/v133-142-campus@f04d71e 及 main@2caa6fa，树相同。构建退出 0，[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49289669472)成功，Cloudflare ba409638。正式首页和 index-CZQkmA-J.js HTTP 200，入口 SHA-256 与本地一致。
- 正式站桌面及模拟手机各 10 段行程通过。另验三栋建筑双视角进门、读者五段往返、离屏上楼、饮水及背包恢复。[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49289669449)成功，fetch 核实 ci-shots@523719e 的 shots/main-2caa6fa 含各 150 份图片及统计。
- 文档提交推后核对 main。下轮先拉取再新开分支，优先检查真机负载、返程拥堵和长期内存变化。部分计划仍待实现，见 KNOWN_ISSUES。

# v133–v142 · 2026-12-14 20:46 北京时间

电脑 Codex，codex/v133-142-campus，基线 origin/main@c9237b9。目标为实景主轴、步态与持续校园活动。本轮整合发布已验证的部分，未完成项见 KNOWN_ISSUES。

- src/plazaFold、landmarks、gateGarden、libraryFacade、shoreDetails、environment 按航拍和既有资料重建树人广场曲面、入口及岸景细节。config、campusLife、main、seating 更新地名。资料依据见 CAMPUS_REFERENCE。
- footing、characters、characterAppearance、readerClock、routines、study、motion、publicRooms、audio、perfHud 改进楼梯落脚、外观、离屏进度、拉椅放包、饮水、避让、脚步声和分辨率调节。离屏按分区估时，实际入场重新检查座位。
- tools 增加 42 机位表、叠图测量、读者与动作回归、长测。同步维护 TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG。npm run build 退出 0，index-CZQkmA-J.js。16 项离线测试、51 组图片及双端各十段步行、过门、阅览、同伴、手部和人群回归通过。最终构建复测离屏读者及双端各 4 个重点视角。修正离屏返程座位前的构建完成 30 分钟模拟手机长测，堆内存约 109 至 131 MB，未丢失上下文，真机性能待测。
- fetch 核实 main@c9237b9，开发分支与 main 推送及正式部署 ID 待核验。接手先同步远端，复查座椅和背包手部接触、跨层拥堵与长期内存，不提交本地航拍。

# v132 已发布 · 2026-12-14 19:40 北京时间

电脑 Codex，codex/v132-release-notes，基线 main@936b924。目标为记录发布结果，仅更新 HANDOFF、TASKS 和 CHANGELOG。开发内容和技术决策见下条。

- git ls-remote 核实 codex/v123-132-campus@ab60518 和 main@936b924，文件树一致。发布记录提交跳过重复部署，推送后再核对引用。
- 完整构建退出 0，[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49275409369)，Cloudflare 17d3a94c。正式首页和 index-Cx1hKQSX.js 返回 200，线上 SHA-256 与本地一致。
- [截图回归通过](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49275409127)，fetch 核对 ci-shots@4a00d8f 下 shots/main-936b924 含 108 张图片及 108 份统计。工作流提示 Node 20 弃用，后续升级 Actions。
- 正式站桌面、模拟手机各六条连续路线与桌面读者往返通过。另在本地双端验证五栋建筑不同角度过门、阅览室、同伴避让、学习道具手部接触。下一轮先拉取 main，新建独立分支，按 KNOWN_ISSUES 复查真机性能及跨区活动。

# v123–v132 主轴步行与阅览 · 2026-12-14 19:25 北京时间

电脑 Codex，codex/v123-132-campus，基线 origin/main@40b9e6d。目标为改善校门至图书馆的实景和人物连续性，整合一次发布。

- src/footing、player、interiors 对折返梯按踏面相位锁脚、限速并缓冲镜头。routines、motion、study 增加首名到馆通勤者跨区上楼、找座、开合电脑、返回及阅读视线。室内仅推进已加载区域。
- axisSurvey、landmarks、axisGarden、environment、libraryFacade、glassLight、perfOptimizer 调整估算机位、林冠、雕塑、水池、外檐、玻璃及细节距离。依据和局限见 CAMPUS_REFERENCE、KNOWN_ISSUES。同步维护 TASKS、ROADMAP、CHANGELOG。
- tools 增加 compare-campus.html、verify-stair-feet、verify-reader-trip，ci-screenshots 增加竖屏雕塑构图。npm run build 退出 0，入口 index-Cx1hKQSX.js。15 个非浏览器脚本通过，含 96 组落脚。浏览器双端各六条连续路线，三栋建筑双视角过门、读者五段往返通过。真机性能未测，模拟手机部分机位超预算。
- fetch 核实 main@40b9e6d，开发分支及 main 推送、工作流、正式站和部署 ID 待核验。下轮先核对远端再开新分支。复查阶梯转身、人物分区等待、实景比例和低档性能，勿将本地航拍素材提交。

# v122 已上线 · 2026-12-14 16:16 北京时间

电脑 Codex，codex/v122-release-notes，基线 main@ad6b1b6。核验正式发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。开发决策和文件见下一条。

- ls-remote 和 fetch 核实 codex/v122-ground-contact@b50d477 与 main@ad6b1b6，文件树一致。构建退出 0。[部署工作流](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49239788781)成功，Cloudflare Pages 部署 d61b7835。正式首页和 index-DmnViiA1.js 均 HTTP 200，入口 SHA-256 与本地一致。
- 线上路线、桌面和模拟手机各 6 条连续步行通过。[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49239788660)成功，ci-shots@02e5463 的 shots/main-ad6b1b6 已核对 108 张截图与 108 份记录，无控制台错误或请求失败，单文件均小于 25 MB。
- 下轮从最新 main 新开分支。建议复查台阶和斜切路沿的连续落脚，补测多人场景手机真机帧时。坡面测试仍有毫米级鞋底穿地。

# v122 树木近景、铺装与脚步 · 2026-12-14 15:57 北京时间

电脑 Codex，codex/v122-ground-contact，基线 origin/main@db7b98f。目标是改善近景树干、干湿石板和坡面人物落脚。

- src/foliage.js、axisGarden.js、landmarks.js 改用分段树干、连续树皮纹理和弯曲入土的广场树根，底部半径保持在原有范围内，形状为视觉估算。
- src/photoRealShader.js、aoBaker.js 按现有贴图分格处理近处板边法线，雨后非积水处也保留水膜。烘焙克隆保留地面材质钩子。默认广场石板未经过克隆，两项分别测试。
- src/footing.js 为玩家和近处行人增加横坡测量，以中点识别高度跳变，不改变导航、碰撞或相机。tools/verify-gait.mjs、verify-ground-contact.mjs 和 ci-screenshots.mjs 扩展姿势、树根、材质与三处截图回归。同步更新任务、风险、路线和记录。
- npm run build 退出 0，入口 index-DmnViiA1.js。修复原女性横坡步行超限。两款角色 7 个坡面 3 种动作共 2520 帧，最大穿地约 6 毫米。树干、烘焙及地面、立面、图书馆、中轴、光照、材质、裁剪、室内灯光通过。模拟手机与桌面中档各 14 景、高档 5 景通过，双端各 6 条连续路线通过。
- fetch 核实 origin/main@db7b98f。开发分支推送、正式发布和部署 ID 待核验。后续核对最新 main，复查真实台阶边缘和真机多人帧时。坡面测试为模拟，未覆盖所有地形。

# v121 已上线 · 2026-12-14 15:25 北京时间

电脑 Codex，codex/v121-release-notes，基线 main@e6eb770。核验正式发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。开发决策和文件见下一条。

- ls-remote 和 fetch 核实 codex/v121-canopy@1e2ab52 与 main@e6eb770，文件树一致。构建退出 0。[部署工作流](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49232695168)成功，Cloudflare Pages 部署 322d995e。正式首页和 index-Cix4KU3P.js 均 HTTP 200，入口 SHA-256 与本地一致。
- 线上路线及桌面、模拟手机各 6 条连续步行通过。[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49232695212)成功，ci-shots@f17bda7 的 shots/main-e6eb770 已核对 105 张截图与 105 份记录，无控制台错误或请求失败，单文件均小于 25 MB。
- 下轮从最新 main 新开分支。低档窗面使用贴图估算，地被增加了近景三角形，建议复查真机帧时和花坛远近切换。

# v121 低档立面、树冠与地被 · 2026-12-14 15:07 北京时间

电脑 Codex，codex/v121-canopy，基线 origin/main@af97332。目标是改善低画质窗户、林冠透光与地被衔接，保留原有行走和碰撞。

- src/facadeFinish.js、worldBuilder.js 按现有五套外墙贴图校准窗洞，使用已有金属度通道控制反射，近景限制窗间墙溢光，远处淡出遮罩。窗洞比例为图集估算，低档不新增立体窗框。
- src/foliage.js 固定香樟与银杏枝团分布，调整外叶与内层色差。透光使用真实太阳方向并按天气衰减，避免夜晚沿用月光方向。
- src/axisGarden.js、landmarks.js 把中轴大花坛两层硬边盒体改成带顶点色的起伏表面和侧边，增加局部草丛。沿用原有花坛碰撞。
- tools/verify-facade-finish.mjs、ci-screenshots.mjs 增加树冠日夜机位、复现、光照、花坛边界和窗面测试。任务、风险、路线、更新记录随版本同步。
- npm run build 退出 0，入口 index-Cix4KU3P.js。立面、图书馆、中轴、光照、材质、裁剪和室内灯光测试通过。桌面中档和模拟手机低档各 17 景、高档 5 景通过，双端各 6 条路线通过。对比 v120，低档 window_detail 均为 59 次绘制、146320 三角形。bed_foliage 低档均为 164 次，415096 增至 424984，中档 312 增至 313 次，902776 增至 941656。仅为固定机位统计。
- fetch 核实 origin/main@af97332。开发分支推送、正式部署及部署 ID 待核验。下轮接手前核对 main，建议优先测手机真机帧时和远近切换，复查低档图集边缘。

# v120 已上线 · 2026-12-14 14:42 北京时间

电脑 Codex，codex/v120-release-notes，基线 main@634e55a。核验发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md。文档提交跳过重复部署，推后核对 main。开发决策和文件见下一条。

- ls-remote 和 fetch 核实 codex/v120-facades@f0bfc84 与 main@634e55a，文件树一致。构建退出 0。[部署工作流](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49226346981)成功，Cloudflare Pages 部署 907f458f。正式首页和 index-Cer92n3i.js 均 HTTP 200，脚本 SHA-256 与本地一致。
- 线上路线及桌面和模拟手机各 6 条连续步行通过。[全校回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49226347119)成功，ci-shots@b482c09 的 shots/main-634e55a 已核对 103 张截图与 103 份记录，无控制台错误和请求失败，单文件小于 25 MB。
- 下轮从最新 main 新开分支。建议优先补低档立面层次和真机性能验证。中高档花坛近景面数增加，窗后光影为近似。

# v120 近景立面与花坛 · 2026-12-14 14:20 北京时间

电脑 Codex，codex/v120-facades，基线 origin/main@ee69768。沿用 v119 光照，改善人文楼等普通楼近景、夜景泛光和广场植物。

- src/facadeFinish.js、facadeGen.js、worldBuilder.js 为中高档程序化外墙增加石材分格，复用原始 8 米 UV 和实例批次。每窗由 72 改为 66 个三角形，加入斜边、内壁、压条和错层窗梃。窗后光线随视角、卷帘和窗边遮挡改变，房间位置固定。低档保留贴图立面。
- src/main.js 收窄后期夜间泛光，src/axisGarden.js 调整草丛弯折、叶色和花坛叠叶，沿边缘缩小株幅。未修改行走和碰撞。尺寸与窗后景深为视觉估算。
- tools/verify-facade-finish.mjs 检查窗框净空与面数、材质组合、草叶和边界。tools/ci-screenshots.mjs 加入人文楼日夜、花坛近景。同步更新任务、路线、风险与版本记录。
- npm run build 退出 0，index-Cer92n3i.js。窗框、图书馆、过街、光照、室内灯光、纹理、距离裁剪通过。桌面中档与模拟手机低档各 13 景，高档 5 景通过，无控制台或请求错误。双端各 6 条连续路线通过。
- fetch 核实 origin/main@ee69768，开发分支、正式部署及部署 ID 待核验。下轮核对最新 main，优先复查花坛附近帧时和低档立面。真机未测。

# v119 已上线 · 2026-12-14 13:53 北京时间

电脑 Codex，codex/v119-release-notes，基线 main@cb13800。核验发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。技术决策与文件见下一条。

- ls-remote 和 fetch 核实 codex/v119-lighting@b69f5ad 与 main@cb13800，合并前后文件树一致。构建退出 0。[部署工作流](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49221268120)成功，Cloudflare Pages 部署 16604813。正式首页和 index-Bm-zPKYM.js 均 HTTP 200，脚本 SHA-256 与本地一致。
- 线上阅览室接触、桌面和模拟手机各 6 条连续路线通过。[全校回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49221268112)成功，ci-shots@ba6a76f 的 shots/main-cb13800 已核对 100 张截图与 100 份记录，无控制台错误和请求失败，单文件均小于 25 MB。
- 下轮从最新 main 新建分支。建议 v120 复查建筑表面与高档夜间泛光。手机真机待测，局部反射有刷新间隔。

# v119 校园光照 · 2026-12-14 13:40 北京时间

电脑 Codex，codex/v119-lighting，基线 origin/main@d07090d。目标是改善日照、环境阴影、天空、曝光及幕墙反射，保留手机步行体验。

- src/environment.js、lighting.js、main.js 按太阳高度和天气分配光照，改善地平线、云层与昼夜过渡，按曝光级平滑测光。roomLight.js、doorViews.js、windowViews.js 统一室内日照与门窗外景，绘制中断也恢复天空状态。
- worldBuilder.js、apronShade.js 在散水平台批量绘制沿墙衰减的接触阴影。glassLight.js、landmarks.js、facadeGen.js、libraryFacade.js、textures.js 保留窗框遮罩和原有室内细节，按玻璃反射方向叠加天光。中高画质在光照稳定时保留局部反射，低档不采集立方体贴图。
- tools/verify-lighting.mjs、ci-screenshots.mjs 增加光照测试和四个机位。npm run build 退出 0，入口 index-Bm-zPKYM.js。光照、室内灯光、距离裁剪、纹理、阅览接触和双端各 6 条路线通过。桌面中档和模拟手机低档各 17 景、高档 3 景通过，无控制台及请求错误。同步更新任务、风险、路线与更新记录。
- fetch 核实 origin/main@d07090d，开发分支推送、正式发布及部署 ID 待核验。接手前核对 main 与工作流。后续复查真机帧率、高档夜景泛光和大角度幕墙。反射为近似，未做光线追踪。

# v118 已上线 · 2026-12-14 13:02 北京时间

电脑 Codex，codex/v118-release-notes，基线 main@8008727。核验发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。技术决策与文件见下一条。

- ls-remote 和 fetch 核实 codex/v118-survey@fa3d780 与 main@8008727 文件树一致。构建退出 0。[部署工作流](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49214288649)成功，Cloudflare Pages 部署 8464adc2。正式首页和 index-Bh-JBipG.js 均 HTTP 200，入口脚本 SHA-256 与本地一致。
- 线上弯道、花坛贴边、正门、地图及双端各 6 条连续路线通过。[全校回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49214288610)成功，ci-shots@5b7d7cc 的 shots/main-8008727 已核对 96 张截图与 96 份记录，无控制台错误及请求失败，单文件小于 25 MB。
- 下轮从最新 main 新开分支，建议 v119 用相同机位复查日照与阴影。路段、估算及参考图边界详见 CAMPUS_REFERENCE.md，手机真机表现与更远路段待核。

# v118 中轴实景校准 · 2026-12-14 12:42 北京时间

电脑 Codex，main 从 v110 快进至已核实的 v117@e6a1e30，独立分支 codex/v118-survey。目标为按原片与公开照片复核空间关系并校准图书馆至校训墙样段。

- CAMPUS_REFERENCE.md 记录航拍 04:44–05:02、官网照片和卫星图依据。src/axisSurvey.js、config.js、campusAxis.js 保存参考机位、弯道和绿化位置。landmarks.js、foliage.js 补前庭绿篱、花坛地被、中心广场色带与墙后树冠，三座侵占横道的花坛向西收 2 米。
- src/redBend.js 共享路面和步行三角形。首轮截图发现地形盖住弯道，src/shoreProfile.js 补局部细分，弯道按两侧高程采样。tools/verify-route.mjs 增查渲染网格及新路往返，verify-survey.mjs 核对底图和净空，ci-screenshots.mjs 新增七个视角。
- npm run build 退出 0，入口 index-Bh-JBipG.js。轴线、距离、空间、路线测试通过。最终构建弯道中心与地形最小采样高差约 0.15 米，桌面中画质、模拟手机低画质各 12 个机位及 6 条连续路线通过。
- fetch 核实 origin/main@e6a1e30。开发分支推送、正式部署 ID 待核验。后续 v119 建议同机位复核光照。弯道只校至际銮路北侧 x=307，远端、花色、树种和真机性能待核。不要把底图像素偏差解释为实地误差。

# v117 已上线 · 2026-12-14 11:55 北京时间

ChatGPT Work，开发分支 codex/v117-parcel 基于 main@67f61d6，发布记录分支 codex/v117-release-notes 基于 main@255eb63。目标是接续修贤园停靠动作并改善教学区课间人流。

- src/parcel.js、src/lockerStop.js、src/motion.js 在[快递柜机位](https://ncu-qianhu.pages.dev/?v=117&cam=locker_stop&time=11.9&weather=clear&view=first)演示开柜、伸手、双手搬运、装篮和随车转向。全程共用一个包裹，装好后随前叉转动，骑手隐藏才重置。src/campusRhythm.js 和 src/characters.js 按课表调节教学区密度与步速，保留近处行人。TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG 已记录范围与风险。
- 完整构建退出 0。tools/verify-locker.mjs 首次检查发现转身时包裹单次采样位移 33 厘米，加入侧步和渐进转向后降至约 7 厘米。桌面与模拟手机各九张图，阻挡等待、无越界、装件后起步通过。重新观察教学楼时上课至课间的巡游人数桌面 1 到 4，模拟手机 1 到 2。verify-life、verify-route、verify-routines、verify-crowd 通过。
- ls-remote 核实开发提交 acfe8b4，fetch 核实 main@255eb63 文件树与开发版一致。文档提交待推后复核 main，跳过重复部署。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49207320498)，Cloudflare Pages 08791167。[正式首页](https://ncu-qianhu.pages.dev/)、快递柜入口和 index-DPYpVAm5.js 均 HTTP 200，脚本与本地逐字节一致。[全校回归通过](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49207320466)，核对 [89 张截图和 89 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/7db1955/shots/main-255eb63)。
- 从最新 main 接手，继续验收通过后自动发布。仅修贤园粉色电动车演示取件，课表和柜格为模拟。待真机复查手指接触和持续性能，再考虑教学楼到食堂的人流衔接。

# v116 已上线 · 2026-12-14 11:30 北京时间

ChatGPT Work，开发分支 codex/v116-parking 基于 main@84a84d8，发布记录分支 codex/v116-release-notes 基于 main@bac5303。目标是完成生活区停车往返并补上骑车人对跨楼学生的避让。

- src/main.js 和 src/characters.js 将室外通勤者纳入避让，重置室内外切换时的速度。src/lockerStop.js 用现有骑手和车辆完成停车、跨步、锁车闪灯、柜前停留、返回与起步。src/motion.js 添加伸手触屏，src/config.js 新增 [快递柜观察机位](https://ncu-qianhu.pages.dev/?v=116&cam=locker_stop&time=11.9&weather=clear&view=first)。TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG 已记录验收和范围。
- 完整构建退出 0。tools/verify-locker.mjs 初测发现座位与车轴记录相差 15.4 厘米，按座位初始化后通过。桌面和模拟手机各六张图，往返无越界，阻挡等待、车轮静止及起步检查通过。verify-route、verify-life、verify-routines、verify-crowd 均通过。
- ls-remote 核实开发提交 b7833dd，fetch 核实 main@bac5303 文件树与开发版一致。文档提交待推后复核 main，跳过重复部署。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49204513695)，Cloudflare Pages 10adb5c8。[正式首页](https://ncu-qianhu.pages.dev/)、快递柜入口和 index-COTyIPyh.js 均 HTTP 200，脚本与本地逐字节一致。[全校回归通过](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49204513717)，核对 [89 张截图和 89 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/678ec15/shots/main-bac5303)。
- 从最新 main 接手，保留验收通过后自动发布规则。目前仅修贤园粉色电动车有此路线，停车位置按模型估算。建议补真机长时拥挤测试，再衔接开柜、拿件和放入车篮。

# v115 已上线 · 2026-12-14 10:49 北京时间

ChatGPT Work，开发分支 codex/v115-campus-life 基于 main@7ee4d5f，发布记录分支 codex/v115-release-notes 基于 main@24f1d23。目标是让生活区同行、交谈和骑行礼让更自然。

- src/characters.js 和 src/campusRhythm.js 新增两组生活区同伴，沿修贤园两排车之间的通道行走，提前判断狭路和横穿行人。电动车停车撑脚，留出重新起步时间。src/motion.js 和 src/characterAppearance.js 根据同伴节奏轮流点头、微笑和改变口型。既有就餐行程保持独立。
- 新增 tools/verify-life.mjs 验证路线、撑脚误差和起步。初版宿舍同行卡在转角，并发测试中旧构建浏览器崩溃一次。调整路线后完整构建退出 0，最终版桌面与模拟手机各四组近景，午间模拟 75 秒宿舍同行走过约 103 米，食堂约 121 米。verify-route、verify-routines、verify-crowd 分批通过。TASKS、ROADMAP、KNOWN_ISSUES、CHANGELOG 已记录进度、风险与发布。
- ls-remote 核实开发提交 88e414e，fetch 核实 main@24f1d23 文件树与开发版一致。文档提交待推后复核 main，跳过重复部署。[发布成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49199079274)，Cloudflare Pages fd6a542f，[正式首页](https://ncu-qianhu.pages.dev/) 和 index-B0Z36Ruz.js 均 HTTP 200，入口脚本与本地逐字节一致。[全校回归通过](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49199079272)，核对 [89 张截图和 89 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/e7edde3/shots/main-24f1d23)。
- 接手从最新 main 开始。需真机检查雨天间距和长时性能。骑行礼让暂未覆盖独立跨楼通勤者，下一轮建议补齐，再衔接下车、锁车、步行及取车。继续执行验收通过后自动发布。

# v114 已上线 · 2026-12-14 10:20 北京时间

ChatGPT Work，开发分支 codex/v114-campus-fronts 从 main@3b96021 开始，发布记录分支 codex/v114-release-notes 基于 main@4b83317。目标是让教学楼、宿舍和食堂在昼夜漫游时更容易区分。

- src/roomFronts.js 和 src/landmarks.js 用两张日夜图集保持 64 个窗景的位置一致，打散重复亮灯。补齐慧源楼分窗、修贤园雨棚灯、公告栏和外机格栅。src/worldBuilder.js 和 src/facadeGen.js 共享遮阳翼位置，避免外机穿插。未改路线和碰撞。
- tools/verify-room-fronts.mjs 检查分区、坐标和朝向等。tools/verify-gate-light.mjs 增加 SURFACES=fronts。完整构建、九组专项检查通过，桌面中画质与模拟手机低画质各九组画面通过。两端低画质各六条步行路线通过。CAMPUS_REFERENCE、TASKS、ROADMAP、KNOWN_ISSUES 和 CHANGELOG 已更新依据、进度、风险与发布记录。
- ls-remote 核实开发提交 e17a113，fetch 核实正式合并 4b83317 与开发版文件树相同。文档提交待推送后核对 main，跳过重复部署。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49195737211)，Cloudflare Pages d49369c7，[正式首页](https://ncu-qianhu.pages.dev/) 和 index-DpKPfYik.js 均 HTTP 200，脚本与本地逐字节一致。[全校检查通过](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49195737186)，已核对 [89 张截图与 89 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/d6f7db1/shots/main-4b83317)。
- 从最新 main 接手。窗景是平面示意，待补侧视实拍比对和真机长时帧率、发热检查。建议下一轮跟进宿舍至食堂的人流及停车动作。延续验收通过后自动上线规则。

# v113 已上线 · 2026-12-14 01:10 北京时间

ChatGPT Work，codex/v113-release，基线 main@f4c055c。用户要求现在上线，今后双端完成修改并通过验收后直接发布，无需再问或等整阶段结束。已更新 AGENTS.md、DEVELOPMENT.md、ROADMAP.md 的发布规则，TASKS.md、CHANGELOG.md 和本交接记录发布状态。仅文档提交跳过重复部署。

git fetch 已核实两轮 67be8e7、74661c7 合入 f4c055c，合并树与开发版一致。自动发布规范已通过 ls-remote 核实 main@fa6c508，本次回归记录待推后核实。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49136903375)，Cloudflare Pages 部署 dc28cd55，[正式站](https://ncu-qianhu.pages.dev/) 首页和 index-DT9zXc7O.js 均 HTTP 200，脚本与本地逐字节一致。

构建退出 0，八组专项检查通过，复核同构建 16 组画面。桌面及模拟手机分别通过六条步行路线。[全校截图任务](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49136903389) 已通过，核对 [89 张截图与 89 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/5fe1b52/shots/main-f4c055c)。接手从最新 main 建分支，继续教学楼和宿舍区，补真机帧率、发热和倒影遮挡复查。

# v111～v113 联合升级第二轮 · 2026-12-14 00:42 北京时间

ChatGPT Work，codex/v111-113-lakeside，接续 codex/v111-113-world@67be8e7。目标是让图书馆湖侧的玻璃、夜间灯光和倒影一致，并改善近岸层次。正式站保持 v110，8f3d09f，部署 3311cf12，未发布预览。

- src/lakeFacade.js、libraryFacade.js、landmarks.js 增加幕墙分格及层间构件。与 water.js 共用朝湖窗灯贴图，101 格模拟亮窗。foliage.js、worldBuilder.js、main.js 传递树冠高度图，近似遮挡反射线，不重绘全景。侧面、桥梁和细枝遮挡仍需复查。
- src/bankPlanting.js、shoreDetails.js 让五段岸坡的灌木、花丛共用风场，复用草地采样避开桥头和已注册铺装。同步更新实景依据、任务、问题、更新记录。
- npm run build 退出 0，入口 index-DT9zXc7O.js。tools/verify-library-facade.mjs、verify-shore.mjs 新增窗灯、树高、花丛避让和季节切换测试，与光照、距离、纹理、过街、田径、室内光照共八组通过。tools/verify-gate-light.mjs 的 SURFACES=lake 双端共 16 组通过。湖岸白天模拟手机低档 168 次绘制、292950 面，桌面中档 343 次、679011 面，各增加两次绘制。低档仍超 150 次目标，真机帧率与发热待测。
- git fetch 核对上轮 67be8e7 和 main@cb4f66b，本分支随交接提交，远端提交号待核对。下一轮接本分支，重点复核教学楼、宿舍和长楼遮阳翼，补连续行走和手机性能验收。保留固定入口和本轮回归。

# v111～v113 联合升级首轮 · 2026-12-14 00:04 北京时间

ChatGPT Work，codex/v111-113-world，基线 main@cb4f66b。按整体提升画面和分阶段验收的目标，先做能跨区域复用的室外改进。更新路线、任务、已知问题和更新记录。

- src/environment.js 分层绘制远山和树带，改善晴天、晚霞和夜间人物照明。宽屏发现云穹被远裁面切成圆环，改为固定最远深度并先于天际线绘制，复查湖岸和正门通过。
- src/worldBuilder.js 将部分长楼的竖向遮阳翼并入原有外檐批次，位于首层以上。src/terrain.js、foliage.js 统一草色与草丛长势，调整树冠比例和远树受光。src/main.js、water.js 用图书馆坐标及塔楼、裙房简化体计算倒影，不增加镜像场景绘制，未模拟沿岸遮挡。
- npm run build 退出 0，入口 index-GTGkbmfA.js。光照、距离切换、墙缝、过街、田径、室内采光、图书馆外立面与岸线共八组通过。SURFACES=world TIERS=low,medium node tools/verify-gate-light.mjs 新增八组场景且检查无效机位。Chromium 模拟手机、桌面共 16 组通过。正门中档 453 次绘制、868309 三角面，低档 226 次、459808 面，仍超手机目标。
- git fetch 与 ls-remote 核实 main@cb4f66b，开发分支提交号待推后核对。正式站仍为 v110（8f3d09f，部署 3311cf12），未触发预览。下一轮接此分支复查长楼遮阳翼及湖面夜景遮挡，补核心建筑实景建模、移动近景、真机性能及阶段整体验收，勿把首轮当成三代全部完成。

# v110 已上线 · 2026-12-13 23:15 北京时间

电脑 Codex，codex/v110-release-notes，基线 main@8f3d09f。核验发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md。文档提交跳过重复部署，推后核对 main。技术决策与文件见下一条。

- ls-remote 和 fetch 核实 codex/v110-continuity@540e580 与 main@8f3d09f，文件树一致。构建退出 0。工作流 49125204378 成功，Cloudflare Pages 部署 3311cf12。正式首页和 index-b_xT1HNn.js 均为 HTTP 200，入口脚本 SHA-256 与本地一致。
- 正式站桌面及模拟手机各 6 条路线、五栋建筑各 10 轮往返通过。截图工作流 49125204208 成功，ci-shots@8eb416c 的 shots/main-8f3d09f 有 89 张截图与对应记录，控制台错误及请求失败均为零，单文件小于 25 MB。
- 下轮从最新 main 开独立分支，优先真机长时性能与实拍对照。远近树形切换仍可能可见，手机实机帧率、发热及 Actions 的 Node 20 弃用警告待跟进。

# v110 连续漫游 · 2026-12-13 23:01 北京时间

电脑 Codex，codex/v110-continuity，基线 origin/main@e995eef。目标为连续步行时稳定远近景切换，减少重复绘制，保持进出室内画面连贯。

- src/perfOptimizer.js、campusLife.js 为街景与自行车加入切换缓冲，静止时跳过重复裁剪。src/foliage.js 保留 6 米采样，近树按批次变化重排，远树用末项填空和反向索引局部更新。3 米试验增加直行开销，已舍弃。
- src/doorViews.js 按可见门洞绘制并响应天气。src/main.js 切换房间时刷新门窗和动态分辨率采样，返回室外重算裁剪。新增 tools/verify-distance.mjs 检查临界往返、多批次延迟上传及门洞状态。
- npm run build 退出 0，入口 index-b_xT1HNn.js。距离、光照与窗景测试通过。桌面和模拟手机各 9 个机位、6 条步行路线共约 1686 米/端、五栋各 10 轮进出通过。模拟 12000 棵树直行 400 米，远树矩阵声明上传量由全量 50688000 降至 9333632 字节，未测实际显卡带宽。
- fetch 核实 origin/main@e995eef。开发分支推送及正式部署 ID 待核验。下一轮需实机检查发热与帧率，复查高画质、树形切换和长时行走。禁止将模拟数据换算为实际帧率。

# v109 已上线 · 2026-12-13 22:35 北京时间

电脑 Codex，codex/v109-release-notes，基线 main@5545113。核验发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。技术决策与文件见下一条。

- ls-remote 与 fetch 已核实 codex/v109-interiors@8e85ae4 与 main@5545113，文件树一致。构建退出 0。工作流 49120793521 成功，Cloudflare Pages 部署 546752a6，正式首页和 index-BFJbN0wi.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- 线上桌面与模拟手机换座、阅读手势高度、晴雨昼夜和各 15 条导航通过。截图工作流 49120793557 成功，ci-shots@1e6ac36 的 shots/main-5545113 有 89 张截图及对应记录，控制台错误和请求失败均为零，单文件小于 25 MB。
- 下轮从最新 main 新开 v110 分支，复查全校连续漫游和真机性能。窗位与指尖接触仍需对照，Actions 的 Node 20 弃用警告待处理。

# v109 室内采光与阅读 · 2026-12-13 22:20 北京时间

电脑 Codex，codex/v109-interiors，基线 origin/main@a1adadd。目标为连贯的室内光照、窗景和桌面动作。

- src/roomLight.js、main.js、doorViews.js、interiors.js 统一门洞和室内日照、阴雨补光，绘制后恢复室外光源。windowViews.js 按视野选窗和刷新，西窗取景面移出相邻教学楼，避免中画质看到楼板。
- deskFinish.js、publicRooms.js 及室内模块共享木纹。study.js、player.js、motion.js 修正换座后桌沿偏移，补充屏幕、书页、接触阴影和翻页回手。
- tools/ci-screenshots.mjs 增加四个窗景机位，新增 verify-room-light、verify-study-contact 回归。npm run build 退出 0，入口 index-BFJbN0wi.js。采光、步态、材质、阅读、桌面接触、五栋进出和导航通过。桌面中画质和模拟手机低画质各 11 个机位无报错或请求失败。
- fetch 已核实 origin/main@a1adadd。开发分支推送、主线发布和部署 ID 待核验。后续 v110 复查连续漫游与真机负载。窗位为估算，手部只测指根，接手时保留不同画质回归。

# v108 已上线 · 2026-12-13 21:45 北京时间

电脑 Codex，codex/v108-release-notes，基线 main@6525fb3。核验发布，更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。技术决策与文件见下一条。

- ls-remote 和 fetch 核实 codex/v108-campus-routines@09544c1 与 main@6525fb3，文件树一致。构建退出 0。工作流 49115770908 成功，Cloudflare Pages 部署 33d28f40。首页与 index-EFEUCuGy.js 均为 HTTP 200，脚本 SHA-256 与本地一致。
- 首次正式站导航等待页面加载超过 30 秒，测试等待上限调至 180 秒重试后桌面与模拟手机的同行、满座恢复、课间离座和各 15 条导航通过。工作流 49115770984 成功，ci-shots@aa5cd29 的 shots/main-6525fb3 含 85 张截图和对应记录，控制台错误和请求失败均为零，构建单文件均小于 25 MB。
- 下轮从最新 main 开独立分支推进 v109 室内体验。课表为模拟值，多组会车、实机负载及首次加载耗时待测。

# v108 人物日程与互动 · 2026-12-13 21:29 北京时间

电脑 Codex，codex/v108-campus-routines，基线 main@b6f9280。目标为改善上下课、排队就餐和同行避让。

- src/campusRhythm.js 集中模拟课段、用餐时间、同伴队形与座位选择。characters.js 接入正门同伴，低画质多保留一名行人。interiors.js、main.js 让教师、学生与课堂访客使用模拟时段。routines.js 在窗口预留可用座位，满座时在队首等候，调整托盘交接。tools/verify-routines.mjs、verify-crowd.mjs、ci-screenshots.mjs 覆盖行为和视觉，五份管理文档同步范围和限制。
- npm run build 退出 0，入口 index-EFEUCuGy.js。Chrome 桌面、模拟手机各 7 个机位、6 段步行及 15 条导航通过。90 秒正门同行约 130 米，间距约 0.76 至 1.35 米，遮挡后恢复并排。左侧六席全满、仅释放邻桌一席及恢复供餐测试通过，三人各完成两次用餐。课堂保座与下课释放、五室活动、人群路线、桥面及步态检查通过。
- fetch 核实 origin/main@b6f9280，开发分支及主线推送和正式部署待核验。模拟时段并非实测课表，待核实多组会车和真机帧率。下轮 v109 从最新主线复查室内光照与道具接触。

# v107 已上线 · 2026-12-13 21:11 北京时间

电脑 Codex，codex/v107-release-notes，基线 main@19e8a1b。核验正式发布并更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。技术决策与业务文件见下一条。

- ls-remote 和 fetch 已核实 codex/v107-gait@1299aa1 与 main@19e8a1b，文件树一致。构建退出 0。工作流 49112572682 成功，Cloudflare Pages 部署 0b646c09，首页和 index-8SdE5_Ub.js 均为 HTTP 200，线上脚本 SHA-256 与本地一致。
- 正式站桌面和模拟手机各 15 条导航及润溪湖走跑跳通过。各 171 帧接地采样，较低一只鞋的最低点约为地面下 4.4 至上 4.6 毫米。截图工作流 49112572729 成功，ci-shots@ecce76a 的 shots/main-19e8a1b 含 82 张截图和对应记录，控制台错误与请求失败均为零，单文件均小于 25 MB。
- 下轮从最新 main 开独立分支，v108 接续日程互动。急转、台阶与手机实机性能待测。

# v107 人物步态与外观 · 2026-12-13 20:58 北京时间

电脑 Codex，codex/v107-gait，基线 main@d9c1623。目标为改善玩家与路人鞋底接触、坡面步态和背包外观。

- src/footing.js 从蒙皮鞋底取点，按当前骨长求解膝盖、脚踝与重心，仅修改渲染骨架。player.js 按实际位移限制步频。characters.js 和 routines.js 为近处室外行人及通勤者接入脚底采样，14 至 24 米淡出。背包保留单网格并增加织带、前袋和布料过滤。tools/verify-gait.mjs、verify-bridge-walk.mjs 和 ci-screenshots.mjs 增加模型、桥上走跑跳及动态机位检查。五份管理文档更新依据与限制。
- npm run build 退出 0，入口 index-8SdE5_Ub.js。男女模型在平地与正负 24% 坡面共 1080 帧，最低点穿地最深约 6 毫米。Chrome 桌面、模拟手机各抽查 171 帧桥段接地，较低一只鞋的最低点约在地面上下 5 毫米内，另有 22 帧腾空。双端各 5 个机位、6 段步行、15 条导航通过。人群与就餐、地图分享、正门与过街测试通过。
- fetch 核实 origin/main@d9c1623。开发分支、主线及部署待推送核验。实机性能、急转与高台边缘待复查。v108 继续日程和互动，换模型后重跑鞋底测试。

# v106 已上线 · 2026-12-13 20:38 北京时间

电脑 Codex，codex/v106-release-notes，基线 main@26d7041。核验正式站并更新 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推后核对 main。实现文件及决策见下一条。

- ls-remote、fetch 已核实 codex/v106-road-approaches@e235266 和 main@26d7041，文件树一致。构建退出 0。工作流 49109443297 成功，Cloudflare Pages 部署 fd501b43，正式首页与 index-BExOSPPL.js 均为 HTTP 200，脚本 SHA-256 与本地一致。线上桌面和模拟手机各 15 条导航通过。
- 工作流 49109443311 通过。ci-shots@5f351a1 的 shots/main-26d7041 含 80 张截图及对应记录，控制台错误和请求失败均为零，构建单文件均小于 25 MB。
- 下一轮从最新 main 开独立分支推进 v107 人物步态与动作。现场尺寸和手机实机性能仍待确认。

# v106 隆基路和润溪湖桥头 · 2026-12-13 20:26 北京时间

电脑 Codex，codex/v106-road-approaches，基线 main@87c2474。目标为改善图书馆、校训墙过街和拱桥衔接。

- src/roadApproaches.js、landmarks.js 和 terrain.js 统一桥面和行走曲线，桥东端接平木台，调整石材比例。隆基路两侧增加贴路路缘石与过街缓坡，排水箅避开斑马线。textures.js 更新支路边沟。tools/verify-approaches.mjs、ci-screenshots.mjs 补充自动采样和三个固定机位。六份记录同步技术依据与风险。
- npm run build 退出 0，入口 index-BExOSPPL.js。桥面 3300 点、过街开口、路缘接缝、岸线、材质、光照、体育区、图书馆验证通过。首轮发现校训墙开口边缘残余凸起，扩宽后复测通过。地图、分享、正门通行测试通过。最终构建 Chrome 桌面和模拟手机各 6 个机位、6 段连续步行及 15 条导航通过，截图无控制台错误和请求失败。
- fetch 核实 origin/main@87c2474。开发分支、主线及正式部署待推送核验。下一轮 v107 复查人物步态。路缘、排水和铺地尺寸均为估计，待现场及真机核对，西桥头仍为观景端。

# v105 已上线 · 2026-12-13 20:06 北京时间

电脑 Codex，codex/v105-release-notes，基线 main@7b8bbf9。本轮核验正式发布，仅修改 HANDOFF.md、TASKS.md、CHANGELOG.md，文档提交跳过重复部署，推送后核对 main。技术决策及实现文件见下一条。

- ls-remote 和 fetch 已核实 codex/v105-shore-landscape@19b207d 与 main@7b8bbf9，文件树一致。构建退出 0。工作流 49106492512 成功，Cloudflare Pages 部署 ba9ff493。首页及 index-Dv-QrbgI.js 返回 HTTP 200，脚本 SHA-256 与本地一致。正式站桌面与模拟手机分别通过 15 条导航测试。
- 截图工作流 49106492542 通过，ci-shots@41c41f5 的 shots/main-7b8bbf9 含 77 张截图及对应记录，控制台错误和请求失败均为零，构建单文件均小于 25 MB。
- 下一轮从最新 main 开独立分支，v106 核对道路设施与桥头铺装衔接。坡度和树位为估计，手机实机性能待测。

# v105 图书馆与润溪湖水岸 · 2026-12-13 19:54 北京时间

电脑 Codex，codex/v105-shore-landscape，基线 main@e69c1ef，目标为优化水岸、草坡、植被和地表细节。

- src/shoreProfile.js、terrain.js 将两处岸坡局部网格加密到约 2 米，采样现有水域边界并与原高程融合，保留桥台及广场。src/bankPlanting.js、shoreDetails.js、foliage.js、main.js 增加低矮石岸、垂柳、草簇、落叶、灌木和贴坡树影。src/water.js 调整反光、短波和颜色输出。src/config.js、tools/ci-screenshots.mjs、tools/verify-shore.mjs 增加观察点及回归。六份项目记录更新依据、风险与验收。
- npm run build 退出 0，入口 index-Dv-QrbgI.js。岸线、岛洞、地块接缝与面积、过街、光照、材质、田径、图书馆、路线测试通过。Chrome 桌面及模拟手机各 14 个机位、15 条导航、6 段连续步行通过，截图无控制台错误和请求失败。复查已修正岸边折角、树列避让范围、柳叶重复纹理。
- fetch 核实 origin/main@e69c1ef。开发分支推送及正式部署待核验。接手先核对发布记录。实拍地点、水位和种植位置仍为估计，手机实机性能未测。下一轮 v106 核查桥头与路面衔接。

# v104 已上线 · 2026-12-13 19:12 北京时间

电脑 Codex，codex/v104-release-notes，基线 main@c895e1e。本轮核验上线，仅更新 HANDOFF、TASKS、CHANGELOG。文档提交跳过重复部署，合并推送后核对主线提交号。技术决策与文件见下一条。

- 已用 ls-remote 和 fetch 确认 codex/v104-library-facade@e893912 与 main@c895e1e，文件树一致。构建退出 0。工作流 49101113545 成功，Cloudflare Pages 部署 bae161f8，正式站首页与 index-DF_e-Lnn.js 均 HTTP 200，入口 SHA-256 与本地一致。线上桌面、模拟手机各 15 条导航通过。
- 工作流 49101113537 成功，ci-shots@bbda907 的 shots/main-c895e1e 有 69 对图片及数据，无控制台错误或请求失败，单文件均小于 25 MB。旧版 Actions 仍有 Node 20 弃用提示。
- 下一轮先查最新 main 和未合并分支。v105 优先核实湖侧拍摄位置与岸线，勿直接照斜视图改水域。保留真机性能与其他核心建筑复核。

# v104 图书馆立面与入口 · 2026-12-13 18:57 北京时间

电脑 Codex，codex/v104-library-facade，基线 main@9666d48。按路线图从核心建筑图书馆开始，目标为校正塔身、阅览翼与进馆观感。

- src/libraryFacade.js、src/landmarks.js 按 ref/ncu_library.jpg 补竖窗、挑窗、幕墙和阅览廊带，分割穿入门厅的楼板，细化雨棚与夜间灯光。src/worldBuilder.js 对单独描绘的图书馆矩形附翼复用原轮廓和碰撞，白框和玻璃分两批绘制。保留既有进馆锚点。
- tools/verify-library-facade.mjs 检查入口净空、窗格、附翼范围。tools/ci-screenshots.mjs 增加斜视和门楣机位，tools/verify-continuity.mjs 增加 QA_LIBRARY=1 专项进馆路线。CAMPUS_REFERENCE、CHANGELOG、ROADMAP、TASKS、KNOWN_ISSUES、HANDOFF 补验收与实拍边界。
- npm run build 退出 0，入口 index-DF_e-Lnn.js。立面、过街、光照、材质、田径、路线及五处建筑双端进出测试通过。桌面及模拟手机各 8 个机位无报错或请求失败。首轮录像脚本遗漏页面参数，修复后两端各步行 86.1 米进馆，35 帧延时录像保存在本地 .ci-shots/journeys，不入库。
- GitHub 已由 fetch 核实 origin/main@9666d48。开发分支推送、主线发布及正式站部署待核实。接手先检查最新回执。实拍岸线与模拟器前景仍不同，楼体细节为比例估计，真机性能待测。下一轮 v105 先核验拍摄点和水岸。

# v103 已上线 · 2026-12-13 18:29 北京时间

电脑 Codex，codex/v103-release-notes，基线 main@4598c84。目标为核验正式发布并交接。仅更新 HANDOFF、TASKS、CHANGELOG，使用跳过 CI 的文档提交避免重复部署。代码及技术决策见下一条。

- 已用 ls-remote 和 fetch 核实 codex/v103-gate-realism@8994e8c 与 main@4598c84，文件树一致。发布记录随主线同步，文档提交号待推后核对。
- 完整构建退出 0，部署工作流 49097722414 成功，Cloudflare Pages 部署 bfdfc411。正式首页与 index-BpJhNTEE.js 均为 HTTP 200，入口 SHA-256 与本地一致。正式站桌面及模拟手机各 15 条导航通过。
- 截图工作流 49097722408 成功，ci-shots@00aaf36 的 shots/main-4598c84 有 67 组图及数据，无控制台错误或请求失败，单文件均小于 25 MB。
- 下一轮从最新 main 开独立分支，按 v104 复核核心建筑。先看 KNOWN_ISSUES，远景楼体、近景植被与真机性能仍需复核。工作流有 Node 20 动作版本弃用提示，本次成功。

# v103 正门步行样板 · 2026-12-13 18:20 北京时间

电脑 Codex，codex/v103-gate-realism，已将本地 main 从 v100 快进至 v102 第二轮 f290002。目标是按实拍改善广场穿门至岗亭的连续观感。

- src/landmarks.js 校正主柱贴图尺寸、浅槽、校名字色、岗亭窗后层次和雨棚。src/gateGarden.js 用折叠羽叶、双组花叶实例替代原色块。src/foliage.js 调整林缘及低档远树。src/characters.js 新增门内两条路线，低档复用一名广场行人的预算。维持原门洞与树池通行边界。
- tools/verify-gate-walk.mjs 记录步行和独立近景。CAMPUS_REFERENCE、TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG、HANDOFF 记录依据、验收、风险和后续安排。
- npm run build 退出 0，入口 index-BpJhNTEE.js。过街、光照、材质、田径、路线、人群、低高档 11 组光照检查通过。Chrome 桌面和模拟手机各 6 个机位无报错或请求失败，第一人称全程约 126 米各 42 帧，录像在本机 .ci-shots/v103，不入库。对比 v102 时发现石材细网过密，已按倒角几何的米制 UV 修正并复测。
- GitHub 经 fetch 确认 origin/main 为 f290002，开发分支推送、main 合并及正式部署待核验。接手先核对远端及最新发布记录。远处建筑及近景植被仍简化，陈设和种植为估计。下一步补真机帧时、实拍及 v104 核心建筑核验。

# v102 校园材质第二轮已上线 · 2026-12-13 15:40 北京时间

ChatGPT Work，codex/v102-campus-release-notes，基线 main@e930752。本轮按要求发布 f66a240，已用 git fetch 核对合并提交、双亲和文件树。仅修改 HANDOFF、TASKS、CHANGELOG 记录结果，文档提交随主线同步，提交号待推后核对。

[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49082110141)，Cloudflare Pages 部署 2a2e5c83。[固定入口](https://ncu-qianhu.pages.dev/) 与 index-BIf2bkPD.js 均 HTTP 200，脚本与本地构建逐字节一致。[全校回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49082110209) 通过，核对 ci-shots@63188d6 的 67 张截图及 67 份性能记录。

完整构建退出 0。墙缝、光照、过街与田径检查通过，沿用同构建双端 16 组材质检查。导航首测桌面截图超时，临时将截图等待延至 180 秒并行复测，Chromium 桌面及模拟手机各 15 条通过，已检查地图及球场截图。真机帧率、金属及草土近景和夜间移动仍待复核。下一轮从最新 main 建分支，继续上述检查与 v103 正门步行样板，保持正式网址不变。

# v102 校园材质第二轮 · 2026-12-13 15:26 北京时间

ChatGPT Work，codex/v102-campus-materials，基线 main@40ec1c9。目标是改善近景比例与雨后质感。src/surfaceFinish.js、main.js、aoBaker.js 在遮蔽细分后、合批前按模型尺寸铺贴并保留材质处理。landmarks.js、photoRealShader.js 调整宿舍墙面、看台错缝铺砖、跑道磨损、金属和湖边木材。foliage.js、terrain.js 补树皮、叶片与草土干湿变化。复用贴图和天气参数，尺寸为估计值，未改碰撞。同步更新任务、问题和更新记录。

npm run build 退出 0，入口 index-BIf2bkPD.js。tools/verify-surface-uv.mjs 验证墙缝及六面纹理，光照、过街和田径检查通过。tools/verify-gate-light.mjs 增加校园八机位，Chromium 模拟手机低档与桌面中档共 16 组通过，无浏览器报错。低档绘制次数和三角形数与首轮同机位一致。中档林荫道 346 次绘制，真机帧率待确认。

git fetch 与 ls-remote 确认 main@40ec1c9，本次交接随开发分支提交，远端提交号待推后核对。未发布，正式站沿用首轮 a592c8f，入口 index-BuSResWm.js，部署 109ac385。请从本分支接手，先核对金属和草土近景、夜间移动与真机性能，再继续 v103 正门连续步行。

# v102 已上线 · 2026-12-13 15:14 北京时间

ChatGPT Work，codex/v102-release-notes，基线 main@a592c8f。按要求先发布 v101 光照和 v102 材质首轮。Git fetch 核对 v101@d62d629、v102@f0d9389 与主线合并提交 a592c8f。本次只更新 HANDOFF、TASKS、CHANGELOG，文档提交待远端核对。

[正式站](https://ncu-qianhu.pages.dev/) 首页与 index-BuSResWm.js 均 HTTP 200，线上脚本与本地构建逐字节一致。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49079842298) 成功，Cloudflare Pages 部署 109ac385。[主线回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49079842280) 通过，[67 张截图与 67 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/80d7ad2/shots/main-a592c8f) 已核对。

完整构建退出 0，阴影、反射、过街和八条分道检查通过。发布构建在本地 Chromium 桌面和模拟手机各 15 条导航通过，高档 6 个视角通过，含夜间和关闭遮蔽。沿用同一构建的 12 组材质测试。真机帧率、夜景人物偏暗和复杂机位绘制开销仍需复核。接手从最新 main 建分支，继续 TASKS 中剩余材质与正门连续步行样板，保留固定网址。

# v102 材质首轮 · 2026-12-13 14:56 北京时间

ChatGPT Work，codex/v102-surface-detail，基于 codex/v101-gate-lighting@d62d629。目标为正门近景与校内共用材质。src/landmarks.js 复用现有沥青资源，区分标线和车道，保留道路几何与碰撞。src/photoRealShader.js 取消铺地双重接缝，按贴图分块改变石材色泽，调整颗粒、轮迹和干湿粗糙度。src/textures.js 调整岗亭和门厅玻璃边缘及雨痕。tools/verify-gate-light.mjs 增加六个材质检查视角。任务、已知问题与更新记录同步维护。

npm run build 退出 0，入口 index-BuSResWm.js。verify-lighting、verify-axis、verify-athletics 通过。SURFACES=1 TIERS=low,medium 使用 Chromium 软件渲染，模拟手机低档和桌面均衡各 6 张截图通过，未发现脚本或资源错误。对比 v101 低档六张，绘制和三角面数量不变。均衡档车道 394 次绘制，需优化。未验证真机帧率、全校回归和高档效果。

已用 fetch 和 ls-remote 核实 main@729c3cc 与 v101@d62d629。v102 随本次提交同步，提交号待远端核对。正式站保持 v100。接手时从本分支继续，保留 v101，复核砖墙、混凝土、金属、木材和植被，再推进正门连续漫游样板。模拟磨损不代表现场实测。

# v101 正门渲染首轮 · 2026-12-13 14:25 北京时间

ChatGPT Work，codex/v101-gate-lighting，基线 main@729c3cc。按两轮讨论稿的第二版启动正门渲染验证。src/main.js 修复关闭环境光遮蔽时缺失场景通道、调整后处理分辨率与测光。src/lighting.js 和 environment.js 按光源空间对齐远近阴影，统一漫游与截帧曝光，去重天空加载，校正局部反射。landmarks.js 按门柱台基生成接触阴影。ROADMAP、TASKS、KNOWN_ISSUES、CHANGELOG 记录方向与待办。

npm run build 退出 0，index-BiiGVSLu.js。node tools/verify-lighting.mjs 覆盖 480 处投影和天空加载、探针回退，verify-axis 和 verify-athletics 通过。tools/verify-gate-light.mjs 使用本地 Chromium、Playwright 和 SwiftShader。模拟手机低档 5 张、桌面均衡 4 张、高档 5 张（含关闭遮蔽）通过，无控制台错误。对比 v100 的低档和均衡各 4 张，绘制均多 1 次，三角面不变。门翼均衡 496 次，夜间人物偏暗。全校回归、原速录像和真机性能未测。下一轮先复核夜景与门柱近景，再做 v102 石材和路面。

Git fetch 和 ls-remote 已核实 main@729c3cc。开发分支随本次提交同步，提交号待远端核对。v101 尚在样板验证阶段，正式站保留 v100。接手前比较最新 main 与本分支，不覆盖其他端进展。

# v100 发布核验 · 2026-12-13 13:41 北京时间

电脑 Codex，codex/v100-release-notes，基线 main@1c7d102。本轮核实部署及正式回归，仅更新 HANDOFF、TASKS、CHANGELOG，跳过重复部署。实现、文件和技术决策见下一条。

[正式站](https://ncu-qianhu.pages.dev/?v=100-1c7d102) · [部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49071746930) · [回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49071746749) · [截图](https://github.com/CZD-123-hub/ncu-qianhu/tree/8b52dc7/shots/main-1c7d102)

- GitHub 已用 git ls-remote 核对 codex/v91-v100-campus@596ba77 和 main@1c7d102。构建退出 0，Cloudflare Pages 部署 9ada06bf。正式首页及 index-B7uuCczR.js 均返回 HTTP 200，脚本 SHA-256 与本地一致。正式站桌面、模拟手机各 15 条导航和提前到店、返宿舍、两层阅览测试通过。
- GitHub Actions 两项成功。fetch 后核对 ci-shots@8b52dc7，67 张截图及对应统计齐全，无控制台错误和失败请求，中文字体匹配。按同一中档机位比对，绘制调用超过 350 的从 28 个降至 21 个，超过百万三角面的从 14 个降至 1 个。
- 未完成实机帧率和场地尺寸核查，部分复杂视角仍超预算，完整用餐只接入首位通勤生。下一轮从最新 main 建分支，优先按 KNOWN_ISSUES 复查，无需再次合并功能分支。本次文档随主线同步，远端引用待推送后核验。

# v91–v100 集成验收 · 2026-12-13 13:26 北京时间

电脑 Codex，开发分支 codex/v91-v100-campus，基线 origin/main@542667b（v90）。本轮目标为按十阶段计划改善校园还原、步行、人物行为和渲染性能，验收后发布。已核实未合并的旧 v17 与本轮无关，ci-shots 是回归产物分支。

- v91–v94。src 下 districtPaths、pavement、walkGuide、terrain、foliage、landmarks、shoreDetails、campusLife 补两条通勤线的实体路面和树池，过街点保留模拟坐标。石材转角用同一三角网绘制与采样。按航拍补白帆南弯看台、立面、正门和水岸。依据及估算见 CAMPUS_REFERENCE。textures 和 screenshots.yml 为中文标识补字体。
- v95–v98。player、passages、doorViews、interiors、motion、routines、physics、main、ui、index.html 处理过门、室内物件、阅览姿势、按课表出入与可选十倍时钟。室外寻路显式用室外碰撞网，避免切换玩家物理状态。门内外共用通勤模型和进餐进度。
- v99–v100。perfOptimizer、foliage、campusTransport、characters、campusLife 分距离处理树木、两轮车和蒙皮模型。tools 下 verify-guidance 新增通勤铺装断言，verify-arrivals 和 verify-continuity 新增到店、返程、关节和连续步行检查。ci-screenshots 按人物位置构图手机阅览特写。TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG 同步验收与后续工作。
- 构建 npm run build 退出 0，入口 index-B7uuCczR.js。静态检查覆盖 12 个锚点、123 条路、32 个水域。隆基路、8 条跑道、主轴碰撞、五栋主楼进出、门槛、用餐、阅览和导航通过。电脑及触屏模拟各 15 条导航、100 次进出、6 条完整路线。QA_FFMPEG 指向本机编码器可重录 .ci-shots/journeys 下的 12 段延时录像，使用逐帧输入和距离抽帧，不是原速录像。并行测试曾抢占端口，已拆分并复测。
- 剩余实机性能、实测尺寸与其他学生的完整室内活动。部分机位绘制仍超过目标。先核对远端和正式状态再接手，下一轮优先补实地资料及高负载机位，勿提交本地截帧和录像。
- GitHub 最近一次 fetch 核实 main@542667b，功能分支和 main 推送核验待执行。正式站上次确认为 v90，v100 部署 ID 和正式入口待确认。

# v90 首轮发布核验 · 2026-12-13 11:39 北京时间

电脑 Codex，codex/v90-release-notes，基线 main@61ef351。目标为确认正式发布，仅补记 HANDOFF、CHANGELOG、TASKS，文档提交跳过重复部署。代码和测试变更详见下一条。

[v90 正式站](https://ncu-qianhu.pages.dev/?v=90-61ef351) · [部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49061693293) · [回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49061693324) · [截图](https://github.com/CZD-123-hub/ncu-qianhu/tree/5816e4b/shots/main-61ef351)

git ls-remote 已核对开发分支 codex/v83-v90-campus@5206e9e 与主线 61ef351。构建退出 0，Cloudflare Pages 部署 e1884e32。正式首页、index-BmYAyqIU.js 均为 HTTP 200，脚本 SHA-256 与本地一致。正式站桌面和模拟手机分别通过 15 条导航。Git fetch 核实 ci-shots@5816e4b 有 67 张截图和 67 份统计，无控制台错误、无失败请求。实机帧率、方荫路与桥头现场位置、全程录像及更多角色仍待验证。下轮从最新 main 接手，先读 KNOWN_ISSUES 和 TASKS，勿重复合并功能分支。本次文档提交随主线同步，远端核验待执行。

# v83–v90 首轮集成 · 2026-12-13 11:26 北京时间

电脑 Codex，codex/v83-v90-campus，基线 origin/main@c102b47（手机端 v82）。目标为按八阶段计划推进连续漫游与人物生活，验收后上线。

- src 下 districtPaths、walkGuide、campusAxis 修正绕行、偏离与返程。outdoorCourts、worldBuilder、main、foliage、landmarks 恢复篮球场、步道和树列，补建筑细节及碰撞。共用找平层修复草地穿出。
- player、passages、interiors 衔接门槛和肩位，补三栋楼内设施。walkingPaths 沿障碍边界校正原始路线的采样误差。characters、routines 复用同一模型和进餐状态，避开树池，错开回收区会车。audio、water 调整水声、反光及远处更新开销。
- config 和 tools/ci-screenshots 新增十个机位。tools/verify-guidance、verify-crowd、verify-walks 覆盖导航、就餐返程及局部步行录像。录像需设置 QA_FFMPEG，模拟手机加 QA_MOBILE=1。资料和未决点见 CAMPUS_REFERENCE、TASKS、KNOWN_ISSUES、ROADMAP、CHANGELOG。
- npm run build 退出 0，入口 index-BmYAyqIU.js。轴线、八分道、地图和岗亭、五楼阅览和附属房间、五栋楼双向进出与起坐通过。桌面及模拟手机各 15 条导航，门槛角度测试最大单步镜距变化约 0.04 米。两端 12 段短录像在开发途中分批采集，不代表六条全程录像。最终场地以最新截图为准。
- Git fetch 核对 origin/main 仍为 c102b47。分支随本次提交推送，远端核验与正式部署待执行。原站 v82。下一轮先核实交接和远端，勿把模拟尺寸当测绘结果。待补实景、全角色日程与真机预算，见任务清单。

# v82 首轮已上线 · 2026-12-13 02:31 北京时间

ChatGPT Work，codex/v82-release-notes，基线 main@a93570d。本轮按要求先发布片区步行精修。已用 Git fetch 核对开发提交 86fdbd6 与合并提交 a93570d。仅补记 HANDOFF、TASKS、CHANGELOG，文档提交随本次同步，提交号待推后核对。

完整构建退出 0，八条分道复测通过。沿用同一代码的 Chromium 桌面与模拟手机各 11 条验路和画面检查。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49009631790)，Cloudflare Pages 部署 9060cd15。[正式站](https://ncu-qianhu.pages.dev/) 首页及 index-DYurlvWv.js 均为 HTTP 200，脚本与本地构建逐字节一致。[主线截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/49009631773) 通过，核对 57 张截图和 57 份性能记录。

下一轮从最新 main 接手。西桥头仍为观景端，岸线和宿舍接路需实景核对，继续检查真机性能。保留原站地址。

# v82 片区步行精修首轮 · 2026-12-13 01:53 北京时间

ChatGPT Work，codex/v82-district-paths，基线 main@90bcf5d。目标为修正润溪湖桥端落脚和两组广场往返。src/landmarks.js 补西桥头平台、护栏碰撞、桥面嵌石、修贤园接路与排水格栅、体育馆东侧台阶。广场边缘原高差 34 厘米，分为两级，保持全局跨步限制。src/districtPaths.js 与 src/walkGuide.js 共用片区路点，遇阻保留原寻路。tools/verify-guidance.mjs 增加五条验路。任务、更新和风险见同目录文档。

npm run build 退出 0，入口 index-DYurlvWv.js。低画质 Chromium 桌面和模拟手机各 11 条导航通过，复查两端画面及八条跑道。GitHub 已用 fetch 核对 main@90bcf5d，开发分支随本次提交同步，远端提交号待推送后核对。正式站沿用 v81。本阶段未完成湖岸全线复核，下一轮从该分支接手，复查宿舍北端接路、桥岸衔接与真机帧率。勿按实景测绘使用模拟坐标。

# v81 已上线 · 2026-12-12 23:59 北京时间

电脑 Codex，codex/v81-release-notes。开发提交 b7b23fa 和发布主线 c0845bc 已核对远端。[正式站](https://ncu-qianhu.pages.dev/?v=81-c0845bc) [部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48993967709)，部署 6ae6d4d1，首页和 index-n8jMDHjO.js 均为 HTTP 200。正式站 Chrome 桌面及模拟手机 12 条路线测试通过。[主线回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48993967767) 通过，[57 张截图与 57 份绘制记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/ac2e43c/shots/main-c0845bc) 已核实。

本轮仅更新 HANDOFF、CHANGELOG。开发机 .ci-shots/review81.html 含 20 个固定机位和 3 组航拍，4 处仍缺实拍。walk81.webm 为模拟逐帧回放，两种视角从红道分别走到图书馆侧步道，非真机帧率。继续从最新 main 建分支，补实测标线、水岸和真机性能，注意模拟手机红道仍有 241 次绘制。

# v81 图书馆步行路线 · 2026-12-12 23:50 北京时间

电脑 Codex，codex/v81-library-walk，基线 main@6400567。目标为核实校训墙和正门至图书馆的步行体验。src/campusAxis、landmarks、foliage 同步树列、绿篱、碰撞、入口铺装和路面漆。walkGuide 分段验路，增加导航提示。main、config 和 tools 下截图、实景对照、道路覆盖及两项验路脚本补齐机位与回归检查。依据与局限见 [核对记录](CAMPUS_REFERENCE.md)。

npm run build 通过，入口 index-n8jMDHjO.js。verify-axis、verify-guidance 和 verify-crowd 分阶段通过，桌面及手机模拟视口共 12 条路线。GitHub 与正式站发布核验待补，上次正式版本 v80。下一轮从最新 main 接手，优先复查水岸与台阶，避免把估算位置当成实测。未完成内容见 [任务清单](TASKS.md)。

# v80 首轮正式发布 · 2026-12-12 23:13 北京时间

电脑 Codex，codex/v80-release-notes。整合分支 codex/v80-integration@f92e1fe 与 main@317874e 已确认推送。[部署任务](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48989389522) 成功，Cloudflare Pages 部署 e059bcc4。[正式站](https://ncu-qianhu.pages.dev/?v=80-317874e) 与 index-_8405SZZ.js 均返回 HTTP 200。正式站 Chrome 从门外步行入馆，确认一楼指示、三种阅览活动，无脚本异常。

[主分支回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48989389532) 通过，[53 张截图及 53 份性能记录](https://github.com/CZD-123-hub/ncu-qianhu/tree/1f686e4/shots/main-317874e) 已核对。本轮仅更新交接与发布记录。最终构建通过，verify-passages 桌面与模拟手机共 200 次进出通过，verify-reading 两端通过。红道模拟手机低画质首人称一帧 238 次绘制、362323 三角形，仍高于 150 次绘制目标。设备为 SwiftShader，不能推断实机帧率。下一轮从最新 main 建分支，优先补润溪湖拱桥、综合体育馆、食堂正面、图书馆门前台阶实拍。20 个对照位中 16 个有区域参考，尚未同机位配准。保留 [任务清单](TASKS.md) 中各阶段未完成项。

## v80 首轮集成 · 2026-12-12 22:57 北京时间

电脑 Codex，codex/v80-integration，基于 main@2ee4ec4。目标为按 v71–v80 计划先走通主轴、进馆、自习与食堂行为。分支与未完成项见 [任务](TASKS.md)。

- data/viewpoints、tools/review-views、CAMPUS_REFERENCE 关联本地航拍。src/main、截图脚本及工作流补门窗统计与电梯机位。
- src/campusAxis、landmarks、walkGuide、foliage 统一两处路口、补植红道并细化宿舍。src/interiors、doorViews 将预览隔离。src/publicRooms、passages、motion、study 调整阅览与电梯。src/routines、audio 改进重试、换座和声源。
- npm run build 通过，index-_8405SZZ.js。tools/verify-axis、guidance、thresholds、reading、crowd 分阶段通过，覆盖模拟手机和桌面、五门预览、两层桌面与食堂换座。整合复测通过 12 条导航和五门双向镜距，桌面 7 景和模拟手机 4 景无加载错误。预览提交 0e6ef5a 的 53 景回归通过（48988431071）。复查后调开打字双手、移动电梯机位并修复指示灯初始状态。
- 整合分支已同步预览版，正式站上次核验 v70。接手请核对远端最新主线，勿单独发布中间提交。继续补行人同视角实景资料、入口背景连续性、跨区域人物和真机测试。详见 [已知问题](KNOWN_ISSUES.md)。

# v70 正式站核验 · 2026-12-12 22:01 北京时间

电脑 Codex，codex/v70-release-notes 基于 main@3049e69。十个开发分支与发布提交均已通过 ls-remote 核对。部署工作流 48981714780 成功，部署 ID 为 fa9cea87。[正式站](https://ncu-qianhu.pages.dev/?v=70-3049e69) 与 index-kEBiLe52.js 均返回 HTTP 200。正式站 Chromium 复测步行入馆并确认三种阅览活动。回归 48981714531 成功，ci-shots@189fe0b 中 main-3049e69 目录有 52 幅截图，工作流旧名称仍写 18。

本次仅补交接与更新记录，无代码或构建变化。室内外仍有可见的分区切换，手机实机性能、准确楼层和全校支路待验。下一轮从最新 main 切独立分支，按任务清单续做。下方为开发阶段记录。

# v61–v70 本轮开发与验收

2026-12-12 21:47 北京时间，电脑 Codex。基线 main@691bce1，当前 codex/v70-integration。目标为消除桌面穿插和进楼推近，推进实景、室内和校园活动。以下为已实现范围，待核实项见[任务清单](TASKS.md)。

| 开发分支（均为 codex/ 下） | 提交 | 文件与决策 |
| --- | --- | --- |
| v61-study | f2e5180 | study、interiors、motion、player、passages、publicRooms 和 verify-reading 按桌面定位并复核三种活动，campusAxis、landmarks 对齐两处过街点 |
| v62-axis | ede882e | landmarks 根据航拍补绿带、花坛分格和石铺面 |
| v63-facades | 6e667a0 | landmarks、worldBuilder 细化宿舍、食堂、塔楼估算立面和屋顶 |
| v64-portals | b618031 | player、passages、doorViews、windowViews 保留镜头与步态、对准门窗 |
| v65-stairs | 1f0984c | publicRooms、roomMap、roomActivities、study、main、player、passages 与测试增加四段示意楼梯和桌面活动切换 |
| v66-rooms | 50c36fc | interiors、publicRooms、main、passages、roomActivities 与测试补机房、洗衣房和练习计数 |
| v67-motion | 025ad94 | characters、interiors、motion、player、study 调整转弯减速、学习、进食和起坐 |
| v68-routines | f5910be | routines、interiors、main、walkGuide 和 verify-crowd 复用步行搜索模拟门间通勤和队列 |
| v69-shore | 34444cb | shoreDetails、water 更新芦苇、湿石和低日照水光 |
| v70-integration | 本次 | 静态家具实例化、门框碰撞容差、桌面手位、餐盘回收与座位预约，增加 verify-thresholds、食堂测试与 9 个截图场景。管理文档记录依据、进展与未完成项 |

构建通过 index-kEBiLe52.js、index-s76COFa3.css。桌面与模拟触屏 200 次出入、60 次镜头检查、12 条导航、桌面接触、1F–5F 楼梯往返与附属空间测试通过。verify-route、verify-athletics 通过，verify-crowd 暴露自占座等待，已修复并复测。新增 9 个室内画面与 8 个室外及食堂画面检查通过。手机为模拟环境，低画质校门等机位超出目标绘制次数，下一轮需真机检查。教室机房、楼梯等属示意。保留分区坐标，室内外人群尚未共用同一身份。请勿以版本号推断全部建筑已实测。

GitHub 通过 fetch 核对 origin/main@691bce1，无其他新业务分支。本轮十个分支待推送核验，线上此前为 v60。下一步核对部署、入口与截图后附发布记录。

# v61 计划补充 · 正式站仍为 v60

2026-12-12 20:55 北京时间，电脑 Codex，`codex/v61-reading-and-entry-plan`，基于 `origin/main` 的 `a948ca8`。本轮只记录计划，未修改场景、人物或镜头代码。

- [任务清单](TASKS.md) 增加图书馆一楼、五楼的桌面阅读、电脑、手机活动，以及五栋建筑进出镜头的优先验收项。[路线图](ROADMAP.md) 记录 v61–v70 顺序，[已知问题](KNOWN_ISSUES.md) 记录用户反馈和代码排查线索。
- 两项均待开发。先录制 v60 过门过程和阅览桌侧视画面，核实髋骨挂载和过门相机距离变化的影响。注意分开处理室内桌面与户外长椅，镜头防穿墙仍须保留。
- `npm run build` 退出码 0，入口 `index-DgY-kLjW.js` 与 v60 一致。未做新功能测试。已通过 fetch 核实远端基线，计划文档提交后核对 GitHub 引用，不触发新部署。正式站沿用下方 v60 发布记录。

# v60 已上线 · 2026-12-12 20:40 北京时间

电脑 Codex，codex/v60-release-notes 记录验收，下一轮从最新 main 开独立分支。v57–60 四个开发分支已核对远程提交。main 发布提交 0e1a326，部署 7e5eab2a，Actions 48974708582 成功。[正式站](https://ncu-qianhu.pages.dev/?v=60-0e1a326) 和 index-DgY-kLjW.js 均返回 HTTP 200。正式站 Chromium 实测从 library_door 按 W 进入图书馆，已检查第三人称截图。18 视角回归 48974708517 通过，ci-shots 为 55e1aa7。

本次只更新交接、变更记录和测试索引，不重发构建。技术取舍、待办和风险见下文，优先用实拍核对窗景、楼层及入口，并在手机真机检查缓存和帧率。

# v60 进出门与导览整合验收

2026-12-12 20:31 北京时间，电脑 Codex，codex/v60-integration 基于 b09b1af。目标是走到实际模型入口、看见门后空间、连续步行出入并保留双视角。

- doorViews、passages、player 修正预加载、过门速度、相机偏移和切换后门扇状态。ui 在靠近入口时收起遮挡提示。tools/verify-passages.mjs 加入停步、退回及继续步行等回归。
- 构建通过 index-DgY-kLjW.js、index-s76COFa3.css，最大文件 5451493 字节。verify-passages 桌面与模拟触屏各 100 次穿门，覆盖五栋建筑、双视角和室内活动。verify-route、verify-crowd、verify-guidance 通过，七处采样观察到 26 名室外人物，双端各六条导航回放到门前。已查看两端截图。
- 采用室内外分区及限频取景。仍需实测真机内存、补齐真实平面和楼梯、复核窗外近墙、跨楼日程及多人排队。接手时先核对 CAMPUS_REFERENCE.md，勿将示意楼层当作实测。
- v56 已部署 f939aa34，截图运行 48972380916 成功，ci-shots 为 6fd6b2d。v57–60 待推送与正式部署核验。

# v59 双向门厅取景

2026-12-12 20:22 北京时间，电脑 Codex，codex/v59-door-views 基于 ec9ba16。doorViews、main、passages、landmarks 增加从室外观察室内的视窗和室内门外视野，离开取景时恢复场景、阴影和物理模式。构建 index-Cri9b_94.js，通过桌面和模拟手机五门预览及六条导航验证。门厅缓存按接近时加载，仍为分区坐标，需检查交错出入及显存。GitHub 和正式站 v56，下一步整合验收。

# v58 室内窗外校园视差

2026-12-12 20:19 北京时间，电脑 Codex，codex/v58-window-views 基于 05a21cd。windowViews、interiors、main 将图书馆、教室和宿舍的窗景改为从校园场景按整排窗户取景，按档位限频，离开后恢复渲染状态。构建 index-D6MIN91F.js 双端通行、交互测试通过。截图发现五楼西侧近墙遮挡，已改为东侧示意，整合后复测。正式站 v56，截图工作流 48972380916 已成功。尚未推送本分支。下一步补门口可见空间。

# v57 步行导航至建筑门口

2026-12-12 20:14 北京时间，电脑 Codex，codex/v57-walk-guidance 基于 b39a836。v56 正式部署 [48972380915](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48972380915) 成功，部署 f939aa34，正式首页及 index-CKuOTuy1.js 均 HTTP 200。已逐一核实六条分支。index.html、ui、atlas、style、main、walkGuide 加入选择目的地、分帧搜索、大小地图蓝线与偏航重算。verify-guidance 双端各 6 条路线物理回放到各门前 1.45 米，构建 index-tsQvjYT_.js。随后调整地图提示与室内定位，待整合复测。长距离搜索可能失败，不承诺无障碍或最短路径。当前本地待推送，下一步替换重复窗景。

# v56 校园生活与分区整合

2026-12-12 20:06 北京时间，电脑 Codex，codex/v56-campus-routines 基于 v55 a37f857。本轮整合 v51–v56 的实景、室内通行、活动和动作优化。

- interiors、characters 增加课堂讲解、南院行人、访客预留和归还座位，静态人物参与室内规划。main 修正室内点地图后被延迟退出覆盖。ui 增加实际门口方向，audio 增加翻页和餐具环境音。参考和操作见 [实景核对记录](CAMPUS_REFERENCE.md)。
- 构建 index-CKuOTuy1.js 通过，最大单文件 5451493 字节。verify-passages 桌面和模拟手机累计 200 次出入、四类座位状态循环、两处扩展空间往返、餐饮和篮球逻辑通过。verify-route 通行、地图、乘车、19 个长椅与动作检查通过。verify-athletics 八条分道通过。verify-crowd 七处累计 35 分钟加速演算，37 名行人中观察 26 人，未检测到不可行走坐标，另验证三类访客座位释放。已检查双端室内截图与体育场。加速演算不等同真机持续使用。
- GitHub main 176204a 已重新 fetch，待推送本轮分支和发布合并。正式站上次核实 v50。分区门槛仍切换坐标，多层楼梯、跨楼人物日程和按机位逐栋实测待完成，布局示意须保留说明。下一步按实景证据补图书馆、电梯和校园支路。

# v55 食堂就餐和球馆练习

2026-12-12 19:56 北京时间，电脑 Codex，codex/v55-life-actions 基于 f6e1b89。roomActivities、motion、audio、main、interiors、index.html 和 style 串联窗口取餐、就座用餐、回收餐盘，以及取球、运球、定向投篮和落地反弹。通过构建 index-CRF5d1FA.js、verify-passages 桌面和模拟手机测试。verify-crowd 在六处加速演算共 30 分钟，35 人中观察到 24 人，未检测到非法位置，不代表真机时长或全员无碰撞。GitHub main 176204a，正式站 v50。下一步整合教学与步行联动。

# v54 图书馆五楼、宿舍样板间与中轴植被

2026-12-12 19:53 北京时间，电脑 Codex，codex/v54-public-spaces 基于 c0c0b32。publicRooms、passages、main、interiors 增加图书馆电梯和宿舍样板间，campusAxis、landmarks、foliage 根据 04:46 增加红道树列。校方仅确认五楼用途，室内布局均为示意。verify-passages 双端验证五处入口与两个新增区域往返，复看截图后补书架、梯架、桌面，构建 index-B_8dsZrg.js，通过后待整合再测。正式站 v50，GitHub main 176204a。下一步餐饮、教学、运动交互。

# v53 人物避障、座位和学习动作

2026-12-12 19:47 北京时间，电脑 Codex，codex/v53-campus-motion 基于 bdf7f89。walkingPaths、characters、main 使室外路线避开障碍和水面，转角和停留仍需长测。campusLife、player、interiors 限制靠背后入座，叠加转身及重心变化，阅览座位显示笔记本。构建 index-BOY5yYrn.js、双端 200 次门口出入和通行、起坐、地图、乘车回归通过。GitHub main 176204a，正式站 v50，待整合发布。下一步补公共室内分区，保留估算标识。

# v52 航拍对照与白帆跑道

2026-12-12 19:42 北京时间，电脑 Codex，codex/v52-track-and-campus 基于 a351f92。目标为户外局部校正。

- 航拍 01:40 可见红道、绿边、浅色看台和端区。athletics、textures、landmarks 与 characters 共享直道弧心和分道，修正椭圆裁切、跑者切弯、灯架及碰撞。tools/verify-athletics.mjs 八道采样通过，尺寸按标准估算。02:12 补宿舍屋顶支架，04:46、04:56 对照红道颜色与标线。main 和 shoreDetails 让岸草响应季节。
- 构建 index-BgAEdWUg.js 通过，已看体育场桌面画面。其余双端复测随整合进行。户外支路、真实标线间距和季节色仍待现场核实。
- 本地待提交，远端 main@176204a，正式站 v50。下一步优化动作和完整回归，验收后一起发布。

# v51 门厅通行和室内导览

2026-12-12 19:38 北京时间，电脑 Codex。分支 codex/v51-campus-access，基线 main@176204a。目标是从门口走进五类建筑、自由切换视角和就座。

- passages、landmarks、main、audio 连接五个滑门与内部门厅，保留方向、速度和快捷入口。参考航拍 00:18 补棕榈树池花带。独立室内坐标在门口切换，仍会有透视变化。
- interiors、roomMap 缓存已访问的房间，按碰撞网格寻路。各室内有一名行走访客，图书馆、教室、食堂、体育馆可就座。characters 提前避让，player、physics、ui、style 支持双视角、室内脚部高度、出口路线和移动端按钮。
- 构建通过 index-QiKElhDM.js。tools/verify-passages.mjs 在桌面和模拟手机各验证 100 次门口进或出，含双视角和四类座位循环。查验图书馆截图。v50 通行、地图和乘车测试在前一构建通过，整合后复跑。
- 本地待提交，GitHub main 已核对 176204a，正式站仍为 v50。下一步整合体育场与航拍资料。未核实各栋内部实测布局，不得当作实测。楼层、电梯、全校连续生活模拟及真机性能未完成。

# 最新交接 · v50 正式发布

- **时间与环境**：2026-12-12 18:49 北京时间，电脑 Codex。发布分支 `codex/v50-release`，当前分支 main。
- **目标与结果**：核对并上线手机端最新开发成果。原 main@a3cb18a 运行 v47。远程 `codex/v50-campus-scene-refinement@ebb1389` 已包含 v48、v49 及南院步道接缝修复。合并提交 `c3b7532` 文件与该开发提交完全一致。本轮只更新 HANDOFF.md、TASKS.md、CHANGELOG.md 记录发布与验收。
- **验证**：完整构建通过，`index-C_GYmnlJ.js`。通行、乘坐、起坐、骑行和地图回归通过。Chromium 桌面中画质与模拟手机低画质分别复核南院、正门、长椅、润溪桥、雨天图书馆与馆内，均无控制台或请求错误。
- **同步与部署**：ls-remote 核实开发分支和 main 发布提交。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48964202190) `d0bd07da` 成功，正式站首页和新版脚本均返回 HTTP 200。[全校截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48964202222)通过，已核实 ci-shots@e5aff2f 对应本次发布。
- **接手与风险**：从最新 main 开新分支，无需再合并 v48–v50。场景细节待实景对照，真机长时帧率和耗电待验证。

# 历史交接 · v50 全校园场景精修

- **时间与环境**：2026-12-12 18:28 北京时间，ChatGPT Work。
- **版本、分支与基线**：v50，`codex/v50-campus-scene-refinement`，基于 `codex/v49-campus-walk-and-rides@79cbe3c`。
- **目标与完成**：从 v49 中轴样段扩到全校园。主路加轮迹、路肩湿润、格栅和人行道石缝。教学及生活区复用花坛细节。湖岸补芦苇、岸石和浅水层次。白帆体育场补跑道纹理和球网，南院广场增设接地步道。五个室内补地板接缝、入口垫和灯罩。
- **改动与决定**：src/photoRealShader.js、src/worldBuilder.js 扩展共用铺面。src/axisGarden.js、src/campusLife.js 分区种植并检测新增花坛避开车道。src/shoreDetails.js、src/water.js 沿已有水系采样。src/landmarks.js、src/interiors.js、src/config.js 与 src/main.js 接入场景和机位。工具扩充南院、连廊、西区与室内截图库，并检查南院步道通行。
- **待办与风险**：花坛、格栅和植物为场景细化，具体位置与品种待现场核对。未实测手机帧率和电量，没有调整正式站入口或现有地图地理基线。
- **构建与测试**：npm run build 通过，入口 `index-C_GYmnlJ.js`。桌面和模拟手机各通过 43 个代表机位，包括五个室内。南院步道在全量检查后加入，随后复查南院桌面与手机截图，并通过含南院步道的通行与乘坐回归。
- **GitHub 与部署**：开发分支待核验远端引用。`main@a3cb18a` 仍为正式基线，本轮仅同步开发分支。
- **接手事项**：使用固定机位复查旱湿变化、边缘摆件和行走。后续安排真机和同机位实景对照，避免把场景美术调整当作现场测绘。

# 历史交接 · v49 中轴景观与乘坐动作

- **时间与环境**：2026-12-12 18:14 北京时间，ChatGPT Work。
- **版本、分支与基线**：v49，`codex/v49-campus-walk-and-rides`，基于 `codex/v48-bicycle-detail@5b44c48`。
- **目标与完成**：精修中心广场至图书馆的石板、红色慢行道、过街排水、草地和花坛，增加树根、落叶与不同树冠。实现自行车滑行、停车撑脚与起步，观光车停稳后迈阶、扶把、落座和下车。
- **修改文件与原因**：src/campusAxis.js、src/axisGarden.js、src/landmarks.js、src/foliage.js 锁定植栽范围及分区剔除，src/photoRealShader.js 细化路面干湿和颗粒。src/campusLife.js、src/player.js、src/motion.js、src/ui.js、src/main.js 联动车辆停靠、接触点、状态和镜头。src/characters.js 分开车轮速度与踩踏。tools/verify-route.mjs 复测停车、起步和连续上下车。
- **重要决策**：先处理既有中轴通行区，沿用地形及道路基线。按花坛与路段分区实例化近景小品。骑手撑脚使用世界坐标锚点。观光车停稳后才进入台阶动作，下车检查可通行侧，地图快捷乘车保留原入口。
- **待办与风险**：手机实机帧率、手指握持和雨后路段待验。植栽为艺术调整，树种与花坛细节仍需现场照片复核。两侧均不适合落地时会继续乘坐。其余校园场景以本段为参照逐步处理。
- **构建与测试**：npm run build 通过，入口 `index-DNPW7Obx.js`。Chromium 通行与动作回归通过，覆盖原有路线、19 处长椅、10 名骑手、单车撑脚起步和观光车上下车。桌面与模拟手机检查花坛、草地、树木、雨后路面及观光车踏板。
- **同步与部署**：目标远端 `codex/v49-campus-walk-and-rides`，提交后以远端引用核验。正式基线仍为 `main@a3cb18a`，本轮仅同步开发分支。
- **接手事项**：以第一人称沿已有广场通道和红色步道检查。修改车身时同步检查踏板、扶手、座位和路面锚点。优先进行手机实机回归。

# 历史交接 · v48 单车近景精修

- **时间与环境**：2026-12-12 17:57 北京时间，ChatGPT Work。
- **版本、分支与基线**：v48，`codex/v48-bicycle-detail`，从 `codex/v48-campus-people-transit@1326171` 接手。
- **目标与完成**：完善骑行和停放单车的近景。增加车架管件、交叉辐条、挡泥板、网篮、齿盘、飞轮与链传动、制动部件、车铃和反光片。
- **修改文件与决策**：src/campusTransport.js 共用动静单车模型，齿盘随曲柄转，车把、脚踏和原骨骼锚点对齐。src/campusLife.js 按车排实例化并以距离剔除远处车排，保留停车位置和碰撞，添加接地阴影。
- **构建与验证**：npm run build 通过，入口 `index-DbuVp96b.js`。通行、人物手脚接触、观光车上下车回归通过。桌面及手机尺寸 Chromium 检查骑行近景、停车排和远距离剔除。真机性能待验。
- **同步与部署**：目标远端 `codex/v48-bicycle-detail`，提交后以 `git ls-remote` 核验。当前正式基线仍为 `main@a3cb18a`。本轮仅同步开发分支。
- **接手事项与下一步**：保持车轮轴、曲柄轴和骑手锚点同步。链条为静态几何，独立滚动待后续近景需求。可在中心广场和图书馆停车排复查侧面与背面。

# 历史交接 · v48 人物神态与校园交通

- **时间与环境**：2026-12-12 17:47 北京时间，ChatGPT Work。
- **版本、分支与基线**：v48，开发分支 `codex/v48-campus-people-transit`，基于 `codex/dual-ai-collaboration@58525b9`。正式开发基线为 v47 的 `main@a3cb18a`。
- **目标与完成**：扩充人物外观和神态，调整步行、骑行与乘坐表现。电动车、单车、停放车辆和观光车补充模型细节，修正骑手扶把、踩踏和乘客坐姿。
- **修改文件**：src/characterAppearance.js、src/characters.js 与 src/interiors.js 配置外观、配饰及室内外行为。src/campusTransport.js、src/campusLife.js 建模并提供接触点。src/motion.js 解算四肢，src/player.js 和 src/main.js 同帧同步车辆和玩家。tools/verify-route.mjs 复核动作与上车，tools/ci-screenshots.mjs 增加观光机位。
- **重要决策**：沿用男女模型及动作资源，按模板支持的形态控制表情。电动车和单车的脚踏、把手提供世界坐标锚点。观光车沿 +Z，骑行车体和人物根节点沿 -Z。中心广场骑行避开东侧长椅。
- **未完成与风险**：仍使用两套基础身体和脸型。男模型的眨眼、上车下车连续动画、停车撑脚、拥挤让行以及真机长时间帧率待补或复查。
- **构建与测试**：锁定依赖构建通过，入口 `index-YfvfjqgL.js`。Chromium 检查 14 条通行路线、11 项正门检查、19 处长椅、10 名骑手、观光车车内姿势与上下车通过。桌面及窄屏检查单车、电动车、观光车内外和长椅读者。手机 Chromium 回归另通过 19 个机位，真机待验。
- **GitHub 同步与部署**：功能提交 `dab9512` 的远端开发分支和本地文件树一致。更新 main 的操作被自动审批拦截，本次合入须用户明确授权。`main` 仍为 `a3cb18a`，正式站 HTTP 200，仍加载 v47 的 `index-C7dQ3Kz8.js`。
- **下一步与接手事项**：优先补停车及从踏板进入座位的连续动作。近景检查手指实际包握车把、头盔与头发的接合。新增角色模板时重新跑手脚接触回归。

# 历史交接 · 双端协作规范完善

- **时间与环境**：2026-12-12 17:33 北京时间，ChatGPT Work。
- **版本、分支与基线**：项目 v47，开发分支 `codex/dual-ai-collaboration`，基于 `origin/main@a3cb18a`。
- **目标**：完善电脑 Codex 与手机 ChatGPT Work 的协作、交接和发布规范，并同步 GitHub 开发分支。
- **完成内容与文件**：AGENTS.md 补齐六份文档的职责、恢复方法和远端核验规则。HANDOFF.md 记录本轮并保留历史。TASKS.md 标注文档验收及接手分支，KNOWN_ISSUES.md 记录两端鉴权差异，ROADMAP.md 补充长期维护方向，CHANGELOG.md 增加文档变更条目。
- **重要决策**：保留已有技术规范及长期发布授权，按本轮仅建立协作机制的范围处理。原协作分支 `codex/dual-ai-handoff@5cc8d8f` 已包含在 main。本轮从最新 main 独立开分支，提交带 `[skip ci]`。
- **未完成与风险**：待下一轮从另一端实际接手并验证流程。历史分支 `realism-v17-stage1` 的八个未合并提交保留供相关任务比对，`ci-shots` 为截图产物。真机及实景待验证事项见 [KNOWN_ISSUES.md](KNOWN_ISSUES.md)。
- **构建与测试**：检查六份文档的相互引用、提交范围和 `git diff --check`。本轮仅修改 Markdown，未执行业务构建、功能测试或浏览器视觉验收。
- **GitHub 同步状态**：已从 GitHub 拉取并核对 `origin/main@a3cb18a`。GitHub 连接已确认具备写权限，本次文档通过该连接发布到 `codex/dual-ai-collaboration`。以 `git ls-remote origin refs/heads/codex/dual-ai-collaboration` 核对远端提交，核验结果随本轮回复报告。
- **正式网站部署状态**：沿用上一条 v47 的发布记录。本轮未发起部署或重新验证正式站。
- **接手事项与下一步**：先拉取 `origin/codex/dual-ai-collaboration` 并阅读本记录。后续任务先读取 [AGENTS.md](AGENTS.md)、[TASKS.md](TASKS.md) 和 [ROADMAP.md](ROADMAP.md)，核对远程最新进度后另开任务分支。

# 历史交接 · v47 校园地图、加载页与人物动作

- **时间与环境**：2026-12-12 16:26 北京时间，电脑 Codex，分支 `codex/v47-map-motion`，基于 main@ce0b756。
- **目标**：根据用户两张截图重做导览和加载界面，改善全校人物动作，重点消除反坐。
- **界面**：index.html、src/style.css、main.js 重排校园封面、进度及分端提示。src/atlas.js、ui.js 分离导览与小地图，新增高清绘制、搜索、缩放、拖动、标签传送和比例尺，避免拖动误传送。
- **座位与动作**：实查长椅靠背和角色膝盖方向，旧朝向相反。src/seating.js 在地标台面完成后生成长椅、碰撞、玩家和学生座位。campusLife.js、worldBuilder.js、landmarks.js、propLibrary.js 去重并停止预载破损的旧椅模型。motion.js、characters.js、interiors.js、player.js 统一推进动画，平滑切换、转向和步频，按持物或骑行目标调节四肢。模型局部 +Z 朝前，外层角色组 -Z 朝前，不可混用。
- **检查**：npm run build 退出码 0，入口 `index-C7dQ3Kz8.js`。tools/verify-route.mjs 的 14 次路线、11 项校门检查、19 处玩家起坐、5 名室外读者、10 名骑行者及混合权重、地图拖动点选通过。Chromium 390×844 和 1024×576 核对首屏、地图、搜索及传送，复查广场与湖边。config.js、tools/ci-screenshots.mjs 增加 bench_study。开发手册和管理文档同步。
- **风险与下一步**：下轮从最新 main 开独立分支。继续在真机上检查长时间运行、极窄屏和不同模型的手指接触、拥挤时避障。用 `?cam=bench_study&view=first` 核对坐姿。
- **发布**：远程分支 `de77763` 与 main 发布 `e56e27d` 经 ls-remote 核对。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48951568534) `e3388b1e` 成功，首页和新版脚本均返回 HTTP 200。[截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48951568408)通过，ci-shots@2d77b57。桌面默认第三人称会遮挡部分读者，验收坐姿使用第一人称。

# 历史交接 · v46 正门至和平广场

- **时间与环境**：2026-12-12 15:56 北京时间，电脑 Codex，分支 `codex/v46-gate-access`，基于 main@4f30dce。
- **目标与依据**：核实门内断路和岗亭。用户航拍 00:19–00:21、ref/sat-z18.jpg 与门前参考照。旧门洞中心约 (129,-86)，与桥心横向相差约 62 米。旧接待楼横挡去路。
- **改动**：src/entranceProfile.js、config.js、worldBuilder.js、player.js 与 ui.js 校准门洞 (191,-102)、门前道具、出生点和导览。src/campusAxis.js、main.js、terrain.js、foliage.js 使桥面连续，避让树木。src/landmarks.js 重建棕榈带、草坪、两侧道路、白色岗亭、横向顶棚及碰撞，道闸移到车道。加载时排除两座重叠的 bridge gatehouse 简模，保留原始 world.json，正门局部 -Z 通向校内。AGENTS.md、DEVELOPMENT.md 和管理文档同步。
- **验证**：npm run build 退出码 0，入口 `index-BkL8Bw7a.js`。tools/check-realism.mjs 检查门洞与值班区卫星控制点，tools/verify-route.mjs 通过 14 次通行与 11 项校门检查，含门外绕旗台走左右通道再穿顶棚至和平广场的四次单程检查。tools/ci-screenshots.mjs 新增 gate_entry、gate_guard。Chromium 390×844、1024×576 各八个入口机位检查后调整岗亭取景，去重后重测通行与两个门内机位。
- **待办与风险**：值班区中心约 (191,-176)，分间、车道宽度与文字系估算。优先补地面实拍，核实桥头水岸和学府大道。勿把旧门前广场坐标当门洞。真机性能待验。
- **发布**：功能分支 `7891d39`、main 发布 `50297d3` 均已同步。[部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48948879217) `6d663e95` 成功，正式首页与新版脚本均返回 HTTP 200。[全校截图](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48948879218)通过，已发布至 ci-shots。下轮从最新 main 开独立分支。

# 历史交接 · v45 校训墙至图书馆道路校准

- **时间与环境**：2026-12-12 15:32 北京时间，电脑 Codex，分支 `codex/v45-campus-roads`，基于 `main@39132f2`。
- **核实依据**：用户航拍 04:46–05:02、00:24 与 ref/sat-z18.jpg。将 z18 缩至四分之一和 z16 做局部互相关，匹配约 0.99，确定拼图偏移。墙心像素约 (2998,2533)，旧坐标 (48,-296) 修至 (190,-342)，相对位置估算，非测绘。参考[校方航拍图集](https://www.ncu.edu.cn/info/1050/13661.htm)。
- **实现**：src/campusAxis.js、main.js 对齐隆基路，移除无名道路折返重叠，保留原始 world.json。landmarks.js、terrain.js、foliage.js 重铺慢行道、广场双通道、树池、圆形前庭和矩形水池，移除图书馆门前虚构池及碰撞。config.js、ui.js、worldBuilder.js、campusLife.js、characters.js 同步地图、路牌、导览、人车走向。DEVELOPMENT.md 等更新坐标与已知问题。
- **验证**：npm run build 退出码 0，入口 `index-BrZTpfxx.js`。tools/check-realism.mjs 核对卫星控制点和路段，tools/verify-route.mjs 的十次步行和七项校门检查通过。Chromium 低画质 1024×576、390×844 各八个机位无控制台和请求错误。tools/ci-screenshots.mjs 加入 red_path 和 library_axis。运行 node tools/road-overlay.mjs 生成 .ci-shots/roads.html 切换卫星原图与新旧路网。
- **风险与下一步**：道路宽度、树池、标线和圆形前庭仍为估算。正气广场外围大体对齐，运动区、宿舍支路与门前车道待核，暂不据施工影像改动。真机性能待验收。
- **发布**：开发分支 `5156d36` 已同步，main 发布提交 `3de985b`。[Cloudflare Pages 部署](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48946904238)短标识 `169a978c`。[红色步道](https://ncu-qianhu.pages.dev/?cam=red_path&v=45)与主站均已核验 HTTP 200 和新版入口。[全校截图回归](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48946904236)通过，产物已推至 ci-shots。

# 最新交接 · v44 正式发布

- **时间与环境**：2026-12-12 15:11 北京时间，电脑 Codex。v44 从 `codex/v44-gate-rebuild@fb77943` 合入 `main@9f1671b`。`codex/v44-release-notes` 仅补发布记录。
- **目标与结果**：发布正校门航拍还原初版。用户已授权后续开发完成且验收通过后自动推送与正式发布，已同步 AGENTS.md、CLAUDE.md 和 README.md。更新 HANDOFF.md、CHANGELOG.md、TASKS.md 和 ROADMAP.md 记录验收及版本状态。
- **测试与部署**：生产构建退出码 0。七项校门、四次步道通行复测通过。桌面和手机模拟验收见下文。[部署成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48941264060)，Cloudflare Pages 短标识 `8afa433c`。正式站首页与 `index-eq_APTDX.js` 均返回 HTTP 200。[截图回归成功](https://github.com/CZD-123-hub/ncu-qianhu/actions/runs/48941264139)，远端 `ci-shots@7c5e94c` 对应本次发布。
- **接手与风险**：GitHub 已同步开发分支与正式代码。后续从最新 main 新建分支，勿回到旧航拍分支。待复核红廊尺度、矩形水池和手机真机性能。纯记录提交跳过重复部署。

# 历史交接 · v44 正校门航拍还原初版

- **时间与环境**：2026-12-12 14:15（北京时间），电脑 Codex。分支 `codex/v44-gate-rebuild`，基于本地 `codex/v44-drone-study@04d418e`，业务基线 v43.1。
- **目标与完成**：结合 ref/sat-z18.jpg、ref/wiki_0.jpg 与航拍 00:06–00:18、00:24、05:13–05:18 重构红廊、白翼和弧形树池。女神像移至门前半环绿岛，校内中心广场保留水池，改用红色花形雕塑。
- **文件与决策**：src/entranceProfile.js 提供几何参数，src/landmarks.js 构建门廊、雕塑、植被和碰撞，src/terrain.js 为圆台增加可选半环范围，src/foliage.js 排除广场内的通用树阵。src/worldBuilder.js 补石球碰撞与路牌，src/config.js、src/campusLife.js、src/ui.js、index.html 同步导览、机位和导入预览。保留 peace_plaza 导览标识与雕像模型槽，导览去中心广场，导入雕像后转向 gate_island。
- **验证**：tools/check-realism.mjs 增加半环高度及树池间距检查，tools/verify-route.mjs 增加七项校门测试，tools/ci-screenshots.mjs 增加机位。npm run build 退出码 0，入口 `index-eq_APTDX.js`。七项校门与四次步道通行测试通过，绿岛最大单步高差 0.15 米。Chromium 软件渲染在 1024×576 和 390×844 各检查六个机位，无页面或控制台错误。另验证导入女神像后的传送位置。本地截图汇总 `.ci-shots/v44.jpg` 未纳入 Git。
- **风险与下一步**：门廊与绿岛尺寸为估算。中心广场仍用原圆池，待按 00:24 校准矩形池、花形和草坪。未测试真机性能及全校所有视角。已更新 TASKS.md、KNOWN_ISSUES.md、ROADMAP.md 和 CHANGELOG.md。
- **同步与发布**：仅本地，未推送 GitHub，未合并 main，未部署。远程协作分支仍为 codex/dual-ai-handoff@5cc8d8f。接手先核对本地分支或经授权交接，勿以旧 v44-main-gate 覆盖。航拍原片与抽帧不入库。

# 最新交接 · v44 航拍分析

- **时间与环境**：2026-12-12 14:00（北京时间），电脑 Codex，业务版本 v43.1。本地分支 `codex/v44-drone-study`，基于 `codex/dual-ai-handoff@5cc8d8f`。
- **目标与结果**：分析用户提供的约 05:20、960×544 航拍。逐秒抽取 320 帧，按 4 秒间隔通览并细看校门，整理 5 组 51 个参考机位。`.ci-shots/drone/index.html` 与 `.ci-shots/Qianhu-drone.zip` 仅本机可用，不随 Git 同步。更新 HANDOFF.md 留存时间索引，TASKS.md 记录 v44 优先项。未修改业务代码。
- **建模决策建议**：00:12、05:13–05:15 对照 src/landmarks.js 每跨上梁、压顶和下梁，优先复核红廊内外两道弧梁、横向连接与开口。00:16–00:17 核对白梁伸出、红白错位及侧洞矮墙。00:18 的纵向棕榈带与 05:14 的弧形树池分开处理。00:06、05:18 核对女神像基座、弧形绿岛、路缘。05:12 复核背湖步道。
- **后续参考**：00:24 中轴草坪，00:44 双龙和阶梯，00:56 教学楼窗格，01:36–01:52 运动场馆，02:00–02:28 宿舍与临水建筑，03:16 格栅立面，04:00 蓝跑道，04:20 塔楼裙房，04:56 校训墙绿篱。
- **风险与未完成项**：转场、边缘拉伸、字幕与遮挡限制测量。00:13 的 11.8 米紧接女神像介绍，不作门高。半径 82 米、每翼 12 段和檐高比 0.86 均未获实测确认。施工画面不作永久现状依据。
- **测试与同步**：320 帧可解码，51 个索引均有对应文件，图册脚本语法及压缩包完整性检查通过。未做浏览器验收或重建测试。本次仅本地分析与文档，未重新构建、未推送、未部署。远端协作基线仍为 5cc8d8f。
- **下一步**：从含本轮记录的进度另建功能分支。先对照卫星图和 gate_wings、gate_front、gate_detail 确定红廊范围，再改结构并验收碰撞、台面与横竖屏。跨设备复看片源需另行提供，勿上传原片或把抽帧加入网站。

# 最新交接 · 双端协作机制

- **更新时间与环境**：2026-12-12 13:51（北京时间），电脑 Codex。业务版本 v43.1，开发分支 `codex/dual-ai-handoff`，基线 `origin/main@b6d0e43`。
- **目标与完成情况**：建立跨设备接手流程，补齐六份管理文档，统一同步与上线权限。未改场景、资源或工作流。
- **文件及原因**：AGENTS.md 统一规范，DEVELOPMENT.md、README.md、CLAUDE.md 清除默认上线指令，ROADMAP.md 补近期方向，TASKS.md、KNOWN_ISSUES.md、CHANGELOG.md 分别追踪任务、风险与历史，HANDOFF.md 保存接手依据。
- **决策与风险**：普通分支推送会触发预览，本轮交接提交使用 `[skip ci]`。旧分支 realism-v17-stage1 未合并，保留待核对。ci-shots 是截图产物。
- **构建与测试**：`npm run build` 退出码 0，入口 `index-BrGBd0to.js` 与 v43.1 一致。通过 12 个锚点、123 条道路记录、32 个水域多边形的一致性检查。纯文档改动，未做浏览器和真机验收。
- **GitHub 同步**：本轮仅同步 `codex/dual-ai-handoff`，以 `git ls-remote origin refs/heads/codex/dual-ai-handoff` 与本地 HEAD 一致为准。
- **正式部署**：未合并 main，未申请预览或正式发布。历史生产部署 ID 待确认。
- **剩余工作与接手提示**：v44 尚未开始建模。先读取本分支的 [规范](AGENTS.md) 和 [任务](TASKS.md)，核对其他端新增提交。从包含本次文档的最新进度另开 v44 分支，先对照实拍和三个机位。电脑本地 `codex/v44-main-gate` 仅在 b6d0e43，没有新代码或本次协作文档。未经授权不要发布。

## 历史交接

以下记录仅反映当时状态，当前流程以 [AGENTS.md](AGENTS.md) 为准。

## v43.1 正校门与校训墙外观校正

从 edfe580 修订，构建入口 index-BrGBd0to.js。Cloudflare 部署 ID 待确认。

- [南昌大学学生工作处照片](https://xgc.ncu.edu.cn/images/2020-09/1192fba8f2eb4898aa40563874e81191.jpg)及[另一视角](https://aos-comment.amap.com/B031704T6Y/comment/content_media_external_images_media_8925_1736430874547_97257809.jpg)显示，从校园内面向校名，左边先有两跨白色门廊，随后才是较低的红色门廊。按交界附近同一地坪到两侧檐口的投影高度估算，红白高度比取 0.86。绝对高度和跨宽未经实测。英文校名移至红色段。对照机位为 gate_wings。
- 对照 [校方侧面照片](https://english.ncu.edu.cn/__local/8/2F/AE/02EB388C25E55F16D75569ED070_12A45962_21D24.png)、[正面实拍](https://img1.qunarzz.com/travel/d1/1804/9d/7621189469db61b5.jpg)与 ref/wiki_2.jpg。校训墙八字所在主墙等高，两端在文字之外收低。校徽仍高于顶线。墙体、碰撞体和后排树高共用 src/entranceProfile.js。正对机位为 motto_front。
- npm run build 检查文字等高、字框和墙顶间距、交界所在跨及檐高比例。tools/ci-screenshots.mjs 增加两个对照视角。窄屏下这两个机位自动放宽取景，移动或转向后恢复普通镜头。照片仅用于形态分析，不部署原图。
## v42.0 前湖示范路线 · 2026-12-12

本轮从 22d7444 顺序开发，合并发布。构建入口 index-FX_3WAeJ.js。生产部署以 GitHub Actions 与实际首页为准，Cloudflare 部署 ID 待确认。

- v38 统一两段步道坐标和地图，水域保留岛屿，点地标传送到指定入口。对照 ref/sat-z16.jpg 的局部像素只检查相对位置，桥段按横向偏差检查，不能证明实地精度。
- v39 通过 node tools/landmark-details.mjs 生成图书馆连廊及窗框、智慧之眼分段圆环的 Meshopt GLB 构件。按距离加载并保留原有远景和加载失败回退，构件尺寸为估算。全楼独立建模待完成。
- v40 沥青移除方砖缝，步道错缝铺装并淡化远景接缝，墙面湿度同时影响颜色和粗糙度。仍使用 WebP 纹理，KTX2 待验证。
- v41 世纪广场两侧按种植带补树。树冠和水面共用天气风力曲线，岸边减浪，浅水涟漪和雨滴位置有变化。未对树种、风速和水深做实测。
- v42 关闭阴影时也同步太阳位置，清晨湖面附近增加随视点高度变化的薄雾，调整逆光曝光与阴影柔度。保留原有 AgX 和双范围阴影。截图测试等候近景构件并检查太阳朝向。真机性能、校内同机位照片验收及全校测绘待确认。

## v37.3 广场树阵留出步行入口

基于 4026164，入口 index-Cl95ZnQM.js。复核迎宾步道和世纪广场步道，清理穿入通道的广场环形树阵、树池、阴影和远景树。v37.2 仅预览，主分支从 v37.1 一并发布这两项修正。Cloudflare 部署 ID 待确认。

## v37.2 迎宾步道路面修正

基于 b242a95，构建入口 index-S49oljNM.js。截图复核发现迎宾步道的地形高于石材路面，原步行测试仅判断移动与高度跳变，未拦截此问题。现已将道路下方地形与两端广场调平，并在两段步道内排除草丛。路线回归加入地形覆盖检查，四次通行均为零覆盖、零偏移、零跳变。正式部署以 main 的 Actions 记录为准，Cloudflare 部署 ID 待确认。

## v37.1 移动端资源与路线测试

基于 e2687cb，构建入口 index-DOry2acq.js。正式部署 ID 待确认。低画质生产环境优先请求 mobile/pbr。构建时生成轻量 WebP 与 HDR，保留桌面资源。WebP 全集从 10,122,632 字节降至 2,677,990 字节。

安装 Playwright 和 Chromium 并完成构建后，运行 `node tools/verify-route.mjs`。本地 390×844 模拟器迎宾步道测试点的资源传输量从 13,906,645 降至 8,476,901 字节，取样截止于触发导览前，非全程流量。两段步道双向移动无偏移或超过 30 厘米的单步跳变，分享参数和导览站点数量已检查。完整路线和真机体验待确认。

## v37.0 前湖步行与实景校准

基线为 b60bcf5。构建入口 index-C8s2233N.js。正式发布以对应 GitHub Actions 记录与线上入口文件为准，Cloudflare 部署 ID 待确认。

- 从仓库正门照片提取校名字形轮廓，生成 Meshopt 铜字浮雕，加载失败保留画布字。重建命令为 `node tools/gate-relief.mjs`，随后用 tools/optimize-glb.mjs 压缩到临时文件再替换。
- 对照 ref/sat-z16.jpg 布置迎宾和世纪广场步道，为通道和栏杆建碰撞。位置与宽度是影像估计。图书馆增加实体窗沿与幕墙分格，普通楼按窗户独立生成百叶。修复行道树间隔条件和大分区中心裁剪导致的近景丢失。
- 日照按前湖经纬度、北京时间和四季代表日估算。水岸由世界多边形生成，非实测水深。行人按地点、时段及天气调整。导览支持分享附近地标及时间、季节、视角。
- 正气龙和和平女神先加载轻量 GLB，非省电且允许流量时，175 米内预取精模，115 米切换，145 米切回。低画质保持轻量版。新增室内预取流量保护和加载失败重试。
- `node tools/check-realism.mjs` 检查地理坐标往返、路面插值、岸线、季节和分区裁剪，输出 .ci-shots/anchors.csv。坐标往返不能证明测绘精度。
- 构建后用 Playwright 运行 `node tools/ci-screenshots.mjs` 检查 24 个视角。QA_MOBILE=1 改为 390×844 低画质第一人称的四个视角。用 `node tools/review-views.mjs 旧图目录 新图目录` 生成本地三列对照页。data/viewpoints.json 中空值表示需要新实拍，照片不随网站分发。
- 待验收项目包括全校实测误差、尚无实拍的楼宇和沿途景观、全尺寸独立建筑 GLB、KTX2 及 iOS 和 Android 真机冷启动、15 分钟稳定性与帧率。不要把截图通过作为真机验收。

# 工作交接文档（v32.0 – v35.0 四阶段地标 1:1 精雕、树木刷白、室内写实与动态巡游）

## v32.0 – v35.0 四阶段深度写实优化（地标结构 1:1、树木防虫刷白、室内 PBR 窗景、深邃夜景与动态骑行巡游）

- **阶段一（`v32.0` 五大核心地标结构 1:1 对齐官方 360° VR）**：
  - **正校门**：补全左侧阶梯跌落式暗红陶砂岩柱廊侧翼、银色金属立体 `NANCHANG UNIVERSITY` 校名与顶梁矩形采光镂空槽；
  - **前湖校区图书馆**：右侧白石主楼精雕 `6×7` 深凹黑框方形洞口阵列、左上镂空观景斜跑楼梯、范曾题字红泥方印，裙楼门厅升级深灰斜撑金属玻璃雨棚与两侧斜坡护墙，并内收竖向玻璃凹槽消除夜间接缝溢光；
  - **智慧之眼（主教学楼 / 慧源楼）**：新增中庭顶部银白三维三角钢网架采光天窗、纯白圆环拱门框与内部宝蓝 `慧 源 楼` 徽标背景墙、双柱朱红竖匾（`格物致新` / `厚德泽人`）、落地支撑的坡顶钢玻避雨连廊，并将 `excludeRadius` 扩至 `48m` 清理南广场重叠旧底图体块，使 `?cam=wisdom_eye` 直接居中框取双倒影池与全景拱廊；
  - **修贤园学生公寓与全校跨院连廊**：6 层屋脊增设 5 座深灰板岩双坡老虎窗，前场左翼布置弧形 `修 贤 广 场` 景墙、右翼布置墨绿弧顶聚碳酸酯风雨连廊；人文楼与智华科技楼增设浅绿夹胶玻璃跨院高空钢构连廊（`?cam=humanities`、`?cam=zhihua`）及高层学院竖向金字楼名。
- **阶段二（`v33.0` 校园树木防虫刷白、Nano Banana 零白边植物与路面细部）**：
  - **0 额外 Draw Call 香樟树干防虫刷白着色器（[src/foliage.js](src/foliage.js)）**：在树皮材质片元着色器内直接注入 `0..1.05m` 中国高校标志性石灰刷白 + 树皮裂隙凹凸 + `3cm` 红色防虫警戒环；
  - **Nano Banana 植物去背精灵（[tools/bake-v33-assets.mjs](tools/bake-v33-assets.mjs)、`public/pbr/v33/`）**：连通域色彩解混去背烤制香樟/水杉双树种远景广告牌、校训墙羽叶柏树枝簇与正校门棕榈羽叶（彻底消除 2D 几何椭圆与白边）；
  - **真实柏油路斑马线/停止线/导向箭头与润溪湖花岗岩驳岸**：斑马线、停止线与车道导向箭头改为直接从主干道真实平直柏油网格采样对齐（100% 落在沥青路面上，零草坪错位），主干道网格加密至 `4m` 消除草皮穿模，润溪湖沿岸增设条石砌筑挡墙与压顶石。
- **阶段三（`v34.0` 五大室内 Nano Banana 材质窗景与真实靛蓝夜景灯光）**：
  - **室内写实升级（[src/interiors.js](src/interiors.js)）**：换装 Nano Banana 彩色精装书架 PBR、窗外阳光香樟林荫实景、发光高校食堂档口灯箱菜单（瓦罐汤/南昌拌粉等）、胡桃木宿舍门、水磨石地面与声学木格栅（上移至北窗横梁上方零遮挡），并为全部家具补齐 1-DC 地面接触软阴影（AO Decal）；
  - **深邃靛蓝夜空与近身路灯动态暖光池（[src/environment.js](src/environment.js)）**：校准夜晚环境反射与深靛蓝星空亮度，登记全校 260 盏路灯锚点并以 3 盏零阴影复用 `PointLight` 动态吸附玩家最近路灯，照亮脚下石板与行道树。
- **阶段四（`v35.0` 人物织物微光泽、10 名主干道动态骑行学生与一键电影感巡游）**：
  - **人物材质与校园骑行生态（[src/characters.js](src/characters.js)）**：人物衣物加入边缘微绒光泽、皮肤加入暖色次表面柔和过渡；在和平女神广场、正校门、校训墙、图书馆、智慧之眼、食堂与修贤园等大道部署 10 名骑行共享电动车/单车的学生（车轮实时转动、遇玩家 `5.5m` 内自动礼让减速）；
  - **一键电影感巡游与移动端自适应 HUD（[src/player.js](src/player.js)、[src/ui.js](src/ui.js)、[src/style.css](src/style.css)）**：右上角新增 `🎬 巡游`（快捷键 `T` / `?tour=1`），串联 7 大白昼与夜景地标镜头平滑运镜，按 `WASD` 或推手机摇杆 `0` 延迟原地接管；同时兼容 `?hideui=1` / `?noui=1`，并优化 `390×844` 手机端顶栏双排胶囊与顶部巡游字幕条，做到与小地图、底部虚拟摇杆及打卡提示 100% 零重叠。

---

## v31.0 官方 360° 实景截图 + Nano Banana 全校材质、大堂与地标精修

- **官方 360° 实景采集**：实地进入南昌大学官方两套 720 云 360° VR 校园漫游（[智慧校园 GIS 全景](https://tvyz4hxkvw.720yun.com/t/78vkcbdyrre) 与 [国际教育学院前湖全景](https://www.720yun.com/vr/294jOsywta9)），在 1440×900 无 UI 模式下采集了 **13 张核心地标实景参考图**（正校门、校训墙、图书馆全景与近景、主教学楼/慧源楼、正气广场、润溪湖航拍、综合体育馆、白帆运动场、修贤广场与宿舍、商业街/食堂、人文楼、智华科技楼）。
- **Nano Banana 生成 + 自动化 PBR 烘焙（[tools/bake-v31-pbr.mjs](tools/bake-v31-pbr.mjs)、`public/pbr/v31/`）**：
  - 将 13 张官方 360° 实拍作为直接参考图，通过 Nano Banana 生成 8 组正射/一消点建筑材质与大堂图集，并由 `sharp` 自动防溢边裁切、计算切线空间 Sobel 法线贴图、玻璃/石材分区域粗糙度与金属度贴图，以及与窗户位置严格对齐的夜景亮窗自发光贴图，共输出 **76 张轻量 WebP（总计仅 3.23 MB，单文件最大 158.4 KB）**；
  - **淘汰全部 2D Canvas 假立面与假大堂（[src/textures.js](src/textures.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：彻底替换全校 300+ 栋普通教学/实验/办公楼旧版 `fillRect` 无凹凸假窗贴图（`campusWall`），换装 Nano Banana 4 层干挂石材教学楼、人文楼深灰青砖+木百叶空调格栅、修贤园米白抹灰+封闭阳台窗与空调外机、以及蓝灰低反玻璃幕墙 PBR（含完整法线/粗糙度/金属度/夜景亮窗）；并将 5 座建筑玻璃门厅背后的手绘色块大堂（`getLobbyInteriorAtlas`）全部替换为实拍级摄影大堂（图书馆、主教楼中庭、食堂、体育馆、宿舍门厅），同时加宽视差盒并移除旧版模糊绿点闸机叠加层，彻底消除宽门廊侧视边缘拉丝。
- **全地标对照 360° 实景精修（[src/landmarks.js](src/landmarks.js)、[src/water.js](src/water.js)、[src/config.js](src/config.js)）**：
  - **正校门 & 正气广场**：实装干挂灰白石灰岩拼缝 PBR 与真实红粉花岗岩中轴铺装带；正气广场新增标志性环形暗红花岗岩镶边与暗红褐抛光双龙碑座；
  - **校训文化墙**：换装暗红褐干挂花岗岩块石 PBR，将旧版纯金圆盘校徽校准为实拍**蓝白圆形南大校徽浮雕**，墙前增设 3D 灌木与红花阶梯花坛；
  - **前湖图书馆 & 主教学楼（智慧之眼）**：塔楼/裙楼白石与智慧之眼白框升级干挂拼缝石材 PBR，智慧之眼红翼换装运行缝哑光陶红砖 PBR 并统一右翼墙体与柱子 UV 缩放，玻璃幕墙与中庭升级低反幕墙 PBR；
  - **润溪湖八角亭、白石拱桥与水色**：湖水校准为实拍江南暗橄榄黛绿；白石拱桥换装**汉白玉荷花如意雕花栏板 PBR**，八角亭换装**古建红木彩绘梁枋**与**青灰筒瓦 PBR**、石阶改平直哑光棱面、灯条收至栏杆底部，`?cam=runxi_bridge` 机位调整至拱桥西侧直望雕花栏板、湖面与八角亭；
  - **综合体育馆、白帆运动场、食堂与宿舍**：体育馆实装竖向立边金属檐口与雨水流痕 PBR + 蓝灰幕墙 + 清水混凝土；白帆体育场实装白色张拉膜顶 PBR、清水混凝土看台、西侧红褐错缝地砖前场与 2048px 清晰跑道标线；食堂与修贤园宿舍换装清水混凝土/陶红基座砖与低反玻璃。

---

## v30.0 食堂、修贤园公寓与综合体育馆

- 对照南昌大学国际教育学院链接的[前湖校区实拍全景](https://www.720yun.com/vr/294jOsywta9)，使用「修贤广场」「修贤广场-航拍」「商业街」「体育馆」「白帆体育场-体育馆-航拍」机位的原尺寸 2500 像素全景切面观察门窗、屋盖和端面。体育馆另外核对[入口正面照片](https://www.baike.com/wikiid/1404601808185202906)及[七城会场馆档案](https://sports.cntv.cn/20111007/104129.shtml)。照片供建模参照，构建不加载原图。
- 修贤广场食堂重做三层浅墙、粉褐窗套、分格窗、平屋面和竖式标牌。入口退入外墙，三道台阶与门槛设可行走面。食堂沿用现有地标位置，使用通用标牌。公开全景的拍摄年份为 2023 年，2026 年北区外立面改造后的状态未由实拍确认。
- 修贤园公寓按广场边六层公寓的典型立面建模。正背立面为封闭阳台窗与外露空调，端面为窄通风窗，砖红基座中留出一层门厅。保留原平面定位。门牌、屋面设备和入口尺寸按可见比例估算，移除旧版悬空屋顶字与外飘晾衣。
- 体育馆用横向金属檐口、蓝灰玻璃门厅、双跑花岗岩台阶和中间花钵还原入口。波形屋盖和白色斜撑设在两侧，侧墙补齐玻璃和分格。传送落点对齐右侧台阶。
- 回归截图增至 18 个视角，加入 `?cam=gym_side`、`?cam=canteen_front`、`?cam=canteen_side` 和 `?cam=dorm_side`。生产构建入口为 `assets/index-BzkD4r0b.js`。

## v29.1 校园全景取景与教学楼立面回归

- 智慧之眼传送点移到水池与右侧门廊之间，绕开邻楼轮廓；图书馆全景偏移以避开路灯遮挡。主教学楼落地玻璃改为灰蓝窗带、陶红窗下墙和既有遮阳构件。
- 教学、行政和实验楼远景沿用校舍的浅色墙面和楼层开间规律，改为低金属度的墙体材质。夜间亮窗继续登记给环境系统。校舍卫星轮廓、层数与碰撞规格沿用原数据。
- 生产构建入口为 `assets/index-DaZQPXXU.js`。

## v29.0 实景参照与地标材质

- 基线 `e521c51`（v28.3）。两张内置 ImageGen 材质图集接入 `public/pbr/campus/`，WebP 合计约 309 KiB；移动低档按 128px 分片。材质为看过照片后制作的合成底色，建筑几何继续用场景内 3D 模型，保留现有法线、光照、AO 和碰撞。
- 正校门校准冷白石材与干挂接缝，校训墙换暖红砂岩；和平女神和正气广场换细粒石材池沿；润溪湖栈道换木纹。图书馆白塔顶部开口用真实几何留空，主教学楼补上外挑白廊下的留空层、陶红实体墙和后塔横窗。
- 综合体育馆参照入口照片重做双跑花岗岩台阶、落脚面、玻璃门厅和金字标识；白帆体育场改为连续膜顶单元、分列红蓝座椅和正确朝向的球场。学生食堂调整立面混凝土与贴墙招牌，修贤园换按砖尺寸铺贴的哑光砖纹。普通楼保留类型、已知层数和卫星轮廓，优化多边形立面 UV 与近景墙面。
- 核对实景所用来源为 [南昌大学校园秋冬](https://news.ncu.edu.cn/mtnd/784d2f3a7f7f44fca55db090f0dd7b11.htm)、[图书馆与主教学楼多视角](https://www.ncu.edu.cn/info/1050/13421.htm)、[校园雕塑](https://news.ncu.edu.cn/dmnd/e1f52119f87b48dc8245052a59b7052b.htm)、[润溪湖畔](https://www.ncu.edu.cn/info/1052/39211.htm)、[白帆体育场照片](https://jy.ncu.edu.cn/detail/news?id=897836&s=index&type_id=3197)、[体育馆入口照片](https://www.baike.com/wikiid/1404601808185202906) 和 [校方餐饮相册](https://iec.ncu.edu.cn/xysh/dcxy.htm)。食堂外立面和各座宿舍缺逐栋可核对的高清资料，采用同类型校园材料。原始网页照片仅用于参考。
- 本地生产入口为 `assets/index-DKbg_rFI.js`。新增 `?cam=peace_plaza|stadium|canteen_front`，仓库原有 14 视角门禁继续使用。

<details>
<summary>内置 ImageGen 使用的提示词</summary>

`facades`

Generate a production raster albedo texture atlas for a Three.js photorealistic campus game, not a presentation or scene. Follow the source reference photograph contact sheet solely as evidence of real Nanchang University architecture families and palette. Full bleed 3-column by 2-row REGULAR equal grid, six separate square microtexture swatches, straight-on orthographic macro photos under very soft diffuse neutral illumination. No borders, gutters, labels, typography, windows, scenery, deep shadows, specular glints, geometry bevels or composited render. Exact order left to right: top row (1) cool ivory lightly honed stone used in Qianhu main-gate large slabs, faint pale gray mineral speckle, no slab joints; (2) soft chalk-white finely painted mineral render of the Qianhu Library, extremely low contrast; (3) faded burnt orange warm terracotta fine masonry panels of the Wisdom Eye, uniform ceramically matte, no joint lines. Bottom row (4) dusty terracotta-umber narrow running bond concrete brick, tightly spaced shallow gray mortar horizontal courses, about eight rows per square, ordinary student dormitory; (5) very light cool neutral roll-formed silver zinc-coated metal roofing micrograin, no ribs; (6) warm pearl-beige shallow-speckled honed concrete for the student canteen. Every material should be seamless-looking and consistent to each cell's edges. 3:2 landscape 1536x1024 or larger, accurate six equal squares, camera normal to swatch, only intrinsic material colors. Subtle texture for daylight PBR use.

`hardscape`

Generate a photorealistic orthographic game texture atlas of four natural architectural material samples for Nanchang University Qianhu Campus. Use the supplied contact sheet only for palette evidence. 2-by-2 equal square regular grid with hard boundaries, full bleed, no gutters, no text, no scenery or perspective. Top left: fine medium cool beige gray flame-finished granite plaza paving, tiny grippy black and cream grains, no slab joints of any kind. Top right: darker muted gray-green fine speckled polished granite from the sculpture pool rim, no slab joints. Bottom left: weathered restrained honey brown outdoor deck timber with subtle horizontal longitudinal grain and tiny rough knots, continuous wood material without plank seams. Bottom right: tactile desaturated dark burgundy-red weathered sandstone, soft mineral grains with extremely subtle uneven color, no joints. All four swatches neutral evenly diffused illumination, only surface albedo, no cast shadows, highlights, lens glare or vignette, no objects, square 1024x1024 or larger. Screen-aligned exact midpoint cut lines; each square crops into a repeatable texture.

</details>

---

## v28.3 全屏电影级加载页、全栈写实与 14 视角 CI 门禁

## 1. 项目概况

- **项目目录**：`C:\Users\ZDCHEN\.gemini\antigravity\scratch\ncu-qianhu`
- **GitHub 仓库**：`https://github.com/CZD-123-hub/ncu-qianhu`（已接通 GitHub Actions 自动部署至 Cloudflare Pages 与 14 视角自动截图+零报错硬门禁）
- **开发路线图**：见根目录 [ROADMAP.md](./ROADMAP.md)（阶段 0–5、`v22–v24` 十大细节与 `v25–v28` 十大全栈优化已全部完成上线）
- **线上永久公网地址（Cloudflare Pages）**：`https://ncu-qianhu.pages.dev/`（推到 `main` 自动上线，推到非 `main` 分支自动生成 `https://<branch>.ncu-qianhu.pages.dev` 预览地址；支持 `?cam=...`、`?weather=...`、`?season=...`、`?time=...`、`?interior=library|classroom|canteen|gym|dorm`、`?shuttle=1`、`?sit=0`、`?quality=low|medium|high` 与 `?debug=1`）。
- **核心性能与实测指标（全部室外/夜景/雨天/小白车/长椅/室内/低画质场景 0 控制台报错、0 网络失败、0 Rapier WASM 加载）**：
  - **首屏极致瘦身**：彻底移除 4.13 MB `rapier` WASM、压缩 `day_clear_1k.hdr`（`-3.9 MB`）、室内道具改为按需/空闲流式加载（`-2.6~4.5 MB`），**首屏初始下载累计立省约 10.6 MB**；
  - 桌面均衡档（`medium`）：正校门 **349 DC / 73.6 万面**、图书馆夜景 **297 DC**、润溪湖夜景含反射 **165–252 DC / 67–81 万面**、综合体育馆 **185–313 DC / 30–46 万面**、小白车观光 **249 DC / 66.6 万面**、图书馆室内 **235 DC / 34.2 万面（30 FPS）**；
  - 移动端省电档（`quality=low`）：512px 自动显存降采样 + 精简外景道具，图书馆全景降至 **39.2 万面**（较均衡档直降 71%）。

### 本轮 v25.0 – v28.3（全屏加载页重制、全栈写实、首屏提速、沉浸互动与 CI 门禁）核心交付亮点
- **v28.3（全屏电影级画报启动页 — [public/splash-hero.webp](public/splash-hero.webp)、[index.html](index.html)、[src/style.css](src/style.css)、[src/main.js](src/main.js)）**：
  - 彻底淘汰旧版纯蓝底+居中灰盒加载卡片，升级为 100vw×100vh 满屏黄金时刻前湖实景视觉主图（`1600×900` WebP 仅 123 KB，`preload` 高优直出）配合 20s 电影级 Ken Burns 缓推镜；
  - 顶部采用线性金边校门 SVG 徽章、`NANCHANG UNIVERSITY · EST. 1921` 眉标与毛玻璃动态状态胶囊；底部改为无框画报排版，左侧呈现「格物致新 · 厚德泽人」红金细线校训、大号标题与自适应桌面/手机双版本轮播导览提示，右侧以超细等宽大数字实时呈现百分比进度，底边贯通 3.5px 南大红→流金发光进度条（支持 `?previewSplash=1` 无阻塞预览校验）。
- **v25.0（画质精修与电影级夜景 — [src/foliage.js](src/foliage.js)、[src/environment.js](src/environment.js)、[src/facadeGen.js](src/facadeGen.js)、[src/landmarks.js](src/landmarks.js)、[src/worldBuilder.js](src/worldBuilder.js)、[src/aoBaker.js](src/aoBaker.js)）**：
  - 核心香樟/银杏新增分叉上枝与片段球面法线包裹（平滑过渡去除十字叶卡生硬折痕），高空云升级为半球双层视差体积云穹顶（低积云+高卷云+太阳银边散射）并加柔光太阳光晕；
  - 夜景重制：`aoBaker` 自动保护所有注册灯具/建筑夜景材质不克隆脱离；21 层图书馆点亮顶冠/裙楼金光灯带、全楼暖色自习室窗格与柱廊暖光洗墙；润溪湖八角亭点亮飞檐金环灯带、四角暖光灯笼与栈道暖光斑；全校 445 栋建筑夜晚按楼层与开间哈希呈现随机熄灯/暖黄台灯/冷白教室光与窗帘剪影；菜鸟驿站/丰巢柜夜间自发光；
  - 为 `data/building-overrides.json` 中 34 栋真实学院楼（智华科技楼、人文楼、建工楼、慧源楼、外经楼、理生楼、机电楼、法学院等）挂牌，综合体育馆收窄檐口彻底与邻楼分离并补齐西立面三跨玻璃幕墙与竖向龙骨。
- **v26.0（零 WASM 物理与首屏瘦身 — [src/physics.js](src/physics.js)、[vite.config.js](vite.config.js)、[tools/downsample-hdri.mjs](tools/downsample-hdri.mjs)、[src/propLibrary.js](src/propLibrary.js)、[src/textures.js](src/textures.js)、[src/water.js](src/water.js)）**：
  - 用 4 KB 零依赖 16m 空间哈希网格 + 精确 OBB 胶囊防穿墙 + 3D OBB 射线相机防穿墙求解器彻底替代 4.13 MB `rapier` WASM；
  - 生成 1.4 MB `day_clear_1k.hdr`（原 5.32 MB），将室内道具拆分为按需/空闲流式加载，并在低画质档启用 512px 显存降采样；水面反射 Pass 跳过屋顶/腰线微细节并限制 175m 反射视距。
- **v27.0 – v28.2（小白车环校、撑伞坐椅、集章明信片与 14 视角 CI 门禁 — [src/campusLife.js](src/campusLife.js)、[src/player.js](src/player.js)、[src/ui.js](src/ui.js)、[index.html](index.html)、[src/style.css](src/style.css)、[tools/ci-screenshots.mjs](tools/ci-screenshots.mjs)、[.github/workflows/screenshots.yml](.github/workflows/screenshots.yml)）**：
  - 靠近校园小白车或 6 座站台按 `F`（或点击按钮）可坐上观光车 360° 自由环游前湖校园，随时按 `F` 直立下车至路缘；
  - 主角雨天自动撑起南大红校园伞；全校 7 处风景长椅与润溪湖八角亭美人靠支持按 `R` 坐下休憩观景；
  - 顶部新增极简防遮挡寻路罗盘与最近地标方向/距离指引；右上角新增「🏅 打卡 0/10」护照集章弹窗（支持 `localStorage` 持久化、一键传送未打卡地标与一键导出 1280×900「南昌大学 · 前湖校区云游打卡明信片」）；
  - CI 回归流水线升级为 **14 视角自动截图**（含深秋金杏、雨天撑伞、图书馆夜景、图书馆室内、食堂室内），内置 `0 console error`、`0 失败请求` 与 `dist/` 单文件 `< 25 MB` 强制门禁。

### v22.0 – v24.2（十大校园细节深度写实升级）核心交付亮点
- **v22.0（第 1–5 项：材质微细节、水际与气候互动 — [src/textures.js](src/textures.js)、[src/landmarks.js](src/landmarks.js)、[src/facadeGen.js](src/facadeGen.js)、[src/photoRealShader.js](src/photoRealShader.js)、[src/propLibrary.js](src/propLibrary.js)、[src/water.js](src/water.js)、[src/environment.js](src/environment.js)、[src/characters.js](src/characters.js)、[src/audio.js](src/audio.js)）**：
  - **#1 1024px 高清 3D 视差大堂 + 靠近自动感应推拉门**：为 5 大门厅烘焙 1024×512 高清室内背墙贴图（图书馆满架彩脊书墙/书法牌匾/服务台电脑、教学楼展廊、食堂灯箱、体育馆计分板、宿舍值班室），并在门厅实装双扇玻璃移门与红→绿红外感应灯，步行靠近 `6.8m` 内丝滑向两侧滑开；
  - **#2 建筑 MEP 管线与墙脚污渍**：为全校建筑外立面补齐空调保温铜管、拐角竖向 PVC 雨水落水管与排水弯头，深化建筑 0–0.42m 墙脚溅水暗渍与微青苔过渡；
  - **#3 润溪湖水际细节**：湖岸石注入世界空间 `y < 0.44m` 浸水变深提亮着色器（0 额外 DC），新增 1-DC 栈道木桩与岸石周圈动态白色水沫波纹及浅水微焦散；
  - **#4 雨天师生雨伞 + 踩水花**：全校步行与长椅师生在 `rain` 天气自动撑起彩色雨伞；主角在雨天/雨后石砖与柏油路面行走时脚下溅起水花粒子并触发真实踩水音效；
  - **#5 空气飘落树叶/光尘 + 高空卷云 + 夜间楼顶发光字**：新增 1-DC 随四季变色的飘落银杏/樱花瓣与光尘微粒、与地面云影同步漂移的高空卷云层，以及智慧之眼/修贤园/白帆体育馆夜间发光楼顶招牌。
- **v23.0（第 6–8 项：高校烟火气与活态校园人群 — [src/campusLife.js](src/campusLife.js)、[src/characters.js](src/characters.js)）**：
  - **#6 宿舍阳台风吹晾衣与盆栽**：修贤园 1–5 层阳台新增 1-DC 随风摇曳的 T 恤/卫衣/床单晾衣与 1-DC 彩色盆栽脸盆；
  - **#7 高频中国高校街头微细节**：新增修贤园与教学区 2 座「丰巢 HiveBox 24 小时智能快递柜」、8 处路口「限速 20 / 禁鸣」圆形交通标志、高对比度红色「消防通道 · 禁止停车」地面喷漆、润溪湖栈道「水深危险 · 请勿戏水」警示牌，以及体育馆西侧带标准白线与油漆区的室外篮球场 + 4 张绿色钢制室外乒乓球台；
  - **#8 非机器人化活态师生 NPC**：新增戴鸭舌帽学生、低头看发光手机走路学生、白帆体育场 400m 跑道 4 名慢跑学生、菜鸟驿站附近抱纸箱学生、校训墙与正校门举手机合影双人组、以及长椅打开笔记本自习的学生。
- **v24.0 – v24.2（第 9–10 项：五大精细室内、四季切换与拍照 2.0 — [src/interiors.js](src/interiors.js)、[src/foliage.js](src/foliage.js)、[src/terrain.js](src/terrain.js)、[src/ui.js](src/ui.js)、[index.html](index.html)、[src/style.css](src/style.css)、[src/main.js](src/main.js)、[src/water.js](src/water.js)）**：
  - **#9 五大可进室内精细化重制**：全室内新增墙脚柔和 AO 阴影条、窗下地面暖阳光斑、双扇铝框玻璃推手出口门与实时动画室内人物，进入室内自动隐藏空白室外小地图：
    - 图书馆：高清彩脊书墙、实例化台灯/书本、橡木自习桌、自助借还书机、双通道亚克力翼门闸机、前台馆员 + 4 名自习学生；
    - 智慧之眼教室：手写高数/线代粉笔黑板 + 粉笔槽、发光投影幕布课件、带表盘指针挂钟、吸音木格栅吊顶、讲台教师 + 5 名听课学生；
    - 学生食堂：10 盆彩菜保温菜盆、1-DC 袅袅上升热气动画、含实价菜牌、餐具自取柜与洗手池、亮洁餐桌与米饭碗托盘、2 名打菜师傅 + 4 名用餐学生；
    - 综合体育馆：高光清漆枫木地板、4 面钢索悬吊南大冠军旗帜、开放式双层钢管篮球架配 6 颗纹路篮球、带钢腿场边长凳与 3 名运动学生；
    - 学生宿舍大厅：宿管阿姨于玻璃窗后值班台执勤（零穿模）、带不锈钢立柱与亚克力翼门的人脸识别门禁、红蓝灯直饮水机、开放三层快递暂存架与走廊学生；
  - **#10 全校实时四季切换 & 拍照模式 2.0**：天气面板与 URL `?season=` 支持一键切换「🌸 春樱 / 🌿 盛夏 / 🍂 深秋金杏 / ❄️ 暖冬」，同步驱动香樟/银杏/水杉/垂柳着色器、远景替身、3D 草坪、地形草皮与飘落花叶；拍照模式 2.0 升级九宫格三分构图线（`📐 构图线`）、等效焦距（`mm`）与曝光滑块、6 款胶片滤镜（原色/日系/富士胶片/暖调/深秋电影/黑白），以及可选「拍立得/徕卡白边 EXIF 相框」或「极简底栏」水印导出。

### v19.0–v21.0（阶段 3 + 阶段 4 + 阶段 5 连贯交付）核心升级亮点
- **阶段 3（v19.0：5 大核心地标逐栋对照实拍精修 — [src/textures.js](src/textures.js)、[src/landmarks.js](src/landmarks.js)、[src/aoBaker.js](src/aoBaker.js)）**：
  - **3D 视差室内大堂玻璃门厅（`makeLobbyParallaxGlassMaterial`）**：淘汰平板深蓝假镜门，为前湖图书馆（4 跨宽廊大堂）、智慧之眼（3 跨教学大厅）、体育馆、食堂与修贤园门厅换装带天花 LED 灯带、大理石地面、服务台/书架/闸机绿灯纵深的 3D 室内视差玻璃、红外感应器、门口地垫与对称不锈钢台阶扶手，同时图书馆增设世纪广场双校旗杆、入馆须知导视牌与划线自行车停放区；
  - **正校门 & 校训墙细节增强**：合成对齐 128px 干挂石材网格的 1024px 凹缝法线贴图（`whiteGateStoneNorm`）与强化檐口雨痕/柱脚风化，细化红白反光道闸杆、蓝顶车牌识别柱、减速带与右侧玻璃「保卫处·一号门执勤岗亭」，校训墙台阶微倒角并加设石质校训释义碑；
  - **智慧之眼（主教学楼）校色与立面深化**：将暖橘红由高饱和积木橙校准为实拍风化陶土暖赭（`#b65838`）配干挂石缝，补齐右翼竖向深青铜遮阳百叶、白框连廊通透玻璃护栏、柱脚深金属收口靴与倒角棱边，清除旧版穿插雨棚的多余立柱；
  - **润溪湖自然水际生态 & 体育馆/食堂/宿舍立面升级**：严格按水深过滤铺设水际驳岸石、风吹摇曳的芦苇/香蒲簇（1 DC）、漂浮睡莲荷叶（1 DC）与栈道角隅江南木灯桩；体育馆加暗钢幕墙龙骨与对称台阶护栏、食堂加遮阳眉檐与屋顶不锈钢排风设备、修贤园宿舍升级 3D 内凹阳台门/空调外机/不锈钢护栏顶管。
- **阶段 4（v20.0：前湖典型植被、远景替身与磨损地面 — [src/foliage.js](src/foliage.js)、[src/textures.js](src/textures.js)、[src/worldBuilder.js](src/worldBuilder.js)、[src/terrain.js](src/terrain.js)）**：
  - **前湖水杉（`metasequoia`）与垂帘风动垂柳（`willow`）**：新增高大锥形羽叶水杉（垂直骨架+6 层渐收羽枝+无竖向明暗接缝平滑法线）密植于润溪湖、智慧之眼、龙腾湖与前湖水岸；升级垂柳为 14 面外飘垂帘并增强裙摆迎风摇曳；
  - **远景多角度树替身（impostor）翻倍林木天际线**：以 6 三角面/棵的三面星形平滑法线替身森林补足全校外围林带与天际线密度，仅耗数个 Draw Call 且零竖缝穿帮；
  - **真实磨损路面 & 2-LOD 自适应草坪**：为沥青主干道与斑马线注入轮胎磨损/裂缝/路缘落叶质感，新增全校单 Draw Call 铸铁雨水箅子（`stormGrates`），3D 草坪拆分为近距 56m 密草与中距 118m 过渡草，兼顾近景丰茂与远距省面；同步实施地标独立裁剪（`batchBoundary` + `cullDist`）与水面倒影跳过细草/路人优化。
- **阶段 5（v21.0：校园烟火气、人物双骨骼台阶 IK 与声景 — [src/campusLife.js](src/campusLife.js)、[src/characters.js](src/characters.js)、[src/player.js](src/player.js)、[src/audio.js](src/audio.js)、[src/main.js](src/main.js)）**：
  - **成排共享单车 & 校园电动车（仅 6 Draw Call）**：在图书馆、智慧之眼、食堂、修贤园宿舍、综合体育馆、和平/正气广场入口停放成排美团黄/哈啰蓝/青桔青共享单车与各色学生电动车（带成排实体碰撞盒）；
  - **中式高校生活设施**：新增 3 处迎风轻拂的校园红色横幅、西区硬化地坪上的「菜鸟驿站·西区快递服务中心」（含开放式三层黄铁货架与堆叠纸箱）、4 处带顶棚的四分类环保垃圾亭（蓝/绿/红/灰）及小白车站牌路线图；
  - **生动校园人群 & 主角体感升级**：扩充至 30 条师生路线，约 2/3 师生背上随步态摆动的双肩书包，按上下课高峰/平日/深夜自动调节人流疏密与步速，并具备师生间及对玩家的柔和侧步避让；主角实装基于精确大腿/小腿骨长（`0.458m / 0.444m`）的**解析式双骨骼台阶/斜坡脚部 IK**、空闲镜头注视头转与超过 62° 丝滑原地转身动画、以及三射线弹簧阻尼防穿墙镜头；
  - **校园环境声景**：在原有风声/雨声/喷泉/鸟鸣基础上新增白天教学区远处五声音阶校园下课铃声、江南夏夜蟋蟀虫鸣与区分沥青/石砖/木栈道/草地/室内的真实鞋底摩擦脚步声。

### v18.0（阶段 2：445 栋普通楼真实化）核心升级亮点
- **真实层数与前湖 6 套实拍校色模板（[data/building-overrides.json](data/building-overrides.json)、[src/facadeGen.js](src/facadeGen.js)）**：
  - 按南昌大学前湖校区实景资料建立 20 个片区 + 34 栋重点建筑的真实层数与风格映射（行政办公楼 4–5 层米白石材、智华科技楼 8–9 层现代玻璃幕墙、慧源/人文/外经楼 5 层米白/暖赭红、建工/机电楼 5–6 层理性灰白工科、修贤/天健/康健园 6 层学生公寓等）；
  - 其余建筑按占地面积与类型结合确定性哈希分配层高、窗距与 ±6% 墙体明暗冷暖微差，消除全校建筑“复制粘贴克隆感”；
- **GPU 实例化近景 3D 立体窗洞、宿舍阳台与空调外机（[src/facadeGen.js](src/facadeGen.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：
  - 近中景核心建筑主墙改用无假窗干扰的实拍石材 PBR + 45° 倒角盒体，叠加 230m 空间分块 GPU 实例化的 3D 凹进深色窗框/中梃、蓝灰反光玻璃（夜晚同步亮灯）、外挑花岗岩窗台板、标志性中式校园**壁挂空调外机**、学生公寓 **3D 挑出混凝土阳台与护栏隔板**、南大红/赭红/深灰女儿墙饰带以及首层通高大堂窗；
- **全校建筑 & 核心地标外棱 45° 倒角 + 单帧单水面反射优化（[src/facadeGen.js](src/facadeGen.js)、[src/landmarks.js](src/landmarks.js)、[src/water.js](src/water.js)）**：
  - 为 445 栋校舍与正校门主柱/顶梁、校训墙弧段、前湖图书馆白色挑板/塔楼/门廊/柱础、智慧之眼框架与门廊统一换装 `createBeveledBoxGeometry` 45° 倒角棱边，彻底打破直角积木感；
  - `water.js` 限制单帧最多刷新 1 处平面反射镜（双水池轮流刷新），大幅降低智慧之眼等双池区域渲染压力。

### v17.0 + v17.1（阶段 0 + 阶段 1）核心升级亮点
- **阶段 0 基础设施（[src/perfHud.js](src/perfHud.js)、[src/config.js](src/config.js)、[.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)、[.github/workflows/screenshots.yml](.github/workflows/screenshots.yml)、[tools/ci-screenshots.mjs](tools/ci-screenshots.mjs)）**：
  - 新增 `?debug=1` 实时真机性能监控面板（中位 FPS、1% 低帧、帧耗时、Draw Call、三角面、DPR、GPU 型号）与 `?bench=1` 6 地标自动跑分成绩卡（支持一键复制报告，设置面板内亦可直接点击触发）；
  - 新增 8 个固定对比机位 `?cam=gate_front|motto_wall|library_front|library_door|zhengqi|wisdom_eye|runxi_bridge|gym_front`（支持 `?weather=`、`?time=`、`?quality=`、`?clean=1`）；
  - 升级 GitHub Actions 支持**非 `main` 分支自动部署独立预览网址**，新增 `screenshots.yml` 自动抓取 8 机位对比图写入 `ci-shots` 分支并直接渲染到 Actions Job Summary（手机端 GitHub App 可直接查看 8 张图）。
- **阶段 1 光照、环境遮蔽与画质升级（[src/aoBaker.js](src/aoBaker.js)、[src/main.js](src/main.js)、[src/photoRealShader.js](src/photoRealShader.js)、[src/environment.js](src/environment.js)、[src/terrain.js](src/terrain.js)、[src/foliage.js](src/foliage.js)、[src/propLibrary.js](src/propLibrary.js)）**：
  - **零运行时开销几何角隅烘焙顶点 AO**：启动期自动细分大尺寸建筑石材盒体并基于邻接包围盒烘焙墙角、柱础、台阶立面、门框与挑檐底面的天光色顶点 AO（移动端与桌面端全档 0ms/帧享受）；
  - **桌面端按需懒加载 `N8AO + SMAA`**：仅在高画质或设置中开启「实时 N8AO」时动态拉取独立分包（`N8AO-*.js`），手机端默认 0 KB 额外下载，实现半分辨率双边去噪实时 SSAO + SMAA 边缘抗锯齿；
  - **天气与水洼逻辑统一 + 动态云影 + `alphaToCoverage` + 自适应动态分辨率**：晴天默认干燥多色块花岗岩（彻底消除大晴天镜面水洼穿帮），新增「🌦️ 雨后初晴 (`after_rain`)」与下雨联动呈现湿润水洼反光；地面/草坪/建筑全校同步叠加缓慢移动的云影明暗；全部树冠/龙柏/棕榈/灌木启用 `alphaToCoverage` 消除锯齿闪烁；内置带迟滞保护的动态 DPR 调节保护手机 30+ FPS 底线。

### v16.1 全校台阶/台基/拱桥落脚全景排查修复版
- **地形与物理引擎底层升级（[src/terrain.js](src/terrain.js)、[src/physics.js](src/physics.js)、[src/player.js](src/player.js)）**：
  - `terrain.js` 扩展支持旋转矩形可行走台面（`addFlatDeck(..., rotY)`）、圆形/环形台阶（`addCircleDeck(cx, cz, rMax, y, rMin)`）与精确抛物线拱桥曲面（`addBridgeDeck(..., archHeight)`）；
  - `physics.js` 新增下楼梯 `<= 0.34m` 自动贴地吸附（杜绝走下台阶每步触发坠落顿挫）及室内高台支持（`addInteriorDeck`）；`player.js` 移除旧版正校门/图书馆硬编码补丁，加入接地台阶 `smoothFootY` 丝滑过渡；
- **全校 12 处同类陷地/浮空/漏碰撞逐一修补（[src/landmarks.js](src/landmarks.js)、[src/interiors.js](src/interiors.js)、[src/characters.js](src/characters.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：
  - **前湖校区图书馆**：补齐世纪广场 `+0.25m`、正门 5 级大台阶（`0.36m→1.48m`）与门厅门槛（`1.66m`）可行走面，彻底消除人物胸口陷进门前台阶的 Bug，并加长 4 根柱廊底座柱础消除悬空缝隙；
  - **综合体育馆 / 学生食堂 / 校训文化墙 / 修贤园 / 智慧之眼**：补齐体育馆 5 级门前台阶、食堂 3 级门前台阶、校训墙 3 级深灰花岗岩大台阶及各门厅门槛，补齐智慧之眼双倒影池/柱廊/室外楼梯/后楼碰撞与修贤园牌坊双柱碰撞；
  - **润溪湖八角亭与白石拱桥**：八角亭两级石台（`+0.72m / +1.06m`）全部注册实踩面并补齐 6 面美人靠碰撞；白石拱桥由原平面错误高度改为精确抛物线拱面（消除桥头浮空 1.25m、桥顶陷地 0.90m），补齐两侧汉白玉栏杆碰撞，并修正路人路径回到桥面栏杆内；
  - **正校门 / 和平女神广场 / 正气广场 / 体育场 / 室内教室**：补齐正校门 92m 广场、内庭与三层国旗台踏步（含中央旗鼓/花坛/弧翼矮墙碰撞）、和平广场与正气广场 12 边形水池防落水围栏 + 正气广场 9 级圆形下沉看台、体育场草坪精准对齐，以及智慧之眼室内教室木质讲台（`+0.24m`）可行走面。

### v16.0 视觉外科手术精修亮点
- **10:12 三分之四侧顺光重构 + 修复 `CubeCamera` 抢占阴影更新 Bug（[src/environment.js](src/environment.js)、[index.html](index.html)）**：
  - 将默认时刻由逆光导致图书馆广场全片发灰的 `16:00` 调整为 `10:12`（`10.2`），让阳光以 `(+0.74, +0.52, +0.43)` 黄金三分之四侧顺角同时照亮正校门、校训墙、前湖图书馆、智慧之眼与综合体育馆，拉出长而锐利的真实立柱、人物与长椅斜影（近景 68% / 远景 32% 分光）；
  - 修复 `captureLocalEnv()` 内部 6 面渲染误吞 `renderer.shadowMap.needsUpdate` 导致动态阴影冻结错位的底层 Bug，保证先完成太阳阴影定位并在 `cubeCam.update()` 前后完整保留阴影刷新标记；
- **单反摄影真树叶 PBR 图集升级（[tools/bake-v16-leaf-atlas.mjs](tools/bake-v16-leaf-atlas.mjs)、[src/textures.js](src/textures.js)、[src/foliage.js](src/foliage.js)）**：
  - 提取 Poly Haven 实拍单反树叶（`island_tree_02`）真实叶脉漫反射与法线像素，合成为 512×512 RGBA 香樟/金秋银杏枝叶簇图集（`camphor_cluster_diff.webp`、`camphor_cluster_norm.webp`、`ginkgo_cluster_diff.webp`）并接入 `normalMap`，彻底告别手绘水彩泛白假树冠；
- **人物去二次元塑料化与广场小品精修（[src/characters.js](src/characters.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：
  - 将 `character_f.glb` 的违和霓虹紫二次元发色统一替换为自然深黑/深栗真实学生发色（`#231c18` / `#181514`），为主角与全部师生卫衣/牛仔裤叠加程序化棉布斜纹微法线贴图（`getFabricNormalTex()`，哑光 `roughness: 0.92`）与哑光鞋面；
  - 移除广场上几乎看不见的细线框 `campus_table` 违和小品，并为石砌花箱三倍填满饱满真 3D 灌木与蕨类；
- **柔边丁达尔光晕、多色块花岗岩广场砖与镜面玻璃幕墙（[src/landmarks.js](src/landmarks.js)、[src/photoRealShader.js](src/photoRealShader.js)）**：
  - 用四边径向高斯渐隐柔光贴图替换图书馆柱廊 3 块硬边矩形丁达尔光片贴纸；强化图书馆 Low-E 幕墙蓝天镜面反射（`roughness: 0.14`、`metalness: 0.82`、`envMapIntensity: 2.45`）；
  - 在 `applyGroundMacroShader` 中新增按砖块哈希的天然花岗岩色差变化与清晰凹缝，打破大面积广场石材死板平铺感。

### v15.0 纯步行写实校园深度重构亮点
- **彻底剥离驾驶系统（[src/main.js](src/main.js)、[index.html](index.html)）**：移除法拉利超跑、巡航车流、车速表与驾驶键位，手机/电脑端全面聚焦纯粹步行探索与近景写实画质；
- **彻底根治“人物穿墙”（[src/physics.js](src/physics.js)、[src/landmarks.js](src/landmarks.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：
  - 修复 Rapier3D 从未调用 `world.step()` 导致 BVH 空间碰撞树未生效的致命 Bug，新增 `syncWorld()`、水平移动子步防穿薄墙检测与 2D OBB 强制推离兜底，并将自动上台阶高度降至真实台阶 `0.28m`；
  - 补齐正校门后接待楼、校训墙 9 段逐段弧面、前湖图书馆纠偏裙楼 + 4 根柱廊大柱 + 水池围栏、润溪湖八角亭 8 柱与栈道栏杆、校园长椅/桌椅/石花箱/导视牌/宣传栏/树干碰撞盒，以及路人防穿人软碰撞；浏览器实测连续狂奔冲撞校训墙与图书馆十余秒 100% 挡停零穿透；
- **真实 6 态生物力学走/跑/跳/落地缓冲 + 分材质脚步音效（[tools/bake-v8-avatars.mjs](tools/bake-v8-avatars.mjs)、[src/characters.js](src/characters.js)、[src/player.js](src/player.js)、[src/audio.js](src/audio.js)）**：
  - 为男女双角色重新烘焙 `Idle / Walk / Run / JumpStart / JumpAir / Fall / Land / Sit` 共 8 套动作；步行 `2.15 m/s` 与慢跑 `5.3 m/s` 步频严格匹配地速不滑冰，跳跃高度回调至真实人体 `0.63m`（带 65ms 屈膝蓄力起跳、腾空收腿摆臂、250ms 落地屈膝缓冲与镜头微沉）；
  - 音效升级为区分花岗岩/草坪/润溪湖木栈道的真实脚步声与起跳/落地冲击声；校园新增坐在长椅上看书、站在校训墙前观景的生动师生；
- **拔除全部方块假小品，换装 Poly Haven 真 3D 摄影扫描资产（[tools/fetch-v15-scanned-props.mjs](tools/fetch-v15-scanned-props.mjs)、[src/propLibrary.js](src/propLibrary.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：
  - 彻底删除方块小电驴、长方体假绿篱和假圆柱井盖，换装真 3D 扫描灌木（`shrub_wide.glb`、`shrub_tall.glb`）、蕨类（`fern.glb`）、广场户外休闲桌椅（`campus_table.glb`）、石砌花箱（`planter_stone.glb`）、铸铁井盖（`manhole.glb`）与消防栓（`fire_hydrant.glb`）；
- **步行专属近景电影光影与建筑细雕（[src/config.js](src/config.js)、[src/environment.js](src/environment.js)、[src/landmarks.js](src/landmarks.js)、[src/water.js](src/water.js)）**：
  - 默认档近景阴影升级至 **`2048px / 24m`（2.3cm 超锐利阴影）** + 168m 远景大阴影；新增按需捕获的 128px 本地 3D **`CubeCamera` 实时环境反射探针**（平时 0ms/帧，让玻璃与湿石反射眼前真实建筑与树影）；图书馆柱廊重雕阶梯花岗岩柱础、石鼓分缝、柱头、暗色吊顶暖光筒灯、黄金丁达尔光束、盲道砖与线性排水沟；雨天水池新增动态同心雨滴涟漪。

### v14.0 方案 A 全栈电影写实大升级亮点
- **全球化瑞利/米氏散射高度雾 + 默认档零额外 Pass 电影级冷暖调色 + 160m 双级远景大阴影（[src/photoRealShader.js](src/photoRealShader.js)、[src/environment.js](src/environment.js)、[src/main.js](src/main.js)）**：
  - 通过 `installPhotorealAtmosphereShader()` 替换 Three.js 全局雾效与输出段：面向太阳叠加暖金米氏前向散射、背向太阳呈现冷蓝瑞利空气透视并叠加江南低海拔水汽高度薄雾；在 `colorspace_fragment` 中零额外渲染 Pass 直接向默认「均衡档」下放电影级微 S 曲线与冷钴阴影/暖金高光分离调色；
  - 新增 `this.macroSun` 第二级 336m×336m 远景大阴影（与近景 38m 锐利阴影按 58%/42% 精准分光，保持 100% 一致总曝光，24m 网格按需更新平时 0ms/帧），全校中远景建筑与大树同步拉出真实长影；
  - 新增平滑光学人眼自动曝光适应（Auto-Exposure）与柔和第三人称走路镜身微呼吸。
- **5 大核心水景真·实时平面建筑倒影（[src/water.js](src/water.js)、[src/landmarks.js](src/landmarks.js)）**：
  - 新增距离自动休眠（>140m 零开销）、防递归且隔帧节流的 `createWaterReflector` 实时水波镜像着色器，覆盖**前湖图书馆世纪广场镜面水池、和平女神像倒影圆池、正气广场中华正气龙喷泉池、主教学楼（智慧之眼）双倒影池**，以及边缘径向柔化无缝融入湖面的**润溪湖八角亭/拱桥核心水区**，实时映出白色 21 层图书馆大楼、飞檐亭与白云水波倒影。
- **3 层深度植物枝叶 + 金秋银杏 + 淘汰全校圆锥假树（[src/foliage.js](src/foliage.js)、[src/landmarks.js](src/landmarks.js)）**：
  - 彻底删除校训墙后几何 `ConeGeometry` 圆锥柏树，重构为 4 面交叉有机蓬松针叶簇的写实龙柏（`makeCypressSprayTexture`）；香樟升级 3 层深浅枝叶与分叉细枝；新增南大标志性**金秋银杏（`ginkgo`）**点缀图书馆、校训墙、正校门与智慧之眼。
- **校园中景烟火气 + 24 位分级 LOD 结伴师生 & 18 只湖面飞翔白鹭（[src/worldBuilder.js](src/worldBuilder.js)、[src/characters.js](src/characters.js)、[src/campusLife.js](src/campusLife.js)、[src/player.js](src/player.js)）**：
  - 为 445 栋楼屋顶补齐偏置电梯间/空调冷水机组/圆柱水箱轮廓；铺设连续石砌修剪绿篱带、6 座南大蓝底白字中英双语校园导视牌、2 座红顶校园宣传栏、3 座弧形顶电动车充电停车棚与成排停放电动车、75 处道路铸铁井盖与 18 条黑黄减速带；
  - 扩展至 24 位男女结伴校园学生（超 55m 降频、超 125m 自动隐藏保流畅）与 18 只润溪湖/图书馆/正校门上空翱翔白鹭；同步在 [src/textures.js](src/textures.js) 加入最大 8 并发限流与 3 次自动重试防断机制。

### v13.0 建筑烘焙光影 + 校训地标 + 360° 城市天际线升级亮点
- **零噪声解析式建筑烘焙级 GI/AO 着色器 + 445 栋楼接地软阴影裙边（[src/photoRealShader.js](src/photoRealShader.js)、[src/worldBuilder.js](src/worldBuilder.js)、[src/landmarks.js](src/landmarks.js)）**：
  - 新增 `applyArchitecturalGIShader`，纯解析计算建筑底部接地 AO、挑檐/廊顶底面深邃暗影（`underDarken`）、天光半球上下渐变反弹与掠角菲涅尔高光，覆盖全校 445 栋楼立面/白色建筑线条、前湖图书馆与主教学楼（智慧之眼）；
  - 单 Draw Call `InstancedMesh` 为全校 445 栋楼脚铺设柔和接地 AO 软阴影裙边，彻底消除“建筑浮在草坪上”的塑料积木感；
- **新增实景地标「校训文化墙（格物致新 · 厚德泽人）」（[src/landmarks.js](src/landmarks.js)、[src/config.js](src/config.js)、[src/terrain.js](src/terrain.js)）**：
  - 严格对照实拍 [ref/wiki_2.jpg](ref/wiki_2.jpg) 在世纪广场中轴 `(48, -296)` 重建 9 段优雅坡顶暖红砂岩弧墙、居中 3D 鎏金圆形南昌大学 `1921` 校徽浮雕、严格贴合弧面曲率的 8 字金色书法（「格 物 致 新」/「厚 德 泽 人」）、三层深灰花岗岩大台阶、放射暗石镶边硬化广场、整齐墨绿柏树背景墙与夜间暖金洗墙射灯，并接入导览一键传送；
- **单 Draw Call 360° 红谷滩 CBD 城市天际线 & 梅岭远山 + 街头微生态精修（[src/environment.js](src/environment.js)、[src/worldBuilder.js](src/worldBuilder.js)、[src/foliage.js](src/foliage.js)）**：
  - 新增跟随玩家视角的 360° 环景天际线（`r = 880m`，全档位无裁切），东向/东北向矗立红谷滩摩天楼群与 303 米**绿地双子塔**（夜晚自动点亮暖黄/冷白万家灯火与红色航空障碍灯），西向层叠朦胧**梅岭山脉**，彻底消除校园边缘“空荡白板感”；
  - 核心广场路缘新增 1 Draw Call 金褐香樟落叶，优化香樟树冠粗糙度消除暗面发灰反光，并实测验收综合体育馆湿润花岗岩广场零穿草。

### v12.0 前湖实景精准纠偏核心整改（逐条对照实拍体检清单完成）
- **消灭全校所有天蓝假塑料门（[src/landmarks.js](src/landmarks.js)）**：重写 `addEntryPortal` 为深凹暗影玻璃自动双开门厅（深青铜铝框、内凹门厅背影、不锈钢推拉门把手、花岗岩踏步与檐下暖光灯带）；
- **正校门 & 图书馆还原实拍纯白极简风（[src/landmarks.js](src/landmarks.js)）**：
  - 正校门对照 [ref/wiki_0.jpg](ref/wiki_0.jpg) 调回纯净冷白大板石材，拆除侧洞不存在的暗玻璃岗亭与横向腰线，门后纯白接待楼配标志性红底欢迎横幅；
  - 图书馆对照 [ref/ncu_library.jpg](ref/ncu_library.jpg) 拆除暗灰竖条写字楼裙楼，重做为**通体雪白极简水平挑板阅览宽廊 + 21 层不对称白石/蓝玻主塔 + 顶部标志性白色镂空窗框**；
- **彻底重写 4 座最失真地标（[src/landmarks.js](src/landmarks.js)、[src/config.js](src/config.js)）**：
  - **主教学楼·智慧之眼**：严格对照 [ref/ncu_wisdom_eye.jpg](ref/ncu_wisdom_eye.jpg) 拆除悬空红招牌、蓝假门与墙面贴条，重做为临水双倒影槽 + 纯白开放框架柱廊 + 暖橘红穿插塔楼 + **真正镂空 3D 白色折跑室外楼梯与护栏** + 门廊贴面铭牌；
  - **白帆·综合体育馆**：重做 **22.8m 高大跨度银色抛物线飞弧桶壳屋顶 + 7 道深钢拱形桁架肋 + 蓝天镜面山花幕墙与 3D 银色竖向龙骨 + 大台阶 + 全覆盖湿润花岗岩广场**；
  - **学生食堂**：改回 3 层通透落地玻璃现代餐饮厅，雨棚下移至 `4.35m`、招牌升至 `8.5m` 彻底消除穿模，补齐硬化广场与台阶；
  - **学生宿舍区（修贤园）**：补齐南向 58 米宽正面硬化庭院广场与牌坊，正面展示 5 层 3D 外挑白色学生阳台、隔断与屋顶太阳能；
- **全校 445 栋楼回归前湖建筑语言 + 细节消疵（[src/worldBuilder.js](src/worldBuilder.js)、[src/terrain.js](src/terrain.js)、[src/environment.js](src/environment.js)）**：拆除违和红尖顶坡屋顶改为前湖真实明快米白水平平顶现代楼群；补齐全部地标草皮排除区与走台防陷脚高度（根除和平广场草穿脚、正气广场与跑道陷鞋、白天路灯白色光晕）；白帆体育场加粗深钢拱肋与斜拉钢索；润溪湖出生视角直望八角亭与木栈道。

### 本轮 v11.0 实拍建筑立面 + 帧率翻倍重构亮点
- **淘汰全部 Canvas2D `fillRect` 假窗户，换装 5 套 AmbientCG 实拍建筑立面 PBR（[tools/fetch-v11-real-facades.mjs](tools/fetch-v11-real-facades.mjs)、[src/textures.js](src/textures.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：拉取 `Facade018A`（红砖宿舍）、`Facade019A`（灰石材教学楼）、`Facade021B`（米白石柱+室内深度玻璃幕墙）、`Facade022B`（暖石实验/食堂）、`Facade023A`（深蓝低反全玻璃幕墙）共 25 张 `.webp` PBR 贴图（总计仅 874 KB），覆盖全校 445 栋建筑与图书馆/主教学楼/接待楼/体育馆/食堂/宿舍区；同步为宿舍和传统教学楼增加 8 面轻量**江南陶瓦坡屋顶**并删除遮挡真立面的冗余浮板；
- **正校门 & 接待楼真实化细雕（[src/landmarks.js](src/landmarks.js)）**：提亮正校门暖米白石材、新增两侧实拍玻璃**门卫岗亭**、红白**智能车行道闸**、水平石材腰线、朱红校训竖幅与接待楼青铜遮阳百叶+LED 欢迎屏；提升天光与东向补光，解决背光白石发灰问题并提亮水镜倒影池；
- **系统级帧率翻倍工程（[tools/optimize-v11-ferrari.mjs](tools/optimize-v11-ferrari.mjs)、[src/main.js](src/main.js)、[src/config.js](src/config.js)、[src/environment.js](src/environment.js)、[src/photoRealShader.js](src/photoRealShader.js)、[src/vehicles.js](src/vehicles.js)）**：
  - 按纯空间焊接 + 38° 折痕角重算法线将 `sports_car.glb` 从 **242,106 面 / 846 KB 压缩至 51,412 面 / 294.6 KB**（-79% 三角面且轮毂/漆面顺滑），且跑车仅主车身投射阴影；
  - 默认「均衡流畅」档切回**原生硬件 MSAA 直出**，4x MSAA 浮点 `EffectComposer` + `UnrealBloomPass` 仅在「高画质」档按需懒加载；
  - 取消静止 1.5s 周期重刷阴影卡顿，阴影改为 `1536px / 38m` 与 `dpr: 1.0`，并将雨后水洼着色器从 10 次噪声压至 3 次共享采样（片段耗时降 3 倍）；同步收紧小品/建筑分块剔除视距。

### 本轮 v10.0 全校电影级写实画质大升级亮点
- **WebGL2 4x MSAA 硬件抗锯齿 + 高阈值 HDR 高光泛光 + 电影级冷暖分离调色（[src/main.js](src/main.js)）**：桌面端均衡/高画质启用 `HalfFloatType` + 4x 采样 MSAA `EffectComposer`，高阈值 `UnrealBloomPass`（`threshold: 1.08`）仅捕捉太阳水洼镜面耀斑、法拉利车漆高光、镀铬排气与夜景灯光；`OutputPass`（AgX 色调映射）后接单 Pass 电影级调色 `FilmicGradePass`（暖金高光/冷钴阴影分离调色、轻微 S 曲线微对比、自然鲜艳度、10% 35mm 镜头柔和暗角与防色带抖动），省电档位自动旁路保续航；
- **全校核心地标雨后湿润石材反射 + 落日余晖/蓝调暮色一键预设（[src/landmarks.js](src/landmarks.js)、[src/environment.js](src/environment.js)、[index.html](index.html)）**：将 `applyGroundMacroShader` 雨后湿润石材与水洼蓝天倒影从正校门扩展到**前湖图书馆世纪广场、和平女神广场、正气广场下沉圆场、主教学楼广场与润溪湖白石拱桥**，并新增 **🌆 落日余晖（17:45，直连实拍 `sunset.hdr` 火烧云倒影）** 与 **🌌 蓝调暮色（18:36）** 快捷光影按钮；
- **主门内庭广场、汉白玉升旗台、3D 褶皱五星红旗与深影接待楼全面重制（[src/landmarks.js](src/landmarks.js)、[src/textures.js](src/textures.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：
  - 给五星红旗加入双谐波布料波浪 + 逐帧 `computeVertexNormals()`（并严格钳制 `u ∈ [0,1]` 杜绝浮点负值 `NaN`），呈现真实明暗褶皱与丝绸光泽；
  - 拆除原门后僵硬黑框花坛与零星杂草，铺设连贯湿润石材内庭广场、三层圆形汉白玉升旗台（鎏金底座+暖光地埋灯）与红金花带+饱满球形绿植花坛；
  - 重建后方现代接待楼：压深视差玻璃白天反光对比（`dayInterior: 0.34`）、增加深影廊顶吊顶、暖白檐下 LED 灯带、青铜竖向幕墙龙骨与花岗岩台阶花箱；
- **全校深邃江南草皮层次 + 香樟树皮深凹凸、树冠透光 SSS 与接地树影（[src/terrain.js](src/terrain.js)、[src/foliage.js](src/foliage.js)）**：降低草皮荧光绿、叠加密集微斑驳与湿润泥土过渡；深化香樟树皮法线凹凸、增加树冠内部垂直 AO 与逆光金绿次表面透光（SSS），并为 170 棵核心前景乔木补齐单 Draw Call 地面柔和树荫接触阴影。

### v9.1 敞篷实坐司机与方向盘联动
- 烘焙矢量对齐坐姿 `Drive` 骨骼动画（[tools/bake-v8-avatars.mjs](tools/bake-v8-avatars.mjs)），上下车实时将主角平滑挂入法拉利 458 敞篷驾驶舱，双手紧握随转向实时旋转的 3D 方向盘（含红黑桶椅），巡航 AI 跑车同步配备男女实坐司机（[src/vehicles.js](src/vehicles.js)）。

### 本轮 v9.0 NaturalVision 写实重制亮点
- **GTA 5 NaturalVision 级雨后微湿水洼镜面反光（[src/photoRealShader.js](src/photoRealShader.js)）**：广场花岗岩与柏油大道注入世界空间雨后浅水洼着色器（水洼边缘多孔石材吸湿变深、水洼内法线展平镜面反射真实 HDRI 蓝天白云与金色夕阳，0 额外 Draw Call）；
- **100% 实拍白石材 PBR 正校门 + 微倒角立柱 + 实拍绿化层次（[src/landmarks.js](src/landmarks.js)、[src/textures.js](src/textures.js)、[tools/fetch-v9-naturalvision.mjs](tools/fetch-v9-naturalvision.mjs)）**：从 Poly Haven CC0 拉取实拍大板建筑石材 `concrete_tiles_02`（`gate_stone_{diff,norm,rough}.webp`）彻底替换 JS 绘制方格，主柱加六棱微倒角棱边、细化门后海枣树干并补齐弧翼外侧石砌灌木花坛与实拍常青乔木，天空加入 3D 加法黄金太阳光晕（[src/environment.js](src/environment.js)），润溪湖强化黄金碎波高光（[src/water.js](src/water.js)）；
- **自然并腿站姿 + 鞋底接触软阴影（[tools/bake-v8-avatars.mjs](tools/bake-v8-avatars.mjs)、[src/characters.js](src/characters.js)）**：收拢男女双角色 `Idle` 腿部骨骼至自然与髋同宽（`±0.13m`）并加鞋底接触 AO 软阴影；
- **GTA 漂移青烟、双轨橡胶胎印、夜间照地车灯与巡航超跑车流（[src/vehicles.js](src/vehicles.js)、[src/audio.js](src/audio.js)、[src/ui.js](src/ui.js)）**：手刹漂移或高速过弯喷射轮胎白烟、路面留持久双轨橡胶胎印并触发响胎音效；夜晚模式车灯投射真实照地光束；校园主干道新增 2 台巡航黑/银法拉利车流；去掉开局遮屏弹窗改为 GTA 淡入区域横幅标题。

### 本轮 v8.0 写实质感大改造核心亮点
- **彻底重塑正校门与接待廊（[src/landmarks.js](src/landmarks.js)、[src/textures.js](src/textures.js)、[public/models/manifest.json](public/models/manifest.json)）**：停用表面鼓包的单图 AI `main_gate.glb`，重构纯白磨砂花岗岩正校门主柱与 323 米半圆弧形双翼（统一定制风化/雨痕石缝贴图、深色压顶挑檐、台阶式柱础、暗色凹缝与柱脚接地 AO 阴影、深凹框“南昌大学”鎏金牌匾），后方接待楼升级为深凹视差玻璃幕墙 + 前置立柱廊 + 挑出檐口现代建筑。
- **现代连帽卫衣男女双骨骼角色 + 自然直立动作（[tools/bake-v8-avatars.mjs](tools/bake-v8-avatars.mjs)、[src/characters.js](src/characters.js)）**：淘汰风衣礼帽与持枪半蹲动作，接入现代连帽卫衣男主 `public/props/character.glb`（1.22 万面 / 755 KB）与现代休闲女主 `public/props/character_f.glb`（1.41 万面 / 692 KB），以精确 T-pose ↔ A-pose 上臂向量对齐重定向 `Xbot.glb` 自然直立 `Idle / Walk / Run` 动作，全校 8 位路人改为男女混编独立换装。
- **世界空间去重复风化与接地 AO 着色器 + 2048px 紧致柔边阴影（[src/photoRealShader.js](src/photoRealShader.js)、[src/worldBuilder.js](src/worldBuilder.js)、[src/foliage.js](src/foliage.js)、[src/config.js](src/config.js)）**：给广场地砖与沥青主干道注入低开销世界空间多频噪声与动态光泽粗糙度（打破平铺网格感），给 445 栋建筑叠加底部接地 AO 污渍与立面风化，给全部花岗岩石球路桩抬平至广场顶面并加底部接触阴影；利用按需阴影死区免费将默认阴影升级至 `2048px / 44m` `PCFSoftShadowMap`（锐度 2.5 倍），加浓近景香樟树冠，并将红色法拉利 458 停靠在开局触手可及处（一进页面即可按 `F` 或点按钮秒开）。

### 本轮 v7.0 GTA 化重构核心亮点
- **4 台美术级可驾驶法拉利 458 敞篷超跑（[src/vehicles.js](src/vehicles.js)、`public/props/sports_car.glb` 845 KB）**：保留 100% 原厂 CAD 外饰曲面与法线（仅剥离 11.6 万面车内不可见网格），升级金属清漆材质（法拉利红/珍珠白/赛道蓝/耀日黄，分置正校门、世纪广场、正气广场、智慧之眼），支持 `F` 键上/下车、独立前轮转向、四轮滚动、四轮地形坡度自适应、转向侧倾与刹车俯仰、刹车红尾灯、`Space` 手刹漂移、防撞楼/防冲水碰撞、动态速度 FOV 追尾镜头与 [src/audio.js](src/audio.js) 实时 V8 引擎声浪及 `H` 键双音喇叭；清除原版方块假轿车。
- **写实骨骼动画 3D 主角 + 8 位换装校园路人（[src/characters.js](src/characters.js)、[src/player.js](src/player.js)、`public/props/character.glb` 525 KB）**：通过 [tools/optimize-v7-gta.mjs](tools/optimize-v7-gta.mjs) 将 Mixamo 65 根骨骼的 `Idle / Walk / Run` 动画重定向烘焙到写实成人比例 `readyplayer.me` 模型，默认采用 GTA 越肩第三人称镜头（自动防穿墙拉近），按 `V` 或右上角按钮可随时切换第一人称；8 位校园路人按上衣/裤子分离材质独立换色并在广场与湖畔漫步（超 115m 自动跳过骨骼更新省电）。
- **GTA 黄金午后光影 + 路面反光 + 矩形 GPS 雷达与车速表（[src/environment.js](src/environment.js)、[src/textures.js](src/textures.js)、[src/ui.js](src/ui.js)、[src/style.css](src/style.css)）**：默认切换为 16:00 黄金午后长影斜射光影，主干道新增轮胎压光高光粗糙度贴图；桌面端左下角采用经典 GTA 矩形 GPS 雷达（实时标出全部跑车橙色图标与玩家方向，移动端自动停靠左上角避免遮挡虚拟摇杆），驾车时右下角弹出数字车速表、挡位与 RPM 转速条；同时修复图书馆传送点落入浅水池问题。

### 本轮 v6.0 实景对照写实精修亮点
- **正校门 & 核心地标精雕（[src/landmarks.js](src/landmarks.js)）**：提亮校准 `main_gate.glb` 石材贴图消除 AI 暗块、换装带 5 颗金星与实时顶点风吹波浪的**五星红旗**、后方白色接待楼改为深蓝反光玻璃深窗；前湖图书馆 21 层塔楼与裙楼增加真实 **3D 深青铜铝型材竖向龙骨**与楼顶机房航标灯；
- **润溪湖八角亭与白石拱桥（[src/landmarks.js](src/landmarks.js)）**：屋顶换装 Poly Haven CC0 实拍 **深灰筒瓦 PBR（`roof_tiles`）** + 8 条上翘飞檐屋脊 + 传统红木**美人靠**围座；白石拱桥加实拍花岗岩铺装、拱券石边饰、汉白玉雕花栏板与莲花望柱头；
- **445 栋建筑立体化（[src/worldBuilder.js](src/worldBuilder.js) & [src/textures.js](src/textures.js)）**：每栋楼加实拍混凝土**楼脚散水底座**、宿舍楼加 **3D 挑出阳台栏板与空调外机**、教学/实验楼加**竖向建筑遮阳格栅与双柱门厅雨棚**，外立面贴图强化深凹窗影与非重复窗帘/风化细节；
- **道路、草坪、真枝叶树冠与校园生活化街景（[src/foliage.js](src/foliage.js)、[src/terrain.js](src/terrain.js)、[src/worldBuilder.js](src/worldBuilder.js)）**：树冠重绘为 512px 锯齿状透气真枝叶簇并加广场石砌**树池**；主干道加 3D 高出路面的实拍混凝土**人行道/路缘石与白色斑马线**；删掉假单车，改为 GPU 实例化**立体校园小电驴、路边停放轿车、花岗岩石球路桩，以及实拍扫描 CC0 3D 分类垃圾箱（`trash_can.glb`）与建筑花箱（`planter_box.glb`）**。

### 本轮 v5.3 流畅度深度优化要点
- **移除重型全屏后处理**：默认关闭耗能巨大的 `GTAOPass`（原每帧重画全场景第 2 遍法线深度+全屏光线步进）与白天 `EffectComposer` 离屏模糊，改为硬件原生 MSAA 直出 + `AgXToneMapping`，并移除 7 个常驻 HUD 浮层上的 `backdrop-filter: blur`；
- **重模型减面 + 4×4 地形分块 + 静态合批 + 距离剔除（[src/perfOptimizer.js](src/perfOptimizer.js)）**：`lake_rock.glb`（4.4万→1800面）、`street_lamp.glb`（4176→1256面）、`tree_tall.glb`（1.35万→5749面）、香樟树冠（192→28面）、地形 4×4 抽稀分块（可见面降 16 倍）；地标与校园生机静态网格按材质自动合批，Draw Call 从 **1,108 压降至 114–284**；新增 5Hz 分级距离剔除（草坪 145m、灌木长椅 210m、湖石 260m、路灯 300m、松树 420m、远林 660m）；
- **14 米阴影迟滞死区 + 第一人称丝滑手感**：阴影贴图改为按需刷新（移动 ≥14 米才重算一次，走路/转视角零阴影掉帧）；指针锁定模式下零延迟直驱并过滤 Chromium 鼠标跳变尖峰，WASD 加入平滑加减速惯性，小地图与 HUD DOM 写入节流至 15Hz 按需更新。

---

## 2. 已完成的 v5.2 全校写实升级亮点

### ① 3 座腾讯混元 3D V3.6 AI 地标真模型 + 2 座实景精修地标
通过 [tools/optimize-glb.mjs](tools/optimize-glb.mjs) 压缩校准写入 [public/models/manifest.json](public/models/manifest.json)：
1. **正校门主门楼（`public/models/main_gate.glb`，1.36 MB）**：由实拍图 [ref/wiki_0.jpg](ref/wiki_0.jpg) 生成，与 323 米双层镂空纯白弧翼无缝齐平拼接。
2. **世界和平女神像（`public/models/peace_goddess.glb`，1.72 MB）**：由 [ref/ncu_peace_goddess.jpg](ref/ncu_peace_goddess.jpg) 生成，镜面雕像 + 暗红花岗岩碑座居中矗立在和平广场倒影池内。
3. **中华正气龙（`public/models/zhengqi_dragon.glb`，1.87 MB）**：由 [ref/ncu_zhengqi_dragon.jpg](ref/ncu_zhengqi_dragon.jpg) 生成，双金龙 + 《正气歌》暗铜碑座居中矗立在正气广场喷泉池内。
4. **前湖校区图书馆 & 主教学楼（智慧之眼）**：严格对照 [ref/ncu_library.jpg](ref/ncu_library.jpg) 与 [ref/ncu_wisdom_eye.jpg](ref/ncu_wisdom_eye.jpg) 精雕，采用实拍石材 PBR + 3D 室内视差深蓝幕墙，双层飞檐润溪湖观景亭与平滑拱形白石桥全面重塑。

### ② 12 套 Poly Haven CC0 摄影扫描真 3D 资产全校 GPU 实例化
通过 [tools/fetch-cc0-props.mjs](tools/fetch-cc0-props.mjs) 与 [tools/optimize-heavy-props.mjs](tools/optimize-heavy-props.mjs) 批量抓取、去冗余节点、连通分量松针抽稀并压缩为 WebP+Meshopt `.glb`，由 [src/propLibrary.js](src/propLibrary.js) 自动完成 Int16 反量化与精确米制对齐：
- **室外自然与街具**：常青松杉 `tree_tall.glb`（983 KB）、单株灌木 `shrub.glb`（210 KB）、湖畔苔石 `lake_rock.glb`（727 KB）、5.8 米立柱经典路灯 `street_lamp.glb`（245 KB，灯泡居中对齐灯罩）、广场钢木长椅 `plaza_bench.glb`（818 KB）、湖畔木栈道/公交站木长椅 `park_bench.glb`（323 KB）。
- **五大可进室内真实家具**：陶瓷绿植盆栽 `potted_plant.glb`（457 KB）、实木长阅览/餐桌 `library_table.glb`（453 KB）、校园单人课桌 `school_desk.glb`（158 KB）、校园座椅 `school_chair.glb`（243 KB）、金属摇臂台灯 `desk_lamp.glb`（453 KB）、精装百科图书组 `books_set.glb`（613 KB）。

### ③ 全校 445 栋建筑 3D 浮雕化 + 润溪湖与校巴精修
- **445 栋全校建筑（[src/worldBuilder.js](src/worldBuilder.js) & [src/textures.js](src/textures.js)）**：统一升级为深蓝反光 Low-E 玻璃贴图 + 真实外挑 3D 层间腰线、建筑四角立柱壁柱、一层大门入口雨棚与高强度凹凸/环境反射。
- **润溪湖景观（[src/landmarks.js](src/landmarks.js)）**：双层深青瓦江南飞檐八角观景亭（双面法线外向渲染）+ 连续弧形白石拱桥与石雕扶手（与木栈道西端齐平零穿模）+ 紧贴木栈道顶面的实拍 3D 木长椅 + 沿岸苔石。
- **校园小白车（[src/campusLife.js](src/campusLife.js)）**：升级为倒角挤出流线车身、倾角全景前挡风、方向盘仪表台、靠背扶手座椅、圆环轮胎与合金轮毂。

---

## 3. 常用命令（Windows PowerShell 5.1，勿用 `&&`）

```powershell
cd C:\Users\ZDCHEN\.gemini\antigravity\scratch\ncu-qianhu
node tools/optimize-glb.mjs <原模.glb> public/models/<目标.glb> 48000 2048  # 压缩新 AI 地标模型
node tools/fetch-cc0-props.mjs                                              # 抓取/更新 CC0 3D 道具库
npm run build                                                               # 打包生产版本到 dist/
npx vite preview --port 4173 --host                                         # 本机 + 局域网手机实机预览
```

## v36.0 校训文化墙重构
- 烘焙脚本 tools/bake-v36-motto.mjs -> public/pbr/v36/ + v31/motto_*（青花瓷樟树校徽、行楷贴金八字、红花岗岩、绿篱、红花、浅米石矮墙）。
- src/landmarks.js 校训墙：54.5m 山峦折线红花岗岩长墙 + 校徽 + 四层椭圆花坛 + 汀步草坪 + 前侧双车道与 T 型路灯 + 背山柏树/树林。
- 预设 ?cam=motto_wall / motto_close。Nano Banana 当时 503，贴图由已有 Nano Banana 底图本地合成；容量恢复后可用 AI 图替换。
