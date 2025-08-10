//index.js
//获取应用实例
const app = getApp()
const config = require('../../config');

Page({
  data: {
    motto: 'Hello World',
    userInfo: {},
    hasUserInfo: false,
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    imgsrc: [],
    scale: 0.5,
    currentThreshold: 128,
    imgWidth: 0,
    imgHeight: 0,
    mode: 1,
    imgFitWidth: 0,
    imgFitHeight: 0,
    downloadLink: null,
  },

  render: function () {
    if (this.data.imgsrc.length < 1) {
      wx.showToast({
        title: '请先上传图片',
        icon: 'none',
        duration: 2000
      })
      return
    }

    let that = this

    const context = wx.createCanvasContext('firstCanvas');

    // 先清空画布并绘制背景
    context.setFillStyle('#f0f0f0')
    context.fillRect(0, 0, 300, 200)

    var ratio = 1

    try {
      const res = wx.getSystemInfoSync()
      console.log('系统信息:', res)
      
      // 计算缩放比例，保持图片比例
      var WsysPimg = 300 / that.data.imgWidth
      var HsysPimg = 200 / that.data.imgHeight
      console.log('原始图片尺寸:', that.data.imgWidth, 'x', that.data.imgHeight)
      console.log('缩放比例:', WsysPimg, HsysPimg)
      
      if (WsysPimg < 1 || HsysPimg < 1) {
        if (WsysPimg < HsysPimg) {
          ratio = WsysPimg
        } else {
          ratio = HsysPimg
        }
      }

      if (WsysPimg > 1 && HsysPimg > 1) {
        if (WsysPimg < HsysPimg) {
          ratio = WsysPimg
        } else {
          ratio = HsysPimg
        }
      }
      
      console.log('最终缩放比例:', ratio)
    } catch (e) {
      console.log('计算缩放比例出错:', e)
    }

    that.data.imgFitWidth = Math.trunc(this.data.imgWidth * ratio)
    that.data.imgFitHeight = Math.trunc(this.data.imgHeight * ratio)

    // 图片显示尺寸固定，不受缩放值影响
    var displayWidth = that.data.imgFitWidth
    var displayHeight = that.data.imgFitHeight

    // 计算居中位置
    var x = Math.trunc((300 - displayWidth) / 2)
    var y = Math.trunc((200 - displayHeight) / 2)

    console.log('显示尺寸:', displayWidth, 'x', displayHeight)
    console.log('绘制位置:', x, 'x', y)
    console.log('缩放值:', this.data.scale)
    console.log('图片路径:', this.data.imgsrc[0])

    if (this.data.imgsrc.length > 0) {
      // 绘制图片（固定尺寸）
      context.drawImage(this.data.imgsrc[0], x, y, displayWidth, displayHeight);
      console.log('图片绘制完成')
    }

    // 同步绘制
    context.draw()
    console.log('Canvas绘制完成')
    
    // 延迟一下再获取图像数据，确保绘制完成
    setTimeout(() => {
      wx.canvasGetImageData({
        canvasId: 'firstCanvas',
        x: 0,
        y: 0,
        width: 300,
        height: 200,
        success(res) {
          console.log('获取图像数据成功:', res.width, 'x', res.height)
          console.log('数据长度:', res.data.length)

          that.thresholdConvert(context, res.data, that.data.currentThreshold, that.data.mode, x, y, displayWidth, displayHeight);
        },
        fail(err) {
          console.error('获取图像数据失败:', err)
        }
      })
    }, 200)
  },

  /**
 * 上传图片方法
 */
  upload: function () {
    let that = this;
    const context = wx.createCanvasContext('firstCanvas');

    wx.chooseImage({
      count: 1, // 默认9
      sizeType: ['original', 'compressed'], // 可以指定是原图还是压缩图，默认二者都有
      sourceType: ['album', 'camera'], // 可以指定来源是相册还是相机，默认二者都有
      success: res => {
        wx.showToast({
          title: '正在上传...',
          icon: 'loading',
          mask: true,
          duration: 1000
        })
        // 返回选定照片的本地文件路径列表，tempFilePath可以作为img标签的src属性显示图片
        let tempFilePaths = res.tempFilePaths;

        that.setData({
          imgsrc: tempFilePaths
        })

        wx.getImageInfo({
          src: tempFilePaths[0],
          success: function (res) {

            var canvasWidth = res.width
            var canvasHeight = res.height;

            that.setData({
              imgWidth: canvasWidth,
              imgHeight: canvasHeight
            })//设置canvas尺寸

            that.render();
          }
        })
      }
    })
  },

  slider4change: function (e) {
    this.setData({
      currentThreshold: e.detail.value
    })
    this.render()
  },

  bcf: function (e) {
    this.setData({
      scale: e.detail.value / 100.00
    })
    this.render()
  },

  rgbc: function (e) {
    this.data.mode = e.detail.value
    this.render()
  },

  setMode: function (e) {
    const mode = parseInt(e.currentTarget.dataset.mode)
    this.setData({
      mode: mode
    })
    this.render()
  },

  //事件处理函数
  bindViewTap: function () {
    wx.navigateTo({
      url: '../logs/logs'
    })
  },

  onShareAppMessage: function () {
    return {
      title: '把图片像素化',
      // imageUrl: '' // 图片 URL
    }
  },

  onLoad: function () {

    let that = this

    // 在页面中定义插屏广告
    let interstitialAd = null

    // 在页面onLoad回调事件中创建插屏广告实例
    if (wx.createInterstitialAd) {
      interstitialAd = wx.createInterstitialAd({
        adUnitId: config.adUnitId // 从配置中读取广告ID
      })
      interstitialAd.onLoad(() => {})
      interstitialAd.onError((err) => {})
      interstitialAd.onClose(() => {})
    }

    // 在适合的场景显示插屏广告
    if (interstitialAd) {
      interstitialAd.show().catch((err) => {
        console.error(err)
      })
    }

  },

  thresholdConvert: function (ctx, data, threshold, mode, x, y, displayWidth, displayHeight) {
    let that = this
    const canvasWidth = 300
    const canvasHeight = 200

    // 计算像素化处理的块大小
    var blockSize = Math.max(1, Math.floor(Math.min(displayWidth, displayHeight) * that.data.scale / 10))

    console.log('像素化块大小:', blockSize)

    // 只处理图片区域的像素，按块进行像素化
    for (var row = y; row < y + displayHeight; row += blockSize) {
      for (var col = x; col < x + displayWidth; col += blockSize) {
        // 计算当前块的平均颜色
        var totalRed = 0, totalGreen = 0, totalBlue = 0, totalAlpha = 0
        var pixelCount = 0

        // 计算当前块内所有像素的平均颜色
        for (var blockRow = row; blockRow < Math.min(row + blockSize, y + displayHeight); blockRow++) {
          for (var blockCol = col; blockCol < Math.min(col + blockSize, x + displayWidth); blockCol++) {
            var index = (blockRow * canvasWidth + blockCol) * 4
            totalRed += data[index]
            totalGreen += data[index + 1]
            totalBlue += data[index + 2]
            totalAlpha += data[index + 3]
            pixelCount++
          }
        }

        if (pixelCount > 0) {
          var avgRed = totalRed / pixelCount
          var avgGreen = totalGreen / pixelCount
          var avgBlue = totalBlue / pixelCount
          var avgAlpha = totalAlpha / pixelCount

          // 计算灰度值
          var gray = 0.299 * avgRed + 0.587 * avgGreen + 0.114 * avgBlue
          var color = gray >= threshold ? 255 : 0

          // 将整个块设置为相同的颜色
          for (var blockRow = row; blockRow < Math.min(row + blockSize, y + displayHeight); blockRow++) {
            for (var blockCol = col; blockCol < Math.min(col + blockSize, x + displayWidth); blockCol++) {
              var index = (blockRow * canvasWidth + blockCol) * 4
              data[index] = (mode == 0 && color == 0) ? avgRed : color      // red
              data[index + 1] = (mode == 0 && color == 0) ? avgGreen : color  // green
              data[index + 2] = (mode == 0 && color == 0) ? avgBlue : color   // blue
              data[index + 3] = avgAlpha >= threshold ? 255 : 0               // alpha
            }
          }
        }
      }
    }

    wx.canvasPutImageData({
      canvasId: 'firstCanvas',
      x: 0,
      y: 0,
      width: canvasWidth,
      height: canvasHeight,
      data: data,
      success(res) { 
        console.log('像素化处理完成')

        wx.canvasToTempFilePath({
          x: 0,
          y: 0,
          width: canvasWidth,
          height: canvasHeight,
          destWidth: canvasWidth,
          destHeight: canvasHeight,
          canvasId: 'firstCanvas',
          success(res) {
            console.log('生成临时文件成功:', res.tempFilePath)
            const context = wx.createCanvasContext('firstCanvas');

            // 清空画布并重新绘制处理后的图片
            context.setFillStyle('#f0f0f0')
            context.fillRect(0, 0, canvasWidth, canvasHeight)
            context.drawImage(res.tempFilePath, 0, 0, canvasWidth, canvasHeight);
            context.draw(false, function(res) {
              console.log('重新绘制完成')
            });

            that.setData({
              downloadLink: res.tempFilePath
            })

            wx.showToast({
              title: '图片处理完成',
              icon: 'success',
              duration: 1000
            })

          },
          fail(res) {
            console.log('生成临时文件失败:', res)
            wx.showToast({
              title: '图片处理失败',
              icon: 'none',
              duration: 2000
            })
          },
          complete(res) {
            console.log('canvasToTempFilePath完成')
          }
        })

       },
      fail(res) { 
        console.log('像素化处理失败:', res) 
      }
    })

  },

  download: function() {
    let that = this
    
    if (!that.data.downloadLink) {
      wx.showToast({
        title: '请先处理图片',
        icon: 'none',
        duration: 2000
      })
      return
    }

    // 检查保存到相册的权限
    wx.getSetting({
      success(res) {
        if (!res.authSetting['scope.writePhotosAlbum']) {
          // 没有权限，请求权限
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success() {
              that.saveImageToAlbum()
            },
            fail() {
              wx.showModal({
                title: '提示',
                content: '需要您授权保存相册',
                showCancel: false,
                success() {
                  wx.openSetting({
                    success(res) {
                      if (res.authSetting['scope.writePhotosAlbum']) {
                        that.saveImageToAlbum()
                      }
                    }
                  })
                }
              })
            }
          })
        } else {
          // 已有权限，直接保存
          that.saveImageToAlbum()
        }
      }
    })
  },

  saveImageToAlbum: function() {
    let that = this
    
    wx.saveImageToPhotosAlbum({
      filePath: that.data.downloadLink,
      success(res) {
        wx.showToast({
          title: '成功保存到相册',
          icon: 'success',
          duration: 2000
        })
      },
      fail(res) {
        console.error('Save image failed:', res)
        wx.showToast({
          title: '保存失败',
          icon: 'none',
          duration: 2000
        })
      }
    })
  }
})
