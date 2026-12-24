<template>
 	<view class="home-page">
 		<!-- 骨架屏改为覆盖层，页面真实结构始终挂载，避免骨架消失前后布局跳变 -->
 		<home-skeleton v-if="pageLoading || isLocating" />
 			<view class="search-bar-sticky">
 				<view class="search-box" @click="toSearchPage">
 					<uni-icons type="search" size="18" color="#999" />
 					<text class="placeholder">搜索商品</text>
 				</view>
 			</view>
			<mescroll-uni ref="mescrollRef" @init="mescrollInit" @down="downCallback" @up="upCallback" :top="'auto'"
				:height="'auto'" :fixed="false" :auto="false" :up="{ empty: { use: false } }">
 				<view class="scroll-content" :style="{ minHeight: scrollContentMinHeight ? scrollContentMinHeight + 'px' : '' }">
 					<view class="location-bar" :class="{ 'locating': isLocating }" @click="chooseLocation">
						<image class="location-icon" src="/static/img/local-icon.png" mode="widthFix" />
						<view class="location-content">
							<text class="location-text">{{ shortLocationTitle(currentLocation) || '定位中…' }}</text>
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
							<view class="category-item" v-for="(item, index) in categoryList" :key="item.id || index" @click="categoryClick(item)">
								<image class="category-icon" :src="item.icon" mode="aspectFill" :lazy-load="true" />
								<text class="category-name">{{ item.name }}</text>
							</view>
						</view>
					</scroll-view>

					<!-- 经营范围分类筛选 tab：粘性定位到搜索栏下方，点击自动滑动居中 -->
					<view class="category-tab-sticky">
						<scroll-view class="filter-tab-scroll" scroll-x="true" :scroll-left="tabScrollLeft"
							scroll-with-animation @scroll="onTabScroll">
							<view class="filter-tab-nav">
								<view class="filter-tab-item" :class="{ active: activeCategoryId === 0 }" @click="onCategoryTabClick(0, 0)">全部</view>
								<view class="filter-tab-item" v-for="(item, index) in categoryTabs" :key="item.id"
									:class="{ active: activeCategoryId === item.id }" @click="onCategoryTabClick(item.id, index + 1)">
									{{ item.name }}
								</view>
							</view>
						</scroll-view>
						<!-- 门店列表样式切换：精简卡片 ↔ 带商品预览卡片 -->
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
			
					<view class="store-section">
						<view class="store-list-wrapper">
							<view class="store-list" v-if="storeList.length > 0">
								<view class="store-card" :class="storeViewMode === 'detail' ? 'store-card-detail' : 'store-card-simple'"
									v-for="(store, index) in storeList" :key="store.id" @click="toStoreDetail(store)">
									<!-- 左侧图片 -->
									<view class="store-card-image-wrap">
										<image class="store-image"
											:src="(!store._avatarError && store.avatarImg) ? $utils.processImageUrl(store.avatarImg) : '/static/logo.png'"
											mode="aspectFill" :lazy-load="true" @error="$set(store, '_avatarError', true)" />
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
								<!-- 展开样式：门店热销商品预览 -->
								<view class="store-goods-row"
									v-if="storeViewMode === 'detail' && storeProducts[store.id] && storeProducts[store.id].length">
										<view class="store-goods-item" v-for="goods in storeProducts[store.id]" :key="goods.productId"
											@click.stop="toStoreDetail(store)">
											<image class="store-goods-img" :src="$utils.processImageUrl(goods.img) || $utils.GOODS_IMAGE_PLACEHOLDER" mode="aspectFill" :lazy-load="true" />
											<text class="store-goods-name">{{ goods.name }}</text>
											<view class="store-goods-bottom">
												<text class="store-goods-price">¥{{ goods.defaultSpec ? goods.defaultSpec.price : goods.original }}</text>
												<view class="store-goods-add">+</view>
											</view>
										</view>
									</view>
								</view>
							</view>
							<view class="empty-box" v-if="storeList.length === 0 && isLoaded">
								<view class="empty-icon-wrap">
									<uni-icons type="shop" size="44" color="#c7ccd6" />
								</view>
								<text class="empty-title">附近暂无商家</text>
								<text class="empty-desc">换个位置或稍后再试试</text>
								<view class="empty-reload" @click="reloadStores">重新定位</view>
							</view>
						</view>
					</view>
 				</view>
 			</mescroll-uni>
 	</view>
 </template>
 
 <script>
 import MescrollMixin from "@/components/mescroll-uni/mescroll-mixins.js";
 import HomeSkeleton from "@/components/skeleton-screen/home-skeleton.vue";
 // 默认兜底坐标（北京天安门）
const DEFAULT_LAT = 39.9042;
const DEFAULT_LNG = 116.4074;
// 门店配送范围上限（米）：超出当前位置该距离的跨城门店不展示（可按业务调整）
const MAX_STORE_DISTANCE_METERS = 30000;

/** 从城市名或完整地址中提取地级市关键字（如「北京市通州区…」→「北京」） */
function extractCityKey(text) {
	const s = String(text || '').trim();
	const m = s.match(/(?:省|自治区)([^市州盟]{2,10})[市州盟]/) || s.match(/^([^省市区县]{2,10})[市州盟]/);
	if (m) return m[1];
	return s.replace(/(特别行政区|自治区|自治州|地区|盟|市|县|区)$/, '').trim();
}

// 本地内联占位图：接口数据回来前使用，避免依赖外网 picsum 造成首屏卡顿/裂图
const BANNER_PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="750" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a5c"/><stop offset="1" stop-color="#ff5d3a"/></linearGradient></defs><rect width="750" height="300" fill="url(#g)"/></svg>'
);
const ICON_PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="28" fill="#fff1eb"/><circle cx="60" cy="60" r="22" fill="#ffb59f"/></svg>'
);
 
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
				{ image: BANNER_PLACEHOLDER },
				{ image: BANNER_PLACEHOLDER }
			],
			categoryList: [
				{ id: 1, name: "美食", icon: ICON_PLACEHOLDER },
				{ id: 2, name: "超市", icon: ICON_PLACEHOLDER },
				{ id: 3, name: "鲜花", icon: ICON_PLACEHOLDER },
				{ id: 4, name: "药品", icon: ICON_PLACEHOLDER },
				{ id: 5, name: "跑腿", icon: ICON_PLACEHOLDER },
				{ id: 6, name: "水果", icon: ICON_PLACEHOLDER },
				{ id: 7, name: "奶茶", icon: ICON_PLACEHOLDER },
				{ id: 8, name: "更多", icon: ICON_PLACEHOLDER }
			],
			categoryTabs: [], // 经营范围二级分类
			activeCategoryId: 0, // 当前选中的分类（0=全部）
			tabScrollLeft: 0, // 分类 tab 横向滚动位置
			scrollContentMinHeight: 0, // 保证短列表也有足够滚动距离，使 tab 能贴到搜索栏下方
			pendingScrollToTab: false, // 分类切换后需把 tab 吸附到搜索栏下方
			storeProducts: {}, // 门店商品预览缓存（storeId -> goods[]）
			storeViewMode: 'detail', // 门店卡片样式：detail=带商品预览 / simple=精简卡片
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

		// 加载经营范围分类 tab
		this.loadCategoryTabs();

		// 开始定位流程
		this.startLocationProcess();
	},
 	onShow() {
 		if (this.storeList.length > 0 && !this.isLocating) this.pageLoading = false;
 		// 从地址选择页返回时同步位置并刷新附近商家
 		this.syncLocationFromStorage();
 	},
 	methods: {
			// 用户手动选过地址/城市后，不再用 GPS 覆盖（即使所选地址没有坐标，也尊重用户选择）
			isUserSelectedLocation() {
				const loc = uni.getStorageSync('locationInfo');
				return !!(loc && (loc.source === 'user' || loc.source === 'city'));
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
				if (this.isUserSelectedLocation()) {
					if (!this.applyCachedUserLocation()) {
						// 用户选的地址没有经纬度：清空旧坐标，距离显示未知，也不再用 GPS/IP 替代
						this.latitude = null;
						this.longitude = null;
						const loc = uni.getStorageSync('locationInfo') || {};
						this.currentLocation = loc.name || this.currentLocation;
						// 尝试按地址文本补全坐标，成功后距离即可正常计算
						this.backfillLocationCoords(loc);
					}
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
					console.warn('定位超时，使用兜底位置');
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
					// 仅显示省/市/区主定位，丢弃街道门牌等详细副信息；直辖市省、市同名，连续重复去重
					const parts = [];
					[data.province, data.city, data.district].forEach(p => {
						if (p && parts[parts.length - 1] !== p) parts.push(p);
					});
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
					this.getAddressByLocation(lat, lng);
				},
			fail: (err) => {
				// H5 无定位权限/非安全上下文属常见情况，走 IP 定位兜底即可，不作为报错输出
				console.warn('uni.getLocation不可用，改用IP定位:', (err && (err.errMsg || err.message)) || 'denied');
				// GPS不可用：走真正的IP定位；不要伪造GPS坐标，否则地址和门店距离都是按假坐标算的
				this.tryIpLocation();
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
			const pushPart = (p) => { if (p && parts[parts.length - 1] !== p) parts.push(p); }; // 直辖市省、市同名去重
			pushPart(addr.state);       // 省
			pushPart(addr.city);        // 市
			pushPart(addr.town);        // 县/城镇（兜底，避免只有省市）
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
			let str = String(address).trim();
			// 折叠连续重复的行政级别前缀（如缓存里的「北京市北京市朝阳区」→「北京市朝阳区」）
			str = str.replace(/^(.{2,10}?(?:省|市|自治区|自治州|特别行政区))\1/, '$1');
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
 		
 		// 顶部定位标题只显示简短 POI 名称（如「海棠郡」），去掉后面的街道门牌等长文案
		shortLocationTitle(address) {
			if (!address) return '';
			const str = String(address).trim();
			// 「海棠郡 大庆路街道大庆路庆新路口」这类「POI 名 + 空格 + 详细地址」，只取第一段
			const firstPart = str.split(/\s+/)[0];
			const levelReg = /(特别行政区|自治区|自治州|省|市|盟|区|县|旗|林区)/;
			if (firstPart && firstPart !== str && !levelReg.test(firstPart)) {
				return firstPart;
			}
			return this.trimToMainLocation(str);
		},

		// 空状态「重新定位」：重新走定位流程并刷新附近商家
		reloadStores() {
			this.startLocationProcess();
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
						// 无经纬度的地址不再伪造默认坐标，交给接口返回未知距离
						const lat = parseFloat(address.latitude);
						const lng = parseFloat(address.longitude);
						this.setLocation(
							isNaN(lat) ? null : lat,
							isNaN(lng) ? null : lng,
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
			
			// 用户主动选择的位置，标记 source 防止下次启动被 GPS 覆盖
			uni.setStorageSync('locationInfo', { name, lat, lng, source: 'user' });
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
					} else {
						// 所选地址没有坐标：清掉旧坐标，否则门店距离仍按旧位置计算
						this.latitude = null;
						this.longitude = null;
						this.backfillLocationCoords(loc);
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

		/** 用户选中的地址/城市没有坐标时，按地址文本自动补全坐标（成功后门店距离可正常计算） */
		async backfillLocationCoords(loc) {
			if (!loc) return;
			const city = loc.city || loc.name;
			if (!city || this._backfilling) return;
			this._backfilling = true;
			const normalizeCity = (s) => String(s || '').replace(/(特别行政区|自治区|自治州|地区|盟|市|县|区)$/, '').trim();
			try {
				const res = await this.$request.post(this.$apis.common.searchAddress, {
					keyword: city,
					city
				});
				const resultObj = (res && res.success && res.result) || {};
				const targetCity = normalizeCity(city);
				const candidates = Object.keys(resultObj)
					.map((key) => resultObj[key])
					.filter((item) => item && typeof item === 'object');
				// 优先取与所选城市一致的结果，避免匹配到同名外地的 POI
				const preferred =
					candidates.find((item) => normalizeCity(item.cityname || item.city) === targetCity) ||
					candidates[0];
				if (preferred) {
					const lat = parseFloat(preferred.lat || preferred.latitude);
					const lng = parseFloat(preferred.lng || preferred.longitude);
					if (!isNaN(lat) && !isNaN(lng)) {
						uni.setStorageSync('locationInfo', { ...loc, lat, lng });
						uni.setStorageSync('lastLocation', { lat, lng, name: loc.name });
						this.latitude = lat;
						this.longitude = lng;
						this.refreshStoreList();
						return;
					}
				}
				// 解析不到坐标也按当前城市刷新，避免继续展示旧位置的跨城门店
				this.latitude = null;
				this.longitude = null;
				this.refreshStoreList();
			} catch (error) {
				console.warn('地址坐标补全失败:', error);
				this.latitude = null;
				this.longitude = null;
				this.refreshStoreList();
			} finally {
				this._backfilling = false;
			}
		},
 		
 		downCallback() {
 			this.storeList = [];
 			this.mescroll.resetUpScroll();
 		},
 		
 		upCallback(page) {
			// locationInfo 是当前生效位置的唯一来源：有坐标用它，明确无坐标时不传坐标（后端返回未知距离），
			// 不能回退到旧坐标或默认坐标，否则切换位置后距离不变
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
			// 当前城市：用于传给门店接口，以及无坐标时按门店地址兜底匹配
			const cityName = (cached && (cached.city || cached.name)) || uni.getStorageSync('currentCity') || '';
			const cityKey = extractCityKey(cityName);

			// 一次多取一些门店再按范围过滤，避免前端过滤后误判为没有更多数据
			const params = { page: page.num, size: Math.max(Number(page.size) || 20, 100) };
			if (hasCoord) {
				params.lat = parseFloat(lat);
				params.lng = parseFloat(lng);
			} else if (!cached) {
				// 首次进入且尚未定位：用默认坐标占位，定位完成后会重新刷新
				params.lat = DEFAULT_LAT;
				params.lng = DEFAULT_LNG;
			}
			if (cityKey) params.city = cityKey;
			// 经营范围分类筛选（0=全部）
			if (this.activeCategoryId) params.categoryId = this.activeCategoryId;
			
			// 防重复调用：同参数请求进行中时直接跳过（onLoad/onShow/mescrollInit 等多路触发会重复 resetUpScroll）
			const reqKey = JSON.stringify(params);
			if (this._storeReqKey === reqKey) {
				return;
			}
			this._storeReqSeq = (this._storeReqSeq || 0) + 1;
			const reqSeq = this._storeReqSeq;
			this._storeReqKey = reqKey;
			this.$request.post(this.$apis.index.storeList, params).then(res => {
				// 丢弃过期响应：已有更新的请求发出
				if (reqSeq !== this._storeReqSeq) return;
				this._storeReqKey = null;
				const arr = res.result.content || [];
				// 只展示当前位置配送范围内的门店，过滤掉跨城几百公里的结果
				const visible = arr.filter(store => {
					if (hasCoord && store.distance != null && Number(store.distance) > MAX_STORE_DISTANCE_METERS) {
						return false;
					}
					if (!hasCoord && cityKey && store.detail_address && !String(store.detail_address).includes(cityKey)) {
						return false;
					}
					return true;
				});
				visible.forEach(store => {
					if (store.distanceText) store.distanceText = store.distanceText.replace('公里', 'km');
				});
				visible.sort((a, b) => (Number(a.distance) || 0) - (Number(b.distance) || 0));
				if (page.num === 1) this.storeList = [];
				this.storeList = this.storeList.concat(visible);
				this.isLoaded = true;
				if (page.num === 1) this.pageLoading = false;
				// 前端已按范围过滤，用过滤后的数量结束分页
				const endTotal = page.num === 1 ? visible.length : this.storeList.length;
				this.mescroll.endSuccess(visible.length, endTotal);
				if (this.storeList.length <= 30) this.loadStoreProducts();
				// 列表重建后内容高度变化，补足滚动高度并确认 tab 栏吸附在搜索栏下方
				if (page.num === 1) {
					this.ensureScrollableHeight(() => {
						if (this.pendingScrollToTab) {
							this.pendingScrollToTab = false;
							this.scrollToCategoryTab();
						}
					});
				}
			}).catch(() => {
				// 丢弃过期响应：已有更新的请求发出
				if (reqSeq !== this._storeReqSeq) return;
				this._storeReqKey = null;
				this.pageLoading = false;
				this.mescroll.endErr();
			});
		},
 		
 		toSearchPage() { uni.navigateTo({ url: "/pages/home/search" }); },
		// 加载经营范围二级分类 tab
		loadCategoryTabs() {
			this.$request.post(this.$apis.index.categoryList, {}).then(res => {
				const arr = res.result || [];
				this.categoryTabs = Array.isArray(arr) ? arr : [];
			}).catch(() => {});
		},
		// 切换分类筛选：把 tab 滚到搜索栏下方并自动滑动居中，再刷新门店列表
		onCategoryTabClick(categoryId, index) {
			this.scrollTabIntoView(index);
			if (this.activeCategoryId !== categoryId) {
				this.activeCategoryId = categoryId;
				this.pendingScrollToTab = true;
				// 先补足滚动高度并把 tab 滚到搜索栏下方，再清空列表
				this.ensureScrollableHeight(() => this.scrollToCategoryTab());
				this.storeList = [];
				this.isLoaded = false;
				this._storeReqKey = null;
				this.mescroll.resetUpScroll();
			} else {
				this.ensureScrollableHeight(() => this.scrollToCategoryTab());
			}
		},
		// 保证滚动内容至少能滚动「tab 初始位置到搜索栏底部」的距离，
		// 否则分类结果只有一两条门店时，滚动条到底也无法让 tab 贴住搜索栏
		ensureScrollableHeight(callback) {
			this.$nextTick(() => {
				if (!this.mescroll) {
					if (callback) callback();
					return;
				}
				const query = uni.createSelectorQuery();
				query.select('.mescroll-uni').boundingClientRect();
				query.select('.category-tab-sticky').boundingClientRect();
				query.exec(([scrollRect, tabRect]) => {
					if (scrollRect && tabRect) {
						// tab 未吸附时：scrollTop + (tab.top - scroll.top) = tab 相对内容顶部的初始偏移
						// tab 已吸附时：该值 = 当前 scrollTop（已不小于初始偏移）
						const neededScroll = this.mescroll.getScrollTop() + (tabRect.top - scrollRect.top);
						const minHeight = Math.ceil(scrollRect.height + neededScroll + 2);
						if (minHeight > this.scrollContentMinHeight) {
							this.scrollContentMinHeight = minHeight;
						}
					}
					this.$nextTick(() => {
						if (callback) callback();
					});
				});
			});
		},
		// 点击分类后将内容滚到 tab 栏，使其紧贴搜索栏下方
		scrollToCategoryTab() {
			this.$nextTick(() => {
				const query = uni.createSelectorQuery();
				query.select('.search-bar-sticky').boundingClientRect();
				query.select('.category-tab-sticky').boundingClientRect();
				query.exec(([searchRect, tabRect]) => {
					if (!searchRect || !tabRect || !this.mescroll) return;
					const delta = tabRect.top - searchRect.bottom;
					if (delta > 1) {
						this.mescroll.scrollTo(this.mescroll.getScrollTop() + delta, 0);
					}
				});
			});
		},
		// 记录横向滚动的实际位置，避免手动滑动后与绑定值不同步
		onTabScroll(e) {
			// 节流：横向滚动回调高频触发，避免每帧回写 scroll-left 造成回弹抖动
			const now = Date.now();
			if (now - (this._lastTabScrollTs || 0) < 100) return;
			this._lastTabScrollTs = now;
			const left = e.detail.scrollLeft;
			if (Math.abs(left - this.tabScrollLeft) > 1) {
				this.tabScrollLeft = left;
			}
		},
		scrollTabIntoView(index) {
			this.$nextTick(() => {
				const query = uni.createSelectorQuery();
				query.select('.filter-tab-scroll').boundingClientRect();
				query.selectAll('.filter-tab-item').boundingClientRect();
				query.exec(([container, items]) => {
					if (!container || !items || !items[index]) return;
					const first = items[0];
					const item = items[index];
					const last = items[items.length - 1];
					// 以第一个 tab 为原点计算绝对偏移，不受当前横向滚动位置影响
					const itemOffset = item.left - first.left;
					const contentWidth = last.right - first.left;
					const target = itemOffset - (container.width - item.width) / 2;
					const maxScroll = Math.max(0, contentWidth + uni.upx2px(24) - container.width);
					const next = Math.max(0, Math.min(target, maxScroll));
					// 与当前位置一致时微调 1px，确保 scroll-view 重新触发滚动
					this.tabScrollLeft = Math.abs(next - this.tabScrollLeft) < 1
						? Math.max(0, next + (next < maxScroll ? 1 : -1))
						: next;
				});
			});
		},
		// 展开样式按需加载门店商品预览
		// 切换门店卡片样式：精简卡片 ↔ 带商品预览卡片
		toggleStoreView() {
			this.storeViewMode = this.storeViewMode === 'detail' ? 'simple' : 'detail';
			// 切回展开样式时补拉未加载的商品预览
			if (this.storeViewMode === 'detail' && this.storeList.length > 0) {
				this.loadStoreProducts();
			}
		},
		loadStoreProducts() {
			const pending = this.storeList.filter(store => !this.storeProducts[store.id]);
			// 限制并发与总量，避免一次发起过多详情请求
			const batch = pending.slice(0, 6);
			batch.forEach(store => {
				this.$request.post(this.$apis.index.storeDetail, { storeId: store.id }).then(res => {
					const categories = (res && res.result && res.result.categories) || [];
					const goods = [];
					categories.forEach(group => {
						(group.goods || []).forEach(g => {
							if (goods.length < 4) goods.push(g);
						});
					});
					this.$set(this.storeProducts, store.id, goods);
				}).catch(() => {
					this.$set(this.storeProducts, store.id, []);
				});
			});
		},
 		categoryClick(item) { uni.navigateTo({ url: `/pages/home/category?id=${item.id}&name=${item.name}` }); },
 		toStoreDetail(store) {
 			this.$Router.push({ path: '/pages/home/storeDetail', query: { id: store.id } });
 		}
 	}
 };
 </script>
 
 <style lang="scss" scoped>
	.home-page {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
		background: $app-bg;
	}
	::v-deep .mescroll-uni-warp {
		flex: 1;
		min-height: 0;
		height: auto;
	}
	.search-bar-sticky {
		position: relative;
		flex-shrink: 0;
		z-index: 999;
		padding: 20rpx 24rpx 16rpx;
 		background: rgba(255, 255, 255, 0.96);
 		backdrop-filter: blur(12px);
 		.search-box {
 			display: flex;
 			align-items: center;
 			height: 68rpx;
 			padding: 0 28rpx;
 			border-radius: 999rpx;
 			background: $app-bg;
			border: 1rpx solid transparent;
 			.placeholder {
 				margin-left: 12rpx;
 				font-size: 26rpx;
 				color: $app-text-tertiary;
 			}
 		}
 	}
 	.scroll-content {
 		background: $app-bg;
 	}
 	.location-bar {
 		display: flex;
 		align-items: center;
 		padding: 8rpx 28rpx 20rpx;
 		background: #fff;
 		border-bottom: none;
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
 			font-size: 30rpx;
 			color: $app-text;
 			font-weight: 600;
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
 				border: 3rpx solid $app-line;
 				border-top-color: $app-primary;
 				border-radius: 50%;
 				animation: spin 1s linear infinite;
 			}
 		}
 	}
 	@keyframes spin {
 		to { transform: rotate(360deg); }
 	}
 	.banner-swiper {
 		width: auto;
 		height: 296rpx;
 		margin: 12rpx 24rpx 0;
 		border-radius: $app-radius-lg;
 		overflow: hidden;
 		box-shadow: $app-shadow-card;
 		transform: translateZ(0);
 		.banner-img {
 			width: 100%;
 			height: 100%;
 		}
 	}
 	.category-scroll {
 		background: transparent;
 	}
 	.category-nav {
 		display: flex;
 		padding: 28rpx 12rpx 4rpx;
 		.category-item {
 			flex-shrink: 0;
 			width: 148rpx;
 			text-align: center;
 			.category-icon {
 				width: 88rpx;
 				height: 88rpx;
 				border-radius: 50%;
 				border: 4rpx solid #fff;
 				background: #fff;
 				box-shadow: 0 6rpx 16rpx rgba(23, 24, 28, 0.06);
 			}
 			.category-name {
 				margin-top: 12rpx;
 				font-size: 24rpx;
 				color: $app-text-secondary;
 				font-weight: 500;
 			}
 		}
 	}
	// 分类 tab：粘性吸附在搜索栏下方，横向平铺文字 + 右侧全部分类入口
	.category-tab-sticky {
		position: sticky;
		top: 0;
		z-index: 900;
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
				height: 88rpx;
				display: flex;
				align-items: center;
				font-size: 28rpx;
				color: $app-text;
				font-weight: 500;
				white-space: nowrap;
				&.active {
					color: $app-primary;
					&::after {
						content: '';
						position: absolute;
						left: 50%;
						bottom: 8rpx;
						transform: translateX(-50%);
						width: 32rpx;
						height: 4rpx;
						border-radius: 2rpx;
						background: $app-primary;
					}
				}
			}
		}
		// 门店列表样式切换按钮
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
			// 宫格图标：点击切回带商品预览的展开样式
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
			// 列表图标：点击切到精简卡片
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
	}
	.store-section {
		margin-top: 0;
	}
	.store-list {
		padding: 12rpx 0 0;
		.store-card {
			display: flex;
			background: $app-card;
			border-radius: 0;
			padding: 24rpx;
			margin-bottom: 16rpx;
			border: none;
			box-shadow: none;
			transition: transform 0.15s ease;
			&:active {
				transform: scale(0.985);
			}
		}
		.store-card:last-child {
			margin-bottom: 0;
		}
		// 展开样式：上方门店信息 + 下方横向商品预览
		.store-card-detail {
			flex-wrap: wrap;
			padding-bottom: 20rpx;
		}
		.store-goods-row {
			display: flex;
			width: 100%;
			flex-basis: 100%;
			margin-top: 20rpx;
			padding-top: 16rpx;
			border-top: 1rpx solid $app-line;
			overflow-x: auto;
			white-space: nowrap;
		}
		.store-goods-item {
			flex-shrink: 0;
			width: 156rpx;
			margin-right: 16rpx;
			.store-goods-img {
				width: 156rpx;
				height: 156rpx;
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
			justify-content: space-between;
			padding: 4rpx 0;
		}
		// 第一行：商家名称 + 状态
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
			}
		}
		// 第二行：月售 + 评分
		.store-row-2 {
			display: flex;
			align-items: center;
			margin-top: 6rpx;
			.row-text {
				font-size: 22rpx;
				color: $app-text-tertiary;
				margin-right: 12rpx;
			}
			.rating-star {
				font-size: 20rpx;
				color: $app-accent;
				margin-right: 2rpx;
			}
			.rating-num {
				font-size: 22rpx;
				color: $app-accent;
				font-weight: 700;
			}
		}
		// 第三行：左对齐 + 右对齐
		.store-row-3 {
			display: flex;
			align-items: flex-end;
			justify-content: space-between;
			margin-top: 8rpx;
			.row-left {
				display: flex;
				align-items: center;
				.price-item {
					font-size: 22rpx;
					color: $app-text-secondary;
				}
				.price-divider {
					font-size: 22rpx;
					color: $app-line;
					margin: 0 6rpx;
				}
			}
			.row-right {
				display: flex;
				align-items: center;
				.meta-item {
					font-size: 22rpx;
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
					font-size: 22rpx;
					color: $app-line;
					margin: 0 6rpx;
				}
			}
		}
 	}
	.empty-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 90rpx 40rpx 110rpx;
		.empty-icon-wrap {
			width: 128rpx;
			height: 128rpx;
			border-radius: 50%;
			background: $app-bg;
			border: 2rpx solid $app-line;
			display: flex;
			align-items: center;
			justify-content: center;
		}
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
			&:active {
				opacity: 0.8;
			}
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