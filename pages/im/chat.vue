<template>
	<view class="chat-page">
		<view class="chat-header">
			<view class="header-left" @click="goBack">
				<view class="header-btn">
					<text class="cuIcon-back header-icon"></text>
				</view>
			</view>
			<view class="header-center">
				<view class="header-info">
					<text class="header-title">{{ userName }}</text>
					<view class="online-status" :class="targetOnlineStatus">
						<view class="status-dot"></view>
						<text class="status-text">{{ onlineStatusText }}</text>
					</view>
				</view>
			</view>
			<view class="header-right">
				<view v-if="isBusiness" class="header-btn shop-btn" @click="goToShop">
					<image src="/static/img/store-icon.png" mode="aspectFit" />
				</view>
				<view class="header-btn clear-btn" @click="handleClearHistory">
					<text class="cuIcon-delete header-icon"></text>
				</view>
			</view>
		</view>

		<scroll-view class="chat-content" scroll-y :scroll-into-view="scrollIntoView" :scroll-with-animation="false"
				@scrolltoupper="loadMoreMessages" :upper-threshold="50">
				<view class="message-list">
					<!-- 加载更多提示 -->
					<view class="load-more-tip" v-if="loadingMore">
						<text>加载中...</text>
					</view>
					<view class="load-more-tip" v-else-if="!hasMore && messageList.length > 0">
						<text>没有更多消息了</text>
					</view>
					<view v-for="(msg, index) in messageList" :key="msg.id || index">
						<!-- 时间戳居中显示（首条或与上一条间隔5分钟以上才显示） -->
						<view class="time-divider" v-if="shouldShowTime(index, msg)">
							<text class="time-text">{{ formatMessageTime(getMsgTimestamp(msg)) }}</text>
						</view>
						<view class="recalled-tip" v-if="msg.isRecalled">
							<text>{{ isSelfMessage(msg) ? '你撤回了一条消息' : '对方撤回了一条消息' }}</text>
						</view>
						<view v-else class="message-item" :id="'msg-' + (msg.id || index)"
							:class="isSelfMessage(msg) ? 'message-self' : 'message-other'">
							<image class="avatar" :src="isSelfMessage(msg) ? currentUserAvatar : targetUserAvatar" mode="aspectFill" />
							<view class="message-wrapper">
								<view class="auto-reply-tag" v-if="isAutoReplyMessage(msg)">
									<text>自动回复</text>
								</view>
								<view class="store-tag" v-if="msg.storeName">
									<text>{{ msg.storeName }}</text>
								</view>
								<view class="message-bubble" @longpress="showMessageActions(msg)"
									@contextmenu.prevent="showMessageActions(msg)">
									<text class="message-text">{{ msg.content }}</text>
								</view>
								<!-- 已读/未读状态 -->
								<view class="read-status" v-if="isSelfMessage(msg)">
									<text class="read-text" :class="{ 'read': msg.isRead }">
										{{ msg.isRead ? '已读' : '未读' }}
									</text>
								</view>
							</view>
						</view>
					</view>

					<view class="empty-state" v-if="messageList.length === 0">
						<view class="empty-icon-wrap">
							<text class="empty-icon">💬</text>
						</view>
						<text class="empty-text">暂无消息，开始聊天吧</text>
					</view>
				</view>
			</scroll-view>

		<view class="chat-footer">
			<view class="input-wrapper">
				<textarea class="message-input" v-model="inputMessage" placeholder="输入消息..." :auto-height="true"
					:maxlength="500" @confirm="sendMessage" />
				<button class="send-btn" @click="sendMessage" :disabled="!inputMessage.trim()">发送</button>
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
					userId: '',
					userName: '',
					userAvatar: '',
					orderId: '',
					currentUserId: '',
					currentUserAvatar: '',
					targetUserAvatar: '',
					messageList: [],
					inputMessage: '',
					scrollIntoView: '',
					socketConnected: false,
					isBusiness: false,
					storeId: null, // 门店id
					targetOnlineStatus: 'offline', // 对方在线状态 online/busy/offline
					socketHandlers: null,
					// 分页相关
					page: 1,
					pageSize: 20,
					hasMore: true,
					loadingMore: false,
					// 重连相关
					wasDisconnected: false,
				}
			},

		onLoad(options) {
			if (!this.$utils.isLogin()) {
				uni.navigateTo({
					url: '/pages/user/login?redirect=' + encodeURIComponent('/pages/im/index')
				})
				return
			}
			// 兼容 JSON 字符串与扁平 query（$Router.push 传对象时 options.query 是对象）
			let query = options && options.query ? options.query : {}
			if (typeof query === 'string') {
				try {
					query = JSON.parse(query)
				} catch (e) {
					query = {}
				}
			}
			if (!query || typeof query !== 'object') query = {}
			if (!query.userId && this.$Route && this.$Route.query) {
				query = this.$Route.query
			}
			const safeDecode = (val) => {
				if (val === undefined || val === null) return ''
				try {
					return decodeURIComponent(String(val))
				} catch (e) {
					return String(val)
				}
			}
			this.userId = query.userId
			this.userName = safeDecode(query.userName)
			this.userAvatar = safeDecode(query.avatar)
			this.orderId = query.orderId || ''
			this.storeId = query.storeId || null
			this.isBusiness = query.isBusiness === true || query.isBusiness === 'true' || query.isBusiness === '1' || !!query.storeId

			// 优先使用 URL 参数中的 fromUserId 或 senderId，否则使用本地存储中的 userId（带项目前缀）
			const projectName = 'jxxqz-h5'
			const userInfo = this.$utils.getStorage('userInfo')
			let tempCurrentUserId = query.fromUserId || query.senderId || ''

			if (!tempCurrentUserId && userInfo) {
				tempCurrentUserId = userInfo.id || userInfo.userId || ''
			}

			if (!tempCurrentUserId) {
				tempCurrentUserId = uni.getStorageSync(projectName + '_userId') || uni.getStorageSync('userId') || ''
			}

			this.currentUserId = tempCurrentUserId

			this.currentUserAvatar = this.$utils.getStorage('userAvatar') || (userInfo ? userInfo.avatar : '') ||
				'/static/logo.png'
			this.targetUserAvatar = this.userAvatar || '/static/logo.png'

			// 只有当有目标用户时才初始化WebSocket
			if (this.userId && this.currentUserId) {
				this.getMessageHistory()
				this.initWebSocket()
			} else {
				console.error('缺少必要参数：userId或currentUserId为空')
				uni.showToast({ title: '聊天参数缺失，请从消息列表重新进入', icon: 'none' })
			}
		},
		
		onShow() {
			// 添加页面可见性监听（不自动发送已读标记）
			this.addVisibilityListener()
			// 通过HTTP标记已读（兜底，确保数据库更新）
			if (this.userId && this.currentUserId) {
				this.markAsRead()
			}
		},
		
		onHide() {
			// 页面隐藏时移除监听
			this.removeVisibilityListener()
		},

		mounted() {
		},

		computed: {
			onlineStatusText() {
				if (this.targetOnlineStatus === 'online') return '在线'
				if (this.targetOnlineStatus === 'busy') return '忙碌'
				return '离线'
			}
		},

		onUnload() {
			this.closeWebSocket()
		},

		methods: {
			addVisibilityListener() {
				document.addEventListener('visibilitychange', this.handleVisibilityChange)
				this.handleVisibilityChange()
			},
			
			removeVisibilityListener() {
				document.removeEventListener('visibilitychange', this.handleVisibilityChange)
			},
			
			handleVisibilityChange() {
				if (!document.hidden && this.userId && this.currentUserId) {
					this.sendMarkAsRead()
				}
			},

			goToShop() {
				if (!this.storeId) {
					uni.showToast({
						title: '门店信息不存在',
						icon: 'none'
					})
					return
				}
				this.$Router.push({
					path: '/pages/home/storeDetail',
					query: {
						id: this.storeId,
					}
				})
			},

			async getMessageHistory(isLoadMore = false) {
				if (this.loadingMore) return
				this.loadingMore = true

				try {
					// 加载更多时，记录当前第一条消息ID用于恢复滚动位置
					let firstMsgId = null
					if (isLoadMore && this.messageList.length > 0) {
						firstMsgId = this.messageList[0].id
					}

					const res = await this.$request.post(this.$apis.message.history, {
						targetUserId: parseInt(this.userId),
						page: isLoadMore ? this.page + 1 : 1,
						pageSize: this.pageSize
					})

					if (res.success && res.result) {
						const newMessages = res.result.list || []
						this.hasMore = res.result.hasMore

						if (isLoadMore) {
							// 加载更多：前置旧消息
							this.page++
							this.messageList = [...newMessages, ...this.messageList]
							// 恢复滚动位置到之前的第一条消息
							this.$nextTick(() => {
								if (firstMsgId) {
									this.scrollIntoView = 'msg-' + firstMsgId
								}
							})
						} else {
							// 首次加载
							this.page = 1
							this.messageList = newMessages
							this.$nextTick(() => {
								this.scrollToBottom()
							})
							// 延迟发送已读标记
							setTimeout(() => {
								this.sendMarkAsRead()
							}, 500)
						}
					}
				} catch (error) {
					console.error('获取消息历史失败:', error)
				} finally {
					this.loadingMore = false
				}
			},

			loadMoreMessages() {
				if (this.hasMore && !this.loadingMore) {
					this.getMessageHistory(true)
				}
			},

			sendMarkAsRead() {
				// 通过WebSocket发送标记已读事件
				// targetId应该是消息发送者的ID（对方用户），即this.userId
				if (this.socketConnected && this.userId) {
					socketClient.send('mark_conversation_read', {
						targetId: parseInt(this.userId), // 消息发送者ID（对方）
						targetType: 1 // 用户类型
					})
				}
			},

			async markAsRead() {
				try {
					await this.$request.post(this.$apis.message.markRead, {
						targetUserId: parseInt(this.userId)
					})
				} catch (error) {
					console.error('标记已读失败:', error)
				}
			},

			async sendMessage() {
				if (!this.inputMessage.trim()) {
					return
				}

				if (!this.socketConnected) {
					uni.showToast({
						title: '连接中，请稍候...',
						icon: 'none'
					})
					return
				}

				const content = this.inputMessage.trim()

				const tempMessage = {
					senderId: this.currentUserId,
					receiverId: this.userId,
					content: content,
					createTime: Date.now(),
					orderId: this.orderId ? parseInt(this.orderId) : null,
					messageType: 'text',
					isRead: false, // 发送时始终显示未读，等待对方打开窗口发送已读回执
					isTemp: true
				}

				this.messageList.push(tempMessage)
				this.$nextTick(() => {
					this.scrollToBottom()
				})

				try {
					// 发送私聊消息，匹配后端事件名 private_message
					socketClient.send('private_message', {
						receiverId: parseInt(this.userId),
						content: content,
						targetId: parseInt(this.userId), // 目标ID：对方用户ID
						targetType: 1 // 目标类型：用户类型（1表示用户）
					})
					// 发送成功后清空输入框
					this.inputMessage = ''
				} catch (error) {
					console.error('WebSocket发送失败:', error)
					uni.showToast({
						title: '发送失败',
						icon: 'none'
					})
					this.messageList.pop()
				}
			},

			initWebSocket() {
				// socketClient.init 内部会在客户端脚本未加载时自动动态加载并建立连接
				socketClient.init(SOCKET_URL, this.currentUserId)
				this.bindSocketEvents()

				// 检查是否已经连接（从消息列表页进入时socket可能已连接）
				if (socketClient.isConnected()) {
					this.socketConnected = true
					this.requestTargetStatus()
					this.sendMarkAsRead()
				}
			},

			bindSocketEvents() {
				if (this.socketHandlers) return
				this.socketHandlers = {
					connect: () => {
						this.socketConnected = true
						this.requestTargetStatus()
						// 断线重连后，重新拉取离线期间的消息
						if (this.wasDisconnected) {
							this.wasDisconnected = false
							this.getMessageHistory()
							this.sendMarkAsRead()
						}
					},
					disconnect: () => {
						this.socketConnected = false
						this.wasDisconnected = true
					},
					new_message: (message) => {
						this.handleNewMessage(message)
					},
					message_sent: (message) => {
						this.handleMessageSent(message)
					},
					message_read: (data) => {
						this.handleReadMessage(data)
					},
					message_recalled: (data) => {
						this.handleMessageRecalled(data)
					},
					recall_failed: (data) => {
						this.handleRecallFailed(data)
					},
					conversation_cleared: (data) => {
						this.handleConversationCleared(data)
					},
					message_error: (error) => {
						this.handleMessageError(error)
					},
					user_status_response: (data) => {
						this.handleUserStatus(data, false)
					},
					user_status_changed: (data) => {
						this.handleUserStatus(data, true)
					},
					error: (error) => {
						console.error('WebSocket错误:', error)
						if (error && error.message) {
							uni.showToast({ title: error.message, icon: 'none' })
						}
					}
				}
				Object.keys(this.socketHandlers).forEach((event) => {
					socketClient.on(event, this.socketHandlers[event])
				})
			},

			requestTargetStatus() {
				if (this.socketConnected && this.userId) {
					socketClient.send('get_user_status', {
						userId: parseInt(this.userId)
					})
				}
			},

			normalizeOnlineStatus(status) {
				return status === 'online' || status === 'busy' || status === 'offline' ? status : null
			},

			handleUserStatus(data, isChanged) {
				if (!data) return
				const targetId = parseInt(this.userId)
				if (isChanged && parseInt(data.userId) !== targetId) return
				// get_user_status 返回自身状态时忽略
				if (!isChanged && (data.self || parseInt(data.userId) !== targetId)) return
				const status = this.normalizeOnlineStatus(data.status)
				if (status) {
					this.targetOnlineStatus = status
				}
			},

			normalizeSocketMessage(message) {
				if (!message) return message
				const createTime = message.createTime ||
					(message.createdAt ? new Date(message.createdAt).getTime() : Date.now())
				const isRead = message.isRead !== undefined ? !!message.isRead : !!message.readAt
				return {
					...message,
					createTime,
					isRead
				}
			},

			isAutoReplyMessage(msg) {
				return !!(msg && (msg.isAutoReply || msg.messageType === 'auto_reply'))
			},

			handleMessageSent(message) {
				if (!message || !message.id) return
				const normalized = this.normalizeSocketMessage(message)
				for (let i = this.messageList.length - 1; i >= 0; i--) {
					const item = this.messageList[i]
					if (item.isTemp && item.content === normalized.content) {
						normalized.isRead = false
						this.messageList.splice(i, 1, normalized)
						return
					}
				}
			},

			handleMessageError(error) {
				const text = (error && error.message) || '消息发送失败'
				uni.showToast({
					title: text,
					icon: 'none'
				})
				for (let i = this.messageList.length - 1; i >= 0; i--) {
					if (this.messageList[i].isTemp) {
						const removed = this.messageList.splice(i, 1)[0]
						if (!this.inputMessage && removed && removed.content) {
							this.inputMessage = removed.content
						}
						break
					}
				}
			},

			handleNewMessage(message) {
				if (!message) return
				const senderId = message.senderId || message.fromUserId || message.fromId || 0
				if (parseInt(senderId) !== parseInt(this.currentUserId)) {
					const normalized = this.normalizeSocketMessage(message)
					this.messageList.push(normalized)
					this.$nextTick(() => {
						this.scrollToBottom()
					})
					// 对方状态随消息同步（自动回复未带 senderStatus 时主动查询）
					if (parseInt(senderId) === parseInt(this.userId)) {
						const status = this.normalizeOnlineStatus(message.senderStatus)
						if (status) {
							this.targetOnlineStatus = status
						} else {
							this.requestTargetStatus()
						}
					}
					// 只有当页面可见时才发送已读标记
					if (typeof document === 'undefined' || !document.hidden) {
						this.sendMarkAsRead()
					}
				}
			},

			handleReadMessage(data) {
				if (!data) return
				const readerId = parseInt(data.readerId || 0)
				if (readerId && readerId !== parseInt(this.userId)) return

				const messageIds = Array.isArray(data.messageIds) ? data.messageIds : []
				if (messageIds.length > 0) {
					const idSet = new Set(messageIds.map(id => parseInt(id)))
					this.messageList = this.messageList.map(msg => {
						if (msg.id && idSet.has(parseInt(msg.id))) {
							return { ...msg, isRead: true }
						}
						return msg
					})
					return
				}

				// 兜底：将当前会话中我发送给对方的消息全部置为已读
				const currentId = parseInt(this.currentUserId)
				const targetId = parseInt(this.userId)
				this.messageList = this.messageList.map(msg => {
					const msgSenderId = parseInt(msg.senderId || msg.fromUserId || msg.fromId || 0)
					const msgReceiverId = parseInt(msg.receiverId || msg.toUserId || msg.toId || 0)
					if (msgSenderId === currentId && msgReceiverId === targetId) {
						return { ...msg, isRead: true }
					}
					return msg
				})
			},

			canRecall(msg) {
				if (!msg || msg.isRecalled || msg.isTemp || !msg.id) return false
				if (!this.isSelfMessage(msg)) return false
				const ts = this.getMsgTimestamp(msg)
				if (!ts) return false
				const diff = Date.now() - ts
				return diff >= 0 && diff < 2 * 60 * 1000
			},

			showMessageActions(msg) {
				if (!msg || msg.isRecalled) return
				const itemList = []
				if (this.canRecall(msg)) {
					itemList.push('撤回')
				}
				itemList.push('删除')
				uni.showActionSheet({
					itemList,
					success: (res) => {
						const action = itemList[res.tapIndex]
						if (action === '撤回') {
							this.recallMessage(msg)
						} else if (action === '删除') {
							this.deleteMessage(msg)
						}
					},
					fail: () => {}
				})
			},

			recallMessage(msg) {
				if (!msg || msg.isRecalled) return
				if (!this.canRecall(msg)) {
					uni.showToast({ title: '超过2分钟的消息不能撤回', icon: 'none' })
					return
				}
				if (!this.socketConnected) {
					uni.showToast({ title: '连接中，请稍候...', icon: 'none' })
					return
				}
				// 由后端校验并更新数据库，撤回结果通过 message_recalled 事件同步双端
				socketClient.send('recall_message', { messageId: msg.id })
			},

			deleteMessage(msg) {
				const index = this.messageList.findIndex(item => item === msg || (item.id && msg.id && item.id === msg.id))
				if (index > -1) {
					this.messageList.splice(index, 1)
				}
			},

			handleMessageRecalled(data) {
				if (!data || !data.messageId) return
				const targetId = parseInt(data.messageId)
				this.messageList = this.messageList.map(msg => {
					if (msg.id && parseInt(msg.id) === targetId) {
						return {
							...msg,
							isRecalled: true,
							recalledAt: data.recalledAt || Date.now(),
							content: ''
						}
					}
					return msg
				})
			},

			handleRecallFailed(data) {
				uni.showToast({
					title: (data && data.message) || '消息撤回失败',
					icon: 'none'
				})
			},

			handleConversationCleared(data) {
				if (!data) return
				const peerId = parseInt(data.peerId)
				if (!this.userId || peerId !== parseInt(this.userId)) return
				const hadMessages = this.messageList.length > 0
				this.messageList = []
				this.page = 1
				this.hasMore = false
				if (hadMessages) {
					uni.showToast({ title: '聊天记录已清空', icon: 'none' })
				}
			},

			handleClearHistory() {
				if (!this.userId) return
				uni.showModal({
					title: '提示',
					content: '确定要清空当前聊天记录吗？将同时删除对方和你的全部聊天记录，且不可恢复。',
					success: async (res) => {
						if (!res.confirm) return
						try {
							const result = await this.$request.post(this.$apis.message.clear, {
								targetUserId: parseInt(this.userId)
							})
							if (result && result.success === false) {
								uni.showToast({
									title: result.message || result.msg || '清空失败',
									icon: 'none'
								})
								return
							}
							this.messageList = []
							this.page = 1
							this.hasMore = false
							uni.showToast({ title: '聊天记录已清空', icon: 'none' })
						} catch (error) {
							uni.showToast({
								title: (error && (error.message || error.msg)) || '清空失败',
								icon: 'none'
							})
						}
					}
				})
			},

			closeWebSocket() {
				try {
					if (this.socketHandlers) {
						Object.keys(this.socketHandlers).forEach((event) => {
							socketClient.off(event, this.socketHandlers[event])
						})
						this.socketHandlers = null
					}
				} catch (error) {
					console.error('关闭WebSocket监听失败:', error)
				}
			},

			scrollToBottom() {
					if (this.messageList.length > 0) {
						const lastMsg = this.messageList[this.messageList.length - 1]
						this.scrollIntoView = 'msg-' + (lastMsg.id || (this.messageList.length - 1))
					}
				},

			getMsgTimestamp(msg) {
				if (!msg) return 0
				const raw = msg.createTime || (msg.createdAt ? new Date(msg.createdAt).getTime() : 0)
				if (typeof raw === 'number') return raw
				const parsed = new Date(raw).getTime()
				return isNaN(parsed) ? 0 : parsed
			},

			shouldShowTime(index, msg) {
				if (index === 0) return true
				const prevTime = this.getMsgTimestamp(this.messageList[index - 1])
				const curTime = this.getMsgTimestamp(msg)
				if (!prevTime || !curTime) return true
				return Math.abs(curTime - prevTime) >= 5 * 60 * 1000
			},

			formatMessageTime(timestamp) {
				if (!timestamp) return ''
				const date = new Date(timestamp)
				const year = date.getFullYear()
				const month = String(date.getMonth() + 1).padStart(2, '0')
				const day = String(date.getDate()).padStart(2, '0')
				const hours = String(date.getHours()).padStart(2, '0')
				const minutes = String(date.getMinutes()).padStart(2, '0')
				return `${year}-${month}-${day} ${hours}:${minutes}`
			},

			isSelfMessage(msg) {
				const senderId = msg.senderId || msg.fromUserId || msg.fromId || 0
				const currentId = parseInt(this.currentUserId)
				const msgSenderId = parseInt(senderId)
				return msgSenderId === currentId
			},

			goBack() {
				uni.navigateBack({
					fail: () => {
						uni.switchTab({
							url: '/pages/home/home'
						})
					}
				})
			}
		}
	}
</script>

<style lang="scss" scoped>
	.chat-page {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: $app-bg;
		overflow: hidden;
	}

	.load-more-tip {
		text-align: center;
		padding: 20rpx 0;
		font-size: 24rpx;
		color: #a6abb5;
	}

	.chat-header {
		display: flex;
		align-items: center;
		height: 108rpx;
		background: linear-gradient(180deg, #ffffff 0%, #fbfcfe 100%);
		padding: 0 20rpx;
		border-bottom: 1rpx solid #eef0f4;
		box-shadow: 0 2rpx 12rpx rgba(23, 24, 28, 0.03);
		flex-shrink: 0;
		box-sizing: border-box;

		.header-left {
			width: 88rpx;
			display: flex;
			align-items: center;
			flex-shrink: 0;
		}

		.header-right {
			width: auto;
			min-width: 88rpx;
			gap: 12rpx;
			display: flex;
			align-items: center;
			justify-content: flex-end;
			flex-shrink: 0;
		}

		.header-btn {
			width: 64rpx;
			height: 64rpx;
			border-radius: 50%;
			background: #f5f6f8;
			display: flex;
			align-items: center;
			justify-content: center;
			transition: background-color 0.15s ease, transform 0.1s ease;

			&:active {
				background: #eceef2;
				transform: scale(0.94);
			}
		}

		.header-icon {
			font-size: 36rpx;
			color: #1f2329;
			font-weight: 600;
		}

		.shop-btn {
			background: $app-primary-soft;

			&:active {
				background: #ffe8dc;
			}

			image {
				width: 36rpx;
				height: 36rpx;
			}
		}

		.header-center {
			flex: 1;
			display: flex;
			align-items: center;
			justify-content: center;
			min-width: 0;
			padding: 0 12rpx;

			.header-info {
				display: flex;
				flex-direction: column;
				align-items: center;
				min-width: 0;
				max-width: 100%;
			}

			.header-title {
				max-width: 100%;
				font-size: 34rpx;
				font-weight: 600;
				color: #1f2329;
				line-height: 44rpx;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}

			.online-status {
				display: inline-flex;
				align-items: center;
				height: 34rpx;
				padding: 0 14rpx;
				margin-top: 6rpx;
				border-radius: 17rpx;
				background: #f4f4f5;

				.status-dot {
					width: 12rpx;
					height: 12rpx;
					border-radius: 50%;
					margin-right: 8rpx;
					background: #c0c4cc;
				}

				.status-text {
					font-size: 20rpx;
					color: #909399;
					line-height: 1;
				}

				&.online {
					background: #f0f9eb;

					.status-dot {
						background: #67c23a;
					}

					.status-text {
						color: #4f9a2f;
					}
				}

				&.busy {
					background: #fdf6ec;

					.status-dot {
						background: #e6a23c;
					}

					.status-text {
						color: #c98f2c;
					}
				}
			}
		}
	}

	.chat-content {
		flex: 1;
		overflow-y: auto;
		padding: 16rpx 24rpx 24rpx;
		box-sizing: border-box;
	}

	.message-list {
		min-height: 100%;
	}

	.time-divider {
		display: flex;
		justify-content: center;
		align-items: center;
		margin: 28rpx 0 24rpx;

		.time-text {
			font-size: 22rpx;
			color: #9aa0aa;
			padding: 6rpx 22rpx;
			background: rgba(23, 24, 28, 0.05);
			border-radius: 24rpx;
			line-height: 1.4;
		}
	}

	.message-item {
		display: flex;
		align-items: flex-start;
		margin-bottom: 32rpx;

		&.message-self {
			flex-direction: row-reverse;

			.message-wrapper {
				align-items: flex-end;
				padding-right: 16rpx;

				.auto-reply-tag,
				.store-tag {
					align-self: flex-end;
				}
			}

			.message-bubble {
				background: linear-gradient(135deg, #ff8e53 0%, #ff4e2b 100%);
				color: #fff;
				margin-left: 20rpx;
				margin-right: 0;
				border-radius: 28rpx 8rpx 28rpx 28rpx;
				box-shadow: 0 6rpx 18rpx rgba(255, 93, 58, 0.22);
			}
		}

		&.message-other {
			.message-bubble {
				background: #fff;
				color: #17181c;
				margin-left: 16rpx;
				margin-right: 0;
				border-radius: 8rpx 28rpx 28rpx 28rpx;
				box-shadow: 0 4rpx 16rpx rgba(23, 24, 28, 0.05);
			}
		}

		.avatar {
			width: 76rpx;
			height: 76rpx;
			border-radius: 50%;
			flex-shrink: 0;
			background: #dfe2e8;
			box-shadow: 0 0 0 4rpx #fff, 0 2rpx 8rpx rgba(23, 24, 28, 0.06);
		}

		.message-wrapper {
			display: flex;
			flex-direction: column;
			max-width: 72%;
			min-width: 0;

			.auto-reply-tag {
				font-size: 20rpx;
				color: #8d93a0;
				background: rgba(23, 24, 28, 0.06);
				border-radius: 16rpx;
				padding: 4rpx 14rpx;
				margin-bottom: 8rpx;
				align-self: flex-start;
				line-height: 1.4;
			}

			.store-tag {
				font-size: 20rpx;
				color: #3b82f6;
				background: rgba(59, 130, 246, 0.1);
				border-radius: 16rpx;
				padding: 4rpx 14rpx;
				margin-bottom: 8rpx;
				align-self: flex-start;
				line-height: 1.4;
			}

			.message-bubble {
				padding: 22rpx 28rpx;
				word-wrap: break-word;
				word-break: break-all;

				.message-text {
					font-size: 30rpx;
					line-height: 1.55;
					word-break: break-all;
				}
			}

			.read-status {
				padding: 8rpx 4rpx 0;
				display: flex;
				justify-content: flex-end;

				.read-text {
					font-size: 22rpx;
					color: #ff8a65;
					font-weight: 500;

					&.read {
						color: #a6abb5;
						font-weight: normal;
					}
				}
			}
		}
	}

	.recalled-tip {
		width: 100%;
		display: flex;
		justify-content: center;
		margin: 4rpx 0 28rpx;

		text {
			font-size: 22rpx;
			color: #9aa0aa;
			padding: 6rpx 22rpx;
			background: rgba(23, 24, 28, 0.05);
			border-radius: 24rpx;
			line-height: 1.4;
		}
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		height: 460rpx;

		.empty-icon-wrap {
			width: 140rpx;
			height: 140rpx;
			border-radius: 50%;
			background: #fff;
			box-shadow: 0 6rpx 20rpx rgba(23, 24, 28, 0.05);
			display: flex;
			align-items: center;
			justify-content: center;
		}

		.empty-icon {
			font-size: 64rpx;
			line-height: 1;
		}

		.empty-text {
			font-size: 28rpx;
			color: #a6abb5;
			margin-top: 24rpx;
		}
	}

	.chat-footer {
		background: #fff;
		border-top: 1rpx solid #eef0f4;
		padding: 18rpx 24rpx;
		padding-bottom: calc(18rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -4rpx 16rpx rgba(23, 24, 28, 0.03);
		flex-shrink: 0;

		.input-wrapper {
			display: flex;
			align-items: center;
			gap: 16rpx;

			.message-input {
				flex: 1;
				height: 72rpx;
				padding: 0 32rpx;
				background: #f6f7f9;
				border: 1rpx solid #eef0f4;
				border-radius: 36rpx;
				font-size: 30rpx;
				color: $app-text;
				box-sizing: border-box;
				line-height: 72rpx;
				box-shadow: none;
			}

			.send-btn {
				height: 72rpx;
				padding: 0 40rpx;
				background: linear-gradient(135deg, #ff9a44 0%, #ff4e2b 100%);
				color: #fff;
				border: none;
				border-radius: 36rpx;
				font-size: 28rpx;
				font-weight: 600;
				line-height: 72rpx;
				text-align: center;
				flex-shrink: 0;
				box-shadow: 0 6rpx 16rpx rgba(255, 93, 58, 0.28);
				transition: transform 0.1s ease, box-shadow 0.1s ease;

				&::after {
					border: none;
				}

				&:active {
					transform: scale(0.96);
					box-shadow: 0 3rpx 8rpx rgba(255, 93, 58, 0.24);
				}

				&[disabled] {
					background: #d9dce1;
					box-shadow: none;
				}
			}
		}
	}
</style>