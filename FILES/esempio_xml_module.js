/**
 * @NApiVersion 2.0
 * @NScriptType UserEventScript
 */
define(['N/log', 'N/record', './MODULE_XML_PDF_CSV'],
    /**
     * @param {log} log
     * @param {record} record
     */
    function (log, record, module_xml_pdf) {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */
        function beforeLoad(scriptContext) {

        }

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        function beforeSubmit(scriptContext) {

        }

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        function afterSubmit(scriptContext) {
            var cRecord = scriptContext.newRecord;
            var customer = cRecord.getValue({
                fieldId: 'entity'
            });
            var nOrder = cRecord.getValue({
                fieldId: 'tranid'
            });
            var subsidiary = cRecord.getValue({
                fieldId: 'subsidiary'
            });

            var nlines = cRecord.getLineCount({
                sublistId: 'item'
            });
            var arrLines = [];
            var objLine = {};
            for (var i = 0; i < nlines; i++) {
                objLine = {
                    item: cRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'item',
                        line: i
                    }),
                    amount: cRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'amount',
                        line: i
                    }),
                    description: cRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'description',
                        line: i
                    })
                }
                arrLines.push(objLine);
            }
            var recItems = { items: arrLines };

            // CREO L'ARRAY DELLE TABELLE DI TESTATA:
            var arrayElementsHead = [];
            // ciascun elemento è composto dall'alias e dall'oggetto vero e proprio
            arrayElementsHead.push({
                obj: {
                    customer: customer,
                    nOrder: nOrder,
                    subsidiary: subsidiary
                },
                alias: 'testata'
            });

            log.debug({
                title: "arrayElementsHead:",
                details: arrayElementsHead
            });


            // CREO L'ARRAY DELLE TABELLE DI LINEA:
            var arrayElementsLines = [];

            arrayElementsLines.push({
                obj: recItems,
                alias: 'record' // in questo caso l'alias è il tag del record type non quello della sublist
            });

            log.debug({
                title: "arrayElementsLines:",
                details: arrayElementsLines
            });

            log.debug({
                title: "arrLines:",
                details: arrLines
            });

            try {
                // Lancio la funzione che popola il template:
                var idFile = module_xml_pdf.popolaAdvancedTemplate(14118,
                    arrayElementsHead,
                    arrayElementsLines,
                    '/SuiteScripts/OUTPUT_FILES',
                    'nome_xml_output'
                );
                log.debug("File ID...", idFile);
            } catch (e) {
                log.error({
                    title: e.title,
                    details: e.message
                });
            }
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        };
    });
