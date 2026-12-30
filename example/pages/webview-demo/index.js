const refreshDemo = require('../../behaviors/refresh-demo')

Page({
  behaviors: [refreshDemo],

  onLoad() {
    this.setupDemo()
  }
})
