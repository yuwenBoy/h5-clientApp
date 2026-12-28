<template>
	<view class="home-skeleton">
		<!-- 搜索栏骨架 -->
		<view class="skeleton-search">
			<view class="skeleton-line search-line"></view>
		</view>

		<!-- 定位栏骨架 -->
		<view class="skeleton-location">
			<view class="skeleton-circle loc-icon"></view>
			<view class="skeleton-line loc-text"></view>
		</view>

		<!-- 轮播图骨架 -->
		<view class="skeleton-banner"></view>

		<!-- 分类骨架（与真实页一致：单行横排） -->
		<view class="skeleton-category">
			<view class="category-item" v-for="i in 5" :key="i">
				<view class="skeleton-circle category-circle"></view>
				<view class="skeleton-line category-text"></view>
			</view>
		</view>

		<!-- 商家列表骨架（白色圆角卡片） -->
		<view class="skeleton-section-title">
			<view class="skeleton-line title-line"></view>
		</view>

		<view class="skeleton-store-list">
			<view class="skeleton-store-card" v-for="i in 4" :key="i">
				<view class="skeleton-rect store-img"></view>
				<view class="store-info">
					<view class="skeleton-line store-name"></view>
					<view class="skeleton-line store-meta"></view>
					<view class="skeleton-line store-meta short"></view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'HomeSkeleton'
}
</script>

<style lang="scss" scoped>
// 骨架屏动画
@mixin skeleton-loading {
	background: linear-gradient(90deg, #f0f0f0 25%, #e2e2e2 50%, #f0f0f0 75%);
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

/* 覆盖层：盖住真实页面，页面结构在下方同步渲染，消失时无布局跳变 */
.home-skeleton {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 9999;
	overflow: hidden;
	background: #f6f7f9;
}

/* 搜索栏（对应真实 padding: 20rpx 24rpx 16rpx，内部胶囊 68rpx） */
.skeleton-search {
	padding: 20rpx 24rpx 16rpx;
	background: rgba(255, 255, 255, 0.96);

	.search-line {
		height: 68rpx;
		border-radius: $app-btn-radius;
		@include skeleton-loading;
	}
}

/* 定位栏（对应真实 padding: 8rpx 28rpx 20rpx） */
.skeleton-location {
	display: flex;
	align-items: center;
	padding: 8rpx 28rpx 20rpx;
	background: #fff;

	.loc-icon {
		width: 28rpx;
		height: 28rpx;
		border-radius: 50%;
		flex-shrink: 0;
		@include skeleton-loading;
	}

	.loc-text {
		width: 220rpx;
		height: 28rpx;
		margin-left: 12rpx;
		border-radius: 6rpx;
		@include skeleton-loading;
	}
}

/* 轮播图（对应真实 296rpx、margin: 12rpx 24rpx 0、圆角） */
.skeleton-banner {
	height: 296rpx;
	margin: 12rpx 24rpx 0;
	border-radius: 24rpx;
	@include skeleton-loading;
}

/* 分类（对应真实单行横排：每项 148rpx，图标 88rpx 圆形） */
.skeleton-category {
	display: flex;
	padding: 28rpx 12rpx 4rpx;
	overflow: hidden;

	.category-item {
		flex-shrink: 0;
		width: 148rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.category-circle {
		width: 88rpx;
		height: 88rpx;
		border-radius: 50%;
		@include skeleton-loading;
	}

	.category-text {
		width: 64rpx;
		height: 24rpx;
		margin-top: 12rpx;
		border-radius: 6rpx;
		@include skeleton-loading;
	}
}

/* “附近商家”标题（对应真实 padding: 28rpx 28rpx 20rpx） */
.skeleton-section-title {
	padding: 28rpx 28rpx 20rpx;

	.title-line {
		width: 160rpx;
		height: 34rpx;
		border-radius: 8rpx;
		@include skeleton-loading;
	}
}

/* 商家卡片（对应真实：左右 24rpx，白底圆角卡片，图片 184rpx） */
.skeleton-store-list {
	padding: 0 24rpx;

	.skeleton-store-card {
		display: flex;
		background: #fff;
		border-radius: 24rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;
	}

	.store-img {
		width: 184rpx;
		height: 184rpx;
		border-radius: 20rpx;
		flex-shrink: 0;
		@include skeleton-loading;
	}

	.store-info {
		flex: 1;
		min-width: 0;
		margin-left: 20rpx;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 6rpx 0;

		.store-name {
			width: 60%;
			height: 34rpx;
			border-radius: 6rpx;
			@include skeleton-loading;
		}

		.store-meta {
			width: 45%;
			height: 26rpx;
			border-radius: 6rpx;
			@include skeleton-loading;

			&.short {
				width: 70%;
			}
		}
	}
}

.skeleton-line,
.skeleton-circle,
.skeleton-rect {
	@include skeleton-loading;
}
</style>
