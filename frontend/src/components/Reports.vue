<template>
  <div class="reports-container">
    <h1>📊 Sistem Denetim ve Raporlama (Audit)</h1>

    <div class="grid-layout">
      <div class="report-card full-width">
        <div class="card-header">
          <h3>💰 Genel Cüzdan ve İşlem Geçmişi</h3>
          <span class="live-indicator">● LIVE</span>
        </div>
        <div class="table-scroll">
          <table class="wallet-table">
            <thead>
              <tr>
                <th>Kullanıcı</th>
                <th>İşlem Tipi</th>
                <th>Tutar ($)</th>
                <th>Tarih (TRT)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(log, index) in walletHistory" :key="index">
                <td>{{ log.full_name }}</td>
                <td>
                  <span :class="log.type === 'SATIŞ' ? 'income-tag' : 'expense-tag'">
                    {{ log.type }}
                  </span>
                </td>
                <td :class="log.type === 'SATIŞ' ? 'income-text' : 'expense-text'">
                  {{ log.type === 'SATIŞ' ? '+' : '-' }}${{ log.amount }}
                </td>
                <td>{{ formatTRT(log.timestamp) }}</td>
              </tr>
            </tbody>
          </table>
          <div v-if="walletHistory.length === 0" class="no-data">Veriler yükleniyor...</div>
        </div>
      </div>

      <div class="report-card full-width">
        <div class="card-header">
          <h3>🏭 Günlük Enerji Üretim Raporu</h3>
          <span class="live-indicator">● LIVE</span>
        </div>
        <div class="table-scroll">
          <table class="prod-table">
            <thead>
              <tr>
                <th>Varlık Sahibi</th>
                <th>Cihaz ID</th>
                <th>Üretim Tarihi</th>
                <th>Toplam Üretim</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in dailyProd" :key="p.asset_id + p.production_date">
                <td>{{ p.owner }}</td>
                <td class="id-text">{{ p.asset_id.substring(0, 8) }}...</td>
                <td>{{ formatDate(p.production_date) }}</td>
                <td class="energy-text">{{ p.total_kwh }} kWh</td>
              </tr>
            </tbody>
          </table>
          <div v-if="dailyProd.length === 0" class="no-data">Kriterlere uygun üretim kaydı bulunamadı.</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  data() {
    return {
      walletHistory: [],
      dailyProd: [],
      refreshInterval: null // Döngüyü yönetmek için referans
    }
  },
  async mounted() {
    // Sayfa açıldığında ilk verileri çek
    await this.fetchReports();

    // HER 3 SANİYEDE BİR VERİLERİ GÜNCELLE
    this.refreshInterval = setInterval(() => {
      this.fetchReports();
    }, 3000);
  },
  beforeUnmount() {
    // Sayfadan ayrıldığında (sekme değiştiğinde) belleği korumak için döngüyü durdur
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  },
  methods: {
    async fetchReports() {
      try {
        const [dRes, wRes] = await Promise.all([
          axios.get('http://localhost:3000/api/production/daily'),
          axios.get('http://localhost:3000/api/wallets/history')
        ]);
        
        // Yeni verileri data'ya ata (Vue otomatik olarak DOM'u günceller)
        this.dailyProd = dRes.data;
        this.walletHistory = wRes.data;
      } catch (err) {
        console.error("Dinamik veri çekme hatası:", err);
      }
    },
    formatTRT(date) {
      if (!date) return '-';
      return new Date(date).toLocaleString('tr-TR', { 
        timeZone: 'Europe/Istanbul',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    },
    formatDate(date) {
      if (!date) return '-';
      return new Date(date).toLocaleDateString('tr-TR');
    }
  }
}
</script>

<style scoped>
/* Mevcut stillerine ek olarak canlı gösterge stili */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  border-bottom: 1px solid #333;
  padding-bottom: 10px;
}

.live-indicator {
  font-size: 0.7rem;
  font-weight: bold;
  color: #00e676;
  background: rgba(0, 230, 118, 0.1);
  padding: 4px 8px;
  border-radius: 4px;
  animation: blink 2s infinite;
}

@keyframes blink {
  0% { opacity: 1; }
  50% { opacity: 0.4; }
  100% { opacity: 1; }
}

/* Diğer tablo ve kart stilleri aynen kalabilir */
.reports-container { padding: 10px; }
.grid-layout { display: flex; flex-direction: column; gap: 25px; }
.report-card { background: #151515; padding: 20px; border-radius: 12px; border: 1px solid #333; }
.full-width { width: 100%; }
h3 { color: #00e676; margin: 0; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th { text-align: left; color: #888; padding: 12px 15px; border-bottom: 2px solid #333; font-size: 0.9rem; background: #1a1a1a; }
td { text-align: left; padding: 12px 15px; border-bottom: 1px solid #222; color: #eee; vertical-align: middle; }
.income-tag { color: #00e676; font-weight: bold; }
.expense-tag { color: #ff5252; font-weight: bold; }
.income-text { color: #00e676; }
.expense-text { color: #ff5252; }
.energy-text { color: #00e676; font-weight: bold; }
.id-text { font-family: monospace; color: #666; font-size: 0.85rem; }
.table-scroll { max-height: 400px; overflow-y: auto; }
</style>