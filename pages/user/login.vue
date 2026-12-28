<template>
  <view class="login-page">
    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="circle circle-1"></view>
      <view class="circle circle-2"></view>
      <view class="circle circle-3"></view>
    </view>
    
    <!-- 返回按钮 -->
    <view class="back-btn" @click="goBack">
      <uni-icons type="left" size="24" color="#17181c"></uni-icons>
    </view>

    <!-- 主要内容区 -->
    <view class="content-wrapper">
      <!-- 欢迎文字 -->
      <view class="welcome-section">
        <text class="welcome-title">欢迎回来</text>
        <text class="welcome-subtitle">请登录您的账号</text>
      </view>

      <!-- 登录表单卡片 -->
      <view class="form-card">
        <!-- 手机号输入 -->
        <view class="input-group">
          <view class="input-icon">
            <uni-icons type="phone-filled" size="20" color="#a6abb5"></uni-icons>
          </view>
          <input 
            v-model="phone" 
            type="number" 
            placeholder="请输入手机号" 
            maxlength="11"
            placeholder-class="input-placeholder"
            class="input-field"
          />
        </view>

        <!-- 验证码输入 -->
        <view class="input-group">
          <view class="input-icon">
            <uni-icons type="locked-filled" size="20" color="#a6abb5"></uni-icons>
          </view>
          <input 
            v-model="code" 
            type="number" 
            placeholder="请输入验证码" 
            maxlength="6"
            placeholder-class="input-placeholder"
            class="input-field code-input"
          />
          <view 
            class="code-btn" 
            :class="{ 'code-btn-disabled': isCounting || !isPhoneValid }"
            @click="sendCode"
          >
            <text class="code-btn-text">{{ codeBtnText }}</text>
          </view>
        </view>

        <!-- 登录按钮 -->
        <view 
          class="login-btn" 
          :class="{ 'login-btn-active': canLogin }"
          @click="handleLogin"
        >
          <text class="login-btn-text">登 录</text>
        </view>
      </view>

      <!-- 协议勾选 -->
      <view class="protocol-section">
        <view class="protocol-item" @click="toggleProtocol">
          <view class="checkbox" :class="{ 'checkbox-checked': isAgree }">
            <uni-icons v-if="isAgree" type="checkmarkempty" size="14" color="#fff"></uni-icons>
          </view>
          <text class="protocol-text">我已阅读并同意</text>
        </view>
        <view class="protocol-links">
          <text class="protocol-link" @click="viewProtocol('user')">《用户协议》</text>
          <text class="protocol-text">和</text>
          <text class="protocol-link" @click="viewProtocol('privacy')">《隐私政策》</text>
        </view>
      </view>
    </view>

    <!-- 底部装饰 -->
    <view class="bottom-decoration">
      <text class="slogan">安全 · 便捷 · 高效</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      phone: '',
      code: '',
      redirectUrl: '', // 登录成功后跳转的页面
      isAgree: false,
      isCounting: false,
      countDown: 60,
      timer: null
    };
  },

  computed: {
    isPhoneValid() {
      return /^1[3-9]\d{9}$/.test(this.phone);
    },
    
    codeBtnText() {
      return this.isCounting ? `${this.countDown}s` : '获取验证码';
    },
    
    canLogin() {
      return this.isPhoneValid && /^\d{4,6}$/.test(this.code) && this.isAgree;
    }
  },

  methods: {
    // 登录后跳转
    doLoginRedirect() {
      // 如果有指定返回页面，则跳转到指定页面
      if (this.redirectUrl) {
        const decodedUrl = decodeURIComponent(this.redirectUrl)
        
        // tabBar 页面使用 reLaunch，普通页面使用 navigateBack
        const tabPages = ['/pages/home/home', '/pages/order/list', '/pages/user/user', '/pages/cart/cart', '/pages/im/index']
        const isTabPage = tabPages.some(tab => decodedUrl.includes(tab))
        
        if (isTabPage) {
          uni.reLaunch({ url: decodedUrl })
        } else {
          // 先尝试 reLaunch 跳转到指定页面
          uni.reLaunch({ 
            url: decodedUrl,
            fail: () => {
              // 如果失败，尝试 navigateBack 返回
              uni.navigateBack({
                fail: () => {
                  // 都失败则跳转到首页
                  uni.reLaunch({ url: '/pages/home/home' })
                }
              })
            }
          })
        }
      } else {
        // 默认跳转到首页
        uni.reLaunch({ url: '/pages/home/home' })
      }
    },
    
    goBack() {
      uni.navigateBack();
    },

    toggleProtocol() {
      this.isAgree = !this.isAgree;
    },

    async sendCode() {
      if (!this.isPhoneValid) {
        this.$utils.toast('请输入正确手机号');
        return;
      }
      
      if (this.isCounting) return;
      
      try {
        const res = await this.$request.post(this.$apis.user.sendSmsCode, { phone: this.phone });
        if (res.code === 0) {
          this.$utils.toast('验证码已发送');
          this.startCountDown();
          
          // 弹窗显示返回的验证码（测试环境使用）
          const verifyCode = res.result?.data?.code;
          if (verifyCode) {
            uni.showModal({
              title: '验证码',
              content: `您的验证码是：${verifyCode}`,
              showCancel: false,
              confirmText: '知道了'
            });
          }
        } else {
          this.$utils.toast(res.message || '发送失败');
        }
      } catch (error) {
        this.$utils.toast(error?.data?.message || '网络错误');
      }
    },

    startCountDown() {
      this.isCounting = true;
      this.countDown = 60;
      this.timer = setInterval(() => {
        this.countDown--;
        if (this.countDown <= 0) {
          clearInterval(this.timer);
          this.isCounting = false;
        }
      }, 1000);
    },

    async handleLogin() {
      if (!this.canLogin) return;
      
      if (!this.isAgree) {
        this.$utils.toast('请同意用户协议和隐私政策');
        return;
      }
      
      uni.showLoading({ title: '登录中...' });
      
      try {
        const res = await this.$request.post(this.$apis.user.loginByPhone, { 
          phone: this.phone, 
          code: this.code 
        });
        
        if (res.code === 0) {
          this.$utils.setStorage('token', res.result.data.token);
          this.$utils.setStorage('userInfo', res.result.data.userInfo);
          this.$utils.toast('登录成功');
          
          // iOS 兼容：延迟200ms后跳转（等待 toast 显示完成）
          setTimeout(() => {
            this.doLoginRedirect()
          }, 200);
        } else {
          this.$utils.toast(res.message || '登录失败');
        }
      } catch (error) {
        this.$utils.toast(error?.data?.message || '网络错误');
      } finally {
        uni.hideLoading();
      }
    },

    viewProtocol(type) {
      const url = type === 'user' 
        ? '/pages/protocol/user-agreement' 
        : '/pages/protocol/privacy-policy';
      uni.navigateTo({ url });
    }
  },

  onLoad(options) {
    // 获取登录成功后要跳转的页面
    this.redirectUrl = options.redirect || ''
  },

  onUnload() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }
};
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(180deg, #fff4ef 0%, #ffffff 45%, #f6f7f9 100%);
  position: relative;
  overflow: hidden;
}

// 背景装饰
.bg-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 600rpx;
  overflow: hidden;
  pointer-events: none;
  
  .circle {
    position: absolute;
    border-radius: 50%;
    opacity: 0.1;
    
    &.circle-1 {
      width: 600rpx;
      height: 600rpx;
      background: linear-gradient(135deg, #ff8e53 0%, #ff4e2b 100%);
      top: -200rpx;
      right: -200rpx;
    }
    
    &.circle-2 {
      width: 400rpx;
      height: 400rpx;
      background: linear-gradient(135deg, #ff8e53 0%, #ffb088 100%);
      top: 100rpx;
      left: -150rpx;
    }
    
    &.circle-3 {
      width: 300rpx;
      height: 300rpx;
      background: linear-gradient(135deg, #ffd8c8 0%, #ffe8e0 100%);
      top: 300rpx;
      right: 50rpx;
    }
  }
}

// 返回按钮
.back-btn {
  position: absolute;
  top: calc(var(--status-bar-height) + 20rpx);
  left: 30rpx;
  width: 72rpx;
  height: 72rpx;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 16rpx rgba(23, 24, 28, 0.08);
  z-index: 10;
  
  &:active {
    opacity: 0.8;
  }
}

// 内容区
.content-wrapper {
  padding: 200rpx 50rpx 0;
  position: relative;
  z-index: 1;
}

// 欢迎文字
.welcome-section {
  margin-bottom: 60rpx;
  
  .welcome-title {
    display: block;
    font-size: 56rpx;
    font-weight: 700;
    color: #17181c;
    margin-bottom: 16rpx;
    letter-spacing: 2rpx;
  }
  
  .welcome-subtitle {
    display: block;
    font-size: 28rpx;
    color: #a6abb5;
  }
}

// 表单卡片
.form-card {
  background: #fff;
  border-radius: 32rpx;
  padding: 50rpx 40rpx;
  box-shadow: 0 8rpx 40rpx rgba(23, 24, 28, 0.06);
  
  .input-group {
    display: flex;
    align-items: center;
    background: #f6f7f9;
    border-radius: 20rpx;
    padding: 24rpx 28rpx;
    margin-bottom: 30rpx;
    border: 2rpx solid transparent;
    transition: all 0.3s;
    
    &:focus-within {
      border-color: #ff5d3a;
      background: #fff;
      box-shadow: 0 4rpx 16rpx rgba(255, 93, 58, 0.1);
    }
    
    &:last-of-type {
      margin-bottom: 50rpx;
    }
    
    .input-icon {
      margin-right: 20rpx;
      width: 44rpx;
      height: 44rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fff;
      border-radius: 12rpx;
    }
    
    .input-field {
      flex: 1;
      font-size: 30rpx;
      color: #17181c;
      height: 44rpx;
      line-height: 44rpx;
    }
    
    .input-placeholder {
      color: #c9cdd4;
      font-size: 28rpx;
    }
    
    .code-input {
      flex: 1;
      min-width: 140rpx;
    }
    
    .code-btn {
      padding: 16rpx 20rpx;
      background: linear-gradient(135deg, #ff8e53 0%, #ff4e2b 100%);
      border-radius: $app-btn-radius;
      margin-left: 16rpx;
      flex-shrink: 0;
      min-width: 140rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      
      &-text {
        font-size: 24rpx;
        color: #fff;
        font-weight: 600;
        white-space: nowrap;
      }
      
      &-disabled {
        background: #e5e7eb;
        
        .code-btn-text {
          color: #a6abb5;
        }
      }
      
      &:active:not(.code-btn-disabled) {
        opacity: 0.9;
      }
    }
  }
  
  .login-btn {
    height: $app-btn-height-lg;
    line-height: 1;
    background: #ffe3da;
    border-radius: $app-btn-radius;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: none;
    transition: all 0.3s;
    
    &-text {
      font-size: 32rpx;
      color: #fff;
      font-weight: 600;
      letter-spacing: 4rpx;
    }
    
    &-active {
      background: linear-gradient(135deg, #ff8e53 0%, #ff4e2b 100%);
      box-shadow: 0 8rpx 32rpx rgba(255, 93, 58, 0.32);
    }
    
    &:active.login-btn-active {
      transform: scale(0.98);
    }
  }
}

// 协议区域
.protocol-section {
  margin-top: 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  
  .protocol-item {
    display: flex;
    align-items: center;
    margin-bottom: 12rpx;
    
    .checkbox {
      width: 32rpx;
      height: 32rpx;
      border-radius: 8rpx;
      border: 2rpx solid #c9cdd4;
      margin-right: 12rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
      
      &-checked {
        background: linear-gradient(135deg, #ff8e53 0%, #ff4e2b 100%);
        border-color: #ff5d3a;
      }
    }
    
    .protocol-text {
      font-size: 24rpx;
      color: #a6abb5;
    }
  }
  
  .protocol-links {
    display: flex;
    align-items: center;
    
    .protocol-text {
      font-size: 24rpx;
      color: #a6abb5;
      margin: 0 4rpx;
    }
    
    .protocol-link {
      font-size: 24rpx;
      color: #ff5d3a;
      font-weight: 500;
      
      &:active {
        opacity: 0.7;
      }
    }
  }
}

// 底部装饰
.bottom-decoration {
  position: absolute;
  bottom: 60rpx;
  left: 0;
  right: 0;
  text-align: center;
  
  .slogan {
    font-size: 24rpx;
    color: #c9cdd4;
    letter-spacing: 4rpx;
  }
}
</style>
