<template>
	<view class="order-list-skeleton">
		<view class="skeleton-card" v-for="i in 3" :key="i">
			<view class="skeleton-header">
				<view class="skeleton-line order-no"></view>
				<view class="skeleton-line order-status"></view>
			</view>
			<view class="skeleton-store">
				<view class="skeleton-rect store-logo"></view>
				<view class="skeleton-line store-name"></view>
			</view>
			<view class="skeleton-goods">
				<view class="skeleton-rect goods-img"></view>
				<view class="goods-meta">
					<view class="skeleton-line goods-name"></view>
					<view class="skeleton-line goods-spec"></view>
				</view>
			</view>
			<view class="skeleton-footer">
				<view class="skeleton-line total-line"></view>
				<view class="skeleton-rect action-btn"></view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'OrderListSkeleton'
}
</script>

<style lang="scss" scoped>
@mixin skeleton-loading {
	background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
	background-size: 200% 100%;
	animation: skeleton-loading 1.5s ease-in-out infinite;
}

@keyframes skeleton-loading {
	0% {
		background-position: 200% 0;
	}
	100% {
		background-position: -200% 0;
	}
}

.order-list-skeleton {
	padding-top: 20rpx;
}

.skeleton-card {
	background: #fff;
	border-radius: $app-radius-lg;
	padding: 30rpx;
	margin: 0 24rpx 20rpx;
	box-shadow: $app-shadow-card;

	.skeleton-line,
	.skeleton-rect {
		border-radius: 8rpx;
		@include skeleton-loading;
	}
}

.skeleton-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 24rpx;

	.order-no {
		width: 50%;
		height: 26rpx;
	}

	.order-status {
		width: 100rpx;
		height: 26rpx;
	}
}

.skeleton-store {
	display: flex;
	align-items: center;
	margin-bottom: 24rpx;

	.store-logo {
		width: 48rpx;
		height: 48rpx;
		margin-right: 16rpx;
		border-radius: 8rpx;
	}

	.store-name {
		width: 40%;
		height: 28rpx;
	}
}

.skeleton-goods {
	display: flex;
	align-items: center;
	padding: 20rpx 0;
	border-top: 1rpx dashed $app-line;
	border-bottom: 1rpx dashed $app-line;
	margin-bottom: 24rpx;

	.goods-img {
		width: 80rpx;
		height: 80rpx;
		margin-right: 20rpx;
		flex-shrink: 0;
	}

	.goods-meta {
		flex: 1;

		.goods-name {
			width: 70%;
			height: 28rpx;
			margin-bottom: 16rpx;
		}

		.goods-spec {
			width: 35%;
			height: 22rpx;
		}
	}
}

.skeleton-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;

	.total-line {
		width: 40%;
		height: 28rpx;
	}

	.action-btn {
		width: 140rpx;
		height: 60rpx;
		border-radius: $app-btn-radius;
	}
}
</style>
