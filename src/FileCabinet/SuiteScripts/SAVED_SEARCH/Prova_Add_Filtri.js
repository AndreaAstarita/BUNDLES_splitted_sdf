/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 */
 define(['N/log', 'N/search'],
 function(log, search) {
    function ssResults(SavedSearch, dynamicFilters) {
        var itemSearchObj = search.load({
          id: SavedSearch,
        });
    
        if (dynamicFilters[0]){
          itemSearchObj.filters = itemSearchObj.filters.concat(dynamicFilters);
        }
        log.debug({
          title: 'itemSearchObj.filters',
          details: itemSearchObj.filters
        });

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
            if (colJoin) {
              var colValue = result.getValue({ name: colName, join: colJoin });
            } else {
              var colValue = result.getValue({ name: colName });
            }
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


      function execute(context) {
        var arrSenzaFiltri = ssResults('customsearch_reso_gratuito',[]);
        log.debug({
            title: 'arrSenzaFiltri',
            details: arrSenzaFiltri
        });
        var filtri = [];

        filtri.push(search.createFilter({
                name: 'internalid',
                operator: search.Operator.NONEOF,
                values: '35415295'
            })
        );

        var f1 = search.createFilter({
          name: 'internalid',
          operator: search.Operator.NONEOF,
          values: '35415295'
      });
        log.debug({
          title: 'filtri',
          details: filtri
        });
        var arrConFiltri = ssResults('customsearch_reso_gratuito', filtri);
        log.debug({
            title: 'arrConFiltri',
            details: arrConFiltri
        });
     }
     return {
      execute: execute
  };
 });