export type ChatTurn = {
  id: number
  question: string
  answer?: string
}

type Conversation = { turns: ChatTurn[]; pending: boolean }
const conversations = new Map<string, Conversation>()

export function getConversation(memberId: number, planId: number) {
  const key = `${memberId}:${planId}`
  let conversation = conversations.get(key)
  if (!conversation) {
    conversation = { turns: [], pending: false }
    conversations.set(key, conversation)
  }
  return conversation
}

export async function mockChatReply() {
  await new Promise<void>((resolve) => setTimeout(resolve, 850))
  return '여행지의 운영시간과 이동 시간을 확인하고, 가까운 장소끼리 묶어서 일정을 짜 보세요.'
}
