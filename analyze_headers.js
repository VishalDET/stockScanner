import * as XLSX from 'xlsx';
import * as fs from 'fs';

const buf = fs.readFileSync('data1.xlsx');
const wb = XLSX.read(buf, { type: 'buffer' });
const sheet = wb.Sheets[wb.SheetNames[0]];
const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

if (jsonData.length > 0) {
    console.log('Headers:', JSON.stringify(jsonData[0], null, 2));
} else {
    console.log('No data found');
}
