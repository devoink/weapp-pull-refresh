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
    direction: {
      type: String,
      value: 'down'
    }
  },

  data: {
    scale: 1
  },

  observers: {
    size(size) {
      this.setData({
        scale: normalizeSize(size) / DESIGN_SIZE
      })
    }
  }
})
