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
      itemSearchObj.filters = dynamicFilters;
    }

    var arrItems = [];

    var searchResultCount = itemSearchObj.runPaged().count;
    log.debug("itemSearchObj result count", searchResultCount);

    var resultSet = itemSearchObj.run();

    resultSet.each(function (result) {
      var objRow = [];
      var arrayKeyValues = processJsonObject(result.getAllValues());

      for (var k = 0; k < result.columns.length; k++) {
        var colLabel = result.columns[k].label;
        var colJoin = result.columns[k].join;
        var colGroup = result.columns[k].summary;

        var colName = arrayKeyValues[k].key;
        var colValue = arrayKeyValues[k].value;

        objRow.push({
          name: colName,
          label: colLabel,
          value: colValue
        });
      }

      arrItems.push(objRow);

      return true; // Continue iterating
    });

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