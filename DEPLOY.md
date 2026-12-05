# GitHub Pages 发布说明

本项目是纯静态站点，不需要 Node.js 构建、数据库或服务器。

## 建议仓库

`nnnnailongggg/werewolf-characters`（新建为 Public 仓库）

## 发布步骤

1. 在 GitHub 新建名为 `werewolf-characters` 的 **Public** 仓库。
2. 将本项目压缩包内的文件和文件夹全部上传到仓库根目录；确保 `index.html` 位于根目录。
3. 打开仓库 `Settings → Pages`。
4. 在 `Build and deployment` 中选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/ (root)`，保存。
6. 等待 GitHub Pages 部署完成。

仓库所有者和仓库名与上方一致时，预期地址为：

`https://nnnnailongggg.github.io/werewolf-characters/`

这是预期地址，只有 Pages 成功部署后才会正式可用。

## 更新内容

后续只需修改 `data/roles.json` 或 `data/sources.json` 并提交到 `main`，GitHub Pages 会自动更新。页面代码无需因新增角色而改动。
