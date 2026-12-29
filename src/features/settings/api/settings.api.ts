import api from '@/lib/axios'
import type { ThemeSettingResponse } from '@/types/api'

export const settingsApi = {
  getTheme: async (signal?: AbortSignal): Promise<ThemeSettingResponse> => {
    const response = await api.get<ThemeSettingResponse>('/v1/settings/theme', {
      signal,
    })
    return response.data
  },

  // Admin only: the backend rejects everyone else with 403
  updateTheme: async (theme: string): Promise<ThemeSettingResponse> => {
    const response = await api.put<ThemeSettingResponse>('/v1/settings/theme', {
      theme,
    })
    return response.data
  },
}
