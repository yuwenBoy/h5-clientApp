<template>
  <view class="address-page" @click="closeAllSwipe">
    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <view class="nav-left">
        <view class="nav-back" @click.stop="goBack">
          <image class="back-icon" src="/static/img/user/left.png" mode="widthFix"></image>
        </view>
        <text class="nav-title">收货地址</text>
      </view>
      <view class="nav-right">
        <text class="nav-action manage" @click="toggleManage">
          {{ isManageMode ? '退出管理' : '管理' }}
        </text>
        <text class="nav-action add" v-if="!isManageMode" @click="goAddAddress">新增地址</text>
      </view>
    </view>

    <!-- 加载骨架屏 -->
    <address-list-skeleton v-if="loading" />

    <!-- 地址列表 -->
    <scroll-view 
      scroll-y 
      class="address-scroll" 
      :class="{ 'has-list': addressList.length }"
      v-else-if="addressList.length"
      @click.stop
    >
      <view class="address-list">
        <view 
          class="address-card" 
          v-for="(item, index) in addressList" 
          :key="index"
          :class="{ 'is-default': item.isDefault, 'is-open': item.translateX < -50 }"
        >
          <!-- 操作按钮层 - 在底层 -->
          <view class="slide-actions">
            <view class="slide-btn default" @click="setDefaultAddress(item.id, index)" v-if="!item.isDefault">
              <uni-icons type="checkbox-filled" size="20" color="#fff"></uni-icons>
              <text class="slide-btn-text">默认</text>
            </view>
            <view class="slide-btn edit" @click="goEditAddress(item, index)">
              <uni-icons type="compose" size="20" color="#fff"></uni-icons>
              <text class="slide-btn-text">编辑</text>
            </view>
            <view class="slide-btn delete" @click="deleteAddress(item.id, index)">
              <uni-icons type="trash-filled" size="20" color="#fff"></uni-icons>
              <text class="slide-btn-text">删除</text>
            </view>
          </view>
          
          <!-- 地址内容层 - 在上层，可滑动 -->
          <view class="card-content"
            :class="{ dragging: movingIndex === index }"
            @touchstart="touchStart($event, index)"
            @touchmove="touchMove($event, index)"
            @touchend="touchEnd($event, index)"
            @click="handleCardClick(item)"
            :style="{ transform: `translateX(${item.translateX || 0}px)` }"
          >
            <!-- 管理模式选择框 -->
            <view class="select-checkbox" v-if="isManageMode" @click.stop="toggleSelect(item)">
              <view class="checkbox" :class="{ 'checked': selectedIds.includes(item.id) }">
                <text class="check-icon" v-if="selectedIds.includes(item.id)">✓</text>
              </view>
            </view>
            
            <view class="card-main">
              <!-- 地址（第一行，大字体） -->
              <view class="address-row">
                <text class="address-text">{{ item.province }}{{ item.city }}{{ item.area }}{{ item.detailAddress }}</text>
              </view>
              
              <!-- 姓名+电话（第二行） -->
              <view class="user-row">
                <text class="user-name">{{ item.receiver }}</text>
                <text class="user-phone">{{ item.phone }}</text>
                <text class="default-badge" v-if="item.isDefault">默认</text>
              </view>
            </view>
            
            <view class="drag-hint">
              <uni-icons type="left" size="14" color="#17181c"></uni-icons>
            </view>
          </view>
        </view>
        
        <view class="list-tips">左滑地址卡片可编辑或删除</view>
        <view class="list-bottom"></view>
      </view>
    </scroll-view>

    <!-- 空状态 / 加载失败 -->
    <view class="empty-state" v-else-if="!loading">
      <view class="empty-illustration">
        <view class="empty-bg">
          <uni-icons type="location" size="80" color="#dfe2e8"></uni-icons>
        </view>
      </view>
      <text class="empty-title">{{ loadError ? '加载失败' : '暂无收货地址' }}</text>
      <text class="empty-desc">{{ loadError ? '请检查网络后重试' : '添加地址后可以快速下单，享受便捷服务' }}</text>
      <view class="empty-btn" @click="loadError ? getAddressList() : goAddAddress">
        <text class="empty-btn-text">{{ loadError ? '重新加载' : '添加新地址' }}</text>
      </view>
    </view>

    <!-- 底部操作栏（仅管理模式显示） -->
    <view class="bottom-bar" v-if="isManageMode">
      <view class="manage-bar">
        <view class="select-all" @click="toggleSelectAll">
          <view class="checkbox" :class="{ 'checked': selectedIds.length === addressList.length && addressList.length > 0 }">
            <text class="check-icon" v-if="selectedIds.length === addressList.length && addressList.length > 0">✓</text>
          </view>
          <text class="select-text">{{ selectedIds.length === addressList.length && addressList.length > 0 ? '取消全选' : '全选' }}</text>
        </view>
        <view class="delete-btn" :class="{ 'disabled': selectedIds.length === 0 }" @click="batchDelete">
          <text class="delete-text">删除{{ selectedIds.length > 1 ? '(' + selectedIds.length + ')' : '' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import AddressListSkeleton from '@/components/skeleton-screen/address-list-skeleton.vue'

export default {
  components: {
    AddressListSkeleton
  },
  data() {
    return {
      addressList: [],
      loading: true, // 首次进入先显示骨架屏，避免空状态闪现
      requesting: false, // 防止重复请求
      hasLoaded: false, // 区分首次进入与从编辑页返回
      loadError: false,
      fromOrder: false,
      movingIndex: -1,
      startX: 0,
      startY: 0,
      moveX: 0,
      slideBtnWidth: 120, // 每个按钮宽度(rpx)
      isManageMode: false, // 管理模式
      selectedIds: [] // 选中的地址ID列表
    };
  },
  onLoad(options) {
    this.fromOrder = options.from === 'order'
    this.fromHome = options.from === 'home'
    // 检查登录状态
    if (!this.checkLogin()) {
      this.loading = false
      return
    }
    this.getAddressList();
  },
  onShow() {
    // 首次进入已由 onLoad 加载，避免重复请求；从新增/编辑地址返回时刷新
    if (!this.hasLoaded) return
    const token = this.$utils.getStorage('token')
    if (token && token !== '{}') {
      this.getAddressList();
    }
  },
  methods: {
    goBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        uni.navigateBack({
          success: () => {},
          fail: () => {
            // 处理 navigateBack 失败的情况
            uni.switchTab({ url: '/pages/home/home' });
          }
        });
      } else {
        // 如果没有上一页，跳转到首页
        uni.switchTab({ url: '/pages/home/home' });
      }
    },

    // 关闭所有滑开的卡片
    closeAllSwipe(e) {
      // 如果点击的是卡片内容区域，不处理（让卡片的click事件处理）
      if (e && e.target) {
        let target = e.target;
        while (target) {
          if (target.classList && target.classList.contains('card-content')) {
            return;
          }
          target = target.parentElement;
        }
      }
      
      // 关闭所有卡片
      this.addressList.forEach((item, i) => {
        if (item.translateX && item.translateX < 0) {
          this.$set(this.addressList[i], 'translateX', 0);
        }
      });
    },

    // 触摸开始
    touchStart(e, index) {
      this.movingIndex = index
      this.startX = e.touches[0].clientX
      this.startY = e.touches[0].clientY
      this.moveX = this.addressList[index].translateX || 0
      
      // 关闭其他已滑开的卡片
      this.addressList.forEach((item, i) => {
        if (i !== index && item.translateX !== 0) {
          this.$set(this.addressList[i], 'translateX', 0)
        }
      })
    },

    // rpx 转 px
    rpxToPx(rpx) {
      const windowWidth = uni.getSystemInfoSync().windowWidth
      return rpx * windowWidth / 750
    },

    // 当前卡片操作按钮总宽度（默认地址只有「编辑/删除」2 个按钮）
    getSlideMaxPx(item) {
      const btnCount = item && item.isDefault ? 2 : 3
      return this.rpxToPx(btnCount * 120)
    },

    // 触摸移动
    touchMove(e, index) {
      if (this.movingIndex !== index) return
      
      const currentX = e.touches[0].clientX
      const currentY = e.touches[0].clientY
      const deltaX = currentX - this.startX
      const deltaY = currentY - this.startY
      
      // 判断是左右滑动还是上下滑动
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
        // 左右滑动
        let translateX = this.moveX + deltaX
        const maxSlide = this.getSlideMaxPx(this.addressList[index])
        
        // 限制滑动范围
        if (translateX > 0) {
          translateX = 0
        } else if (translateX < -maxSlide) {
          translateX = -maxSlide
        }
        
        this.$set(this.addressList[index], 'translateX', translateX)
      }
    },

    // 触摸结束
    touchEnd(e, index) {
      const item = this.addressList[index]
      const translateX = item.translateX || 0
      const maxSlide = this.getSlideMaxPx(item)
      
      // 根据滑动距离决定是否展开或收起
      if (translateX < -maxSlide / 3) {
        // 展开显示所有按钮
        this.$set(item, 'translateX', -maxSlide)
      } else {
        // 收起
        this.$set(item, 'translateX', 0)
      }
      
      this.movingIndex = -1
    },

    selectAddress(item) {
      // 如果卡片已经滑开，点击时收起
      if (item.translateX && item.translateX < -30) {
        this.$set(item, 'translateX', 0)
        return
      }
      
      // 从订单页进入时选择地址
      if (this.fromOrder) {
        const pages = getCurrentPages()
        const prevPage = pages[pages.length - 2]
        if (prevPage && prevPage.$vm) {
          prevPage.$vm.selectedAddress = item
        }
        uni.navigateBack()
      }
      
      // 从首页进入时选择地址，更新首页位置
      if (this.fromHome) {
        if (item.latitude && item.longitude) {
          // 保存到缓存，供首页使用
          uni.setStorageSync('locationInfo', {
            name: item.detailAddress || item.address,
            lat: parseFloat(item.latitude),
            lng: parseFloat(item.longitude)
          })
          uni.setStorageSync('lastLocation', {
            lat: parseFloat(item.latitude),
            lng: parseFloat(item.longitude)
          })
          uni.showToast({ title: '已切换收货地址', icon: 'success' })
        }
        uni.navigateBack()
      }
    },

    // 处理卡片点击
    handleCardClick(item) {
      if (this.isManageMode) {
        // 管理模式下点击卡片切换选中状态
        this.toggleSelect(item)
      } else {
        // 非管理模式下正常选择地址
        this.selectAddress(item)
      }
    },

    async getAddressList() {
      if (this.requesting) return
      this.requesting = true
      // 仅首次加载显示骨架屏，刷新/下拉刷新时保留现有列表
      this.loading = !this.hasLoaded
      this.loadError = false
      try {
        const res = await this.$request.post(this.$apis.user.getAddressList);
        const list = res && Array.isArray(res.result) ? res.result : []
        this.addressList = list.map(item => ({
          ...item,
          translateX: 0
        }));
        this.hasLoaded = true
      } catch (error) {
        this.loadError = true
        this.$utils.toast('获取地址失败');
      } finally {
        this.requesting = false
        this.loading = false
      }
    },

    goAddAddress() {
      uni.navigateTo({
        url: '/pages/user/address/edit'
      });
    },

    // 切换管理模式
    toggleManage() {
      this.isManageMode = !this.isManageMode
      if (!this.isManageMode) {
        // 退出管理模式时清空选中状态
        this.selectedIds = []
      }
    },

    // 切换单个地址选中状态
    toggleSelect(item) {
      if (!this.isManageMode) return
      
      const index = this.selectedIds.indexOf(item.id)
      if (index > -1) {
        this.selectedIds.splice(index, 1)
      } else {
        this.selectedIds.push(item.id)
      }
    },

    // 全选/取消全选
    toggleSelectAll() {
      if (this.selectedIds.length === this.addressList.length) {
        // 取消全选
        this.selectedIds = []
      } else {
        // 全选
        this.selectedIds = this.addressList.map(item => item.id)
      }
    },

    // 批量删除选中的地址
    batchDelete() {
      if (this.selectedIds.length === 0) {
        uni.showToast({ title: '请选择要删除的地址', icon: 'none' })
        return
      }
      
      uni.showModal({
        title: '删除地址',
        content: `确定删除选中的 ${this.selectedIds.length} 个地址吗？`,
        confirmColor: '#ff5d3a',
        success: async (res) => {
          if (res.confirm) {
            try {
              // 批量删除
              await this.$request.post(this.$apis.user.batchDeleteAddress || '/client/user/address/batchDelete', {
                ids: this.selectedIds
              })
              this.$utils.toast('删除成功')
              this.selectedIds = []
              this.isManageMode = false
              this.getAddressList()
            } catch (error) {
              this.$utils.toast('删除失败')
            }
          }
        }
      })
    },

    goEditAddress(item, index) {
      // 先收起滑动
      this.$set(this.addressList[index], 'translateX', 0)
      setTimeout(() => {
        uni.navigateTo({
          url: `/pages/user/address/edit?addressId=${item.id}`
        });
      }, 300);
    },

    async setDefaultAddress(addressId, index) {
      // 先收起滑动
      if (index !== undefined) {
        this.$set(this.addressList[index], 'translateX', 0);
      }
      
      uni.showModal({
        title: '设置默认地址',
        content: '确定将该地址设为默认地址吗？',
        confirmColor: '#ff5d3a',
        success: async (res) => {
          if (res.confirm) {
            try {
              await this.$request.post(this.$apis.user.setDefaultAddress, { id: addressId });
              this.$utils.toast('已设为默认地址');
              this.getAddressList();
            } catch (error) {
              this.$utils.toast('设置失败');
            }
          }
        }
      });
    },

    async deleteAddress(addressId, index) {
      // 先收起滑动
      if (index !== undefined) {
        this.$set(this.addressList[index], 'translateX', 0);
      }
      
      uni.showModal({
        title: '删除地址',
        content: '确定删除该地址吗？删除后不可恢复',
        confirmColor: '#ff5d3a',
        success: async (res) => {
          if (res.confirm) {
            try {
              await this.$request.post(this.$apis.user.deleteAddress, { id: addressId });
              this.$utils.toast('删除成功');
              this.getAddressList();
            } catch (error) {
              this.$utils.toast('删除失败');
            }
          }
        }
      });
    },
    
    // 检查登录状态
    checkLogin() {
      const token = this.$utils.getStorage('token')
      // 统一判断逻辑：token 必须是字符串且非空
      if (!token || typeof token !== 'string' || token === '{}' || token.trim() === '') {
        uni.navigateTo({
          url: '/pages/user/login?redirect=' + encodeURIComponent('/pages/user/address/list')
        })
        return false
      }
      return true
    }
  }
};
</script>

<style lang="scss" scoped>
.address-page {
  min-height: 100vh;
  background: $app-bg;
}

// 导航栏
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

    .back-icon {
      width: 36rpx;
      height: 36rpx;
    }

    &:active {
      opacity: 0.6;
    }
  }

  .nav-title {
    font-size: 34rpx;
    font-weight: 700;
    color: $app-text;
  }

  .nav-right {
    display: flex;
    align-items: center;
    gap: 30rpx;

    .nav-action {
      font-size: 28rpx;

      &.manage {
        color: $app-text-secondary;
      }

      &.add {
        color: $app-primary;
        font-weight: 600;
      }
    }
  }
}

// 地址列表
.address-scroll {
  &.has-list {
    max-height: calc(100vh - 200rpx - var(--status-bar-height));
  }
}

.address-list {
  padding: 0;

  .address-card {
    position: relative;
    margin: 20rpx 24rpx;
    border-radius: $app-radius-lg;
    overflow: hidden;

    &:first-child {
      margin-top: 24rpx;
    }
  }

  // 滑动操作按钮 - 固定在右侧，初始被内容层覆盖
  .slide-actions {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: stretch;
    z-index: 1;

    .slide-btn {
      width: 120rpx;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8rpx;

      &.default {
        background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
      }

      &.edit {
        background: linear-gradient(135deg, #a78bfa 0%, #7c5cfc 100%);
      }

      &.delete {
        background: linear-gradient(135deg, #f97066 0%, #f04438 100%);
        border-top-right-radius: $app-radius-lg;
        border-bottom-right-radius: $app-radius-lg;
      }

      &-text {
        font-size: 22rpx;
        color: #fff;
        font-weight: 600;
      }
    }
  }

  // 卡片内容 - 覆盖在按钮层上方
  .card-content {
    position: relative;
    z-index: 2;
    width: 100%;
    background: #fff;
    border-radius: $app-radius-lg;
    padding: 30rpx;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    min-width: 0;
    transition: transform 0.3s ease;
    box-shadow: $app-shadow-card;

    // 拖动过程中取消过渡，避免跟手迟滞
    &.dragging {
      transition: none;
    }

    .card-main {
      flex: 1;
      min-width: 0;
    }

    // 地址行（第一行，大字体）
    .address-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 12rpx;

      .address-text {
        flex: 1;
        font-size: 32rpx;
        font-weight: 600;
        color: $app-text;
        line-height: 1.5;
        word-break: break-all;
      }

    }

    // 用户信息行（第二行，小字体）
    .user-row {
      display: flex;
      align-items: baseline;
      gap: 16rpx;

      .user-name {
        font-size: 26rpx;
        color: $app-text-secondary;
      }

      .user-phone {
        font-size: 26rpx;
        color: $app-text-secondary;
      }
			
			.default-badge {
			  background: $app-primary-soft;
			  color: $app-primary;
			  font-size: 22rpx;
			  padding: 4rpx 14rpx;
			  border-radius: 999rpx;
			  margin-left: 16rpx;
			  flex-shrink: 0;
			}
    }

    .drag-hint {
      margin-left: 20rpx;
      padding: 10rpx;
      flex-shrink: 0;
    }
  }

  .list-tips {
    text-align: center;
    font-size: 24rpx;
    color: $app-text-tertiary;
    padding: 20rpx;
  }

  .list-bottom {
    height: 40rpx;
  }
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 200rpx;

  .empty-illustration {
    margin-bottom: 40rpx;

    .empty-bg {
      width: 200rpx;
      height: 200rpx;
      background: #fff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8rpx 40rpx rgba(23, 24, 28, 0.08);
    }
  }

  .empty-title {
    font-size: 36rpx;
    font-weight: 700;
    color: $app-text;
    margin-bottom: 16rpx;
  }

  .empty-desc {
    font-size: 28rpx;
    color: $app-text-tertiary;
    margin-bottom: 60rpx;
  }

  .empty-btn {
    width: 400rpx;
    height: $app-btn-height-lg;
    background: $app-gradient-btn;
    border-radius: $app-btn-radius;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
    box-shadow: 0 8rpx 24rpx rgba(255, 93, 58, 0.3);

    &:active {
      opacity: 0.9;
    }

    .empty-btn-text {
      font-size: $app-font-size-base;
      color: #fff;
      font-weight: 600;
    }
  }
}

// 底部操作栏
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 40rpx calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: $app-shadow-float;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

// 管理模式底部栏
.manage-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;

  .select-all {
    display: flex;
    align-items: center;
    gap: 12rpx;

    .checkbox {
      width: 40rpx;
      height: 40rpx;
      border: 2rpx solid $app-line;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      &.checked {
        background: $app-primary;
        border-color: $app-primary;
      }

      .check-icon {
        font-size: 24rpx;
        color: #fff;
        font-weight: bold;
        line-height: 1;
      }
    }

    .select-text {
      font-size: 28rpx;
      color: $app-text-secondary;
    }
  }

  .delete-btn {
    height: $app-btn-height;
    padding: 0 40rpx;
    background: $app-danger;
    border-radius: $app-btn-radius;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;

    &.disabled {
      background: #d9dce1;
    }

    .delete-text {
      font-size: 28rpx;
      color: #fff;
      font-weight: 600;
    }
  }
}

// 选择框
.select-checkbox {
  padding: 8rpx 20rpx 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;

  .checkbox {
    width: 40rpx;
    height: 40rpx;
    border: 2rpx solid $app-line;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;

    &.checked {
      background: $app-primary;
      border-color: $app-primary;
    }

    .check-icon {
      font-size: 24rpx;
      color: #fff;
      font-weight: bold;
      line-height: 1;
    }
  }
}
</style>
