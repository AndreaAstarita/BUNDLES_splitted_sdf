// Sample data structure for examples
const invoices = ssResults('customsearch_invoices', [], 0, 1000);
const payments = ssResults('customsearch_payments', [], 0, 1000);
const items = ssResults('customsearch_items', [], 0, 1000);
const customers = ssResults('customsearch_customers', [], 0, 1000);

// Example 1: Simple Invoice-Payment Matching
// Match invoices with their corresponding payments based on reference number
const invoicePayments = getJoin(invoices, payments, {
    fields: ['refnumber'],
    conditions: (invoice, payment) => {
        // Only match payments made within 30 days of invoice date
        const invoiceDate = new Date(invoice('trandate'));
        const paymentDate = new Date(payment('trandate'));
        const daysDiff = Math.abs(paymentDate - invoiceDate) / (1000 * 60 * 60 * 24);
        return daysDiff <= 30;
    }
}, 'left');

// Example 2: Price Range Matching
// Match items with similar items in a specific price range
const similarItems = getJoin(items, items, {
    fields: ['category'], // Match items in same category
    conditions: (item1, item2) => {
        const price1 = parseFloat(item1('baseprice'));
        const price2 = parseFloat(item2('baseprice'));
        
        // Items within 10% price range but not the same item
        return item1('internalid') !== item2('internalid') && 
               Math.abs(price1 - price2) / price1 <= 0.1;
    }
});

// Example 3: Customer Territory Assignment
// Match customers with sales territories based on address
const customerTerritories = getJoin(customers, territories, {
    conditions: (customer, territory) => {
        // Check if customer's zipcode falls within territory range
        const customerZip = parseInt(customer('zipcode'));
        const territoryStartZip = parseInt(territory('ziprange_start'));
        const territoryEndZip = parseInt(territory('ziprange_end'));
        
        return customerZip >= territoryStartZip && 
               customerZip <= territoryEndZip &&
               customer('country') === territory('country');
    }
});

// Example 4: Time-based Inventory Matching
// Match inventory counts with sales orders based on date ranges
const inventorySales = getJoin(inventory, sales, {
    fields: ['itemid'],
    conditions: (inventory, sale) => {
        const inventoryDate = new Date(inventory('countdate'));
        const saleDate = new Date(sale('trandate'));
        
        // Match sales within 7 days after inventory count
        return saleDate > inventoryDate && 
               (saleDate - inventoryDate) <= 7 * 24 * 60 * 60 * 1000;
    }
});

// Example 5: Multi-Currency Transaction Matching
// Match transactions across different currencies with exchange rate consideration
const currencyTransactions = getJoin(transactions1, transactions2, {
    fields: ['customerid'],
    conditions: (trans1, trans2) => {
        const amount1 = parseFloat(trans1('amount'));
        const amount2 = parseFloat(trans2('amount'));
        const exchangeRate = parseFloat(trans2('exchangerate'));
        
        // Match transactions where amounts are equivalent after exchange rate
        const convertedAmount = amount2 * exchangeRate;
        return Math.abs(amount1 - convertedAmount) < 0.01;
    }
});

// Example 6: Customer Segmentation Matching
// Match customers with marketing segments based on multiple criteria
const customerSegments = getJoin(customers, segments, {
    conditions: (customer, segment) => {
        const customerLifetimeValue = parseFloat(customer('lifetimevalue'));
        const customerOrderCount = parseInt(customer('ordercount'));
        const lastOrderDate = new Date(customer('lastorderdate'));
        const today = new Date();
        const daysSinceLastOrder = (today - lastOrderDate) / (1000 * 60 * 60 * 24);
        
        return customerLifetimeValue >= parseFloat(segment('min_ltv')) &&
               customerLifetimeValue <= parseFloat(segment('max_ltv')) &&
               customerOrderCount >= parseInt(segment('min_orders')) &&
               daysSinceLastOrder <= parseInt(segment('recency_days'));
    }
});

// Example 7: Fuzzy Name Matching
// Match records with similar names (e.g., for duplicate detection)
const duplicateRecords = getJoin(records1, records2, {
    conditions: (record1, record2) => {
        const name1 = record1('entityname').toLowerCase();
        const name2 = record2('entityname').toLowerCase();
        
        // Simple Levenshtein distance implementation
        function levenshteinDistance(str1, str2) {
            const m = str1.length;
            const n = str2.length;
            const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
            
            for (let i = 0; i <= m; i++) dp[i][0] = i;
            for (let j = 0; j <= n; j++) dp[0][j] = j;
            
            for (let i = 1; i <= m; i++) {
                for (let j = 1; j <= n; j++) {
                    if (str1[i - 1] === str2[j - 1]) {
                        dp[i][j] = dp[i - 1][j - 1];
                    } else {
                        dp[i][j] = 1 + Math.min(
                            dp[i - 1][j],     // deletion
                            dp[i][j - 1],     // insertion
                            dp[i - 1][j - 1]  // substitution
                        );
                    }
                }
            }
            return dp[m][n];
        }
        
        // Match if names are similar but not identical
        const distance = levenshteinDistance(name1, name2);
        return distance > 0 && distance <= 2; // Allow up to 2 character differences
    }
});

// Example 8: Hierarchical Data Matching
// Match employees with their managers and skip-level managers
const employeeHierarchy = getJoin(employees, employees, {
    conditions: (employee, manager) => {
        // Match direct and skip-level reporting relationships
        return employee('supervisorid') === manager('internalid') ||
               employee('supervisorid') === manager('supervisorid');
    }
});


// -------------------------- JOIN BASATO SU ETICHETTE ------------------------------ //

// Example 1: Simple label-based join
const joined = getJoin(results1, results2, ['Amount', 'Customer Name']);

// Example 2: Custom conditions using labels
const joinedWithConditions = getJoin(results1, results2, {
    labels: ['Subsidiary'],
    conditions: (row1Value, row2Value) => {
        // Values are retrieved by label
        const amount1 = parseFloat(row1Value('Amount'));
        const amount2 = parseFloat(row2Value('Amount'));
        return Math.abs(amount1 - amount2) < 10;
    }
}, 'left');

// Example 3: Join only using custom conditions
const customJoin = getJoin(results1, results2, {
    conditions: (row1Value, row2Value) => {
        return row1Value('Amount') === row2Value('Amount') &&
               row1Value('Customer Name') === row2Value('Customer Name');
    }
});
