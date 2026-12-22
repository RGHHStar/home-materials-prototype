const fs = require('node:fs');
const path = require('node:path');
const playwright = require('playwright');
const output = path.resolve(__dirname,'../exports/browser');
fs.mkdirSync(output,{recursive:true});
const launchOptions = process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH}
  : fs.existsSync(playwright.chromium.executablePath()) ? {} : {channel:'chrome'};
module.exports={...playwright,launchOptions,output};
