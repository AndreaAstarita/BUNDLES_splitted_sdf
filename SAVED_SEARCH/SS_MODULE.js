define(["N/search"], function (search) {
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
      for (k === 0; k < resultSet.columns.length; k++) {
        var colName = resultSet.columns[k].name;
        var colLabel = resultSet.columns[k].label;
        var colJoin = resultSet.columns[k].join;
        var colGroup = resultSet.columns[k].summary;
        var colValue = result.getValue({ name: colName, summary: colGroup, join: colJoin});
        /*
        if (colJoin) {
          var colValue = result.getValue({ name: colName, join: colJoin });
        } else if(colGroup){
          var colValue = result.getValue({ name: colName, summary: colGroup});
        }else if(colGroup && colJoin){
          var colValue = result.getValue({ name: colName, summary: colGroup, join: colJoin});
        }
         else{
          var colValue = result.getValue({ name: colName});
        }
        */
        objRow.push({
          name: colName,
          label: colLabel,
          value: colValue,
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

*/