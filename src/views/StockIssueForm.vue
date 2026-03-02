<script setup>
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { API_URL } from '@/constants/config'
import { useRouter } from 'vue-router' // router import
import { Html5QrcodeScanner } from "html5-qrcode"

const router = useRouter()
const sheetData = ref([])
const brands = ref([])
const items = ref([])
const selectedBrand = ref('')
const isLoading = ref(true)

const issueId = ref(`ISS-${Date.now().toString().slice(-6)}`)
const issueDate = ref(new Date().toISOString().split('T')[0])

// Modal States
const isAddModalVisible = ref(false)
const selectedProduct = ref(null)
const modalStartSerial = ref('')
const modalEndSerial = ref('')
const modalQty = ref(0)
const startSerialInput = ref(null)

const goBack = () => {
  router.push('/stock-issue')
}

// Data Fetching & Calculations Logic (မူလအတိုင်း) ...
const fetchSheetData = async () => {
  isLoading.value = true
  try {
    const response = await fetch(`${API_URL}?action=getItems`)
    const jsonData = await response.json()
    sheetData.value = jsonData
    updateBrands(jsonData)
  } catch (error) {
    console.error("Fetch Error:", error)
  } finally {
    isLoading.value = false
  }
}

const updateBrands = (data) => {
  const uniqueBrands = [...new Set(data.map(item => item.Category))].filter(Boolean)
  brands.value = uniqueBrands
  if (uniqueBrands.length > 0) selectedBrand.value = uniqueBrands[0]
}

const availableItems = computed(() => {
  return sheetData.value.filter(item => item.Category === selectedBrand.value)
})

const openAddModal = (product) => {
  selectedProduct.value = product
  modalStartSerial.value = ''
  modalEndSerial.value = ''
  modalQty.value = parseFloat(product['Default Order Qty']) || 0
  isAddModalVisible.value = true
  nextTick(() => { if (startSerialInput.value) startSerialInput.value.focus() })
}

watch([modalStartSerial, modalEndSerial], ([start, end]) => {
  if (start && end) {
    try {
      const s = BigInt(start.replace(/\D/g, ''))
      const e = BigInt(end.replace(/\D/g, ''))
      modalQty.value = e >= s ? Number(e - s) + 1 : 0
    } catch (err) { modalQty.value = 0 }
  }
})

const confirmAddToList = () => {
  items.value.push({
    id: Date.now(),
    name: selectedProduct.value['Item Name'],
    qty: modalQty.value,
    startSerial: modalStartSerial.value,
    endSerial: modalEndSerial.value
  })
  isAddModalVisible.value = false
}

const handleIssueSubmit = async () => {
  if (items.value.length === 0) return alert("ပစ္စည်း အရင်ရွေးပါဦး")
  const issueData = {
    action: 'submitStockIssue',
    issueId: issueId.value,
    issueDate: issueDate.value,
    username: localStorage.getItem('userName') || "KK604",
    items: items.value
  }
  isLoading.value = true
  try {
    await fetch(API_URL, { method: 'POST', body: JSON.stringify(issueData) })
    alert("Stock Issue စာရင်းသွင်းပြီးပါပြီ")
    items.value = []
    issueId.value = `ISS-${Date.now().toString().slice(-6)}`
  } catch (e) { alert("Error: " + e.message) }
  finally { isLoading.value = false }
}

onMounted(() => fetchSheetData())
</script>

<template>
  <div class="max-w-md mx-auto bg-slate-50 min-h-screen pb-20 font-sans text-sm">
    <div v-if="isLoading" class="fixed inset-0 bg-white/80 flex flex-col items-center justify-center z-50">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-700"></div>
    </div>

    <header class="bg-white p-4 flex items-center shadow-sm sticky top-0 z-10">
      <button @click="goBack" class="mr-4 text-blue-800 p-1 active:scale-90 transition-transform">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
      </button>
      <h1 class="text-lg font-black text-blue-800 flex-1">Stock Issue Form</h1>
      <button @click="fetchSheetData()" class="text-blue-600 ml-2">🔄</button>
    </header>

    <main class="p-4 space-y-4">
      <section class="grid grid-cols-2 gap-3 bg-white p-3 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <label class="text-[10px] font-bold text-slate-400 uppercase">Issue ID</label>
          <input v-model="issueId" readonly class="w-full bg-slate-50 p-2 rounded-lg border-none text-xs font-black text-blue-700" />
        </div>
        <div>
          <label class="text-[10px] font-bold text-slate-400 uppercase">Issue Date</label>
          <input type="date" v-model="issueDate" class="w-full bg-white p-2 rounded-lg border text-xs font-bold outline-none focus:border-blue-400" />
        </div>
      </section>

      <section class="flex bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <button v-for="b in brands" :key="b" @click="selectedBrand = b"
          :class="['flex-1 py-2.5 text-[11px] font-black transition-all', selectedBrand === b ? 'bg-blue-800 text-white' : 'text-slate-500 hover:bg-slate-50']">
          {{ b }}
        </button>
      </section>

      <section class="flex flex-wrap gap-1.5">
        <button v-for="a in availableItems" :key="a['Item Name']" @click="openAddModal(a)"
          class="flex-1 min-w-[22%] h-14 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center active:scale-95 transition-all shadow-sm p-1 group">
          <p class="text-[10px] font-black text-slate-800 truncate w-full px-1 group-active:text-blue-700">{{ a['Item Name'] }}</p>
          <div class="mt-1 flex items-center gap-0.5">
            <span class="text-[9px] font-black text-blue-500">{{ a['Current Bal']?.toLocaleString() }}</span>
          </div>
        </button>
      </section>

      <section class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div class="grid grid-cols-8 bg-slate-700 text-white p-2.5 font-bold text-[9px] uppercase text-center tracking-tighter">
          <span class="col-span-2 text-left px-1">Item</span>
          <span class="col-span-2">S-Serial</span>
          <span class="col-span-2">E-Serial</span>
          <span>Qty</span>
          <span>✕</span>
        </div>
        <div v-for="item in items" :key="item.id" class="grid grid-cols-8 p-2.5 border-b border-slate-50 items-center">
          <div class="col-span-2 text-[10px] font-bold text-slate-700 truncate">{{ item.name }}</div>
          <div class="col-span-2 px-1"><input v-model="item.startSerial" class="w-full text-[10px] border border-slate-200 rounded text-center bg-slate-50 focus:ring-1 focus:ring-blue-400 outline-none" /></div>
          <div class="col-span-2 px-1"><input v-model="item.endSerial" class="w-full text-[10px] border border-slate-200 rounded text-center bg-slate-50 focus:ring-1 focus:ring-blue-400 outline-none" /></div>
          <div class="text-center font-black text-blue-700">{{ item.qty }}</div>
          <div class="flex justify-center"><button @click="items = items.filter(i => i.id !== item.id)" class="text-red-300 hover:text-red-500">✕</button></div>
        </div>
      </section>

      <button @click="handleIssueSubmit" :disabled="isLoading" 
        class="w-full bg-blue-700 text-white p-4 rounded-2xl font-black shadow-lg shadow-blue-200 active:scale-[0.98] transition-all uppercase tracking-widest">
        {{ isLoading ? 'Processing...' : 'Issue Submit' }}
      </button>
    </main>

    <div v-if="isAddModalVisible" class="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-6 z-50 backdrop-blur-sm">
      <div class="bg-white w-full max-w-xs rounded-[2.5rem] p-8 space-y-5 shadow-2xl relative">
        <button @click="isAddModalVisible = false" class="absolute right-8 top-8 text-slate-300 hover:text-slate-500">✕</button>
        <h2 class="text-xl font-black text-slate-800 tracking-tight border-b pb-2">{{ selectedProduct?.['Item Name'] }}</h2>
        
        <div class="space-y-4">
          <div class="flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-4 py-4 focus-within:ring-2 focus-within:ring-blue-500 transition-all">
            <span class="mr-3 text-lg opacity-40">📟</span>
            <input ref="startSerialInput" v-model="modalStartSerial" placeholder="Start Serial" class="bg-transparent w-full outline-none text-sm font-bold" />
            <button class="bg-blue-50 p-2 rounded-xl text-blue-700 active:bg-blue-100">📷</button>
          </div>
          
          <div class="flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-4 py-4 focus-within:ring-2 focus-within:ring-blue-500 transition-all">
            <span class="mr-3 text-lg opacity-40">📟</span>
            <input v-model="modalEndSerial" placeholder="End Serial" class="bg-transparent w-full outline-none text-sm font-bold" />
            <button class="bg-blue-50 p-2 rounded-xl text-blue-700 active:bg-blue-100">📷</button>
          </div>
          
          <div class="flex items-center bg-indigo-50 border border-indigo-100 rounded-2xl px-4 py-4">
            <span class="mr-3 text-lg opacity-40">📚</span>
            <input v-model="modalQty" type="number" readonly class="bg-transparent w-full outline-none text-sm font-black text-indigo-800" />
            <span class="text-[9px] font-bold text-indigo-400 uppercase ml-2 tracking-tighter">Auto Calc</span>
          </div>
        </div>

        <button @click="confirmAddToList" 
          class="w-full bg-blue-800 text-white py-5 rounded-[1.5rem] font-black text-sm tracking-widest uppercase shadow-xl shadow-blue-900/20 active:scale-95 transition-all">
          ADD TO LIST
        </button>
      </div>
    </div>
  </div>
</template>