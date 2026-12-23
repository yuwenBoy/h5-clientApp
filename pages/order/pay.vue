<template>
  <view class="pay-page">
    <view class="pay-card">
      <view class="pay-title">订单支付</view>
      <view class="price">¥{{ total }}</view>
      <view class="order-no">订单号：{{ orderNo }}</view>
    </view>

    <view class="pay-list">
      <view class="pay-item" @click="pay('wechat')" v-if="platform === 'mp-weixin'">
        <image class="icon" src="/static/wechat.png" mode="widthFix"></image>
        <text>微信支付</text>
        <view class="check"></view>
      </view>

      <view class="pay-item" @click="pay('alipay')" v-if="platform === 'mp-alipay'">
        <image class="icon" src="/static/alipay.png" mode="widthFix"></image>
        <text>支付宝支付</text>
        <view class="check"></view>
      </view>
    </view>

    <button class="pay-btn" @click="nativePay">立即支付</button>
  </view>
</template>

<script>
export default {
  data() {
    return {
      orderId: null,
      orderNo: "",
      total: "0.00",
      payType: "wechat",
      platform: "mp-weixin", // 支付宝会自动是 mp-alipay
    };
  },
  onLoad(options) {
    // 兼容 id / orderId 两种参数名
    this.orderId = options.id || options.orderId;
    this.orderNo = options.orderNo || "";
    this.total = options.total || "0.00";
    this.platform = uni.getSystemInfoSync().uniPlatform;
  },
  methods: {
    async nativePay() {
      const res = await this.$request.post(this.$apis.pay.unified, {
        orderId: this.orderId,
        payType: this.payType,
      });

      // 统一支付失败时给出提示（模拟支付成功时走下方流程）
      const isSuccess = res.code === 0 || res.code === 200 || res.success === true;
      if (!isSuccess) {
        uni.showToast({ title: (res && res.message) || "支付失败", icon: "none" });
        return;
      }

      // const params = res.data.payParams;

      if (this.payType === "wechat") {
				uni.showToast({ title: "支付成功" });
				setTimeout(() => uni.redirectTo({ url: "/pages/order/list" }), 1500);
        // // 微信支付
        // uni.requestPayment({
        //   provider: "wxpay",
        //   timeStamp: params.timeStamp,
        //   nonceStr: params.nonceStr,
        //   package: params.package,
        //   signType: params.signType,
        //   paySign: params.paySign,
        //   success: () => {
        //     uni.showToast({ title: "支付成功" });
        //     setTimeout(() => uni.redirectTo({ url: "/pages/order/list" }), 1500);
        //   },
        // });
      } else {
        // 支付宝支付
        uni.requestPayment({
          provider: "alipay",
          orderInfo: params.orderStr,
          success: () => {
            uni.showToast({ title: "支付成功" });
            setTimeout(() => uni.redirectTo({ url: "/pages/order/list" }), 1500);
          },
        });
      }
    },
  },
};
</script>

<style scoped lang="scss">
$primary: $app-primary;
.pay-page {
  background: $app-bg;
  min-height: 100vh;
  padding: 30rpx 24rpx;
}
.pay-card {
  background: #fff;
  border-radius: $app-radius-lg;
  padding: 50rpx 40rpx;
  text-align: center;
  margin-bottom: 30rpx;
  box-shadow: $app-shadow-card;
  .pay-title {
    font-size: 30rpx;
    font-weight: 700;
    color: $app-text;
  }
}
.price {
  font-size: 64rpx;
  font-weight: 700;
  color: $primary;
  margin: 20rpx 0;
}
.order-no {
  font-size: 24rpx;
  color: $app-text-tertiary;
}
.pay-list {
  background: #fff;
  border-radius: $app-radius-lg;
  overflow: hidden;
  box-shadow: $app-shadow-card;
}
.pay-item {
  display: flex;
  align-items: center;
  padding: 30rpx;
  font-size: 28rpx;
  color: $app-text;
  .icon {
    width: 48rpx;
    height: 48rpx;
    margin-right: 20rpx;
  }
}
.pay-btn {
  margin-top: 48rpx;
  height: 88rpx;
  background: $app-gradient-btn;
  color: #fff;
  border-radius: 999rpx;
  font-size: 32rpx;
  font-weight: 700;
  border: none;
  box-shadow: 0 8rpx 18rpx rgba(255, 93, 58, 0.3);
}
</style>