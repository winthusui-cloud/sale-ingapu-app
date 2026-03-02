<script setup>
import { ref, onMounted, computed } from 'vue'
import { API_URL } from '@/constants/config'
import { useRouter } from 'vue-router'

const router = useRouter()
const history = ref([])
const isLoading = ref(true)
const searchDate = ref('')

const fetchAllData = async () => {
  const saleUrl = `${API_URL}?action=getHistory`;
  try {
    isLoading.value = true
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
          rawDate: obj.Date, // မူရင်း Date ကို သိမ်းထားပါ
          date: formatDate(obj.Date), 
          totalAmount: Number(obj['Grand Total']) || 0,
          items: []
        };
      }
      acc[ivId].items.push({
        name: obj['Item Name'],
        qty: obj.Qty,
        dis: Number(obj['Sold Disc%']) || 0,
        amount: Number(obj['Sub-Total']) || 0,
        originalDisc: Number(obj['Original Disc%']) || 0
      });
      return acc;
    }, {});

    history.value = Object.values(grouped).reverse();
  } catch (error) {
    console.error("Fetch Error:", error);
  } finally {
    isLoading.value = false;
  }
};

// --- ရှာဖွေမှုအပိုင်းကို ပိုမိုစိတ်ချရအောင် ပြင်ဆင်ထားသည် ---
const filteredHistory = computed(() => {
  if (!searchDate.value) return history.value;
  
  // searchDate.value က "2026-03-01" လို့ ထွက်ပါတယ်
  return history.value.filter(inv => {
    if (!inv.rawDate) return false;

    // နည်းလမ်း ၁ - ISO String ဖြစ်နေရင် (2026-03-01T...)
    const isISOStyle = inv.rawDate.toString().startsWith(searchDate.value);

    // နည်းလမ်း ၂ - Date Object အဖြစ်ပြောင်းပြီး တိုက်စစ်ခြင်း (ပိုမိုသေချာစေရန်)
    const d = new Date(inv.rawDate);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const formattedRaw = `${year}-${month}-${day}`; // "2026-03-01"

    return isISOStyle || formattedRaw === searchDate.value;
  });
});

// filter လုပ်ထားတဲ့ထဲကမှ ID နဲ့ စီပေးခြင်း
const sortedHistory = computed(() => {
  return [...filteredHistory.value].sort((a, b) => b.id.localeCompare(a.id));
});

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${d}/${m}/${y} ${time}`;
}

const confirmDelete = async (invoiceId) => {
  if (!confirm("ဒီ Voucher ကို ဖျက်မှာ သေချာပါသလား?")) return;
  try {
    isLoading.value = true;
    await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'deleteInvoice', invoiceId: invoiceId })
    });
    history.value = history.value.filter(inv => inv.id !== invoiceId);
    alert("ဖျက်သိမ်းပြီးပါပြီ");
  } catch (error) {
    alert("Error deleting invoice");
  } finally {
    isLoading.value = false;
  }
};

const handleEdit = (inv) => {
  const editData = {
    invoiceId: inv.id,
    customerName: inv.customerName,
    items: inv.items.map(item => ({
      name: item.name,
      qty: item.qty,
      discPercent: item.dis,
      price: item.amount,
      originalDisc: item.originalDisc
    }))
  };
  localStorage.setItem('edit_mode_data', JSON.stringify(editData));
  router.push('/home'); 
};

onMounted(() => {
  fetchAllData();
})


</script>
<template>
  <div class="max-w-md mx-auto bg-slate-50 min-h-screen pb-28 font-sans text-sm">
    <header class="bg-white p-4 flex justify-between items-center shadow-sm sticky top-0 z-20">
      <h1 class="text-lg font-black text-blue-800 tracking-tight">အရောင်းမှတ်တမ်း</h1>
      <button @click="fetchAllData" class="p-2 text-blue-600 active:rotate-180 transition-all duration-300">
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
        <button v-if="searchDate" @click="searchDate = ''" 
          class="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-100 text-[9px] font-black px-2 py-1.5 rounded-lg text-slate-500 uppercase">
          CLEAR
        </button>
      </div>

      <div v-if="isLoading" class="flex justify-center py-20">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-700"></div>
      </div>

      <div v-else class="space-y-4">
        <div v-for="inv in sortedHistory" :key="inv.id" 
          class="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          
          <div class="bg-slate-50/50 p-5 border-b border-slate-100 flex justify-between items-center">
            <div class="flex-1">
              <p class="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">{{ inv.date }}</p>
              <p class="font-black text-slate-800 text-sm leading-tight truncate mr-2">{{ inv.customerName }}</p>
            </div>
            
            <div class="flex items-center gap-2">
              <span class="bg-blue-50 border border-blue-100 text-blue-700 text-[10px] px-2.5 py-1 rounded-xl font-black shadow-sm">
                #{{ inv.id.slice(-5) }}
              </span>
              <div class="flex items-center gap-1 ml-1 border-l pl-2 border-slate-200">
                <button @click="handleEdit(inv)" class="p-1.5 text-blue-500 active:scale-90 transition-all">
                   <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button @click="confirmDelete(inv.id)" class="p-1.5 text-red-400 active:scale-90 transition-all">
                   <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          </div>
          
          <div class="p-5">
            <div class="grid grid-cols-12 gap-1 text-[9px] font-black text-slate-400 uppercase mb-3 tracking-tighter">
              <div class="col-span-5">Item</div>
              <div class="col-span-2 text-center">Qty</div>
              <div class="col-span-2 text-center">Dis</div>
              <div class="col-span-3 text-right">Amt</div>
            </div>

            <div class="space-y-3">
              <div v-for="(item, idx) in inv.items" :key="idx" class="grid grid-cols-12 gap-1 items-center">
                <div class="col-span-5"><p class="text-[11px] font-bold text-slate-700 truncate">{{ item.name }}</p></div>
                <div class="col-span-2 text-center text-[11px] font-black text-slate-500">{{ item.qty }}</div>
                <div class="col-span-2 text-center text-[10px] font-black">
                  <span v-if="item.dis > 0" 
                        :class="item.dis > item.originalDisc ? 'text-red-600 bg-red-50 px-1 rounded' : 'text-blue-600'">
                    {{ item.dis }}%
                  </span>
                  <span v-else class="text-slate-300">-</span>
                </div>
                <div class="col-span-3 text-right font-black text-slate-800 text-[11px]">{{ item.amount.toLocaleString() }}</div>
              </div>
            </div>
          </div>

          <div class="bg-blue-50/40 p-5 flex justify-between items-center border-t border-dashed border-blue-100">
            <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total</span>
            <span class="text-lg font-black text-blue-800">{{ inv.totalAmount.toLocaleString() }} <span class="text-xs font-bold text-blue-600">Ks</span></span>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>