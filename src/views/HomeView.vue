<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { API_URL ,APP_NAME} from '@/constants/config' // import လုပ်ရမယ်
import { useRoute } from 'vue-router'
import { watchEffect } from 'vue'
// --- States ---
const sheetData = ref([])
const brands = ref([])
const items = ref([]) // Cart items
const customerName = ref('ဒေါ်ရီမြင့်')
const customerPhone = ref('09790202638')
const selectedBrand = ref('')
const selectedRoute = ref('')
const username = ref('')
const location = ref("Unknown")
const objection = ref("")
const isLoading = ref(true)

// Modal States
const isEditModalVisible = ref(false)
const editingItem = ref(null)
const tempQty = ref('')
const tempDisc = ref('')

const route = useRoute() // ဒါလေး ထည့်ပေးရန် လိုအပ်သည်

// --- States အပိုင်းမှာ ဒါလေးတွေ ထပ်တိုးပေးပါ ---
const isEditMode = ref(false)
const currentEditId = ref(null)

// URL Query ကနေ Data ပါလာရင် Input ထဲ ထည့်ပေးမယ်
watchEffect(() => {
  if (route.query.name) {
    customerName.value = route.query.name
  }
  if (route.query.phone) {
    customerPhone.value = route.query.phone
  }
})

// --- ၁။ မူလ Data များ Load လုပ်ခြင်း ---
onMounted(async () => {
  // ၁။ ပစ္စည်းစာရင်းများကို အရင် Fetch လုပ်မည်
  await fetchSheetData()

  // ၂။ Edit လုပ်ရန် Data ရှိမရှိ စစ်ဆေးမည်
  const editModeData = localStorage.getItem('edit_mode_data')
  if (editModeData) {
    const data = JSON.parse(editModeData)
    
    // ဖောက်သည်အမည် ပြန်ဖြည့်ခြင်း
    customerName.value = data.customerName
    
    // Items တွေကို Cart ထဲ ပြန်ထည့်တဲ့အခါ Amount တွက်လို့ရအောင် basePrice ပါ ထည့်ပေးရမည်
    items.value = data.items.map(item => {
      // Amount ကို Qty နဲ့စားပြီး Unit Price (basePrice) ကို ရှာသည်
      // Discount ချပြီးသား Amount ဖြစ်နေလျှင် basePrice ပြန်တွက်သည့် logic
      const qty = Number(item.qty) || 1;
      const subTotal = Number(item.price) || 0;
      const disc = Number(item.discPercent) || 0;

      // Discount မချခင် ဈေးနှုန်းရင်း (Unit Price) ကို ပြန်တွက်ခြင်း
      const unitPriceBeforeDisc = (subTotal / ((100 - disc) / 100)) / qty;

      return {
        id: Date.now() + Math.random(),
        name: item.name,
        qty: qty,
        basePrice: unitPriceBeforeDisc, // ဒါရှိမှ totalAmount က အလိုအလျောက် တွက်မှာပါ
        price: subTotal,
        discPercent: disc,
        originalDisc: item.originalDisc || 0
      }
    })

    isEditMode.value = true
    currentEditId.value = data.invoiceId
    
    // ဖတ်ပြီးရင် LocalStorage ကနေ ဖယ်ထုတ်ပါ
    localStorage.removeItem('edit_mode_data')
  }
})

// --- ၂။ Location ယူခြင်း (Browser API) ---
const getLocation = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((pos) => {
      location.value = `${pos.coords.latitude}, ${pos.coords.longitude}`
    }, () => {
      location.value = "Permission Denied"
    })
  }
}

// --- ၃။ Data Fetch ယူခြင်း (Caching System ပါဝင်သည်) ---
const fetchSheetData = async () => {
  const CACHE_KEY = 'sales_app_items';
  
  const cachedData = localStorage.getItem(CACHE_KEY);
  if (cachedData) {
    const parsedData = JSON.parse(cachedData);
    sheetData.value = parsedData;
    updateBrandsAndAmounts(parsedData); 
    isLoading.value = false;
    console.log("Loaded from cache");
  }

  const scriptUrl = API_URL + "?action=getItems";
  try {
    const response = await fetch(scriptUrl);
    const jsonData = await response.json();
    
    sheetData.value = jsonData;
    localStorage.setItem(CACHE_KEY, JSON.stringify(jsonData));
    updateBrandsAndAmounts(jsonData);
    console.log("Data updated from Server");
  } catch (error) {
    console.error("Fetch Error:", error);
  } finally {
    isLoading.value = false;
  }
}

// Brand (Category) ခွဲထုတ်တဲ့ logic
const updateBrandsAndAmounts = (data) => {
  // ဇယားကွက်ထဲက 'Category' ကို Brand အဖြစ်အသုံးပြုပါမယ်
  const uniqueBrands = [...new Set(data.map(item => item.Category))].filter(Boolean);
  brands.value = uniqueBrands;
  if (uniqueBrands.length > 0 && !selectedBrand.value) {
    selectedBrand.value = uniqueBrands[0];
  }
}

// Brand အလိုက် ထွက်လာမည့် ပစ္စည်းစာရင်းတစ်ခုလုံး (Object List)
const availableItems = computed(() => {
  return sheetData.value.filter(item => item.Category === selectedBrand.value)
})

// --- ၄။ Cart Logic ---
const addItem = (product) => {
  const itemName = product['Item Name']
  const basePrice = parseInt(product.Price) || 0
  const disc = parseFloat(product['Discount %']) || 0
  
  // parseInt အစား parseFloat ကို သုံးရပါမယ်
  const defaultQty = parseFloat(product['Default Order Qty']) || 0

  const existingIndex = items.value.findIndex(i => i.name === itemName)

  if (existingIndex > -1) {
    // ပေါင်းတဲ့အခါ ဒသမကိန်း အမှားမပါအောင် toFixed(2) သုံးပြီး parseFloat ပြန်လုပ်ပေးပါ
    const newQty = items.value[existingIndex].qty + defaultQty
    items.value[existingIndex].qty = parseFloat(newQty.toFixed(2))
    updateItemPrice(items.value[existingIndex])
  } else {
    const newItem = {
      id: Date.now(),
      name: itemName,
      qty: defaultQty,
      basePrice: basePrice,
      price: 0,
      discPercent: disc,
      originalDisc: disc
    }
    updateItemPrice(newItem)
    items.value.push(newItem)
  }
}
// Price Calculation Logic
const updateItemPrice = (item) => {
  const total = item.basePrice * item.qty
  // Discount တွက်ချက်ပြီး ကျသင့်ငွေကို integer ပြောင်းသည်
  item.price = Math.round(total - (total * (item.discPercent / 100)))
}

const totalAmount = computed(() => items.value.reduce((sum, i) => sum + i.price, 0))

// --- ၅။ Edit Modal Logic ---
const startEdit = (item) => {
  editingItem.value = item
  tempQty.value = item.qty.toString()
  tempDisc.value = item.discPercent.toString()
  isEditModalVisible.value = true
}

const saveEdit = () => {
  if (editingItem.value) {
    editingItem.value.qty = parseInt(tempQty.value) || 0
    editingItem.value.discPercent = parseFloat(tempDisc.value) || 0
    updateItemPrice(editingItem.value)
  }
  isEditModalVisible.value = false
}

// --- ၆။ Submit Logic ---
const handleSalesSubmit = async () => {
  // ပစ္စည်းမရှိရင် သို့မဟုတ် Customer မရွေးရသေးရင် ခလုတ်နှိပ်လို့မရအောင် စစ်ထားခြင်း
  if (items.value.length === 0) return alert("ပစ္စည်းအရင်ရွေးပါဦး");
  if (!customerName.value || customerName.value === "Customer ရွေးပါ") return alert("ဖောက်သည်အမည် ရွေးပေးပါ");

  const saleData = {
    action: isEditMode.value ? 'editInvoice' : 'submitSale', 
    invoiceId: isEditMode.value ? currentEditId.value : `INV-${Date.now()}`,
    route: localStorage.getItem('userRoute') || '',
    username: localStorage.getItem('userName')||"", // Login ထားတဲ့သူ့အမည်
    customerName: customerName.value,
    customerPhone: customerPhone.value || '',
    totalAmount: totalAmount.value,
    location: location.value,
    items: items.value.map(item => ({
      name: item.name,
      qty: item.qty,
      price: item.price,
      discPercent: item.discPercent,
      originalDisc: item.originalDisc || 0
    }))
  };

  try {
    isLoading.value = true;
    
    // Google Apps Script ကို POST နဲ့ ပို့မယ်
    const response = await fetch(API_URL, {
      method: 'POST',
      mode: 'no-cors', // standard mode for Apps Script
      body: JSON.stringify(saleData)
    });

    alert(isEditMode.value ? "ပြင်ဆင်ပြီးပါပြီ" : "သိမ်းဆည်းပြီးပါပြီ");
    
    // သိမ်းပြီးရင် Reset လုပ်ပါ
    items.value = [];
    customerName.value = "Customer ရွေးပါ";
    isEditMode.value = false;
    currentEditId.value = null;

  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    isLoading.value = false;
  }
};
const cancelEdit = () => {
  items.value = []
  customerName.value = "Customer ရွေးပါ"
  isEditMode.value = false
  currentEditId.value = null
}
</script>

<template>
  <div class="max-w-md mx-auto bg-green-50 min-h-screen pb-20 font-sans text-sm">
    <div v-if="isLoading" class="fixed inset-0 bg-white flex flex-col items-center justify-center z-50">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700"></div>
      <p class="mt-4 text-green-800">အရောင်းစာရင်းသွင်းနေပါသည်...</p>
    </div>

    <header class="bg-white p-4 flex justify-between items-center shadow-sm sticky top-0 z-10">
      <button class="text-2xl text-green-700">☰</button>
      <h1 class="text-lg font-bold text-green-800">{{APP_NAME}}</h1>
      <button @click="fetchSheetData(true)" class="text-green-700 p-2 active:rotate-180 transition-transform">
    🔄
  </button>
      <div class="w-8"></div>
    </header>

    <main class="p-4 space-y-4">
      <section class="space-y-2">
        <input v-model="customerName" class="w-full p-3 border rounded-lg bg-white" placeholder="Customer Name" />
        <input v-model="customerPhone" class="w-full p-3 border rounded-lg bg-white" placeholder="Phone" />
        <p class="text-[10px] text-gray-500 italic">📍 Location: {{ location }}</p>
        <p class="font-bold text-gray-600 uppercase text-xs">လမ်းကြောင်း (Route): {{ selectedRoute }}</p>
      </section>

      <section class="flex gap-2">
        <button v-for="r in ['Close', 'Have Stock', 'Other']" :key="r"
          @click="objection = r"
          :class="['flex-1 py-2 border rounded-md transition-colors', objection === r ? 'bg-green-700 text-white' : 'bg-white text-green-700 border-green-700']">
          {{ r }}
        </button>
      </section>

      <section class="flex border border-green-800 rounded overflow-hidden">
        <button v-for="b in brands" :key="b"
          @click="selectedBrand = b"
          :class="['flex-1 py-2 font-bold transition-colors', selectedBrand === b ? 'bg-green-800 text-white' : 'bg-white text-gray-700']">
          {{ b }}
        </button>
      </section>

<section class="flex flex-wrap gap-1.5">
  <button v-for="a in availableItems" :key="a['Item Name']"
    @click="addItem(a)"
    class="flex-1 min-w-[22%] h-14 bg-white border border-green-200 rounded-xl flex flex-col items-center justify-center active:scale-95 transition-all shadow-sm group p-1"
  >
    <p class="text-[10px] font-black text-slate-800 leading-none truncate w-full px-1">
      {{ a['Item Name'] }}
    </p>
    
    <div class="mt-1 flex items-center gap-0.5">
      <span class="text-[8px] text-slate-400 font-bold uppercase">Stk:</span>
      <span :class="['text-[9px] font-black', a['Current Bal'] > 0 ? 'text-green-600' : 'text-red-500']">
        {{ a['Current Bal']?.toLocaleString() }}
      </span>
    </div>
  </button>
</section>

<section class="bg-white rounded-xl shadow-sm border overflow-hidden mt-4">
  <div class="grid grid-cols-5 bg-green-700 text-white p-2 font-bold text-[10px] uppercase tracking-wider">
    <span class="col-span-2">Item</span>
    <span class="text-center">Qty</span>
    <span class="text-right">Amt</span>
    <span class="text-center"></span>
  </div>
  
  <div v-for="item in items" :key="item.id" 
    @click="startEdit(item)"
    class="grid grid-cols-5 p-3 border-b items-center active:bg-slate-50">
    <span class="col-span-2 text-[11px] font-bold text-slate-700">{{ item.name }}</span>
    <span class="text-center font-black text-green-700 text-xs">{{ item.qty }}</span>
    <span class="text-right text-[11px] font-bold">{{ item.price.toLocaleString() }}</span>
    <button @click.stop="items = items.filter(i => i.id !== item.id)" class="text-red-400 flex justify-end">
      ✕
    </button>
  </div>
</section>

<button 
  @click="handleSalesSubmit" 
  :disabled="isLoading"
  class="w-full text-white p-4 rounded-2xl font-bold shadow-lg"
  :class="isEditMode ? 'bg-orange-600' : 'bg-green-700'"
>
  <span v-if="isLoading">ခေတ္တစောင့်ပါ...</span>
  <span v-else>{{ isEditMode ? 'ပြင်ဆင်ချက်များ သိမ်းမည်' : 'အရောင်းသိမ်းမည်' }}</span>
</button>
<button v-if="isEditMode" @click="cancelEdit" class="w-full mt-2 text-red-500 font-bold text-sm">
  မပြင်တော့ပါ (Cancel)
</button>
    </main>

    <div v-if="isEditModalVisible" class="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-20">
      <div class="bg-white w-full rounded-xl p-6 space-y-4">
        <h2 class="text-lg font-bold border-b pb-2">{{ editingItem?.name }} ကိုပြင်ရန်</h2>
        <div>
          <label class="text-xs text-gray-500 font-bold">အရေအတွက် (Qty)</label>
          <input v-model="tempQty" type="number" class="w-full p-3 border rounded-lg mt-1" />
        </div>
        <div>
          <label class="text-xs text-gray-500 font-bold">လျှော့စျေး (Discount %)</label>
          <input v-model="tempDisc" type="number" step="0.01" class="w-full p-3 border rounded-lg mt-1" placeholder="3.65" />
        </div>
        <div class="flex justify-end gap-4 pt-4">
          <button @click="isEditModalVisible = false" class="text-red-500 font-bold">ပယ်ဖျက်</button>
          <button @click="saveEdit" class="bg-green-800 text-white px-6 py-2 rounded-lg font-bold">သိမ်းမည်</button>
        </div>
      </div>
    </div>
  </div>
</template>