---
name: ncu-campus-reconstruction
description: 南昌大学前湖校区 3D 模拟器实景还原。用于从照片、航拍帧、地图和固定机位校准建筑立面、道路连通、水岸、植被分布或地面尺度。单纯人物行为请用 ncu-campus-life。
---

# 前湖实景还原

从仓库根目录操作。先查 AGENTS.md、CAMPUS_REFERENCE.md 及 HANDOFF.md 中最近一次相同地标记录。按用户要求区分只调查、制订计划和实施。

## 对照方法

1. 建立证据表，记录来源、拍摄方向、像素尺寸或时间码、可见特征、遮挡和置信度。ref/ncu_library.jpg 是湖岸视角。已有航拍 04:42、04:43、04:44 分别可用于西墙、转角和北幕墙。先确认本机确有素材，手机环境可能没有 .ci-shots/drone。只读到文字时标为历史记录。未经许可不把原片或商业图片加入发布包。
2. 从 src/config.js 取实地锚点和固定机位。先检查第一人称眼高、朝向、俯仰、宽高比及垂直视角，再调整几何。相机朝向用 YXZ 顺序，图书馆入口局部 +Z 对应世界 +X，局部 +X 对应世界 -Z。勿把航拍像素差直接换算为米。
3. 对照同一组屋顶角、窗带两端、基座或路口。用相机投影后的标准坐标计算像素位置，横向 (1+x)W/2，纵向 (1-y)H/2。记录每点偏差、均方根误差以及未参加调整的另一视角。仅有单图时保留深度不确定性。不同点集分开报告。
4. 建筑先核对 src/landmarks.js、src/libraryFacade.js 与远近模型是否重复。道路先核对 src/campusAxis.js 与实际行走连通。按项目规则同步碰撞、台面和地面高度。仅调整立面时复查入口及背面，不用改镜头掩盖穿插。

## 验证与交付

图书馆可运行 node tools/verify-library-facade.mjs 和 node tools/verify-v160.mjs。后者含西墙窗带历史约束，变更证据时保留旧对照。构建后运行 node tools/verify-shore-photo.mjs、node tools/verify-tower-corner.mjs，检查站位安全、手机取景和转头复位。按改动选取 library_west、library_return、library_north、library_corner 与湖岸同机位。输出可核实变化、估算项及下一张最有用的参考照片方向。实施时更新 CAMPUS_REFERENCE.md。
