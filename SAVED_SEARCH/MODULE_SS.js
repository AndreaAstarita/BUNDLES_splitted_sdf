function searchIfNotExported(SavedSearch) {
    let itemSearchObj = search.load({
      id: SavedSearch,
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
