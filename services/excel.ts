import * as XLSX from 'xlsx';

export const exportToExcel = (text: string, filename: string = 'ocr-export') => {
  // Split text by lines to make it more usable in Excel
  const lines = text.split('\n').map(line => ({ Content: line.trim() })).filter(row => row.Content.length > 0);
  
  // Create a new workbook
  const wb = XLSX.utils.book_new();
  
  // Create a worksheet from the lines
  const ws = XLSX.utils.json_to_sheet(lines);

  // Set column width for better readability
  const wscols = [
    { wch: 100 } // Set width of the first column to 100 characters
  ];
  ws['!cols'] = wscols;

  // Add the worksheet to the workbook
  XLSX.utils.book_append_sheet(wb, ws, "Extracted Text");

  // Generate the file
  XLSX.writeFile(wb, `${filename}.xlsx`);
};