// 列表要足够长，才能测试惯性滚动到顶等场景
const LIST_LENGTH = 50

const INITIAL_LIST = Array.from({ length: LIST_LENGTH }, (_, index) => ({
  id: String(index + 1),
  text: `消息列表 · 第 ${index + 1} 条内容`
}))

function pad(num) {
  return num < 10 ? '0' + num : String(num)
}

function formatTime(date) {
  return [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join(':')
}

module.exports = Behavior({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    bodyHeight: 600,
    rendererName: 'webview',
    list: INITIAL_LIST.slice(),
    activePreview: '',
    showDebug: true,
    mockFail: false,
    refreshing: false
  },

  methods: {
    setupDemo() {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const statusBarHeight = win.statusBarHeight || 20
      const navBarHeight = 44
      const windowHeight = win.windowHeight || win.screenHeight || 667
      this.setData({
        statusBarHeight,
        navBarHeight,
        bodyHeight: Math.max(windowHeight - statusBarHeight - navBarHeight, 240),
        rendererName: this.renderer || 'webview'
      })
    },

    onBack() {
      wx.navigateBack({
        fail() {
          wx.redirectTo({ url: '/pages/index/index' })
        }
      })
    },

    onRefresh() {
      if (this.data.refreshing) return
      this.setData({ refreshing: true, activePreview: '' })

      setTimeout(() => {
        const refresher = this.selectComponent('#refresher')
        if (this.data.mockFail) {
          this.setData({ refreshing: false })
          if (refresher) refresher.fail()
          return
        }

        const nextItem = {
          id: String(Date.now()),
          text: '刚刚刷新 · ' + formatTime(new Date())
        }
        this.setData({
          list: [nextItem].concat(this.data.list),
          refreshing: false
        })
        if (refresher) refresher.finish()
      }, 1500)
    },

    onToggleDebug() {
      this.setData({ showDebug: !this.data.showDebug })
    },

    onToggleMockFail() {
      this.setData({ mockFail: !this.data.mockFail })
    },

    onPreview(e) {
      const state = e.currentTarget.dataset.state
      const refresher = this.selectComponent('#refresher')
      if (!refresher) return
      refresher.preview(state)
      this.setData({ activePreview: state })
    },

    onClearPreview() {
      const refresher = this.selectComponent('#refresher')
      if (refresher) refresher.clearPreview()
      this.setData({ activePreview: '' })
    }
  }
})
