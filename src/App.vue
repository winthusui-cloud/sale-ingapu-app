<script setup>
import { ref, watchEffect } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const showNavigation = ref(false)

watchEffect(() => {
  // ၁။ လက်ရှိရောက်နေတဲ့ Page က '/login' လားဆိုတာ စစ်မယ်
  const isLoginPage = route.path === '/login';// || route.path === '/'; 
  
  // ၂။ User Name ရှိမရှိ စစ်မယ်
  const hasUser = localStorage.getItem('userName');

  // Login Page မဟုတ်ဘူးဆိုရင်နဲ့ User ရှိနေရင် Tab Bar ကို ပြမယ်
  if (!isLoginPage && hasUser) {
    showNavigation.value = true
  } else {
    showNavigation.value = false
  }
})
</script>
<template>
  <router-view />

  <nav v-if="showNavigation" class="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-slate-100 flex justify-around py-1.5 pb-safe z-50 max-w-md mx-auto shadow-sm">
    
    <router-link to="/" class="flex flex-col items-center px-2 py-1 group transition-all" active-class="active-tab" exact>
      <div class="p-1.5 rounded-xl group-[.active-tab]:bg-blue-50 transition-colors">
        <span class="text-lg">📊</span>
      </div>
      <span class="text-[8px] font-black uppercase tracking-tighter text-slate-400 group-[.active-tab]:text-blue-800">Stats</span>
    </router-link>
    
    <router-link to="/home" class="flex flex-col items-center px-2 py-1 group transition-all" active-class="active-tab">
      <div class="p-1.5 rounded-xl group-[.active-tab]:bg-blue-50 transition-colors">
        <span class="text-lg">🛒</span>
      </div>
      <span class="text-[8px] font-black uppercase tracking-tighter text-slate-400 group-[.active-tab]:text-blue-800">Sales</span>
    </router-link>

    <router-link to="/customers" class="flex flex-col items-center px-2 py-1 group transition-all" active-class="active-tab">
      <div class="p-1.5 rounded-xl group-[.active-tab]:bg-blue-50 transition-colors">
        <span class="text-lg">👥</span>
      </div>
      <span class="text-[8px] font-black uppercase tracking-tighter text-slate-400 group-[.active-tab]:text-blue-800">Customers</span>
    </router-link>

    <router-link to="/invoices" class="flex flex-col items-center px-2 py-1 group transition-all" active-class="active-tab">
      <div class="p-1.5 rounded-xl group-[.active-tab]:bg-blue-50 transition-colors">
        <span class="text-lg">📄</span>
      </div>
      <span class="text-[8px] font-black uppercase tracking-tighter text-slate-400 group-[.active-tab]:text-blue-800">Invoices</span>
    </router-link>

    <router-link to="/stock-issue" class="flex flex-col items-center px-2 py-1 group transition-all" active-class="active-tab">
      <div class="p-1.5 rounded-xl group-[.active-tab]:bg-blue-50 transition-colors">
        <span class="text-lg">📦</span>
      </div>
      <span class="text-[8px] font-black uppercase tracking-tighter text-slate-400 group-[.active-tab]:text-blue-800">Stock</span>
    </router-link>
  </nav>
</template>

<style>
/* Active ဖြစ်နေတဲ့ Link အရောင်ပြောင်းရန် */
.router-link-active span {
  color: #1e40af; /* blue-800 */
}
</style>