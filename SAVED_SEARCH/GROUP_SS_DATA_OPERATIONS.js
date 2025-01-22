function transformDataSet(data, lineFields, mathOperations = {}) {
  // Create a key for grouping records based on common fields
  const getGroupKey = (record) => {
    const commonFields = record.filter(item => 
      !lineFields.includes(item.label) && 
      !Object.keys(mathOperations).includes(item.label)  // Exclude math operation fields from key
    );
    return JSON.stringify(commonFields);
  };

  // Helper function to perform mathematical operations
  const calculateMathOperation = (values, operation) => {
    if (!values.length) return 0;
    switch(operation) {
      case 'sum':
        return values.reduce((sum, val) => sum + (Number(val) || 0), 0);
      case 'avg':
        return values.reduce((sum, val) => sum + (Number(val) || 0), 0) / values.length;
      case 'max':
        return Math.max(...values.map(val => Number(val) || 0));
      case 'min':
        return Math.min(...values.map(val => Number(val) || 0));
      default:
        return values[0];
    }
  };

  // Group records by common fields
  const groups = data.reduce((acc, record) => {
    const key = getGroupKey(record);
    if (!acc[key]) {
      acc[key] = {
        commonFields: record.filter(item => 
          !lineFields.includes(item.label) && 
          !Object.keys(mathOperations).includes(item.label)  // Exclude math operation fields
        ),
        items: [],
        mathResults: {}
      };
    }

    // Process line items
    var itemfields = {}
    for(var i = 0; i < lineFields.length; i++) {
      const lineField = lineFields[i];
      const lineFieldData = record.find(item => item.label === lineField)?.value;
      itemfields[lineField] = lineFieldData;
    }
    acc[key].items.push(itemfields);

    // Process mathematical operations
    Object.entries(mathOperations).forEach(([field, operation]) => {
      const fieldValue = record.find(item => item.label === field)?.value;
      if (!acc[key].mathResults[field]) {
        acc[key].mathResults[field] = [];
      }
      acc[key].mathResults[field].push(fieldValue);
    });

    return acc;
  }, {});

  // Transform groups into final format with calculated results
  return Object.values(groups).map(group => [
    ...group.commonFields,
    { 
      items: group.items,
      calculations: Object.entries(mathOperations).reduce((acc, [field, operation]) => {
        acc[`${field}_${operation}`] = calculateMathOperation(group.mathResults[field], operation);
        return acc;
      }, {})
    }
  ]);
}


// Example usage:
const data = [
  [{label: "ID", value: "1"}, {label: "Type", value: "A"}, {label: "Line", value: "L1"}, {label: "Amount", value: "100"}],
  [{label: "ID", value: "1"}, {label: "Type", value: "A"}, {label: "Line", value: "L2"}, {label: "Amount", value: "200"}]
];
const lineFields = ["Line"];
const mathOperations = {
  "Amount": "sum"  // Will sum up all Amount values for each group
};

const result = transformDataSet(data, lineFields, mathOperations);
/* Result would look like:
[
  {label: "ID", value: "1"},
  {label: "Type", value: "A"},
  {
    items: [
      {Line: "L1"},
      {Line: "L2"}
    ],
    calculations: {
      Amount_sum: 300
    }
  }
]
*/
