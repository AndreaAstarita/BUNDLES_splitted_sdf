function getJoin(result_1, result_2, joinConfig, joinType = 'inner') {
    // Validate inputs
    if (!Array.isArray(result_1) || !Array.isArray(result_2)) {
        throw new Error('Result sets must be arrays');
    }

    // Validate join type
    const validJoinTypes = ['inner', 'left', 'right', 'full'];
    if (!validJoinTypes.includes(joinType.toLowerCase())) {
        throw new Error('Invalid join type. Must be one of: inner, left, right, full');
    }

    // Process join configuration
    let joinFields = [];
    let customConditions = null;
    
    if (Array.isArray(joinConfig)) {
        // Simple field-based join
        joinFields = joinConfig;
        if (joinFields.length === 0) {
            throw new Error('Join fields array cannot be empty');
        }
    } else if (typeof joinConfig === 'object') {
        // Advanced join configuration
        joinFields = joinConfig.fields || [];
        customConditions = joinConfig.conditions;
        
        if (!customConditions && joinFields.length === 0) {
            throw new Error('Either join fields or custom conditions must be specified');
        }
    } else {
        throw new Error('Invalid join configuration');
    }

    // Helper function to evaluate custom conditions
    function evaluateCustomConditions(row1, row2) {
        if (!customConditions) return true;
        
        return customConditions(
            // Helper to get value from row1
            (field) => row1.find(col => col.name === field)?.value,
            // Helper to get value from row2
            (field) => row2.find(col => col.name === field)?.value
        );
    }

    // Helper function to create composite key from join fields
    function createCompositeKey(row) {
        return joinFields.map(field => {
            const fieldValue = row.find(col => col.name === field)?.value;
            return fieldValue !== undefined ? fieldValue : null;
        }).join('||');
    }

    // Create a map from result_2 for faster lookup
    const result2Map = new Map();
    result_2.forEach(row => {
        if (joinFields.length > 0) {
            const compositeKey = createCompositeKey(row);
            if (!compositeKey.includes('null')) {
                if (!result2Map.has(compositeKey)) {
                    result2Map.set(compositeKey, []);
                }
                result2Map.get(compositeKey).push(row);
            }
        } else {
            // When using only custom conditions, store all rows
            if (!result2Map.has('all')) {
                result2Map.set('all', []);
            }
            result2Map.get('all').push(row);
        }
    });

    // Create a set to track matched result_2 rows for full/right outer join
    const matchedResult2Rows = new Set();

    // Process result_1 rows
    let joinedResults = result_1.map(row1 => {
        let matchingRows = [];
        
        if (joinFields.length > 0) {
            const compositeKey = createCompositeKey(row1);
            if (!compositeKey.includes('null')) {
                matchingRows = result2Map.get(compositeKey) || [];
            }
        } else {
            matchingRows = result2Map.get('all') || [];
        }

        // Apply custom conditions if specified
        if (customConditions) {
            matchingRows = matchingRows.filter(row2 => evaluateCustomConditions(row1, row2));
        }

        if (matchingRows.length > 0) {
            // Create combined rows for all matches
            return matchingRows.map(matchingRow => {
                matchedResult2Rows.add(matchingRow);
                const combinedRow = [...row1];
                matchingRow.forEach(col2 => {
                    if (!joinFields.includes(col2.name)) {
                        combinedRow.push({
                            name: col2.name,
                            label: col2.label,
                            value: col2.value
                        });
                    }
                });
                return combinedRow;
            });
        } else if (joinType === 'left' || joinType === 'full') {
            // For left outer join, keep row1 and add null values for result_2 columns
            const combinedRow = [...row1]; // Crea un nuovo arra con il contenuto dell'altro.
            const uniqueResult2Columns = new Set(
                result_2[0]?.map(col => col.name).filter(name => !joinFields.includes(name)) || []
            );
            uniqueResult2Columns.forEach(colName => {
                combinedRow.push({
                    name: colName,
                    label: colName,
                    value: null
                });
            });
            return [combinedRow];
        }
        
        return [];
    }).flat().filter(row => row !== null);

    // Handle right outer join and full outer join
    if (joinType === 'right' || joinType === 'full') {
        result_2.forEach(row2 => {
            if (!matchedResult2Rows.has(row2)) {
                const newRow = [];
                
                // Add null values for result_1 columns (except join fields)
                const uniqueResult1Columns = new Set(
                    result_1[0]?.map(col => col.name).filter(name => !joinFields.includes(name)) || []
                );
                uniqueResult1Columns.forEach(colName => {
                    newRow.push({
                        name: colName,
                        label: colName,
                        value: null
                    });
                });

                // Add join field values and result_2 columns
                row2.forEach(col2 => {
                    newRow.push({
                        name: col2.name,
                        label: col2.label,
                        value: col2.value
                    });
                });

                joinedResults.push(newRow);
            }
        });
    }

    return joinedResults;
}
