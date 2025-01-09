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

    // Helper function to get value by label
    function getValueByLabel(row, targetLabel) {
        const field = row.find(col => col.label === targetLabel);
        return field ? field.value : undefined;
    }

    // Helper function to get field info by label
    function getFieldByLabel(row, targetLabel) {
        return row.find(col => col.label === targetLabel);
    }

    // Process join configuration
    let joinLabels = [];
    let customConditions = null;
    
    if (Array.isArray(joinConfig)) {
        // Simple label-based join
        joinLabels = joinConfig;
        if (joinLabels.length === 0) {
            throw new Error('Join labels array cannot be empty');
        }
    } else if (typeof joinConfig === 'object') {
        // Advanced join configuration
        joinLabels = joinConfig.labels || [];
        customConditions = joinConfig.conditions;
        
        if (!customConditions && joinLabels.length === 0) {
            throw new Error('Either join labels or custom conditions must be specified');
        }
    } else {
        throw new Error('Invalid join configuration');
    }

    // Helper function to evaluate custom conditions
    function evaluateCustomConditions(row1, row2) {
        if (!customConditions) return true;
        
        return customConditions(
            // Helper to get value from row1 by label
            (label) => getValueByLabel(row1, label),
            // Helper to get value from row2 by label
            (label) => getValueByLabel(row2, label)
        );
    }

    // Helper function to create composite key from join labels
    function createCompositeKey(row) {
        return joinLabels.map(label => {
            const fieldValue = getValueByLabel(row, label);
            return fieldValue !== undefined ? fieldValue : null;
        }).join('||');
    }

    // Create a map from result_2 for faster lookup
    const result2Map = new Map();
    result_2.forEach(row => {
        if (joinLabels.length > 0) {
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
        
        if (joinLabels.length > 0) {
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
                    // Check if a field with the same label already exists
                    const existingField = getFieldByLabel(row1, col2.label);
                    if (!existingField) {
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
            const combinedRow = [...row1];
            const uniqueResult2Labels = new Set(
                result_2[0]?.map(col => col.label).filter(label => 
                    !row1.some(col1 => col1.label === label)
                ) || []
            );
            uniqueResult2Labels.forEach(label => {
                const field2 = result_2[0]?.find(col => col.label === label);
                combinedRow.push({
                    name: field2?.name || label.toLowerCase().replace(/\s+/g, '_'),
                    label: label,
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
                
                // Add null values for result_1 unique labels
                const uniqueResult1Labels = new Set(
                    result_1[0]?.map(col => col.label).filter(label => 
                        !row2.some(col2 => col2.label === label)
                    ) || []
                );
                uniqueResult1Labels.forEach(label => {
                    const field1 = result_1[0]?.find(col => col.label === label);
                    newRow.push({
                        name: field1?.name || label.toLowerCase().replace(/\s+/g, '_'),
                        label: label,
                        value: null
                    });
                });

                // Add all fields from row2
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
