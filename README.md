# 霓虹黑洞吞噬

一个零依赖的网页爽游：你控制黑洞吞噬碎片、能量球、小行星，逐步长大到可以吃掉行星和恒星。

## 开玩方式

### 方式 1
直接用浏览器打开 `index.html`

### 方式 2
在当前目录运行：

```powershell
.\start-local.ps1
```

然后打开 `http://localhost:8000`

## GitHub Pages 发布

这是纯静态网页，不需要打包，不需要构建，直接用 GitHub Pages 就能发布。

### 需要上传的文件

```text
index.html
styles.css
game.js
.nojekyll
```

### 最短发布步骤

1. 在 GitHub 新建一个仓库
2. 把这个项目文件上传到仓库根目录
3. 打开仓库的 `Settings`
4. 进入 `Pages`
5. 在 `Build and deployment` 里选择：
   Source: `Deploy from a branch`
6. 选择分支：
   Branch: `main`
   Folder: `/ (root)`
7. 保存后等待几十秒到几分钟
8. GitHub 会生成公开地址

### 地址长什么样

- 普通仓库通常是：`https://你的用户名.github.io/仓库名/`
- 如果仓库名刚好是 `你的用户名.github.io`，地址通常就是：`https://你的用户名.github.io/`

### 这个项目为什么适合 GitHub Pages

- 没有后端
- 没有构建步骤
- 只有静态文件
- 相对路径已经可直接发布

## 操作

- 鼠标移动：主控制方式
- 触摸拖动：手机/平板可玩
- `W` `A` `S` `D`：辅助微调
- `R`：失败后快速重开

## 玩法提示

- 开局先吞小型目标
- 体型不够大时，碰到更大的天体会直接坍缩
- 连续吞噬会提高倍率，越顺越爽
