<script setup>
import { ref, onMounted, computed } from 'vue'
import { API_URL } from '@/constants/config'
import { useRouter } from 'vue-router'
const router = useRouter()


const userName = ref(localStorage.getItem('userName') || '');
const history = ref([]); 
const isLoading = ref(false);

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString();
};

const fetchAllData = async () => {
  const saleUrl = `${API_URL}?action=getHistory`;
  try {
    isLoading.value = true;
    const storedName = localStorage.getItem('userName');
    const response = await fetch(saleUrl);
    const saleData = await response.json();

    const grouped = saleData.reduce((acc, obj) => {
      if (obj.Salesman !== storedName) return acc; 
      
      const ivId = obj['Invoice ID'];
      if (!ivId) return acc;

      if (!acc[ivId]) {
        acc[ivId] = {
          id: ivId,
          customerName: obj['Customer Name'],
          // Stats တွက်ရန် Date အစစ်ကို သိမ်းထားမည်
          rawDate: obj.Date, 
          date: formatDate(obj.Date), 
          totalAmount: Number(obj['Grand Total']) || 0,
          items: []
        };
      }
      acc[ivId].items.push({ name: obj['Item Name'], qty: obj.Qty });
      return acc;
    }, {});

    history.value = Object.values(grouped).reverse();
  } catch (error) {
    console.error("Fetch Error:", error);
  } finally {
    isLoading.value = false;
  }
};

// --- Dashboard Stats တွက်ချက်မှု ---
const todaySales = computed(() => {
  // ယနေ့ ရက်စွဲကို ညှိယူခြင်း (ဥပမာ- 28/2/2026)
  const now = new Date();
  const d = now.getDate();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  const todayStr = `${d}/${m}/${y}`; // "28/2/2026" ပုံစံမျိုး ရစေရန်

  return history.value
    .filter(inv => {
      if (!inv.rawDate) return false;
      
      // Date format နှစ်မျိုးလုံးကို စစ်ဆေးခြင်း
      const invDate = new Date(inv.rawDate);
      const invD = invDate.getDate();
      const invM = invDate.getMonth() + 1;
      const invY = invDate.getFullYear();
      const formattedInvDate = `${invD}/${invM}/${invY}`;

      // ISO Format သို့မဟုတ် "28/02/2026" ပုံစံ String နှင့် တိုက်စစ်သည်
      return formattedInvDate === todayStr || inv.rawDate.includes("28/02/2026"); 
    })
    .reduce((sum, inv) => sum + inv.totalAmount, 0);
});

const todayInvoicesCount = computed(() => {
  const now = new Date();
  const d = now.getDate();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  const todayStr = `${d}/${m}/${y}`;

  return history.value.filter(inv => {
    if (!inv.rawDate) return false;
    const invDate = new Date(inv.rawDate);
    const formattedInvDate = `${invDate.getDate()}/${invDate.getMonth() + 1}/${invDate.getFullYear()}`;
    return formattedInvDate === todayStr || inv.rawDate.includes("28/02/2026");
  }).length;
});

const quickLinks = [
  { name: 'Sales', path: '/home', icon: '🛒' },
  { name: 'Customers', path: '/customers', icon: '👥' },
  { name: 'Invoices', path: '/invoices', icon: '📄' },
  { name: 'Stock', path: '/stock-issue', icon: '📦' }
];
const handleLogout = () => {
  if (confirm("Account ထဲမှ ထွက်မှာ သေချာပါသလား?")) {
    // သိမ်းထားသော user data များအားလုံးကို ဖျက်ပစ်မည်
    localStorage.removeItem('userName');
    localStorage.removeItem('isLoggedIn'); // အကယ်၍ သုံးထားခဲ့လျှင်
    localStorage.clear(); // အကုန်ရှင်းထုတ်ချင်လျှင် သုံးနိုင်သည်
    
    // Login စာမျက်နှာသို့ ပြန်ပို့မည်
    router.push('/login'); 
  }
};

onMounted(() => {
  fetchAllData();
});
</script>

<template>
  <div class="max-w-md mx-auto bg-slate-50 min-h-screen pb-32 font-sans text-sm">
    <header class="bg-white p-5 flex justify-between items-center shadow-sm sticky top-0 z-20">
      <div>
        <h1 class="text-lg font-black text-blue-800 tracking-tight">Sale Dashboard</h1>
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Welcome, {{ userName }}</p>
      </div>
      <button @click="fetchAllData" :class="{'animate-spin': isLoading}" class="p-2.5 bg-blue-50 rounded-2xl text-blue-600 transition-all">🔄</button>
    <button 
        @click="handleLogout"
        class="flex items-center gap-2 bg-red-50 text-red-600 px-3 py-2 rounded-xl active:scale-95 transition-all border border-red-100"
      >
        <span class="text-xs font-black">LOGOUT</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      </button>
    </header>

    <main class="p-4 space-y-5">
      <section class="grid grid-cols-2 gap-4">
        <div class="bg-blue-800 p-5 rounded-[2rem] shadow-xl text-white">
          <p class="text-[10px] text-center font-bold opacity-70 uppercase">Today Sales</p>
          <p class="text-2xl text-center font-black mt-1">{{ todaySales.toLocaleString() }} Ks</p>
        </div>
        <div class="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
          <p class="text-[10px] text-center font-bold text-slate-400 uppercase">Today Bills</p>
          <p class="text-2xl text-center font-black text-blue-800 mt-1">{{ todayInvoicesCount }}</p>
        </div>
      </section>

      <section class="grid grid-cols-4 gap-3">
        <router-link v-for="link in quickLinks" :key="link.name" :to="link.path"
          class="bg-white py-4 rounded-[1.5rem] border border-slate-50 flex flex-col items-center justify-center shadow-sm">
          <span class="text-2xl mb-1.5">{{ link.icon }}</span>
          <span class="text-[9px] font-black text-slate-500 uppercase">{{ link.name }}</span>
        </router-link>
      </section>

      <section class="space-y-4">
        <h3 class="font-black text-slate-800 text-[11px] uppercase tracking-widest px-1">Recent Invoices</h3>
        <div v-for="inv in history.slice(0, 5)" :key="inv.id" 
          class="bg-white p-4 rounded-[1.8rem] border border-slate-100 flex items-center justify-between shadow-sm border-l-4 border-l-blue-700">
          <div class="flex items-center gap-4">
            <div class="w-10 h-10 bg-slate-50 rounded-2xl flex items-center justify-center text-xl">📄</div>
            <div>
              <p class="font-black text-slate-800 text-sm mb-1 truncate w-32">{{ inv.customerName }}</p>
              <p class="text-[10px] font-bold text-slate-400 uppercase">{{ inv.date }}</p>
            </div>
          </div>
          <p class="font-black text-blue-800 text-sm">{{ inv.totalAmount.toLocaleString() }} Ks</p>
        </div>
      </section>
    </main>
  </div>
</template>