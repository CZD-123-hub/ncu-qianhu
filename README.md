# 南昌大学 · 前湖校区 3D 校园漫游

基于真实地理高程（DEM）、OpenStreetMap 路网水系与高清卫星图建筑轮廓构建的**纯步行写实 3D 校园漫游网页应用**，支持手机与电脑浏览器点开即玩、零安装零费用。

- **线上永久公网地址**：**https://ncu-qianhu.pages.dev/**
- **开发与多 Agent 协作说明**：请阅读 **[DEVELOPMENT.md](./DEVELOPMENT.md)** 与 **[AGENTS.md](./AGENTS.md)**
- **历史版本与交接日志**：见 **[HANDOFF.md](./HANDOFF.md)**

## 核心亮点

- **4260 亩全校可走**：真实地形起伏（来龙山/仪凤山、前湖/润溪湖/龙腾湖）、445 栋实拍建筑立面 PBR 校舍、360° 红谷滩 CBD 城市天际线与梅岭远山。
- **11 大精细建模核心地标**：正校门（323m 弧形门楼）、和平女神广场、校训文化墙（格物致新·厚德泽人）、前湖校区图书馆（21 层）、正气广场（92m 圆形下沉广场 + 中华正气龙）、智慧之眼（主教学楼）、润溪湖八角观景亭/防腐木栈道/白石拱桥、白帆体育场、综合体育馆、学生食堂、学生宿舍区（修贤园）。
- **5 处可进入室内**：图书馆大厅/阅览区、教学楼走廊/阶梯教室、学生食堂、综合体育馆室内球场、宿舍楼一层公共大厅与走廊。
- **零穿墙 & 实踩台阶物理**：Rapier3D WASM 物理碰撞 + 2D OBB 硬兜底 + 全校台阶/圆台/抛物线拱桥/室内讲台精确落脚。
- **写实 6 态人体动作与光影**：真实步频走/跑/跳/落地缓冲、分材质脚步声、10:12 侧顺光双级阴影、单反真树叶 PBR、实时平面水面倒影、昼夜与 4 种天气及拍照模式。

## 本地运行

```bash
npm ci                              # 安装依赖
npm run dev                         # 本地开发预览（支持局域网手机访问）
npm run build                       # 构建生产版到 dist/
npx vite preview --port 4173 --host # 预览生产版
```

## 自动线上更新（Cloudflare Pages）

本仓库已配置 GitHub Actions（[`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)）：在 GitHub 仓库 Secrets 中添加 `CLOUDFLARE_API_TOKEN` 后，任何终端或手机端聊天框 Agent 只需将改动 `git push origin main`，即可自动构建并发布到 **`https://ncu-qianhu.pages.dev/`**。详细配置与其他手动部署方式请见 **[DEVELOPMENT.md](./DEVELOPMENT.md)**。
