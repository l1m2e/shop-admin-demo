import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
// Configures the generated fetch client (base URL, auth header, 401 handling) before any request.
import './lib/api'
import './styles/index.css'

createApp(App).use(router).mount('#app')
