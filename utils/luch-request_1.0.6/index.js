 import Request from './request'
 import utils from '../utils.js'
 import { API_BASE_URL } from '../server.js'

 var baseUrl = API_BASE_URL
 var NODE_ENV = 'develop'
 
 const test = new Request()
 test.setConfig((config) => {
 	config.baseUrl = baseUrl
 	return config
 })
 
 test.interceptor.request((config, cancel) => {
 	return config
 })
 
 test.validateStatus = (statusCode) => {
 	return statusCode === 200
 }
 
 test.interceptor.response((response) => {
 	return response
 }, (response) => {
 	return response
 })
 
 const http = new Request()
 
 http.setConfig((config) => {
 	config.baseUrl = baseUrl
 	return config
 })
 
 http.validateStatus = (statusCode) => {
 	return statusCode === 200
 }
 
 http.interceptor.request((config, cancel) => {
 	const token = utils.getStorage('token')
 	if (token) {
 		config.header = config.header || {}
 		config.header['Authorization'] =  token
 	}
 	return config
 })
 
 http.interceptor.response((response) => {
 	if (response.data.success === true) {
 		return response.data
 	} else if (Number(response.data.code) === 1002) {
 		if (!response.config.custom.cantNeedLogin) {
 			utils.loginOut()
 			utils.goLogin()
 		}
 		return Promise.reject(response)
 	} else {
 		return Promise.reject(response)
 	}
 }, (response) => {
 	return response
 })
 
 export {
 	http,
 	test,
 	baseUrl,
 	NODE_ENV
 }