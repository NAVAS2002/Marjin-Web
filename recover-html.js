const fs = require('fs');
const readline = require('readline');

async function extractOriginalHtml() {
  const fileStream = fs.createReadStream('C:\\Users\\LANF-\\.gemini\\antigravity\\brain\\78dfecd4-4c0d-444b-8e63-c835499d14d4\\.system_generated\\logs\\transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let longestAdmin = "";
  let longestWorker = "";

  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const obj = JSON.parse(line);
      const str = JSON.stringify(obj);
      
      // Look for strings that look like the full HTML file
      if (str.includes('<title>Dashboard Administrativo - Marjin</title>') && str.includes('<!DOCTYPE html>')) {
        // Find the actual HTML block inside the JSON string
        const match = str.match(/<!DOCTYPE html>.*?<\/html>/i);
        if (match && match[0].length > longestAdmin.length) {
          longestAdmin = match[0];
        }
      }

      if (str.includes('<title>Worker Dashboard - Marjin</title>') && str.includes('<!DOCTYPE html>')) {
        const match = str.match(/<!DOCTYPE html>.*?<\/html>/i);
        if (match && match[0].length > longestWorker.length) {
          longestWorker = match[0];
        }
      }
    } catch(e) {}
  }

  if (longestAdmin) {
    fs.writeFileSync('c:\\Users\\LANF-\\OneDrive\\Desktop\\Marjin web\\dashboard-admin.recovered.html', longestAdmin.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\'));
    console.log("Recovered dashboard-admin.html (Length:", longestAdmin.length, ")");
  } else {
    console.log("Could not find dashboard-admin.html in logs");
  }

  if (longestWorker) {
    fs.writeFileSync('c:\\Users\\LANF-\\OneDrive\\Desktop\\Marjin web\\dashboard-worker.recovered.html', longestWorker.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\'));
    console.log("Recovered dashboard-worker.html (Length:", longestWorker.length, ")");
  } else {
    console.log("Could not find dashboard-worker.html in logs");
  }
}

extractOriginalHtml();
