<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { API_URL } from '@/constants/config'

const router = useRouter()

// --- States ---
const customers = ref([])
const search = ref('')
const isLoading = ref(true)

// --- Customer အသစ်သွင်းရန် States ---
const isAddModalVisible = ref(false)

// localStorage ကနေ userName ကို ယူမယ်
const storedUserName = localStorage.getItem('userName') || '';

const newCustomer = ref({
  customerName: '',
  phone: '',
  route: storedUserName // ဒီမှာ အလိုအလျောက် Username ထည့်ပေးထားပါမယ်
});

const isSubmitting = ref(false)

// ၁။ Google Sheet ကနေ Customer စာရင်းယူမယ် (Caching System)
// ၁။ Google Sheet ကနေ Customer စာရင်းယူမယ်
const fetchCustomers = async (isManualRefresh = false) => {
  const CACHE_KEY = 'sales_app_customers';
  
  // (က) Manual Refresh နှိပ်ရင် Loading ပြမယ်၊ Cache ကို လျစ်လျူရှုမယ်
  if (isManualRefresh) {
    isLoading.value = true;
    console.log("Manual refreshing...");
  } else {
    // ပုံမှန်ဖွင့်ရင် Cache ရှိရင် အရင်ပြမယ်
    const cachedCustomers = localStorage.getItem(CACHE_KEY);
    if (cachedCustomers) {
      customers.value = JSON.parse(cachedCustomers);
      isLoading.value = false;
    }
  }

  // (ခ) API ကနေ ဒေတာအသစ် လှမ်းယူမယ်
  const scriptUrl = `${API_URL}?action=getCustomers`;
  
  try {
    const response = await fetch(scriptUrl);
    if (!response.ok) throw new Error('Network response was not ok');
    
    const data = await response.json();
    
    // ဒေတာအသစ်ရရင် State ရော Cache ပါ Update လုပ်မယ်
    customers.value = data;
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    console.log("Data updated from server");
  } catch (error) {
    console.error("Refresh Error:", error);
    if (isManualRefresh) alert("အင်တာနက်ချိတ်ဆက်မှု စစ်ဆေးပါ");
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchCustomers()
})

// ၂။ ရှာဖွေခြင်း Logic
const filteredCustomers = computed(() => {
  return customers.value.filter(c => 
    c.CustomerName?.toLowerCase().includes(search.value.toLowerCase())
  )
})

// ၃။ Customer ရွေးချယ်ပြီး Sales Page ကို သွားခြင်း
const selectCustomer = (item) => {
  router.push({
    path: "/home",
    query: { 
      name: item.CustomerName, 
      phone: item.Phone 
    }
  })
}

// ၄။ Customer အသစ်သွင်းရန်
const handleAddCustomer = async () => {
  if (!newCustomer.value.name || !newCustomer.value.phone) {
    return alert("နာမည်နှင့် ဖုန်းနံပါတ် ဖြည့်ပေးပါ")
  }

  try {
    isSubmitting.value = true
    
    await fetch(API_URL, {
      method: 'POST',
      mode: 'no-cors', 
      body: JSON.stringify({
        action: 'addCustomer',
        customerName: newCustomer.value.name,
        phone: newCustomer.value.phone,
        route: newCustomer.value.route
      })
    })

    alert("Customer အသစ် သိမ်းဆည်းပြီးပါပြီ")
    isAddModalVisible.value = false
    newCustomer.value = { name: '', phone: '', route: 'Way 1' }
    await fetchCustomers()
  } catch (error) {
    alert("Error: " + error.message)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="max-w-md mx-auto bg-slate-50 min-h-screen pb-24 font-sans text-sm">
    <header class="bg-white p-4 flex justify-between items-center shadow-sm sticky top-0 z-20">
      <h1 class="text-lg font-black text-blue-800">ဖောက်သည်များ</h1>
      <div class="flex gap-3">
        <button @click="fetchCustomers(true)" class="text-blue-600 p-1 active:rotate-180 transition-all">🔄</button>
        <button @click="isAddModalVisible = true" 
          class="bg-blue-700 text-white px-4 py-2 rounded-xl text-[11px] font-black shadow-lg shadow-blue-900/20 active:scale-95 transition-all uppercase tracking-tighter">
          + အသစ်ထည့်
        </button>
      </div>
    </header>

    <main class="p-4 space-y-4">
      <div class="relative">
        <span class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
        <input 
          v-model="search"
          type="text" 
          placeholder="နာမည်ဖြင့်ရှာရန်..." 
          class="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-11 pr-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      <div v-if="isLoading" class="flex flex-col items-center justify-center py-20">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-700"></div>
      </div>

      <div v-else class="space-y-2.5">
        <div 
          v-for="(item, index) in filteredCustomers" 
          :key="index"
          @click="selectCustomer(item)"
          class="bg-white p-4 rounded-2xl border border-slate-100 flex items-center shadow-sm active:bg-blue-50 transition-all cursor-pointer group"
        >
          <div class="w-11 h-11 bg-blue-50 border border-blue-100 rounded-full flex items-center justify-center text-blue-700 font-black text-base mr-4 uppercase">
            {{ item.CustomerName?.charAt(0) }}
          </div>
          <div class="flex-1">
            <p class="font-black text-slate-800 text-sm leading-tight">{{ item.CustomerName }}</p>
            <p class="text-[11px] font-bold text-slate-400 mt-0.5 tracking-tight">{{ item.Phone }}</p>
          </div>
          <span class="text-slate-300 group-hover:text-blue-500 transition-colors">❯</span>
        </div>

        <div v-if="filteredCustomers.length === 0" class="text-center py-10">
          <p class="text-[11px] font-bold text-slate-400 uppercase tracking-widest italic">ရှာမတွေ့ပါ...</p>
        </div>
      </div>
    </main>

    <div v-if="isAddModalVisible" class="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-6 z-50 backdrop-blur-sm">
      <div class="bg-white w-full max-w-xs rounded-[2.5rem] p-8 space-y-5 shadow-2xl relative">
        <button @click="isAddModalVisible = false" class="absolute right-8 top-8 text-slate-300 hover:text-slate-500 text-xl font-bold">✕</button>
        
        <h2 class="text-xl font-black text-slate-800 tracking-tight border-b pb-2">အသစ်ထည့်ရန်</h2>

        <div class="space-y-4">
          <div class="flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-4 py-4 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
            <span class="mr-3 text-lg opacity-40">👤</span>
            <input v-model="newCustomer.name" placeholder="နာမည်" class="bg-transparent w-full outline-none text-sm font-bold" />
          </div>

          <div class="flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-4 py-4 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
            <span class="mr-3 text-lg opacity-40">📞</span>
            <input v-model="newCustomer.phone" type="tel" placeholder="ဖုန်းနံပါတ်" class="bg-transparent w-full outline-none text-sm font-bold" />
          </div>

          <div class="flex items-center bg-indigo-50 border border-indigo-100 rounded-2xl px-4 py-4">
            <span class="mr-3 text-lg opacity-40">📍</span>
            <input v-model="newCustomer.route" readonly class="bg-transparent w-full outline-none text-sm font-black text-indigo-800 cursor-not-allowed" />
            <span class="text-[9px] font-bold text-indigo-400 uppercase ml-2 tracking-tighter">Route</span>
          </div>
        </div>

        <button @click="handleAddCustomer" :disabled="isSubmitting"
          class="w-full bg-blue-800 text-white py-5 rounded-[1.5rem] font-black text-sm tracking-widest uppercase shadow-xl shadow-blue-900/20 active:scale-95 transition-all">
          {{ isSubmitting ? 'သိမ်းဆည်းနေပါသည်...' : 'အတည်ပြုမည်' }}
        </button>
      </div>
    </div>
  </div>
</template>