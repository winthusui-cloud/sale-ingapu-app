import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/style.css' // ဒါက ခုနက ဆောက်လိုက်တဲ့ CSS ကို ချိတ်တာပါ

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')