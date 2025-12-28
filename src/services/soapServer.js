const soap = require('soap');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Define the Service Logic
const service = {
  NationalGridService: {
    NationalGridPort: {
      SubmitDailyReport: function(args) {
        console.log('📝 SOAP: Received Grid Report');
        console.log(`   - Date: ${args.reportDate}`);
        console.log(`   - Total Gen: ${args.totalGeneration} kWh`);
        console.log(`   - Status: ${args.gridStatus}`);

        return {
          ackStatus: 'RECEIVED',
          message: 'Report logged by National Grid system.'
        };
      }
    }
  }
};

// Start the SOAP Server (Running on a separate port: 8000)
function startSoapServer() {
  const xmlPath = path.join(__dirname, '../../specs/grid_compliance.wsdl');
  const xml = fs.readFileSync(xmlPath, 'utf8');

  const server = http.createServer(function(request, response) {
    response.end('404: Not Found: ' + request.url);
  });

  server.listen(8000);
  soap.listen(server, '/wsdl', service, xml, function(){
    console.log('📜 SOAP Server running at http://localhost:8000/wsdl?wsdl');
  });
}

module.exports = { startSoapServer };