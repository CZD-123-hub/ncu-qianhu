# 前湖实景核对记录

本轮以现有逐秒航拍帧、固定机位与校方公开资料核对。视频和本机截帧仅留在本地。标注为估算的内容需要行人视角、现场尺寸或平面图复核。

| 区域 | 证据 | 当前处理与待确认项 |
| --- | --- | --- |
| 校门 | 00:18 棕榈花带、两侧道路、岗亭 | 保留前版分流和岗亭碰撞，补低花带。单株位置未实测 |
| 图书馆前庭与校训墙 | 04:46、04:52、04:56 | 核对红道、植被、广场。保留既有双通道和校徽花坛，新增树距和标线间距为估算 |
| 白帆体育场 | 01:40 端区、看台与灯架 | 红色跑道、绿色外沿、灯组。分道按标准尺寸近似，不能用作测绘 |
| 宿舍区 | 02:12 屋面、窗格 | 细化光伏支架。样板间为示意，不对应具体寝室 |
| 水岸 | 02:23、05:12 可见道路、绿岸与步道 | 保留既有岸线，新增季节变化。湖岸分层步道和各桥端位置仍需定位 |
| 图书馆内部 | [校方开放通知](https://www.ncu.edu.cn/info/1046/224041.htm) | 五楼有学科文献阅览室。电梯、书柜、入口和座位布局为示意 |
| 南院 | [四季风物忆校园](https://www.ncu.edu.cn/info/1050/12711.htm) | 暂保留既有广场和教学楼位置，新增步行路线。缺建筑四面和入口近照 |

后续照片按拍摄年代、方向、来源及可确认的对象归档。优先补 [学校实景地图入口](https://iec.ncu.edu.cn/xysh/dcxy.htm)、[校门至外经桥摄影](https://news.ncu.edu.cn/mtnd/784d2f3a7f7f44fca55db090f0dd7b11.htm) 和 [校内花木资料](https://news.ncu.edu.cn/dmnd/5efb19b2ddc343f7ae0d55c9d2c4ffaf.htm) 的行人机位。旧版全景与较新航拍不同的区域应分开标注。

## 测试入口

- 主门、红道和白帆体育场用 `?cam=main_gate`、`?cam=red_path`、`?cam=stadium` 检查。室内可用 `?interior=library`、`?interior=classroom`、`?interior=canteen`、`?interior=dorm`、`?interior=gym` 直接进入。
- 门口向前走即可进出。V 或相机按钮切换视角，R 或就座按钮起坐。大厅电梯在进馆后左后方，走进轿厢停留后换层。宿舍走廊末端可进样板间。E 或情境按钮取餐、用餐、还餐盘、拿球和投篮。
- 先执行 `npm run build`，然后运行 `node tools/verify-athletics.mjs`。安装 Playwright 和 Chromium 后依次运行 `node tools/verify-route.mjs`、`node tools/verify-passages.mjs`、`node tools/verify-crowd.mjs` 和 `node tools/verify-guidance.mjs`。本轮使用本机已有的 Playwright 模块和 Chromium，未将本机路径写入项目源码。

## v60 取景依据

门窗按模拟器外墙和朝向估算，取景来自校园模型。图书馆一楼取西侧，五楼示意区取东侧。窗位、视野和立面距离仍待同机位实拍核对。
