define(["N/search"], function (search) {
  function processJsonObject(jsonObject) {
    var keys = Object.keys(jsonObject);
    var resultArray = [];

    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var value = jsonObject[key];
      
      resultArray.push({
        key: key,
        value: value
      });
    }

    return resultArray;
  };
  function ssResults(SavedSearch, dynamicFilters) {
    var itemSearchObj = search.load({
      id: SavedSearch,
    });

    if (dynamicFilters[0]) {
      itemSearchObj.filters = itemSearchObj.filters.concat(dynamicFilters);
    }
    var arrItems = [];
    // [{a : 'b'},{c : 'd'}];

    var searchResultCount = itemSearchObj.runPaged().count;
    log.debug("itemSearchObj result count", searchResultCount);

    var resultSet = itemSearchObj.run();

    // now take the first portion of data.
    var currentRange = resultSet.getRange({
      start: 0,
      end: 1000,
    });

    var i = 0; // iterator for all search results
    var j = 0; // iterator for current result range 0..999

    while (j < currentRange.length) {
      // take the result row
      var result = currentRange[j];
      // and use it like this....
      var objRow = [];
      var k = 0;
    
      // Converto il JSON in un Array di array in cui per ciascun array figlio, il primo elemento è la chiave e il secondo è il valore
      // var arrayKeyValues = Object.entries(JSON.parse(r.getAllValues()));
      var arrayKeyValues = processJsonObject(result.getAllValues());
      for (var k = 0; k < result.columns.length; k++) {
        // var colName = result.columns[k].name;
        var colLabel = result.columns[k].label;
        var colJoin = result.columns[k].join;
        var colGroup = result.columns[k].summary;
        log.debug({
          title: 'colName:<br>colLabel:<br>colJoin:<br>colGroup:',
          details: colName+':<br>'+colLabel+':<br>'+colJoin+':<br>'+colGroup
        });

        var resAll = result.getAllValues();
        log.debug('resAll:',resAll);
        
        
        log.debug('resAllK:',arrayKeyValues[k]);
        var colName = arrayKeyValues[k].key;
        var colValue = arrayKeyValues[k].value;
       
        objRow.push({
          name: colName,
          label: colLabel,
          value: colValue
        });
       
      }
      arrItems.push(objRow);
      // finally:
      i++;
      j++;
      if (j == 1000) {
        // check if it reaches 1000
        j = 0; // reset j an reload the next portion
        currentRange = resultSet.getRange({
          start: i,
          end: i + 1000,
        });
      }
    }

    return arrItems;
  }
  return {
    ssResults: ssResults
  };
});

/*
ISTRUZIONI PER L'USO: 
ssResults(SavedSearch, dynamicFilters):
1 - ID della SavedSearch
2 - filtro aggiuntivo alla Saved Search

Esempio di utilizzo:
var originalInvoice = SS_MODULE.ssResults(ssCorrezioni, []);
for (j = 0; j < originalInvoice.length; j++){
    // Estraggo tutti gli elementi che hanno come label 'Customer ID'
    let oiCustomerId = originalInvoice[j].find(oI => oI['label'] === 'Customer ID');
}

// In alternativa faccio 2 cicli annidati per estrarre i valori.

2 - Create Filters:

var filtri = [];
var f1 = search.createFilter({
          name: 'internalid',
          operator: search.Operator.NONEOF,
          values: '35415295'
      });
  filtri.push(f1);
  filters.push(["custrecord_nexil_entity.type", "anyof", "CustJob"])

  var arrConFiltri = ssResults('customsearch_reso_gratuito', filtri);
  
*/