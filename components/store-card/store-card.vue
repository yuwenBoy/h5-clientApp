<template>
	<view class="store-card" :class="mode === 'detail' ? 'store-card-detail' : 'store-card-simple'"
		@click="onCardClick">
		<!-- 左侧图片 -->
		<view class="store-card-image-wrap">
			<image class="store-image"
				:src="(!store._avatarError && store.avatarImg) ? $utils.processImageUrl(store.avatarImg) : '/static/logo.png'"
				mode="aspectFill" :lazy-load="true" @error="$set(store, '_avatarError', true)" />
		</view>
		<!-- 右侧信息 -->
		<view class="store-card-info">
			<view class="store-row-1">
				<text class="store-name">{{ store.storeName }}</text>
				<text class="store-status status-open" v-if="store.business_status==='营业中'">营业中</text>
				<text class="store-status status-closed" v-else-if="store.business_status==='已打烊'">已打烊</text>
				<text class="store-status status-no-hours" v-else-if="store.business_status==='未设置营业时间'">未设置营业时间</text>
				<text class="store-status status-rest" v-else>{{ store.business_status }}</text>
			</view>
			<view class="store-row-2">
				<view class="row-left">
					<text class="row-text">月售{{ store.monthly_sales || 0 }}</text>
					<text class="row-separator">·</text>
					<text class="price-item">起送¥{{ store.min_order_amount || 0 }}</text>
					<text class="row-separator">·</text>
					<text class="price-item">配送约¥{{ store.delivery_fee || 0 }}</text>
				</view>
				<view class="row-right">
					<text class="meta-item highlight">{{ store.delivery_time || 30 }}分钟</text>
					<text class="meta-divider">·</text>
					<text class="meta-item">{{ store.distanceText || '未知' }}</text>
				</view>
			</view>
		</view>
		<!-- 展开样式：门店热销商品跟手左滑，滑过约两屏后在右侧显示「左滑进店」 -->
		<view class="store-goods-wrap" v-if="mode === 'detail' && products && products.length"
			@touchstart="onGoodsTouchStart" @touchmove="onGoodsTouchMove"
			@touchend="onGoodsTouchEnd" @touchcancel="onGoodsTouchEnd">
			<view class="store-goods-scroll">
				<view class="store-goods-row" :style="{ transform: 'translate3d(' + (-goodsOffset) + 'px, 0, 0)' }">
					<view class="store-goods-item" v-for="(goods, idx) in products" :key="goods.productId || idx"
						@click.stop="onGoodsItemClick">
						<image class="store-goods-img"
							:src="$utils.processImageUrl(goods.img) || $utils.GOODS_IMAGE_PLACEHOLDER"
							mode="aspectFill" :lazy-load="true" />
						<text class="store-goods-name">{{ goods.name }}</text>
						<view class="store-goods-bottom">
							<text class="store-goods-price">¥{{ goods.defaultSpec ? goods.defaultSpec.price : goods.original }}</text>
							<view class="store-goods-add">+</view>
						</view>
					</view>
				</view>
			</view>
			<view class="enter-store-panel" v-if="showEnterHint" @click.stop="onEnterPanelClick">
				<view class="enter-store-arrow"></view>
				<text class="enter-store-text">松开进店</text>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'StoreCard',
	props: {
		store: { type: Object, required: true },
		products: { type: Array, default: () => [] },
		mode: { type: String, default: 'detail' }
	},
	data() {
		return {
			showEnterHint: false,
			goodsOffset: 0,
			wrapWidth: 0,
			maxOffset: 0,
			hintPx: Infinity,
			swipeStartX: 0,
			swipeStartY: 0,
			swipeStartOffset: 0,
			swipeDeltaX: 0,
			isSwiping: false,
			isHorizontal: false,
			suppressClick: false
		};
	},
	mounted() {
		this.measureGoods();
	},
	beforeDestroy() {
		// #ifdef H5
		if (this._globalEndHandler) {
			document.removeEventListener('touchend', this._globalEndHandler);
			document.removeEventListener('touchcancel', this._globalEndHandler);
			this._globalEndHandler = null;
		}
		// #endif
	},
	watch: {
		products() {
			this.showEnterHint = false;
			this.goodsOffset = 0;
			this.$nextTick(() => this.measureGoods());
		}
	},
	methods: {
		updateGoodsMetrics(wrap, row) {
			this.wrapWidth = wrap;
			// 当前一屏已可见，必须能再完整滑过一屏才显示「松开进店」；商品不足一屏时不触发
			this.maxOffset = Math.max(0, row - wrap);
			this.hintPx = this.maxOffset >= wrap ? wrap : Infinity;
		},
		measureGoods() {
			// #ifdef H5
			const wrapEl = this.$el && this.$el.querySelector('.store-goods-wrap');
			const rowEl = this.$el && this.$el.querySelector('.store-goods-row');
			if (wrapEl && rowEl) {
				const wrap = wrapEl.getBoundingClientRect().width;
				const row = rowEl.getBoundingClientRect().width;
				if (wrap) {
					this.updateGoodsMetrics(wrap, row);
					return;
				}
			}
			// #endif
			uni.createSelectorQuery().in(this)
				.select('.store-goods-wrap').boundingClientRect()
				.select('.store-goods-row').boundingClientRect()
				.exec(([wrapRect, rowRect]) => {
					const winWidth = uni.getSystemInfoSync().windowWidth;
					const wrap = (wrapRect && wrapRect.width) || (winWidth - 24);
					const row = (rowRect && rowRect.width) || Math.max(wrap, this.products.length * winWidth * 0.242);
					this.updateGoodsMetrics(wrap, row);
				});
		},
	applyOffset(offset) {
		this._currentOffset = offset;
		// H5 直接改 transform，避免 touchmove 高频触发 Vue 重渲染造成卡顿
		// #ifdef H5
		const row = this.$el && this.$el.querySelector('.store-goods-row');
		if (row) row.style.transform = 'translate3d(' + (-offset) + 'px, 0, 0)';
		// #endif
		// #ifndef H5
		this.goodsOffset = offset;
		// #endif
	},
		onCardClick() {
			if (this.suppressClick) {
				this.suppressClick = false;
				return;
			}
			this.emitTap();
		},
		emitTap() {
			// H5 下 uni-app 会把组件上的 @tap 编译成 click 监听，这里同时派发 tap/click 兼容各端
			this.$emit('tap', this.store);
			this.$emit('click', this.store);
		},
		onEnterPanelClick() {
			if (this.suppressClick) {
				this.suppressClick = false;
				return;
			}
			this.$emit('enter-store', this.store);
		},
		onGoodsItemClick() {
			if (Math.abs(this.swipeDeltaX) > 10) return;
			this.emitTap();
		},
		onGoodsTouchStart(e) {
			if (!e.touches || !e.touches.length) return;
			// 只在尺寸未知时测量，避免每次触摸触发布局计算引起抖动
			if (!this.wrapWidth) this.measureGoods();
			this.isSwiping = true;
			this.isHorizontal = false;
			this.swipeStartX = e.touches[0].clientX;
			this.swipeStartY = e.touches[0].clientY;
			this.swipeStartOffset = this.goodsOffset || 0;
			this._currentOffset = this.swipeStartOffset;
			this.swipeDeltaX = 0;
			this._lastMoveTime = 0;
			// #ifdef H5
			// 手指移出商品行时元素上可能收不到 touchend，挂全局监听兜底
			if (!this._globalEndHandler) {
				this._globalEndHandler = () => { this.onGoodsTouchEnd(); };
				document.addEventListener('touchend', this._globalEndHandler);
				document.addEventListener('touchcancel', this._globalEndHandler);
			}
			// #endif
		},
		onGoodsTouchMove(e) {
			if (!this.isSwiping || !e.touches || !e.touches.length) return;
			const dx = e.touches[0].clientX - this.swipeStartX;
			const dy = e.touches[0].clientY - this.swipeStartY;
			if (!this.isHorizontal) {
				if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
				this.isHorizontal = Math.abs(dx) > Math.abs(dy);
				if (!this.isHorizontal) return;
			}
			if (!this.isHorizontal) return;
			// 横向手势时阻止页面纵向滚动/事件冒泡，避免滑动时上方内容跟着抖动
			if (typeof e.preventDefault === 'function') e.preventDefault();
			if (typeof e.stopPropagation === 'function') e.stopPropagation();
			const now = Date.now();
			if (now - this._lastMoveTime < 16) return;
			this._lastMoveTime = now;
			const next = Math.min(this.maxOffset, Math.max(0, this.swipeStartOffset - dx));
			this.swipeDeltaX = dx;
			this.applyOffset(next);
			const show = next >= this.hintPx;
			if (show !== this.showEnterHint) {
				this.showEnterHint = show;
				// 面板状态变化时同步一次响应式偏移，避免 Vue 重渲染把 transform 回滚
				this.goodsOffset = next;
			}
		},
		onGoodsTouchEnd() {
			if (!this.isSwiping) return;
			this.isSwiping = false;
			// #ifdef H5
			if (this._globalEndHandler) {
				document.removeEventListener('touchend', this._globalEndHandler);
				document.removeEventListener('touchcancel', this._globalEndHandler);
				this._globalEndHandler = null;
			}
			// #endif
			const horizontal = this.isHorizontal;
			const finalOffset = this._currentOffset || this.goodsOffset || 0;
			this.isHorizontal = false;
			if (!horizontal && !this.showEnterHint) return;
			this.goodsOffset = finalOffset;
			this.showEnterHint = finalOffset >= this.hintPx;
			// 横向滑动后抑制卡片 click，避免误触发
			this.suppressClick = true;
			setTimeout(() => { this.suppressClick = false; }, 300);
			// 已出现「松开进店」，松手即进店
			if (this.showEnterHint) {
				this.$emit('enter-store', this.store);
			}
		}
	}
};
</script>

<style lang="scss" scoped>
.store-card {
	display: flex;
	background: $app-card;
	border-radius: 0;
	padding: 24rpx;
	margin-bottom: 16rpx;
	border: none;
	box-shadow: none;
}
.store-card:last-child {
	margin-bottom: 0;
}
.store-card-detail {
	flex-wrap: wrap;
	padding-bottom: 20rpx;
}
.store-goods-wrap {
	position: relative;
	width: 100%;
	flex-basis: 100%;
	margin-top: 20rpx;
	padding-top: 16rpx;
	border-top: 1rpx solid $app-line;
	display: flex;
	align-items: stretch;
	flex-wrap: nowrap;
	overflow: hidden;
	touch-action: pan-y; // 纵向交给页面滚动，横向由手势处理
}
.store-goods-scroll {
	flex: 1;
	min-width: 0;
	position: relative;
	overflow: hidden;
	white-space: nowrap;
}
.store-goods-row {
	position: relative;
	z-index: 1;
	display: inline-flex;
	align-items: flex-start;
	background: $app-card;
	will-change: transform;
}
.enter-store-panel {
	flex-shrink: 0;
	width: 76rpx;
	margin-left: 12rpx;
	position: relative;
	z-index: 1;
	display: flex;
	flex-direction: row;
	align-items: center;
	justify-content: center;
	gap: 6rpx;
	background: #fff;
	border: 1rpx solid $app-line;
	border-radius: $app-btn-radius;
	.enter-store-arrow {
		width: 12rpx;
		height: 12rpx;
		flex-shrink: 0;
		border-left: 2rpx solid #b8bcc4;
		border-bottom: 2rpx solid #b8bcc4;
		transform: rotate(45deg);
	}
	.enter-store-text {
		writing-mode: vertical-rl;
		font-size: 22rpx;
		font-weight: 500;
		letter-spacing: 3rpx;
		color: $app-text-secondary;
	}
}
.store-goods-item {
	flex-shrink: 0;
	width: 22vw;
	margin-right: 2.2vw;
	.store-goods-img {
		width: 100%;
		height: 22vw;
		border-radius: 10rpx;
		background: $app-bg;
	}
	.store-goods-name {
		display: block;
		margin-top: 8rpx;
		font-size: 22rpx;
		color: $app-text;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.store-goods-bottom {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 6rpx;
	}
	.store-goods-price {
		font-size: 24rpx;
		font-weight: 700;
		color: $app-primary;
	}
	.store-goods-add {
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: $app-gradient;
		color: #fff;
		font-size: 26rpx;
		line-height: 36rpx;
		text-align: center;
	}
}
.store-card-image-wrap {
	position: relative;
	width: 184rpx;
	height: 184rpx;
	flex-shrink: 0;
	border-radius: 12rpx;
	overflow: hidden;
	background: $app-bg;
}
.store-image {
	width: 100%;
	height: 100%;
	border-radius: 12rpx;
}
.store-card-info {
	flex: 1;
	min-width: 0;
	margin-left: 20rpx;
	display: flex;
	flex-direction: column;
	justify-content: flex-start;
	padding: 0;
}
.store-row-1 {
	display: flex;
	align-items: center;
	.store-name {
		font-size: 30rpx;
		font-weight: 700;
		color: $app-text;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		flex: 1;
	}
	.store-status {
		font-size: 20rpx;
		padding: 4rpx 14rpx;
		border-radius: 999rpx;
		margin-left: 12rpx;
		flex-shrink: 0;
		&.status-open {
			color: $app-primary;
			background: $app-primary-soft;
		}
		&.status-closed {
			color: $app-text-tertiary;
			background: $app-bg;
		}
		&.status-rest {
			color: $app-text-secondary;
			background: $app-bg;
		}
		&.status-no-hours {
			color: #e68000;
			background: #fff5e5;
		}
	}
}
.store-row-2 {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8rpx;
	margin-top: 4rpx;
	.row-left {
		display: flex;
		align-items: center;
		white-space: nowrap;
	}
	.row-text,
	.price-item {
		font-size: 21rpx;
		color: $app-text-secondary;
	}
	.row-separator {
		font-size: 20rpx;
		color: $app-text-tertiary;
		margin: 0 6rpx;
	}
	.row-right {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		white-space: nowrap;
		.meta-item {
			font-size: 21rpx;
			color: $app-text-tertiary;
			&.highlight {
				color: $app-primary;
				font-weight: 600;
			}
			&.closed {
				color: $app-danger;
			}
		}
		.meta-divider {
			font-size: 20rpx;
			color: $app-line;
			margin: 0 6rpx;
		}
	}
}
</style>
