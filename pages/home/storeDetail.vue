<template>
 	<view class="store-page">
 		<!-- 骨架屏 -->
 		<store-detail-skeleton v-if="pageLoading" />
 		<!-- 加载失败态 -->
 		<view class="store-error" v-else-if="loadError">
 			<text class="error-text">{{ loadError }}</text>
 			<button class="error-retry" @click="retryLoad">重新加载</button>
 		</view>
 		
 		<template v-else>
 			<!-- 1. 门店头部 -->
 			<view class="store-header">
 				<view class="header-bg"></view>
 				<view class="store-info">
 					<image class="store-logo" :src="storeInfo.logo || defaultLogo" />
 					<view class="store-meta">
						<view class="store-name">
							{{ storeInfo.name }}
							<view class="status-tag" :class="storeStatusClass" v-if="storeStatusText">{{ storeStatusText }}</view>
						</view>
						<view class="store-simple">
							<text class="sales">月售{{ storeInfo.monthly_sales || 0 }}</text>
							<text class="time">{{ storeInfo.delivery_time || 30 }}分钟</text>
						</view>
						<view class="business-time">
							<text class="time-label">营业时间：</text>
							<text class="time-value">{{ businessHoursSummaryText || '暂未设置' }}</text>
							<text class="status-hint" v-if="!isBusinessOpen">（{{ storeStatusText }}）</text>
						</view>
 					</view>
 				</view>
 			</view>
 
 			<!-- 2. Tab切换 -->
 			<view class="tab-bar">
 				<view class="tab-item" :class="{ active: activeTab === 'menu' }" @click="activeTab = 'menu'">
 					点餐
 				</view>
 				<view class="tab-item" :class="{ active: activeTab === 'merchant' }" @click="activeTab = 'merchant'">
 					商家
 				</view>
 			</view>

			<!-- 门店休息提示条（淘宝闪购风格） -->
			<view class="store-closed-notice" v-if="!isBusinessOpen">
				<uni-icons type="info-filled" size="14" color="#ff5d3a" />
				<text class="notice-text">{{ closedNoticeText }}</text>
			</view>

		<!-- 3. 点餐Tab -->
 		<view class="tab-content" v-show="activeTab === 'menu'">
 			<view class="notice-bar" v-if="storeInfo.notice">
 				<view class="notice-icon">公告</view>
 				<view class="notice-scroll">
 					<view class="notice-content" :class="{ marquee: needMarquee }" :style="{ animationDuration: noticeDuration + 's' }">
 						<text class="notice-text">{{ storeInfo.notice }}</text>
 						<text class="notice-text" v-if="needMarquee">{{ storeInfo.notice }}</text>
 					</view>
 				</view>
 			</view>
 
 			<view class="main-content">
 				<!-- 左侧分类 -->
				<scroll-view class="category-sidebar" scroll-y :scroll-top="sidebarScrollTop" scroll-with-animation>
					<view v-for="(cat, index) in categories" :key="cat.id || cat.name || index" class="cat-item"
						:class="{ active: activeCat === index }" @click="clickCategory(index)">
						{{ cat.name }}
					</view>
				</scroll-view>

				<!-- 右侧商品列表 -->
				<scroll-view class="goods-list" scroll-y :scroll-top="goodsScrollTop" scroll-with-animation
					@scroll="onGoodsScroll">
					<view v-for="(cat, cIndex) in categories" :key="cat.id || cat.name || cIndex" class="cat-section">
						<view class="cat-title">{{ cat.name }}</view>
						<view v-for="(goods, gIndex) in cat.goods" :key="goods.productId || gIndex" class="goods-item" @click="goToDetail(goods)">
							<image class="goods-img" :src="goods.img || $utils.GOODS_IMAGE_PLACEHOLDER" mode="aspectFill" :lazy-load="true" @error="goods.img = $utils.GOODS_IMAGE_PLACEHOLDER" />
 							<view class="goods-info">
 								<view class="goods-name">{{ goods.name }}</view>
 								<view class="goods-sales">月售 {{ goods.sales }}</view>
 								<view class="goods-bottom">
 									<view class="price-box">
 										<text class="price-symbol">¥</text>
 										<text class="price-value">{{ goods.defaultSpec.price }}</text>
 									</view>
								<!-- 多规格显示加减按钮（和单规格一样） -->
								<view class="stepper" v-if="hasSpecs(goods)">
									<!-- 已选过规格，显示数量加减 -->
									<template v-if="specCartCount(goods.productId) > 0">
										<view class="btn-minus" @click.stop="isBusinessOpen ? decreaseSpecGoods(goods) : showClosedToast()">
											<text class="minus-icon">−</text>
										</view>
										<text class="stepper-num">{{ specCartCount(goods.productId) }}</text>
										<view class="btn-plus" :class="{ disabled: !isBusinessOpen }" @click.stop="isBusinessOpen ? openSpec(goods, true) : showClosedToast()">
											<text class="plus-icon">+</text>
										</view>
									</template>
									<!-- 未选过，显示选规格按钮 -->
									<template v-else>
										<view class="btn-select-spec" :class="{ disabled: !isBusinessOpen }" @click.stop="isBusinessOpen ? openSpec(goods, false) : showClosedToast()">
											选规格
										</view>
									</template>
								</view>
								<!-- 单规格显示加减按钮 -->
								<view class="stepper" v-else>
									<view class="btn-minus" v-if="singleCartCount(goods.productId) > 0" @click.stop="isBusinessOpen ? decreaseGoods(goods) : showClosedToast()">
										<text class="minus-icon">−</text>
									</view>
									<text class="stepper-num" v-if="singleCartCount(goods.productId) > 0">
										{{ singleCartCount(goods.productId) }}
									</text>
									<view class="btn-plus" :class="{ disabled: !isBusinessOpen }" @click.stop="isBusinessOpen ? increaseGoods(goods) : showClosedToast()">
										<text class="plus-icon">+</text>
									</view>
								</view>
 								</view>
 							</view>
 						</view>
 					</view>
 					<view class="bottom-placeholder"></view>
 				</scroll-view>
 			</view>
 		</view>
 
		<!-- 4. 商家Tab（懒渲染，首次切换到时才创建 DOM） -->
		<view class="tab-content merchant-content" v-if="activeTab === 'merchant'">
 			<!-- 门店名称、照片、标签 -->
 			<view class="merchant-section">
 				<view class="merchant-head">
 					<text class="merchant-name">{{ storeInfo.name }}</text>
 					<view class="dinein-tag">
 						<text>堂食店</text>
 						<uni-icons type="arrowright" size="10" color="#3aa856" />
 					</view>
 				</view>

 				<view class="merchant-photos" v-if="merchantPhotos.length">
 					<view
					v-for="(photo, index) in merchantPhotos"
					:key="photo.url || index"
 						class="photo-card"
 						:class="{ 'is-brand': index === 0 && merchantPhotos.length > 1 }"
 						@click="previewMerchantPhoto(index)"
 					>
 						<image class="photo-img" :src="photo.url" mode="aspectFill" :lazy-load="true" />
 						<view class="photo-mask"></view>
 						<text class="photo-label">{{ photo.label }}</text>
 					</view>
 				</view>

 				<view class="stat-pills">
 					<view class="pill">月售 {{ storeInfo.monthly_sales || 0 }}</view>
 					<view class="pill">约 {{ storeInfo.delivery_time || 30 }} 分钟送达</view>
 				</view>

 				<view class="service-chips">
 					<view v-for="(tag, index) in serviceTags" :key="index" class="service-chip">
 						<text>{{ tag }}</text>
 						<uni-icons v-if="index === 0" type="arrowright" size="10" color="#9aa0a8" />
 					</view>
 				</view>
 			</view>

 			<!-- 地址、营业时间、配送与电话 -->
 			<view class="merchant-section contact-section">
 				<view class="contact-main">
 					<view class="contact-row" @click="openStoreLocation">
 						<uni-icons type="location" size="16" color="#8a8f99" class="row-icon" />
 						<text class="contact-text">{{ storeInfo.address || '暂无门店地址' }}</text>
 						<uni-icons type="arrowright" size="13" color="#b5bac2" />
 					</view>
					<view class="contact-row hours-contact-row">
						<view class="clock-icon"></view>
						<text class="hours-label">营业时间</text>
						<view class="hours-list">
							<view class="hours-item" v-for="(line, index) in businessHoursLines" :key="index">{{ line }}</view>
							<view class="hours-item" v-if="!businessHoursLines.length">暂未设置营业时间，暂不可下单</view>
						</view>
					</view>
 					<view class="contact-row">
 						<uni-icons type="navigate-filled" size="14" color="#8a8f99" class="row-icon" />
 						<text class="contact-text delivery-text">商家配送 · 约{{ storeInfo.delivery_time || 30 }}分钟 · 配送费¥{{ storeInfo.delivery_fee || 0 }} · 起送¥{{ storeInfo.min_order_amount || 0 }}</text>
 					</view>
 				</view>
 				<view class="phone-btn" @click="callPhone(storeInfo.phone)">
 					<uni-icons type="phone-filled" size="28" color="#f58220" />
 				</view>
 			</view>

 			<!-- 公告 -->
 			<view class="merchant-section notice-section">
 				<view class="section-title">公告</view>
 				<view class="notice-body">{{ storeInfo.notice || storeInfo.remark || (storeInfo.name + '为您服务！') }}</view>
 			</view>
 		</view>
 
			<!-- 底部结算栏 -->
			<view class="submit-bar" v-show="activeTab === 'menu'" :class="{ 'cart-open': showCart, 'store-closed': !isBusinessOpen }">
 			<!-- 购物车展开时的遮罩 -->
 			<view class="cart-overlay" v-if="showCart" @click="toggleCart"></view>
 			
 			<!-- 购物车弹窗 -->
 			<view class="cart-popup-taobao" v-if="showCart">
 				<view class="cart-header">
 					<view class="cart-header-left">
 						<text class="header-title">已选商品</text>
 						<text class="cart-total">共{{ cartCount }}件</text>
 					</view>
 					<view class="clear-btn" @click="clearCart">
 						<uni-icons type="trash" size="16" color="#a6abb5" />
 						<text>清空</text>
 					</view>
 				</view>
 				<scroll-view class="cart-list" scroll-y>
 					<view v-for="(item, index) in cartList" :key="index" class="cart-item">
 						<image class="item-img" :src="item.img || $utils.GOODS_IMAGE_PLACEHOLDER" mode="aspectFill" @error="item.img = $utils.GOODS_IMAGE_PLACEHOLDER" />
 						<view class="item-info">
 							<text class="item-name">{{ item.name }}</text>
 							<text class="item-spec" v-if="item.specText">{{ item.specText }}</text>
 							<text class="item-price">¥{{ item.price }}</text>
 						</view>
 						<view class="item-stepper">
 							<view class="btn-minus" @click="decreaseCartItem(index)">
 								<text>−</text>
 							</view>
 							<text class="stepper-num">{{ item.count }}</text>
 							<view class="btn-plus" @click="increaseCartItem(index)">
 								<text>+</text>
 							</view>
 						</view>
 					</view>
 				</scroll-view>
 			</view>
 
			<!-- 结算栏主体 -->
			<view class="submit-content" @click="isBusinessOpen ? toggleCart() : showClosedToast()">
				<view class="cart-icon" :class="{ active: cartCount > 0, disabled: !isBusinessOpen }">
					<image class="cart-img" src="/static/img/cart.png" />
					<view class="cart-badge" v-if="cartCount > 0">{{ cartCount }}</view>
				</view>
				<view class="price-info">
					<view class="price-row" v-if="cartCount > 0">
						<text class="total" :class="{ disabled: !isBusinessOpen }">¥{{ cartPrice }}</text>
						<text class="delivery-fee">配送费¥{{ storeInfo.delivery_fee || 5 }}</text>
					</view>
					<view class="price-row" v-else>
						<text class="empty-tip" :class="{ disabled: !isBusinessOpen }">未选购商品</text>
					</view>
				</view>
			</view>
			<button class="submit-btn" :class="{ disabled: !canSubmit || !isBusinessOpen, 'store-closed-btn': !isBusinessOpen }" :disabled="!canSubmit || !isBusinessOpen" @click.stop="submitOrder">
				{{ submitBtnText }}
			</button>
		</view>
 
 		<!-- 规格选择弹窗 -->
 		<view class="spec-popup" v-if="showSpecPopup">
 			<view class="mask" @click="closeSpecPopup"></view>
 			<view class="spec-content">
 				<view class="spec-header">
 					<image class="good-img" :src="(currentGood && currentGood.img) || $utils.GOODS_IMAGE_PLACEHOLDER" mode="aspectFill" @error="currentGood && (currentGood.img = $utils.GOODS_IMAGE_PLACEHOLDER)" />
 					<view class="good-info">
 						<view class="good-name">{{ currentGood ? currentGood.name : '' }}</view>
 						<view class="good-price">¥{{ currentPrice }}</view>
 						<view class="selected-info-header" v-if="selectedSpecText">
 							<text class="selected-label">已选：</text>
 							<text class="selected-text">{{ selectedSpecText }}</text>
 						</view>
 					</view>
 					<view class="close-btn" @click="closeSpecPopup">×</view>
 				</view>
 
 				<scroll-view class="spec-body" scroll-y>
 					<view class="attr-group" v-for="(group, gIndex) in attrGroupList" :key="gIndex">
 						<view class="attr-title">{{ group.attrName }}</view>
 						<view class="option-list">
 							<view
 								class="option-item"
 								:class="{ active: selectedOptions[group.attrId] === opt.optionId }"
 								v-for="(opt, oIndex) in group.options"
 								:key="oIndex"
 								@click="selectOption(group.attrId, opt.optionId)"
 							>
 								{{ opt.optionName }}
 							</view>
 						</view>
 					</view>
 				</scroll-view>
 
 				<view class="spec-footer">
 					<button class="confirm-btn" @click="confirmAddCart">
 						加入购物车 ¥{{ currentPrice }}
 					</button>
 				</view>
 			</view>
 		</view>
 			</template>
 		</view>
 	</view>
 </template>
 
 <script>
	import StoreDetailSkeleton from "@/components/skeleton-screen/store-detail-skeleton.vue";
 	export default {
		components: {
			StoreDetailSkeleton
		},
 		data() {
 			return {
				pageLoading: true,
 				loadError: '',
 				activeTab: 'menu',
 				activeCat: 0,
 				sidebarScrollTop: 0,
 				goodsScrollTop: 0,
				isClicking: false,
				sectionTops: [],
				sidebarHeight: 400,
				sidebarItemHeight: 90,
				showCart: false,
				cartList: [],
 				defaultLogo: '/static/logo.png',
 				storeId: null,
 				storeInfo: {},
 				serviceTags: ['亮证经营', '食无忧保障', '售后无忧', '堂食店', '线上开票'],
 				noticeDuration: 10,
 				needMarquee: false,
 				categories: [],
 
 				// 规格弹窗
 				showSpecPopup: false,
 				currentGood: null,
 				selectedOptions: {},
 				attrGroupList: [],
 				currentPrice: 0
 			}
 		},
 
		computed: {
			// 每周营业时间分组文案（如 周一至周五 09:00-22:00）
			businessHoursLines() {
				const weekly = this.storeInfo.business_hours_weekly
				if (Array.isArray(weekly) && weekly.length) return weekly
				const todayHours = this.formatHm(this.storeInfo.business_hours)
				if (!todayHours) return []
				const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
				return [`${weekNames[new Date().getDay()]} ${todayHours}`]
			},
			businessHoursSummaryText() {
				if (this.storeInfo.business_hours_text) return this.formatHm(this.storeInfo.business_hours_text)
				return this.businessHoursLines.join('，')
			},
			// 购物车商品数量索引：模板中 O(1) 查询，避免每个商品行线性扫描 cartList
			cartCountMaps() {
				const single = new Map()
				const spec = new Map()
				for (const item of this.cartList) {
					const pid = item.productId
					spec.set(pid, (spec.get(pid) || 0) + item.count)
					if (!item.specText) {
						single.set(pid, (single.get(pid) || 0) + item.count)
					}
				}
				return { single, spec }
			},
			cartCount() {
 				return this.cartList.reduce((sum, item) => sum + item.count, 0)
 			},
 			cartPrice() {
 				return this.cartList.reduce((sum, item) => sum + item.price * item.count, 0).toFixed(1)
 			},
 			// 实际起送价：以接口返回为准（0 表示无起送门槛），仅在字段未加载时用 30 兜底
 			minOrderAmount() {
 				const val = this.storeInfo ? this.storeInfo.min_order_amount : undefined
 				if (val === undefined || val === null || val === '') return 30
 				return Number(val) || 0
 			},
 			canSubmit() {
 				return this.cartCount > 0 && parseFloat(this.cartPrice) >= this.minOrderAmount
 			},
			// 非营业状态提示条文案（与三端口径统一）
			closedNoticeText() {
				if (this.storeStatusText === '未设置营业时间') {
					return '门店暂未设置营业时间，暂不可下单'
				}
				const base = `门店${this.storeStatusText || '已打烊'}`
				return this.businessHoursSummaryText
					? `${base}，营业时间 ${this.businessHoursSummaryText}`
					: base
			},
			submitBtnText() {
				// 门店未营业时
				if (!this.isBusinessOpen) {
					if (this.storeStatusText === '未设置营业时间') return '暂不可下单'
					return `门店${this.storeStatusText || '已打烊'}`
				}
				if (this.cartCount === 0) return '去结算'
				if (parseFloat(this.cartPrice) < this.minOrderAmount) {
					return `差¥${(this.minOrderAmount - parseFloat(this.cartPrice)).toFixed(1)}起送`
				}
				return '去结算'
			},
			// 门店是否暂停营业（商家主动暂停）
			isStorePaused() {
				return Number(this.storeInfo.status) === 4
			},
			// 门店是否营业中（可点单）
			isBusinessOpen() {
				// 后端已按 营业中+营业时间 计算好
				if (typeof this.storeInfo.is_open === 'boolean') return this.storeInfo.is_open
				// 兼容旧接口：非营业中状态一律视为打烊
				const status = Number(this.storeInfo.status)
				if (!isNaN(status) && status !== 3) return false
				return this.checkBusinessTime()
			},
			// 门店状态文本
			storeStatusText() {
				if (this.isBusinessOpen) return ''
				if (this.isStorePaused) return '休息中'
				const businessStatus = this.storeInfo.business_status
				// 优先展示后端状态（如“未设置营业时间”、节假日“今日休息”）
				if (businessStatus && businessStatus !== '营业中') return businessStatus
				return '已打烊'
			},
			// 门店状态样式类
			storeStatusClass() {
				return this.isBusinessOpen ? 'open' : 'closed'
			},
			// 商家Tab展示照片组：品牌图 + 门面/大堂/后厨/其他分类相册
			merchantPhotos() {
				const photos = []
				const doors = Array.isArray(this.storeInfo.doorPhotos) ? this.storeInfo.doorPhotos : []
				const halls = Array.isArray(this.storeInfo.envPhotos) ? this.storeInfo.envPhotos : []
				const kitchens = Array.isArray(this.storeInfo.kitchenPhotos) ? this.storeInfo.kitchenPhotos : []
				const others = Array.isArray(this.storeInfo.otherPhotos) ? this.storeInfo.otherPhotos : []
				if (this.storeInfo.logo && this.storeInfo.logo.indexOf('picsum') === -1) {
					photos.push({ url: this.storeInfo.logo, label: '品牌故事' })
				}
				doors.forEach((url) => {
					if (url) photos.push({ url, label: '门面' })
				})
				halls.forEach((url) => {
					if (url) photos.push({ url, label: '大堂' })
				})
				kitchens.forEach((url) => {
					if (url) photos.push({ url, label: '后厨' })
				})
				others.forEach((url) => {
					if (url) photos.push({ url, label: '其他' })
				})
				// 兜底：如果既没有头像也没有分类照片，但 logo 有值则展示门店头像
				if (!photos.length && this.storeInfo.logo) {
					photos.push({ url: this.storeInfo.logo, label: '门店形象' })
				}
				return photos
			},
 			selectedSpecText() {
 				if (!this.attrGroupList.length) return ''
 				const texts = []
 				for (const group of this.attrGroupList) {
 					const selectedOptionId = this.selectedOptions[group.attrId]
 					if (selectedOptionId) {
 						const opt = group.options.find(o => o.optionId === selectedOptionId)
 						if (opt) texts.push(opt.optionName)
 					}
 				}
 				return texts.join('，')
 			}
 		},
 
    onLoad(options) {
			this.storeId = (options && options.id) || this.$Route.query.id
			if (this.storeId) {
				// 购物车按门店隔离
				this.cartList = uni.getStorageSync('cartList_' + this.storeId) || []
				this.getStoreDetail(this.storeId)
			} else {
				this.pageLoading = false
				this.loadError = '缺少门店参数，无法加载'
			}
		},

    mounted(){
			this.calcNoticeDuration()
		},

		onShow() {
			// 同步本地购物车数据（按门店隔离）
			if (!this.storeId) return
			this.cartList = uni.getStorageSync('cartList_' + this.storeId) || []
		},

		onHide() {
			// 离开页面时立即落盘，避免防抖尚未触发导致购物车丢失
			this.flushCart()
		},
 
		methods: {
			// 返回上一页
			goBack() {
				uni.navigateBack({
					success: () => {},
					fail: () => {
						// 如果返回失败，跳转到首页
						uni.switchTab({ url: '/pages/home/home' });
					}
				});
			},

			// 显示门店休息中提示
			showClosedToast() {
				const title = this.storeStatusText === '未设置营业时间'
					? '门店暂未设置营业时间，暂不可下单'
					: `门店${this.storeStatusText || '已打烊'}`
				uni.showToast({
					title,
					icon: 'none',
					duration: 2000
				});
			},

			formatHm(val) {
				return String(val || '').replace(/(\d{1,2}:\d{2}):\d{2}/g, '$1')
			},

			// 检查当前是否在营业时间内（支持逗号分隔的多时段；未配置营业时间按不可下单处理）
			checkBusinessTime() {
				const raw = this.storeInfo.business_hours
				if (!raw) return false
				
				const now = new Date()
				const currentHour = now.getHours()
				const currentMinute = now.getMinutes()
				const currentTime = currentHour * 60 + currentMinute
				
				const parseTime = (timeStr) => {
					const [h, m] = String(timeStr).trim().split(':').map(Number)
					if (isNaN(h) || isNaN(m)) return NaN
					return h * 60 + m
				}
				
				let parsedAny = false
				for (const segment of String(raw).split(',')) {
					const parts = segment.trim().split('-')
					if (parts.length !== 2) continue
					const openTime = parseTime(parts[0])
					const closeTime = parseTime(parts[1])
					if (isNaN(openTime) || isNaN(closeTime)) continue
					parsedAny = true
					// 处理跨天的情况（如 22:00-02:00）
					if (closeTime < openTime) {
						if (currentTime >= openTime || currentTime <= closeTime) return true
					} else if (currentTime >= openTime && currentTime <= closeTime) {
						return true
					}
				}
				return false
			},
			
			calcNoticeDuration() {
 				const len = this.storeInfo.notice?.length || 0
 				this.needMarquee = len > 35
 				this.noticeDuration = Math.max(8, len / 5)
 			},
 
			calcSectionTops() {
				// 等 DOM 渲染完成后再量取分类区块位置；用 selectAll 一次性取回，避免 nth-child 依赖顺序
				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.goods-list').boundingClientRect()
					query.selectAll('.cat-section').boundingClientRect()
					query.select('.category-sidebar').boundingClientRect()
					query.selectAll('.cat-item').boundingClientRect()
					query.exec(res => {
						if (!res) return
						if (res[0] && Array.isArray(res[1])) {
							const t = res[0].top
							this.sectionTops = res[1].map(i => i ? i.top - t : 0)
						}
						// 侧栏定位用真实高度，避免屏幕/字号变化后偏移
						if (res[2] && res[2].height) this.sidebarHeight = res[2].height
						if (Array.isArray(res[3]) && res[3][0] && res[3][0].height) {
							this.sidebarItemHeight = res[3][0].height
						}
					})
				})
			},
 
			// 判断商品是否有多规格
			hasSpecs(goods) {
				return goods.defaultSpec?.attrs && goods.defaultSpec.attrs.length > 0
			},
 
			// 单规格商品在购物车中的数量（O(1)，数据来自 cartCountMaps）
			singleCartCount(productId) {
				return this.cartCountMaps.single.get(productId) || 0
			},
 
			// 多规格商品在购物车中的总数量（O(1)，数据来自 cartCountMaps）
			specCartCount(productId) {
				return this.cartCountMaps.spec.get(productId) || 0
			},

			// 购物车落盘：内存立即更新，磁盘写入防抖，避免连点 +/- 时同步写阻塞 UI
			persistCart() {
				if (this._cartPersistTimer) clearTimeout(this._cartPersistTimer)
				this._cartPersistTimer = setTimeout(() => {
					this.flushCart()
				}, 200)
			},

			flushCart() {
				if (this._cartPersistTimer) {
					clearTimeout(this._cartPersistTimer)
					this._cartPersistTimer = null
				}
				if (!this.storeId) return
				uni.setStorageSync('cartList_' + this.storeId, this.cartList)
			},
 
			// 减少多规格商品数量
			decreaseSpecGoods(goods) {
				// 找到该商品的最后一个购物车项
				const items = this.cartList.filter(i => i.productId === goods.productId)
				if (items.length === 0) return
				
				// 找到最后一个加入的项的索引（从后往前遍历，兼容不支持 findLastIndex 的旧内核）
				let lastIndex = -1
				for (let i = this.cartList.length - 1; i >= 0; i--) {
					if (this.cartList[i].productId === goods.productId) {
						lastIndex = i
						break
					}
				}
				if (lastIndex < 0) return
				
				const item = this.cartList[lastIndex]
				if (item.count > 1) {
					item.count--
				} else {
					this.cartList.splice(lastIndex, 1)
				}
				// 同步到本地存储（防抖）
				this.persistCart()
			},
 
 			// 打开规格弹窗
 			openSpec(goods, isAddMode = false) {
 				this.currentGood = goods
				this.currentPrice = goods.defaultSpec?.price || 0
				const allAttrs = (goods.specList || goods.productSpecs || []).reduce((acc, spec) => acc.concat(spec.attrs || []), goods.defaultSpec?.attrs || [])
				this.attrGroupList = this.buildAttrGroups(allAttrs)
				this.selectedOptions = {}
 				
 				// 默认选中每个属性的第一个选项
 				this.attrGroupList.forEach(group => {
 					if (group.options && group.options.length > 0) {
 						this.$set(this.selectedOptions, group.attrId, group.options[0].optionId)
 					}
 				})
 				
 				this.calcPrice()
 				this.showSpecPopup = true
 			},
 
 			// 关闭规格弹窗
 			closeSpecPopup() {
 				this.showSpecPopup = false
 				this.currentGood = null
 				this.selectedOptions = {}
 				this.attrGroupList = []
 			},
 
 			// 构建规格组
 			buildAttrGroups(attrs) {
 				if (!attrs || !Array.isArray(attrs)) return []
 				const map = {}
 				attrs.forEach(a => {
 					if (!map[a.attrId]) {
 						map[a.attrId] = {
 							attrId: a.attrId,
 							attrName: a.attrName,
 							options: []
 						}
 					}
 					const exist = map[a.attrId].options.find(o => o.optionId === a.optionId)
 					if (!exist) {
 						map[a.attrId].options.push({
 							optionId: a.optionId,
 							optionName: a.optionName
 						})
 					}
 				})
 				return Object.values(map)
 			},
 
 			// 选择规格选项
 			selectOption(attrId, optionId) {
 				this.$set(this.selectedOptions, attrId, optionId)
 				this.calcPrice()
 			},
 
			// 计算价格：按所选规格属性匹配真实规格
			calcPrice() {
				if (!this.currentGood) return
				const specs = this.currentGood.specList || this.currentGood.productSpecs || []
				const matched = this.$utils.matchProductSpec(specs, this.selectedOptions)
				this.currentPrice = matched ? parseFloat(matched.price || 0) : (this.currentGood.defaultSpec?.price || 0)
			},
 
			// 确认加入购物车
			confirmAddCart() {
				if (!this.isBusinessOpen) {
					this.showClosedToast()
					return
				}
				if (!this.currentGood) return
				
				const specText = this.selectedSpecText
				const specs = this.currentGood.specList || this.currentGood.productSpecs || []
				const matched = this.$utils.matchProductSpec(specs, this.selectedOptions)
				const specId = matched ? matched.specId : this.currentGood.defaultSpec?.specId
				const price = matched ? parseFloat(matched.price || 0) : this.currentPrice
				
				// 查找是否已存在相同规格的商品
				const existIndex = this.cartList.findIndex(i => 
					i.productId === this.currentGood.productId && 
					i.specId === specId &&
					i.specText === specText
				)
				
				if (existIndex >= 0) {
					// 已存在相同规格，数量+1
					this.cartList[existIndex].count++
				} else {
					// 新增规格项
					this.cartList.push({
						productId: this.currentGood.productId,
						name: this.currentGood.name,
						img: this.currentGood.img,
						price: price,
						specId: specId,
						specText: specText,
						selectedOptions: { ...this.selectedOptions },
						storeId: this.storeId,
						count: 1
					})
				}
				
				// 同步到本地存储（防抖）
				this.persistCart()
				
				this.closeSpecPopup()
			},
 
 			toggleCart() {
 				if (this.cartCount === 0) return
 				this.showCart = !this.showCart
 			},
 
			increaseGoods(goods) {
				if (this.hasSpecs(goods)) {
					this.openSpec(goods, true)
					return
				}
				this.addCart(goods, goods.defaultSpec, '')
			},
 
			decreaseGoods(goods) {
				const idx = this.cartList.findIndex(i => i.productId === goods.productId && !i.specText)
				if (idx < 0) return
				const item = this.cartList[idx]
				item.count > 1 ? item.count-- : this.cartList.splice(idx, 1)
				// 同步到本地存储（防抖）
				this.persistCart()
			},
 
			addCart(goods, spec, specText) {
				const exist = this.cartList.find(i =>
					i.productId === goods.productId && i.specId === spec.specId && i.specText === specText
				)
				if (exist) {
					exist.count++
				} else {
					this.cartList.push({
						productId: goods.productId,
						name: goods.name,
						img: goods.img,
						price: spec.price,
						specId: spec.specId,
						specText: specText,
						selectedOptions: null,
						storeId: this.storeId,
						count: 1
					})
				}
				// 同步到本地存储（防抖）
				this.persistCart()
			},
 
 			// 跳转到商品详情
 			goToDetail(goods) {
				this.$Router.push({
					path: '/pages/goods/detail',
					query: {
					  id:goods.productId,
						storeId:this.storeId
					}
				})
 			},
 
 			clickCategory(index) {
 				this.activeCat = index
 				this.isClicking = true
 				this.goodsScrollTop = this.sectionTops[index] || 0
 				this.scrollSidebar(index)
 				setTimeout(() => this.isClicking = false, 500)
 			},
 
			scrollSidebar(index) {
				// 优先使用 calcSectionTops 实测的高度，兜底 90 / 400
				const h = this.sidebarItemHeight || 90
				const vh = this.sidebarHeight || 400
				const pos = index * h
				const target = pos > vh / 2 ? pos - vh / 2 : 0
				// 相同的目标值不重复赋值，避免 scroll-view 动画抖动
				if (Math.abs(target - this.sidebarScrollTop) < 1) return
				this.sidebarScrollTop = target
			},
 
			onGoodsScroll(e) {
				if (this.isClicking) return
				// 节流：滚动回调高频触发，80ms 内只处理一次
				const now = Date.now()
				if (now - (this._lastScrollTs || 0) < 80) return
				this._lastScrollTs = now
				const top = e.detail.scrollTop
				let curr = 0
				for (let i = 0; i < this.sectionTops.length; i++) {
					if (top >= this.sectionTops[i] - 50) curr = i
				}
				if (curr !== this.activeCat) {
					this.activeCat = curr
					this.scrollSidebar(curr)
				}
			},
 
			increaseCartItem(index) {
				if (!this.isBusinessOpen) {
					this.showClosedToast()
					return
				}
				this.cartList[index].count++
				// 同步到本地存储（防抖）
				this.persistCart()
			},

			decreaseCartItem(index) {
				if (!this.isBusinessOpen) {
					this.showClosedToast()
					return
				}
				const item = this.cartList[index]
				item.count > 1 ? item.count-- : this.cartList.splice(index, 1)
				if (this.cartList.length === 0) {
					this.showCart = false
				}
				// 同步到本地存储（防抖）
				this.persistCart()
			},
 
			clearCart() {
				uni.showModal({
					title: '清空购物车',
					content: '确定清空吗？',
					success: res => {
						if (res.confirm) {
							this.cartList = []
							this.showCart = false
							// 清空立即落盘
							this.flushCart()
						}
					}
				})
			},
 
			submitOrder() {
				if (!this.isBusinessOpen) {
					this.showClosedToast()
					return
				}
				if (!this.canSubmit) return
				// 跳转结算前立即落盘，保证 confirm 页能读到最新购物车
				this.flushCart()
				uni.setStorageSync('storeInfo_' + this.storeId, this.storeInfo)
				uni.navigateTo({
					url: `/pages/order/confirm?storeId=${this.storeInfo.id}&total=${this.cartPrice}`
				})
			},

 			callPhone(phone) {
 				if (!phone) {
 					uni.showToast({ title: '暂无商家联系电话', icon: 'none' })
 					return
 				}
 				uni.makePhoneCall({ phoneNumber: String(phone), fail: () => {} })
 			},

 			previewMerchantPhoto(index) {
 				const urls = this.merchantPhotos.map(p => p.url)
 				if (!urls.length) return
 				uni.previewImage({ current: urls[index] || urls[0], urls })
 			},

 			openStoreLocation() {
 				const lat = parseFloat(this.storeInfo.latitude)
 				const lng = parseFloat(this.storeInfo.longitude)
 				if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
 					uni.showToast({ title: '暂无门店定位信息', icon: 'none' })
 					return
 				}
 				uni.openLocation({
 					latitude: lat,
 					longitude: lng,
 					name: this.storeInfo.name || '',
 					address: this.storeInfo.address || '',
 					scale: 18,
 					fail: () => {
 						uni.showToast({ title: '暂时无法打开地图', icon: 'none' })
 					}
 				})
 			},
 
			async getStoreDetail(storeId) {
				this.loadError = ''
				try {
 					const { result } = await this.$request.post(this.$apis.index.storeDetail, { storeId })
					if (!result || !result.storeInfo) {
						throw new Error('门店数据为空')
					}
					this.storeInfo = { ...this.storeInfo, ...result.storeInfo }
					this.categories = result.categories || []
					this.calcNoticeDuration()
					this.calcSectionTops()
				} catch (e) {
					console.error('获取门店详情失败', e)
					// 优先展示后端返回的业务原因（如「门店配置中，暂未对外营业」）
					const bizMsg = e && e.data && e.data.message
					this.loadError = bizMsg || '门店信息加载失败，请检查网络后重试'
				} finally {
					// 数据加载完成后关闭骨架屏
					this.pageLoading = false
				}
 			},

			retryLoad() {
				if (!this.storeId) return
				this.loadError = ''
				this.pageLoading = true
				this.getStoreDetail(this.storeId)
			},
		}
	}
 </script>
 
 <style lang="scss" scoped>
 	$primary: $app-primary;
 
	.store-error {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 120rpx 60rpx;
		.error-text {
			font-size: 28rpx;
			color: #8a8f99;
			text-align: center;
			line-height: 1.6;
		}
		.error-retry {
			margin-top: 36rpx;
			padding: 0 56rpx;
			height: 72rpx;
			line-height: 72rpx;
			border-radius: $app-btn-radius;
			background: $primary;
			color: #fff;
			font-size: 28rpx;
			border: none;
		}
	}

	.store-page {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: $app-bg;
		padding-bottom: calc(100rpx + env(safe-area-inset-bottom));
	}
 
 	.store-header {
 		flex-shrink: 0;
 		background: #fff;
 		.header-bg {
 			height: 168rpx;
 			background: $app-gradient;
 			position: relative;
 			overflow: hidden;
 			&::after {
 				content: '';
 				position: absolute;
 				right: -70rpx;
 				top: -90rpx;
 				width: 280rpx;
 				height: 280rpx;
 				border-radius: 50%;
 				background: rgba(255, 255, 255, 0.12);
 			}
 			&::before {
 				content: '';
 				position: absolute;
 				left: -50rpx;
 				bottom: -130rpx;
 				width: 240rpx;
 				height: 240rpx;
 				border-radius: 50%;
 				background: rgba(255, 255, 255, 0.08);
 			}
 		}
 		.store-info {
 			display: flex;
 			padding: 0 30rpx 24rpx;
 			margin-top: -64rpx;
 			position: relative;
 			.store-logo {
 				width: 128rpx;
 				height: 128rpx;
 				border-radius: 28rpx;
 				border: 6rpx solid #fff;
 				background: #fff;
 				box-shadow: $app-shadow-card;
 			}
 			.store-meta {
 				flex: 1;
 				min-width: 0;
 				margin-left: 20rpx;
 				padding-top: 72rpx;
 				display: flex;
 				flex-direction: column;
 				justify-content: center;
				.store-name {
					font-size: 34rpx;
					font-weight: 700;
					color: $app-text;
					margin-bottom: 10rpx;
					display: flex;
					align-items: center;
					gap: 12rpx;
					flex-wrap: wrap;
					.status-tag {
						font-size: 20rpx;
						padding: 4rpx 14rpx;
						border-radius: 999rpx;
						font-weight: 500;
						&.open {
							background: $app-primary-soft;
							color: $app-primary;
						}
						&.closed {
							background: $app-bg;
							color: $app-text-tertiary;
						}
					}
				}
				.store-simple {
					display: flex;
					align-items: center;
					gap: 20rpx;
					.sales,.time {
						font-size: 24rpx;
						color: $app-text-secondary;
					}
				}
				.business-time {
					display: flex;
					align-items: center;
					margin-top: 8rpx;
					font-size: 22rpx;
					.time-label {
						color: $app-text-tertiary;
					}
					.time-value {
						color: $app-text-secondary;
						&.closed {
							color: $app-danger;
							text-decoration: line-through;
						}
					}
					.status-hint {
						color: $app-danger;
					}
				}
 			}
 		}
 	}
 
 	.tab-bar {
 		display: flex;
 		background: #fff;
 		border-bottom: 1rpx solid $app-line;
 		.tab-item {
 			flex: 1;
 			text-align: center;
 			padding: 24rpx 0;
 			font-size: 28rpx;
 			color: $app-text-secondary;
 			position: relative;
 			&.active {
 				color: $app-text;
 				font-weight: 700;
 				&::after {
 					content: '';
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
 		}
 	}
 
 	.tab-content {
 		flex: 1;
 		overflow: hidden;
 		display: flex;
 		flex-direction: column;
 	}
 
 	.notice-bar {
 		flex-shrink: 0;
 		display: flex;
 		align-items: center;
 		background: $app-primary-soft;
 		padding: 16rpx 20rpx;
 		margin: 16rpx;
 		border-radius: $app-radius-md;
 		.notice-icon {
 			padding: 4rpx 14rpx;
 			background: $app-gradient;
 			color: #fff;
 			font-size: 22rpx;
 			border-radius: 8rpx;
 			margin-right: 16rpx;
 			flex-shrink: 0;
 		}
 		.notice-scroll {
 			flex: 1;
 			overflow: hidden;
 			height: 40rpx;
 			.notice-content {
 				display: flex;
 				align-items: center;
 				height: 40rpx;
 				white-space: nowrap;
 				.notice-text {
 					font-size: 26rpx;
 					color: $app-primary-dark;
 					padding-right: 20rpx;
 				}
 			}
 			.notice-content.marquee {
 				animation: marquee linear infinite;
 			}
 		}
 	}
 
 	.main-content {
 		flex: 1;
 		height: 100%;
 		display: flex;
 		overflow: hidden;
 		.category-sidebar {
 			width: 168rpx;
 			background: $app-bg;
 			.cat-item {
 				padding: 30rpx 20rpx;
 				font-size: 26rpx;
 				color: $app-text-secondary;
 				text-align: center;
 				position: relative;
 				transition: all 0.2s;
 				&.active {
 					background: #fff;
 					color: $app-text;
 					font-weight: 700;
 					border-radius: $app-radius-md 0 0 $app-radius-md;
 					&::before {
 						content: '';
 						position: absolute;
 						left: 0;
 						top: 50%;
 						transform: translateY(-50%);
 						width: 8rpx;
 						height: 36rpx;
 						background: $app-gradient;
 						border-radius: 0 4rpx 4rpx 0;
 					}
 				}
 			}
 		}
 		.goods-list {
 			flex: 1;
 			background: #fff;
 			border-radius: $app-radius-md 0 0 0;
 			.cat-section {
 				padding: 24rpx 24rpx 8rpx;
 				.cat-title {
 					font-size: 28rpx;
 					font-weight: 700;
 					color: $app-text;
 					margin-bottom: 20rpx;
 					padding-left: 16rpx;
 					border-left: 6rpx solid $app-primary;
 					border-radius: 3rpx;
 				}
 			}
 			.goods-item {
 				display: flex;
 				margin-bottom: 30rpx;
 				.goods-img {
 					width: 176rpx;
 					height: 176rpx;
 					border-radius: $app-radius-md;
 					flex-shrink: 0;
 					background: $app-bg;
 				}
 				.goods-info {
 					flex: 1;
 					min-width: 0;
 					margin-left: 20rpx;
 					display: flex;
 					flex-direction: column;
 					justify-content: space-between;
 					.goods-name {
 						font-size: 28rpx;
 						font-weight: 700;
 						color: $app-text;
 					}
 					.goods-desc {
 						font-size: 24rpx;
 						color: $app-text-tertiary;
 					}
 					.goods-sales {
 						font-size: 24rpx;
 						color: $app-text-tertiary;
 					}
 					.goods-bottom {
 						display: flex;
 						justify-content: space-between;
 						align-items: center;
 						.price-box {
 							display: flex;
 							align-items: baseline;
 							.price-symbol {
 								font-size: 24rpx;
 								color: $app-primary;
								font-weight: 600;
							}
 							.price-value {
 								font-size: 34rpx;
 								font-weight: 700;
								color: $app-primary;
							}
 						}
 						.stepper {
 							display: flex;
 							align-items: center;
 							// 选规格按钮
							.btn-select-spec {
								padding: 10rpx 24rpx;
								background: $app-gradient;
								color: #fff;
								font-size: 24rpx;
								font-weight: 600;
								border-radius: 999rpx;
								min-width: 80rpx;
								text-align: center;
								box-shadow: 0 6rpx 14rpx rgba(255, 93, 58, 0.24);
								
								&.disabled {
									background: #d9dce1;
									box-shadow: none;
									pointer-events: none;
								}
							}
 							.btn-minus {
 								width: 44rpx;
 								height: 44rpx;
 								border: 2rpx solid $app-line;
 								border-radius: 50%;
 								display: flex;
 								align-items: center;
 								justify-content: center;
 								.minus-icon {
 									font-size: 28rpx;
 									color: $app-text-secondary;
 								}
 							}
 							.stepper-num {
 								min-width: 50rpx;
 								text-align: center;
 								font-size: 28rpx;
 								font-weight: 700;
							}
							.btn-plus {
								width: 44rpx;
								height: 44rpx;
								background: $app-gradient;
								border-radius: 50%;
								display: flex;
								align-items: center;
								justify-content: center;
								box-shadow: 0 6rpx 14rpx rgba(255, 93, 58, 0.24);
								
								&.disabled {
									background: #d9dce1;
									box-shadow: none;
								}
								
								.plus-icon {
									font-size: 28rpx;
									color: #fff;
								}
							}
 						}
 					}
 				}
 			}
 			.bottom-placeholder { height: 40rpx; }
 		}
 	}
 
	/* 商家页面（参考闪购/外卖商家信息卡片风格） */
	.merchant-content {
		padding: 16rpx 0 calc(32rpx + env(safe-area-inset-bottom));
		min-height: 0;
		overflow-y: auto;
		background: $app-bg;

		.merchant-section {
			background: #fff;
			padding: 28rpx 30rpx;
			margin-bottom: 16rpx;
		}

		.merchant-head {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			margin-bottom: 24rpx;

			.merchant-name {
				font-size: 34rpx;
				font-weight: 700;
				color: $app-text;
				margin-right: 16rpx;
			}

			.dinein-tag {
				display: inline-flex;
				align-items: center;
				padding: 4rpx 12rpx;
				border-radius: 8rpx;
				background: #effaf2;
				color: #3aa856;
				font-size: 22rpx;
				font-weight: 500;
			}
		}

		.merchant-photos {
			display: flex;
			gap: 14rpx;
			margin-bottom: 24rpx;
			overflow-x: auto;

			.photo-card {
				position: relative;
				flex: 0 0 260rpx;
				width: 260rpx;
				height: 210rpx;
				border-radius: 14rpx;
				overflow: hidden;
				background: #f2f3f5;

				&.is-brand {
					flex: 0 0 300rpx;
					width: 300rpx;
				}

				.photo-img {
					width: 100%;
					height: 100%;
					display: block;
				}

				.photo-mask {
					position: absolute;
					left: 0;
					right: 0;
					bottom: 0;
					height: 76rpx;
					background: linear-gradient(to bottom, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.48));
					pointer-events: none;
				}

				.photo-label {
					position: absolute;
					left: 16rpx;
					bottom: 14rpx;
					font-size: 24rpx;
					color: #fff;
					font-weight: 500;
				}
			}
		}

		.stat-pills {
			display: flex;
			flex-wrap: wrap;
			gap: 16rpx;
			margin-bottom: 20rpx;

			.pill {
				padding: 8rpx 18rpx;
				border-radius: 24rpx;
				background: #f4f5f7;
				color: #4e5560;
				font-size: 23rpx;
			}
		}

		.service-chips {
			display: flex;
			flex-wrap: wrap;
			gap: 14rpx 16rpx;

			.service-chip {
				display: inline-flex;
				align-items: center;
				padding: 7rpx 14rpx;
				border: 1rpx solid #e6e8ec;
				border-radius: 8rpx;
				font-size: 23rpx;
				color: #5f6670;
				background: #fff;
			}
		}

		.contact-section {
			display: flex;
			align-items: center;

			.contact-main {
				flex: 1;
				min-width: 0;
				padding-right: 20rpx;
			}

			.contact-row {
				display: flex;
				align-items: center;
				padding: 10rpx 0;

				&.hours-contact-row {
					align-items: flex-start;

					.clock-icon {
						margin-top: 4rpx;
					}

					.hours-label {
						flex-shrink: 0;
						margin-right: 12rpx;
						font-size: 27rpx;
						color: #4e5560;
						line-height: 1.5;
					}

					.hours-list {
						flex: 1;
						min-width: 0;
						font-size: 27rpx;
						color: #4e5560;
						line-height: 1.5;
					}
				}

				.row-icon {
					margin-right: 10rpx;
					flex-shrink: 0;
				}

				.clock-icon {
					position: relative;
					width: 30rpx;
					height: 30rpx;
					margin: 0 14rpx 0 0;
					border: 2rpx solid #8a8f99;
					border-radius: 50%;
					box-sizing: border-box;
					flex-shrink: 0;

					&::before {
						content: '';
						position: absolute;
						left: 50%;
						top: 3rpx;
						width: 2rpx;
						height: 9rpx;
						margin-left: -1rpx;
						background: #8a8f99;
					}

					&::after {
						content: '';
						position: absolute;
						left: 50%;
						top: 12rpx;
						width: 7rpx;
						height: 2rpx;
						background: #8a8f99;
					}
				}

				.contact-text {
					flex: 1;
					min-width: 0;
					font-size: 27rpx;
					color: #4e5560;
					line-height: 1.5;

					&.delivery-text {
						font-size: 24rpx;
						color: #7a818d;
					}
				}
			}

			.phone-btn {
				width: 88rpx;
				align-self: stretch;
				display: flex;
				align-items: center;
				justify-content: center;
				border-left: 1rpx solid $app-line;
				flex-shrink: 0;
			}
		}

		.notice-section {
			.section-title {
				font-size: 32rpx;
				font-weight: 700;
				color: $app-text;
				margin-bottom: 18rpx;
			}

			.notice-body {
				font-size: 27rpx;
				color: #4e5560;
				line-height: 1.7;
				white-space: pre-wrap;
				word-break: break-all;
			}
		}
	}
 
 	@keyframes marquee {
 		0% { transform: translateX(0); }
 		100% { transform: translateX(-50%); }
 	}
 
	/* 门店休息提示条（淘宝闪购风格） */
	.store-closed-notice {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16rpx 30rpx;
		background: $app-primary-soft;
		border-bottom: 1rpx solid #ffe0d3;
		
		.notice-text {
			margin-left: 12rpx;
			font-size: 26rpx;
			color: $app-primary-dark;
		}
	}

	/* 门店休息遮罩（已废弃，保留兼容） */
	.store-closed-mask {
		display: none;
	}

	/* 底部结算栏 */
	.submit-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		height: 100rpx;
 		background: #fff;
 		box-shadow: $app-shadow-float;
 		display: flex;
 		align-items: center;
 		padding: 0 24rpx;
 		padding-bottom: env(safe-area-inset-bottom);
 		z-index: 100;
 		
 		.cart-overlay {
 			position: fixed;
 			left: 0;
 			right: 0;
 			top: 0;
 			bottom: 100rpx;
 			background: rgba(0, 0, 0, 0.5);
 			z-index: -1;
 		}
 		
 		.cart-popup-taobao {
 			position: absolute;
 			left: 0;
 			right: 0;
 			bottom: 100rpx;
 			background: #fff;
 			border-radius: 28rpx 28rpx 0 0;
 			max-height: 60vh;
 			box-shadow: 0 -8rpx 30rpx rgba(23, 24, 28, 0.1);
 			animation: slideUpCart 0.3s ease-out;
 			
 			.cart-header {
 				display: flex;
 				justify-content: space-between;
 				align-items: center;
 				padding: 30rpx;
 				border-bottom: 1rpx solid $app-line;
 				
 				.cart-header-left {
 					display: flex;
 					align-items: center;
 					gap: 16rpx;
 					
 					.header-title {
 						font-size: 30rpx;
 						font-weight: 700;
 						color: $app-text;
 					}
 					
 					.cart-total {
 						font-size: 24rpx;
 						color: $app-text-tertiary;
 					}
 				}
 				
 				.clear-btn {
 					display: flex;
 					align-items: center;
 					gap: 8rpx;
 					font-size: 24rpx;
 					color: $app-text-tertiary;
 				}
 			}
 			
 			.cart-list {
 				padding: 0 30rpx;
 				max-height: 50vh;
 				
 				.cart-item {
 					display: flex;
 					align-items: center;
 					padding: 24rpx 0;
 					border-bottom: 1rpx solid $app-line;
 					
 					.item-img {
 						width: 100rpx;
 						height: 100rpx;
 						border-radius: $app-radius-sm;
 						margin-right: 20rpx;
 					}
 					
 					.item-info {
 						flex: 1;
 						display: flex;
 						flex-direction: column;
 						gap: 8rpx;
 						
 						.item-name {
 							font-size: 28rpx;
 							color: $app-text;
 							font-weight: 700;
 						}
 						
 						.item-spec {
 							font-size: 24rpx;
 							color: $app-text-tertiary;
 						}
 						
 						.item-price {
 							font-size: 28rpx;
 							color: $app-primary;
 							font-weight: 700;
 						}
 					}
 					
 					.item-stepper {
 						display: flex;
 						align-items: center;
 						gap: 16rpx;
 						
 						.btn-minus, .btn-plus {
 							width: 48rpx;
 							height: 48rpx;
 							border-radius: 50%;
 							display: flex;
 							align-items: center;
 							justify-content: center;
 							font-size: 32rpx;
 						}
 						
 						.btn-minus {
 							border: 2rpx solid $app-line;
 							color: $app-text-secondary;
 						}
 						
 						.btn-plus {
 							background: $app-gradient;
 							color: #fff;
 							box-shadow: 0 6rpx 14rpx rgba(255, 93, 58, 0.24);
 						}
 						
 						.stepper-num {
 							min-width: 40rpx;
 							text-align: center;
 							font-size: 28rpx;
 							font-weight: 700;
 						}
 					}
 				}
 			}
 		}
 		
 		.submit-content {
 			flex: 1;
 			display: flex;
 			align-items: center;
 		}
 		
 		.cart-icon {
 			position: relative;
 			width: 80rpx;
 			height: 80rpx;
 			margin-right: 20rpx;
 			
 			.cart-img {
 				width: 100%;
 				height: 100%;
 				opacity: 0.4;
 			}
 			
			&.active .cart-img {
				opacity: 1;
			}
			
			&.disabled .cart-img {
				opacity: 0.2;
			}
			
			.cart-badge {
 				position: absolute;
 				top: -8rpx;
 				right: -8rpx;
 				min-width: 36rpx;
 				height: 36rpx;
 				background: $app-danger;
 				color: #fff;
 				font-size: 22rpx;
 				border-radius: 18rpx;
 				display: flex;
 				align-items: center;
 				justify-content: center;
 				padding: 0 6rpx;
 			}
 		}
 		
 		.price-info {
 			flex: 1;
 			
			.price-row {
				display: flex;
				align-items: baseline;
				gap: 16rpx;
				
				.delivery-fee {
					font-size: 24rpx;
					color: $app-text-tertiary;
				}
				
				.empty-tip {
					font-size: 28rpx;
					color: $app-text-tertiary;
					
					&.disabled {
						color: $app-text-tertiary;
					}
				}
				
				.total {
					font-size: 40rpx;
					font-weight: 700;
					color: $app-text;
					
					&.disabled {
						color: $app-text-tertiary;
					}
				}
			}
		}
		
		.submit-btn {
 			min-width: 180rpx;
 			height: $app-btn-height;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
 			background: $app-gradient-btn;
 			color: #fff;
 			font-size: 28rpx;
 			font-weight: 700;
 			border-radius: $app-btn-radius;
 			border: none;
 			box-shadow: 0 8rpx 18rpx rgba(255, 93, 58, 0.3);
 			
		&.disabled {
			background: #d9dce1;
			box-shadow: none;
		}
		
		&.store-closed-btn {
			background: #d9dce1 !important;
			color: #fff !important;
			box-shadow: none;
		}
	}
		
		// 门店关闭时底部栏变灰
		&.store-closed {
			background: #fafbfc;
			
			.cart-icon {
				.cart-img {
					opacity: 0.2;
				}
			}
		}
	}

	/* 规格弹窗 */
 	.spec-popup {
 		position: fixed;
 		z-index: 9999;
 		left: 0;
 		right: 0;
 		top: 0;
 		bottom: 0;
 		display: flex;
 		flex-direction: column;
 		justify-content: flex-end;
 		
 		.mask {
 			position: absolute;
 			left: 0;
 			right: 0;
 			top: 0;
 			bottom: 0;
 			background: rgba(0, 0, 0, 0.6);
 		}
 		
 		.spec-content {
 			position: relative;
 			background: #fff;
 			border-radius: 32rpx 32rpx 0 0;
 			max-height: 85vh;
 			margin-bottom: 0;
 			display: flex;
 			flex-direction: column;
 			animation: slideUp 0.3s ease-out;
 			
 			.spec-header {
 				display: flex;
 				align-items: flex-start;
 				padding: 30rpx;
 				position: relative;
 				flex-shrink: 0;
 				
 				.good-img {
 					width: 140rpx;
 					height: 140rpx;
 					border-radius: $app-radius-md;
 					margin-right: 20rpx;
 					flex-shrink: 0;
 				}
 				
 				.good-info {
 					flex: 1;
 					min-width: 0;
 					display: flex;
 					flex-direction: column;
 					
 					.good-name {
 						font-size: 30rpx;
 						font-weight: 700;
 						color: $app-text;
 						margin-bottom: 12rpx;
 						line-height: 1.4;
 					}
 					
 					.good-price {
 						font-size: 36rpx;
 						color: $app-primary;
 						font-weight: 700;
 						margin-bottom: 12rpx;
 					}
 					
 					.selected-info-header {
 						display: flex;
 						font-size: 24rpx;
 						.selected-label {
 							color: $app-text-tertiary;
 							flex-shrink: 0;
 						}
 						
 						.selected-text {
 							color: $app-text-secondary;
 							flex: 1;
 							margin-left: 8rpx;
 						}
 					}
 				}
 				
 				.close-btn {
 					position: absolute;
 					right: 30rpx;
 					top: 30rpx;
 					width: 48rpx;
 					height: 48rpx;
 					display: flex;
 					align-items: center;
 					justify-content: center;
 					font-size: 40rpx;
 					color: $app-text-tertiary;
 					z-index: 10;
 				}
 			}
 			
 			.spec-body {
 				flex: 1;
 				overflow: hidden;
 				padding: 0 30rpx;
 				max-height: 45vh;
 				
 				.attr-group {
 					margin-bottom: 30rpx;
 					
 					.attr-title {
 						font-size: 28rpx;
 						font-weight: 700;
 						color: $app-text;
 						margin-bottom: 20rpx;
 					}
 					
 					.option-list {
 						display: flex;
 						flex-wrap: wrap;
 						gap: 16rpx;
 						
 						.option-item {
 							padding: 16rpx 32rpx;
 							background: $app-bg;
 							border-radius: $app-radius-sm;
 							font-size: 26rpx;
 							color: $app-text-secondary;
 							border: 2rpx solid transparent;
 							
 							&.active {
 								background: $app-primary-soft;
 								color: $app-primary;
 								border-color: $app-primary;
 								font-weight: 600;
 							}
 						}
 					}
 				}
 			}
 			
 			.spec-footer {
 				flex-shrink: 0;
 				padding: 20rpx 30rpx;
 				padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
 				border-top: 1rpx solid $app-line;
 				
 				.confirm-btn {
 					width: 100%;
 					height: 88rpx;
 					background: $app-gradient-btn;
 					color: #fff;
 					font-size: 30rpx;
 					font-weight: 700;
 					border-radius: $app-btn-radius;
 					border: none;
 					display: flex;
 					align-items: center;
 					justify-content: center;
 					box-shadow: 0 8rpx 18rpx rgba(255, 93, 58, 0.3);
 				}
 			}
 		}
 	}
 	
 	@keyframes slideUp {
 		from { transform: translateY(100%); }
 		to { transform: translateY(0); }
 	}
 	
 	@keyframes slideUpCart {
 		from { transform: translateY(100%); opacity: 0; }
 		to { transform: translateY(0); opacity: 1; }
 	}
 </style>
