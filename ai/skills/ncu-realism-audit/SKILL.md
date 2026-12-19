---
name: ncu-realism-audit
description: 前湖校区模拟器真实感及发布前验收。对比电脑和手机固定机位、检查穿模悬空、建筑比例、反坐和道具接触、镜头跳变及性能回退。适用于巡检或验收，不自动取得修改或上线权限。
---

# 前湖真实感验收

从项目根目录读取 AGENTS.md、KNOWN_ISSUES.md 和待验收差异。只读审查时不改代码、不部署。已有截图缺少版本或参数时标为不可直接比较。

## 取证

- 基线和候选固定提交、天气、时间、视角、画质、设备像素比和窗口尺寸。保留两套产物，避免相同机位文件覆盖。根目录运行 npm run build 后记录入口文件和退出码。检查单文件大小限制。
- 用 tools/ci-screenshots.mjs 中的实际 file 名选择 QA_VIEWS，多个名称以逗号分隔。QA_MOBILE=1 为手机模拟，QA_MOBILE=0 为桌面。两次分别运行 node tools/ci-screenshots.mjs，查看 .ci-shots/phone 和 .ci-shots 的图像及统计。测试后恢复原环境变量。QA_LIVE_URL 只用于明确支持该变量的脚本。
- 建筑对比正面、背面、近远切换及竖屏四角。地面检查脚底、台阶、池边、护栏和长椅。室内检查门槛连续帧、相机复位、坐姿和手部接触。需要定位时分别阅读 ncu-campus-reconstruction 或 ncu-campus-life。无报错不足以证明视觉正确。

## 验收表

逐项记录「位置与复现条件｜预期｜实测｜证据路径｜严重程度｜待确认」。优先报告无法进入、穿墙陷地、路径中断、遮挡及相机突跳。用 node tools/verify-ground-contact.mjs 核查地面相关约束，构建后按需运行 node tools/verify-thresholds.mjs 和 node tools/verify-continuity.mjs。

统计绘制调用、三角形与帧耗时分别列出，给出基线和候选。记录冷启动和稳定运行的差别。没有真机测试时明确标注模拟，不推断功耗、温升或帧率。未运行的检查写明原因。只有任务涉及发布时才按 AGENTS.md 核验远端提交、构建、截图与正式站脚本。
