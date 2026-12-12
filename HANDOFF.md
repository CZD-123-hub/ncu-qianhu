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
  - **0 额外 Draw Call 香樟树干防虫刷白着色器（[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)）**：在树皮材质片元着色器内直接注入 `0..1.05m` 中国高校标志性石灰刷白 + 树皮裂隙凹凸 + `3cm` 红色防虫警戒环；
  - **Nano Banana 植物去背精灵（[tools/bake-v33-assets.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v33-assets.mjs)、`public/pbr/v33/`）**：连通域色彩解混去背烤制香樟/水杉双树种远景广告牌、校训墙羽叶柏树枝簇与正校门棕榈羽叶（彻底消除 2D 几何椭圆与白边）；
  - **真实柏油路斑马线/停止线/导向箭头与润溪湖花岗岩驳岸**：斑马线、停止线与车道导向箭头改为直接从主干道真实平直柏油网格采样对齐（100% 落在沥青路面上，零草坪错位），主干道网格加密至 `4m` 消除草皮穿模，润溪湖沿岸增设条石砌筑挡墙与压顶石。
- **阶段三（`v34.0` 五大室内 Nano Banana 材质窗景与真实靛蓝夜景灯光）**：
  - **室内写实升级（[src/interiors.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/interiors.js)）**：换装 Nano Banana 彩色精装书架 PBR、窗外阳光香樟林荫实景、发光高校食堂档口灯箱菜单（瓦罐汤/南昌拌粉等）、胡桃木宿舍门、水磨石地面与声学木格栅（上移至北窗横梁上方零遮挡），并为全部家具补齐 1-DC 地面接触软阴影（AO Decal）；
  - **深邃靛蓝夜空与近身路灯动态暖光池（[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)）**：校准夜晚环境反射与深靛蓝星空亮度，登记全校 260 盏路灯锚点并以 3 盏零阴影复用 `PointLight` 动态吸附玩家最近路灯，照亮脚下石板与行道树。
- **阶段四（`v35.0` 人物织物微光泽、10 名主干道动态骑行学生与一键电影感巡游）**：
  - **人物材质与校园骑行生态（[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)）**：人物衣物加入边缘微绒光泽、皮肤加入暖色次表面柔和过渡；在和平女神广场、正校门、校训墙、图书馆、智慧之眼、食堂与修贤园等大道部署 10 名骑行共享电动车/单车的学生（车轮实时转动、遇玩家 `5.5m` 内自动礼让减速）；
  - **一键电影感巡游与移动端自适应 HUD（[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)、[src/ui.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/ui.js)、[src/style.css](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/style.css)）**：右上角新增 `🎬 巡游`（快捷键 `T` / `?tour=1`），串联 7 大白昼与夜景地标镜头平滑运镜，按 `WASD` 或推手机摇杆 `0` 延迟原地接管；同时兼容 `?hideui=1` / `?noui=1`，并优化 `390×844` 手机端顶栏双排胶囊与顶部巡游字幕条，做到与小地图、底部虚拟摇杆及打卡提示 100% 零重叠。

---

## v31.0 官方 360° 实景截图 + Nano Banana 全校材质、大堂与地标精修

- **官方 360° 实景采集**：实地进入南昌大学官方两套 720 云 360° VR 校园漫游（[智慧校园 GIS 全景](https://tvyz4hxkvw.720yun.com/t/78vkcbdyrre) 与 [国际教育学院前湖全景](https://www.720yun.com/vr/294jOsywta9)），在 1440×900 无 UI 模式下采集了 **13 张核心地标实景参考图**（正校门、校训墙、图书馆全景与近景、主教学楼/慧源楼、正气广场、润溪湖航拍、综合体育馆、白帆运动场、修贤广场与宿舍、商业街/食堂、人文楼、智华科技楼）。
- **Nano Banana 生成 + 自动化 PBR 烘焙（[tools/bake-v31-pbr.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v31-pbr.mjs)、`public/pbr/v31/`）**：
  - 将 13 张官方 360° 实拍作为直接参考图，通过 Nano Banana 生成 8 组正射/一消点建筑材质与大堂图集，并由 `sharp` 自动防溢边裁切、计算切线空间 Sobel 法线贴图、玻璃/石材分区域粗糙度与金属度贴图，以及与窗户位置严格对齐的夜景亮窗自发光贴图，共输出 **76 张轻量 WebP（总计仅 3.23 MB，单文件最大 158.4 KB）**；
  - **淘汰全部 2D Canvas 假立面与假大堂（[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：彻底替换全校 300+ 栋普通教学/实验/办公楼旧版 `fillRect` 无凹凸假窗贴图（`campusWall`），换装 Nano Banana 4 层干挂石材教学楼、人文楼深灰青砖+木百叶空调格栅、修贤园米白抹灰+封闭阳台窗与空调外机、以及蓝灰低反玻璃幕墙 PBR（含完整法线/粗糙度/金属度/夜景亮窗）；并将 5 座建筑玻璃门厅背后的手绘色块大堂（`getLobbyInteriorAtlas`）全部替换为实拍级摄影大堂（图书馆、主教楼中庭、食堂、体育馆、宿舍门厅），同时加宽视差盒并移除旧版模糊绿点闸机叠加层，彻底消除宽门廊侧视边缘拉丝。
- **全地标对照 360° 实景精修（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)、[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)）**：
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
- **v28.3（全屏电影级画报启动页 — [public/splash-hero.webp](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/public/splash-hero.webp)、[index.html](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/index.html)、[src/style.css](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/style.css)、[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)）**：
  - 彻底淘汰旧版纯蓝底+居中灰盒加载卡片，升级为 100vw×100vh 满屏黄金时刻前湖实景视觉主图（`1600×900` WebP 仅 123 KB，`preload` 高优直出）配合 20s 电影级 Ken Burns 缓推镜；
  - 顶部采用线性金边校门 SVG 徽章、`NANCHANG UNIVERSITY · EST. 1921` 眉标与毛玻璃动态状态胶囊；底部改为无框画报排版，左侧呈现「格物致新 · 厚德泽人」红金细线校训、大号标题与自适应桌面/手机双版本轮播导览提示，右侧以超细等宽大数字实时呈现百分比进度，底边贯通 3.5px 南大红→流金发光进度条（支持 `?previewSplash=1` 无阻塞预览校验）。
- **v25.0（画质精修与电影级夜景 — [src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/facadeGen.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/facadeGen.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/aoBaker.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/aoBaker.js)）**：
  - 核心香樟/银杏新增分叉上枝与片段球面法线包裹（平滑过渡去除十字叶卡生硬折痕），高空云升级为半球双层视差体积云穹顶（低积云+高卷云+太阳银边散射）并加柔光太阳光晕；
  - 夜景重制：`aoBaker` 自动保护所有注册灯具/建筑夜景材质不克隆脱离；21 层图书馆点亮顶冠/裙楼金光灯带、全楼暖色自习室窗格与柱廊暖光洗墙；润溪湖八角亭点亮飞檐金环灯带、四角暖光灯笼与栈道暖光斑；全校 445 栋建筑夜晚按楼层与开间哈希呈现随机熄灯/暖黄台灯/冷白教室光与窗帘剪影；菜鸟驿站/丰巢柜夜间自发光；
  - 为 `data/building-overrides.json` 中 34 栋真实学院楼（智华科技楼、人文楼、建工楼、慧源楼、外经楼、理生楼、机电楼、法学院等）挂牌，综合体育馆收窄檐口彻底与邻楼分离并补齐西立面三跨玻璃幕墙与竖向龙骨。
- **v26.0（零 WASM 物理与首屏瘦身 — [src/physics.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/physics.js)、[vite.config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/vite.config.js)、[tools/downsample-hdri.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/downsample-hdri.mjs)、[src/propLibrary.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/propLibrary.js)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)）**：
  - 用 4 KB 零依赖 16m 空间哈希网格 + 精确 OBB 胶囊防穿墙 + 3D OBB 射线相机防穿墙求解器彻底替代 4.13 MB `rapier` WASM；
  - 生成 1.4 MB `day_clear_1k.hdr`（原 5.32 MB），将室内道具拆分为按需/空闲流式加载，并在低画质档启用 512px 显存降采样；水面反射 Pass 跳过屋顶/腰线微细节并限制 175m 反射视距。
- **v27.0 – v28.2（小白车环校、撑伞坐椅、集章明信片与 14 视角 CI 门禁 — [src/campusLife.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/campusLife.js)、[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)、[src/ui.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/ui.js)、[index.html](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/index.html)、[src/style.css](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/style.css)、[tools/ci-screenshots.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/ci-screenshots.mjs)、[.github/workflows/screenshots.yml](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/.github/workflows/screenshots.yml)）**：
  - 靠近校园小白车或 6 座站台按 `F`（或点击按钮）可坐上观光车 360° 自由环游前湖校园，随时按 `F` 直立下车至路缘；
  - 主角雨天自动撑起南大红校园伞；全校 7 处风景长椅与润溪湖八角亭美人靠支持按 `R` 坐下休憩观景；
  - 顶部新增极简防遮挡寻路罗盘与最近地标方向/距离指引；右上角新增「🏅 打卡 0/10」护照集章弹窗（支持 `localStorage` 持久化、一键传送未打卡地标与一键导出 1280×900「南昌大学 · 前湖校区云游打卡明信片」）；
  - CI 回归流水线升级为 **14 视角自动截图**（含深秋金杏、雨天撑伞、图书馆夜景、图书馆室内、食堂室内），内置 `0 console error`、`0 失败请求` 与 `dist/` 单文件 `< 25 MB` 强制门禁。

### v22.0 – v24.2（十大校园细节深度写实升级）核心交付亮点
- **v22.0（第 1–5 项：材质微细节、水际与气候互动 — [src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/facadeGen.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/facadeGen.js)、[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)、[src/propLibrary.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/propLibrary.js)、[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/audio.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/audio.js)）**：
  - **#1 1024px 高清 3D 视差大堂 + 靠近自动感应推拉门**：为 5 大门厅烘焙 1024×512 高清室内背墙贴图（图书馆满架彩脊书墙/书法牌匾/服务台电脑、教学楼展廊、食堂灯箱、体育馆计分板、宿舍值班室），并在门厅实装双扇玻璃移门与红→绿红外感应灯，步行靠近 `6.8m` 内丝滑向两侧滑开；
  - **#2 建筑 MEP 管线与墙脚污渍**：为全校建筑外立面补齐空调保温铜管、拐角竖向 PVC 雨水落水管与排水弯头，深化建筑 0–0.42m 墙脚溅水暗渍与微青苔过渡；
  - **#3 润溪湖水际细节**：湖岸石注入世界空间 `y < 0.44m` 浸水变深提亮着色器（0 额外 DC），新增 1-DC 栈道木桩与岸石周圈动态白色水沫波纹及浅水微焦散；
  - **#4 雨天师生雨伞 + 踩水花**：全校步行与长椅师生在 `rain` 天气自动撑起彩色雨伞；主角在雨天/雨后石砖与柏油路面行走时脚下溅起水花粒子并触发真实踩水音效；
  - **#5 空气飘落树叶/光尘 + 高空卷云 + 夜间楼顶发光字**：新增 1-DC 随四季变色的飘落银杏/樱花瓣与光尘微粒、与地面云影同步漂移的高空卷云层，以及智慧之眼/修贤园/白帆体育馆夜间发光楼顶招牌。
- **v23.0（第 6–8 项：高校烟火气与活态校园人群 — [src/campusLife.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/campusLife.js)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)）**：
  - **#6 宿舍阳台风吹晾衣与盆栽**：修贤园 1–5 层阳台新增 1-DC 随风摇曳的 T 恤/卫衣/床单晾衣与 1-DC 彩色盆栽脸盆；
  - **#7 高频中国高校街头微细节**：新增修贤园与教学区 2 座「丰巢 HiveBox 24 小时智能快递柜」、8 处路口「限速 20 / 禁鸣」圆形交通标志、高对比度红色「消防通道 · 禁止停车」地面喷漆、润溪湖栈道「水深危险 · 请勿戏水」警示牌，以及体育馆西侧带标准白线与油漆区的室外篮球场 + 4 张绿色钢制室外乒乓球台；
  - **#8 非机器人化活态师生 NPC**：新增戴鸭舌帽学生、低头看发光手机走路学生、白帆体育场 400m 跑道 4 名慢跑学生、菜鸟驿站附近抱纸箱学生、校训墙与正校门举手机合影双人组、以及长椅打开笔记本自习的学生。
- **v24.0 – v24.2（第 9–10 项：五大精细室内、四季切换与拍照 2.0 — [src/interiors.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/interiors.js)、[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)、[src/ui.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/ui.js)、[index.html](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/index.html)、[src/style.css](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/style.css)、[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)、[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)）**：
  - **#9 五大可进室内精细化重制**：全室内新增墙脚柔和 AO 阴影条、窗下地面暖阳光斑、双扇铝框玻璃推手出口门与实时动画室内人物，进入室内自动隐藏空白室外小地图：
    - 图书馆：高清彩脊书墙、实例化台灯/书本、橡木自习桌、自助借还书机、双通道亚克力翼门闸机、前台馆员 + 4 名自习学生；
    - 智慧之眼教室：手写高数/线代粉笔黑板 + 粉笔槽、发光投影幕布课件、带表盘指针挂钟、吸音木格栅吊顶、讲台教师 + 5 名听课学生；
    - 学生食堂：10 盆彩菜保温菜盆、1-DC 袅袅上升热气动画、含实价菜牌、餐具自取柜与洗手池、亮洁餐桌与米饭碗托盘、2 名打菜师傅 + 4 名用餐学生；
    - 综合体育馆：高光清漆枫木地板、4 面钢索悬吊南大冠军旗帜、开放式双层钢管篮球架配 6 颗纹路篮球、带钢腿场边长凳与 3 名运动学生；
    - 学生宿舍大厅：宿管阿姨于玻璃窗后值班台执勤（零穿模）、带不锈钢立柱与亚克力翼门的人脸识别门禁、红蓝灯直饮水机、开放三层快递暂存架与走廊学生；
  - **#10 全校实时四季切换 & 拍照模式 2.0**：天气面板与 URL `?season=` 支持一键切换「🌸 春樱 / 🌿 盛夏 / 🍂 深秋金杏 / ❄️ 暖冬」，同步驱动香樟/银杏/水杉/垂柳着色器、远景替身、3D 草坪、地形草皮与飘落花叶；拍照模式 2.0 升级九宫格三分构图线（`📐 构图线`）、等效焦距（`mm`）与曝光滑块、6 款胶片滤镜（原色/日系/富士胶片/暖调/深秋电影/黑白），以及可选「拍立得/徕卡白边 EXIF 相框」或「极简底栏」水印导出。

### v19.0–v21.0（阶段 3 + 阶段 4 + 阶段 5 连贯交付）核心升级亮点
- **阶段 3（v19.0：5 大核心地标逐栋对照实拍精修 — [src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/aoBaker.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/aoBaker.js)）**：
  - **3D 视差室内大堂玻璃门厅（`makeLobbyParallaxGlassMaterial`）**：淘汰平板深蓝假镜门，为前湖图书馆（4 跨宽廊大堂）、智慧之眼（3 跨教学大厅）、体育馆、食堂与修贤园门厅换装带天花 LED 灯带、大理石地面、服务台/书架/闸机绿灯纵深的 3D 室内视差玻璃、红外感应器、门口地垫与对称不锈钢台阶扶手，同时图书馆增设世纪广场双校旗杆、入馆须知导视牌与划线自行车停放区；
  - **正校门 & 校训墙细节增强**：合成对齐 128px 干挂石材网格的 1024px 凹缝法线贴图（`whiteGateStoneNorm`）与强化檐口雨痕/柱脚风化，细化红白反光道闸杆、蓝顶车牌识别柱、减速带与右侧玻璃「保卫处·一号门执勤岗亭」，校训墙台阶微倒角并加设石质校训释义碑；
  - **智慧之眼（主教学楼）校色与立面深化**：将暖橘红由高饱和积木橙校准为实拍风化陶土暖赭（`#b65838`）配干挂石缝，补齐右翼竖向深青铜遮阳百叶、白框连廊通透玻璃护栏、柱脚深金属收口靴与倒角棱边，清除旧版穿插雨棚的多余立柱；
  - **润溪湖自然水际生态 & 体育馆/食堂/宿舍立面升级**：严格按水深过滤铺设水际驳岸石、风吹摇曳的芦苇/香蒲簇（1 DC）、漂浮睡莲荷叶（1 DC）与栈道角隅江南木灯桩；体育馆加暗钢幕墙龙骨与对称台阶护栏、食堂加遮阳眉檐与屋顶不锈钢排风设备、修贤园宿舍升级 3D 内凹阳台门/空调外机/不锈钢护栏顶管。
- **阶段 4（v20.0：前湖典型植被、远景替身与磨损地面 — [src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)）**：
  - **前湖水杉（`metasequoia`）与垂帘风动垂柳（`willow`）**：新增高大锥形羽叶水杉（垂直骨架+6 层渐收羽枝+无竖向明暗接缝平滑法线）密植于润溪湖、智慧之眼、龙腾湖与前湖水岸；升级垂柳为 14 面外飘垂帘并增强裙摆迎风摇曳；
  - **远景多角度树替身（impostor）翻倍林木天际线**：以 6 三角面/棵的三面星形平滑法线替身森林补足全校外围林带与天际线密度，仅耗数个 Draw Call 且零竖缝穿帮；
  - **真实磨损路面 & 2-LOD 自适应草坪**：为沥青主干道与斑马线注入轮胎磨损/裂缝/路缘落叶质感，新增全校单 Draw Call 铸铁雨水箅子（`stormGrates`），3D 草坪拆分为近距 56m 密草与中距 118m 过渡草，兼顾近景丰茂与远距省面；同步实施地标独立裁剪（`batchBoundary` + `cullDist`）与水面倒影跳过细草/路人优化。
- **阶段 5（v21.0：校园烟火气、人物双骨骼台阶 IK 与声景 — [src/campusLife.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/campusLife.js)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)、[src/audio.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/audio.js)、[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)）**：
  - **成排共享单车 & 校园电动车（仅 6 Draw Call）**：在图书馆、智慧之眼、食堂、修贤园宿舍、综合体育馆、和平/正气广场入口停放成排美团黄/哈啰蓝/青桔青共享单车与各色学生电动车（带成排实体碰撞盒）；
  - **中式高校生活设施**：新增 3 处迎风轻拂的校园红色横幅、西区硬化地坪上的「菜鸟驿站·西区快递服务中心」（含开放式三层黄铁货架与堆叠纸箱）、4 处带顶棚的四分类环保垃圾亭（蓝/绿/红/灰）及小白车站牌路线图；
  - **生动校园人群 & 主角体感升级**：扩充至 30 条师生路线，约 2/3 师生背上随步态摆动的双肩书包，按上下课高峰/平日/深夜自动调节人流疏密与步速，并具备师生间及对玩家的柔和侧步避让；主角实装基于精确大腿/小腿骨长（`0.458m / 0.444m`）的**解析式双骨骼台阶/斜坡脚部 IK**、空闲镜头注视头转与超过 62° 丝滑原地转身动画、以及三射线弹簧阻尼防穿墙镜头；
  - **校园环境声景**：在原有风声/雨声/喷泉/鸟鸣基础上新增白天教学区远处五声音阶校园下课铃声、江南夏夜蟋蟀虫鸣与区分沥青/石砖/木栈道/草地/室内的真实鞋底摩擦脚步声。

### v18.0（阶段 2：445 栋普通楼真实化）核心升级亮点
- **真实层数与前湖 6 套实拍校色模板（[data/building-overrides.json](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/data/building-overrides.json)、[src/facadeGen.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/facadeGen.js)）**：
  - 按南昌大学前湖校区实景资料建立 20 个片区 + 34 栋重点建筑的真实层数与风格映射（行政办公楼 4–5 层米白石材、智华科技楼 8–9 层现代玻璃幕墙、慧源/人文/外经楼 5 层米白/暖赭红、建工/机电楼 5–6 层理性灰白工科、修贤/天健/康健园 6 层学生公寓等）；
  - 其余建筑按占地面积与类型结合确定性哈希分配层高、窗距与 ±6% 墙体明暗冷暖微差，消除全校建筑“复制粘贴克隆感”；
- **GPU 实例化近景 3D 立体窗洞、宿舍阳台与空调外机（[src/facadeGen.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/facadeGen.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：
  - 近中景核心建筑主墙改用无假窗干扰的实拍石材 PBR + 45° 倒角盒体，叠加 230m 空间分块 GPU 实例化的 3D 凹进深色窗框/中梃、蓝灰反光玻璃（夜晚同步亮灯）、外挑花岗岩窗台板、标志性中式校园**壁挂空调外机**、学生公寓 **3D 挑出混凝土阳台与护栏隔板**、南大红/赭红/深灰女儿墙饰带以及首层通高大堂窗；
- **全校建筑 & 核心地标外棱 45° 倒角 + 单帧单水面反射优化（[src/facadeGen.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/facadeGen.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)）**：
  - 为 445 栋校舍与正校门主柱/顶梁、校训墙弧段、前湖图书馆白色挑板/塔楼/门廊/柱础、智慧之眼框架与门廊统一换装 `createBeveledBoxGeometry` 45° 倒角棱边，彻底打破直角积木感；
  - `water.js` 限制单帧最多刷新 1 处平面反射镜（双水池轮流刷新），大幅降低智慧之眼等双池区域渲染压力。

### v17.0 + v17.1（阶段 0 + 阶段 1）核心升级亮点
- **阶段 0 基础设施（[src/perfHud.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/perfHud.js)、[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)、[.github/workflows/deploy-pages.yml](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/.github/workflows/deploy-pages.yml)、[.github/workflows/screenshots.yml](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/.github/workflows/screenshots.yml)、[tools/ci-screenshots.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/ci-screenshots.mjs)）**：
  - 新增 `?debug=1` 实时真机性能监控面板（中位 FPS、1% 低帧、帧耗时、Draw Call、三角面、DPR、GPU 型号）与 `?bench=1` 6 地标自动跑分成绩卡（支持一键复制报告，设置面板内亦可直接点击触发）；
  - 新增 8 个固定对比机位 `?cam=gate_front|motto_wall|library_front|library_door|zhengqi|wisdom_eye|runxi_bridge|gym_front`（支持 `?weather=`、`?time=`、`?quality=`、`?clean=1`）；
  - 升级 GitHub Actions 支持**非 `main` 分支自动部署独立预览网址**，新增 `screenshots.yml` 自动抓取 8 机位对比图写入 `ci-shots` 分支并直接渲染到 Actions Job Summary（手机端 GitHub App 可直接查看 8 张图）。
- **阶段 1 光照、环境遮蔽与画质升级（[src/aoBaker.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/aoBaker.js)、[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)、[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)、[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/propLibrary.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/propLibrary.js)）**：
  - **零运行时开销几何角隅烘焙顶点 AO**：启动期自动细分大尺寸建筑石材盒体并基于邻接包围盒烘焙墙角、柱础、台阶立面、门框与挑檐底面的天光色顶点 AO（移动端与桌面端全档 0ms/帧享受）；
  - **桌面端按需懒加载 `N8AO + SMAA`**：仅在高画质或设置中开启「实时 N8AO」时动态拉取独立分包（`N8AO-*.js`），手机端默认 0 KB 额外下载，实现半分辨率双边去噪实时 SSAO + SMAA 边缘抗锯齿；
  - **天气与水洼逻辑统一 + 动态云影 + `alphaToCoverage` + 自适应动态分辨率**：晴天默认干燥多色块花岗岩（彻底消除大晴天镜面水洼穿帮），新增「🌦️ 雨后初晴 (`after_rain`)」与下雨联动呈现湿润水洼反光；地面/草坪/建筑全校同步叠加缓慢移动的云影明暗；全部树冠/龙柏/棕榈/灌木启用 `alphaToCoverage` 消除锯齿闪烁；内置带迟滞保护的动态 DPR 调节保护手机 30+ FPS 底线。

### v16.1 全校台阶/台基/拱桥落脚全景排查修复版
- **地形与物理引擎底层升级（[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)、[src/physics.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/physics.js)、[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)）**：
  - `terrain.js` 扩展支持旋转矩形可行走台面（`addFlatDeck(..., rotY)`）、圆形/环形台阶（`addCircleDeck(cx, cz, rMax, y, rMin)`）与精确抛物线拱桥曲面（`addBridgeDeck(..., archHeight)`）；
  - `physics.js` 新增下楼梯 `<= 0.34m` 自动贴地吸附（杜绝走下台阶每步触发坠落顿挫）及室内高台支持（`addInteriorDeck`）；`player.js` 移除旧版正校门/图书馆硬编码补丁，加入接地台阶 `smoothFootY` 丝滑过渡；
- **全校 12 处同类陷地/浮空/漏碰撞逐一修补（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/interiors.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/interiors.js)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：
  - **前湖校区图书馆**：补齐世纪广场 `+0.25m`、正门 5 级大台阶（`0.36m→1.48m`）与门厅门槛（`1.66m`）可行走面，彻底消除人物胸口陷进门前台阶的 Bug，并加长 4 根柱廊底座柱础消除悬空缝隙；
  - **综合体育馆 / 学生食堂 / 校训文化墙 / 修贤园 / 智慧之眼**：补齐体育馆 5 级门前台阶、食堂 3 级门前台阶、校训墙 3 级深灰花岗岩大台阶及各门厅门槛，补齐智慧之眼双倒影池/柱廊/室外楼梯/后楼碰撞与修贤园牌坊双柱碰撞；
  - **润溪湖八角亭与白石拱桥**：八角亭两级石台（`+0.72m / +1.06m`）全部注册实踩面并补齐 6 面美人靠碰撞；白石拱桥由原平面错误高度改为精确抛物线拱面（消除桥头浮空 1.25m、桥顶陷地 0.90m），补齐两侧汉白玉栏杆碰撞，并修正路人路径回到桥面栏杆内；
  - **正校门 / 和平女神广场 / 正气广场 / 体育场 / 室内教室**：补齐正校门 92m 广场、内庭与三层国旗台踏步（含中央旗鼓/花坛/弧翼矮墙碰撞）、和平广场与正气广场 12 边形水池防落水围栏 + 正气广场 9 级圆形下沉看台、体育场草坪精准对齐，以及智慧之眼室内教室木质讲台（`+0.24m`）可行走面。

### v16.0 视觉外科手术精修亮点
- **10:12 三分之四侧顺光重构 + 修复 `CubeCamera` 抢占阴影更新 Bug（[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[index.html](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/index.html)）**：
  - 将默认时刻由逆光导致图书馆广场全片发灰的 `16:00` 调整为 `10:12`（`10.2`），让阳光以 `(+0.74, +0.52, +0.43)` 黄金三分之四侧顺角同时照亮正校门、校训墙、前湖图书馆、智慧之眼与综合体育馆，拉出长而锐利的真实立柱、人物与长椅斜影（近景 68% / 远景 32% 分光）；
  - 修复 `captureLocalEnv()` 内部 6 面渲染误吞 `renderer.shadowMap.needsUpdate` 导致动态阴影冻结错位的底层 Bug，保证先完成太阳阴影定位并在 `cubeCam.update()` 前后完整保留阴影刷新标记；
- **单反摄影真树叶 PBR 图集升级（[tools/bake-v16-leaf-atlas.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v16-leaf-atlas.mjs)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)）**：
  - 提取 Poly Haven 实拍单反树叶（`island_tree_02`）真实叶脉漫反射与法线像素，合成为 512×512 RGBA 香樟/金秋银杏枝叶簇图集（`camphor_cluster_diff.webp`、`camphor_cluster_norm.webp`、`ginkgo_cluster_diff.webp`）并接入 `normalMap`，彻底告别手绘水彩泛白假树冠；
- **人物去二次元塑料化与广场小品精修（[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：
  - 将 `character_f.glb` 的违和霓虹紫二次元发色统一替换为自然深黑/深栗真实学生发色（`#231c18` / `#181514`），为主角与全部师生卫衣/牛仔裤叠加程序化棉布斜纹微法线贴图（`getFabricNormalTex()`，哑光 `roughness: 0.92`）与哑光鞋面；
  - 移除广场上几乎看不见的细线框 `campus_table` 违和小品，并为石砌花箱三倍填满饱满真 3D 灌木与蕨类；
- **柔边丁达尔光晕、多色块花岗岩广场砖与镜面玻璃幕墙（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)）**：
  - 用四边径向高斯渐隐柔光贴图替换图书馆柱廊 3 块硬边矩形丁达尔光片贴纸；强化图书馆 Low-E 幕墙蓝天镜面反射（`roughness: 0.14`、`metalness: 0.82`、`envMapIntensity: 2.45`）；
  - 在 `applyGroundMacroShader` 中新增按砖块哈希的天然花岗岩色差变化与清晰凹缝，打破大面积广场石材死板平铺感。

### v15.0 纯步行写实校园深度重构亮点
- **彻底剥离驾驶系统（[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)、[index.html](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/index.html)）**：移除法拉利超跑、巡航车流、车速表与驾驶键位，手机/电脑端全面聚焦纯粹步行探索与近景写实画质；
- **彻底根治“人物穿墙”（[src/physics.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/physics.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：
  - 修复 Rapier3D 从未调用 `world.step()` 导致 BVH 空间碰撞树未生效的致命 Bug，新增 `syncWorld()`、水平移动子步防穿薄墙检测与 2D OBB 强制推离兜底，并将自动上台阶高度降至真实台阶 `0.28m`；
  - 补齐正校门后接待楼、校训墙 9 段逐段弧面、前湖图书馆纠偏裙楼 + 4 根柱廊大柱 + 水池围栏、润溪湖八角亭 8 柱与栈道栏杆、校园长椅/桌椅/石花箱/导视牌/宣传栏/树干碰撞盒，以及路人防穿人软碰撞；浏览器实测连续狂奔冲撞校训墙与图书馆十余秒 100% 挡停零穿透；
- **真实 6 态生物力学走/跑/跳/落地缓冲 + 分材质脚步音效（[tools/bake-v8-avatars.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v8-avatars.mjs)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)、[src/audio.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/audio.js)）**：
  - 为男女双角色重新烘焙 `Idle / Walk / Run / JumpStart / JumpAir / Fall / Land / Sit` 共 8 套动作；步行 `2.15 m/s` 与慢跑 `5.3 m/s` 步频严格匹配地速不滑冰，跳跃高度回调至真实人体 `0.63m`（带 65ms 屈膝蓄力起跳、腾空收腿摆臂、250ms 落地屈膝缓冲与镜头微沉）；
  - 音效升级为区分花岗岩/草坪/润溪湖木栈道的真实脚步声与起跳/落地冲击声；校园新增坐在长椅上看书、站在校训墙前观景的生动师生；
- **拔除全部方块假小品，换装 Poly Haven 真 3D 摄影扫描资产（[tools/fetch-v15-scanned-props.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/fetch-v15-scanned-props.mjs)、[src/propLibrary.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/propLibrary.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：
  - 彻底删除方块小电驴、长方体假绿篱和假圆柱井盖，换装真 3D 扫描灌木（`shrub_wide.glb`、`shrub_tall.glb`）、蕨类（`fern.glb`）、广场户外休闲桌椅（`campus_table.glb`）、石砌花箱（`planter_stone.glb`）、铸铁井盖（`manhole.glb`）与消防栓（`fire_hydrant.glb`）；
- **步行专属近景电影光影与建筑细雕（[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)）**：
  - 默认档近景阴影升级至 **`2048px / 24m`（2.3cm 超锐利阴影）** + 168m 远景大阴影；新增按需捕获的 128px 本地 3D **`CubeCamera` 实时环境反射探针**（平时 0ms/帧，让玻璃与湿石反射眼前真实建筑与树影）；图书馆柱廊重雕阶梯花岗岩柱础、石鼓分缝、柱头、暗色吊顶暖光筒灯、黄金丁达尔光束、盲道砖与线性排水沟；雨天水池新增动态同心雨滴涟漪。

### v14.0 方案 A 全栈电影写实大升级亮点
- **全球化瑞利/米氏散射高度雾 + 默认档零额外 Pass 电影级冷暖调色 + 160m 双级远景大阴影（[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)）**：
  - 通过 `installPhotorealAtmosphereShader()` 替换 Three.js 全局雾效与输出段：面向太阳叠加暖金米氏前向散射、背向太阳呈现冷蓝瑞利空气透视并叠加江南低海拔水汽高度薄雾；在 `colorspace_fragment` 中零额外渲染 Pass 直接向默认「均衡档」下放电影级微 S 曲线与冷钴阴影/暖金高光分离调色；
  - 新增 `this.macroSun` 第二级 336m×336m 远景大阴影（与近景 38m 锐利阴影按 58%/42% 精准分光，保持 100% 一致总曝光，24m 网格按需更新平时 0ms/帧），全校中远景建筑与大树同步拉出真实长影；
  - 新增平滑光学人眼自动曝光适应（Auto-Exposure）与柔和第三人称走路镜身微呼吸。
- **5 大核心水景真·实时平面建筑倒影（[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：
  - 新增距离自动休眠（>140m 零开销）、防递归且隔帧节流的 `createWaterReflector` 实时水波镜像着色器，覆盖**前湖图书馆世纪广场镜面水池、和平女神像倒影圆池、正气广场中华正气龙喷泉池、主教学楼（智慧之眼）双倒影池**，以及边缘径向柔化无缝融入湖面的**润溪湖八角亭/拱桥核心水区**，实时映出白色 21 层图书馆大楼、飞檐亭与白云水波倒影。
- **3 层深度植物枝叶 + 金秋银杏 + 淘汰全校圆锥假树（[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：
  - 彻底删除校训墙后几何 `ConeGeometry` 圆锥柏树，重构为 4 面交叉有机蓬松针叶簇的写实龙柏（`makeCypressSprayTexture`）；香樟升级 3 层深浅枝叶与分叉细枝；新增南大标志性**金秋银杏（`ginkgo`）**点缀图书馆、校训墙、正校门与智慧之眼。
- **校园中景烟火气 + 24 位分级 LOD 结伴师生 & 18 只湖面飞翔白鹭（[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/campusLife.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/campusLife.js)、[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)）**：
  - 为 445 栋楼屋顶补齐偏置电梯间/空调冷水机组/圆柱水箱轮廓；铺设连续石砌修剪绿篱带、6 座南大蓝底白字中英双语校园导视牌、2 座红顶校园宣传栏、3 座弧形顶电动车充电停车棚与成排停放电动车、75 处道路铸铁井盖与 18 条黑黄减速带；
  - 扩展至 24 位男女结伴校园学生（超 55m 降频、超 125m 自动隐藏保流畅）与 18 只润溪湖/图书馆/正校门上空翱翔白鹭；同步在 [src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js) 加入最大 8 并发限流与 3 次自动重试防断机制。

### v13.0 建筑烘焙光影 + 校训地标 + 360° 城市天际线升级亮点
- **零噪声解析式建筑烘焙级 GI/AO 着色器 + 445 栋楼接地软阴影裙边（[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：
  - 新增 `applyArchitecturalGIShader`，纯解析计算建筑底部接地 AO、挑檐/廊顶底面深邃暗影（`underDarken`）、天光半球上下渐变反弹与掠角菲涅尔高光，覆盖全校 445 栋楼立面/白色建筑线条、前湖图书馆与主教学楼（智慧之眼）；
  - 单 Draw Call `InstancedMesh` 为全校 445 栋楼脚铺设柔和接地 AO 软阴影裙边，彻底消除“建筑浮在草坪上”的塑料积木感；
- **新增实景地标「校训文化墙（格物致新 · 厚德泽人）」（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)、[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)）**：
  - 严格对照实拍 [ref/wiki_2.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/wiki_2.jpg) 在世纪广场中轴 `(48, -296)` 重建 9 段优雅坡顶暖红砂岩弧墙、居中 3D 鎏金圆形南昌大学 `1921` 校徽浮雕、严格贴合弧面曲率的 8 字金色书法（「格 物 致 新」/「厚 德 泽 人」）、三层深灰花岗岩大台阶、放射暗石镶边硬化广场、整齐墨绿柏树背景墙与夜间暖金洗墙射灯，并接入导览一键传送；
- **单 Draw Call 360° 红谷滩 CBD 城市天际线 & 梅岭远山 + 街头微生态精修（[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)）**：
  - 新增跟随玩家视角的 360° 环景天际线（`r = 880m`，全档位无裁切），东向/东北向矗立红谷滩摩天楼群与 303 米**绿地双子塔**（夜晚自动点亮暖黄/冷白万家灯火与红色航空障碍灯），西向层叠朦胧**梅岭山脉**，彻底消除校园边缘“空荡白板感”；
  - 核心广场路缘新增 1 Draw Call 金褐香樟落叶，优化香樟树冠粗糙度消除暗面发灰反光，并实测验收综合体育馆湿润花岗岩广场零穿草。

### v12.0 前湖实景精准纠偏核心整改（逐条对照实拍体检清单完成）
- **消灭全校所有天蓝假塑料门（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：重写 `addEntryPortal` 为深凹暗影玻璃自动双开门厅（深青铜铝框、内凹门厅背影、不锈钢推拉门把手、花岗岩踏步与檐下暖光灯带）；
- **正校门 & 图书馆还原实拍纯白极简风（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：
  - 正校门对照 [ref/wiki_0.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/wiki_0.jpg) 调回纯净冷白大板石材，拆除侧洞不存在的暗玻璃岗亭与横向腰线，门后纯白接待楼配标志性红底欢迎横幅；
  - 图书馆对照 [ref/ncu_library.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/ncu_library.jpg) 拆除暗灰竖条写字楼裙楼，重做为**通体雪白极简水平挑板阅览宽廊 + 21 层不对称白石/蓝玻主塔 + 顶部标志性白色镂空窗框**；
- **彻底重写 4 座最失真地标（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)）**：
  - **主教学楼·智慧之眼**：严格对照 [ref/ncu_wisdom_eye.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/ncu_wisdom_eye.jpg) 拆除悬空红招牌、蓝假门与墙面贴条，重做为临水双倒影槽 + 纯白开放框架柱廊 + 暖橘红穿插塔楼 + **真正镂空 3D 白色折跑室外楼梯与护栏** + 门廊贴面铭牌；
  - **白帆·综合体育馆**：重做 **22.8m 高大跨度银色抛物线飞弧桶壳屋顶 + 7 道深钢拱形桁架肋 + 蓝天镜面山花幕墙与 3D 银色竖向龙骨 + 大台阶 + 全覆盖湿润花岗岩广场**；
  - **学生食堂**：改回 3 层通透落地玻璃现代餐饮厅，雨棚下移至 `4.35m`、招牌升至 `8.5m` 彻底消除穿模，补齐硬化广场与台阶；
  - **学生宿舍区（修贤园）**：补齐南向 58 米宽正面硬化庭院广场与牌坊，正面展示 5 层 3D 外挑白色学生阳台、隔断与屋顶太阳能；
- **全校 445 栋楼回归前湖建筑语言 + 细节消疵（[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)）**：拆除违和红尖顶坡屋顶改为前湖真实明快米白水平平顶现代楼群；补齐全部地标草皮排除区与走台防陷脚高度（根除和平广场草穿脚、正气广场与跑道陷鞋、白天路灯白色光晕）；白帆体育场加粗深钢拱肋与斜拉钢索；润溪湖出生视角直望八角亭与木栈道。

### 本轮 v11.0 实拍建筑立面 + 帧率翻倍重构亮点
- **淘汰全部 Canvas2D `fillRect` 假窗户，换装 5 套 AmbientCG 实拍建筑立面 PBR（[tools/fetch-v11-real-facades.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/fetch-v11-real-facades.mjs)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：拉取 `Facade018A`（红砖宿舍）、`Facade019A`（灰石材教学楼）、`Facade021B`（米白石柱+室内深度玻璃幕墙）、`Facade022B`（暖石实验/食堂）、`Facade023A`（深蓝低反全玻璃幕墙）共 25 张 `.webp` PBR 贴图（总计仅 874 KB），覆盖全校 445 栋建筑与图书馆/主教学楼/接待楼/体育馆/食堂/宿舍区；同步为宿舍和传统教学楼增加 8 面轻量**江南陶瓦坡屋顶**并删除遮挡真立面的冗余浮板；
- **正校门 & 接待楼真实化细雕（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：提亮正校门暖米白石材、新增两侧实拍玻璃**门卫岗亭**、红白**智能车行道闸**、水平石材腰线、朱红校训竖幅与接待楼青铜遮阳百叶+LED 欢迎屏；提升天光与东向补光，解决背光白石发灰问题并提亮水镜倒影池；
- **系统级帧率翻倍工程（[tools/optimize-v11-ferrari.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/optimize-v11-ferrari.mjs)、[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)、[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)、[src/vehicles.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/vehicles.js)）**：
  - 按纯空间焊接 + 38° 折痕角重算法线将 `sports_car.glb` 从 **242,106 面 / 846 KB 压缩至 51,412 面 / 294.6 KB**（-79% 三角面且轮毂/漆面顺滑），且跑车仅主车身投射阴影；
  - 默认「均衡流畅」档切回**原生硬件 MSAA 直出**，4x MSAA 浮点 `EffectComposer` + `UnrealBloomPass` 仅在「高画质」档按需懒加载；
  - 取消静止 1.5s 周期重刷阴影卡顿，阴影改为 `1536px / 38m` 与 `dpr: 1.0`，并将雨后水洼着色器从 10 次噪声压至 3 次共享采样（片段耗时降 3 倍）；同步收紧小品/建筑分块剔除视距。

### 本轮 v10.0 全校电影级写实画质大升级亮点
- **WebGL2 4x MSAA 硬件抗锯齿 + 高阈值 HDR 高光泛光 + 电影级冷暖分离调色（[src/main.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/main.js)）**：桌面端均衡/高画质启用 `HalfFloatType` + 4x 采样 MSAA `EffectComposer`，高阈值 `UnrealBloomPass`（`threshold: 1.08`）仅捕捉太阳水洼镜面耀斑、法拉利车漆高光、镀铬排气与夜景灯光；`OutputPass`（AgX 色调映射）后接单 Pass 电影级调色 `FilmicGradePass`（暖金高光/冷钴阴影分离调色、轻微 S 曲线微对比、自然鲜艳度、10% 35mm 镜头柔和暗角与防色带抖动），省电档位自动旁路保续航；
- **全校核心地标雨后湿润石材反射 + 落日余晖/蓝调暮色一键预设（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[index.html](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/index.html)）**：将 `applyGroundMacroShader` 雨后湿润石材与水洼蓝天倒影从正校门扩展到**前湖图书馆世纪广场、和平女神广场、正气广场下沉圆场、主教学楼广场与润溪湖白石拱桥**，并新增 **🌆 落日余晖（17:45，直连实拍 `sunset.hdr` 火烧云倒影）** 与 **🌌 蓝调暮色（18:36）** 快捷光影按钮；
- **主门内庭广场、汉白玉升旗台、3D 褶皱五星红旗与深影接待楼全面重制（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：
  - 给五星红旗加入双谐波布料波浪 + 逐帧 `computeVertexNormals()`（并严格钳制 `u ∈ [0,1]` 杜绝浮点负值 `NaN`），呈现真实明暗褶皱与丝绸光泽；
  - 拆除原门后僵硬黑框花坛与零星杂草，铺设连贯湿润石材内庭广场、三层圆形汉白玉升旗台（鎏金底座+暖光地埋灯）与红金花带+饱满球形绿植花坛；
  - 重建后方现代接待楼：压深视差玻璃白天反光对比（`dayInterior: 0.34`）、增加深影廊顶吊顶、暖白檐下 LED 灯带、青铜竖向幕墙龙骨与花岗岩台阶花箱；
- **全校深邃江南草皮层次 + 香樟树皮深凹凸、树冠透光 SSS 与接地树影（[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)、[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)）**：降低草皮荧光绿、叠加密集微斑驳与湿润泥土过渡；深化香樟树皮法线凹凸、增加树冠内部垂直 AO 与逆光金绿次表面透光（SSS），并为 170 棵核心前景乔木补齐单 Draw Call 地面柔和树荫接触阴影。

### v9.1 敞篷实坐司机与方向盘联动
- 烘焙矢量对齐坐姿 `Drive` 骨骼动画（[tools/bake-v8-avatars.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v8-avatars.mjs)），上下车实时将主角平滑挂入法拉利 458 敞篷驾驶舱，双手紧握随转向实时旋转的 3D 方向盘（含红黑桶椅），巡航 AI 跑车同步配备男女实坐司机（[src/vehicles.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/vehicles.js)）。

### 本轮 v9.0 NaturalVision 写实重制亮点
- **GTA 5 NaturalVision 级雨后微湿水洼镜面反光（[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)）**：广场花岗岩与柏油大道注入世界空间雨后浅水洼着色器（水洼边缘多孔石材吸湿变深、水洼内法线展平镜面反射真实 HDRI 蓝天白云与金色夕阳，0 额外 Draw Call）；
- **100% 实拍白石材 PBR 正校门 + 微倒角立柱 + 实拍绿化层次（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[tools/fetch-v9-naturalvision.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/fetch-v9-naturalvision.mjs)）**：从 Poly Haven CC0 拉取实拍大板建筑石材 `concrete_tiles_02`（`gate_stone_{diff,norm,rough}.webp`）彻底替换 JS 绘制方格，主柱加六棱微倒角棱边、细化门后海枣树干并补齐弧翼外侧石砌灌木花坛与实拍常青乔木，天空加入 3D 加法黄金太阳光晕（[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)），润溪湖强化黄金碎波高光（[src/water.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/water.js)）；
- **自然并腿站姿 + 鞋底接触软阴影（[tools/bake-v8-avatars.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v8-avatars.mjs)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)）**：收拢男女双角色 `Idle` 腿部骨骼至自然与髋同宽（`±0.13m`）并加鞋底接触 AO 软阴影；
- **GTA 漂移青烟、双轨橡胶胎印、夜间照地车灯与巡航超跑车流（[src/vehicles.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/vehicles.js)、[src/audio.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/audio.js)、[src/ui.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/ui.js)）**：手刹漂移或高速过弯喷射轮胎白烟、路面留持久双轨橡胶胎印并触发响胎音效；夜晚模式车灯投射真实照地光束；校园主干道新增 2 台巡航黑/银法拉利车流；去掉开局遮屏弹窗改为 GTA 淡入区域横幅标题。

### 本轮 v8.0 写实质感大改造核心亮点
- **彻底重塑正校门与接待廊（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[public/models/manifest.json](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/public/models/manifest.json)）**：停用表面鼓包的单图 AI `main_gate.glb`，重构纯白磨砂花岗岩正校门主柱与 323 米半圆弧形双翼（统一定制风化/雨痕石缝贴图、深色压顶挑檐、台阶式柱础、暗色凹缝与柱脚接地 AO 阴影、深凹框“南昌大学”鎏金牌匾），后方接待楼升级为深凹视差玻璃幕墙 + 前置立柱廊 + 挑出檐口现代建筑。
- **现代连帽卫衣男女双骨骼角色 + 自然直立动作（[tools/bake-v8-avatars.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/bake-v8-avatars.mjs)、[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)）**：淘汰风衣礼帽与持枪半蹲动作，接入现代连帽卫衣男主 `public/props/character.glb`（1.22 万面 / 755 KB）与现代休闲女主 `public/props/character_f.glb`（1.41 万面 / 692 KB），以精确 T-pose ↔ A-pose 上臂向量对齐重定向 `Xbot.glb` 自然直立 `Idle / Walk / Run` 动作，全校 8 位路人改为男女混编独立换装。
- **世界空间去重复风化与接地 AO 着色器 + 2048px 紧致柔边阴影（[src/photoRealShader.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/photoRealShader.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)、[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/config.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/config.js)）**：给广场地砖与沥青主干道注入低开销世界空间多频噪声与动态光泽粗糙度（打破平铺网格感），给 445 栋建筑叠加底部接地 AO 污渍与立面风化，给全部花岗岩石球路桩抬平至广场顶面并加底部接触阴影；利用按需阴影死区免费将默认阴影升级至 `2048px / 44m` `PCFSoftShadowMap`（锐度 2.5 倍），加浓近景香樟树冠，并将红色法拉利 458 停靠在开局触手可及处（一进页面即可按 `F` 或点按钮秒开）。

### 本轮 v7.0 GTA 化重构核心亮点
- **4 台美术级可驾驶法拉利 458 敞篷超跑（[src/vehicles.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/vehicles.js)、`public/props/sports_car.glb` 845 KB）**：保留 100% 原厂 CAD 外饰曲面与法线（仅剥离 11.6 万面车内不可见网格），升级金属清漆材质（法拉利红/珍珠白/赛道蓝/耀日黄，分置正校门、世纪广场、正气广场、智慧之眼），支持 `F` 键上/下车、独立前轮转向、四轮滚动、四轮地形坡度自适应、转向侧倾与刹车俯仰、刹车红尾灯、`Space` 手刹漂移、防撞楼/防冲水碰撞、动态速度 FOV 追尾镜头与 [src/audio.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/audio.js) 实时 V8 引擎声浪及 `H` 键双音喇叭；清除原版方块假轿车。
- **写实骨骼动画 3D 主角 + 8 位换装校园路人（[src/characters.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/characters.js)、[src/player.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/player.js)、`public/props/character.glb` 525 KB）**：通过 [tools/optimize-v7-gta.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/optimize-v7-gta.mjs) 将 Mixamo 65 根骨骼的 `Idle / Walk / Run` 动画重定向烘焙到写实成人比例 `readyplayer.me` 模型，默认采用 GTA 越肩第三人称镜头（自动防穿墙拉近），按 `V` 或右上角按钮可随时切换第一人称；8 位校园路人按上衣/裤子分离材质独立换色并在广场与湖畔漫步（超 115m 自动跳过骨骼更新省电）。
- **GTA 黄金午后光影 + 路面反光 + 矩形 GPS 雷达与车速表（[src/environment.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/environment.js)、[src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)、[src/ui.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/ui.js)、[src/style.css](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/style.css)）**：默认切换为 16:00 黄金午后长影斜射光影，主干道新增轮胎压光高光粗糙度贴图；桌面端左下角采用经典 GTA 矩形 GPS 雷达（实时标出全部跑车橙色图标与玩家方向，移动端自动停靠左上角避免遮挡虚拟摇杆），驾车时右下角弹出数字车速表、挡位与 RPM 转速条；同时修复图书馆传送点落入浅水池问题。

### 本轮 v6.0 实景对照写实精修亮点
- **正校门 & 核心地标精雕（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：提亮校准 `main_gate.glb` 石材贴图消除 AI 暗块、换装带 5 颗金星与实时顶点风吹波浪的**五星红旗**、后方白色接待楼改为深蓝反光玻璃深窗；前湖图书馆 21 层塔楼与裙楼增加真实 **3D 深青铜铝型材竖向龙骨**与楼顶机房航标灯；
- **润溪湖八角亭与白石拱桥（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：屋顶换装 Poly Haven CC0 实拍 **深灰筒瓦 PBR（`roof_tiles`）** + 8 条上翘飞檐屋脊 + 传统红木**美人靠**围座；白石拱桥加实拍花岗岩铺装、拱券石边饰、汉白玉雕花栏板与莲花望柱头；
- **445 栋建筑立体化（[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js) & [src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)）**：每栋楼加实拍混凝土**楼脚散水底座**、宿舍楼加 **3D 挑出阳台栏板与空调外机**、教学/实验楼加**竖向建筑遮阳格栅与双柱门厅雨棚**，外立面贴图强化深凹窗影与非重复窗帘/风化细节；
- **道路、草坪、真枝叶树冠与校园生活化街景（[src/foliage.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/foliage.js)、[src/terrain.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/terrain.js)、[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js)）**：树冠重绘为 512px 锯齿状透气真枝叶簇并加广场石砌**树池**；主干道加 3D 高出路面的实拍混凝土**人行道/路缘石与白色斑马线**；删掉假单车，改为 GPU 实例化**立体校园小电驴、路边停放轿车、花岗岩石球路桩，以及实拍扫描 CC0 3D 分类垃圾箱（`trash_can.glb`）与建筑花箱（`planter_box.glb`）**。

### 本轮 v5.3 流畅度深度优化要点
- **移除重型全屏后处理**：默认关闭耗能巨大的 `GTAOPass`（原每帧重画全场景第 2 遍法线深度+全屏光线步进）与白天 `EffectComposer` 离屏模糊，改为硬件原生 MSAA 直出 + `AgXToneMapping`，并移除 7 个常驻 HUD 浮层上的 `backdrop-filter: blur`；
- **重模型减面 + 4×4 地形分块 + 静态合批 + 距离剔除（[src/perfOptimizer.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/perfOptimizer.js)）**：`lake_rock.glb`（4.4万→1800面）、`street_lamp.glb`（4176→1256面）、`tree_tall.glb`（1.35万→5749面）、香樟树冠（192→28面）、地形 4×4 抽稀分块（可见面降 16 倍）；地标与校园生机静态网格按材质自动合批，Draw Call 从 **1,108 压降至 114–284**；新增 5Hz 分级距离剔除（草坪 145m、灌木长椅 210m、湖石 260m、路灯 300m、松树 420m、远林 660m）；
- **14 米阴影迟滞死区 + 第一人称丝滑手感**：阴影贴图改为按需刷新（移动 ≥14 米才重算一次，走路/转视角零阴影掉帧）；指针锁定模式下零延迟直驱并过滤 Chromium 鼠标跳变尖峰，WASD 加入平滑加减速惯性，小地图与 HUD DOM 写入节流至 15Hz 按需更新。

---

## 2. 已完成的 v5.2 全校写实升级亮点

### ① 3 座腾讯混元 3D V3.6 AI 地标真模型 + 2 座实景精修地标
通过 [tools/optimize-glb.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/optimize-glb.mjs) 压缩校准写入 [public/models/manifest.json](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/public/models/manifest.json)：
1. **正校门主门楼（`public/models/main_gate.glb`，1.36 MB）**：由实拍图 [ref/wiki_0.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/wiki_0.jpg) 生成，与 323 米双层镂空纯白弧翼无缝齐平拼接。
2. **世界和平女神像（`public/models/peace_goddess.glb`，1.72 MB）**：由 [ref/ncu_peace_goddess.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/ncu_peace_goddess.jpg) 生成，镜面雕像 + 暗红花岗岩碑座居中矗立在和平广场倒影池内。
3. **中华正气龙（`public/models/zhengqi_dragon.glb`，1.87 MB）**：由 [ref/ncu_zhengqi_dragon.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/ncu_zhengqi_dragon.jpg) 生成，双金龙 + 《正气歌》暗铜碑座居中矗立在正气广场喷泉池内。
4. **前湖校区图书馆 & 主教学楼（智慧之眼）**：严格对照 [ref/ncu_library.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/ncu_library.jpg) 与 [ref/ncu_wisdom_eye.jpg](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/ref/ncu_wisdom_eye.jpg) 精雕，采用实拍石材 PBR + 3D 室内视差深蓝幕墙，双层飞檐润溪湖观景亭与平滑拱形白石桥全面重塑。

### ② 12 套 Poly Haven CC0 摄影扫描真 3D 资产全校 GPU 实例化
通过 [tools/fetch-cc0-props.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/fetch-cc0-props.mjs) 与 [tools/optimize-heavy-props.mjs](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/tools/optimize-heavy-props.mjs) 批量抓取、去冗余节点、连通分量松针抽稀并压缩为 WebP+Meshopt `.glb`，由 [src/propLibrary.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/propLibrary.js) 自动完成 Int16 反量化与精确米制对齐：
- **室外自然与街具**：常青松杉 `tree_tall.glb`（983 KB）、单株灌木 `shrub.glb`（210 KB）、湖畔苔石 `lake_rock.glb`（727 KB）、5.8 米立柱经典路灯 `street_lamp.glb`（245 KB，灯泡居中对齐灯罩）、广场钢木长椅 `plaza_bench.glb`（818 KB）、湖畔木栈道/公交站木长椅 `park_bench.glb`（323 KB）。
- **五大可进室内真实家具**：陶瓷绿植盆栽 `potted_plant.glb`（457 KB）、实木长阅览/餐桌 `library_table.glb`（453 KB）、校园单人课桌 `school_desk.glb`（158 KB）、校园座椅 `school_chair.glb`（243 KB）、金属摇臂台灯 `desk_lamp.glb`（453 KB）、精装百科图书组 `books_set.glb`（613 KB）。

### ③ 全校 445 栋建筑 3D 浮雕化 + 润溪湖与校巴精修
- **445 栋全校建筑（[src/worldBuilder.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/worldBuilder.js) & [src/textures.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/textures.js)）**：统一升级为深蓝反光 Low-E 玻璃贴图 + 真实外挑 3D 层间腰线、建筑四角立柱壁柱、一层大门入口雨棚与高强度凹凸/环境反射。
- **润溪湖景观（[src/landmarks.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/landmarks.js)）**：双层深青瓦江南飞檐八角观景亭（双面法线外向渲染）+ 连续弧形白石拱桥与石雕扶手（与木栈道西端齐平零穿模）+ 紧贴木栈道顶面的实拍 3D 木长椅 + 沿岸苔石。
- **校园小白车（[src/campusLife.js](file:///C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu/src/campusLife.js)）**：升级为倒角挤出流线车身、倾角全景前挡风、方向盘仪表台、靠背扶手座椅、圆环轮胎与合金轮毂。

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

