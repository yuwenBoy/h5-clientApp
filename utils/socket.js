import utils from './utils.js'
// socket.io客户端封装
let socket = null;
let userId = null;
let loadingPromise = null;
// 事件监听注册表：即使 socket 尚未创建（例如正在加载客户端脚本），也能先登记监听
const listeners = new Map();

const SOCKET_IO_SOURCES = [
  './static/js/socket.io.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.min.js'
];

// 确保 socket.io 客户端已加载，返回 window.io
function ensureSocketIO() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('当前环境不支持 socket.io'));
  }
  if (typeof window.io === 'function') {
    return Promise.resolve(window.io);
  }
  if (loadingPromise) {
    return loadingPromise;
  }
  loadingPromise = new Promise((resolve, reject) => {
    let index = 0;
    const tryLoad = () => {
      if (index >= SOCKET_IO_SOURCES.length) {
        loadingPromise = null;
        reject(new Error('socket.io 客户端加载失败'));
        return;
      }
      const script = document.createElement('script');
      script.src = SOCKET_IO_SOURCES[index++];
      script.async = true;
      script.onload = () => {
        if (typeof window.io === 'function') {
          resolve(window.io);
        } else {
          script.remove();
          tryLoad();
        }
      };
      script.onerror = () => {
        script.remove();
        tryLoad();
      };
      document.head.appendChild(script);
    };
    tryLoad();
  });
  return loadingPromise;
}

function addListener(event, callback) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }
  listeners.get(event).add(callback);
}

function removeListener(event, callback) {
  if (!listeners.has(event)) return;
  if (callback) {
    listeners.get(event).delete(callback);
  } else {
    listeners.delete(event);
  }
}

function bindAllListeners(targetSocket) {
  listeners.forEach((set, event) => {
    set.forEach((callback) => {
      targetSocket.on(event, callback);
    });
  });
}

function createSocket(io, url, uid) {
  userId = uid;
  const newSocket = io(url + '/chat', {
    path: '/socket.io',
    transports: ['websocket'],
    auth: {
      token: utils.getStorage('token')
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: Infinity
  });
  socket = newSocket;
  bindAllListeners(newSocket);

  // 每次重连前刷新最新 token，避免 token 过期后重连失败
  if (newSocket.io && typeof newSocket.io.on === 'function') {
    newSocket.io.on('reconnect_attempt', () => {
      if (socket) {
        socket.auth = { token: utils.getStorage('token') };
      }
    });
  }

  console.log('WebSocket初始化完成，命名空间: /chat');
  return newSocket;
}

const socketClient = {
  /**
   * 初始化WebSocket连接
   * @param {string} url - 服务器地址（不含命名空间）
   * @param {number} userId - 用户ID
   */
  init(url, uid) {
    // 如果已存在连接且已连接，不重新初始化（仅刷新 token 供重连使用）
    if (socket && socket.connected) {
      userId = uid;
      socket.auth = { token: utils.getStorage('token') };
      console.log('WebSocket已连接，无需重新初始化');
      return;
    }

    // 如果已存在连接但未连接，先断开
    if (socket) {
      socket.disconnect();
      socket = null;
    }

    // socket.io 客户端脚本可能未随 index.html 加载，这里兜底动态加载后再建立连接
    if (typeof window !== 'undefined' && typeof window.io === 'function') {
      createSocket(window.io, url, uid);
      return;
    }

    ensureSocketIO()
      .then((io) => {
        // 异步加载期间可能已被其他页面初始化
        if (socket && socket.connected) {
          socket.auth = { token: utils.getStorage('token') };
          return;
        }
        createSocket(io, url, uid);
      })
      .catch((error) => {
        console.error('socket.io 客户端加载失败:', error);
      });
  },

  /**
   * 发送消息
   * @param {string} event - 事件名
   * @param {object} data - 消息数据
   */
  send(event, data) {
    if (socket) {
      console.log(`📤 WebSocket发送消息: event=${event}, data=${JSON.stringify(data)}`);
      socket.emit(event, data);
    } else {
      console.error('WebSocket未连接');
    }
  },

  /**
   * 监听事件
   * @param {string} event - 事件名
   * @param {function} callback - 回调函数
   */
  on(event, callback) {
    addListener(event, callback);
    if (socket) {
      socket.on(event, callback);
    }
  },

  /**
   * 取消监听事件
   * @param {string} event - 事件名
   * @param {function} callback - 回调函数（可选）
   */
  off(event, callback) {
    removeListener(event, callback);
    if (socket) {
      if (callback) {
        socket.off(event, callback);
      } else {
        socket.off(event);
      }
    }
  },

  /**
   * 断开连接
   */
  disconnect() {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  },

  /**
   * 获取连接状态
   * @returns {boolean}
   */
  isConnected() {
    return !!(socket && socket.connected);
  }
};

export default socketClient;
