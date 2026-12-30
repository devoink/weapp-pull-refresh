# 下拉刷新组件

按给定的 Pull To Refresh 视觉封装的微信小程序组件，同一套代码可在 **WebView** 和 **Skyline** 下使用。

## 效果

| 下拉中 | 松开刷新 | 正在刷新 | 刷新成功 | 刷新失败 |
| --- | --- | --- | --- | --- |
| <img src="https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/docs/images/pull.png" width="160" alt="下拉中"> | <img src="https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/docs/images/release.png" width="160" alt="松开刷新"> | <img src="https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/docs/images/loading.png" width="160" alt="正在刷新"> | <img src="https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/docs/images/done.png" width="160" alt="刷新成功"> | <img src="https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/docs/images/fail.png" width="160" alt="刷新失败"> |

箭头完整露出后，随下拉距离由朝下转为朝上。以上为 WebView，使用[深色配色](#颜色)；Skyline 下外观一致：

<img src="https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/docs/images/skyline.png" width="200" alt="Skyline 下正在刷新">

## 安装

```bash
npm i weapp-pull-refresh
```

然后在微信开发者工具中执行「工具 → 构建 npm」。

使用 Skyline 时，还需要在 `project.config.json` 的 `setting` 中设置 `"compileWorklet": true`，否则跟手动画不会生效。

## 使用

页面 JSON：

```json
{
  "usingComponents": {
    "pull-refresh": "weapp-pull-refresh/pull-refresh/index"
  }
}
```

页面 WXML：

```xml
<pull-refresh id="refresher" height="100%" bind:refresh="onRefresh">
  <view wx:for="{{list}}" wx:key="id">{{item.text}}</view>
</pull-refresh>
```

页面 JS：

```js
Page({
  onRefresh() {
    fetchList().then(() => {
      this.selectComponent('#refresher').finish()
    }).catch(() => {
      this.selectComponent('#refresher').fail()
    })
  }
})
```

组件自己维护 `refresher-triggered`。刷新结束必须调用 `finish()` 或 `fail()`，指示器才会进入完成态并收回。

使用 TypeScript 时，可以引入实例和事件的类型：

```ts
import type { PullRefreshInstance } from 'weapp-pull-refresh'

const refresher = this.selectComponent('#refresher') as PullRefreshInstance
refresher.finish()
```

## 配合 AI 使用

把下面这段发给 Cursor、Claude Code 等 AI 工具即可，不需要提前安装依赖：

```text
阅读下面的文档，按其中的步骤给我的微信小程序页面接入下拉刷新。

文档：https://raw.githubusercontent.com/devoink/weapp-pull-refresh/main/skills/weapp-pull-refresh/SKILL.md
页面：<填页面路径>
```

项目里长期使用时，可以把它安装为 skill，之后涉及下拉刷新时 AI 会自动参考：

```bash
npx skills add devoink/weapp-pull-refresh
```

无法访问 GitHub 时，安装依赖后让 AI 阅读 `node_modules/weapp-pull-refresh/skills/weapp-pull-refresh/SKILL.md`，内容与所装版本对应。

## 状态

| 状态 | 图标 | 文案 |
| --- | --- | --- |
| pull | 向下箭头 | 下拉刷新 |
| release | 向上箭头 | 松开刷新 |
| loading | 旋转圆环 | 正在刷新 |
| done | 圆形勾号 | 刷新成功 |
| fail | 圆形叉号 | 刷新失败 |

图标文字贴着刷新区底部，跟随列表移动。刷新区高度 = `paddingTop` + 图标文字高度 + `paddingBottom`，默认 `10 + 20 + 10 = 40px`，下拉超过这个高度即可松手刷新。继续下拉时，多出的空间留在图标文字上方。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| height | String | `100%` | 滚动区域高度，父节点需要有确定高度 |
| enabled | Boolean | `true` | 是否开启下拉刷新 |
| paddingTop | Number | `10` | 图标文字到刷新区顶部的边距，单位 px |
| paddingBottom | Number | `10` | 图标文字到刷新区底部的边距，单位 px |
| threshold | Number | `0` | 触发刷新的下拉距离，单位 px。`0` 表示等于刷新区高度；设得更大时，刷新区一并增高，多出部分加在上方 |
| background | String | `transparent` | 整个组件的底色，即列表后面露出的颜色。默认透明，显示页面背景 |
| refresherBackground | String | 同 background，即 `transparent` | 下拉时顶部露出区域的底色，需要与列表区不同时再设置 |
| minLoadingDuration | Number | `0` | “正在刷新”至少显示多久，单位 ms。请求很快时可设为 `400` 左右，避免一闪而过 |
| doneDuration | Number | `1000` | 成功态停留时间，单位 ms |
| failDuration | Number | `800` | 失败态停留时间，单位 ms |
| lowerThreshold | Number | `50` | 列表滚到距底部多远时触发 `scrolltolower`，单位 px，用于上拉加载更多 |
| showScrollbar | Boolean | `false` | 是否显示滚动条 |
| enableBackToTop | Boolean | `true` | 列表快速回到顶部：iOS 点击状态栏，安卓双击标题栏（Skyline 下仅 iOS 支持） |
| scrollType | String | Skyline 下默认 `list` | Skyline `scroll-view` 的 `type` |
| pullText / releaseText / loadingText / doneText / failText | String | 见上表 | 各状态文案 |
| textColor | String | `#888888` | 提示文字颜色 |
| iconSize | Number | `20` | 箭头、loader、完成、失败图标的边长，单位 px |
| iconColor | String | `#888888` | 图标主色 |
| iconTrackColor | String | `rgba(136, 136, 136, 0.3)` | loader 轨道颜色 |
| debug | Boolean | `false` | 调试用，给刷新区、图标文字、列表区加底色并标注实测高度 |

### 颜色

默认背景透明、图标和文字为中性灰，深色和浅色页面都能直接用。效果图里的深色配色这样设置：

```xml
<pull-refresh
  id="refresher"
  background="#111111"
  icon-color="#ffffff"
  icon-track-color="#555555"
  bind:refresh="onRefresh"
>
  <!-- 列表内容 -->
</pull-refresh>
```

从 0.1.x 升级时，如果没有设置过颜色，加上这三项即可保持原来的外观。

### 图标

默认图标是四个独立组件，内部按 32px 设计稿等比缩放：

| 组件 | 作用 | 主要属性 |
| --- | --- | --- |
| `ptr-arrow` | 下拉 / 松开箭头 | `size`、`color`、`direction`（`down` / `up`） |
| `ptr-loader` | 刷新中圆环 | `size`、`color`、`trackColor` |
| `ptr-done` | 刷新成功勾号 | `size`、`color` |
| `ptr-fail` | 刷新失败叉号 | `size`、`color` |

页面替换某一个图标时，先在页面 JSON 里引入自定义组件，再通过抽象节点接入：

```json
{
  "usingComponents": {
    "pull-refresh": "weapp-pull-refresh/pull-refresh/index",
    "my-arrow": "/components/my-arrow/index"
  }
}
```

```xml
<pull-refresh id="refresher" generic:ptr-arrow="my-arrow" icon-size="40">
  <view wx:for="{{list}}" wx:key="id">{{item.text}}</view>
</pull-refresh>
```

自定义图标组件需要实现对应默认组件的属性。真实下拉时，箭头由外层容器逐帧旋转，传入的 `direction` 始终是 `down`，自定义箭头按朝下绘制即可；只有调试用的 `preview()` 会传 `up`。未替换的节点继续使用内置默认实现。

## 事件

| 事件 | 说明 |
| --- | --- |
| refresh | 下拉超过阈值并松手后触发，此时应开始请求 |
| pulling | 下拉过程，`detail: { dy, state }` |
| restore | 刷新复位 |
| abort | 刷新中止 |
| done | 调用 `finish()` 后进入成功态 |
| fail | 调用 `fail()` 后进入失败态 |
| scroll | 滚动 |
| scrolltolower | 触底 |

## 方法

| 方法 | 说明 |
| --- | --- |
| finish({ duration, success }?) | 刷新成功，展示完成态后收回；`success: false` 等同于调用 `fail()` |
| fail({ duration }?) | 刷新失败，短暂停留后收回 |
| trigger() | 主动打开刷新态并触发 `refresh` 事件 |
| preview(state) | 调试用，预览 pull / release / loading / done / fail。预览盖在列表上方，背景透明时会与列表重叠 |
| clearPreview() | 关闭预览 |

## Skyline / WebView 兼容说明

- Skyline 使用 `scroll-view` 原生 `refresher-*`；WebView 不用原生下拉，手势和动画都在 `pull.wxs` 里处理。原因是 WebView 原生下拉按每次移动累加并向上取整：阻尼很弱，没有距离上限，手指按住时的细微抖动还会让列表自己往下走。
- 刷新节点写在组件内部，页面侧只放列表内容。
- Skyline 下自动把 `scroll-view` 设为 `type="list"`。列表项应作为组件的直接子节点，不要再包一层大容器，否则按需渲染会退化。
- 图标和文字的跟手动画逐帧运行在视图层，不经过 `setData`：WebView 用 WXS 事件响应（`pull.wxs`），Skyline 用 worklet（`index.ts` 的 `_applyWorkletStyles`）。两处的动画参数需保持一致。
- **Skyline 必须开启 worklet 编译**：在 `project.config.json` 的 `setting` 中设置 `"compileWorklet": true`，否则跟手动画和“松开刷新”状态不会生效，控制台会有警告。
- WebView 的下拉距离由手指实际位移换算，跟手比例为 `0.52 × (1 - 列表位移 / 可视高度)²`，用于对齐 Skyline 的原生回弹。可在 `pull.wxs` 顶部调整 `PULL_RATIO`（起始跟手比例，默认 `0.52`）和 `TOUCH_SLOP`（开始下拉前忽略的移动距离）；Skyline 的原生阻尼无法调整，改了前者两端手感会不一致。`pulling` 事件的 `dy` 是列表实际移动的距离。
- WebView 下列表外层会多包一层 `view`，下拉时移动的是它；Skyline 下没有这一层。
- pull / release 等状态切换仍走 JS，只在状态变化时 `setData`。
- Skyline 在圆角元素上要求四边 `border-color` 一致，所以 loading 圆环在 Skyline 下改用两个整圆叠加绘制。
- WebView 触发刷新时可能不会自动回顶，组件会先把 `scroll-top` 置 `0`。
- 惯性滚动到顶部时直接停住，不会触发刷新，也不会露出刷新区；只有手指下拉才会触发。为此 WebView 下关闭了边界回弹，Skyline 下只在惯性阶段关闭。
- Skyline 页面需要 `navigationStyle: custom`，并配置 `renderer: skyline`。

## 开发

```bash
npm install
npm run dev     # 监听 src，自动编译并同步到示例项目
```

首次打开前先执行一次 `npm run dev` 或 `npm run build`，再用微信开发者工具打开本项目根目录。调试基础库建议 `3.8.12` 及以上；Skyline 页需要打开「详情 → 本地设置 → 开启 Skyline 渲染调试」。示例项目不需要执行「构建 npm」。

```
src/                 组件源码
  pull-refresh/      下拉刷新组件
  ptr-arrow/         箭头图标
  ptr-loader/        加载图标
  ptr-done/          完成图标
  ptr-fail/          失败图标
  types.d.ts         对外类型
example/             示例小程序，含 WebView 和 Skyline 两个页面
skills/              供 AI 工具使用的 skill
scripts/build.js     构建脚本
docs/images/         README 截图
miniprogram_dist/    编译产物，发布到 npm 的内容
```

`npm publish` 前会自动编译。产物不做压缩：压缩工具（如 terser 的默认配置）可能删掉 `'worklet'` 指令，导致 Skyline 动画失效；代码压缩交给使用者上传小程序时由开发者工具完成。

## 许可证

[MIT](./LICENSE)
