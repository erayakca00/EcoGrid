<template>
  <div id="app-container">
    <nav class="main-nav">
      <div class="nav-brand">🌱 EcoGrid <span class="v-tag">v1.0</span></div>
      <div class="nav-links">
        <button 
          @click="currentTab = 'dashboard'" 
          :class="{ active: currentTab === 'dashboard' }"
        >
          🏠 Kullanıcı Paneli
        </button>
        <button 
          @click="currentTab = 'reports'" 
          :class="{ active: currentTab === 'reports' }"
        >
          📜 Sistem Raporları (Audit)
        </button>
      </div>
    </nav>

    <main class="content">
      <Dashboard v-if="currentTab === 'dashboard'" />
      <Reports v-if="currentTab === 'reports'" />
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Dashboard from './components/Dashboard.vue'
import Reports from './components/Reports.vue' // Yeni oluşturduğun component

const currentTab = ref('dashboard')
</script>

<style>
/* Global Reset */
body { 
  margin: 0; 
  padding: 0; 
  background-color: #000000; 
  color: #e0e0e0;
  font-family: 'Inter', sans-serif;
}

#app-container {
  padding: 20px;
}

/* Modern Navigation Bar */
.main-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #1a1a1a;
  padding: 15px 30px;
  border-radius: 12px;
  margin-bottom: 30px;
  border: 1px solid #333;
}

.nav-brand {
  font-size: 1.4rem;
  font-weight: bold;
  color: #00e676;
}

.v-tag {
  font-size: 0.7rem;
  background: #333;
  padding: 2px 6px;
  border-radius: 4px;
  color: #888;
  vertical-align: middle;
}

.nav-links {
  display: flex;
  gap: 10px;
}

button {
  background: transparent;
  border: none;
  color: #aaa;
  padding: 10px 20px;
  cursor: pointer;
  border-radius: 8px;
  font-size: 1rem;
  transition: all 0.3s ease;
}

button:hover {
  background-color: #2a2a2a;
  color: white;
}

button.active {
  background-color: #00e676;
  color: #000;
  font-weight: bold;
}

.content {
  max-width: 1000px;
  margin: 0 auto;
}
</style>