const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const db = require('../config/db'); // Use our DB connection
const { processEnergyReading } = require('./orchestrator');

// 1. Load the Protocol Buffer definition
const PROTO_PATH = path.join(__dirname, '../../specs/meter_service.proto');
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const meterProto = grpc.loadPackageDefinition(packageDefinition).ecogrid;

// 2. Implement the "StreamReadings" function
// This function runs every time a Smart Meter pushes data to us.
function StreamReadings(call, callback) {
  let count = 0;

  console.log('📡 gRPC: New Meter Stream Connected');

  // 'data' event fires for every incoming message in the stream
  call.on('data', async (reading) => {
    count++;
    console.log(`⚡ Received Reading: Asset ${reading.asset_id} | ${reading.value_kwh} kWh`);

    // Insert into Database
    try {
        const query = `
            INSERT INTO meter_readings (asset_id, value_kwh, timestamp)
            VALUES ($1, $2, $3)
        `;
        // We use the timestamp from the meter, or current time if missing
        const ts = reading.timestamp || new Date().toISOString();
        await db.query(query, [reading.asset_id, reading.value_kwh, ts]);
        
        // Trigger Orchestrator (Fire and Forget)
        processEnergyReading(reading.asset_id, reading.value_kwh);
    } catch (err) {
        console.error('DB Error saving reading:', err.message);
    }
  });

  // 'end' event fires when the meter stops sending
  call.on('end', () => {
    console.log(`✅ Stream ended. Total readings processed: ${count}`);
    callback(null, { 
        success: true, 
        message: 'Stream processed successfully', 
        readings_processed: count 
    });
  });
}

// 3. Start the gRPC Server
function startGrpcServer() {
  const server = new grpc.Server();
  server.addService(meterProto.MeterService.service, { StreamReadings: StreamReadings });
  
  const GRPC_PORT = '0.0.0.0:50051';
  server.bindAsync(GRPC_PORT, grpc.ServerCredentials.createInsecure(), () => {
    console.log(`🚀 gRPC Server running at ${GRPC_PORT}`);
    server.start();
  });
}

// Export the start function so we can run it from server.js
module.exports = { startGrpcServer };