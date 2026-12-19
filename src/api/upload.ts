import { apiRequest } from './client'

type PresignedIssue = {
  objectKey: string
  uploadUrl: string
  headers: Record<string, string>
}

type ImagePurpose = 'MEMBER_PROFILE_IMAGE' | 'ATTRACTION_IMAGE' | 'ARTICLE_IMAGE'

export async function uploadImage(file: File, purpose: ImagePurpose): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 2 * 1024 * 1024) {
    throw new Error('JPG, PNG, WebP 이미지만 2MB 이하로 선택해 주세요.')
  }
  const publicBaseUrl = import.meta.env.VITE_MEDIA_PUBLIC_BASE_URL?.replace(/\/$/, '')
  if (!publicBaseUrl) throw new Error('이미지 주소가 설정되지 않았습니다.')

  const issued = await apiRequest<PresignedIssue>('/api/file/presigned-keys', {
    method: 'POST',
    body: JSON.stringify({
      purpose,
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

export function uploadProfileImage(file: File): Promise<string> {
  return uploadImage(file, 'MEMBER_PROFILE_IMAGE')
}
