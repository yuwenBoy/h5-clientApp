<!-- pages/order/confirm.vue -->
<template>
  <view class="confirm-page">
    <!-- 1. 地址栏 -->
    <view class="address-section" @click="selectAddress">
      <view class="address-bg"></view>
      <view class="address-content" v-if="defaultAddress">
        <view class="address-top">
          <text class="address-tag">家</text>
          <text class="address-detail">{{ defaultAddress.detail }}</text>
        </view>
        <view class="address-bottom">
          <text class="name">{{ defaultAddress.name }}</text>
          <text class="phone">{{ defaultAddress.phone }}</text>
        </view>
      </view>
      <view class="address-empty" v-else>
        <text class="add-icon">+</text>
        <text class="add-text">添加收货地址</text>
      </view>
      <uni-icons type="right" size="14" color="#ffffff" class="arrow" />
    </view>

    <!-- 2. 送达时间 -->
    <view class="time-section" @click="selectTime">
      <view class="time-left">
        <text class="label">送达时间</text>
        <text class="value" :class="{ fast: selectedTime.isFast }">
          {{ selectedTime.text }}
        </text>
      </view>
      <view class="time-right">
        <text class="sub-text">{{ selectedTime.subText }}</text>
        <uni-icons type="right" size="14" color="#a6abb5" />
      </view>
    </view>

    <!-- 3. 商品列表 -->
    <view class="goods-section">
      <view class="store-header">
        <image class="store-icon" :src="(storeInfo.logo ? $utils.processImageUrl(storeInfo.logo) : defaultStoreLogo)" />
        <text class="store-name">{{ storeInfo.name || '未获取到门店信息' }}</text>
      </view>
      
      <view class="goods-list">
        <view class="goods-item" v-for="(item, index) in cartList" :key="index">
          <image class="goods-img" :src="(item.img ? $utils.processImageUrl(item.img) : defaultGoodsImg)" mode="aspectFill" />
          <view class="goods-info">
            <text class="goods-name">{{ item.name }}</text>
            <text class="goods-sku" v-if="item.specName">{{ item.specName }}</text>
            <view class="goods-bottom">
              <text class="goods-price">¥{{ item.price }}</text>
              <text class="goods-count">x{{ item.count }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 费用明细 -->
      <view class="fee-list">
        <view class="fee-item">
          <text class="fee-label">商品总价</text>
          <text class="fee-value">¥{{ goodsTotal }}</text>
        </view>
        <view class="fee-item">
          <text class="fee-label">配送费</text>
          <text class="fee-value" :class="{ free: deliveryFee === 0 }">
            {{ deliveryFee === 0 ? '免配送费' : '¥' + deliveryFee }}
          </text>
        </view>
        <view class="fee-item" v-if="discount > 0">
          <text class="fee-label">店铺优惠</text>
          <text class="fee-value discount">-¥{{ discount }}</text>
        </view>
        <view class="fee-item" v-if="couponDiscount > 0">
          <text class="fee-label">红包/券</text>
          <text class="fee-value discount">-¥{{ couponDiscount }}</text>
        </view>
      </view>

      <view class="total-row">
        <text class="total-label">合计</text>
        <text class="total-price">¥{{ finalTotal }}</text>
      </view>
    </view>

    <!-- 4. 备注 -->
    <view class="remark-section" @click="editRemark">
      <text class="label">订单备注</text>
      <view class="remark-content">
        <text class="remark-text" :class="{ empty: !remark }">
          {{ remark || '口味、偏好等要求' }}
        </text>
        <uni-icons type="right" size="14" color="#a6abb5" />
      </view>
    </view>

    <!-- 5. 支付方式 -->
    <view class="pay-section">
      <view class="pay-title">支付方式</view>
      <view class="pay-options">
        <view 
          class="pay-item" 
          :class="{ active: payMethod === 'wechat' }"
          @click="payMethod = 'wechat'"
        >
          <image class="pay-icon" src="/static/img/wechat-pay.png" />
          <text class="pay-name">微信支付</text>
          <view class="pay-check">
            <view class="check-circle" v-if="payMethod === 'wechat'"></view>
          </view>
        </view>
        <view 
          class="pay-item" 
          :class="{ active: payMethod === 'alipay' }"
          @click="payMethod = 'alipay'"
        >
          <image class="pay-icon" src="/static/img/alipay.png" />
          <text class="pay-name">支付宝</text>
          <view class="pay-check">
            <view class="check-circle" v-if="payMethod === 'alipay'"></view>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部占位 -->
    <view class="bottom-placeholder"></view>

    <!-- 6. 底部固定栏 -->
    <view class="submit-bar">
      <view class="submit-content">
        <view class="price-wrap">
          <view class="price-row">
            <text class="total-label">合计</text>
            <text class="price-symbol">¥</text>
            <text class="price-value">{{ finalTotal }}</text>
          </view>
          <view class="discount-row" v-if="discount > 0 || couponDiscount > 0">
            <text class="discount-text">已优惠¥{{ (discount + couponDiscount).toFixed(2) }}</text>
            <text class="count-text">共{{ cartCount }}件</text>
          </view>
          <view class="count-row" v-else>
            <text class="count-text">共{{ cartCount }}件</text>
          </view>
        </view>
        <button 
          class="submit-btn" 
          :class="{ disabled: !canSubmit }"
          :disabled="!canSubmit"
          @click="submitOrder"
        >
          {{ submitBtnText }}
        </button>
      </view>
    </view>

    <!-- 送达时间弹窗 -->
    <uni-popup ref="timePopup" type="bottom">
      <view class="time-popup">
        <view class="popup-header">
          <text>选择送达时间</text>
          <uni-icons type="closeempty" size="18" color="#a6abb5" @click="$refs.timePopup.close()" />
        </view>
        <view class="time-list">
          <view 
            class="time-item" 
            v-for="(time, index) in timeOptions" 
            :key="index"
            :class="{ active: selectedTime.value === time.value }"
            @click="selectTimeOption(time)"
          >
            <text class="time-text">{{ time.text }}</text>
            <text class="time-sub">{{ time.subText }}</text>
            <uni-icons v-if="selectedTime.value === time.value" type="checkmarkempty" size="18" color="#ff5d3a" />
          </view>
        </view>
      </view>
    </uni-popup>

    <!-- 备注弹窗 -->
    <uni-popup ref="remarkPopup" type="center">
      <view class="remark-popup">
        <view class="popup-title">订单备注</view>
        <textarea 
          class="remark-input" 
          v-model="tempRemark" 
          placeholder="请输入口味、偏好等要求"
          maxlength="100"
        />
        <view class="popup-btns">
          <button class="btn-cancel" @click="$refs.remarkPopup.close()">取消</button>
          <button class="btn-confirm" @click="confirmRemark">确定</button>
        </view>
      </view>
    </uni-popup>
  </view>
</template>
 <script>
export default {
   data() {
     return {
       defaultAddress: null, // 不写死，从接口取
       selectedTime: {
         value: 'fast',
         text: '尽快送达',
         subText: '预计30分钟',
         isFast: true
       },
       timeOptions: [
         { value: 'fast', text: '尽快送达', subText: '预计30分钟', isFast: true },
         { value: '12:00', text: '12:00', subText: '准时达' },
         { value: '12:30', text: '12:30', subText: '准时达' },
         { value: '13:00', text: '13:00', subText: '准时达' },
         { value: '13:30', text: '13:30', subText: '准时达' },
         { value: '14:00', text: '14:00', subText: '准时达' }
       ],
       storeInfo: {}, // 从缓存取
       cartList: [],  // 从缓存取
       storeId: null,
       deliveryFee: 0,
       discount: 0,
       couponDiscount: 0,
       remark: '',
       tempRemark: '',
       payMethod: 'wechat',
       defaultStoreLogo: '/static/logo.png',
       defaultGoodsImg: '/static/goods.png'
     }
   },
   computed: {
     goodsTotal() {
       return this.cartList.reduce((sum, item) => sum + parseFloat(item.price) * item.count, 0).toFixed(2)
     },
     cartCount() {
       return this.cartList.reduce((sum, item) => sum + item.count, 0)
     },
     finalTotal() {
       const total = parseFloat(this.goodsTotal) + this.deliveryFee - this.discount - this.couponDiscount
       return total < 0 ? '0.00' : total.toFixed(2)
     },
     minOrderAmount() {
       return this.storeInfo.min_order_amount || 30
     },
     canSubmit() {
       // 起送价按商品金额判断（与服务端口径一致，不含配送费）
       return parseFloat(this.goodsTotal) >= this.minOrderAmount && this.defaultAddress
     },
     submitBtnText() {
       if (!this.defaultAddress) return '请选择地址'
       if (parseFloat(this.goodsTotal) < this.minOrderAmount) {
         return `差¥${(this.minOrderAmount - parseFloat(this.goodsTotal)).toFixed(2)}起送`
       }
       return '提交订单'
     }
   },
   onLoad(options) {
     this.storeId = this.resolveStoreId(options)
     this.checkLogin()
     this.getDefaultAddress()
     this.getCartData()
     this.getStoreData()
     this.refreshStoreInfo()
   },
   methods: {
     // 兼容 ?storeId= 与 ?params= 两种入参
     resolveStoreId(options) {
       if (options && options.storeId) return options.storeId
       if (options && options.params) {
         try {
           return JSON.parse(options.params).storeId || null
         } catch (e) {}
         try {
           return JSON.parse(decodeURIComponent(options.params)).storeId || null
         } catch (e) {}
       }
       return null
     },
     // 登录校验
     checkLogin() {
       const token = this.$utils.getStorage('token')
       if (!token) {
         uni.showModal({
           title: '请先登录',
           success: res => {
             if (res.confirm) uni.navigateTo({ url: '/pages/user/login' })
             else uni.navigateBack()
           }
         })
       }
     },
 
     // 获取默认地址（真实接口）
     async getDefaultAddress() {
       const { result } = await this.$request.get(this.$apis.user.defaultAddress)
       this.defaultAddress = result
     },
 
    // 从缓存取购物车（按门店隔离）
    getCartData() {
      const key = this.storeId ? `cartList_${this.storeId}` : 'cartList'
      this.cartList = uni.getStorageSync(key) || []
    },

    // 从缓存取门店信息（按门店隔离）
    getStoreData() {
      const key = this.storeId ? `storeInfo_${this.storeId}` : 'storeInfo'
      const store = uni.getStorageSync(key)
      if (store) {
        this.storeInfo = store
        this.deliveryFee = store.delivery_fee || 0
      }
    },

    // 拉取门店实时信息，提交前复核营业状态
    async refreshStoreInfo() {
      if (!this.storeId) return
      try {
        const { result } = await this.$request.post(this.$apis.index.storeDetail, { storeId: this.storeId })
        if (result && result.storeInfo) {
          this.storeInfo = { ...this.storeInfo, ...result.storeInfo }
          this.deliveryFee = this.storeInfo.delivery_fee || 0
          uni.setStorageSync(`storeInfo_${this.storeId}`, this.storeInfo)
        }
      } catch (e) {}
    },
 
     selectAddress() {
       uni.navigateTo({ url: '/pages/address/list?select=true' })
     },
     selectTime() {
       this.$refs.timePopup.open()
     },
     selectTimeOption(time) {
       this.selectedTime = time
       this.$refs.timePopup.close()
     },
     editRemark() {
       this.tempRemark = this.remark
       this.$refs.remarkPopup.open()
     },
     confirmRemark() {
       this.remark = this.tempRemark
       this.$refs.remarkPopup.close()
     },
 
     // 提交订单（最终版）
     async submitOrder() {
       // 提交前复核门店营业状态
       if (Number(this.storeInfo.status) === 4) {
         uni.showToast({ title: '门店休息中，暂不接单', icon: 'none' })
         return
       }
       if (this.storeInfo.is_open === false) {
         uni.showToast({ title: '门店已打烊，暂不接单', icon: 'none' })
         return
       }
       if (!this.canSubmit) return
 
       const orderData = {
         addressId: this.defaultAddress.id,
         addressName: this.defaultAddress.name,
         addressPhone: this.defaultAddress.phone,
         addressDetail: this.defaultAddress.detail,
         deliveryTime: this.selectedTime.text,
         storeId: this.storeInfo.id,
         storeName: this.storeInfo.name,
         goods:JSON.stringify(this.cartList.map(item => ({
           productId: item.productId,
           productName: item.name,
           specId: item.specId || null,
           specName: item.specText || '',
           attributes: item.selectedOptions || null,
           price: item.price,
           count: item.count
         }))),
         remark: this.remark,
         payMethod: this.payMethod,
         goodsTotal: this.goodsTotal,
         deliveryFee: this.deliveryFee,
         discount: this.discount,
         couponDiscount: this.couponDiscount,
         finalTotal: this.finalTotal
       }
 
      let res
      try {
        res = await this.$request.post(this.$apis.order.create, orderData)
      } catch (err) {
        // 服务端校验失败（金额变化/商品下架/未达起送价等）
        const message = (err && err.data && err.data.message) || '下单失败，请稍后重试'
        uni.showToast({ title: message, icon: 'none' })
        return
      }
      
      // 兼容多种返回格式
      const isSuccess = res.code === 0 || res.code === 200 || res.success === true
      if (isSuccess) {
        uni.showToast({ title: '订单创建成功' })
        uni.removeStorageSync(this.storeId ? `cartList_${this.storeId}` : 'cartList')
        setTimeout(() => {
          uni.redirectTo({ url: `/pages/order/list` })
        }, 1500)
      } else {
        uni.showToast({ title: res.message || '创建失败', icon: 'none' })
      }
     }
   }
 }
 </script>

<style lang="scss" scoped>
$primary: $app-primary;

.confirm-page {
  min-height: 100vh;
  background: $app-bg;
  padding-bottom: calc(120rpx + env(safe-area-inset-bottom));
}

// 1. 地址栏
.address-section {
  position: relative;
  background: $app-gradient;
  border-radius: 0 0 32rpx 32rpx;
  padding: 34rpx 30rpx 40rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
  box-shadow: 0 10rpx 24rpx rgba(255, 93, 58, 0.18);
  
  .address-bg {
    position: absolute;
    top: -120rpx;
    right: -80rpx;
    left: auto;
    width: 300rpx;
    height: 300rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.12);
    background-image: none;
  }
  
  .address-content {
    position: relative;
    .address-top {
      display: flex;
      align-items: center;
      margin-bottom: 16rpx;
      
      .address-tag {
        padding: 4rpx 14rpx;
        background: rgba(255, 255, 255, 0.24);
        color: #fff;
        font-size: 22rpx;
        font-weight: 600;
        border-radius: 999rpx;
        margin-right: 16rpx;
        flex-shrink: 0;
      }
      
      .address-detail {
        flex: 1;
        font-size: 34rpx;
        font-weight: 700;
        color: #fff;
        line-height: 1.4;
        padding-right: 40rpx;
      }
    }
    
    .address-bottom {
      padding-left: 0;
      
      .name, .phone {
        font-size: 26rpx;
        color: rgba(255, 255, 255, 0.88);
        margin-right: 20rpx;
      }
    }
  }
  
  .address-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 30rpx 0;
    position: relative;
    
    .add-icon {
      width: 48rpx;
      height: 48rpx;
      background: rgba(255, 255, 255, 0.24);
      color: #fff;
      font-size: 32rpx;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 16rpx;
    }
    
    .add-text {
      font-size: 30rpx;
      font-weight: 600;
      color: #fff;
    }
  }
  
  .arrow {
    position: absolute;
    right: 30rpx;
    top: 50%;
    transform: translateY(-50%);
  }
}

// 2. 送达时间
.time-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: $app-radius-lg;
  padding: 30rpx;
  margin: 0 24rpx 20rpx;
  box-shadow: $app-shadow-card;
  
  .time-left {
    display: flex;
    align-items: center;
    
    .label {
      font-size: 28rpx;
      color: $app-text;
      font-weight: 600;
      margin-right: 20rpx;
    }
    
    .value {
      font-size: 28rpx;
      color: $app-text;
      font-weight: 700;
      
      &.fast {
        color: $app-primary;
      }
    }
  }
  
  .time-right {
    display: flex;
    align-items: center;
    
    .sub-text {
      font-size: 26rpx;
      color: $app-text-tertiary;
      margin-right: 10rpx;
    }
  }
}

// 3. 商品区域
.goods-section {
  background: #fff;
  border-radius: $app-radius-lg;
  padding: 30rpx;
  margin: 0 24rpx 20rpx;
  box-shadow: $app-shadow-card;
  
  .store-header {
    display: flex;
    align-items: center;
    padding-bottom: 20rpx;
    border-bottom: 1rpx solid $app-line;
    margin-bottom: 20rpx;
    
    .store-icon {
      width: 48rpx;
      height: 48rpx;
      border-radius: $app-radius-sm;
      margin-right: 16rpx;
    }
    
    .store-name {
      font-size: 28rpx;
      color: $app-text;
      font-weight: 700;
    }
  }
  
  .goods-list {
    .goods-item {
      display: flex;
      padding: 20rpx 0;
      
      .goods-img {
        width: 120rpx;
        height: 120rpx;
        border-radius: $app-radius-sm;
        margin-right: 20rpx;
        background: $app-bg;
      }
      
      .goods-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        
        .goods-name {
          font-size: 28rpx;
          color: $app-text;
          line-height: 1.4;
        }
        
        .goods-sku {
          font-size: 24rpx;
          color: $app-text-tertiary;
        }
        
        .goods-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          
          .goods-price {
            font-size: 28rpx;
            color: $app-text;
            font-weight: 700;
          }
          
          .goods-count {
            font-size: 26rpx;
            color: $app-text-tertiary;
          }
        }
      }
    }
  }
  
  .fee-list {
    margin-top: 20rpx;
    padding-top: 20rpx;
    border-top: 1rpx dashed $app-line;
    
    .fee-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 16rpx;
      
      .fee-label {
        font-size: 26rpx;
        color: $app-text-secondary;
      }
      
      .fee-value {
        font-size: 26rpx;
        color: $app-text;
        
        &.free, &.discount {
          color: $app-primary;
        }
      }
    }
  }
  
  .total-row {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    margin-top: 20rpx;
    padding-top: 20rpx;
    border-top: 1rpx solid $app-line;
    
    .total-label {
      font-size: 26rpx;
      color: $app-text-secondary;
      margin-right: 20rpx;
    }
    
    .total-price {
      font-size: 36rpx;
      color: $app-primary;
      font-weight: 700;
    }
  }
}

// 4. 备注
.remark-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: $app-radius-lg;
  padding: 30rpx;
  margin: 0 24rpx 20rpx;
  box-shadow: $app-shadow-card;
  
  .label {
    font-size: 28rpx;
    color: $app-text;
    font-weight: 600;
  }
  
  .remark-content {
    display: flex;
    align-items: center;
    flex: 1;
    margin-left: 20rpx;
    justify-content: flex-end;
    
    .remark-text {
      font-size: 26rpx;
      color: $app-text;
      max-width: 400rpx;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin-right: 10rpx;
      
      &.empty {
        color: $app-text-tertiary;
      }
    }
  }
}

// 5. 支付方式
.pay-section {
  background: #fff;
  border-radius: $app-radius-lg;
  padding: 30rpx;
  margin: 0 24rpx 20rpx;
  box-shadow: $app-shadow-card;
  
  .pay-title {
    font-size: 28rpx;
    color: $app-text;
    font-weight: 700;
    margin-bottom: 20rpx;
  }
  
  .pay-options {
    .pay-item {
      display: flex;
      align-items: center;
      padding: 20rpx 0;
      border-bottom: 1rpx solid $app-line;
      
      &:last-child {
        border-bottom: none;
        padding-bottom: 0;
      }
      
      &.active {
        .pay-name {
          color: $app-primary;
        }
      }
      
      .pay-icon {
        width: 48rpx;
        height: 48rpx;
        margin-right: 20rpx;
      }
      
      .pay-name {
        flex: 1;
        font-size: 28rpx;
        color: $app-text;
      }
      
      .pay-check {
        width: 36rpx;
        height: 36rpx;
        border: 2rpx solid $app-line;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        
        .check-circle {
          width: 20rpx;
          height: 20rpx;
          background: $app-primary;
          border-radius: 50%;
        }
      }
    }
  }
}

// 底部占位
.bottom-placeholder {
  height: 140rpx;
}

// 6. 底部固定栏（优化版）
.submit-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  z-index: 100;
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: $app-shadow-float;
  
  .submit-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16rpx 24rpx;
    height: 100rpx;
    box-sizing: border-box;
  }
  
  .price-wrap {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    
    .price-row {
      display: flex;
      align-items: baseline;
      
      .total-label {
        font-size: 24rpx;
        color: $app-text-secondary;
        margin-right: 8rpx;
      }
      
      .price-symbol {
        font-size: 22rpx;
        color: $app-primary;
        font-weight: 700;
      }
      
      .price-value {
        font-size: 38rpx;
        color: $app-primary;
        font-weight: 700;
        line-height: 1;
      }
    }
    
    .discount-row, .count-row {
      display: flex;
      align-items: center;
      margin-top: 4rpx;
      gap: 16rpx;
      
      text {
        font-size: 20rpx;
        color: $app-text-tertiary;
      }
    }
  }
  
  .submit-btn {
    min-width: 180rpx;
    height: 76rpx;
    padding: 0 32rpx;
    margin: 0;
    margin-left: 20rpx;
    background: $app-gradient-btn;
    color: #fff;
    font-size: 28rpx;
    font-weight: 700;
    border-radius: 999rpx;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    white-space: nowrap;
    box-shadow: 0 8rpx 18rpx rgba(255, 93, 58, 0.3);
    
    &.disabled {
      background: #d9dce1;
      box-shadow: none;
    }
    
    &:active {
      opacity: 0.9;
    }
  }
}

// 弹窗样式
.time-popup {
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 30rpx;
  
  .popup-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30rpx;
    
    text {
      font-size: 32rpx;
      font-weight: 700;
      color: $app-text;
    }
  }
  
  .time-list {
    max-height: 600rpx;
    overflow-y: auto;
    
    .time-item {
      display: flex;
      align-items: center;
      padding: 30rpx 0;
      border-bottom: 1rpx solid $app-line;
      
      &.active {
        .time-text {
          color: $app-primary;
        }
      }
      
      .time-text {
        font-size: 30rpx;
        color: $app-text;
        margin-right: 20rpx;
      }
      
      .time-sub {
        flex: 1;
        font-size: 26rpx;
        color: $app-text-tertiary;
      }
    }
  }
}

.remark-popup {
  background: #fff;
  border-radius: $app-radius-lg;
  padding: 40rpx;
  width: 600rpx;
  
  .popup-title {
    font-size: 32rpx;
    font-weight: 700;
    color: $app-text;
    text-align: center;
    margin-bottom: 30rpx;
  }
  
  .remark-input {
    width: 100%;
    height: 200rpx;
    background: $app-bg;
    border-radius: $app-radius-md;
    padding: 20rpx;
    font-size: 28rpx;
    color: $app-text;
    box-sizing: border-box;
  }
  
  .popup-btns {
    display: flex;
    justify-content: space-between;
    margin-top: 30rpx;
    
    button {
      flex: 1;
      margin: 0 10rpx;
      padding: 20rpx 0;
      font-size: 28rpx;
      border-radius: 999rpx;
      border: none;
      
      &.btn-cancel {
        background: $app-bg;
        color: $app-text-secondary;
      }
      
      &.btn-confirm {
        background: $app-gradient-btn;
        color: #fff;
        font-weight: 700;
      }
    }
  }
}
</style>