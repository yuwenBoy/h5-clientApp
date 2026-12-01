<template>
 	<view class="home-page">
 		<home-skeleton v-if="pageLoading || isLocating" />
 		<template v-else>
 			<view class="search-bar-sticky">
 				<view class="search-box" @click="toSearchPage">
 					<uni-icons type="search" size="18" color="#999" />
 					<text class="placeholder">搜索商品</text>
 				</view>
 			</view>
 			<mescroll-uni ref="mescrollRef" @init="mescrollInit" @down="downCallback" @up="upCallback" :top="'auto'"
 				:height="'auto'" :fixed="false" :auto="false">
 				<view class="scroll-content">
 					<view class="location-bar" :class="{ 'locating': isLocating }" @click="chooseLocation">
						<image class="location-icon" src="/static/img/local-icon.png" mode="widthFix" />
						<view class="location-content">
							<text class="location-text">{{ trimToMainLocation(currentLocation) || '定位中…' }}</text>
							<view class="location-arrow">
								<view class="refresh-btn" v-if="isLocating">
									<view class="refresh-spinner"></view>
								</view>
								<image v-else class="arrow-icon" src="/static/img/local-select-icon.png" mode="widthFix" />
							</view>
						</view>
					</view>

 					<swiper class="banner-swiper" :indicator-dots="true" :autoplay="true" :interval="3000">
 						<swiper-item v-for="(item, index) in bannerList" :key="index">
 							<image class="banner-img" :src="item.image" mode="aspectFill" />
 						</swiper-item>
 					</swiper>

 					<scroll-view class="category-scroll" scroll-x="true" scroll-with-animation>
 						<view class="category-nav">
 							<view class="category-item" v-for="(item, index) in categoryList" :key="index" @click="categoryClick(item)">
								<image class="category-icon" :src="item.icon" mode="aspectFill" />
								<text class="category-name">{{ item.name }}</text>
							</view>
						</view>
					</scroll-view>
 			
 					<view class="store-section">
						<view class="section-header">
							<view class="section-title-bar"></view>
							<text class="section-title">附近商家</text>
							<view class="section-title-bar"></view>
						</view>
						<view class="store-list-wrapper">
							<view class="store-list" v-if="storeList.length > 0">
								<view class="store-card" v-for="(store, index) in storeList" :key="store.id" @click="toStoreDetail(store)">
									<!-- 左侧图片 -->
									<view class="store-card-image-wrap">
										<image class="store-image"
											:src="(store.avatarImg ? $utils.processImageUrl(store.avatarImg) : $utils.processImageUrl('http://image.jxxqz.com:3001/fc57d5031095495fae039977ec738d01.jpeg'))"
											mode="aspectFill" />
									</view>
									<!-- 右侧信息 -->
									<view class="store-card-info">
										<!-- 第一行：商家名称 + 状态 -->
										<view class="store-row-1">
											<text class="store-name">{{ store.storeName }}</text>
											<text class="store-status status-open" v-if="store.business_status==='营业中'">营业中</text>
											<text class="store-status status-closed" v-else-if="store.business_status==='已打烊'">已打烊</text>
											<text class="store-status status-rest" v-else>{{ store.business_status }}</text>
										</view>
										<!-- 第二行：月售 + 评分 -->
										<view class="store-row-2">
											<text class="row-text">月售{{ store.monthly_sales || 0 }}</text>
											<text class="rating-star">★</text>
											<text class="rating-num">{{ store.rating || 5.0 }}</text>
										</view>
										<!-- 第三行：起送 · 配送（左） | 距离 · 送达时间（右） -->
										<view class="store-row-3">
											<view class="row-left">
												<text class="price-item">起送¥{{ store.min_order_amount || 20 }}</text>
												<text class="price-divider">·</text>
												<text class="price-item">配送约¥{{ store.delivery_fee || 0 }}</text>
											</view>
											<view class="row-right">
												<text class="meta-item">{{ store.distanceText || '未知' }}</text>
												<text class="meta-divider">·</text>
												<text class="meta-item highlight">{{ store.delivery_time || 30}}分钟</text>
											</view>
										</view>
									</view>
								</view>
							</view>
							<view class="empty-box" v-if="storeList.length === 0 && isLoaded">
								<image class="empty-icon" src="/static/images/empty.png" />
								<text class="empty-text">暂无优质商家</text>
							</view>
						</view>
					</view>
 				</view>
 			</mescroll-uni>
 		</template>
 	</view>
 </template>
 
 <script>
 import MescrollMixin from "@/components/mescroll-uni/mescroll-mixins.js";
 import HomeSkeleton from "@/components/skeleton-screen/home-skeleton.vue";
 // 默认兜底坐标（北京天安门）
const DEFAULT_LAT = 39.9042;
const DEFAULT_LNG = 116.4074;
 
 export default {
 	mixins: [MescrollMixin],
 	components: { HomeSkeleton },
 	data() {
		return {
			pageLoading: true,
			currentLocation: "点击定位/手动选位置",
			latitude: null,
			longitude: null,
			bannerList: [
				{ image: "https://picsum.photos/750/300?random=1" },
				{ image: "https://picsum.photos/750/300?random=2" }
			],
			categoryList: [
				{ id: 1, name: "美食", icon: "https://picsum.photos/120/120?random=1" },
				{ id: 2, name: "超市", icon: "https://picsum.photos/120/120?random=2" },
				{ id: 3, name: "鲜花", icon: "https://picsum.photos/120/120?random=3" },
				{ id: 4, name: "药品", icon: "https://picsum.photos/120/120?random=4" },
				{ id: 5, name: "跑腿", icon: "https://picsum.photos/120/120?random=5" },
				{ id: 6, name: "水果", icon: "https://picsum.photos/120/120?random=6" },
				{ id: 7, name: "奶茶", icon: "https://picsum.photos/120/120?random=7" },
				{ id: 8, name: "更多", icon: "https://picsum.photos/120/120?random=8" }
			],
			storeList: [],
			isLoaded: false,
			isLocating: false,
			isLocationReady: false, // 标记定位是否完成
			canHideSkeleton: false, // 是否可以隐藏骨架屏
			waitForSkeletonThenComplete: false, // 是否等待骨架屏时间后完成定位
			firstLocationSet: false, // 标记是否是首次设置位置
			pendingStoreRefresh: false
		};
	},
 	onLoad() {
		// 关闭骨架屏兜底
		setTimeout(() => {
			if (this.pageLoading) this.pageLoading = false;
		}, 5000);
		
		// 开始定位流程
		this.startLocationProcess();
	},
 	onShow() {
 		if (this.storeList.length > 0 && !this.isLocating) this.pageLoading = false;
 		// 从地址选择页返回时同步位置并刷新附近商家
 		this.syncLocationFromStorage();
 	},
 	methods: {
			// 用户手动选过地址后，不再用 GPS 覆盖
			isUserSelectedLocation() {
				const loc = uni.getStorageSync('locationInfo');
				return !!(loc && loc.source === 'user' && loc.lat != null && loc.lng != null);
			},

			applyCachedUserLocation() {
				const cached = uni.getStorageSync('locationInfo');
				if (!cached || cached.lat == null || cached.lng == null) return false;
				const lat = parseFloat(cached.lat);
				const lng = parseFloat(cached.lng);
				if (isNaN(lat) || isNaN(lng)) return false;
				this.latitude = lat;
				this.longitude = lng;
				this.currentLocation = cached.name || this.currentLocation;
				this.firstLocationSet = true;
				return true;
			},

			// 开始定位流程
			startLocationProcess() {
				// 已有用户选择的收货地址：直接用，不重新 GPS（避免把门店距离刷回旧位置）
				if (this.isUserSelectedLocation() && this.applyCachedUserLocation()) {
					this.isLocating = false;
					this.isLocationReady = true;
					this.canHideSkeleton = true;
					this.$nextTick(() => {
						if (this.mescroll) this.mescroll.resetUpScroll();
					});
					return;
				}

				this.currentLocation = "正在获取定位…";
				this.isLocating = true;
				this.isLocationReady = false;
				
				this.skeletonTimeout = setTimeout(() => {
					this.canHideSkeleton = true;
					if (this.waitForSkeletonThenComplete) {
						this.waitForSkeletonThenComplete = false;
						this.locationProcessComplete();
					}
				}, 1000);
				
				this.locationTimeout = setTimeout(() => {
					console.log('定位超时，使用兜底位置');
					this.locationProcessComplete();
				}, 8000);
				
				this.getGpsLocation();
			},
			
			// 定位完成回调（所有定位方式都失败后调用）
			locationProcessComplete() {
				// 清除定位超时定时器
				if (this.locationTimeout) {
					clearTimeout(this.locationTimeout);
					this.locationTimeout = null;
				}
				
				// 如果骨架屏最小显示时间还没到，等待
				if (!this.canHideSkeleton) {
					this.waitForSkeletonThenComplete = true;
					return;
				}
				
				this.isLocating = false;
				this.isLocationReady = true;
				
				// 如果还没有位置，使用缓存或默认地址
				if (!this.latitude || !this.longitude) {
					this.fallbackToCachedLocation();
				}
				
				// 触发门店列表加载
				if (this.mescroll) {
					this.mescroll.resetUpScroll();
				} else {
					this.$nextTick(() => {
						if (this.mescroll) {
							this.mescroll.resetUpScroll();
						}
					});
				}
			},
			
			// 使用缓存位置或默认地址作为兜底
			fallbackToCachedLocation() {
				// 先检查缓存位置
				const cached = uni.getStorageSync('locationInfo');
				if (cached && cached.lat && cached.lng) {
					this.setLocationSilent(cached.lat, cached.lng, cached.name);
					return;
				}
				
				// 再检查默认收货地址
				try {
					const addressList = uni.getStorageSync('addressList') || [];
					const defaultAddress = addressList.find(item => item.isDefault);
					if (defaultAddress && defaultAddress.latitude && defaultAddress.longitude) {
						this.setLocationSilent(
							parseFloat(defaultAddress.latitude),
							parseFloat(defaultAddress.longitude),
							defaultAddress.detailAddress || defaultAddress.address
						);
						return;
					}
				} catch (error) {
					console.error('获取默认地址失败:', error);
				}
				
				// 使用默认坐标
				this.setLocationSilent(DEFAULT_LAT, DEFAULT_LNG, '北京市');
			},
			
			// 静默设置位置（不触发门店刷新）；用户已选手动地址时不覆盖
			setLocationSilent(lat, lng, name) {
				if (this.isUserSelectedLocation()) return;
				this.latitude = lat;
				this.longitude = lng;
				this.currentLocation = name;
				uni.setStorageSync('locationInfo', { name, lat, lng, source: 'gps' });
				uni.setStorageSync('lastLocation', { lat, lng, name });
			},
			
			// 检查默认收货地址，优先使用
			checkDefaultAddress() {
				try {
					const addressList = uni.getStorageSync('addressList') || [];
					// 查找默认地址
					const defaultAddress = addressList.find(item => item.isDefault);
					if (defaultAddress && defaultAddress.latitude && defaultAddress.longitude) {
						// 如果有默认地址，优先使用默认地址的位置
						this.setLocation(
							parseFloat(defaultAddress.latitude),
							parseFloat(defaultAddress.longitude),
							defaultAddress.detailAddress || defaultAddress.address
						);
					}
				} catch (error) {
					console.error('获取默认地址失败:', error);
				}
			},
			
			// 一键获取GPS定位
		getGpsLocation() {
			this.currentLocation = "正在获取定位…";
			this.isLocating = true;
			// 检查是否是安全环境（HTTPS或localhost）
			if (!this.isSecureOrigin()) {
				this.handleNonSecureOrigin();
				return;
			}
			
			// 尝试多种定位方式，按顺序尝试
			this.tryUniLocation();
		},
		
		// 检查是否是安全源
		isSecureOrigin() {
			const hostname = window.location.hostname;
			const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
			const isHttps = window.location.protocol === 'https:';
			const isLocalIp = /^192\.168\./.test(hostname) || /^10\./.test(hostname);
			return isLocalhost || isHttps || isLocalIp;
		},
		
		// 处理非安全环境的定位
		handleNonSecureOrigin() {
			// 继续定位流程，不立即结束
			// 先检查是否有缓存位置
			const cached = uni.getStorageSync('locationInfo');
			if (cached) {
				this.setLocationSilent(cached.lat, cached.lng, cached.name);
				this.locationProcessComplete();
				return;
			}
			
			// 检查是否有默认收货地址
			try {
				const addressList = uni.getStorageSync('addressList') || [];
				const defaultAddress = addressList.find(item => item.isDefault);
				if (defaultAddress && defaultAddress.latitude && defaultAddress.longitude) {
					this.setLocationSilent(
						parseFloat(defaultAddress.latitude),
						parseFloat(defaultAddress.longitude),
						defaultAddress.detailAddress || defaultAddress.address
					);
					this.locationProcessComplete();
					return;
				}
			} catch (error) {
				console.error('获取默认地址失败:', error);
			}
			
			// 如果都没有，使用IP定位
			this.tryIpLocation();
		},
		
		// 尝试IP定位（调用后端接口）
		tryIpLocation(lat, lng) {
			if (this.isUserSelectedLocation()) {
				this.locationProcessComplete();
				return;
			}
			const data = {};
			if (lat && lng) {
				data.lat = lat;
				data.lng = lng;
			}
			this.$request.post(this.$apis.common.ipLocation, data).then(res => {
				// 后端返回结构: { success, result: { success, province, city, district, adcode, rectangle, latitude, longitude, street, neighborhood, building, address, formatted_address }, code, message }
				if (res.success && res.result && res.result.success) {
					const data = res.result;
					// 使用后端返回的精确坐标（如果有）
					const lat = data.latitude || DEFAULT_LAT;
					const lng = data.longitude || DEFAULT_LNG;
					// 仅显示省/市/区主定位，丢弃街道门牌等详细副信息
					const parts = [];
					if (data.province) parts.push(data.province);
					if (data.city) parts.push(data.city);
					if (data.district) parts.push(data.district);
					const address = parts.join('') || data.district || data.city || data.province || '定位成功';
					this.setLocationSilent(lat, lng, address);
				}
				// 无论成功与否，都结束定位流程
				this.locationProcessComplete();
			}).catch(err => {
				console.error('IP定位失败:', err);
				// 定位失败，结束定位流程（会使用兜底位置）
				this.locationProcessComplete();
			});
		},
		
		
		// 尝试uni-app官方定位API
		tryUniLocation() {
			if (this.isUserSelectedLocation()) {
				this.locationProcessComplete();
				return;
			}
			uni.getLocation({
				type: 'gcj02',
				timeout: 10000,
				success: (res) => {
					const lat = res.latitude;
					const lng = res.longitude;
					alert('获取定位成功')
					alert(JSON.stringify(res))
					this.getAddressByLocation(lat, lng);
				},
				fail: (err) => {
					console.error("uni.getLocation失败:", err);
					// 尝试IP定位
					this.tryIpLocation(39.920279,116.612075);
				}
			});
		},
		
		// 通过坐标获取地址名称（逆地理编码）
		getAddressByLocation(lat, lng) {
			if (this.isUserSelectedLocation()) {
				this.locationProcessComplete();
				return;
			}
			this.tryReverseGeocode(lat, lng, 0);
		},
		
		// 尝试逆地理编码（支持多个服务）
		tryReverseGeocode(lat, lng, attempt) {
			const services = [
				{
					url: `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
					parser: (data) => this.parseOsmAddress(data)
				},
				{
					url: `https://geocode.maps.co/reverse?lat=${lat}&lon=${lng}`,
					parser: (data) => this.parseOsmAddress(data)
				}
			];
			
			if (attempt >= services.length) {
				// 所有服务都失败了，调用后端接口使用高德地图逆地理编码
				this.tryIpLocation(lat, lng);
				return;
			}
			
			const service = services[attempt];
			
			uni.request({
				url: service.url,
				method: 'GET',
				timeout: 5000,
				success: (res) => {
					if (res.data && res.data.display_name) {
						const address = service.parser(res.data);
						this.setLocationSilent(lat, lng, address);
						this.locationProcessComplete();
					} else {
						this.tryReverseGeocode(lat, lng, attempt + 1);
					}
				},
				fail: () => {
					this.tryReverseGeocode(lat, lng, attempt + 1);
				}
			});
		},
		
		// 解析OSM地址信息（仅返回省/市/区主定位，丢弃街道门牌等副信息）
		parseOsmAddress(data) {
			const addr = data.address || {};
			const parts = [];
			if (addr.state) parts.push(addr.state);       // 省
			if (addr.city) parts.push(addr.city);         // 市
			if (addr.town) parts.push(addr.town);         // 县/城镇（兜底，避免只有省市）
			if (addr.village) !parts.length && parts.push(addr.village); // 兜底
			// 至少要有 省+市 或 市+区县 的级别，不足时补 suburb（但不拼街道）
			if (parts.length <= 1 && addr.suburb) parts.push(addr.suburb);
			return parts.join(' ').trim() || '定位成功';
		},
		// 把长地址（街道/门牌/小区等）裁剪为「省/市/区」主定位级别。
		// 规则：
		// 1) 仅为 POI 名（不含省市区级别词）→ 原样返回，如「未来时大厦」「万达广场」
		// 2) 包含省/市/区/县等行政级别词 → 截取到最后一个级别词结尾
		// 3) 级别词之后带了街道/门牌/小区/大厦等副信息 → 仅保留到级别词
		trimToMainLocation(address) {
			if (!address) return address;
			const str = String(address).trim();
			// 行政级别词（必须完整匹配，避免把"未来时大厦"中的"厦"等单字当级别词）
			const levelReg = /(特别行政区|自治区|自治州|省|市|盟|区|县|旗|林区)/g;
			const levelMatches = [];
			let m;
			while ((m = levelReg.exec(str)) !== null) {
				levelMatches.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
			}
			// 没有任何级别词 → 视为纯 POI 名，完整显示
			if (levelMatches.length === 0) return str;
			// 以"级别词"结尾且没有街道门牌副信息（简单判据：最后一个级别词之后没有明显的路/街/号/小区/大厦/广场 等）
			const lastEnd = levelMatches[levelMatches.length - 1].end;
			const rest = str.slice(lastEnd);
			const subAfterLevelReg = /(路|街|道|巷|弄|号|院|小区|花园|里|村|派出所|广场|公寓|家园|府|苑|亭|庭|园|馆|店|厂|公司|学校|医院|政府|大院|西门|东门|南门|北门|西侧|东侧|南侧|北侧|大厦|楼|栋|单元|室)/;
			if (!subAfterLevelReg.test(rest)) {
				// 级别词之后是干净的（比如"北京市朝阳区"本身就是主定位），直接返回
				if (rest.trim() === '') return str;
				// 级别词之后只是极短的修饰词（如"区政府"的"政府"），也只截到级别词
				return str.slice(0, lastEnd);
			}
			// 有街道门牌副信息，截到最后一个级别词
			return str.slice(0, lastEnd);
		},
 		
 		// 点击定位栏
		chooseLocation() {
			// 定位中时不允许跳转，提示用户等待定位完成
			if (this.isLocating) {
				uni.showToast({ title: '正在定位中，请稍候', icon: 'none' });
				return;
			}
			// 定位完成后跳转到收货地址选择页面
			this.$Router.push({    
				path: '/pages/user/address/select'
			})
		},
		
		// 使用收货地址定位
		useAddressLocation() {
			try {
				const addressList = uni.getStorageSync('addressList') || [];
				// 优先使用默认地址
				const defaultAddress = addressList.find(item => item.isDefault);
				const address = defaultAddress || addressList[0];
				
				if (address) {
					if (address.latitude && address.longitude) {
						this.setLocation(
							parseFloat(address.latitude),
							parseFloat(address.longitude),
							address.detailAddress || address.address
						);
						uni.showToast({ title: '已切换到收货地址', icon: 'success' });
					} else {
						// 如果地址没有经纬度，显示地址列表让用户选择
						this.chooseFromAddressList();
					}
				} else {
					uni.showToast({ title: '暂无收货地址', icon: 'none' });
				}
			} catch (error) {
				console.error('使用收货地址失败:', error);
				uni.showToast({ title: '获取地址失败', icon: 'none' });
			}
		},
		
		// 从地址列表选择
		chooseFromAddressList() {
			const addressList = uni.getStorageSync('addressList') || [];
			const itemList = addressList.map(item => `${item.name} ${item.phone} - ${item.detailAddress || item.address}`);
			
			uni.showActionSheet({
				itemList: itemList,
				title: '选择收货地址',
				success: (res) => {
					const address = addressList[res.tapIndex];
					if (address) {
						this.setLocation(
							parseFloat(address.latitude) || DEFAULT_LAT,
							parseFloat(address.longitude) || DEFAULT_LNG,
							address.detailAddress || address.address
						);
					}
				}
			});
		},
		
 		// 保存位置，刷新列表
		setLocation(lat, lng, name) {
			// 记录旧位置用于对比
			const oldLat = this.latitude;
			const oldLng = this.longitude;
			
			this.latitude = lat;
			this.longitude = lng;
			this.currentLocation = name;
			
			// 判断是否是首次设置位置
			const isFirstLocation = !this.firstLocationSet;
			this.firstLocationSet = true;
			
			uni.setStorageSync('locationInfo', { name, lat, lng });
			uni.setStorageSync('lastLocation', { lat, lng, name });
			
			// 如果正在定位流程中，不立即刷新门店列表
			// 等待定位流程完成后统一刷新
			if (this.isLocating) {
				return;
			}
			
			// 定位流程已完成，标记并刷新门店列表
			this.isLocationReady = true;
			if (this.mescroll) {
				this.mescroll.resetUpScroll();
			} else {
				this.$nextTick(() => {
					if (this.mescroll) {
						this.mescroll.resetUpScroll();
					}
				});
			}
		},
		
		// mescroll初始化完成回调
		mescrollInit(mescroll) {
			this.mescroll = mescroll;
			if (this.pendingStoreRefresh || this.isLocationReady) {
				if (this.pendingStoreRefresh) {
					this.storeList = [];
					this.isLoaded = false;
					this.pendingStoreRefresh = false;
				}
				this.mescroll.resetUpScroll();
			}
		},
 		
		/** 重新拉取附近商家（位置变化后距离由接口按 lat/lng 重算） */
		refreshStoreList() {
			this.isLocationReady = true;
			this.isLocating = false;
			this.pageLoading = false;
			if (this.mescroll) {
				this.storeList = [];
				this.isLoaded = false;
				this.mescroll.resetUpScroll();
				this.pendingStoreRefresh = false;
			} else {
				this.pendingStoreRefresh = true;
			}
		},

		/** 从地址页返回：同步位置并强制刷新门店列表 */
		syncLocationFromStorage() {
			try {
				const loc = uni.getStorageSync('locationInfo');
				if (!loc) return;

				const needRefresh = uni.getStorageSync('homeNeedRefresh');
				const name = loc.name || this.currentLocation;
				const lat = loc.lat != null ? parseFloat(loc.lat) : null;
				const lng = loc.lng != null ? parseFloat(loc.lng) : null;
				const hasCoord = lat != null && lng != null && !isNaN(lat) && !isNaN(lng);

				if (needRefresh) {
					uni.removeStorageSync('homeNeedRefresh');
					if (hasCoord) {
						this.latitude = lat;
						this.longitude = lng;
						uni.setStorageSync('lastLocation', { lat, lng, name });
					}
					if (name) this.currentLocation = name;
					this.refreshStoreList();
					return;
				}

				if (hasCoord) {
					const coordsChanged =
						Math.abs((this.latitude || 0) - lat) > 0.00001 ||
						Math.abs((this.longitude || 0) - lng) > 0.00001;
					if (coordsChanged) {
						this.latitude = lat;
						this.longitude = lng;
						this.currentLocation = name;
						uni.setStorageSync('lastLocation', { lat, lng, name });
						this.refreshStoreList();
					} else if (name && this.currentLocation !== name) {
						this.currentLocation = name;
					}
				} else if (name && this.currentLocation !== name) {
					this.currentLocation = name;
				}
			} catch (error) {
				console.error('同步位置失败:', error);
			}
		},
 		
 		downCallback() {
 			this.storeList = [];
 			this.mescroll.resetUpScroll();
 		},
 		
 		upCallback(page) {
			const cached = uni.getStorageSync('locationInfo');
			let lat = this.latitude;
			let lng = this.longitude;
			if (cached && cached.lat != null && cached.lng != null) {
				const clat = parseFloat(cached.lat);
				const clng = parseFloat(cached.lng);
				if (!isNaN(clat) && !isNaN(clng)) {
					lat = clat;
					lng = clng;
					this.latitude = clat;
					this.longitude = clng;
				}
			}
			lat = lat || DEFAULT_LAT;
			lng = lng || DEFAULT_LNG;
			const params = { page: page.num, size: page.size, lat, lng };
			
			this.$request.post(this.$apis.index.storeList, params).then(res => {
				const arr = res.result.content || [];
				const total = res.result.totalElements || 0;
				arr.forEach(store => {
					if (store.distanceText) store.distanceText = store.distanceText.replace('公里', 'km');
				});
				if (page.num === 1) this.storeList = [];
				this.storeList = this.storeList.concat(arr);
				this.isLoaded = true;
				if (page.num === 1) this.pageLoading = false;
				this.mescroll.endSuccess(arr.length, total);
			}).catch(() => {
				this.pageLoading = false;
				this.mescroll.endErr();
			});
		},
 		
 		toSearchPage() { uni.navigateTo({ url: "/pages/home/search" }); },
 		categoryClick(item) { uni.navigateTo({ url: `/pages/home/category?id=${item.id}&name=${item.name}` }); },
 		toStoreDetail(store) {
 			this.$Router.push({ path: '/pages/home/storeDetail', query: { id: store.id } });
 		}
 	}
 };
 </script>
 
 <style lang="scss" scoped>
 	.home-page {
 		min-height: 100vh;
 		background: #f5f5f5;
 	}
 	.search-bar-sticky {
 		position: sticky;
 		top: 0;
 		z-index: 999;
 		padding: 15rpx 20rpx;
 		background: #fff;
 		.search-box {
 			display: flex;
 			align-items: center;
 			height: 64rpx;
 			padding: 0 24rpx;
 			border-radius: 8rpx;
			border: 1px solid #ff6000;;
 			.placeholder {
 				margin-left: 12rpx;
 				font-size: 28rpx;
 				color: #999;
 			}
 		}
 	}
 	.scroll-content {
 		background: #f5f5f5;
 	}
 	.location-bar {
 		display: flex;
 		align-items: center;
 		padding: 20rpx;
 		background: #fff;
 		border-bottom: 1rpx solid #f0f0f0;
 		transition: opacity 0.3s;
 		
 		&.locating {
 			pointer-events: none;
 			opacity: 0.7;
 		}
 		
 		.location-icon {
 			width: 28rpx;
 			height: 28rpx;
 		}
 		.location-content {
 			flex: 1;
 			min-width: 0;
 			display: flex;
 			align-items: center;
 			margin-left: 12rpx;
 			overflow: hidden;
 		}
 		.location-text {
 			min-width: 0;
 			font-size: 28rpx;
 			color: #000;
 			font-weight: 500;
 			white-space: nowrap;
 			overflow: hidden;
 			text-overflow: ellipsis;
 		}
 		.location-arrow {
 			margin-left: 8rpx;
 			flex-shrink: 0;
 			display: flex;
 			align-items: center;
 		}
 		.arrow-icon {
 			width: 24rpx;
 			height: 24rpx;
 		}
 		.location-right {
 			display: flex;
 			align-items: center;
 			margin-left: 12rpx;
 		}
 		.refresh-btn {
 			width: 32rpx;
 			height: 32rpx;
 			.refresh-spinner {
 				width: 100%;
 				height: 100%;
 				border: 3rpx solid #f0f0f0;
 				border-top-color: #ff6000;
 				border-radius: 50%;
 				animation: spin 1s linear infinite;
 			}
 		}
 	}
 	@keyframes spin {
 		to { transform: rotate(360deg); }
 	}
 	.banner-swiper {
 		width: 100%;
 		height: 300rpx;
 		.banner-img {
 			width: 100%;
 			height: 100%;
 		}
 	}
 	.category-scroll {
 		background: #fff;
 	}
 	.category-nav {
 		display: flex;
 		padding: 30rpx 0;
 		.category-item {
 			flex-shrink: 0;
 			width: 150rpx;
 			text-align: center;
 			.category-icon {
 				width: 80rpx;
 				height: 80rpx;
 				border-radius: 50%;
 			}
 			.category-name {
 				margin-top: 10rpx;
 				font-size: 24rpx;
 				color: #333;
 			}
 		}
 	}
 	.store-section {
 		margin-top: 20rpx;
 		.section-header {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			padding: 32rpx 40rpx 24rpx;
			.section-title-bar {
				display: none;
			}
			.section-title {
				font-size: 32rpx;
				font-weight: bold;
				color: #222;
				position: relative;
				padding-left: 16rpx;
				&::before {
					content: '';
					position: absolute;
					left: 0;
					top: 50%;
					transform: translateY(-50%);
					width: 6rpx;
					height: 28rpx;
					background: #ff6600;
					border-radius: 3rpx;
				}
			}
		}
 	}
 	.store-list {
		padding: 0 24rpx 30rpx;
		.store-card {
			display: flex;
			background: #fff;
			border-radius: 16rpx;
			padding: 20rpx;
			margin-bottom: 20rpx;
			border: 1rpx solid #f0f0f0;
		}
		.store-card:last-child {
			margin-bottom: 0;
		}
		.store-card-image-wrap {
			position: relative;
			width: 180rpx;
			height: 180rpx;
			flex-shrink: 0;
		}
 		.store-image {
			width: 180rpx;
			height: 180rpx;
			border-radius: 12rpx;
		}
		.store-card-info {
			flex: 1;
			margin-left: 16rpx;
			display: flex;
			flex-direction: column;
			justify-content: space-between;
		}
		// 第一行：商家名称 + 状态
		.store-row-1 {
			display: flex;
			align-items: center;
			.store-name {
				font-size: 28rpx;
				font-weight: bold;
				color: #222;
				white-space: nowrap;
				overflow: hidden;
				text-overflow: ellipsis;
				flex: 1;
			}
			.store-status {
				font-size: 20rpx;
				padding: 2rpx 10rpx;
				border-radius: 4rpx;
				margin-left: 8rpx;
				flex-shrink: 0;
				&.status-open {
					color: #ff6600;
					background: #fff2e8;
					border: 1rpx solid #ff6600;
				}
				&.status-closed {
					color: #999;
					background: #f5f5f5;
					border: 1rpx solid #ccc;
				}
				&.status-rest {
					color: #666;
					background: #f0f0f0;
					border: 1rpx solid #ddd;
				}
			}
		}
		// 第二行：月售 + 评分
		.store-row-2 {
			display: flex;
			align-items: center;
			margin-top: 4rpx;
			.row-text {
				font-size: 22rpx;
				color: #999;
				margin-right: 12rpx;
			}
			.rating-star {
				font-size: 20rpx;
				color: #ffb800;
				margin-right: 2rpx;
			}
			.rating-num {
				font-size: 22rpx;
				color: #ff6600;
				font-weight: bold;
			}
		}
		// 第三行：左对齐 + 右对齐
		.store-row-3 {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-top: 4rpx;
			.row-left {
				display: flex;
				align-items: center;
				.price-item {
					font-size: 22rpx;
					color: #666;
				}
				.price-divider {
					font-size: 22rpx;
					color: #ccc;
					margin: 0 4rpx;
				}
			}
			.row-right {
				display: flex;
				align-items: center;
				.meta-item {
					font-size: 22rpx;
					color: #999;
					&.highlight {
						color: #ff6600;
					}
					&.closed {
						color: #ff4d4f;
					}
				}
				.meta-divider {
					font-size: 22rpx;
					color: #ccc;
					margin: 0 4rpx;
				}
			}
		}
 	}
 	.empty-box {
 		padding: 100rpx 0;
 		text-align: center;
 		.empty-icon {
 			width: 200rpx;
 			height: 200rpx;
 		}
 		.empty-text {
 			margin-top: 20rpx;
 			font-size: 28rpx;
 			color: #999;
 		}
 	}
	// mescroll 底部加载提示区域
	::v-deep .mescroll-upwarp {
		min-height: 60rpx;
		padding: 20rpx 0;
		background: transparent;
	}
	::v-deep .mescroll-upwarp__tip {
		font-size: 22rpx;
		color: #999;
	}
	::v-deep .mescroll-upwarp__progress {
		margin-right: 10rpx;
	}
 </style> 