<template>
  <view class="order-list-page">
    <!-- 顶部状态切换 -->
    <view class="order-tab">
      <view 
        class="tab-item" 
        :class="{ active: activeTab === index }"
        v-for="(item, index) in tabList"
        :key="index"
        @click="switchTab(index)"
      >
        {{ item.name }}
        <view class="badge" v-if="item.badge > 0">{{ item.badge }}</view>
      </view>
    </view>

    <!-- 首次加载骨架屏 -->
    <order-list-skeleton v-if="loading && orderList.length === 0" />

    <!-- 空订单 / 加载失败 -->
    <view class="empty-box" v-else-if="!loading && orderList.length === 0">
      <text class="empty-icon" v-if="loadError">⚠️</text>
      <uni-icons v-else class="empty-icons" type="list" size="80" color="#dfe2e8" />
      <text class="empty-text">{{ loadError ? '加载失败，请稍后重试' : '暂无订单' }}</text>
      <button class="empty-btn" @click="loadError ? refreshList() : goStore()">{{ loadError ? '重新加载' : '去点餐' }}</button>
    </view>

    <!-- 订单列表 -->
    <scroll-view 
      v-if="orderList.length > 0"
      scroll-y 
      class="order-scroll" 
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view class="order-card" v-for="(order, index) in orderList" :key="order.id" @click="toDetail(order.id, order.merchantUserId)">
        <!-- 订单头部：订单号 + 状态 -->
        <view class="order-header">
          <view class="order-no">订单号：{{ order.orderNo }}</view>
          <view class="order-status" :class="getStatusClass(order.orderStatus)">
            {{ getStatusText(order.orderStatus) }}
          </view>
        </view>
        
        <!-- 待支付倒计时提示 -->
        <view class="countdown-tips" v-if="order.orderStatus === 0 && order.countdownText">
          <view class="countdown-box" :class="{ 'countdown-warning': order.isWarning }">
            <text class="countdown-icon">⏰</text>
            <text class="countdown-text">{{ order.isWarning ? '即将超时 ' : '请在 ' }}{{ order.countdownText }}{{ order.isWarning ? ' 内完成支付' : ' 内完成支付，超时自动取消' }}</text>
          </view>
        </view>

        <!-- 门店信息 -->
        <view class="store-info">
          <image class="store-logo" :src="order.storeLogo || storeLogo" mode="aspectFill" />
          <text class="store-name">{{ order.storeName || '商家店铺' }}</text>
          <text class="el-icon-arrow-right"></text>
        </view>

        <!-- 商品列表 -->
        <view class="goods-list">
          <view class="goods-item" v-for="(item, i) in order.items || []" :key="i">
            <image 
              class="goods-img" 
              :src="item.goodsImg || item.img || defaultGoodsImg" 
              mode="aspectFill"
              @error="onGoodsImgError(order, i)"
            />
            <view class="goods-info">
              <view class="goods-name">{{ item.goodsName || item.productName }}</view>
              <view class="goods-spec" v-if="item.specName">{{ item.specName }}</view>
            </view>
            <view class="goods-count">x{{ item.quantity || item.count || 1 }}</view>
            <view class="goods-price">¥{{ item.unitPrice || item.price || 0 }}</view>
          </view>
          <!-- 多商品折叠提示（超过2个商品显示） -->
          <view class="more-goods" v-if="(order.items || []).length > 2">
            <text>+{{ (order.items || []).length - 2 }} 件商品</text>
          </view>
        </view>

        <!-- 底部合计 + 操作按钮 -->
        <view class="order-footer">
          <view class="total-info">
            <text>共{{ (order.items || []).length }}件商品</text>
            <text class="total-label">实付：</text>
            <text class="total-price">¥{{ order.finalTotal }}</text>
          </view>
          <view class="btn-group">
            <!-- 待支付 -->
            <template v-if="order.orderStatus === 0">
              <button class="order-btn line" @click.stop="cancelOrder(order, index)">
                取消订单
              </button>
              <button class="order-btn primary" @click.stop="toPay(order)">
                去支付
              </button>
            </template>
            <!-- 待接单 -->
            <template v-else-if="order.orderStatus === 1">
              <button class="order-btn line" @click.stop="toDetail(order.id, order.merchantUserId)">
                查看详情
              </button>
            </template>
            <!-- 备货中 -->
            <template v-else-if="order.orderStatus === 2">
              <button class="order-btn primary" @click.stop="contactMerchant(order)">
                催单
              </button>
            </template>
            <!-- 待配送 / 配送中 -->
            <template v-else-if="order.orderStatus === 3 || order.orderStatus === 4">
              <button class="order-btn primary" @click.stop="viewDelivery(order)">
                配送信息
              </button>
            </template>

            <!-- 已完成 -->
            <template v-else-if="order.orderStatus === 5">
              <button class="order-btn primary" @click.stop="toDetail(order.id, order.merchantUserId)">
                查看详情
              </button>
            </template>
            <!-- 已取消 -->
            <template v-else-if="order.orderStatus === 6 || order.orderStatus === 7">
              <button class="order-btn line" @click.stop="deleteOrder(order, index)">
                删除订单
              </button>
              <button class="order-btn primary" @click.stop="buyAgain(order)">
                再来一单
              </button>
            </template>
          </view>
        </view>
      </view>
      
      <!-- 加载更多 -->
      <view class="load-more" v-if="orderList.length > 0">
        <text v-if="loading">加载中...</text>
        <text v-else-if="noMore">没有更多订单了</text>
        <text v-else>上拉加载更多</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
// 订单状态枚举
const OrderStatus = {
  UNPAID: 0,           // 待支付
  PENDING_ACCEPT: 1,   // 待接单
  ACCEPTED_PREPARE: 2, // 备货中
  DAIPEISONG: 3,       // 待配送
  PEISONGZHONG: 4,     // 配送中
  YIWANCHENG: 5,       // 已完成
  CANCELED_MANUAL: 6,  // 已取消（人工）
  CANCELED_TIMEOUT: 7, // 已取消（超时）
  REFUND_ALL_PART: 8   // 已退款
}

// 状态文本映射
const OrderStatusText = {
  [OrderStatus.UNPAID]: '待支付',
  [OrderStatus.PENDING_ACCEPT]: '待接单',
  [OrderStatus.ACCEPTED_PREPARE]: '备货中',
  [OrderStatus.DAIPEISONG]: '待配送',
  [OrderStatus.PEISONGZHONG]: '配送中',
  [OrderStatus.YIWANCHENG]: '已完成',
  [OrderStatus.CANCELED_MANUAL]: '已取消',
  [OrderStatus.CANCELED_TIMEOUT]: '已取消',
  [OrderStatus.REFUND_ALL_PART]: '已退款'
}

import OrderListSkeleton from '@/components/skeleton-screen/order-list-skeleton.vue'
import uniIcons from '@/components/uni-icons/uni-icons.vue'

export default {
  components: {
    OrderListSkeleton,
    uniIcons
  },
  data() {
    return {
      activeTab: 0,
      tabList: [
        { name: '全部', status: null, badge: 0 },
        { name: '待付款', status: 0, badge: 0 },
        { name: '待发货', status: 'pendingShip', badge: 0 },
        { name: '待收货', status: 'pendingReceipt', badge: 0 },
        { name: '已完成', status: 5, badge: 0 },
        { name: '已关闭', status: 'closed', badge: 0 }
      ],
      orderList: [],
      storeLogo: '/static/img/store-icon.png',
      defaultGoodsImg: this.$utils.GOODS_IMAGE_PLACEHOLDER || '/static/img/logo.png',
      loading: true, // 首次进入先显示骨架屏，避免空状态闪现
      requesting: false, // 防止重复/并发请求
      loadError: false,
      refreshing: false,
      page: 1,
      pageSize: 10,
      noMore: false,
      navigating: false, // 防止重复跳转
      countdownTimer: null, // 倒计时定时器
      warnedOrders: new Set() // 已弹出过提醒的订单ID集合
    }
  },
  
  onLoad(options) {
    // 检查登录状态
    if (!this.checkLogin()) {
      this.loading = false
      return
    }
    
    // 如果有传入tab参数，切换到对应tab
    if (options.tab !== undefined) {
      const tabIndex = parseInt(options.tab)
      if (tabIndex >= 0 && tabIndex < this.tabList.length) {
        this.activeTab = tabIndex
      }
    }
    this.refreshList()
    this.startCountdown()
  },
  
  onShow() {
    // 只在有数据时刷新，避免首次加载重复
    if (this.orderList.length > 0) {
      this.refreshList()
    }
  },
  
  onUnload() {
    this.stopCountdown()
  },
  
  methods: {
    // ========== 倒计时相关方法 ==========
    
    // 启动全局倒计时
    startCountdown() {
      this.stopCountdown()
      this.countdownTimer = setInterval(() => {
        this.updateOrderCountdown()
      }, 1000)
    },
    
    // 停止全局倒计时
    stopCountdown() {
      if (this.countdownTimer) {
        clearInterval(this.countdownTimer)
        this.countdownTimer = null
      }
    },
    
    // 更新所有待支付订单的倒计时
    updateOrderCountdown() {
      let hasUpdate = false
      this.orderList.forEach(order => {
        if (order.orderStatus === 0) {
          const remainMs = this.calculateRemainTime(order)
          if (remainMs > 0) {
            order.countdownText = this.$utils.formatCountdown(remainMs)
            order.isWarning = this.$utils.isExpiringSoon(remainMs)
            order.remainMs = remainMs
            hasUpdate = true
            
            // 检查是否需要弹出即将超时提醒
            if (order.isWarning && !this.warnedOrders.has(order.id)) {
              this.warnedOrders.add(order.id)
              this.showExpiringToast(order)
            }
          } else {
            order.countdownText = '00:00'
            order.isWarning = false
            order.remainMs = 0
            hasUpdate = true
          }
        }
      })
      // 强制刷新视图（Vue响应式）
      if (hasUpdate) {
        this.$forceUpdate && this.$forceUpdate()
      }
    },
    
    // 计算剩余时间
    calculateRemainTime(order) {
      const expireTime = this.$utils.calculateExpireTime(
        order.expireTime,
        order.createTime,
        15 // 默认15分钟过期
      )
      return expireTime - Date.now()
    },
    
    // 显示即将超时提醒弹窗
    showExpiringToast(order) {
      uni.showModal({
        title: '⚠️ 支付即将超时',
        content: `您的订单（${order.orderNo}）将在 ${order.countdownText} 后自动取消，请尽快完成支付！`,
        confirmText: '立即支付',
        cancelText: '知道了',
        success: (res) => {
          if (res.confirm) {
            this.toPay(order)
          }
        }
      })
    },
    
    // ========== 原有方法 ==========
    
    // 返回上一页
    goBack() {
      if (this.navigating) return
      this.navigating = true
      
      // 直接返回，不做复杂判断
      uni.navigateBack({
        success: () => {},
        fail: () => {
          // 如果返回失败，跳转到首页
          uni.switchTab({ url: '/pages/home/home' })
        },
        complete: () => {
          setTimeout(() => {
            this.navigating = false
          }, 300)
        }
      })
    },
    
    // 切换标签
    switchTab(index) {
      if (this.activeTab === index) return
      this.activeTab = index
      this.orderList = []
      this.loading = true
      this.refreshList()
    },
    
    // 刷新列表
    refreshList() {
      this.page = 1
      this.noMore = false
      this.getOrderList()
    },
    
    // 下拉刷新
    onRefresh() {
      this.refreshing = true
      this.refreshList()
    },
    
    // 加载更多
    loadMore() {
      if (this.requesting || this.noMore) return
      this.page++
      this.getOrderList(true)
    },
    
    // 获取订单列表
    async getOrderList(isLoadMore = false) {
      if (this.requesting) return
      this.requesting = true
      this.loading = true
      this.loadError = false
      
      try {
        const tabItem = this.tabList[this.activeTab]
        let status = tabItem.status
        
        const params = {
          page: this.page,
          pageSize: this.pageSize
        }

        // 处理特殊状态：转为状态数组由后端过滤，保证分页正确
        if (status === 'pendingShip') {
          params.statusList = [1, 2]
        } else if (status === 'pendingReceipt') {
          params.statusList = [3, 4]
        } else if (status === 'closed') {
          params.statusList = [6, 7, 8]
        } else if (status !== null) {
          params.status = status
        }
        
        // 用 JSON 提交，避免默认 form-urlencoded 下 statusList 数组被序列化成字符串导致后端过滤失效
        const res = await this.$request.post(this.$apis.order.list, params, {
          header: { 'content-type': 'application/json' }
        })
        
        // 调试：打印接口返回数据
        
        // 兼容多种返回格式
        const isSuccess = res.code === 0 || res.code === 200 || res.success === true
        if (isSuccess) {
          // 兼容多种数据结构：res.result.list / res.data.list / res.list / res.result / res.data
          let list = []
          if (res.result && Array.isArray(res.result.list)) {
            list = res.result.list
          } else if (res.result && Array.isArray(res.result)) {
            list = res.result
          } else if (res.data && Array.isArray(res.data.list)) {
            list = res.data.list
          } else if (res.data && Array.isArray(res.data)) {
            list = res.data
          } else if (Array.isArray(res.list)) {
            list = res.list
          } else if (Array.isArray(res)) {
            list = res
          }
          
          
          // 根据标签进行前端过滤
          if (tabItem.status === 'pendingShip') {
            // 待发货：待接单、备货中
            list = list.filter(order => {
              return [1, 2].includes(order.orderStatus)
            })
          } else if (tabItem.status === 'pendingReceipt') {
            // 待收货：待配送、配送中
            list = list.filter(order => {
              return [3, 4].includes(order.orderStatus)
            })
          } else if (tabItem.status === 'closed') {
            // 已关闭：已取消、已超时、已退款
            list = list.filter(order => {
              return [6, 7, 8].includes(order.orderStatus)
            })
          }
          
          // 处理图片URL + 待支付订单倒计时
          list = list.map(order => {
            if (order.storeLogo) {
              order.storeLogo = this.$utils.processImageUrl(order.storeLogo)
            }
            if (order.items && order.items.length > 0) {
              order.items = order.items.map(item => {
                // 优先使用 goodsImg，如果为null则使用 img，都为空则使用默认图片
                const imgUrl = item.goodsImg || item.img
                if (imgUrl) {
                  item.goodsImg = this.$utils.processImageUrl(imgUrl)
                } else {
                  item.goodsImg = this.defaultGoodsImg
                }
                return item
              })
            }
            
            // 初始化待支付订单的倒计时
            if (order.orderStatus === 0) {
              const remainMs = this.calculateRemainTime(order)
              if (remainMs > 0) {
                order.countdownText = this.$utils.formatCountdown(remainMs)
                order.isWarning = this.$utils.isExpiringSoon(remainMs)
                order.remainMs = remainMs
              } else {
                order.countdownText = '00:00'
                order.isWarning = false
                order.remainMs = 0
              }
            }
            
            return order
          })
          
          if (isLoadMore) {
            this.orderList = [...this.orderList, ...list]
          } else {
            this.orderList = list
          }
          
          // 判断是否还有更多（兼容多种分页数据结构）
          let total = 0
          if (res.result && res.result.pagination && res.result.pagination.total !== undefined) {
            total = res.result.pagination.total
          } else if (res.result && res.result.total !== undefined) {
            total = res.result.total
          } else if (res.data && res.data.pagination && res.data.pagination.total !== undefined) {
            total = res.data.pagination.total
          } else if (res.data && res.data.total !== undefined) {
            total = res.data.total
          } else if (res.total !== undefined) {
            total = res.total
          }
          this.noMore = this.orderList.length >= total || list.length < this.pageSize
        } else {
          uni.showToast({ title: res.message || '获取订单失败', icon: 'none' })
        }
      } catch (e) {
        console.error('获取订单列表失败:', e)
        this.loadError = true
        uni.showToast({ title: '获取订单失败', icon: 'none' })
      } finally {
        this.requesting = false
        this.loading = false
        this.refreshing = false
      }
    },
    
    // 状态文字
    getStatusText(status) {
      return OrderStatusText[status] || '未知状态'
    },
    
    // 状态颜色
    getStatusClass(status) {
      const map = {
        [OrderStatus.UNPAID]: 'wait-pay',
        [OrderStatus.PENDING_ACCEPT]: 'wait-accept',
        [OrderStatus.ACCEPTED_PREPARE]: 'preparing',
        [OrderStatus.DAIPEISONG]: 'wait-delivery',
        [OrderStatus.PEISONGZHONG]: 'delivering',
        [OrderStatus.YIWANCHENG]: 'finished',
        [OrderStatus.CANCELED_MANUAL]: 'canceled',
        [OrderStatus.CANCELED_TIMEOUT]: 'canceled',
        [OrderStatus.REFUND_ALL_PART]: 'refunded'
      }
      return map[status] || ''
    },
    
    // 取消订单
    cancelOrder(order, index) {
      uni.showModal({
        title: '提示',
        content: '确定取消该订单吗？',
        success: async (res) => {
          if (res.confirm) {
            try {
              const result = await this.$request.post(this.$apis.order.cancel, { 
                orderId: order.id 
              })
              if (result.code === 0 || result.success) {
                uni.showToast({ title: '已取消', icon: 'success' })
                // 更新订单状态
                this.orderList[index].orderStatus = OrderStatus.CANCELED_MANUAL
              } else {
                uni.showToast({ title: result.message || '取消失败', icon: 'none' })
              }
            } catch (e) {
              uni.showToast({ title: '取消失败', icon: 'none' })
            }
          }
        }
      })
    },
    
    // 删除订单
    deleteOrder(order, index) {
      uni.showModal({
        title: '提示',
        content: '确定删除该订单吗？删除后将无法恢复',
        success: async (res) => {
          if (res.confirm) {
            // 调用删除接口（如有）
            this.orderList.splice(index, 1)
            uni.showToast({ title: '已删除' })
          }
        }
      })
    },
    
    // 确认收货
    confirmReceipt(order, index) {
      uni.showModal({
        title: '确认收货',
        content: '确认已收到商品吗？',
        success: async (res) => {
          if (res.confirm) {
            try {
              const result = await this.$request.post('/client/order/confirm-receipt', {
                orderId: order.id 
              })
              if (result.code === 0 || result.success) {
                uni.showToast({ title: '确认成功', icon: 'success' })
                this.orderList[index].orderStatus = OrderStatus.YIWANCHENG
              } else {
                uni.showToast({ title: result.message || '操作失败', icon: 'none' })
              }
            } catch (e) {
              uni.showToast({ title: '操作失败', icon: 'none' })
            }
          }
        }
      })
    },
    
    // 去支付
    toPay(order) {
      uni.navigateTo({
        url: `/pages/order/pay?id=${order.id}&orderNo=${order.orderNo}&total=${order.finalTotal}`
      })
    },
    
    // 去订单详情
    toDetail(orderId, merchantUserId) {
			this.$Router.push({
				path: '/pages/order/detail',
				query: {
				  id:orderId,
					merchantUserId:merchantUserId
				}
			})
    },
    
    // 联系商家
    contactMerchant(order) {
      const items = []
      const actions = []
      
      // 如果有商家ID，支持在线联系
      if (order.merchantId || order.merchantUserId) {
        items.push('在线联系')
        actions.push('chat')
      }
      
      // 如果有商家电话，支持拨打电话
      if (order.storePhone) {
        items.push('拨打电话')
        actions.push('call')
      }
      
      // 如果既没有商家ID也没有电话
      if (items.length === 0) {
        uni.showToast({ title: '暂无商家联系方式', icon: 'none' })
        return
      }
      
      uni.showActionSheet({
        itemList: items,
        success: (res) => {
          const action = actions[res.tapIndex]
          if (action === 'chat') {
            this.chatWithMerchant(order)
          } else if (action === 'call') {
            this.callMerchant(order.storePhone)
          }
        }
      })
    },
    
    // 在线联系商家 - 直接进入对应门店的聊天页面
    chatWithMerchant(order) {
      const targetId = order.merchantUserId || order.storeId || order.merchantId
      if (!targetId) {
        uni.showToast({ title: '商家信息不存在', icon: 'none' })
        return
      }
      this.$Router.push({
        path: '/pages/im/chat',
        query: {
          userId: targetId,
          userName: encodeURIComponent(order.storeName || '商家'),
          orderId: order.id,
          isBusiness: true,
          fromUserId: order.userId,
          storeId: order.storeId || ''
        }
      })
    },
    
    // 拨打电话给商家
    callMerchant(phone) {
      uni.makePhoneCall({
        phoneNumber: phone
      })
    },
    
    // 联系骑手
    contactRider(order) {
      // if (!order.riderPhone) {
      //   uni.showToast({ title: '暂无骑手联系方式', icon: 'none' })
      //   return
      // }
      
      uni.showActionSheet({
        itemList: ['在线联系', '拨打电话'],
        success: (res) => {
          if (res.tapIndex === 0) {
            this.chatWithRider(order)
          } else if (res.tapIndex === 1) {
            this.callRider(order.riderPhone)
          }
        }
      })
    },
    
    chatWithRider(order) {
      if (!order.riderId) {
        uni.showToast({ title: '骑手信息不存在', icon: 'none' })
        return
      }
      
      uni.navigateTo({
        url: `/pages/im/chat?userId=${order.riderId}&userName=${encodeURIComponent(order.riderName || '骑手')}&orderId=${order.id}`
      })
    },
    
    callRider(phone) {
      uni.makePhoneCall({
        phoneNumber: phone
      })
    },
    
    // 查看配送信息
    viewDelivery(order) {
      const mid = order.merchantUserId ? `&merchantUserId=${order.merchantUserId}` : ''
      uni.navigateTo({
        url: `/pages/order/detail?id=${order.id}&tab=delivery${mid}`
      })
    },

    // 商品图加载失败（如历史失效图片域名）回退占位图
    onGoodsImgError(order, index) {
      const item = order && order.items && order.items[index]
      if (item && item.goodsImg !== this.defaultGoodsImg) {
        this.$set(item, 'goodsImg', this.defaultGoodsImg)
      }
    },
    
    // 去评价
    goReview(order) {
      uni.navigateTo({
        url: `/pages/order/review?id=${order.id}`
      })
    },
    
    // 再来一单
    buyAgain(order) {
      // 跳转到商家页面
      uni.switchTab({
        url: '/pages/home/home'
      })
    },
    
    // 去点餐
    goStore() {
      uni.switchTab({ url: '/pages/home/home' })
    },
    
    // 检查登录状态
    checkLogin() {
      const token = this.$utils.getStorage('token')
      // 统一判断逻辑：token 必须是字符串且非空
      if (!token || typeof token !== 'string' || token === '{}' || token.trim() === '') {
        uni.navigateTo({
          url: '/pages/user/login?redirect=' + encodeURIComponent('/pages/order/list')
        })
        return false
      }
      return true
    }
  }
}
</script>

<style lang="scss" scoped>
$primary: $app-primary;

.order-list-page {
  min-height: 100vh;
  background: $app-bg;
  display: flex;
  flex-direction: column;
}

// 顶部tab
.order-tab {
  display: flex;
  background: #fff;
  padding: 20rpx 0;
  position: sticky;
  top: 0;
  z-index: 100;
  border-bottom: 1rpx solid $app-line;

  .tab-item {
    flex: 1;
    text-align: center;
    font-size: 28rpx;
    color: $app-text-secondary;
    padding: 16rpx 0;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;

    &.active {
      color: $app-text;
      font-weight: 700;

      &::after {
        content: "";
        position: absolute;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 44rpx;
        height: 6rpx;
        background: $app-gradient;
        border-radius: 6rpx;
      }
    }
    
    .badge {
      background: $app-danger;
      color: #fff;
      font-size: 20rpx;
      min-width: 32rpx;
      height: 32rpx;
      line-height: 32rpx;
      text-align: center;
      border-radius: 16rpx;
      margin-left: 8rpx;
      padding: 0 8rpx;
    }
  }
}

// 滚动区域
.order-scroll {
  flex: 1;
  height: calc(100vh - 100rpx);
}

// 空订单
.empty-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 150rpx;

  .empty-icon {
    font-size: 100rpx;
    margin-bottom: 30rpx;
  }

  .empty-icons {
    margin-bottom: 30rpx;
  }

  .empty-text {
    font-size: 28rpx;
    color: $app-text-tertiary;
    margin-bottom: 40rpx;
  }

  .empty-btn {
    width: 240rpx;
    height: $app-btn-height;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
    background: $app-gradient-btn;
    color: #fff;
    font-size: $app-font-size-base;
    font-weight: 600;
    border-radius: $app-btn-radius;
    border: none;
    box-shadow: 0 8rpx 18rpx rgba(255, 93, 58, 0.3);
  }
}

// 订单卡片
.order-card {
  background: #fff;
  border-radius: $app-radius-lg;
  margin: 20rpx 24rpx;
  padding: 30rpx;
  box-shadow: $app-shadow-card;

  // 倒计时提示
  .countdown-tips {
    margin-bottom: 20rpx;
    
    .countdown-box {
      display: flex;
      align-items: center;
      padding: 16rpx 20rpx;
      background: #fff8ec;
      border-radius: $app-radius-sm;
      border: 1rpx solid #ffe9c2;
      
      &.countdown-warning {
        background: #fff1ef;
        border-color: #ffd3cb;
        animation: pulse-warning 1.5s ease-in-out infinite;
      }
      
      .countdown-icon {
        font-size: 28rpx;
        margin-right: 12rpx;
      }
      
      .countdown-text {
        font-size: 24rpx;
        color: #b45309;
        flex: 1;
      }
    }
  }

  // 头部
  .order-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;

    .order-no {
      font-size: 26rpx;
      color: $app-text-tertiary;
    }

    .order-status {
      font-size: 26rpx;
      color: $app-primary;
      font-weight: 600;

      &.wait-pay {
        color: $app-danger;
      }

      &.canceled,
      &.refunded {
        color: $app-text-tertiary;
      }

      &.finished {
        color: $app-success;
      }
    }
  }

  // 门店
  .store-info {
    display: flex;
    align-items: center;
    margin-bottom: 24rpx;

    .store-logo {
      width: 48rpx;
      height: 48rpx;
      border-radius: $app-radius-sm;
      margin-right: 16rpx;
    }

    .store-name {
      font-size: 28rpx;
      color: $app-text;
      font-weight: 700;
      flex: 1;
    }
  }

  // 商品列表
  .goods-list {
    border-top: 1rpx dashed $app-line;
    padding-top: 20rpx;
    margin-bottom: 24rpx;

    .goods-item {
      display: flex;
      align-items: center;
      padding: 12rpx 0;
      font-size: 26rpx;

      .goods-img {
        width: 80rpx;
        height: 80rpx;
        border-radius: $app-radius-sm;
        margin-right: 20rpx;
        flex-shrink: 0;
      }

      .goods-info {
        flex: 1;
        overflow: hidden;
      }

      .goods-name {
        color: $app-text;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .goods-spec {
        font-size: 22rpx;
        color: $app-text-tertiary;
        margin-top: 4rpx;
      }

      .goods-count {
        color: $app-text-tertiary;
        margin: 0 20rpx;
        min-width: 60rpx;
        text-align: center;
      }

      .goods-price {
        color: $app-text;
        font-weight: 700;
        min-width: 100rpx;
        text-align: right;
      }
    }

    .more-goods {
      padding: 10rpx 0 0 100rpx;
      font-size: 24rpx;
      color: $app-text-tertiary;
    }
  }

  // 底部
  .order-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 20rpx;
    border-top: 1rpx solid $app-line;

    .total-info {
      display: flex;
      align-items: baseline;
      font-size: 24rpx;
      color: $app-text-tertiary;

      .total-label {
        margin-left: 16rpx;
        color: $app-text-secondary;
      }

      .total-price {
        color: $app-primary;
        font-size: 32rpx;
        font-weight: 700;
      }
    }

    .btn-group {
      display: flex;
      gap: 16rpx;

      .order-btn {
        height: $app-btn-height-sm;
        padding: 0 24rpx;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 26rpx;
        border-radius: $app-btn-radius;
        border: none;
        line-height: 1;

        &.line {
          background: #fff;
          border: 2rpx solid $app-line;
          color: $app-text-secondary;
        }

        &.primary {
          background: $app-gradient-btn;
          color: #fff;
          font-weight: 600;
        }
        
        &::after {
          border: none;
        }
      }
    }
  }
}

// 加载更多
.load-more {
  text-align: center;
  padding: 30rpx 0;
  font-size: 24rpx;
  color: $app-text-tertiary;
}

// 即将超时脉冲动画
@keyframes pulse-warning {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
</style>
