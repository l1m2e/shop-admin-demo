<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Label } from 'reka-ui'
import { IconBox } from '@/components/icons'
import { getErrorMessage, login, unwrapData } from '@/lib/api'
import { setSession } from '@/lib/auth'

const router = useRouter()
const route = useRoute()

const username = ref('admin')
const password = ref('admin123')
const error = ref('')
const submitting = ref(false)

async function onSubmit(): Promise<void> {
  submitting.value = true
  error.value = ''
  try {
    const data = unwrapData(await login({ body: { username: username.value, password: password.value } }))
    setSession(data.token, data.user)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    await router.replace(redirect)
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <form class="login-card" @submit.prevent="onSubmit">
      <div class="login-brand">
        <span class="login-mark" aria-hidden="true"><IconBox :size="20" /></span>
        <span>
          <span class="login-title">shop-admin</span>
          <span class="login-subtitle">电商运营管理后台</span>
        </span>
      </div>

      <div class="field">
        <Label for="username">用户名</Label>
        <input id="username" v-model="username" class="input" type="text" autocomplete="username" required />
      </div>
      <div class="field">
        <Label for="password">密码</Label>
        <input id="password" v-model="password" class="input" type="password" autocomplete="current-password" required />
      </div>

      <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>

      <button type="submit" class="btn btn-primary login-submit" :disabled="submitting">
        {{ submitting ? '登录中…' : '登录' }}
      </button>
      <p class="hint login-hint">演示账号：admin / admin123 · operator / op123</p>
    </form>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  place-items: center;
  min-height: 100vh;
  padding: var(--space-6);
}

.login-card {
  width: min(380px, 100%);
  padding: var(--space-7) var(--space-6) var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.login-mark {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: #fff;
}

.login-title {
  display: block;
  font-size: var(--font-size-lg);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.login-subtitle {
  display: block;
  font-size: var(--font-size-sm);
  color: var(--text-tertiary);
}

.login-submit {
  width: 100%;
  margin-top: var(--space-2);
}

.login-hint {
  margin-top: var(--space-4);
  text-align: center;
}
</style>
