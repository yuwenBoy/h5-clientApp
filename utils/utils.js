	import Router from '../router/index.js'
	import { API_BASE_URL } from './server.js'
	const IMAGE_ORIGIN = API_BASE_URL.replace(/\/basic-api\/?$/, '')
	// 项目名称
	const PROJECT_NAME = 'jxxqz-h5'
	
	let isLogin = function() {
		const token = getStorage('token')
		return !!(token && typeof token === 'string' && token !== '{}' && token.trim() !== '')
	}
	
	// 跳转到登录页面
	let goLogin = function(redirectUrl) {
		// #ifdef H5
		const redirectQuery = redirectUrl ? '?redirect=' + encodeURIComponent(redirectUrl) : ''
		location.href = location.origin + location.pathname + '#' + '/pages/user/login' + redirectQuery
		// #endif
	
		// #ifdef MP-WEIXIN
		Router.push({
			path: '/pages/user/index/login',
			query: {}
		})
		// #endif
	}
	let isPcFun = function () {
		let isPc = false
		// #ifdef H5
		isPc = (window.navigator.platform.indexOf('Mac') >= 0 || window.navigator.platform.indexOf('Win') >= 0) ? true : false
		// #endif
		return isPc
	}
	// 判断是否在safari浏览器
	let isSafari = function() {
		let isSafari = false
		// #ifdef H5
		isSafari = !isPcFun() ? /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent) : false
		// #endif
		return isSafari
	}
	
	//获取rpx upx
	let getPX = function() {
		let px = 'upx'
		// #ifdef MP-WEIXIN
		px = 'rpx'
		// #endif
		return px
	}
	
	
	let getRowAndCol = function(info, isMargin) {
		let str = {
			row: 0, // 行
			col: 0, // 列
			total: null, // 一页多少个
			pages: null, // 一共多少页
			width: null, // 图片的宽度
			height: null, // 图片的高度
			moduleHeight: null, // 模块的高度
			moduleBgColor: '#fffff', // 模块背景色
			modulePadding: '0 0', // 模块的内边距
			moduleRadius: '0 0 0 0'
		}
		if (info.model) {
			let model = info.model.split('x')
			str.row = Number(model[0]) // 行
			str.col = Number(model[1]) // 列
		}
		str.total = str.row * str.col
		// 商品的标题/价格高度
		let titleHeight = 0
		let priceHeight = 0
		let model_padding = 0
		if(info.title == '分类模块'){
			str.moduleBgColor = this.getStorage('pageStyle').default_page_bgcolor
		}
		if (info.is_show_title === '1' || info.is_show_price === '1') {
			str.moduleBgColor = '#ffffff'
			str.modulePadding = '0 20upx'
			model_padding = 40
			str.moduleRadius = '0 0 15upx 15upx'
		}
		if (info.is_show_title === '1') {
			titleHeight = 64
		}
		if (info.is_show_price === '1') {
			priceHeight = 42
		}
		// module_type === '16' model_padding 设置40 模块有个20 * 2的内边距
		if(info && info.module_type === '16') model_padding = 40
		// 设计稿总宽度按照750
		let w = 750
		// 图片的实际宽度 = (w - 左右的margin - 左右的padding - (列数 - 1) * 20) / col列数
		// 图片的实际高度 = 图片的实际宽度 * 宽高比
		// 页面使用要加 upx
		let model_margin = (info.model_margin === '1') ? this.default_module_wide() * 2 : 0
		let colnum = (str.col === 1) ? 0 : str.col - 1
		if (info && info.module_type === '9') {
			str.width = (750 - model_margin - model_padding) / str.col
		} else {
			str.width = (750 - model_margin - model_padding - colnum * 20) / str.col
		}
		str.height = (str.width * info.h_percent) / 100
		// 模块的高度 = 图片的实际高度 * row行数 + (行数 - 1) * 20 + (商品标题占用的高度 64 + 商品价格占用的高度 36) * row行数
		str.moduleHeight = str.height * str.row + (str.row - 1) * 20 + (titleHeight + priceHeight) * str.row
		// console.log(str)
		return str
	}
	
	// 上下间距
	let default_module_high = function() {
		return '20'
	}
	// 左右间距
	let default_module_wide = function() {
		return '20'
	}
	
	//节流
	let lastTime = null
	let throttle = function(fn, t){
		let delay = t || 500
	    return function() {
	       var nowTime = new Date().getTime()
	        if (nowTime - lastTime > delay || !lastTime) {
	            fn.apply(this, arguments) //将this和参数传给原函数
	            lastTime = nowTime
	        }
	    }
	};
	
	// 本地存储信息
	let getStorage = function(name) {
		return uni.getStorageSync(PROJECT_NAME + '_' + name)
	}
	
	let setStorage = function(name, data) {
		uni.setStorageSync(PROJECT_NAME + '_' + name, data)
	}
	
	let removeStorage = function(name) {
		uni.removeStorageSync(PROJECT_NAME + '_' + name)
	}

	// 统一缓存键清理，避免退出登录/清理缓存各页面键名不一致
	const USER_CACHE_KEYS = ['token', 'userInfo', 'mix', 'userId']
	const TEMP_CACHE_KEYS = ['locationInfo', 'lastLocation', 'selectedCity', 'currentCity', 'homeNeedRefresh', 'categoryNav', 'addressList', 'storeSearchHistory']
	let clearCacheByKeys = function(keys) {
		keys.forEach(key => {
			try {
				uni.removeStorageSync(PROJECT_NAME + '_' + key)
				uni.removeStorageSync(key)
			} catch (e) {}
		})
	}
	let clearUserCache = function() {
		clearCacheByKeys(USER_CACHE_KEYS)
	}
	let clearTempCache = function() {
		clearCacheByKeys(TEMP_CACHE_KEYS)
	}

	let toast = function(msg, icon, callBack) {
		// #ifdef H5
		uni.showToast({
			title: msg,
			icon: icon ? icon : 'none',
			image: '',//icon === 'fail' ? 'https://h5.fuduoka.com/statics/img/icon_fail.png' : '',
			complete: (res) => {
				if (typeof callBack === 'function') callBack(res)
			}
		})
		// #endif
	
		// #ifdef MP-WEIXIN
		if (msg.length > 25) {
			uni.showModal({
				title: "提示",
				content: msg,
				confirmText: "确定",
				showCancel: false,
				success: (res) => {
					if (typeof callBack === 'function') callBack(res)
				}
			})
		} else {
			uni.showToast({
				title: msg,
				icon: !icon || (icon === 'fail') ? 'none' : icon,
				complete: (res) => {
					if (typeof callBack === 'function') callBack(res)
				}
			})
		}
		// #endif
		return
	}
	
	// 判断用户端是是不是ios系统
	let checkUserSystem = function () {
		const res = uni.getSystemInfoSync()
		let isIos = res.platform === 'ios'
		let isPc = false
		// #ifdef H5
		isPc = (window.navigator.platform.indexOf('Mac')>=0 || window.navigator.platform.indexOf('Win')>=0) ? true : false
		// #endif
		if (isPc) {
			return false
		} else {
			return isIos
		}
	}
	let getRequestData = function(option_data, apiPath) {
		// if (this.getStorage('Token')) {
		// 	option_data.Token = this.getStorage('Token')
		// }
		// option_data = option_data
		// //新加密规则
		// // Md5(Key.substring(0,20) + 接口路径.toLowerCase() +  Params + Key).toLowerCase()
		// //let Sign = md5sum(NOUSEKEY.substring(0,20) + apiPath.toLowerCase() + option_data + NOUSEKEY).toLowerCase()
		// //默认传参
		// let data = {
		// 	Params: option_data,
		// 	Sign: Sign,
		// 	Timestamp: new Date().getTime()
		// }
		return option_data
	}
	
	// 验证工具
 const isPhone = (phone) => /^1[3-9]\d{9}$/.test(phone);
 const isCode = (code) => /^\d{6}$/.test(code);

// 处理图片URL：将失效的旧域名/七牛域名映射到本地静态图片目录
let processImageUrl = function(url) {
	if (!url) return ''
	if (/clouddn\.com|image\.jxxqz\.com/i.test(url)) {
		const filename = String(url).split('/').pop().split('?')[0]
		return filename ? `${IMAGE_ORIGIN}/upload/${filename}` : ''
	}
	return url
}

// 商品图片缺省占位图（浅灰底 + 图片图标，无图或加载失败时使用）
const GOODS_IMAGE_PLACEHOLDER = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2Y1ZjZmNyIvPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2M5Y2NkMiIgc3Ryb2tlLXdpZHRoPSI2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiPjxjaXJjbGUgY3g9Ijc4IiBjeT0iNzQiIHI9IjE1Ii8+PHBhdGggZD0iTTM0IDE1OGw0Ni01MiAzMiAzNiAyMi0yNiAzMiAzNCIvPjwvZz48L3N2Zz4='

// ==================== 倒计时相关工具 ====================

// 倒计时过期时间（毫秒），默认15分钟
const DEFAULT_EXPIRE_TIME = 15 * 60 * 1000

// 即将过期提醒时间（毫秒），默认5分钟
const WARNING_TIME = 5 * 60 * 1000

// 将时间值统一转为毫秒时间戳：支持秒/毫秒数字、数字字符串、日期字符串
let toMsTimestamp = function(value) {
	if (value == null || value === '') return 0
	if (typeof value === 'number') {
		// 10位为秒级时间戳转毫秒，其余按毫秒处理
		return value < 1e12 ? value * 1000 : value
	}
	if (typeof value === 'string' && /^\d+$/.test(value)) {
		const n = Number(value)
		return n < 1e12 ? n * 1000 : n
	}
	// 日期字符串："2026-01-01 12:00:00" 转 ISO 分隔符，避免部分内核解析失败
	const str = String(value).replace(' ', 'T')
	const t = new Date(str).getTime()
	return isNaN(t) ? 0 : t
}

// 计算订单过期时间戳
// expireTime: 过期时间，createTime: 创建时间（均支持秒/毫秒时间戳、日期字符串），expireMinutes: 过期分钟数
let calculateExpireTime = function(expireTime, createTime, expireMinutes = 15) {
	// 优先使用后端返回的过期时间
	const expireMs = toMsTimestamp(expireTime)
	if (expireMs) {
		return expireMs
	}
	// 如果没有，则使用创建时间 + 过期分钟数
	const createMs = toMsTimestamp(createTime)
	if (createMs) {
		return createMs + expireMinutes * 60 * 1000
	}
	// 默认15分钟后过期
	return Date.now() + expireMinutes * 60 * 1000
}

// 格式化倒计时为 MM:SS 或 HH:MM:SS
let formatCountdown = function(remainMs) {
	if (remainMs <= 0) return '00:00'
	
	const totalSeconds = Math.floor(remainMs / 1000)
	const hours = Math.floor(totalSeconds / 3600)
	const minutes = Math.floor((totalSeconds % 3600) / 60)
	const seconds = totalSeconds % 60
	
	if (hours > 0) {
		return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
	}
	return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

// 判断是否即将过期（低于5分钟）
let isExpiringSoon = function(remainMs) {
	return remainMs > 0 && remainMs <= WARNING_TIME
}

// 判断是否已过期
let isExpired = function(remainMs) {
	return remainMs <= 0
}

// ==================== 网络请求工具 ====================

// 网络错误类型判断
let getNetworkErrorType = function(error) {
	const errMsg = error?.message || error?.errMsg || ''
	
	if (errMsg.includes('timeout') || errMsg.includes('Timeout')) {
		return 'timeout'
	}
	if (errMsg.includes('network') || errMsg.includes('Network') || 
			errMsg.includes('fail') || errMsg.includes('断网') ||
			error?.statusCode === 0) {
		return 'network'
	}
	return 'server'
}

// 显示网络错误提示
let showNetworkError = function(error, duration = 2000) {
	const type = getNetworkErrorType(error)
	const messages = {
		network: '网络连接失败，请检查网络',
		timeout: '请求超时，请稍后重试',
		server: '服务器异常，请稍后重试'
	}
	
	uni.showToast({
		title: messages[type] || '加载失败',
		icon: 'none',
		duration
	})
}

// 通用请求失败处理（带重试次数）
let handleRequestError = function(error, retryCount = 0, maxRetries = 2) {
	const type = getNetworkErrorType(error)
	
	return new Promise((resolve, reject) => {
		// 如果还有重试次数
		if (retryCount < maxRetries) {
			setTimeout(() => {
				resolve('retry')
			}, 1000 * (retryCount + 1)) // 递增延迟
		} else {
			// 达到最大重试次数，显示错误
			showNetworkError(error)
			reject(error)
		}
	})
}

// 登出函数
let loginOut = function() {
	clearUserCache()
}

// ==================== 定位相关工具 ====================

// 检查是否是安全源（HTTPS或localhost）
let isSecureOrigin = function() {
  // #ifdef H5
  const hostname = window.location.hostname
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('192.168.')
  const isHttps = window.location.protocol === 'https:'
  return isLocalhost || isHttps
  // #endif
  // #ifndef H5
  return true
  // #endif
}

// 获取GPS定位
let getGpsLocation = function(callback) {
  uni.getLocation({
    type: 'gcj02',
    success: (res) => {
      callback(null, {
        lat: res.latitude,
        lng: res.longitude
      })
    },
    fail: (err) => {
      console.error('GPS定位失败:', err)
      callback(err, null)
    }
  })
}

// 获取当前位置信息：GPS 失败时如实回调错误，不再用随机城市伪造定位
let getCurrentLocation = function(callback) {
  getGpsLocation((gpsErr, gpsData) => {
    if (gpsData) {
      callback(null, gpsData)
      return
    }
    callback(gpsErr || new Error('定位失败'), null)
  })
}

// 根据已选规格属性匹配真实规格（返回 { specId, price, stock, attrs }）
function matchProductSpec(specs, selected) {
	const list = Array.isArray(specs) ? specs : []
	if (!list.length) return null
	const pairs = Object.entries(selected || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
	if (!pairs.length) return list[0]
	const exact = list.find(spec => {
		const attrs = Array.isArray(spec.attrs) ? spec.attrs : []
		return pairs.every(([attrId, optionId]) =>
			attrs.some(a => String(a.attrId) === String(attrId) && String(a.optionId) === String(optionId))
		)
	})
	return exact || list[0]
}

export default {
	matchProductSpec,
	loginOut,
	goLogin,
	isLogin,
	isSafari,
	getPX,getRowAndCol,
	default_module_high,
	default_module_wide,
	throttle,
	getStorage,
	setStorage,
	removeStorage,
	clearUserCache,
	clearTempCache,
	toast,
	checkUserSystem,
	getRequestData,
	isPhone,
	isCode,
	processImageUrl,
	GOODS_IMAGE_PLACEHOLDER,
	// 倒计时工具
	calculateExpireTime,
	formatCountdown,
	isExpiringSoon,
	isExpired,
	DEFAULT_EXPIRE_TIME,
	WARNING_TIME,
	// 网络请求工具
	getNetworkErrorType,
	showNetworkError,
	handleRequestError,
	// 定位工具
	isSecureOrigin,
	getGpsLocation,
	getCurrentLocation
}
	
	
