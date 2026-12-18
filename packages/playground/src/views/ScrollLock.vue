<script setup lang="ts">
import { ref } from 'vue';

const scrollLock = ref(true);
const dialogOpen = ref(false);
const drawerOpen = ref(false);
</script>

<template>
  <section class="pa-6">
    <h1>Scroll Lock</h1>
    <p class="mt-2">
      아래 예제로 스크롤한 뒤 다이얼로그나 드로어를 열고, 배경에서 휠 또는 터치로 스크롤해 보세요.
    </p>

    <div class="scroll-lock-track" aria-hidden="true"></div>

    <y-card>
      <y-card-body class="d-flex flex-column gap-3">
        <y-checkbox v-model="scrollLock" label="배경 스크롤 잠금" />
        <div class="d-flex flex-wrap gap-2">
          <y-button @click="dialogOpen = true">다이얼로그 열기</y-button>
          <y-button @click="drawerOpen = true">드로어 열기</y-button>
        </div>
        <p>잠금을 켜면 배경이 고정되고, 마지막 잠금이 풀리면 잠그기 전 스크롤 위치로 돌아갑니다.</p>
      </y-card-body>
    </y-card>

    <div class="scroll-lock-track scroll-lock-track--bottom" aria-hidden="true"></div>

    <y-dialog
      v-model="dialogOpen"
      :scroll-lock="scrollLock"
      aria-label="스크롤 잠금 다이얼로그"
      width="420"
      max-width="calc(100vw - 32px)"
    >
      <y-card>
        <y-card-header>스크롤 잠금 다이얼로그</y-card-header>
        <y-card-body>
          <y-checkbox v-model="scrollLock" label="배경 스크롤 잠금" />
          <p class="mt-2">잠금을 켠 채 드로어를 겹쳐 열어 보세요. 드로어만 닫으면 잠금이 유지됩니다.</p>
        </y-card-body>
        <y-card-footer class="d-flex flex-wrap gap-2">
          <y-button @click="drawerOpen = true">겹쳐서 드로어 열기</y-button>
          <y-button @click="dialogOpen = false">다이얼로그 닫기</y-button>
        </y-card-footer>
      </y-card>
    </y-dialog>

    <y-drawer
      v-model="drawerOpen"
      :scroll-lock="scrollLock"
      :content-props="{ 'aria-label': '스크롤 잠금 드로어', 'aria-modal': 'true' }"
      role="dialog"
      width="320"
      max-width="100vw"
    >
      <y-card>
        <y-card-header>스크롤 잠금 드로어</y-card-header>
        <y-card-body>
          <y-checkbox v-model="scrollLock" label="배경 스크롤 잠금" />
        </y-card-body>
        <y-card-footer>
          <y-button @click="drawerOpen = false">드로어 닫기</y-button>
        </y-card-footer>
      </y-card>
    </y-drawer>
  </section>
</template>

<style scoped>
.scroll-lock-track {
  min-height: 45vh;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0 47px,
    rgba(var(--y-theme-on-background-rgb), 0.14) 47px 48px
  );
}

.scroll-lock-track--bottom {
  min-height: 100vh;
}
</style>
