<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { API_URL } from '@/constants/config'

const router = useRouter()

// --- States ---
const username = ref('')
const password = ref('')
const loading = ref(false)

const handleLogin = async () => {
  if (!username.value || !password.value) return

  loading.value = true
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'login',
        username: username.value,
        password: password.value
      })
    })

    const res = await response.json()

    if (res.result === "success") {
      // ၁။ Data သိမ်းဆည်းခြင်း (LocalStorage သုံးမည်)
      localStorage.setItem('userName', res.user.name)
      localStorage.setItem('displayName', res.user.displayname || res.user.name)
      localStorage.setItem('userPosition', res.user.position || 'Sales Executive')
      localStorage.setItem('userRoute', res.user.route || '')
      
      // ၂။ Home Page သို့ သွားမည်
      router.push('/')
      // တစ်ခါတစ်ရံ State တွေ ချက်ချင်း Update ဖြစ်အောင် window.location.href = '/' ကိုလည်း သုံးနိုင်သည်
    } else {
      window.alert(res.message || "Username သို့မဟုတ် Password မှားနေပါသည်")
    }
  } catch (error) {
    console.error("Login Error:", error)
    window.alert("ချိတ်ဆက်မှု အဆင်မပြေပါ။ အင်တာနက် စစ်ဆေးပါ")
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col justify-center px-6 bg-green-50">
    <div class="bg-white p-8 rounded-3xl shadow-xl border border-green-100 max-w-md w-full mx-auto">
      <h1 class="text-3xl font-black text-center mb-8 text-green-800 uppercase tracking-tight">
        Sales App <br/> <span class="text-lg font-bold">Login ဝင်ရန်</span>
      </h1>

      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold text-green-700 uppercase mb-1 ml-1">Username</label>
          <input 
            v-model="username"
            type="text" 
            placeholder="Username ရိုက်ထည့်ပါ" 
            class="w-full p-4 bg-slate-50 border border-green-100 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition-all"
            auto-capitalize="none"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-green-700 uppercase mb-1 ml-1">Password</label>
          <input 
            v-model="password"
            type="password" 
            placeholder="Password ရိုက်ထည့်ပါ" 
            class="w-full p-4 bg-slate-50 border border-green-100 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition-all"
          />
        </div>

        <button 
          @click="handleLogin" 
          :disabled="loading"
          class="w-full bg-green-700 text-white p-4 rounded-2xl font-bold text-lg shadow-lg active:scale-95 disabled:bg-slate-300 transition-all flex justify-center items-center"
        >
          <div v-if="loading" class="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
          <span v-else>Login ဝင်မည်</span>
        </button>
      </div>

      <p class="text-center mt-8 text-slate-400 text-xs">
        © 2026 Sales Management System
      </p>
    </div>
  </div>
</template>
