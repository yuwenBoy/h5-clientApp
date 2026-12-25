<template>
  <view class="message-list">
    <view class="message-container">
      <view class="message-item" v-for="(item, index) in messageList" :key="index" @click="goToChat(item)">
        <view class="avatar-wrapper">
          <image class="avatar" :src="item.avatar || '/static/logo.png'" mode="aspectFill" />
          <view class="online-dot" :class="item.onlineStatus || 'offline'" v-if="item.userId != 19"></view>
          <view class="unread-badge" v-if="item.unreadCount > 0">{{ item.unreadCount > 99 ? '99+' : item.unreadCount }}</view>
        </view>
        <view class="message-content">
          <view class="message-header">
            <text class="name">{{ item.userId == 19 ? '系统客服':item.name }}</text>
            <text class="time">{{ formatTime(item.lastTime) }}</text>
          </view>
          <view class="message-body">
            <text class="last-message">{{ item.lastMessage }}</text>
          </view>
        </view>
      </view>
      
      <view class="empty-state" v-if="messageList.length === 0">
        <text class="empty-icon">💬</text>
        <text class="empty-text">暂无消息</text>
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
      // 等待 socket.io 客户端加载完成
      this.waitForSocketIO(() => {
        // 先初始化WebSocket连接（如果尚未连接）
        socketClient.init(SOCKET_URL, this.currentUserId)
        this.bindSocketEvents()
      })
    },

    bindSocketEvents() {
      if (this.socketHandlers) return
      this.socketHandlers = {
        // 连接事件（含重连）
        connect: () => {
          console.log('消息列表页 - WebSocket连接成功')
          // 断线重连后，重新拉取消息列表
          if (this.wasDisconnected) {
            console.log('消息列表页 - WebSocket重连，重新拉取消息列表')
            this.wasDisconnected = false
            this.getMessageList()
          }
        },
        disconnect: () => {
          console.log('消息列表页 - WebSocket断开连接')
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
        }
      }
      Object.keys(this.socketHandlers).forEach((event) => {
        socketClient.on(event, this.socketHandlers[event])
      })
    },
    
    waitForSocketIO(callback) {
      if (typeof socketClient !== 'undefined' && socketClient.init) {
        callback()
      } else {
        setTimeout(() => this.waitForSocketIO(callback), 100)
      }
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
  padding: 24rpx;
}

.message-item {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 28rpx 24rpx;
  border-radius: $app-radius-lg;
  margin-bottom: 20rpx;
  box-shadow: $app-shadow-card;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  
  &:active {
    transform: scale(0.98);
    box-shadow: 0 4rpx 12rpx rgba(23, 24, 28, 0.04);
  }
  
  .avatar-wrapper {
    position: relative;
    margin-right: 28rpx;
    flex-shrink: 0;
    
    .avatar {
      width: 108rpx;
      height: 108rpx;
      border-radius: 50%;
      box-shadow: 0 2rpx 8rpx rgba(23, 24, 28, 0.08);
    }

    .online-dot {
      position: absolute;
      right: 4rpx;
      bottom: 4rpx;
      width: 22rpx;
      height: 22rpx;
      border-radius: 50%;
      border: 3rpx solid #fff;
      background: #a6abb5;

      &.online {
        background: #22c55e;
      }

      &.busy {
        background: #f59e0b;
      }

      &.offline {
        background: #a6abb5;
      }
    }
    
    .unread-badge {
      position: absolute;
      top: -8rpx;
      right: -8rpx;
      background: $app-danger;
      color: #fff;
      font-size: 20rpx;
      font-weight: 500;
      padding: 2rpx 14rpx;
      border-radius: 20rpx;
      min-width: 36rpx;
      height: 36rpx;
      line-height: 32rpx;
      text-align: center;
      box-shadow: 0 2rpx 8rpx rgba(240, 68, 56, 0.35);
      border: 2rpx solid #fff;
    }
  }
  
  .message-content {
    flex: 1;
    overflow: hidden;
    
    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14rpx;
      
      .name {
        font-size: 32rpx;
        font-weight: 600;
        color: $app-text;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 70%;
      }
      
      .time {
        font-size: 22rpx;
        color: $app-text-tertiary;
        flex-shrink: 0;
      }
    }
    
    .message-body {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .last-message {
        font-size: 28rpx;
        color: $app-text-secondary;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        flex: 1;
        line-height: 1.4;
      }
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx 0;
  
  .empty-icon {
    font-size: 120rpx;
    margin-bottom: 24rpx;
    opacity: 0.6;
  }
  
  .empty-text {
    font-size: 30rpx;
    color: $app-text-tertiary;
  }
}
</style>