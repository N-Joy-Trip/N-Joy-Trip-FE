<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { uploadImage } from '../api/upload'
import {
  createAttraction, deleteAttraction, getAttraction, loadAttractionPage, updateAttraction,
  type AttractionInput, type AttractionType,
} from '../places/attractions'
import type { Place } from '../places/place'

const types: Exclude<AttractionType, 'FESTIVAL'>[] = [
  'TOURIST_SPOT', 'CULTURAL_FACILITY', 'LEISURE_SPORTS',
  'ACCOMMODATION', 'SHOPPING', 'RESTAURANT',
]
const typeLabels: Record<Exclude<AttractionType, 'FESTIVAL'>, string> = {
  TOURIST_SPOT: '관광지',
  CULTURAL_FACILITY: '문화시설',
  LEISURE_SPORTS: '레포츠',
  ACCOMMODATION: '숙박',
  SHOPPING: '쇼핑',
  RESTAURANT: '음식점',
}
const places = ref<Place[]>([])
const nextCursor = ref<number | null>(null)
const hasNext = ref(true)
const editingId = ref<number | null>(null)
const busy = ref(false)
const uploadsPending = ref(0)
const error = ref('')
const message = ref('')
const form = ref<AttractionInput>(emptyForm())

function emptyForm(): AttractionInput {
  return {
    contentId: null, name: '', description: null, imageUrl: null,
    type: 'TOURIST_SPOT', latitude: 37.5665, longitude: 126.978,
    address: '', operatingHours: null, closedDays: null, phoneNumber: null,
    parkingAvailable: null, articles: [],
  }
}

function resetForm() {
  editingId.value = null
  form.value = emptyForm()
  error.value = ''
}

function optional(value: string | null): string | null {
  return value?.trim() || null
}

async function selectPhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const currentForm = form.value
  uploadsPending.value++
  error.value = ''
  try {
    const url = await uploadImage(file, 'ATTRACTION_IMAGE')
    if (form.value === currentForm) form.value.imageUrl = url
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '사진을 업로드하지 못했습니다.'
  } finally {
    uploadsPending.value--
  }
}

async function selectArticlePhoto(event: Event, index: number) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const article = form.value.articles[index]
  if (!file || !article) return
  uploadsPending.value++
  error.value = ''
  try {
    const url = await uploadImage(file, 'ARTICLE_IMAGE')
    if (form.value.articles.includes(article)) article.imageUrl = url
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '기사 사진을 업로드하지 못했습니다.'
  } finally {
    uploadsPending.value--
  }
}

async function loadMore() {
  if (busy.value || !hasNext.value) return
  busy.value = true
  error.value = ''
  try {
    const page = await loadAttractionPage(nextCursor.value, '')
    places.value.push(...page.places)
    nextCursor.value = page.nextCursor
    hasNext.value = page.hasNext
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '관광지를 불러오지 못했습니다.'
  } finally {
    busy.value = false
  }
}

async function edit(id: string) {
  error.value = ''
  try {
    const attraction = await getAttraction(id)
    editingId.value = attraction.id
    const { id: _id, ...input } = attraction
    form.value = { ...input, articles: input.articles.map((article) => ({ ...article })) }
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '관광지를 불러오지 못했습니다.'
  }
}

async function reload() {
  places.value = []
  nextCursor.value = null
  hasNext.value = true
  await loadMore()
}

async function save() {
  if (uploadsPending.value) return
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const input: AttractionInput = {
      ...form.value,
      contentId: optional(form.value.contentId),
      imageUrl: optional(form.value.imageUrl),
      description: optional(form.value.description),
      operatingHours: optional(form.value.operatingHours),
      closedDays: optional(form.value.closedDays),
      phoneNumber: optional(form.value.phoneNumber),
    }
    if (editingId.value === null) {
      await createAttraction(input)
    } else {
      await updateAttraction(editingId.value, input)
    }
    resetForm()
    busy.value = false
    await reload()
    message.value = '저장했어요.'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '저장하지 못했습니다.'
  } finally {
    busy.value = false
  }
}

async function remove(id: string) {
  if (!window.confirm('관광지를 삭제할까요?')) return
  busy.value = true
  error.value = ''
  try {
    await deleteAttraction(Number(id))
    resetForm()
    busy.value = false
    await reload()
    message.value = '삭제했어요.'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '삭제하지 못했습니다.'
  } finally {
    busy.value = false
  }
}

onMounted(loadMore)
</script>

<template>
  <main class="attraction-admin">
    <header class="page-header">
      <div>
        <RouterLink class="back-link" :to="{ name: 'my-page' }">← 마이페이지</RouterLink>
        <p class="eyebrow">N-JOY TRIP · CONTENT MANAGEMENT</p>
        <h1>관광지 관리</h1>
        <p class="intro">여행지 정보와 관련 기사를 등록하고 관리하세요.</p>
      </div>
      <button class="new-button" type="button" @click="resetForm">＋ 새 관광지</button>
    </header>

    <div class="workspace">
      <section class="list-card" aria-label="등록된 관광지">
        <div class="section-heading">
          <div>
            <span class="section-kicker">DESTINATIONS</span>
            <h2>등록된 관광지 <span class="count">{{ places.length }}</span></h2>
          </div>
        </div>
        <div v-if="!places.length" class="empty-state">
          <span class="empty-icon" aria-hidden="true">⌁</span>
          <strong>아직 등록된 관광지가 없어요</strong>
          <p>오른쪽 입력란에서 첫 관광지를 등록해 보세요.</p>
        </div>
        <ul v-else class="place-list">
          <li v-for="place in places" :key="place.id" :class="{ selected: editingId === Number(place.id) }">
            <span class="place-icon" aria-hidden="true">⌖</span>
            <div class="place-copy">
              <strong>{{ place.name }}</strong>
              <small>{{ place.area }}</small>
            </div>
            <div class="place-actions">
              <button type="button" :disabled="busy" :aria-label="place.name + ' 수정'" @click="edit(place.id)">수정</button>
              <button class="danger-link" type="button" :disabled="busy" :aria-label="place.name + ' 삭제'" @click="remove(place.id)">삭제</button>
            </div>
          </li>
        </ul>
        <div v-if="hasNext" class="list-footer">
          <button type="button" :disabled="busy" @click="loadMore">{{ busy ? '불러오는 중…' : '관광지 더 보기 ↓' }}</button>
        </div>
      </section>

      <section class="editor-card" aria-label="관광지 입력">
        <div class="section-heading editor-heading">
          <div>
            <span class="section-kicker">{{ editingId === null ? 'NEW DESTINATION' : 'EDIT DESTINATION' }}</span>
            <h2>{{ editingId === null ? '새 관광지 등록' : '관광지 수정' }}</h2>
          </div>
        </div>
        <form @submit.prevent="save">
          <div class="form-section">
            <div class="form-section-title"><span>01</span><h3>기본 정보</h3></div>
            <div class="form-grid">
              <label class="wide">이름 <span class="required">*</span><input v-model="form.name" required maxlength="200" placeholder="관광지 이름을 입력하세요" /></label>
              <label>유형 <span class="required">*</span><select v-model="form.type"><option v-for="type in types" :key="type" :value="type">{{ typeLabels[type] }}</option></select></label>
              <label v-if="editingId === null">콘텐츠 ID <input v-model="form.contentId" maxlength="30" placeholder="선택 사항" /></label>
              <label class="full">설명 <textarea v-model="form.description" rows="4" placeholder="관광지를 소개해 주세요" /></label>
              <div class="full photo-field">
                <span class="field-label">대표 사진</span>
                <div class="photo-upload">
                  <img v-if="form.imageUrl" :src="form.imageUrl" alt="관광지 대표 사진 미리보기" />
                  <div v-else class="photo-placeholder" aria-hidden="true">▧</div>
                  <div class="photo-controls">
                    <strong>{{ uploadsPending ? '사진을 업로드하는 중…' : form.imageUrl ? '사진이 준비됐어요' : '사진을 선택해 주세요' }}</strong>
                    <small>JPG, PNG, WebP · 최대 2MB</small>
                    <div class="photo-buttons">
                      <label class="file-button">{{ form.imageUrl ? '사진 변경' : '사진 선택' }}<input type="file" accept="image/jpeg,image/png,image/webp" :disabled="busy || uploadsPending > 0" @change="selectPhoto" /></label>
                      <button v-if="form.imageUrl" class="remove-photo" type="button" :disabled="busy || uploadsPending > 0" @click="form.imageUrl = null">사진 제거</button>
                    </div>
                  </div>
                </div>
                <label class="url-fallback">이미지 URL 직접 입력<input v-model="form.imageUrl" type="url" placeholder="https://example.com/image.jpg" /></label>
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title"><span>02</span><h3>위치</h3></div>
            <div class="form-grid">
              <label class="full">주소 <span class="required">*</span><input v-model="form.address" required maxlength="500" placeholder="도로명 또는 지번 주소" /></label>
              <label>위도 <span class="required">*</span><input v-model.number="form.latitude" type="number" min="-90" max="90" step="any" required /></label>
              <label>경도 <span class="required">*</span><input v-model.number="form.longitude" type="number" min="-180" max="180" step="any" required /></label>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title"><span>03</span><h3>이용 안내</h3></div>
            <div class="form-grid">
              <label>운영 시간 <input v-model="form.operatingHours" placeholder="예: 09:00–18:00" /></label>
              <label>휴무일 <input v-model="form.closedDays" placeholder="예: 매주 월요일" /></label>
              <label>전화번호 <input v-model="form.phoneNumber" placeholder="예: 02-1234-5678" /></label>
              <label>주차 <select v-model="form.parkingAvailable"><option :value="null">정보 없음</option><option :value="true">가능</option><option :value="false">불가</option></select></label>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title"><span>04</span><h3>관련 기사</h3></div>
            <div v-for="(article, index) in form.articles" :key="index" class="article-row">
              <label>기사 제목 <input v-model="article.title" placeholder="기사 제목" required /></label>
              <label>기사 URL <input v-model="article.url" type="url" placeholder="https://" required /></label>
              <label class="article-photo">사진 <input type="file" accept="image/jpeg,image/png,image/webp" :disabled="busy || uploadsPending > 0" @change="selectArticlePhoto($event, index)" /><small v-if="article.imageUrl">업로드 완료</small></label>
              <button type="button" :aria-label="'기사 ' + (index + 1) + ' 제거'" @click="form.articles.splice(index, 1)">제거</button>
            </div>
            <button class="add-article" type="button" @click="form.articles.push({ title: '', url: '', imageUrl: null, publishedAt: null })">＋ 기사 추가</button>
          </div>

          <div class="form-footer">
            <span>필수 항목은 <b>*</b>로 표시했습니다.</span>
            <div class="form-actions">
              <button v-if="editingId !== null" class="cancel-button" type="button" @click="resetForm">취소</button>
              <button class="save-button" type="submit" :disabled="busy || uploadsPending > 0">{{ uploadsPending ? '사진 업로드 중…' : busy ? '처리 중…' : editingId === null ? '관광지 등록' : '변경사항 저장' }}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
    <p v-if="error" class="notice error" role="alert">{{ error }}</p>
    <p v-if="message" class="notice success" role="status">{{ message }}</p>
  </main>
</template>

<style scoped>
.attraction-admin { height: 100dvh; overflow-y: auto; padding: clamp(1.25rem, 3vw, 3rem); background: var(--canvas); color: var(--text); }
.page-header, .workspace { width: min(100%, 88rem); margin-inline: auto; }
.page-header { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 2rem; }
.back-link { display: inline-block; margin-bottom: 1.5rem; color: var(--text-muted); text-decoration: none; font-size: .875rem; }
.back-link:hover { color: var(--text); }
.eyebrow, .section-kicker { margin: 0 0 .5rem; color: var(--accent-text); font-size: .7rem; font-weight: 800; letter-spacing: .12em; }
h1 { margin: 0; font-size: clamp(2rem, 3vw, 2.75rem); letter-spacing: -.04em; }
.intro { margin: .55rem 0 0; color: var(--text-muted); }
.workspace { display: grid; grid-template-columns: minmax(17rem, 22rem) minmax(0, 1fr); align-items: start; gap: 1.5rem; padding-bottom: 3rem; }
.list-card, .editor-card { min-width: 0; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-panel); background: var(--surface); box-shadow: var(--panel-shadow); }
.section-heading { padding: 1.5rem; border-bottom: 1px solid var(--border); }
.section-heading h2 { margin: 0; font-size: 1.2rem; letter-spacing: -.025em; }
.count { display: inline-grid; min-width: 1.5rem; height: 1.5rem; margin-left: .3rem; place-items: center; border-radius: 2rem; background: var(--accent-subtle); color: var(--accent-text); font-size: .8rem; }
.empty-state { display: grid; justify-items: center; gap: .4rem; padding: 3.5rem 1.25rem; text-align: center; }
.empty-icon { display: grid; width: 3rem; height: 3rem; margin-bottom: .5rem; place-items: center; border-radius: 50%; background: var(--accent-subtle); color: var(--accent-text); font-size: 2rem; }
.empty-state p { margin: 0; color: var(--text-muted); font-size: .875rem; }
.place-list { max-height: min(60vh, 35rem); margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.place-list li { display: flex; align-items: center; gap: .65rem; padding: .8rem 1rem; border-bottom: 1px solid var(--border); }
.place-list li.selected { background: var(--accent-subtle); }
.place-icon { display: grid; width: 2.3rem; height: 2.3rem; flex: none; place-items: center; border-radius: .65rem; background: var(--surface-hover); color: var(--accent-text); font-size: 1.5rem; }
.place-copy { display: grid; min-width: 0; flex: 1; gap: .2rem; }
.place-copy strong, .place-copy small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.place-copy small { color: var(--text-muted); }
.place-actions { display: flex; gap: .25rem; }
.place-actions button { padding: .35rem; border: 0; background: transparent; color: var(--text-muted); font-size: .8rem; white-space: nowrap; }
.place-actions button:hover { color: var(--accent-text); }
.place-actions .danger-link:hover { color: var(--danger-text); }
.list-footer { padding: .8rem; text-align: center; }
.list-footer button { width: 100%; border: 1px solid var(--border); background: var(--surface); }
.form-section { padding: 1.5rem; border-bottom: 1px solid var(--border); }
.form-section-title { display: flex; align-items: center; gap: .6rem; margin-bottom: 1.25rem; }
.form-section-title span { display: grid; width: 1.65rem; height: 1.65rem; place-items: center; border-radius: .45rem; background: var(--accent-subtle); color: var(--accent-text); font-size: .75rem; font-weight: 800; }
.form-section-title h3 { margin: 0; font-size: 1rem; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.form-grid .full { grid-column: 1 / -1; }
.field-label { display: block; margin-bottom: .45rem; font-size: .85rem; font-weight: 650; }
.photo-upload { display: flex; align-items: center; gap: 1rem; padding: .85rem; border: 1px dashed var(--border-strong); border-radius: .7rem; background: var(--surface-field); }
.photo-upload img, .photo-placeholder { width: 6.5rem; height: 6.5rem; flex: none; border-radius: .55rem; object-fit: cover; }
.photo-placeholder { display: grid; place-items: center; background: var(--accent-subtle); color: var(--accent-text); font-size: 2rem; }
.photo-controls { display: grid; justify-items: start; gap: .25rem; }
.photo-buttons { display: flex; align-items: center; gap: .6rem; }
.photo-controls small, .article-photo small { color: var(--text-muted); }
.file-button { position: relative; display: inline-block; overflow: hidden; margin-top: .45rem; padding: .45rem .85rem; border: 1px solid var(--border-strong); border-radius: .5rem; background: var(--surface); cursor: pointer; }
.file-button input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.remove-photo { min-height: 2rem; padding: .35rem; border: 0; background: transparent; color: var(--text-muted); font-size: .8rem; }
.url-fallback { display: block; margin-top: .8rem; color: var(--text-muted); font-size: .8rem; }
label { display: block; color: var(--text); font-size: .85rem; font-weight: 650; }
input, select, textarea { display: block; width: 100%; min-height: 2.75rem; margin-top: .4rem; padding: .65rem .8rem; border: 1px solid var(--border-strong); border-radius: .55rem; outline: none; background: var(--surface-field); color: var(--text); font: inherit; font-weight: 400; }
textarea { resize: vertical; }
input:focus, select:focus, textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-subtle); }
input::placeholder, textarea::placeholder { color: var(--text-muted); opacity: .65; }
.required, .form-footer b { color: var(--danger-text); }
.article-row { display: grid; grid-template-columns: 1fr 1.3fr 1fr auto; align-items: end; gap: .65rem; margin-bottom: .8rem; }
.article-photo input { max-width: 100%; padding: .4rem; font-size: .72rem; }
.article-row button { min-height: 2.75rem; }
.add-article { margin-top: .4rem; border: 1px dashed var(--border-strong); background: transparent; color: var(--accent-text); }
.form-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.25rem 1.5rem; }
.form-footer span { color: var(--text-muted); font-size: .8rem; }
.form-actions { display: flex; gap: .6rem; }
button { min-height: 2.5rem; padding: .45rem .9rem; border-radius: .55rem; color: var(--text); cursor: pointer; }
button:disabled { cursor: wait; opacity: .6; }
.new-button, .save-button { border: 1px solid var(--accent); background: var(--accent); color: white; font-weight: 750; }
.cancel-button { border: 1px solid var(--border-strong); background: var(--surface); }
.notice { position: fixed; right: 1.5rem; bottom: 1.5rem; z-index: 3; max-width: min(24rem, calc(100vw - 3rem)); margin: 0; padding: 1rem 1.25rem; border-radius: .75rem; box-shadow: var(--panel-shadow); }
.notice.error { background: var(--surface); color: var(--danger-text); }
.notice.success { background: var(--surface); color: var(--accent-text); }
@media (max-width: 860px) {
  .workspace { grid-template-columns: 1fr; }
  .place-list { max-height: 18rem; }
}
@media (max-width: 560px) {
  .page-header, .form-footer { align-items: stretch; flex-direction: column; }
  .form-grid, .article-row { grid-template-columns: 1fr; }
  .form-grid .full { grid-column: auto; }
  .form-section { padding: 1.1rem; }
}
</style>
