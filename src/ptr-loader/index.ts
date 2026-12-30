const DESIGN_SIZE = 32

function normalizeSize(size: unknown) {
  const next = Number(size)
  return next > 0 ? next : DESIGN_SIZE
}

Component({
  properties: {
    size: {
      type: Number,
      value: DESIGN_SIZE
    },
    color: {
      type: String,
      value: '#888888'
    },
    trackColor: {
      type: String,
      value: 'rgba(136, 136, 136, 0.3)'
    }
  },

  data: {
    scale: 1,
    isSkyline: false
  },

  observers: {
    size(size) {
      this.setData({
        scale: normalizeSize(size) / DESIGN_SIZE
      })
    }
  },

  lifetimes: {
    attached() {
      this.setData({
        isSkyline: (this.renderer || 'webview') === 'skyline'
      })
    }
  }
})
