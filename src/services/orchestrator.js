const db = require('../config/db');
const soap = require('soap');
const { getCloudCoverage } = require('./weatherService');
const { calculateTradeTotal } = require('./billingService');

async function processEnergyReading(assetId, generatedKwh) {
  try {
    // 1. External API Integration (Weather)
    const cloudCover = await getCloudCoverage();
    const efficiencyRes = await db.query(`SELECT get_solar_efficiency($1) as eff`, [cloudCover]);
    const efficiency = efficiencyRes.rows[0].eff;

    // 2. Business Process Layer: Find a Buyer
    const buyerRes = await db.query(`SELECT id, wallet_balance FROM users WHERE full_name = 'Neighbor Bob' LIMIT 1`);
    
    if (buyerRes.rows.length > 0) {
        const buyer = buyerRes.rows[0];
        const assetRes = await db.query(`SELECT user_id FROM assets WHERE id = $1`, [assetId]);
        const sellerId = assetRes.rows[0].user_id;

        // 3. Service Component Layer: Use Billing Component to calculate costs
        const bill = calculateTradeTotal(generatedKwh);
        const price = bill.total;

        // 4. Operational Layer: Conditional Trade Execution
        if (parseFloat(buyer.wallet_balance) >= parseFloat(price)) {
            // Execute the Database Stored Procedure
            await db.query(`CALL process_trade($1, $2, $3, $4)`, [
                sellerId, buyer.id, generatedKwh, price
            ]);
            
            console.log(`💰 BILLING: Subtotal $${bill.subtotal} + Tax $${bill.tax}`);
            console.log(`✅ TRADE: Sold ${generatedKwh}kWh for $${price}`);

            // 5. Governance Layer: Report to National Grid via SOAP
            soap.createClient('http://localhost:8000/wsdl?wsdl', (err, client) => {
              if (!err && client) {
              const reportData = {
              reportDate: new Date().toISOString(),
              totalGeneration: generatedKwh.toString(),
              gridStatus: 'STABLE'
            };

        client.SubmitDailyReport(reportData, async (soapErr, result) => {
            if (!soapErr) {
                // LOG THE XML DATA TO THE DB
                const xmlSent = client.lastRequest; // node-soap provides the last XML sent
                await db.query(
                    "INSERT INTO grid_compliance_logs (payload_xml, status) VALUES ($1, $2)",
                    [xmlSent, 'SENT']
                );
                console.log('📜 SOAP: XML Report logged in Database.');
            }
        });
    }
});

        } else {
            console.log(`⚠️ SKIP: Buyer (Bob) is out of money ($${buyer.wallet_balance})`);
        }
    }
  } catch (error) {
    console.error('❌ Orchestrator caught an error:', error.message);
  }
}

module.exports = { processEnergyReading };