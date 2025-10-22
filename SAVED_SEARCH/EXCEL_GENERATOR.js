define(["N/file", "./SS_MODULE_V5"], function (file, SS_MODULE) {
  
  function createExcelFromSavedSearches(savedSearchConfigs, fileName) {
    var workbook = {
      sheets: []
    };
    
    // Processa ogni Saved Search
    for (var i = 0; i < savedSearchConfigs.length; i++) {
      var config = savedSearchConfigs[i];
      var ssId = config.searchId;
      var sheetName = config.sheetName || 'Sheet' + (i + 1);
      var filters = config.filters || [];
      var startRecord = config.startRecord;
      var endRecord = config.endRecord;
      
      try {
        // Esegue ssResults per ottenere i dati
        var rawResults = SS_MODULE.ssResults(ssId, filters, startRecord, endRecord);
        
        // Comprime l'output per avere un formato più pulito
        var compressedResults = SS_MODULE.compressOutput(rawResults);
        
        // Crea il foglio Excel
        var sheet = createExcelSheet(compressedResults, sheetName);
        workbook.sheets.push(sheet);
        
        log.debug('Sheet creato', 'Sheet: ' + sheetName + ', Righe: ' + compressedResults.length);
        
      } catch (e) {
        log.error('Errore processing Saved Search', 'ID: ' + ssId + ', Error: ' + e.message);
        
        // Crea un foglio di errore
        var errorSheet = {
          name: sheetName,
          data: [
            ['Errore', 'Dettagli'],
            ['Saved Search ID', ssId],
            ['Messaggio Errore', e.message]
          ]
        };
        workbook.sheets.push(errorSheet);
      }
    }
    
    // Genera il file Excel
    var excelContent = generateExcelContent(workbook);
    
    // Crea e salva il file Excel
    var fileObj = file.create({
      name: fileName || 'SavedSearchResults.xls',
      fileType: file.Type.EXCEL,
      contents: excelContent,
      folder: -15 // File Cabinet root
    });
    
    var fileId = fileObj.save();
    
    log.audit('File Excel creato', 'File ID: ' + fileId + ', Nome: ' + fileName);
    
    return {
      fileId: fileId,
      fileName: fileName,
      sheetsCount: workbook.sheets.length
    };
  }
  
  function createExcelSheet(data, sheetName) {
    if (!data || data.length === 0) {
      return {
        name: sheetName,
        data: [['Nessun dato disponibile']]
      };
    }
    
    // Estrae le intestazioni dalle chiavi del primo oggetto
    var headers = Object.keys(data[0]);
    var sheetData = [headers];
    
    // Aggiunge i dati
    for (var i = 0; i < data.length; i++) {
      var row = [];
      for (var j = 0; j < headers.length; j++) {
        var value = data[i][headers[j]] || '';
        // Pulisce il valore per Excel
        row.push(cleanValueForExcel(value));
      }
      sheetData.push(row);
    }
    
    return {
      name: sheetName,
      data: sheetData
    };
  }
  
  function cleanValueForExcel(value) {
    if (value === null || value === undefined) return '';
    
    // Converte a stringa e rimuove caratteri problematici
    var cleanValue = String(value)
      .replace(/"/g, '""')  // Escape delle virgolette
      .replace(/\n/g, ' ')  // Rimuove i line break
      .replace(/\r/g, ' ');
    
    return cleanValue;
  }
  
  function generateExcelContent(workbook) {
    // Genera XML per Excel multisheet (.xls)
    var xml = '<?xml version="1.0"?>\n';
    xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
    xml += ' xmlns:o="urn:schemas-microsoft-com:office:office"\n';
    xml += ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n';
    xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"\n';
    xml += ' xmlns:html="http://www.w3.org/TR/REC-html40">\n';
    
    // Aggiunge ogni foglio
    for (var i = 0; i < workbook.sheets.length; i++) {
      var sheet = workbook.sheets[i];
      xml += '<Worksheet ss:Name="' + escapeXml(sheet.name) + '">\n';
      xml += '<Table>\n';
      
      // Aggiunge le righe
      for (var j = 0; j < sheet.data.length; j++) {
        xml += '<Row>\n';
        var row = sheet.data[j];
        
        for (var k = 0; k < row.length; k++) {
          var cellValue = escapeXml(String(row[k] || ''));
          xml += '<Cell><Data ss:Type="String">' + cellValue + '</Data></Cell>\n';
        }
        
        xml += '</Row>\n';
      }
      
      xml += '</Table>\n';
      xml += '</Worksheet>\n';
    }
    
    xml += '</Workbook>';
    return xml;
  }
  
  function escapeXml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
  
  return {
    createExcelFromSavedSearches: createExcelFromSavedSearches
  };
});

/*
ESEMPIO DI UTILIZZO:

var EXCEL_GEN = require('./EXCEL_GENERATOR');

var savedSearchConfigs = [
  {
    searchId: 'customsearch123',
    sheetName: 'Fatture',
    filters: [],
    startRecord: 0,
    endRecord: 1000
  },
  {
    searchId: 'customsearch456', 
    sheetName: 'Clienti',
    filters: [
      {
        name: 'subsidiary',
        operator: 'anyof',
        values: ['1']
      }
    ]
  },
  {
    searchId: 'customsearch789',
    sheetName: 'Articoli'
  }
];

var result = EXCEL_GEN.createExcelFromSavedSearches(
  savedSearchConfigs, 
  'Report_MultipleSearches.xls'
);

log.debug('Risultato', result);
*/