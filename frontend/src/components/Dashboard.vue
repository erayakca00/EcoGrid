<template>
  <div class="dashboard">
    <h1>🌱 EcoGrid Dashboard</h1>

    <div v-if="loading" class="loading">Sistem Yükleniyor...</div>

    <div v-else>
      <div class="card profile">
        <h2>👤 {{ user.full_name }}</h2>
        <p>Rol: <strong>{{ user.role }}</strong></p>
        <div class="wallet">
          <span>Cüzdan Bakiyesi:</span>
          <span class="amount">${{ user.wallet_balance }}</span>
        </div>
      </div>

      <div class="card">
        <h3>⚡ Enerji Üretim Geçmişi</h3>
        <EnergyChart :history="chartHistory" />
      </div>

      <div class="card">
        <h3>💰 Son İşlemler</h3>
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Tarih (TRT)</th>
                <th>İşlem Tipi</th>
                <th>Miktar (kWh)</th>
                <th>Toplam Tutar ($)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="trade in trades" :key="trade.id">
                <td>{{ formatToTurkeyTime(trade.trade_at || trade.timestamp) }}</td>
                <td :class="trade.seller_id === user.id ? 'sell' : 'buy'">
                  {{ trade.seller_id === user.id ? 'SATIŞ' : 'ALIM' }}
                </td>
                <td>{{ trade.amount_kwh }}</td>
                <td>${{ trade.total_price }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="trades.length === 0" class="no-data">Henüz işlem bulunamadı.</div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
import EnergyChart from './EnergyChart.vue';

export default {
  components: { EnergyChart },
  data() {
    return {
      loading: true,
      selectedUserId: '0c0bd702-20af-4935-be50-f4a81b270b99', 
      user: null,
      chartHistory: [],
      trades: [],
      refreshInterval: null
    };
  },
  async mounted() {
    await this.initSystem();
  },
  beforeUnmount() {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  },
  methods: {
    async initSystem() {
      try {
      // 1. Ana kullanıcıyı (Ahmet) otomatik olarak başlat/al
        const initRes = await axios.post('http://localhost:3000/api/init-user');
        this.user = initRes.data.user;
        const userId = this.user.id;

        // 2. Verileri yükle
        await this.loadDashboard(userId);

        // 3. Otomatik yenilemeyi başlat
        setInterval(() => this.loadDashboard(userId), 3000);
    
        this.loading = false;
      } catch (err) {
          console.error("Bağlantı Hatası:", err);
        }
    },

    async loadDashboard(userId) {
      const dashRes = await axios.get(`http://localhost:3000/api/dashboard/${userId}`);
      this.user = dashRes.data.user;
      this.chartHistory = dashRes.data.chartData;

      const tradeRes = await axios.get(`http://localhost:3000/api/trades/${userId}`);
      this.trades = tradeRes.data;
    },  

    startAutoRefresh() {
      this.refreshInterval = setInterval(() => {
        this.loadDashboard(this.selectedUserId);
      }, 3000);
    },

    formatToTurkeyTime(timestamp) {
      if (!timestamp) return "-";
      return new Date(timestamp).toLocaleString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    },

    isSeller(trade) {
      if (!this.user || !trade) return false;
      return trade.seller_id === this.user.id || trade.seller_name === this.user.full_name;
    }
  }
};
</script>

<style scoped>
/* Mevcut stilleriniz geçerli */
.dashboard { max-width: 800px; margin: 0 auto; font-family: sans-serif; padding: 20px; }
.card { background-color: #1a1a1a; border: 1px solid #333; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.5); }
.selector-card { display: flex; align-items: center; gap: 15px; border-left: 5px solid #00e676 !important; background-color: #252525 !important; }
.dark-select { background: #333; color: white; padding: 8px 15px; border-radius: 5px; border: 1px solid #444; cursor: pointer; }
h1, h2, h3 { color: #ffffff; }
.amount { color: #00e676; font-weight: bold; margin-left: 10px; }
.wallet { font-size: 1.5em; color: #b0b0b0; }
.table-container { max-height: 400px; overflow-y: auto; border: 1px solid #333; border-radius: 4px; }
table { width: 100%; border-collapse: collapse; }
th { border-bottom: 1px solid #444; color: #888; text-align: left; padding: 10px; position: sticky; top: 0; background-color: #1a1a1a; }
td { border-bottom: 1px solid #333; padding: 10px; color: #ddd; }
.sell { color: #00e676; font-weight: bold; }
.buy { color: #ff5252; font-weight: bold; }
.auto-refresh-tag { font-size: 0.8rem; color: #00e676; font-style: italic; margin-left: auto; }
.loading, .no-data { color: #bbb; text-align: center; padding: 40px; }
</style>