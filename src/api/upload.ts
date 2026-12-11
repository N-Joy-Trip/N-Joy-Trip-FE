import { apiRequest } from './client'

type PresignedIssue = {
  objectKey: string
  uploadUrl: string
  headers: Record<string, string>
}

export async function uploadProfileImage(file: File): Promise<string> {
  const publicBaseUrl = import.meta.env.VITE_MEDIA_PUBLIC_BASE_URL?.replace(/\/$/, '')
  if (!publicBaseUrl) throw new Error('이미지 주소가 설정되지 않았습니다.')

  const issued = await apiRequest<PresignedIssue>('/api/file/presigned-keys', {
    method: 'POST',
    body: JSON.stringify({
      purpose: 'MEMBER_PROFILE_IMAGE',
      contentType: file.type,
      sizeBytes: file.size,
    }),
  })

  const response = await fetch(issued.uploadUrl, {
    method: 'PUT',
    headers: issued.headers,
    body: file,
  })
  if (!response.ok) throw new Error('이미지를 업로드하지 못했습니다.')

  return `${publicBaseUrl}/${issued.objectKey}`
}
