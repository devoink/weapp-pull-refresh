/** 刷新状态：下拉中 / 松开刷新 / 刷新中 / 成功 / 失败 */
export type RefreshState = 'pull' | 'release' | 'loading' | 'done' | 'fail'

export interface FinishOptions {
  /** 结果停留时间，单位 ms，默认取属性 doneDuration；success 为 false 时取 failDuration */
  duration?: number
  /** 传 false 等同于调用 fail() */
  success?: boolean
}

export interface FailOptions {
  /** 失败态停留时间，单位 ms，默认取属性 failDuration */
  duration?: number
}

/** 组件实例上可调用的方法 */
export type PullRefreshMethods = {
  /** 刷新成功，展示完成态后收回 */
  finish(options?: FinishOptions): void
  /** 刷新失败，短暂停留后收回 */
  fail(options?: FailOptions): void
  /** 主动打开刷新态，并触发 refresh 事件 */
  trigger(): void
  /** 调试用，预览指定状态 */
  preview(state: RefreshState): void
  /** 关闭预览 */
  clearPreview(): void
}

/** selectComponent 得到的组件实例 */
export type PullRefreshInstance = WechatMiniprogram.Component.TrivialInstance & PullRefreshMethods

/** pulling 事件的 detail */
export interface PullingDetail {
  /** 列表实际移动的距离，单位 px */
  dy: number
  state: RefreshState
}
