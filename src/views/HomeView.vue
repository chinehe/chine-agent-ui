<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="home">
    <h1>ChineHe Agent</h1>
    <p>欢迎使用。</p>
    <RouterLink to="/login">登录</RouterLink>
  </main>
</template>

<style scoped>
.home {
  max-width: 640px;
  margin: 10vh auto;
  padding: 0 1.5rem;
}
</style>
