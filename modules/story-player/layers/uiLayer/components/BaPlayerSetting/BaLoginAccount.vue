<script setup lang="ts">
import { safeStorage } from "../../../../../../shared/safeStorage.js";
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { loginEnabled, mountAccountManager } from "@private-auth/client";
import { getApiUrl } from "../../../../../../shared/utils";

const username = ref("sensei");
const authenticated = ref(false);
const managerOpen = ref(false);
const managerHost = ref<HTMLElement | null>(null);
let disposeManager: (() => void) | null = null;

function readUsername() {
  try {
    username.value = safeStorage.getItem("ba-story-user-name") || "sensei";
  } catch {
    username.value = "sensei";
  }
}

function publishAuthState(value: boolean) {
  authenticated.value = value;
  window.dispatchEvent(new CustomEvent("ba-story-account-auth-change", { detail: { authenticated: value } }));
}

function updateUsername(value: string) {
  username.value = value;
  try {
    safeStorage.setItem("ba-story-user-name", value);
  } catch {}
  window.dispatchEvent(new CustomEvent("ba-story-user-name-change", { detail: value }));
}

function handleUsernameInput(event: Event) {
  const target = event.target;
  if (target instanceof HTMLInputElement) updateUsername(target.value);
}

async function loadSession() {
  if (!loginEnabled) { publishAuthState(false); return; }
  try {
    const response = await fetch(getApiUrl("api/auth/session"), { credentials: "include", cache: "no-store" });
    if (!response.ok) throw new Error("session unavailable");
    const data = await response.json();
    publishAuthState(Boolean(data.authenticated));
  } catch {
    publishAuthState(false);
  }
}

async function openManager() {
  managerOpen.value = true;
  await nextTick();
  if (!managerHost.value || disposeManager) return;
  disposeManager = mountAccountManager(managerHost.value, {
    onClose: closeManager,
    onAuthChange: publishAuthState
  });
}

function closeManager() {
  disposeManager?.();
  disposeManager = null;
  managerOpen.value = false;
}

onMounted(() => {
  readUsername();
  void loadSession();
});

onBeforeUnmount(() => {
  closeManager();
});
</script>

<template>
  <div class="ba-login-account-page">
    <div class="ba-login-account-section">
      <label class="ba-login-account-label" for="ba-login-account-username">自定义用户名</label>
      <input
        id="ba-login-account-username"
        class="ba-login-account-input"
        type="text"
        maxlength="40"
        autocomplete="off"
        :value="username"
        placeholder="请输入剧情播放器显示的用户名"
        @input="handleUsernameInput"
      />
    </div>
    <button class="ba-login-account-manage" type="button" @click="openManager">账号管理</button>
    <p v-if="!loginEnabled" class="ba-login-account-note">公开版本不提供账号登录服务，其他功能不受影响。</p>
    <Teleport to="body">
      <div v-if="managerOpen" class="ba-login-account-overlay" @click.self="closeManager">
        <div ref="managerHost" class="ba-login-account-manager-host"></div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.ba-login-account-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  height: 100%;
  padding: 14px 16px;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.94);
}

.ba-login-account-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ba-login-account-label {
  color: #33485a;
  font-size: 14px;
  font-weight: 700;
}

.ba-login-account-input {
  width: 100%;
  height: 38px;
  padding: 0 11px;
  border: 1px solid #c9dbe6;
  border-radius: 3px;
  outline: none;
  background: #fff;
  color: #253b4b;
  font: inherit;
  box-sizing: border-box;
}

.ba-login-account-input:focus {
  border-color: #56a9d2;
  box-shadow: 0 0 0 2px rgba(86, 169, 210, 0.12);
}

.ba-login-account-manage {
  height: 40px;
  border: 1px solid #9ccfe7;
  border-radius: 3px;
  background: #dff3ff;
  color: #075a83;
  font-size: 14px;
  font-weight: 700;
}

.ba-login-account-note {
  margin: -8px 0 0;
  color: #687d8c;
  font-size: 12px;
  line-height: 1.5;
}

.ba-login-account-overlay {
  position: fixed;
  z-index: 2147483003;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 14px;
  box-sizing: border-box;
  background: rgba(18, 28, 42, 0.24);
  backdrop-filter: blur(2px);
}

.ba-login-account-manager-host {
  width: min(440px, 100%);
}

:global(.ba-private-auth-disabled) {
  width: min(420px, calc(100vw - 28px));
  padding: 24px;
  border-radius: 10px;
  background: #fff;
  color: #263746;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
  box-sizing: border-box;
  text-align: center;
}

:global(.ba-private-auth-disabled h3) {
  margin: 0 0 12px;
  font-size: 17px;
}

:global(.ba-private-auth-disabled p) {
  margin: 0 0 20px;
  color: #667785;
  font-size: 13px;
  line-height: 1.7;
}

:global(.ba-private-auth-disabled button) {
  width: 100%;
  height: 40px;
  border: 0;
  border-radius: 5px;
  background: #2775a8;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}
</style>
