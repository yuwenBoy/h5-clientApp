<template>
  <view class="settings-page">
    <!-- 顶部导航 -->
    <view class="nav-bar">
      <view class="nav-left">
        <view class="nav-back" @click="goBack">
          <image class="back-icon" src="/static/img/user/left.png" mode="widthFix"></image>
        </view>
        <text class="nav-title">设置</text>
      </view>
    </view>

    <view class="settings-group">
      <view class="settings-item" @click="toAddressList">
        <view class="item-left">
          <uni-icons type="location-filled" size="20" color="#ff5d3a"></uni-icons>
          <text class="item-text">收货地址管理</text>
        </view>
        <uni-icons type="arrowright" size="16" color="#c9cdd4"></uni-icons>
      </view>

      <view class="settings-item" @click="clearCache">
        <view class="item-left">
          <uni-icons type="trash-filled" size="20" color="#ff5d3a"></uni-icons>
          <text class="item-text">清理本地缓存</text>
        </view>
        <text class="item-extra">位置/临时数据</text>
      </view>

      <view class="settings-item" @click="contactService">
        <view class="item-left">
          <uni-icons type="chatbubble-filled" size="20" color="#ff5d3a"></uni-icons>
          <text class="item-text">联系客服</text>
        </view>
        <uni-icons type="arrowright" size="16" color="#c9cdd4"></uni-icons>
      </view>

      <view class="settings-item" @click="aboutUs">
        <view class="item-left">
          <uni-icons type="info-filled" size="20" color="#ff5d3a"></uni-icons>
          <text class="item-text">关于我们</text>
        </view>
        <text class="item-extra">v{{ version }}</text>
      </view>
    </view>

    <view class="settings-group" v-if="isLogin">
      <view class="settings-item logout" @click="handleLogout">
        <text class="logout-text">退出登录</text>
      </view>
    </view>
  </view>
</template>

<script>
import uniIcons from '@/components/uni-icons/uni-icons.vue'

export default {
  components: {
    uniIcons
  },
  data() {
    return {
      isLogin: false,
      version: '1.0.0'
    }
  },
  onShow() {
    const token = this.$utils.getStorage('token')
    this.isLogin = !!(token && typeof token === 'string' && token !== '{}' && token.trim() !== '')
  },
  methods: {
    goBack() {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/user/user' })
      })
    },
    toAddressList() {
      this.$Router.push({ path: '/pages/user/address/list' })
    },
    clearCache() {
      this.$utils.removeStorage('locationInfo')
      this.$utils.removeStorage('lastLocation')
      this.$utils.removeStorage('selectedCity')
      this.$utils.toast('已清理本地缓存')
    },
    contactService() {
      this.$Router.push({
        path: '/pages/im/chat',
        query: {
          userId: 19,
          userName: encodeURIComponent('系统客服')
        }
      })
    },
    aboutUs() {
      uni.showModal({
        title: '关于我们',
        content: `顾客端 v${this.version}\n提供门店浏览、在线点餐与订单配送服务`,
        showCancel: false,
        confirmText: '知道了'
      })
    },
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (!res.confirm) return
          this.$utils.removeStorage('token')
          this.$utils.removeStorage('userInfo')
          this.$utils.removeStorage('mix')
          this.isLogin = false
          this.$utils.toast('已退出登录')
          uni.reLaunch({ url: '/pages/user/user' })
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.settings-page {
  min-height: 100vh;
  background: $app-bg;
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(var(--status-bar-height) + 20rpx) 30rpx 20rpx;
  background: #fff;
  position: sticky;
  top: 0;
  z-index: 100;
  border-bottom: 1rpx solid $app-line;

  .nav-left {
    display: flex;
    align-items: center;
    gap: 20rpx;
  }

  .nav-back {
    width: 60rpx;
    height: 60rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .back-icon {
    width: 36rpx;
    height: 36rpx;
  }

  .nav-title {
    font-size: $app-font-size-title;
    font-weight: 700;
    color: $app-text;
  }
}

.settings-group {
  margin: 24rpx 24rpx 0;
  background: $app-card;
  border-radius: $app-radius-lg;
  overflow: hidden;
  box-shadow: $app-shadow-card;
}

.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 104rpx;
  padding: 0 30rpx;
  border-bottom: 1rpx solid $app-line;

  &:last-child {
    border-bottom: none;
  }

  &:active {
    background: $app-bg;
  }

  .item-left {
    display: flex;
    align-items: center;
    gap: 18rpx;
  }

  .item-text {
    font-size: $app-font-size-base;
    color: $app-text;
  }

  .item-extra {
    font-size: 24rpx;
    color: $app-text-tertiary;
  }

  &.logout {
    justify-content: center;
  }

  .logout-text {
    font-size: $app-font-size-base;
    font-weight: 600;
    color: $app-danger;
  }
}
</style>
