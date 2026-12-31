<!-- pages/order/confirm.vue -->
<template>
  <view class="confirm-page">
    <!-- 1. 地址栏 -->
    <view class="address-section" @click="openAddressPopup">
      <view class="address-bg"></view>
      <view class="address-bg address-bg--small"></view>
      <view class="address-content" v-if="defaultAddress">
        <view class="address-top">
          <text class="address-tag">送</text>
          <text class="address-detail">{{ defaultAddress.detail }}</text>
        </view>
        <view class="address-bottom">
          <text class="name">{{ defaultAddress.name }}</text>
          <text class="phone">{{ defaultAddress.phone }}</text>
        </view>
      </view>
      <view class="address-empty" v-else>
        <view class="add-icon"><uni-icons type="plus" size="18" color="#fff" /></view>
        <text class="add-text">添加收货地址</text>
      </view>
      <view class="address-switch">
        <text>切换</text>
        <uni-icons type="arrowright" size="12" color="#fff" />
      </view>
    </view>

    <!-- 配送范围提示 -->
    <view class="delivery-tip" v-if="deliveryCheck === false">
      <uni-icons type="info" size="16" color="#ff5d3a" />
      <text>{{ deliveryCheckReason || '收货地址不在门店配送范围内，请更换地址' }}</text>
    </view>

    <!-- 2. 送达时间 -->
    <view class="time-section" @click="selectTime">
      <view class="time-left">
        <view class="time-badge"><uni-icons type="navigate-filled" size="15" color="#ff5d3a" /></view>
        <text class="label">送达时间</text>
        <text class="value" :class="{ fast: selectedTime.isFast }">{{ selectedTime.text }}</text>
      </view>
      <view class="time-right">
        <text class="sub-text">{{ selectedTime.subText }}</text>
        <uni-icons type="arrowright" size="13" color="#a6abb5" />
      </view>
    </view>

    <!-- 3. 商品列表 -->
    <view class="goods-section">
      <view class="store-header">
        <image class="store-icon" :src="(storeInfo.logo ? $utils.processImageUrl(storeInfo.logo) : defaultStoreLogo)" />
        <text class="store-name">{{ storeInfo.name || '未获取到门店信息' }}</text>
        <uni-icons type="arrowright" size="13" color="#a6abb5" />
      </view>

      <view class="goods-list">
        <view class="goods-item" v-for="(item, index) in cartList" :key="index">
          <image class="goods-img" :src="(item.img ? $utils.processImageUrl(item.img) : defaultGoodsImg)" mode="aspectFill" />
          <view class="goods-info">
            <text class="goods-name">{{ item.name }}</text>
            <text class="goods-sku" v-if="item.specName">{{ item.specName }}</text>
            <view class="goods-bottom">
              <text class="goods-price"><text class="yuan">¥</text>{{ item.price }}</text>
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

      <view class="saved-row" v-if="discount > 0 || couponDiscount > 0">
        <text class="saved-tag">已优惠</text>
        <text class="saved-price">¥{{ (discount + couponDiscount).toFixed(2) }}</text>
      </view>
    </view>

    <!-- 4. 备注 -->
    <view class="remark-section" @click="editRemark">
      <text class="label">订单备注</text>
      <view class="remark-content">
        <text class="remark-text" :class="{ empty: !remark }">
          {{ remark || '口味、偏好等要求' }}
        </text>
        <uni-icons type="arrowright" size="13" color="#a6abb5" />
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
          <view class="pay-icon pay-icon--wechat">微</view>
          <text class="pay-name">微信支付</text>
          <view class="pay-check" :class="{ checked: payMethod === 'wechat' }">
            <uni-icons v-if="payMethod === 'wechat'" type="checkmarkempty" size="14" color="#fff" />
          </view>
        </view>
        <view
          class="pay-item"
          :class="{ active: payMethod === 'alipay' }"
          @click="payMethod = 'alipay'"
        >
          <view class="pay-icon pay-icon--alipay">支</view>
          <text class="pay-name">支付宝</text>
          <view class="pay-check" :class="{ checked: payMethod === 'alipay' }">
            <uni-icons v-if="payMethod === 'alipay'" type="checkmarkempty" size="14" color="#fff" />
          </view>
        </view>
      </view>
    </view>

    <!-- 底部占位 -->
    <view class="bottom-placeholder"></view>

    <!-- 6. 底部固定栏：立即支付 + 价格 -->
    <view class="submit-bar">
      <button
        class="submit-btn"
        :class="{ disabled: !canSubmit }"
        :disabled="!canSubmit"
        @click="submitOrder"
      >
        <block v-if="canSubmit">
          <text class="btn-text">立即支付</text>
          <text class="btn-price"><text class="btn-symbol">¥</text>{{ finalTotal }}</text>
        </block>
        <text v-else class="btn-text">{{ submitBtnText }}</text>
      </button>
    </view>

    <!-- 收货地址底部弹窗 -->
    <uni-popup ref="addressPopup" type="bottom">
      <view class="address-popup">
        <view class="popup-header">
          <text class="popup-title">选择收货地址</text>
          <uni-icons type="closeempty" size="20" color="#a6abb5" @click="$refs.addressPopup.close()" />
        </view>
        <scroll-view scroll-y class="address-popup-list">
          <view
            class="popup-address-item"
            v-for="item in addressList"
            :key="item.id"
            :class="{ active: defaultAddress && String(defaultAddress.id) === String(item.id) }"
            @click="chooseAddress(item)"
          >
            <view class="item-main">
              <view class="item-detail">{{ formatFullAddress(item) }}</view>
              <view class="item-user">
                <text class="item-name">{{ item.receiver }}</text>
                <text class="item-phone">{{ item.phone }}</text>
                <text class="item-default" v-if="item.isDefault">默认</text>
              </view>
            </view>
            <uni-icons
              v-if="defaultAddress && String(defaultAddress.id) === String(item.id)"
              type="checkmarkempty"
              size="20"
              color="#ff5d3a"
            />
          </view>
          <view class="popup-empty" v-if="!addressList.length">暂无收货地址，请先新增</view>
        </scroll-view>
        <view class="popup-footer">
          <view class="popup-add-btn" @click="goAddAddress">
            <uni-icons type="plus-filled" size="18" color="#ff5d3a" />
            <text>新增收货地址</text>
          </view>
        </view>
      </view>
    </uni-popup>

    <!-- 送达时间弹窗 -->
    <uni-popup ref="timePopup" type="bottom">
      <view class="time-popup">
        <view class="popup-header">
          <text class="popup-title">选择送达时间</text>
          <uni-icons type="closeempty" size="20" color="#a6abb5" @click="$refs.timePopup.close()" />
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
import { formatFullAddress } from '@/utils/address.js';

export default {
   data() {
     return {
       defaultAddress: null, // 从接口取
       addressList: [], // 地址弹窗列表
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
       deliveryCheck: null, // null=无需校验/未知，false=超出配送范围，true=可配送
       deliveryCheckReason: '',
       deliveryFee: 0,
       discount: 0,
       couponDiscount: 0,
       remark: '',
       tempRemark: '',
       payMethod: 'wechat',
       submitting: false,
       defaultStoreLogo: '/static/logo.png',
       defaultGoodsImg: '/static/logo.png'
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
       const val = this.storeInfo ? this.storeInfo.min_order_amount : undefined
       if (val === undefined || val === null || val === '') return 30
       return Number(val) || 0
     },
     canSubmit() {
       // 起送价按商品金额判断（与服务端口径一致，不含配送费）
       return this.deliveryCheck !== false && parseFloat(this.goodsTotal) >= this.minOrderAmount && this.defaultAddress
     },
     submitBtnText() {
       if (!this.defaultAddress) return '请选择地址'
       if (this.deliveryCheck === false) return '收货地址超出配送范围'
       if (parseFloat(this.goodsTotal) < this.minOrderAmount) {
         return `差¥${(this.minOrderAmount - parseFloat(this.goodsTotal)).toFixed(2)}起送`
       }
       return '立即支付'
     }
   },
   watch: {
     defaultAddress() {
       this.checkDeliveryArea()
     }
   },
   onLoad(options) {
     this.storeId = this.resolveStoreId(options)
     this.checkLogin()
     this.getDefaultAddress()
     this.loadAddressList()
     this.getCartData()
     this.getStoreData()
     this.refreshStoreInfo()
   },
   onShow() {
     // 从新增/编辑地址页返回时刷新弹窗中的地址列表
     if (this.addressList !== null) this.loadAddressList()
   },
   methods: {
     formatFullAddress,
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

     // 统一地址字段（接口原始字段 receiver/detailAddress 与视图字段 name/detail）
     normalizeAddress(item) {
       if (!item) return null
       return {
         id: item.id,
         name: item.name || item.receiver || item.addressName || '',
         phone: item.phone || item.addressPhone || '',
         detail: item.detail || formatFullAddress(item),
         isDefault: !!item.isDefault,
         latitude: item.latitude !== undefined ? item.latitude : item.lat,
         longitude: item.longitude !== undefined ? item.longitude : item.lng
       }
     },

     // 获取默认地址（真实接口）
     async getDefaultAddress() {
       try {
         const { result } = await this.$request.get(this.$apis.user.defaultAddress)
         this.defaultAddress = this.normalizeAddress(result)
         if (!this.defaultAddress) await this.loadAddressList()
       } catch (e) {
         // 没有默认地址时回退到地址列表首条
         await this.loadAddressList()
         if (this.addressList.length) {
           this.defaultAddress = this.normalizeAddress(this.addressList[0])
         }
       }
     },

     // 加载收货地址列表（用于底部弹窗选择）
     async loadAddressList() {
       try {
         const res = await this.$request.post(this.$apis.user.getAddressList)
         this.addressList = (res && res.success && Array.isArray(res.result)) ? res.result : []
       } catch (e) {
         this.addressList = []
       }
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
          this.checkDeliveryArea()
        }
      } catch (e) {}
    },

    // 校验当前收货地址是否在门店配送范围内，并同步配送费/起送价
    // 注意：必须按「收货地址」坐标判断，不能用「当前定位」代替（两者往往不是同一个位置）
    async checkDeliveryArea() {
      if (!this.storeId || !this.defaultAddress) return
      const pointLat = this.defaultAddress.latitude
      const pointLng = this.defaultAddress.longitude
      const payload = { storeId: this.storeId, addressId: this.defaultAddress.id }
      if (pointLat && pointLng) {
        payload.lat = Number(pointLat)
        payload.lng = Number(pointLng)
      }
      try {
        const { result } = await this.$request.post(this.$apis.index.checkDeliveryArea, payload)
        if (!result) return
        if (result.canDeliver) {
          this.deliveryCheck = true
          this.deliveryCheckReason = ''
          this.deliveryFee = Number(result.deliveryFee) || 0
          this.storeInfo = { ...this.storeInfo, min_order_amount: result.minOrderAmount }
        } else {
          this.deliveryCheck = false
          this.deliveryCheckReason = result.reason || '收货地址不在门店配送范围内'
        }
      } catch (e) {
        // 校验失败时不允许下单，避免超区订单进入后端
        this.deliveryCheck = false
        this.deliveryCheckReason = '配送范围校验失败，请稍后重试'
      }
    },

     // 打开底部地址选择弹窗
     openAddressPopup() {
       this.loadAddressList()
       this.$refs.addressPopup.open()
     },
     // 选中地址弹窗中的某条地址
     chooseAddress(item) {
       this.defaultAddress = this.normalizeAddress(item)
       this.$refs.addressPopup.close()
     },
     // 新增收货地址
     goAddAddress() {
       this.$refs.addressPopup.close()
       uni.navigateTo({ url: '/pages/user/address/edit' })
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

     // 提交订单（防重 + 提交前校验）
     async submitOrder() {
       if (this.submitting) return
       if (!this.canSubmit) {
         uni.showToast({ title: this.submitBtnText || '暂不可下单', icon: 'none' })
         return
       }
       this.submitting = true
       try {
         await this.doSubmitOrder()
       } finally {
         this.submitting = false
       }
     },

     async doSubmitOrder() {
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
         lat: this.defaultAddress.latitude,
         lng: this.defaultAddress.longitude,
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
        uni.removeStorageSync(this.storeId ? `cartList_${this.storeId}` : 'cartList')
        // 提取订单信息
        const order = res.result || res.data || res
        const orderId = order && order.id
        const orderNo = (order && order.orderNo) || ''
        const total = (order && order.finalTotal != null) ? order.finalTotal : this.finalTotal
        if (orderId) {
          // 模拟支付：下单成功后直接完成支付
          let payRes = null
          try {
            payRes = await this.$request.post(this.$apis.pay.unified, {
              orderId,
              payType: this.payMethod
            })
          } catch (err) {
            payRes = null
          }
          const payOk = payRes && (payRes.code === 0 || payRes.code === 200 || payRes.success === true)
          if (payOk) {
            uni.showToast({ title: '支付成功' })
            setTimeout(() => uni.redirectTo({ url: '/pages/order/list' }), 1500)
          } else {
            // 支付未完成：进入支付页继续支付
            uni.showToast({ title: '订单已创建，请完成支付', icon: 'none' })
            setTimeout(() => {
              uni.redirectTo({ url: `/pages/order/pay?id=${orderId}&orderNo=${orderNo}&total=${total}` })
            }, 1500)
          }
          return
        }
        uni.showToast({ title: '订单创建成功' })
        setTimeout(() => uni.redirectTo({ url: '/pages/order/list' }), 1500)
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
  padding-bottom: calc(130rpx + env(safe-area-inset-bottom));
}

// 1. 地址栏
.address-section {
  position: relative;
  background: $app-gradient;
  border-radius: 0;
  padding: 40rpx 32rpx 44rpx;
  margin-bottom: 16rpx;
  overflow: hidden;

  .address-bg {
    position: absolute;
    top: -140rpx;
    right: -90rpx;
    width: 340rpx;
    height: 340rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);

    &--small {
      top: auto;
      right: 120rpx;
      bottom: -150rpx;
      width: 220rpx;
      height: 220rpx;
      background: rgba(255, 255, 255, 0.07);
    }
  }

  .address-content {
    position: relative;

    .address-top {
      display: flex;
      align-items: flex-start;
      margin-bottom: 18rpx;

      .address-tag {
        padding: 4rpx 12rpx;
        background: rgba(255, 255, 255, 0.96);
        color: $app-primary;
        font-size: 20rpx;
        font-weight: 700;
        border-radius: 8rpx;
        margin-right: 14rpx;
        margin-top: 4rpx;
        flex-shrink: 0;
      }

      .address-detail {
        flex: 1;
        font-size: 32rpx;
        font-weight: 700;
        color: #fff;
        line-height: 1.45;
      }
    }

    .address-bottom {
      display: flex;
      align-items: center;
      padding-right: 100rpx;

      .name, .phone {
        font-size: 25rpx;
        color: rgba(255, 255, 255, 0.9);
        margin-right: 20rpx;
      }
    }
  }

  .address-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 34rpx 0;
    position: relative;

    .add-icon {
      width: 48rpx;
      height: 48rpx;
      background: rgba(255, 255, 255, 0.24);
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

  .address-switch {
    position: absolute;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    font-size: 22rpx;
    color: rgba(255, 255, 255, 0.95);
    padding: 12rpx 24rpx;
    background: rgba(255, 255, 255, 0.22);
    border-radius: 0;

    text {
      margin-right: 2rpx;
    }
  }
}

// 2. 送达时间
.time-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: 0;
  padding: 28rpx 30rpx;
  margin: 0 0 16rpx;

  .time-left {
    display: flex;
    align-items: center;

    .time-badge {
      width: 40rpx;
      height: 40rpx;
      border-radius: 12rpx;
      background: $app-primary-soft;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 14rpx;
    }

    .label {
      font-size: 28rpx;
      color: $app-text;
      font-weight: 600;
      margin-right: 16rpx;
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
      font-size: 24rpx;
      color: $app-text-tertiary;
      margin-right: 8rpx;
    }
  }
}

// 3. 商品区域
.goods-section {
  background: #fff;
  border-radius: 0;
  padding: 28rpx 30rpx;
  margin: 0 0 16rpx;

  .store-header {
    display: flex;
    align-items: center;
    padding-bottom: 22rpx;
    border-bottom: 1rpx solid $app-line;

    .store-icon {
      width: 44rpx;
      height: 44rpx;
      border-radius: 10rpx;
      margin-right: 14rpx;
      background: $app-bg;
    }

    .store-name {
      flex: 1;
      font-size: 28rpx;
      color: $app-text;
      font-weight: 700;
    }
  }

  .goods-list {
    .goods-item {
      display: flex;
      padding: 24rpx 0;

      .goods-img {
        width: 136rpx;
        height: 136rpx;
        border-radius: $app-radius-md;
        margin-right: 20rpx;
        background: $app-bg;
        flex-shrink: 0;
      }

      .goods-info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;

        .goods-name {
          font-size: 28rpx;
          color: $app-text;
          font-weight: 500;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .goods-sku {
          font-size: 23rpx;
          color: $app-text-tertiary;
          margin-top: 6rpx;
        }

        .goods-bottom {
          display: flex;
          justify-content: space-between;
          align-items: baseline;

          .goods-price {
            font-size: 30rpx;
            color: $app-text;
            font-weight: 700;

            .yuan {
              font-size: 22rpx;
              margin-right: 2rpx;
            }
          }

          .goods-count {
            font-size: 24rpx;
            color: $app-text-tertiary;
          }
        }
      }
    }
  }

  .fee-list {
    padding-top: 20rpx;
    border-top: 1rpx dashed $app-line;

    .fee-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 16rpx;

      .fee-label {
        font-size: 25rpx;
        color: $app-text-secondary;
      }

      .fee-value {
        font-size: 25rpx;
        color: $app-text;

        &.free, &.discount {
          color: $app-primary;
        }
      }
    }
  }

  .saved-row {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    padding-top: 16rpx;
    border-top: 1rpx solid $app-line;

    .saved-tag {
      font-size: 22rpx;
      color: #fff;
      background: $app-gradient-btn;
      padding: 4rpx 12rpx;
      border-radius: 6rpx;
      margin-right: 12rpx;
    }

    .saved-price {
      font-size: 28rpx;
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
  border-radius: 0;
  padding: 28rpx 30rpx;
  margin: 0 0 16rpx;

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
      font-size: 25rpx;
      color: $app-text;
      max-width: 420rpx;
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
  border-radius: 0;
  padding: 28rpx 30rpx;
  margin: 0 0 16rpx;

  .pay-title {
    font-size: 28rpx;
    color: $app-text;
    font-weight: 700;
    margin-bottom: 10rpx;
  }

  .pay-options {
    .pay-item {
      display: flex;
      align-items: center;
      padding: 22rpx 0;
      border-bottom: 1rpx solid $app-line;

      &:last-child {
        border-bottom: none;
      }

      &.active {
        .pay-name {
          color: $app-text;
          font-weight: 600;
        }
      }

      .pay-icon {
        width: 48rpx;
        height: 48rpx;
        border-radius: 14rpx;
        color: #fff;
        font-size: 26rpx;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 18rpx;
        flex-shrink: 0;

        &--wechat {
          background: #07c160;
        }

        &--alipay {
          background: #1677ff;
        }
      }

      .pay-name {
        flex: 1;
        font-size: 28rpx;
        color: $app-text;
      }

      .pay-check {
        width: 36rpx;
        height: 36rpx;
        border: 2rpx solid #d9dce1;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;

        &.checked {
          background: $app-primary;
          border-color: $app-primary;
        }
      }
    }
  }
}

// 底部占位
.bottom-placeholder {
  height: 140rpx;
}

// 6. 底部固定栏（去掉合计与件数，整宽按钮、小圆角）
.submit-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  z-index: 100;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  box-shadow: $app-shadow-float;

  .submit-btn {
    width: 100%;
    height: 88rpx;
    padding: 0 28rpx;
    margin: 0;
    background: $app-gradient-btn;
    color: #fff;
    font-size: 30rpx;
    font-weight: 700;
    border-radius: 12rpx;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
    line-height: 1;

    .btn-text {
      font-size: 28rpx;
      font-weight: 700;
    }

    .btn-price {
      font-size: 30rpx;
      font-weight: 700;
      margin-left: 8rpx;

      .btn-symbol {
        font-size: 22rpx;
        margin-right: 2rpx;
      }
    }

    &.disabled {
      background: #d9dce1;
      color: #fff;
      box-shadow: none;
    }

    &:active {
      opacity: 0.9;
    }
  }
}

// 弹窗通用标题
.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;

  .popup-title {
    font-size: 32rpx;
    font-weight: 700;
    color: $app-text;
  }
}

// 地址选择底部弹窗
.address-popup {
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx 30rpx calc(20rpx + env(safe-area-inset-bottom));

  .address-popup-list {
    max-height: 60vh;
  }

  .popup-address-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 20rpx;
    margin-bottom: 14rpx;
    background: $app-bg;
    border: 2rpx solid transparent;
    border-radius: $app-radius-md;

    &.active {
      background: #fff3ed;
      border-color: rgba(255, 93, 58, 0.3);

      .item-detail {
        color: $app-primary;
      }
    }

    .item-main {
      flex: 1;
      min-width: 0;
      margin-right: 16rpx;
    }

    .item-detail {
      font-size: 28rpx;
      font-weight: 600;
      color: $app-text;
      line-height: 1.45;
      margin-bottom: 10rpx;
    }

    .item-user {
      display: flex;
      align-items: center;

      .item-name, .item-phone {
        font-size: 24rpx;
        color: $app-text-secondary;
        margin-right: 16rpx;
      }

      .item-default {
        font-size: 20rpx;
        color: $app-primary;
        background: #fff;
        padding: 2rpx 10rpx;
        border-radius: 6rpx;
      }
    }
  }

  .popup-empty {
    padding: 80rpx 0;
    text-align: center;
    font-size: 28rpx;
    color: $app-text-tertiary;
  }

  .popup-footer {
    padding-top: 16rpx;
    border-top: 1rpx solid $app-line;

    .popup-add-btn {
      height: 84rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8rpx;
      font-size: 28rpx;
      font-weight: 600;
      color: $app-primary;
    }
  }
}

// 送达时间弹窗
.time-popup {
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 30rpx;
  padding-bottom: calc(30rpx + env(safe-area-inset-bottom));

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
      border-radius: $app-btn-radius;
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
.delivery-tip {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin: 16rpx 24rpx 0;
  padding: 18rpx 24rpx;
  border-radius: 16rpx;
  background: #fff2ee;
  color: #ff5d3a;
  font-size: 26rpx;
}
</style>
