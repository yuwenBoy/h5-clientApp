const im =[{
	path:'/pages/im/index',
	name:'im',
	meta: {
		title: '消息',
		hideLoading: true,
		requireLogin: true
	},
},{
	path:'/pages/im/chat',
	name:'chat',
	meta: {
		title: '聊天',
		hideLoading: true,
		requireLogin: true,
		loginRedirect: '/pages/im/index'
	},
}]
export default im;