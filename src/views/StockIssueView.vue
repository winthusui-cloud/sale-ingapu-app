<script setup>
import { ref, onMounted, computed } from 'vue'
import { API_URL } from '@/constants/config'

const issueHistory = ref([])
const isLoading = ref(true)
const searchDate = ref('')

// --- ၁။ Data Fetch လုပ်ခြင်း ---
const fetchStockIssues = async () => {
  const url = `${API_URL}?action=getIssueHistory`; 
  try {
    isLoading.value = true
    const storedName = localStorage.getItem('userName');
    const response = await fetch(url);
    const data = await response.json();

    // Username တိုက်စစ်ပြီး နောက်ဆုံးထုတ်တာကို ထိပ်တင်ထားမယ်
    issueHistory.value = data
      .filter(item => item.Username === storedName)
      .reverse();
      
  } catch (error) {
    console.error("Fetch Error:", error);
  } finally {
    isLoading.value = false;
  }
};

// --- ၂။ ရက်စွဲဖြင့် Filter လုပ်ခြင်း (InvoicesView logic အတိုင်း) ---
const filteredIssues = computed(() => {
  if (!searchDate.value) return issueHistory.value;
  
  // searchDate.value က "2026-03-01" လို့ ထွက်ပါတယ်
  return issueHistory.value.filter(issue => {
    if (!issue.Date) return false;

    // ISO String ဖြစ်နေရင် (2026-03-01T...)
    const isISOStyle = issue.Date.toString().startsWith(searchDate.value);

    // Date Object အဖြစ်ပြောင်းပြီး YYYY-MM-DD ပုံစံဖြင့် တိုက်စစ်ခြင်း
    const d = new Date(issue.Date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const formattedRaw = `${year}-${month}-${day}`; 

    // လက်ရှိ searchDate နဲ့ ကိုက်ညီတာကို ပြန်ပေးမယ်
    return isISOStyle || formattedRaw === searchDate.value;
  });
});

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  
  // ရက်၊ လ၊ ခုနှစ် ထုတ်ယူခြင်း
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  
  // နာရီနှင့် မိနစ် ထုတ်ယူခြင်း (24-hour format)
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  
  // သင်အလိုရှိသော "DD-MM-YYYY ⏰ HH:mm" ပုံစံအတိုင်း ပြန်ပေးခြင်း
  return `${d}-${m}-${y} ⏰ ${hours}:${mins}`;
}

const confirmDelete = async (issueId) => {
  if (!issueId) {
    alert("ID ရှာမတွေ့ပါ");
    return;
  }

  if (!confirm("ဒီ Stock ထုတ်ယူမှုကို ဖျက်မှာ သေချာပါသလား?")) return;

  try {
    isLoading.value = true;
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'deleteStockIssue', 
        id: issueId
      })
    });
    
    // UI မှ ချက်ချင်း ဖျက်ထုတ်ခြင်း
    // issue['Reference IsId'] နဲ့ issueId ကို တိုက်စစ်ပါတယ်
    issueHistory.value = issueHistory.value.filter(issue => issue['Reference IsId'] !== issueId);
    
    alert("ဖျက်သိမ်းပြီးပါပြီ");
  } catch (error) {
    console.error("Delete Error:", error);
    alert("Error deleting record");
  } finally {
    isLoading.value = false;
  }
};
onMounted(() => {
  fetchStockIssues();
})
</script>

<template>
  <div class="max-w-md mx-auto bg-slate-50 min-h-screen pb-32 font-sans text-sm">
    <header class="bg-white p-4 flex justify-between items-center shadow-sm sticky top-0 z-20">
      <h1 class="text-lg font-black text-blue-800 tracking-tight">Stock ထုတ်ယူမှုမှတ်တမ်း</h1>
      <button @click="fetchStockIssues" class="p-2 text-blue-600 active:rotate-180 transition-all duration-300">
        🔄
      </button>
    </header>

    <main class="p-4 space-y-4">
      <div class="relative">
        <span class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">📅</span>
        <input 
          type="date" 
          v-model="searchDate" 
          class="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-11 pr-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm appearance-none" 
        />
      </div>

      <div v-if="isLoading" class="flex justify-center py-20">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-700"></div>
      </div>

      <div v-else class="space-y-3">
        <div v-for="(issue, idx) in filteredIssues" :key="idx" 
          class="bg-white rounded-[1.8rem] shadow-sm border border-slate-100 p-5 group active:scale-[0.98] transition-all">
                    
          <div class="flex justify-between items-start mb-4">
            <div class="flex-1">
              <p class="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">
                {{ formatDisplayDate(issue.Date)  }} # {{issue['Reference IsId']}}
              </p>
              <h3 class="font-black text-slate-800 text-base leading-tight">{{ issue['Item Name'] }}</h3>
            </div>
            
            <div class="flex items-center gap-2">
              <button @click="confirmDelete(issue['Reference IsId'])" class="p-1.5 text-red-400 active:scale-90 transition-all bg-red-50 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>

              <div class="bg-blue-800 text-white px-3 py-1.5 rounded-xl font-black text-[11px] shadow-lg shadow-blue-900/20">
                QTY: {{ issue.Qty }}
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-px bg-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
            <div class="bg-slate-50 p-3">
              <p class="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Start Serial</p>
              <p class="text-[11px] font-mono font-black text-blue-700">{{ issue['Start Serial'] }}</p>
            </div>
            <div class="bg-slate-50 p-3 border-l border-slate-100">
              <p class="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">End Serial</p>
              <p class="text-[11px] font-mono font-black text-blue-700">{{ issue['End Serial'] }}</p>
            </div>
          </div>
        </div>

        <div v-if="filteredIssues.length === 0" class="text-center py-20">
          <p class="text-4xl mb-3 opacity-20">📦</p>
          <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest italic leading-relaxed">
            Stock ထုတ်ယူထားသော <br/> မှတ်တမ်းမရှိပါ
          </p>
        </div>
      </div>
    </main>

    <router-link 
      to="/add-stock" 
      class="fixed bottom-28 right-6 w-14 h-14 bg-blue-800 text-white rounded-2xl shadow-xl flex items-center justify-center active:scale-90 transition-all z-50 shadow-blue-900/30 border-2 border-white/20"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke="currentColor" class="w-7 h-7">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
      </svg>
    </router-link>
  </div>
</template>