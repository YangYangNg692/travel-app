const { chromium } = require('playwright');
const ejs = require('ejs');
const fs = require('fs');

async function generatePDF(data, outputPath) {
  const html = await ejs.renderFile('templates/print.ejs', data);

  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.setContent(html);

  await page.pdf({
    path: outputPath,
    format: 'A4',
    printBackground: true
  });

  await browser.close();
}

module.exports = { generatePDF };