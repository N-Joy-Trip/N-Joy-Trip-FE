import { apiBaseUrl, apiRequest } from '../api/client'

export type ChatMessage = {
  id: number
  question: string
  answer: string | null
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
}

type ChatPage = { content: ChatMessage[]; nextCursor: number | null; hasNext: boolean }
type ChatResult = Pick<ChatMessage, 'answer' | 'status'> & { messageId: number }
type ChatProgress = { messageId: number; attempt: number; answer: string }

function messagesPath(planId: number) {
  return `/api/trips/plans/${planId}/chat/messages`
}

export function loadChatMessages(planId: number, signal: AbortSignal, before?: number) {
  const query = before === undefined ? '' : `?before=${before}`
  return apiRequest<ChatPage>(messagesPath(planId) + query, { signal })
}

export function postChatMessage(planId: number, message: string, signal: AbortSignal) {
  return apiRequest<ChatMessage>(messagesPath(planId), {
    method: 'POST', body: JSON.stringify({ message }), signal,
  })
}

export function waitForChatAnswer(planId: number, messageId: number, signal: AbortSignal,
  onUpdate: (result: ChatResult) => void, onError: () => void) {
  const path = `${messagesPath(planId)}/${messageId}`
  let source: EventSource | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let latestAttempt = 0

  function connect() {
    if (signal.aborted) return
    const stream = new EventSource(`${apiBaseUrl}${path}/events`, { withCredentials: true })
    source = stream
    stream.addEventListener('partial', (event: MessageEvent<string>) => {
      if (signal.aborted) return
      const progress = JSON.parse(event.data) as ChatProgress
      if (progress.attempt < latestAttempt) return
      latestAttempt = progress.attempt
      onUpdate({
        messageId: progress.messageId,
        status: progress.answer ? 'PROCESSING' : 'PENDING',
        answer: progress.answer,
      })
    })
    stream.addEventListener('answer', (event: MessageEvent<string>) => {
      if (!signal.aborted) finish(JSON.parse(event.data) as ChatResult)
    })
    stream.onerror = async () => {
      stream.close()
      if (signal.aborted) return
      try {
        const message = await apiRequest<ChatMessage>(path, { signal })
        if (signal.aborted) return
        if (message.status === 'COMPLETED' || message.status === 'FAILED') {
          finish({ messageId, status: message.status, answer: message.answer })
          return
        }
        retry = setTimeout(connect, 1500)
      } catch {
        if (signal.aborted) return
        signal.removeEventListener('abort', close)
        onError()
      }
    }
  }

  function finish(result: ChatResult) {
    close()
    signal.removeEventListener('abort', close)
    onUpdate(result)
  }

  function close() {
    source?.close()
    clearTimeout(retry)
  }

  if (signal.aborted) return
  signal.addEventListener('abort', close, { once: true })
  connect()
}
