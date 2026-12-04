/**
 * 后端服务地址配置
 *
 * 部署时只改这一个文件：
 *   - 线上部署：把 API_ORIGIN 改成你的后端地址，例如 'https://api.yourdomain.com'
 *   - 本地开发：留空，自动按当前访问的主机推断
 */

// 后端 origin（协议+域名+端口），留空表示自动推断
export const API_ORIGIN = '';

// 后端接口前缀，与 nest-api 的 admin.prefix 保持一致
export const API_PREFIX = 'basic-api';

// WebSocket 端口（仅在 API_ORIGIN 留空、未走反代时生效）
export const SOCKET_PORT = '9000';

const trimSlash = (s) => String(s || '').replace(/\/+$/, '');

// H5 有 location；小程序/App 端走条件编译，用本地兜底
// #ifdef H5
const protocol = location.protocol;
const hostname = location.hostname;
// #endif

// #ifndef H5
const protocol = 'http:';
const hostname = '127.0.0.1';
// #endif

let origin;
if (API_ORIGIN) {
	origin = trimSlash(API_ORIGIN);
} else {
	// 未配置时按当前主机推断：同域名 9000 端口
	origin = `${protocol}//${hostname}:9000`;
}

export const API_BASE_URL = `${origin}/${API_PREFIX}`;

// socket.io 连接地址（不含命名空间）
export const SOCKET_URL = API_ORIGIN
	? trimSlash(API_ORIGIN)
	: `${protocol}//${hostname}:${SOCKET_PORT}`;
