---
name: weapp-pull-refresh
description: 在微信小程序中接入、配置或排查 weapp-pull-refresh 下拉刷新组件（兼容 Skyline 与 WebView）。当用户要给原生微信小程序的列表页加下拉刷新、自定义刷新动画或图标，或遇到该组件不收回、Skyline 下动画不跟手等问题时使用。Use when adding or debugging pull-to-refresh in a WeChat Mini Program with weapp-pull-refresh.
---

# weapp-pull-refresh

微信小程序原生组件。组件内部自带 `scroll-view`，列表内容直接写在组件标签里。

完整的属性、事件和方法见 `node_modules/weapp-pull-refresh/README.md`，使用下文没有列出的接口前先查阅，不要猜测属性名。

## 接入步骤

1. 安装：`npm i weapp-pull-refresh`，然后提醒用户在微信开发者工具中执行「工具 → 构建 npm」。
2. 页面用到 Skyline 时，确认 `project.config.json` 的 `setting.compileWorklet` 为 `true`。
3. 在页面 JSON 中注册，WebView 和 Skyline 页面写法相同：

```json
{
  "disableScroll": true,
  "usingComponents": {
    "pull-refresh": "weapp-pull-refresh/pull-refresh/index"
  }
}
```

4. 页面 WXML：

```xml
<view class="page">
  <pull-refresh id="refresher" height="100%" bind:refresh="onRefresh" bind:scrolltolower="onLoadMore">
    <view class="item" wx:for="{{list}}" wx:key="id">{{item.text}}</view>
  </pull-refresh>
</view>
```

```css
page, .page { height: 100%; }
```

5. 页面 JS，成功和失败都必须通知组件：

```js
Page({
  data: { list: [] },

  async onRefresh() {
    const refresher = this.selectComponent('#refresher')
    try {
      this.setData({ list: await fetchList() })
      refresher.finish()
    } catch (err) {
      refresher.fail()
    }
  }
})
```

TypeScript 项目：`import type { PullRefreshInstance } from 'weapp-pull-refresh'`，再用 `as PullRefreshInstance` 断言 `selectComponent` 的结果。

## 必须遵守

- 每次 `refresh` 事件后都要调用 `finish()` 或 `fail()`，否则会一直停在“正在刷新”。
- 组件的父节点必须有确定高度，或给 `height` 传具体值，如 `height="{{bodyHeight}}px"`。
- 不要在组件外面或里面再套一层纵向 `scroll-view`。
- 不要同时开启页面的 `enablePullDownRefresh`，也不要用 `onPullDownRefresh` / `wx.stopPullDownRefresh`。
- 触底加载用组件的 `bind:scrolltolower`。滚动发生在组件内部，页面的 `onReachBottom` 和 `onPageScroll` 不会触发。
- Skyline 下列表项要作为组件的直接子节点，不要再包一层容器，否则按需渲染会退化。
- 不要自己维护 `refresher-triggered`；主动刷新调用 `refresher.trigger()`，它也会触发 `refresh` 事件。

## 常用定制

- 颜色：`background`、`refresher-background`、`text-color`、`icon-color`、`icon-track-color`。默认背景透明、图标和文字为中性灰，深浅页面通用，一般不用设置
- 时长：`min-loading-duration`（“正在刷新”最短显示时间，默认 0）、`done-duration`、`fail-duration`，单位都是 ms
- 尺寸：`icon-size`、`padding-top`、`padding-bottom`，单位都是 px，传数字
- 文案：`pull-text`、`release-text`、`loading-text`、`done-text`、`fail-text`
- 替换图标：抽象节点 `generic:ptr-arrow`、`generic:ptr-loader`、`generic:ptr-done`、`generic:ptr-fail`，自定义组件要实现对应默认组件的属性，详见 README

## 排查

| 现象 | 检查 |
| --- | --- |
| 找不到组件 | 是否执行过「构建 npm」；路径是否为 `weapp-pull-refresh/pull-refresh/index` |
| 一直停在“正在刷新” | 请求的成功、失败分支是否都调用了 `finish()` / `fail()`；`id` 是否和 `selectComponent` 一致 |
| 拉不动或列表不滚动 | 父节点是否有高度；是否嵌套了 `scroll-view`；`enabled` 是否为 `true` |
| Skyline 下箭头不跟手、不显示“松开刷新” | `compileWorklet` 是否开启；构建工具压缩时是否删掉了 `'worklet'` 指令（terser 需设 `compress.directives: false`） |
| “正在刷新”一闪而过 | 请求太快，设置 `min-loading-duration="{{400}}"`，不要在业务代码里加延时 |
| 从 0.1.x 升级后背景或图标颜色变了 | 0.2.0 起默认背景透明、图标为中性灰；要保持原样，设置 `background="#111111" icon-color="#ffffff" icon-track-color="#555555"` |
| 需要看刷新区和列表的实际高度 | 临时加上 `debug="{{true}}"`，排查完移除 |
