<template>
	<view class="address-list-skeleton">
		<view class="skeleton-card" v-for="i in 3" :key="i">
			<view class="skeleton-line address-line"></view>
			<view class="skeleton-line user-line"></view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AddressListSkeleton'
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

.address-list-skeleton {
	padding-top: 24rpx;
}

.skeleton-card {
	background: #fff;
	border-radius: $app-radius-lg;
	padding: 30rpx;
	margin: 0 24rpx 20rpx;
	box-shadow: $app-shadow-card;

	.skeleton-line {
		border-radius: 8rpx;
		@include skeleton-loading;
	}

	.address-line {
		width: 80%;
		height: 34rpx;
		margin-bottom: 24rpx;
	}

	.user-line {
		width: 45%;
		height: 26rpx;
	}
}
</style>
