import api from './api'

const CASH_API_URL = (import.meta.env.VITE_BU_MARKET_CASH_API_URL || 'http://127.0.0.1:8001/api').replace(/\/+$/, '')

export const walletService = {
  current: () => api.get(`${CASH_API_URL}/wallet/`),
  markNotificationRead: (id) =>
    api.patch(`${CASH_API_URL}/wallet/notifications/${id}/read/`),
}
