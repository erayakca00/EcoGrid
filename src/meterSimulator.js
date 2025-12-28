const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const db = require('./config/db'); // Needed to find your Asset ID

// Load Proto
const PROTO_PATH = path.join(__dirname, '../specs/meter_service.proto');
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const meterProto = grpc.loadPackageDefinition(packageDefinition).ecogrid;

async function startSimulation() {
  // 1. Fetch your Asset ID from the DB (The one created by the Dashboard)
  const res = await db.query("SELECT id FROM assets LIMIT 1");
  if (res.rows.length === 0) {
    console.error("❌ No Assets found! Open the Dashboard first to create a user.");
    process.exit(1);
  }
  const ASSET_ID = res.rows[0].id;
  console.log(`🎯 Simulating Meter for Asset: ${ASSET_ID}`);

  // 2. Connect to gRPC Server
  const client = new meterProto.MeterService('localhost:50051', grpc.credentials.createInsecure());
  const stream = client.StreamReadings((error, response) => {
    if (error) console.error('Error:', error);
    else console.log('✅ Server Response:', response);
  });

  // 3. Start Sending Data Loop
  let counter = 0;
  setInterval(() => {
    counter++;
    
    // Simulate Random Solar Generation (0.0 to 3.0 kWh)
    // We add some variance to make the chart look real
    const randomValue = (Math.random() * 3).toFixed(2);
    
    console.log(`📤 Sending Reading #${counter}: ${randomValue} kWh`);

    stream.write({
      asset_id: ASSET_ID,
      value_kwh: parseFloat(randomValue),
      timestamp: new Date().toISOString(),
      voltage: 220.5
    });

  }, 3000); // Send data every 3 seconds
}

startSimulation();