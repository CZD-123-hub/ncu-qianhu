# 一期地标资产复建

使用 Blender 4.2、Node 和项目锁定依赖。在项目根目录依次执行，脚本会更新对应模型。

```powershell
blender -b --python-exit-code 1 -P tools/blender/build_library.py
blender -b --python-exit-code 1 -P tools/blender/build_core.py
node tools/blender/pack-library.mjs
node tools/blender/pack-core.mjs
blender -b --python-exit-code 1 -P tools/blender/build_teaching_courts.py
node tools/blender/pack-library.mjs teaching_1 teaching_1.lod teaching_2 teaching.lod teaching-north teaching-north.lod
node tools/verify-v301.mjs
node tools/verify-v258.mjs
node tools/verify-v268.mjs
npm run build
```

- [参考依据](../../CAMPUS_REFERENCE.md)记录实拍和估算范围。编辑器工程保存在本机 tools/blender/.raw/，两端以脚本为可复建源。改动工程须同步回生成器。不要上传私人参考素材。
- 局部单位为米，Three.js 的 (x,y,z) 通过 lib_arch 映射为 Blender 的 (x,-z,y)。core_palette 统一线性颜色、粗糙度和金属度。保持模型原点，不进行二次归一化。
- [位置表](../../src/corePlan.js)与 world.json 共用轮廓。core-plan.mjs 输出桥面和墙顶数据。Room 使用已有 8×8 昼夜房间图集，低档和精细档保持同一窗号。
- 编辑 coreBlocks 后同步修改 public/models/manifest.json。低画质或省流模式使用 .lod.glb。常规档靠近 175 米开始请求，115 米内显示精细，超过 145 米切回。附加构件另按地标距离加载，缺失时保留原场景。
- 碰撞由 coreModels 和已有地标体系负责，随版本检查门洞、道路和桥面。新增建筑无可进入标记。单文件小于 25 MB。浏览器复查可设置 QA_VIEWS 为 exchange_west,exchange_hall,information,teaching_north 并运行 node tools/ci-screenshots.mjs。

## 二期草地复建

在仓库根目录运行 `blender -b --python-exit-code 1 -P tools/blender/build_meadow.py` 和 `node tools/blender/pack-library.mjs sedge clover straw turf tuft`。五种草簇共 19,444 字节，使用顶点色和 Meshopt。编辑器文件位于 tools/blender/.raw/meadow.blend，不随公开仓库分发。运行时按六米格分批采样，近中远档共用五个实例批次，风动和脚步压弯在顶点着色器完成。

## v279 单独复建正校门

在仓库根目录用 Blender 4.3.2 生成可编辑的 `.raw/portal.blend` 和带顶点遮蔽的网格。只压缩 portal，避免其他地标被重写。

```sh
blender -b -t 4 --python-exit-code 1 -P tools/blender/build_core.py -- --portal-only
node tools/blender/pack-library.mjs portal
node tools/verify-v279.mjs
npm run build
node tools/verify-gate-walk.mjs
```

门楼沿用局部坐标和近景加载机制。改柱宽、厚度时同步检查 landmarks.js 中的柱身碰撞和柱脚范围。

## v280 门楼石材

继续使用上面的单件复建命令。构建前再运行 `node tools/verify-v280.mjs`，核对解码后的 UV、顶点色和缺图回退。Porcelain、Pearl 大板取 gate_limestone 四行四列中的单格，每边内缩 11%。若更换贴图，先重新检查格线位置。细边在 AO 烘焙后单独压暗，其他地标不调用这一处理。

## v281 门区套件

Blender 4.2 在根目录执行 `blender -b --python-exit-code 1 -P tools/blender/build_core.py -- --gate-finish`，再运行 `node tools/blender/pack-library.mjs arcade arcade.lod gate-verge gate-verge.lod`。只生成这两组模型。弧廊从 core-plan.mjs 读取正校门柱网，保留原有碰撞，低档精简叶鞘和百叶、去掉倒角。轻量档 231,076 字节，精细档 640,496 字节。门楼本体仍用 --portal-only 单独导出。

## v283 正门草坪与车道路缘

沿用 v281 双档命令。路缘顶片只画已有实体的可见面，省出的预算用于窄叶草和外垂叶。运行 node tools/verify-v283.mjs 复查模型预算、净空及加载回退。精细档两件合计 663,640 字节，轻量档 222,292 字节。

## v284 半环草岛

在根目录执行 `blender -b --python-exit-code 1 -P tools/blender/build_core.py -- --island-only`，再运行 `node tools/blender/pack-library.mjs gate-island gate-island.lod`。位置与灌木避让读取 entranceProfile 的 forecourt 和 islandShrubs。烘焙后更新 coreModels 中的缓存版本并运行 node tools/verify-v284.mjs。构建后运行 node tools/quick-v284.mjs。

## v307 分翼模型

从仓库根目录执行以下命令。可在 Blender 命令末尾增加 `-- office-north` 指定单栋，并只给打包器传入相应的两个文件名。原核心批处理跳过独立翼楼，避免覆盖。

```powershell
blender -b --python-exit-code 1 -P tools/blender/build_wings.py
$names = (node tools/blender/core-plan.mjs | ConvertFrom-Json).blocks | Where-Object wing | ForEach-Object { $_.id; $_.id+'.lod' }
node tools/blender/pack-library.mjs @names
node tools/verify-wings.mjs
npm run build
$env:QA_WINGS='307'
node tools/ci-screenshots.mjs
```

室外立面沿用 Room 图集，Cycles 顶点色、米制原点和 Meshopt 压缩。QA_MOBILE=1 复查竖屏，QA_NATIVE_GPU=1 使用本机浏览器默认图形后端。

## v308 院楼

沿用上面的全批命令。仅重建第二批和两处回修时，给 build_wings.py 传入 `-- civil mechanical mech-college science life laboratory rotunda environment materials arts pool-drum`，打包只传入这些名称和对应 .lod 名称。设 QA_WINGS=308 调出二十个复查机位。verify-wings 使用水平地面、实际移动求解器和建筑碰撞检查架空层、墙面、台阶与柱间通道。

## v312 教学区

教学庭院和主教北翼使用上述专用脚本。不要用历史 pack-v300 或 facade-v301 覆写现行资产。固定机位为 teaching_1、teaching_2、teaching_north、wisdom_eye。北区与西区两个机位为位置描述，未核实单体楼名。
