<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';

const pageSize = 12;
const catalog = ['사과', '바나나', '포도'].flatMap((fruit) =>
  Array.from({ length: 24 }, (_, index) => ({
    value: `${fruit}-${index + 1}`,
    text: `${fruit} ${index + 1}`,
  })),
);

const selected = shallowRef<string | null>(null);
const opened = shallowRef(false);
const search = ref('');
const query = computed(() => search.value.trim());
const items = shallowRef<typeof catalog>([]);
const nextCursor = shallowRef<number | null>(null);
const searchLoading = shallowRef(false);
let requestId = 0;

async function searchMockApi(term: string, cursor: number) {
  await new Promise<void>((resolve) => setTimeout(resolve, 300));

  const matches = catalog.filter((item) => item.text.includes(term));
  const end = cursor + pageSize;
  return {
    items: matches.slice(cursor, end),
    nextCursor: end < matches.length ? end : null,
  };
}

async function loadPage(term: string, cursor: number) {
  const id = ++requestId;
  searchLoading.value = true;
  const page = await searchMockApi(term, cursor);
  if (id !== requestId) return;

  items.value = cursor === 0 ? page.items : [...items.value, ...page.items];
  nextCursor.value = page.nextCursor;
  searchLoading.value = false;
}

watch([opened, query], ([isOpened, term], [wasOpened], onCleanup) => {
  items.value = [];
  nextCursor.value = null;
  searchLoading.value = isOpened;
  if (!isOpened) return;

  const timer = setTimeout(() => void loadPage(term, 0), wasOpened ? 200 : 0);
  onCleanup(() => {
    clearTimeout(timer);
    requestId++;
  });
});

function loadNextPage() {
  const cursor = nextCursor.value;
  if (!opened.value || searchLoading.value || cursor === null) return;
  void loadPage(query.value, cursor);
}
</script>

<template>
  <div>
    <y-combobox
      v-model="selected"
      v-model:search="search"
      v-model:opened="opened"
      :items="items"
      :has-more="nextCursor !== null"
      :search-loading="searchLoading"
      label="서버 검색 (Mock API)"
      placeholder="사과, 바나나, 포도"
      helper-text="과일 이름을 입력하고 목록 끝까지 스크롤하세요."
      disable-filter
      separate-search
      enable-clear
      @load-more="loadNextPage"
    />
    <p class="mt-2">
      불러온 항목 {{ items.length }}개 · 선택값 {{ selected ?? '없음' }}
    </p>
  </div>
</template>
