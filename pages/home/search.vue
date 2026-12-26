<template>
	<view class="search-page">
		<!-- 顶部搜索栏 -->
		<view class="search-header">
			<view class="back-btn" @click="goBack">
				<uni-icons type="arrowleft" size="22" color="#333" />
			</view>
			<view class="search-input-wrap">
				<uni-icons type="search" size="18" color="#999" />
				<input class="search-input" v-model="keyword" type="text" confirm-type="search"
					placeholder="搜索门店名称" :focus="true" @confirm="doSearch" @input="onInput" />
				<uni-icons v-if="keyword" type="clear" size="16" color="#bbb" @click="clearKeyword" />
			</view>
			<view class="search-btn" @click="doSearch">搜索</view>
		</view>

		<!-- 历史搜索 -->
		<view class="history-section" v-if="!searched && history.length">
			<view class="section-head">
				<text class="section-title">搜索历史</text>
				<text class="clear-history" @click="clearHistory">清空</text>
			</view>
			<view class="history-list">
				<view class="history-tag" v-for="item in history" :key="item" @click="searchByKeyword(item)">
					{{ item }}
				</view>
			</view>
		</view>

		<!-- 未搜索提示 -->
		<view class="tips-section" v-if="!searched && !history.length">
			<uni-icons type="search" size="48" color="#d0d5dd" />
			<text class="tips-text">输入门店名称，快速找到想吃的店</text>
		</view>

		<!-- 搜索结果 -->
		<view class="result-section" v-if="searched">
			<view class="result-count" v-if="!loading && !errorMsg">
				共找到 {{ storeList.length }} 家门店
			</view>

			<view class="loading-box" v-if="loading">
				<uni-icons type="refresh" size="24" color="#ff6b35" />
				<text>搜索中...</text>
			</view>

			<view class="error-box" v-else-if="errorMsg">
				<text class="error-text">{{ errorMsg }}</text>
				<view class="retry-btn" @click="doSearch">重新搜索</view>
			</view>

			<view class="empty-box" v-else-if="storeList.length === 0">
				<uni-icons type="shop" size="44" color="#c7ccd6" />
				<text class="empty-title">没有找到相关门店</text>
				<text class="empty-desc">换个关键词试试</text>
			</view>

			<view class="store-list" v-else>
				<view class="store-card" v-for="store in storeList" :key="store.id" @click="toStoreDetail(store)">
					<image class="store-image"
						:src="(!store._avatarError && store.avatarImg) ? $utils.processImageUrl(store.avatarImg) : '/static/logo.png'"
						mode="aspectFill" :lazy-load="true" @error="$set(store, '_avatarError', true)" />
					<view class="store-info">
						<view class="store-name-row">
							<text class="store-name">{{ store.storeName }}</text>
							<text class="store-status" v-if="store.business_status === '营业中'">营业中</text>
							<text class="store-status closed" v-else-if="store.business_status === '已打烊'">已打烊</text>
						</view>
						<view class="store-meta-row">
							<text class="meta-text">起送¥{{ store.min_order_amount || 0 }}</text>
							<text class="dot">·</text>
							<text class="meta-text">配送¥{{ store.delivery_fee || 0 }}</text>
						</view>
						<view class="store-meta-row">
							<text class="meta-text">{{ store.distanceText || '未知距离' }}</text>
							<text class="dot">·</text>
							<text class="meta-text">{{ store.delivery_time || 30 }}分钟</text>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	const HISTORY_KEY = 'storeSearchHistory';

	export default {
		data() {
			return {
				keyword: '',
				history: [],
				storeList: [],
				loading: false,
				searched: false,
				errorMsg: '',
				_reqSeq: 0
			};
		},
		onLoad(options) {
			try {
				this.history = uni.getStorageSync(HISTORY_KEY) || [];
			} catch (e) {
				this.history = [];
			}
			if (options && options.keyword) {
				this.keyword = options.keyword;
				this.doSearch();
			}
		},
		methods: {
			onInput() {
				if (this.errorMsg) this.errorMsg = '';
			},
			clearKeyword() {
				this.keyword = '';
				this.searched = false;
				this.storeList = [];
			},
			goBack() {
				uni.navigateBack({
					delta: 1,
					fail: () => uni.switchTab({ url: '/pages/home/home' })
				});
			},
			clearHistory() {
				this.history = [];
				try {
					uni.removeStorageSync(HISTORY_KEY);
				} catch (e) {}
			},
			saveHistory(keyword) {
				this.history = [keyword, ...this.history.filter(k => k !== keyword)].slice(0, 8);
				try {
					uni.setStorageSync(HISTORY_KEY, this.history);
				} catch (e) {}
			},
			searchByKeyword(keyword) {
				this.keyword = keyword;
				this.doSearch();
			},
			async doSearch() {
				const keyword = String(this.keyword || '').trim();
				if (!keyword) {
					uni.showToast({ title: '请输入门店名称', icon: 'none' });
					return;
				}
				this.keyword = keyword;
				this.saveHistory(keyword);
				this.searched = true;
				this.loading = true;
				this.errorMsg = '';
				this.storeList = [];

				const reqSeq = ++this._reqSeq;
				const params = { page: 1, size: 50, name: keyword };
				// 带上当前定位，便于返回距离并按距离排序
				try {
					const loc = uni.getStorageSync('locationInfo') || {};
					if (loc.lat && loc.lng) {
						params.lat = Number(loc.lat);
						params.lng = Number(loc.lng);
					}
				} catch (e) {}

				try {
					const res = await this.$request.post(this.$apis.index.storeList, params);
					if (reqSeq !== this._reqSeq) return;
					const arr = (res && res.result && res.result.content) || [];
					arr.forEach(store => {
						if (store.distanceText) {
							store.distanceText = store.distanceText.replace('公里', 'km');
						}
					});
					this.storeList = arr.sort((a, b) => (Number(a.distance) || 0) - (Number(b.distance) || 0));
				} catch (e) {
					if (reqSeq !== this._reqSeq) return;
					this.errorMsg = '搜索失败，请检查网络后重试';
				} finally {
					if (reqSeq === this._reqSeq) this.loading = false;
				}
			},
			toStoreDetail(store) {
				uni.navigateTo({ url: '/pages/home/storeDetail?id=' + store.id });
			}
		}
	};
</script>

<style lang="scss" scoped>
	.search-page {
		min-height: 100vh;
		background: #f7f8fa;
	}

	.search-header {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 20rpx 24rpx;
		background: #fff;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
	}

	.back-btn {
		width: 48rpx;
		height: 48rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.search-input-wrap {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 12rpx;
		height: 72rpx;
		padding: 0 20rpx;
		border-radius: 36rpx;
		background: #f4f5f7;
	}

	.search-input {
		flex: 1;
		font-size: 28rpx;
		color: #333;
	}

	.search-btn {
		font-size: 28rpx;
		color: #ff6b35;
		font-weight: 500;
		padding: 0 8rpx;
		flex-shrink: 0;
	}

	.history-section {
		margin: 24rpx;
		padding: 28rpx;
		background: #fff;
		border-radius: 20rpx;
	}

	.section-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 24rpx;
	}

	.section-title {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
	}

	.clear-history {
		font-size: 24rpx;
		color: #999;
	}

	.history-list {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
	}

	.history-tag {
		padding: 12rpx 24rpx;
		border-radius: 28rpx;
		background: #f4f5f7;
		font-size: 26rpx;
		color: #555;
	}

	.tips-section {
		padding: 160rpx 40rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24rpx;
	}

	.tips-text {
		font-size: 26rpx;
		color: #999;
	}

	.result-section {
		padding: 24rpx;
	}

	.result-count {
		font-size: 24rpx;
		color: #999;
		margin-bottom: 20rpx;
	}

	.loading-box,
	.error-box,
	.empty-box {
		padding: 100rpx 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 20rpx;
		font-size: 26rpx;
		color: #999;
	}

	.error-text {
		color: #e74c3c;
	}

	.retry-btn {
		padding: 14rpx 40rpx;
		border-radius: 30rpx;
		background: #ff6b35;
		color: #fff;
		font-size: 26rpx;
	}

	.empty-title {
		font-size: 30rpx;
		color: #555;
	}

	.store-card {
		display: flex;
		gap: 20rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;
		background: #fff;
		border-radius: 20rpx;
	}

	.store-image {
		width: 140rpx;
		height: 140rpx;
		border-radius: 16rpx;
		flex-shrink: 0;
		background: #f4f5f7;
	}

	.store-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}

	.store-name-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.store-name {
		font-size: 30rpx;
		font-weight: 600;
		color: #222;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.store-status {
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 8rpx;
		color: #19b465;
		background: #e8f9f0;
		flex-shrink: 0;
	}

	.store-status.closed {
		color: #999;
		background: #f2f3f5;
	}

	.store-meta-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
		font-size: 24rpx;
		color: #888;
	}

	.dot {
		color: #ccc;
	}
</style>
