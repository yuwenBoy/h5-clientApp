<template>
  <view class="message-list">
    <view class="message-container">
      <view class="swipe-wrapper" v-for="(item, index) in messageList" :key="item.userId || index">
        <view class="swipe-actions">
          <view class="swipe-clear-btn" @click.stop="confirmClearConversation(item)">清空</view>
        </view>
        <view class="message-item" :class="{ 'swiped': swipeOpenId === item.userId }"
          @touchstart="onTouchStart($event, item)" @touchmove="onTouchMove($event, item)"
          @touchend="onTouchEnd" @touchcancel="onTouchEnd" @click="handleItemClick(item)">
          <view class="avatar-wrapper">
            <image class="avatar" :src="item.avatar || '/static/logo.png'" mode="aspectFill" />
            <view class="online-dot" :class="item.onlineStatus || 'offline'" v-if="item.userId != 19"></view>
          </view>
          <view class="message-content">
            <view class="message-main">
              <view class="name-row">
                <text class="name">{{ item.userId == 19 ? '系统客服':item.name }}</text>
                <text class="role-tag service" v-if="item.userId == 19">客服</text>
                <text class="role-tag business" v-else-if="item.isBusiness">商家</text>
              </view>
              <text class="last-message">{{ item.lastMessage }}</text>
            </view>
            <view class="message-meta">
              <text class="time">{{ formatTime(item.lastTime) }}</text>
              <view class="unread-badge" v-if="item.unreadCount > 0">{{ item.unreadCount > 99 ? '99+' : item.unreadCount }}</view>
            </view>
          </view>
        </view>
      </view>
      
      <view class="empty-state" v-if="messageList.length === 0">
        <view class="empty-icon-wrap">
          <text class="empty-icon">💬</text>
        </view>
        <text class="empty-text">暂无消息</text>
        <text class="empty-subtext">收到的新消息会显示在这里</text>
      </view>
    </view>
  </view>
</template>

<script>
import socketClient from '@/utils/socket.js'
import { SOCKET_URL } from '@/utils/server.js'

export default {
  data() {
    return {
      messageList: [],
      currentUserId: '',
      wasDisconnected: false,
      socketHandlers: null,
      touchStartX: 0,
      touchStartY: 0,
      swipeOpenId: null,
      suppressClick: false
    }
  },
  
  onLoad() {
    if (!this.$utils.isLogin()) {
      return
    }
    this.getCurrentUserId()
    this.getMessageList()
    this.initWebSocket()
  },
  
  onShow() {
    if (!this.$utils.isLogin()) {
      this.goToLogin()
      return
    }
    this.getMessageList()
  },
  
  onUnload() {
    // 页面卸载时仅移除本页注册的监听
    try {
      if (this.socketHandlers) {
        Object.keys(this.socketHandlers).forEach((event) => {
          socketClient.off(event, this.socketHandlers[event])
        })
        this.socketHandlers = null
      }
    } catch (error) {
      console.error('移除WebSocket监听失败:', error)
    }
  },
  
  onPullDownRefresh() {
    this.getMessageList().finally(() => {
      uni.stopPullDownRefresh()
    })
  },
  
  methods: {
    goToLogin() {
      uni.navigateTo({
        url: '/pages/user/login?redirect=' + encodeURIComponent('/pages/im/index')
      })
    },

    getCurrentUserId() {
      const projectName = 'jxxqz-h5'
      const userInfo = this.$utils.getStorage('userInfo')
      let tempCurrentUserId = userInfo?.id || userInfo?.userId || ''
      
      if (!tempCurrentUserId) {
        tempCurrentUserId = uni.getStorageSync(projectName + '_userId') || uni.getStorageSync('userId') || ''
      }
      
      this.currentUserId = tempCurrentUserId
    },
    
    initWebSocket() {
      // socketClient.init 内部会在客户端脚本未加载时自动动态加载并建立连接
      socketClient.init(SOCKET_URL, this.currentUserId)
      this.bindSocketEvents()
    },

    bindSocketEvents() {
      if (this.socketHandlers) return
      this.socketHandlers = {
        // 连接事件（含重连）
        connect: () => {
          // 断线重连后，重新拉取消息列表
          if (this.wasDisconnected) {
            this.wasDisconnected = false
            this.getMessageList()
          }
        },
        disconnect: () => {
          this.wasDisconnected = true
        },
        // 新消息监听
        new_message: (message) => {
          this.handleNewMessage(message)
        },
        // 消息更新监听（用于更新会话列表和未读角标）
        message_update: (update) => {
          if (update && update.unreadCount !== undefined) {
            const conversation = this.messageList.find(item => item.userId == update.senderId)
            if (conversation) {
              conversation.unreadCount = update.unreadCount
            }
          }
          // 刷新消息列表（重新从数据库获取最新数据）
          this.getMessageList()
        },
        user_status_changed: (data) => {
          if (!data) return
          const status = data.status === 'online' || data.status === 'busy' ? data.status : 'offline'
          const conversation = this.messageList.find(item => item.userId == data.userId)
          if (conversation) {
            conversation.onlineStatus = status
          }
        },
        // 会话被任一方清空后，同步移除列表中的会话
        conversation_cleared: (data) => {
          this.handleConversationCleared(data)
        }
      }
      Object.keys(this.socketHandlers).forEach((event) => {
        socketClient.on(event, this.socketHandlers[event])
      })
    },
    
    handleNewMessage(message) {
      // 如果是自己发送的消息，不增加未读数
      if (message.senderId == this.currentUserId) {
        return
      }

      const lastTime = message.createTime ||
        (message.createdAt ? new Date(message.createdAt).getTime() : Date.now())

      // 查找对应的会话
      const conversation = this.messageList.find(item => item.userId == message.senderId)

      if (conversation) {
        // 会话已存在，更新最后一条消息和未读数
        conversation.lastMessage = message.content
        conversation.lastTime = lastTime
        conversation.unreadCount = (conversation.unreadCount || 0) + 1

        // 移动到列表顶部
        this.messageList = this.messageList.filter(item => item.userId != message.senderId)
        this.messageList.unshift(conversation)
      } else {
        // 新会话，添加到列表顶部
        const senderName = message.senderName || message.senderUsername ||
          (message.senderId == 19 ? '系统客服' : `用户${message.senderId}`)
        const newConversation = {
          userId: message.senderId,
          name: senderName,
          avatar: message.senderAvatar || '',
          lastMessage: message.content,
          lastTime,
          unreadCount: 1,
          isBusiness: !!message.senderIsBusiness,
          storeId: message.senderStoreId || null,
          onlineStatus: 'offline'
        }
        this.messageList.unshift(newConversation)
      }
    },
    
    async getMessageList() {
      try {
        const res = await this.$request.post(this.$apis.message.list)
        if (res.success && res.result) {
          this.messageList = res.result
          this.messageList.forEach(item=>{
            item.name = item.userId == 19 ? '系统客服':item.name
            item.onlineStatus = item.onlineStatus === 'online' || item.onlineStatus === 'busy'
              ? item.onlineStatus
              : 'offline'
          })
        }
      } catch (error) {
        console.error('获取消息列表失败:', error)
      }
    },
    
    goToChat(item) {
      let _userName = item.name
      this.$Router.push({
        path: '/pages/im/chat',
        query: {
          userId: item.userId,
          userName: encodeURIComponent(_userName),
          isBusiness: item.isBusiness,
          storeId: item.storeId
        }
      })
      
      // 进入聊天页面后，清除该会话的未读数
      const conversation = this.messageList.find(c => c.userId == item.userId)
      if (conversation) {
        conversation.unreadCount = 0
      }
    },

    handleItemClick(item) {
      if (this.suppressClick) {
        this.suppressClick = false
        return
      }
      if (this.swipeOpenId !== null && this.swipeOpenId !== undefined) {
        this.swipeOpenId = null
        return
      }
      this.goToChat(item)
    },

    onTouchStart(e, item) {
      if (!e.touches || !e.touches.length) return
      this.touchStartX = e.touches[0].clientX
      this.touchStartY = e.touches[0].clientY
      this.suppressClick = false
    },

    onTouchMove(e, item) {
      if (!e.touches || !e.touches.length) return
      const dx = e.touches[0].clientX - this.touchStartX
      const dy = e.touches[0].clientY - this.touchStartY
      // 纵向滑动交给页面滚动
      if (Math.abs(dy) > Math.abs(dx)) return
      if (dx < -30) {
        if (this.swipeOpenId !== item.userId) {
          this.suppressClick = true
        }
        this.swipeOpenId = item.userId
      } else if (dx > 30 && this.swipeOpenId === item.userId) {
        this.swipeOpenId = null
        this.suppressClick = true
      }
    },

    onTouchEnd() {},

    confirmClearConversation(item) {
      if (!item || !item.userId) return
      const name = item.userId == 19 ? '系统客服' : (item.name || '对方')
      uni.showModal({
        title: '清空聊天记录',
        content: `确定要清空与「${name}」的聊天记录吗？将同时删除对方和你的全部聊天记录，且不可恢复。`,
        success: async (res) => {
          if (!res.confirm) return
          try {
            const result = await this.$request.post(this.$apis.message.clear, {
              targetUserId: parseInt(item.userId)
            })
            if (result && result.success === false) {
              uni.showToast({ title: result.message || result.msg || '清空失败', icon: 'none' })
              return
            }
            this.messageList = this.messageList.filter(c => String(c.userId) !== String(item.userId))
            this.swipeOpenId = null
            uni.showToast({ title: '聊天记录已清空', icon: 'none' })
          } catch (error) {
            uni.showToast({ title: (error && (error.message || error.msg)) || '清空失败', icon: 'none' })
          }
        }
      })
    },

    handleConversationCleared(data) {
      if (!data) return
      const peerId = data.peerId
      if (peerId === undefined || peerId === null) return
      const index = this.messageList.findIndex(c => String(c.userId) === String(peerId))
      if (index > -1) {
        this.messageList.splice(index, 1)
      }
    },
    
    formatTime(timestamp) {
      if (!timestamp) return ''
      const now = Date.now()
      const diff = now - timestamp
      
      const minute = 60 * 1000
      const hour = 60 * minute
      const day = 24 * hour
      
      if (diff < minute) {
        return '刚刚'
      } else if (diff < hour) {
        return Math.floor(diff / minute) + '分钟前'
      } else if (diff < day) {
        return Math.floor(diff / hour) + '小时前'
      } else if (diff < 7 * day) {
        return Math.floor(diff / day) + '天前'
      } else {
        const date = new Date(timestamp)
        return `${date.getMonth() + 1}/${date.getDate()}`
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.message-list {
  min-height: 100vh;
  background: $app-bg;
}

.message-container {
  padding: 20rpx 24rpx 40rpx;
}

.swipe-wrapper {
  position: relative;
  overflow: hidden;
  border-radius: $app-radius-lg;
  margin-bottom: 20rpx;
  background: $app-danger;
}

.swipe-actions {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 160rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  .swipe-clear-btn {
    width: 160rpx;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: $app-danger;
    color: #fff;
    font-size: 28rpx;
    font-weight: 600;
  }
}

.message-item {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  background: #fff;
  padding: 26rpx 24rpx;
  border-radius: $app-radius-lg;
  margin-bottom: 0;
  box-shadow: 0 4rpx 20rpx rgba(23, 24, 28, 0.04);
  transition: transform 0.2s ease, box-shadow 0.15s ease, background-color 0.15s ease;

  &.swiped {
    transform: translateX(-160rpx);
  }
  
  &:active {
    transform: scale(0.985);
    background: #fbfbfc;
    box-shadow: 0 2rpx 10rpx rgba(23, 24, 28, 0.03);
  }

  &.swiped:active {
    transform: translateX(-160rpx);
  }
  
  .avatar-wrapper {
    position: relative;
    margin-right: 24rpx;
    flex-shrink: 0;
    
    .avatar {
      width: 100rpx;
      height: 100rpx;
      border-radius: 50%;
      background: #eef0f3;
      box-shadow: 0 0 0 4rpx #fff, 0 4rpx 12rpx rgba(23, 24, 28, 0.08);
    }

    .online-dot {
      position: absolute;
      right: 0;
      bottom: 2rpx;
      width: 22rpx;
      height: 22rpx;
      border-radius: 50%;
      border: 4rpx solid #fff;
      background: #c0c4cc;
      box-sizing: border-box;
      box-shadow: 0 2rpx 4rpx rgba(23, 24, 28, 0.1);

      &.online {
        background: #22c55e;
      }

      &.busy {
        background: #f59e0b;
      }

      &.offline {
        background: #c0c4cc;
      }
    }
  }
  
  .message-content {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    
    .message-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;

      .name-row {
        display: flex;
        align-items: center;
        min-width: 0;
        margin-bottom: 12rpx;
      
        .name {
          flex: 0 1 auto;
          min-width: 0;
          font-size: 32rpx;
          font-weight: 600;
          color: $app-text;
          line-height: 40rpx;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .role-tag {
          flex-shrink: 0;
          margin-left: 10rpx;
          height: 32rpx;
          line-height: 32rpx;
          padding: 0 10rpx;
          border-radius: 8rpx;
          font-size: 20rpx;
          font-weight: 500;

          &.service {
            color: #4f9a2f;
            background: #f0f9eb;
          }

          &.business {
            color: #d97706;
            background: #fff7e6;
          }
        }
      }
      
      .last-message {
        font-size: 27rpx;
        color: $app-text-secondary;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 36rpx;
      }
    }

    .message-meta {
      flex-shrink: 0;
      margin-left: 20rpx;
      height: 76rpx;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      justify-content: space-between;

      .time {
        font-size: 22rpx;
        color: $app-text-tertiary;
        line-height: 30rpx;
        white-space: nowrap;
      }

      .unread-badge {
        min-width: 34rpx;
        height: 34rpx;
        line-height: 34rpx;
        padding: 0 10rpx;
        border-radius: 17rpx;
        background: $app-danger;
        color: #fff;
        font-size: 20rpx;
        font-weight: 600;
        text-align: center;
        box-sizing: border-box;
        box-shadow: 0 2rpx 8rpx rgba(240, 68, 56, 0.3);
      }
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 180rpx 0 200rpx;
  
  .empty-icon-wrap {
    width: 160rpx;
    height: 160rpx;
    border-radius: 50%;
    background: $app-primary-soft;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 28rpx;
  }

  .empty-icon {
    font-size: 72rpx;
    line-height: 1;
  }
  
  .empty-text {
    font-size: 30rpx;
    font-weight: 600;
    color: $app-text-secondary;
  }

  .empty-subtext {
    margin-top: 10rpx;
    font-size: 24rpx;
    color: $app-text-tertiary;
  }
}
</style>