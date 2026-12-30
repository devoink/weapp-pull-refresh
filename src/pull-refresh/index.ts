import type { PullRefreshMethods, RefreshState } from '../types'

const HINTS: Record<RefreshState, string> = {
  pull: '下拉刷新',
  release: '松开刷新',
  loading: '正在刷新',
  done: '刷新成功',
  fail: '刷新失败'
}

// 与 wxml 中 .ptr__measure-item 的顺序一致
const HINT_STATES: RefreshState[] = ['pull', 'release', 'loading', 'done', 'fail']

// 与 .ptr__hint 的 line-height 一致
const HINT_LINE_HEIGHT = 16

// 刷新区收回动画的大致时长，单位 ms
const COLLAPSE_DURATION = 400

const DEBUG_COLORS = {
  refresher: '#7f1d1d',
  indicator: '#166534',
  list: '#1e3a8a'
}

type Shared<T> = { value: T }
type Timer = ReturnType<typeof setTimeout> | null

interface ScrollDetail {
  scrollTop: number
  isDrag?: boolean
  [key: string]: unknown
}

/** 不参与渲染的实例字段 */
interface Fields {
  _doneTimer: Timer
  _failTimer: Timer
  _resetTimer: Timer
  _settleTimer: Timer
  _loadingStart: number
  _restored: boolean
  _lastScrollTop: number
  _collapsingUntil: number
  _hintWidths: Partial<Record<RefreshState, number>>
  _isReady: boolean
  // 以下仅 Skyline 下创建
  _pull?: Shared<number>
  _holding?: Shared<number>
  _pullHeight?: Shared<number>
  _turnStart?: Shared<number>
}

type Methods = PullRefreshMethods & {
  onScroll(e: { detail: ScrollDetail }): void
  onScrollUpdate(e: { detail: ScrollDetail }): void
  onTouchStart(): void
  onScrollEnd(): void
  onScrollToLower(e: { detail: unknown }): void
  onPulling(e: { detail?: { dy?: number } }): void
  onRefresh(): void
  onRestore(): void
  onAbort(): void
  _handleScroll(detail: ScrollDetail): void
  _setState(state: RefreshState, force?: boolean): void
  _createSharedValues(): void
  _applyWorkletStyles(): void
  _updateBounces(isDrag?: boolean): void
  _setBounces(bounces: boolean): void
  _updatePullState(dy: number): void
  _setOverpull(value: number): void
  _getHint(state: RefreshState): string
  _measureHints(): void
  _measureDebug(): void
  _afterMinLoading(settle: () => void): void
  _clearTimers(): void
}

const properties = {
  height: {
    type: String,
    value: '100%'
  },
  enabled: {
    type: Boolean,
    value: true
  },
  // 触发距离，0 表示跟随刷新区高度
  threshold: {
    type: Number,
    value: 0
  },
  paddingTop: {
    type: Number,
    value: 10
  },
  paddingBottom: {
    type: Number,
    value: 10
  },
  background: {
    type: String,
    value: 'transparent'
  },
  refresherBackground: {
    type: String,
    value: ''
  },
  // “正在刷新”至少显示多久，避免请求太快时一闪而过
  minLoadingDuration: {
    type: Number,
    value: 0
  },
  doneDuration: {
    type: Number,
    value: 1000
  },
  failDuration: {
    type: Number,
    value: 800
  },
  lowerThreshold: {
    type: Number,
    value: 50
  },
  showScrollbar: {
    type: Boolean,
    value: false
  },
  enableBackToTop: {
    type: Boolean,
    value: true
  },
  scrollType: {
    type: String,
    value: ''
  },
  pullText: {
    type: String,
    value: HINTS.pull
  },
  releaseText: {
    type: String,
    value: HINTS.release
  },
  loadingText: {
    type: String,
    value: HINTS.loading
  },
  doneText: {
    type: String,
    value: HINTS.done
  },
  failText: {
    type: String,
    value: HINTS.fail
  },
  textColor: {
    type: String,
    value: '#888888'
  },
  iconSize: {
    type: Number,
    value: 20
  },
  iconColor: {
    type: String,
    value: '#888888'
  },
  iconTrackColor: {
    type: String,
    value: 'rgba(136, 136, 136, 0.3)'
  },
  debug: {
    type: Boolean,
    value: false
  }
}

const data = {
  triggered: false,
  state: 'pull' as RefreshState,
  hint: HINTS.pull,
  hintWidth: 0,
  // 上边距 + 图标文字 + 下边距，同时作为原生的触发阈值和停留高度
  refresherHeight: 40,
  // 下拉到这个距离时箭头开始旋转，此时图标文字刚好完整露出
  turnStart: 30,
  // 下拉距离超出刷新区高度的部分，仅用于调试标注
  overpull: 0,
  debugColors: DEBUG_COLORS,
  debugHeights: { refresher: 0, indicator: 0, list: 0 },
  previewing: false,
  isSkyline: false,
  // Skyline：惯性滚动期间置为 false，使列表到顶即停。
  // 不要改为切换 refresher-enabled，那会重建滚动容器，导致滚动位置跳动
  bounces: true,
  // 初始为 true、ready 后改为 false：值有变化才会同步到原生层
  ballisticRefresh: true,
  innerScrollType: '',
  refresherBg: 'transparent',
  scrollTop: 0
}

Component<typeof data, typeof properties, Methods, [], Fields>({
  options: {
    multipleSlots: false
  },

  properties,

  data,

  observers: {
    'background, refresherBackground'(background, refresherBackground) {
      this.setData({
        refresherBg: refresherBackground || background || 'transparent'
      })
    },
    'pullText, releaseText, loadingText, doneText, failText'() {
      if (!this._isReady) return
      this.setData({ hint: this._getHint(this.data.state) }, () => {
        this._measureHints()
      })
    },
    'threshold, iconSize, paddingTop, paddingBottom'(threshold, iconSize, paddingTop, paddingBottom) {
      const natural = paddingTop + Math.max(iconSize, HINT_LINE_HEIGHT) + paddingBottom
      const refresherHeight = Math.max(threshold, natural)
      if (refresherHeight !== this.data.refresherHeight) this.setData({ refresherHeight })
      if (this._pullHeight) this._pullHeight.value = refresherHeight

      // 上边距很小时，至少留出四分之一的距离给旋转，避免箭头瞬间翻转
      const turnStart = Math.min(natural - paddingTop, refresherHeight * 0.75)
      if (turnStart !== this.data.turnStart) this.setData({ turnStart })
      if (this._turnStart) this._turnStart.value = turnStart
    },
    'debug, refresherHeight, iconSize, height'() {
      if (!this._isReady || !this.properties.debug) return
      wx.nextTick(() => this._measureDebug())
    },
    scrollType(scrollType) {
      if (this.data.isSkyline) {
        this.setData({
          innerScrollType: scrollType || 'list'
        })
      }
    }
  },

  lifetimes: {
    created() {
      this._doneTimer = null
      this._failTimer = null
      this._resetTimer = null
      this._settleTimer = null
      this._loadingStart = 0
      this._restored = false
      this._lastScrollTop = 0
      this._collapsingUntil = 0
      this._hintWidths = {}
      this._isReady = false
    },
    attached() {
      const renderer = this.renderer || 'webview'
      const isSkyline = renderer === 'skyline'
      this.setData({
        isSkyline,
        innerScrollType: isSkyline ? (this.properties.scrollType || 'list') : '',
        refresherBg: this.properties.refresherBackground || this.properties.background || 'transparent',
        hint: this.properties.pullText
      })
      if (isSkyline) this._createSharedValues()
    },
    ready() {
      this._isReady = true
      if (this._pull) this._applyWorkletStyles()
      this.setData({ ballisticRefresh: false })
      this._measureHints()
      if (this.properties.debug) this._measureDebug()
    },
    detached() {
      this._clearTimers()
    }
  },

  methods: {
    onScroll(e) {
      // Skyline 由 onScrollUpdate 转发，避免重复处理
      if (!this.data.isSkyline) this._handleScroll(e.detail)
    },

    _handleScroll(detail) {
      this._lastScrollTop = detail.scrollTop || 0
      // Skyline 下拉时 scrollTop 为负值，即真实的下拉距离；
      // refresherpulling 的 dy 可能达不到阈值，因此以它为准切换 pull / release
      if (this.data.isSkyline && this._lastScrollTop < 0 && !this.data.previewing) {
        this._updatePullState(-this._lastScrollTop)
      }
      this._updateBounces(detail.isDrag)
      this.triggerEvent('scroll', detail)
    },

    // Skyline：UI 线程回调，逐帧记录下拉距离，驱动 _applyWorkletStyles 中的样式
    onScrollUpdate(e) {
      'worklet'
      this._pull!.value = Math.max(0, -e.detail.scrollTop)

      // 绑定 worklet:onscrollupdate 后 Skyline 不再触发 bindscroll，需自行转发
      const handleScroll = this._handleScroll.bind(this)
      wx.worklet.runOnJS(handleScroll)({
        scrollTop: e.detail.scrollTop,
        scrollLeft: e.detail.scrollLeft,
        scrollHeight: e.detail.scrollHeight,
        scrollWidth: e.detail.scrollWidth,
        deltaX: e.detail.deltaX,
        deltaY: e.detail.deltaY,
        isDrag: e.detail.isDrag
      })
    },

    onTouchStart() {
      if (this._resetTimer) {
        this._clearTimers()
        this._setState('pull')
      }
      this._setBounces(true)
    },

    onScrollEnd() {
      this._setBounces(true)
    },

    onScrollToLower(e) {
      this.triggerEvent('scrolltolower', e.detail)
    },

    onPulling(e) {
      if (this.data.previewing) {
        this.clearPreview()
      }

      if (this.data.state !== 'pull' && this.data.state !== 'release') {
        return
      }
      this._restored = false

      let dy = (e.detail && e.detail.dy) || 0
      if (this.data.isSkyline) dy = Math.max(dy, -this._lastScrollTop)
      this._updatePullState(dy)
      this.triggerEvent('pulling', { dy, state: this.data.state })
    },

    onRefresh() {
      // Skyline 下 trigger() 把 triggered 置为 true 后，原生会再回调一次，忽略它以免重复请求
      if (this.data.triggered) return

      this._clearTimers()
      this._setBounces(true)
      this._loadingStart = Date.now()
      this._restored = false
      this._setState('loading')
      this._setOverpull(0)
      this.triggerEvent('refresh')

      // WebView 的刷新区在列表顶部，主动触发时先回到顶部，否则看不到刷新状态。
      if (!this.data.isSkyline && this._lastScrollTop > 0) {
        this.setData({
          previewing: false,
          scrollTop: this._lastScrollTop
        }, () => {
          this.setData({
            scrollTop: 0,
            triggered: true
          })
        })
        return
      }

      this.setData({
        triggered: true,
        previewing: false
      })
    },

    onRestore() {
      this._clearTimers()
      this.setData({
        triggered: false,
        previewing: false
      })
      this._collapsingUntil = Date.now() + COLLAPSE_DURATION
      this._setOverpull(0)
      // 收回动画结束后再复位，避免勾号在收回途中变回箭头
      this._resetTimer = setTimeout(() => {
        this._resetTimer = null
        this._setState('pull')
      }, COLLAPSE_DURATION)
      this._restored = true
      this.triggerEvent('restore')
    },

    onAbort() {
      // Skyline 刷新结束收回后，原生会再回调一次 abort，并非用户中止，忽略它
      if (this.data.isSkyline && this._restored) {
        this._restored = false
        return
      }

      this._clearTimers()
      this.setData({
        triggered: false,
        previewing: false
      })
      this._collapsingUntil = Date.now() + COLLAPSE_DURATION
      this._setState('pull')
      this._setOverpull(0)
      this.triggerEvent('abort')
    },

    finish(options = {}) {
      const success = options.success !== false
      if (!this.data.triggered && this.data.state !== 'loading') {
        return
      }

      if (!success) {
        this.fail({ duration: options.duration })
        return
      }

      this._afterMinLoading(() => {
        this._setState('done')
        this.triggerEvent('done')

        const duration = typeof options.duration === 'number'
          ? options.duration
          : this.properties.doneDuration

        this._doneTimer = setTimeout(() => {
          this.setData({ triggered: false })
        }, duration)
      })
    },

    fail(options = {}) {
      this._afterMinLoading(() => {
        this._setState('fail')
        this.triggerEvent('fail')

        const duration = typeof options.duration === 'number'
          ? options.duration
          : this.properties.failDuration

        this._failTimer = setTimeout(() => {
          this.setData({ triggered: false })
        }, duration)
      })
    },

    trigger() {
      if (!this.properties.enabled || this.data.triggered) return
      this.onRefresh()
    },

    preview(state) {
      const nextState = HINTS[state] ? state : 'pull'
      this._clearTimers()
      this.setData({
        previewing: true,
        triggered: false
      })
      this._setState(nextState, true)
    },

    clearPreview() {
      if (!this.data.previewing) return
      this.setData({ previewing: false })
      this._setState('pull')
    },

    _setState(state, force) {
      if (!force && this.data.state === state) return

      // 刷新停留期间固定为完整显示，不再跟随下拉距离
      if (this._holding) this._holding.value = state === 'pull' || state === 'release' ? 0 : 1

      this.setData({
        state,
        hint: this._getHint(state),
        hintWidth: this._hintWidths[state] || 0
      })

      // 首次测量时组件可能不可见，拿不到宽度，这里补测一次
      if (!this._hintWidths[state]) this._measureHints()
    },

    _createSharedValues() {
      const { shared } = wx.worklet
      this._pull = shared(0)
      this._holding = shared(0)
      this._pullHeight = shared(this.data.refresherHeight)
      this._turnStart = shared(this.data.turnStart)
    },

    // 动画参数需与 pull.wxs 保持一致。
    // 官方类型要求样式值为 string，实际支持 number，因此对 opacity 做了断言
    _applyWorkletStyles() {
      const probe = () => {
        'worklet'
      }
      if (!(probe as { __worklet?: unknown }).__worklet) {
        console.warn('[pull-refresh] Skyline 下需要开启 worklet 编译：请在 project.config.json 的 setting 中设置 "compileWorklet": true')
        return
      }

      const pull = this._pull!
      const holding = this._holding!
      const height = this._pullHeight!
      const start = this._turnStart!

      this.applyAnimatedStyle('.ptr__icon-motion', () => {
        'worklet'
        const progress = holding.value === 1 ? 1 : Math.min(pull.value / height.value, 1)
        return {
          opacity: Math.min(progress / 0.6, 1) as unknown as string,
          transform: `scale(${0.5 + 0.5 * progress})`
        }
      })
      this.applyAnimatedStyle('.ptr__arrow-motion', () => {
        'worklet'
        const turn = Math.min(Math.max(0, pull.value - start.value) / (height.value - start.value), 1)
        return { transform: `rotate(${turn * 180}deg)` }
      })
      this.applyAnimatedStyle('.ptr__hint-motion', () => {
        'worklet'
        const progress = holding.value === 1 ? 1 : Math.min(pull.value / height.value, 1)
        return { opacity: Math.min(progress / 0.6, 1) as unknown as string }
      })
    },

    _updateBounces(isDrag) {
      if (!this.data.isSkyline) return
      if (isDrag) {
        this._setBounces(true)
        return
      }

      // 刷新停留和收回期间保持回弹，避免影响刷新区的动画
      const idle = this.data.state === 'pull' && !this.data.triggered && Date.now() >= this._collapsingUntil
      if (isDrag === false && this._lastScrollTop > 0 && idle) this._setBounces(false)
    },

    _setBounces(bounces) {
      if (this.data.isSkyline && bounces !== this.data.bounces) this.setData({ bounces })
    },

    _updatePullState(dy) {
      const { state } = this.data
      if (this.data.triggered || (state !== 'pull' && state !== 'release')) return

      // Skyline 收回动画途中距离仍可能超过阈值，期间不响应，避免闪一下“松开刷新”
      if (this.data.isSkyline && Date.now() < this._collapsingUntil) return

      const { refresherHeight } = this.data
      this._setState(dy >= refresherHeight ? 'release' : 'pull')
      this._setOverpull(dy - refresherHeight)
    },

    _setOverpull(value) {
      if (!this.properties.debug) return
      const overpull = Math.max(0, Math.round(value * 10) / 10)
      if (overpull !== this.data.overpull) this.setData({ overpull })
    },

    _getHint(state) {
      return this.properties[`${state}Text`] || this.properties.pullText
    },

    _measureHints() {
      if (!this._isReady) return

      this.createSelectorQuery()
        .selectAll('.ptr__measure-item')
        .boundingClientRect((result) => {
          // selectAll 返回数组，官方类型只声明了单个节点的情况
          const rects = result as unknown as Array<{ width: number }> | null
          if (!rects || rects.length !== HINT_STATES.length) return

          const widths: Partial<Record<RefreshState, number>> = {}
          HINT_STATES.forEach((state, index) => {
            // 文案为空时 _getHint 会回退到 pullText，宽度同步回退
            widths[state] = rects[index].width || rects[0].width
          })
          this._hintWidths = widths

          const hintWidth = widths[this.data.state] || 0
          if (hintWidth !== this.data.hintWidth) this.setData({ hintWidth })
        })
        .exec()
    },

    _measureDebug() {
      const query = this.createSelectorQuery()
      query.select('.ptr__refresher').boundingClientRect()
      query.select('.ptr__refresher .ptr__indicator').boundingClientRect()
      query.select('.ptr__scroll').boundingClientRect()
      query.exec((rects) => {
        const heightOf = (rect?: { height: number }) => (rect ? Math.round(rect.height * 10) / 10 : 0)
        this.setData({
          debugHeights: {
            refresher: heightOf(rects[0]),
            indicator: heightOf(rects[1]),
            list: heightOf(rects[2])
          }
        })
      })
    },

    // 等“正在刷新”显示够 minLoadingDuration 再切换到成功或失败
    _afterMinLoading(settle) {
      this._clearTimers()
      const rest = this.data.state === 'loading' && !this.data.previewing
        ? this._loadingStart + this.properties.minLoadingDuration - Date.now()
        : 0
      if (rest <= 0) {
        settle()
        return
      }
      this._settleTimer = setTimeout(() => {
        this._settleTimer = null
        settle()
      }, rest)
    },

    _clearTimers() {
      if (this._settleTimer) {
        clearTimeout(this._settleTimer)
        this._settleTimer = null
      }
      if (this._doneTimer) {
        clearTimeout(this._doneTimer)
        this._doneTimer = null
      }
      if (this._failTimer) {
        clearTimeout(this._failTimer)
        this._failTimer = null
      }
      if (this._resetTimer) {
        clearTimeout(this._resetTimer)
        this._resetTimer = null
      }
    }
  }
})
