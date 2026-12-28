<template>
	<view class="category-page">
		<!-- 顶部一行：箭头返回 + 分类名称 + 定位（与首页一致，可选收货地址） -->
		<view class="category-header">
			<view class="nav-bar">
				<view class="nav-left">
					<view class="nav-back" @click="goBack">
						<uni-icons type="arrowleft" size="22" color="#262830" />
					</view>
					<text class="nav-title">{{ categoryName }}</text>
				</view>
				<view class="nav-location" @click="chooseLocation">
					<image class="location-icon" src="/static/img/local-icon.png" mode="widthFix" />
					<text class="nav-location-text">{{ shortLocationTitle(currentLocation) || '选择地址' }}</text>
					<image class="arrow-icon" src="/static/img/local-select-icon.png" mode="widthFix" />
				</view>
			</view>
			<!-- 搜索 -->
			<view class="search-bar">
				<view class="search-box" @click="toSearchPage">
					<uni-icons type="search" size="18" color="#999" />
					<text class="placeholder">搜索门店</text>
				</view>
			</view>
			<!-- 分类筛选 tab + 门店卡片样式切换 -->
			<view class="category-tab-sticky">
				<scroll-view class="filter-tab-scroll" scroll-x="true" :scroll-left="tabScrollLeft"
					scroll-with-animation @scroll="onTabScroll">
					<view class="filter-tab-nav">
						<view class="filter-tab-item" :class="{ active: activeCategoryId === 0 }"
							@click="onCategoryTabClick(0, 0)">全部</view>
						<view class="filter-tab-item" v-for="(item, index) in categoryTabs" :key="item.id"
							:class="{ active: activeCategoryId === item.id }"
							@click="onCategoryTabClick(item.id, index + 1)">{{ item.name }}</view>
					</view>
				</scroll-view>
				<view class="view-toggle-btn" @click.stop="toggleStoreView">
					<view class="toggle-icon toggle-icon-grid" v-if="storeViewMode === 'detail'">
						<view class="toggle-cell"></view>
						<view class="toggle-cell"></view>
						<view class="toggle-cell"></view>
						<view class="toggle-cell"></view>
					</view>
					<view class="toggle-icon toggle-icon-list" v-else>
						<view class="toggle-line"></view>
						<view class="toggle-line"></view>
						<view class="toggle-line"></view>
					</view>
				</view>
			</view>
		</view>

		<!-- 门店列表（与首页门店卡片一致） -->
		<view class="store-section">
			<view class="store-list" v-if="storeList.length > 0">
				<store-card v-for="store in storeList" :key="store.id"
					:store="store" :products="storeProducts[store.id]" :mode="storeViewMode"
					@tap="toStoreDetail(store)" @enter-store="toStoreDetail(store, true)" />
			</view>
			<view class="list-skeleton" v-else-if="loading">
				<view class="skeleton-card" v-for="i in 3" :key="i">
					<view class="skeleton-img"></view>
					<view class="skeleton-info">
						<view class="skeleton-line w70"></view>
						<view class="skeleton-line w50"></view>
						<view class="skeleton-line w80"></view>
					</view>
				</view>
			</view>
			<view class="empty-box" v-else>
				<uni-icons type="shop" size="44" color="#c7ccd6" />
				<text class="empty-title">{{ loadError ? '加载失败' : '该分类暂无门店' }}</text>
				<text class="empty-desc">{{ loadError ? '请稍后重试' : '换个分类或收货地址试试' }}</text>
				<view class="empty-reload" @click="loadStores(1)">重新加载</view>
			</view>
			<view class="load-more-tip" v-if="storeList.length > 0 && loadingMore">加载中…</view>
			<view class="load-more-tip" v-else-if="storeList.length > 0 && !hasMore">没有更多门店了</view>
		</view>
	</view>
</template>

<script>
import StoreCard from '@/components/store-card/store-card.vue';

const MAX_STORE_DISTANCE_METERS = 30000;

function extractCityKey(text) {
	const s = String(text || '').trim();
	const m = s.match(/(?:省|自治区)([^市州盟]{2,10})[市州盟]/) || s.match(/^([^省市区县]{2,10})[市州盟]/);
	if (m) return m[1];
	return s.replace(/(特别行政区|自治区|自治州|地区|盟|市|县|区)$/, '').trim();
}

export default {
	components: { StoreCard },
	data() {
		return {
			categoryName: '分类',
			categoryTabs: [],
			activeCategoryId: 0,
			tabScrollLeft: 0,
			currentLocation: '',
			latitude: null,
			longitude: null,
			storeList: [],
			storeProducts: {},
			storeViewMode: 'detail',
			page: 1,
			hasMore: true,
			loading: true,
			loadingMore: false,
			loadError: false,
			lastStoreNavTime: 0
		};
	},
	onLoad(options) {
		let query = options || {};
		if (options && options.query) {
			try { query = JSON.parse(options.query); } catch (e) {}
		}
		const routeQuery = (this.$Route && this.$Route.query) || {};
		const rawId = query.id != null ? query.id : routeQuery.id;
		let rawName = query.name != null ? query.name : routeQuery.name;
		try { rawName = decodeURIComponent(rawName || ''); } catch (e) {}
		// 路由参数缺失时从首页缓存兜底
		if (!rawName || !rawId) {
			try {
				const cached = uni.getStorageSync('categoryNav');
				if (cached) {
					if (!rawId) this.activeCategoryId = Number(cached.id) || 0;
					if (!rawName) rawName = cached.name || '';
					uni.removeStorageSync('categoryNav');
				}
			} catch (e) {}
		}
		this.activeCategoryId = Number(rawId) || this.activeCategoryId || 0;
		this.categoryName = String(rawName || '');
		this.syncLocation(false);
		this.loadCategoryTabs();
		this.loadStores(1);
	},
	onShow() {
		this.syncLocation(true);
		if (!this.categoryTabs.length) this.loadCategoryTabs();
	},
	onReachBottom() {
		if (this.hasMore && !this.loading && !this.loadingMore) {
			this.loadStores(this.page + 1);
		}
	},
	methods: {
		goBack() {
			uni.navigateBack({
				fail: () => uni.switchTab({ url: '/pages/home/home' })
			});
		},
		syncLocation(allowRefresh) {
			try {
				const loc = uni.getStorageSync('locationInfo');
				if (!loc) return;
				const name = loc.name || '';
				const lat = loc.lat != null ? parseFloat(loc.lat) : null;
				const lng = loc.lng != null ? parseFloat(loc.lng) : null;
				const hasCoord = lat != null && lng != null && !isNaN(lat) && !isNaN(lng);
				const changed = hasCoord
					? Math.abs((this.latitude || 0) - lat) > 0.00001 || Math.abs((this.longitude || 0) - lng) > 0.00001 || name !== this.currentLocation
					: name !== this.currentLocation;
				this.latitude = hasCoord ? lat : null;
				this.longitude = hasCoord ? lng : null;
				if (name) this.currentLocation = name;
				if (changed && allowRefresh) {
					uni.removeStorageSync('homeNeedRefresh');
					this.storeProducts = {};
					this.loadStores(1);
				}
			} catch (e) {
				console.error('同步位置失败:', e);
			}
		},
		shortLocationTitle(address) {
			if (!address) return '';
			const str = String(address).trim();
			const firstPart = str.split(/\s+/)[0];
			const levelReg = /(特别行政区|自治区|自治州|省|市|盟|区|县|旗|林区)/;
			if (firstPart && firstPart !== str && !levelReg.test(firstPart)) return firstPart;
			return str.replace(/(特别行政区|自治区|自治州|地区|盟|市|县|区)$/, '').trim();
		},
		chooseLocation() {
			this.$Router.push({ path: '/pages/user/address/select' });
		},
		toSearchPage() {
			uni.navigateTo({ url: '/pages/home/search' });
		},
		loadCategoryTabs() {
			this.$request.post(this.$apis.index.categoryList, {}).then(res => {
				const arr = res && res.result;
				this.categoryTabs = Array.isArray(arr) ? arr : [];
				if (this.activeCategoryId && !this.categoryName) {
					const matched = this.categoryTabs.find(item => item.id === this.activeCategoryId);
					if (matched) this.categoryName = matched.name;
				}
			}).catch(() => {});
		},
		onTabScroll(e) {
			this.tabScrollLeft = (e.detail && e.detail.scrollLeft) || 0;
		},
		onCategoryTabClick(categoryId, index) {
			if (this.activeCategoryId === categoryId) return;
			this.activeCategoryId = categoryId;
			// 顶部标题保持进入时传入的分类名称，不随下方筛选 tab 变化
			this.scrollTabIntoView(index);
			this.storeProducts = {};
			this.loadStores(1);
		},
		scrollTabIntoView(index) {
			// 选中项居中（每项约 140rpx + 44rpx 间距）
			const target = Math.max(0, index * 92 - 100);
			this.tabScrollLeft = target;
		},
		toggleStoreView() {
			this.storeViewMode = this.storeViewMode === 'detail' ? 'simple' : 'detail';
			if (this.storeViewMode === 'detail') this.loadStoreProducts();
		},
		loadStores(pageNum) {
			if (pageNum > 1) this.loadingMore = true;
			else {
				this.loading = true;
				this.loadError = false;
				this.hasMore = true;
			}
			const cached = uni.getStorageSync('locationInfo');
			let lat = this.latitude;
			let lng = this.longitude;
			if (cached) {
				const clat = parseFloat(cached.lat);
				const clng = parseFloat(cached.lng);
				if (!isNaN(clat) && !isNaN(clng)) {
					lat = clat;
					lng = clng;
					this.latitude = clat;
					this.longitude = clng;
				} else {
					lat = null;
					lng = null;
				}
			}
			const hasCoord = lat != null && lng != null && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng));
			const cityName = (cached && (cached.city || cached.name)) || uni.getStorageSync('currentCity') || '';
			const cityKey = extractCityKey(cityName);
			const params = { page: pageNum, size: 100 };
			if (hasCoord) {
				params.lat = parseFloat(lat);
				params.lng = parseFloat(lng);
			}
			if (cityKey) params.city = cityKey;
			if (this.activeCategoryId) params.categoryId = this.activeCategoryId;

			this.$request.post(this.$apis.index.storeList, params).then(res => {
				const arr = (res && res.result && res.result.content) || [];
				const visible = arr.filter(store => {
					if (hasCoord && store.distance != null && Number(store.distance) > MAX_STORE_DISTANCE_METERS) return false;
					if (!hasCoord && cityKey && store.detail_address && !String(store.detail_address).includes(cityKey)) return false;
					return true;
				});
				visible.forEach(store => {
					if (store.distanceText) store.distanceText = store.distanceText.replace('公里', 'km');
				});
				visible.sort((a, b) => (Number(a.distance) || 0) - (Number(b.distance) || 0));
				this.storeList = pageNum === 1 ? visible : this.storeList.concat(visible);
				this.hasMore = arr.length >= (params.size || 100);
				this.page = pageNum;
				this.loading = false;
				this.loadingMore = false;
				if (this.storeList.length <= 30) this.loadStoreProducts();
			}).catch(() => {
				this.loading = false;
				this.loadingMore = false;
				if (pageNum === 1) this.loadError = true;
			});
		},
		loadStoreProducts() {
			const pending = this.storeList.filter(store => !this.storeProducts[store.id]);
			pending.slice(0, 6).forEach(store => {
				this.$request.post(this.$apis.index.storeDetail, { storeId: store.id }).then(res => {
					const categories = (res && res.result && res.result.categories) || [];
					const goods = [];
					categories.forEach(group => {
						(group.goods || []).forEach(g => {
							if (goods.length < 16) goods.push(g);
						});
					});
					this.$set(this.storeProducts, store.id, goods);
				}).catch(() => {
					this.$set(this.storeProducts, store.id, []);
				});
			});
		},
		toStoreDetail(store, force) {
			const now = Date.now();
			if (!force && now - this.lastStoreNavTime < 500) return;
			this.lastStoreNavTime = now;
			this.$Router.push({ path: '/pages/home/storeDetail', query: { id: store.id } });
		}
	}
};
</script>

<style lang="scss" scoped>
.category-page {
	min-height: 100vh;
	background: $app-bg;
}
.category-header {
	position: sticky;
	top: 0;
	z-index: 100;
	background: #fff;
}
.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: calc(var(--status-bar-height) + 16rpx) 24rpx 16rpx;
	.nav-left {
		display: flex;
		align-items: center;
		min-width: 0;
		flex: 1;
	}
	.nav-back {
		width: 52rpx;
		height: 52rpx;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.nav-title {
		min-width: 0;
		font-size: $app-font-size-title;
		font-weight: 700;
		color: $app-text;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.nav-location {
		flex-shrink: 0;
		max-width: 44%;
		display: flex;
		align-items: center;
		margin-left: 12rpx;
		padding: 8rpx 16rpx;
		border-radius: 999rpx;
		background: $app-bg;
		.location-icon {
			width: 24rpx;
			height: 24rpx;
			flex-shrink: 0;
		}
		.nav-location-text {
			min-width: 0;
			margin: 0 6rpx;
			font-size: 24rpx;
			color: $app-text-secondary;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}
		.arrow-icon {
			width: 20rpx;
			height: 20rpx;
			flex-shrink: 0;
		}
	}
}
.search-bar {
	padding: 0 24rpx 16rpx;
	.search-box {
		display: flex;
		align-items: center;
		height: 68rpx;
		padding: 0 28rpx;
		border-radius: 999rpx;
		background: $app-bg;
		.placeholder {
			margin-left: 12rpx;
			font-size: 26rpx;
			color: $app-text-tertiary;
		}
	}
}
.category-tab-sticky {
	display: flex;
	align-items: center;
	height: 88rpx;
	background: #fff;
	border-bottom: 1rpx solid $app-line;
	.filter-tab-scroll {
		flex: 1;
		min-width: 0;
		width: 100%;
		height: 88rpx;
		white-space: nowrap;
	}
	.filter-tab-nav {
		display: flex;
		align-items: center;
		height: 88rpx;
		padding: 0 24rpx;
		.filter-tab-item {
			position: relative;
			flex-shrink: 0;
			margin-right: 44rpx;
			font-size: 28rpx;
			color: $app-text-secondary;
			line-height: 88rpx;
			&.active {
				color: $app-primary;
				font-weight: 700;
				&::after {
					content: '';
					position: absolute;
					left: 50%;
					bottom: 0;
					transform: translateX(-50%);
					width: 40rpx;
					height: 6rpx;
					border-radius: 3rpx;
					background: $app-primary;
				}
			}
		}
	}
}
.view-toggle-btn {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 72rpx;
	height: 88rpx;
	margin-left: 8rpx;
	border-left: 1rpx solid $app-line;
	background: #fff;
	&:active {
		opacity: 0.6;
	}
	.toggle-icon {
		display: flex;
	}
	.toggle-icon-grid {
		flex-wrap: wrap;
		align-content: space-between;
		justify-content: space-between;
		width: 30rpx;
		height: 30rpx;
		.toggle-cell {
			width: 13rpx;
			height: 13rpx;
			border-radius: 3rpx;
			background: $app-text;
		}
	}
	.toggle-icon-list {
		flex-direction: column;
		justify-content: space-between;
		width: 30rpx;
		height: 26rpx;
		.toggle-line {
			width: 30rpx;
			height: 5rpx;
			border-radius: 3rpx;
			background: $app-text;
		}
	}
}
.store-section {
	padding: 12rpx 0 24rpx;
}
.store-list {
	padding: 0 0 0;
}
.list-skeleton {
	padding: 16rpx 24rpx;
	.skeleton-card {
		display: flex;
		padding: 24rpx;
		margin-bottom: 16rpx;
		background: #fff;
		.skeleton-img {
			width: 184rpx;
			height: 184rpx;
			border-radius: 12rpx;
			background: linear-gradient(90deg, #f0f0f0 25%, #e2e2e2 50%, #f0f0f0 75%);
			background-size: 200% 100%;
			animation: skeleton-loading 1.5s ease-in-out infinite;
		}
		.skeleton-info {
			flex: 1;
			margin-left: 20rpx;
			.skeleton-line {
				height: 28rpx;
				margin-bottom: 20rpx;
				border-radius: 8rpx;
				background: linear-gradient(90deg, #f0f0f0 25%, #e2e2e2 50%, #f0f0f0 75%);
				background-size: 200% 100%;
				animation: skeleton-loading 1.5s ease-in-out infinite;
				&.w70 { width: 70%; }
				&.w50 { width: 50%; }
				&.w80 { width: 80%; }
			}
		}
	}
}
@keyframes skeleton-loading {
	0% { background-position: 200% 0; }
	100% { background-position: -200% 0; }
}
.empty-box {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 90rpx 40rpx 110rpx;
	.empty-title {
		margin-top: 28rpx;
		font-size: 30rpx;
		font-weight: 600;
		color: $app-text-secondary;
	}
	.empty-desc {
		margin-top: 10rpx;
		font-size: 24rpx;
		color: $app-text-tertiary;
	}
	.empty-reload {
		margin-top: 32rpx;
		padding: 16rpx 48rpx;
		border-radius: $app-radius-sm;
		background: $app-primary-soft;
		font-size: 26rpx;
		font-weight: 600;
		color: $app-primary;
	}
}
.load-more-tip {
	text-align: center;
	padding: 24rpx 0;
	font-size: 22rpx;
	color: $app-text-tertiary;
}
</style>
