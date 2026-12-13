# 开发与多 Agent 协作说明（DEVELOPMENT.md）

本文档面向所有后续接手本项目的开发者与 AI Agent（包括桌面端、云端以及手机端聊天框触发的编码 Agent），完整说明项目结构、设计约束、避坑清单，以及双端交接与授权上线流程。

---

## 1. 项目基础信息

| 项目项 | 值 |
| :--- | :--- |
| **项目名称** | 南昌大学 · 前湖校区 3D 校园漫游（`ncu-qianhu`） |
| **GitHub 仓库** | `https://github.com/CZD-123-hub/ncu-qianhu`（默认分支 `main`） |
| **线上永久公网地址** | **`https://ncu-qianhu.pages.dev/`** |
| **部署平台** | Cloudflare Pages（Project: `ncu-qianhu`，Account ID: `a741f0ec4d2dd12f174703f84974c57c`） |
| **核心技术栈** | Vite 8 + Three.js 0.187 + 空间哈希碰撞检测 + WebGL2 PBR/GLSL |
| **产品定位** | 手机/电脑浏览器点开即玩的纯步行写实 3D 校园漫游（零安装、零登录、单文件 `< 25 MB`） |

> **核心定位提醒**：项目已明确聚焦**纯步行写实校园漫游**，不再需要 GTA 跑车驾驶玩法（`src/vehicles.js` 仅作历史保留，未启用）。所有优化应围绕建筑实景相似度、光影材质、人物动作、防穿模/防陷地与移动端流畅度展开。

---

## 2. 目录结构总览

```text
ncu-qianhu/
├── AGENTS.md                       # AI Agent 通用强制规范（Codex/Antigravity/Copilot/Cursor 自动读取）
├── CLAUDE.md                       # Claude Code / 移动端 Claude 入口指引
├── DEVELOPMENT.md                  # 本开发与部署手册
├── HANDOFF.md                      # 历代版本演进记录与最新部署版本
├── MODEL_GUIDE.md                  # 自定义 .glb 地标模型替换指南
├── .github/workflows/
│   └── deploy-pages.yml            # 推送可触发生产或分支预览部署
├── index.html                      # 页面入口、HUD UI、天气/时刻/导览抽屉
├── package.json                    # 脚本与依赖（Node >= 20）
├── vite.config.js                  # Vite 打包配置（拆包 three / rapier）
├── src/
│   ├── main.js                     # 主入口、场景装配顺序、渲染循环与自动曝光
│   ├── config.js                   # 画质档位（low/medium/high）与 12 个地标坐标/出生点
│   ├── terrain.js                  # DEM 高程地形 + 可行走台面/圆台/抛物线拱桥注册表
│   ├── physics.js                  # 空间哈希角色碰撞、OBB 防穿墙兜底、台阶贴地吸附
│   ├── player.js                   # 第一/第三人称相机、6 态走/跑/跳/落地缓冲与脚步材质识别
│   ├── landmarks.js                # 全校核心地标建模、台阶可行走面与碰撞体
│   ├── worldBuilder.js             # 445 栋卫星描边建筑、道路、桥梁、路灯与 CC0 3D 街具
│   ├── environment.js              # 10:12 侧顺光双级阴影、HDRI、CubeCamera 本地反射、360° 城市天际线
│   ├── photoRealShader.js          # 瑞利/米氏散射高度雾、零 Pass 电影调色、花岗岩水洼与建筑 GI/AO
│   ├── foliage.js                  # 单反真树叶 PBR 香樟/银杏树冠与龙柏
│   ├── textures.js                 # PBR 贴图加载（最大 8 并发限流 + 3 次重试兜底）
│   ├── water.js                    # 距离自动休眠、隔帧节流的实时平面水面倒影 + 雨滴涟漪
│   ├── characters.js               # 男女双骨骼角色、棉布法线、24 位分级 LOD 步行/就座师生
│   ├── campusLife.js               # 校园小白车、白鹭、公交站等动态校园生机
│   ├── interiors.js                # 5 处可进入室内空间（图书馆/教室/食堂/体育馆/宿舍）
│   ├── modelLoader.js              # 自定义 .glb 地标热替换槽位管理
│   ├── propLibrary.js              # CC0 摄影扫描 3D 道具 GPU 实例化库
│   ├── perfOptimizer.js            # 静态按材质合批与 5Hz 分级距离剔除
│   ├── audio.js                    # Web Audio 分材质脚步声、起跳落地与环境音
│   ├── ui.js                       # 小地图、地标导览、天气/时间与拍照模式交互
│   └── style.css                   # PC/移动端响应式 HUD 样式
├── public/
│   ├── _headers                    # Cloudflare Pages 缓存响应头
│   ├── draco/                      # Draco 解码器 WASM
│   ├── models/                     # 地标 .glb 模型与 manifest.json
│   ├── pbr/                        # HDRI 天空球、建筑立面与地表/树叶 WebP PBR 贴图
│   ├── props/                      # 人物骨骼与 CC0 3D 街具/室内家具 .glb
│   └── world/                      # 地形高程 height.bin/json、world.json 与卫星正射图
├── data/                           # 原始 OSM/卫星建筑轮廓、路网与水系 JSON
├── ref/                            # 南昌大学前湖校区实拍参考图（wiki_0~2.jpg、ncu_*.jpg 等）
└── tools/                          # 地图生成、模型压缩、树叶图集烘焙与 Cloudflare 上传脚本
```

---

### v47 地图与人物

- src/atlas.js 的地图点选、缩放和文字都用同一投影。手机和桌面可用 `?previewSplash=1` 单独检查加载页，此模式会停在预览进度。
- src/seating.js 在台面建好后集中生成长椅、碰撞和座位。椅子局部 -Z 是靠背，角色局部 -Z 是正面，须通过 seatPose 获取朝向。共享同一张椅子的角色使用不同横向偏移。
- src/campusTransport.js 的双轮车面向局部 -Z，观光车面向局部 +Z。角色根节点面向自身 -Z。调整车身、座椅或车轮时一起检查车把、方向盘、脚踏和地板的骨骼目标。用 `?shuttle=1&view=first` 查看车内体验。
- src/motion.js 用 advance 推进动作，再叠加手脚姿态。替换角色模型时需复测男女骨架、朝向、座高和手持物。用 `?cam=bench_study&view=first` 查看世纪广场，构建后运行 `node tools/verify-route.mjs`。

## 3. 本地开发与验证流程

需要 **Node.js 20+**。

```bash
# 1. 安装依赖
npm ci

# 2. 启动本地热更新开发服务器
npm run dev

# 3. 生产打包（每次提交前必须通过）
npm run build

# 4. 本地预览生产包（排查实际线上行为）
npx vite preview --port 4173 --host
```

> 如修改了 `data/` 中的建筑或路网原始数据，需运行 `npm run gen` 重新生成 `public/world/world.json`。

---

## 4. 同步与上线

执行 [AGENTS.md](AGENTS.md) 的双端协作规则。先检查远程未合并分支和 [HANDOFF.md](HANDOFF.md)，每轮独立开发，结束时更新交接。两端完成网站修改并验收通过后直接上线，无需再次确认。用户仅要求保存进度时只推送开发分支。未授权预览时在交接提交加入 `[skip ci]` 并在本地验证。

## 5. 授权发布时的操作

1. 按协作规范通过发布前验收，再合入 main。GitHub Actions 使用仓库 Secrets 中的 `CLOUDFLARE_API_TOKEN` 和对应账户配置。凭据缺失时可能仅构建成功，须核对实际部署步骤。
2. 用 `gh run list --branch main` 核对提交和工作流，再用 `gh run watch <运行编号>` 查看结果。核对正式首页状态码和实际入口文件，记录部署 ID、构建产物和验收结果。
3. 默认使用 [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)。若需授权的应急发布，Wrangler 或 Cloudflare MCP 可配合 `tools/cf-upload-assets.mjs` 使用。项目名 `ncu-qianhu`，账户 ID `a741f0ec4d2dd12f174703f84974c57c`，保留 `public/_headers`。上传令牌只在运行时提供。未经授权不得绕过发布流程。

## 6. 核心避坑与回归防线清单

1. **防止人物陷地 / 浮空**：
   - 新增任何抬高广场、门前台阶、亭台或拱桥，都必须同步调用 `terrain.addFlatDeck(cx, cz, hw, hd, y, rotY)`、`terrain.addCircleDeck(cx, cz, rMax, y, rMin)` 或 `terrain.addBridgeDeck(x1, z1, x2, z2, halfW, y, archHeight)`；
   - 在 `src/landmarks.js` 内请优先使用已封装好的 `addLocalDeck()`、`addLocalBoxCollider()` 和 `addPoolRimBarrier()`，避免旋转地标（`main_gate` 朝向 `0`、`library` / `canteen` 旋转 `Math.PI / 2`）手工算错世界坐标；
   - 室内抬高台面（如教室讲台）需调用 `physics.addInteriorDeck(cx, cz, hw, hd, y)`。
2. **防止人物穿墙**：
   - 新增室外或室内碰撞盒调用 `physics.addBox(...)` 后，确保会触发 `physics.syncWorld()`（`movePlayer` 在 `_dirty` 为真时会自动重建空间哈希网格）。
   - 勿盲目调高跨步阈值，否则人物会翻墙/翻花坛/翻栏杆。
3. **GLSL 与阴影坑**：
   - `src/photoRealShader.js` 中修改 `fog_fragment` 时，严禁写 `defined(NUM_DIR_LIGHTS)`（Three.js 预编译会替换成 `defined(3)` 报错），必须写 `#if ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) ) && NUM_DIR_LIGHTS > 0`。
   - `src/environment.js` 的 `captureLocalEnv()` 必须在太阳阴影位置更新之后运行，并在 `cubeCam.update()` 前后保存/恢复 `renderer.shadowMap.needsUpdate`，否则主相机阴影会丢失。
4. **核心地标坐标系参考（米，+X 东，+Z 南）**：
   - 正校门 `main_gate`: `(191, -20)`, `rotY = 0`。v46 广场原点与门洞分开，门洞 `(191,-102)`，岗亭横轴 `z=-176`，用 entranceProfile.js 的 gateWorld 转换局部坐标。门内回归机位 `gate_entry`、`gate_guard`。
   - 中心广场 `peace_plaza`: `(190, -266)`
   - 校训文化墙 `motto_wall`: `(190, -342)`
   - 前湖校区图书馆 `library`: `(-133, -264)`, `rotY = Math.PI / 2`
   - 正气广场 `zhengqi_plaza`: `(481.5, -539.5)`（半径 92m 下沉 5.5m）
   - 智慧之眼 `wisdom_eye`: `(300, -990)`
   - 润溪湖亭与拱桥 `runxi_lake`: `(385, -1218)`
   - 白帆体育场 `stadium`: `(1038, -831)`
   - 综合体育馆 `gym_arena`: `(998, -544)`
   - 学生食堂 `canteen`: `(-487, -250)`, `rotY = Math.PI / 2`
   - 学生宿舍区修贤园 `dorm_zone`: `(-524, -170)`
