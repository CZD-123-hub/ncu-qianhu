---
name: ncu-campus-life
description: 南昌大学前湖校区模拟器人物行为。用于排查 NPC 互等、穿人、行走滑步、长椅反坐、室内寻路、读者上下楼、就座及桌面物品接触。纯画质对照使用 ncu-realism-audit。
---

# 前湖人物行为

按项目 AGENTS.md 确认任务范围。先复现一名角色的完整行程和一个相邻角色的反应。记录时间、天气、第一或第三人称、目标、当前位置与状态切换原因。

## 确定问题所在

- 室外查 src/characters.js 的活动范围、原路线、速度和横向偏移。使用帧开始快照，避免前一个人的更新改变后一个人的先后判断。区分已进入路口者、等待者和跟随者。长等候优先权离开路口或离屏时要回收。不要仅提高速度来掩盖死锁。
- 室内查 src/routines.js、src/roomMap.js、src/publicRooms.js 与 src/stairRoute.js。楼梯在平台换向，平地绕行要考虑玩家和已移动的椅子。检查挡路、侧移让开、恢复、离屏再进入时的身份、方向和楼层。
- 反坐先比较骨盆、膝盖前向与靠背法向。依次检查接近、转身、落座、坐稳、起身、离开和座位释放。书、手机、电脑用世界坐标比较底面与桌面，分别检查手、视线、屏幕和椅背。区分骨骼姿态、道具锚点和碰撞体问题。

## 选择回归

- 对向或四向交会运行 node tools/verify-v156.mjs、node tools/verify-v159.mjs。长队斜交运行 node tools/verify-v160.mjs。对比晴雨、不同帧步、反向遍历、最小中心距、完成率与队尾进度。起步至通过耗时和静止等待时间分开报告。
- 构建后按需运行 node tools/verify-reader-trip.mjs、node tools/verify-study-contact.mjs、node tools/verify-crowd.mjs、node tools/verify-routines.mjs。连续进出检查 node tools/verify-continuity.mjs。
- 每次至少复看相关动作前后两个状态，标明模拟覆盖的人数与场景。保留未覆盖的反例，例如持续补充双向长队。交接写明可重现条件、修复位置和仍可能出错的状态。
