/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/log', 'N/record', 'N/recordContext', 'N/search', "N/task", "N/runtime", "N/https", 'N/url', 'N/email', 'N/file', './../../BUNDLES/FILES/MODULE_XML_PDF'],
    /**
   * @param{log} log
   * @param{record} record
   * @param{recordContext} recordContext
   * @param{search} search
   * @param{task} task
   * @param{runtime} runtime
   * @param {email} email
   * @param {file} file
   */
    (log, record, recordContext, search, task, runtime, https, url, email, file, module_xml_pdf) => {
        // email con gli errori:
        function EmailRiepilogo(allegato, nRec, totFatture, arrId) {
            // log.error('Stage: ' + stage + ' failed', e);
            var user = runtime.getCurrentUser();
            log.debug({
                title: "Parametri User:",
                details: user
            });
            var user_id = user.id
            var recipient = user.email;
            var author = user_id; // Rappresenta l'InternalId dell'utente registrato in NetSuite. Meglio metterlo come parametro.
            var recipients = recipient;
            var subject = 'Approvazione massiva Fatture: ' + nRec;
            var body = 'Lo script di approvazione massiva delle fatture è stato eseguito su un totale di ' + nRec + ' fatture.\n' +
                'Le fatture approvate sono:\n' +
                arrId.join('\n') + '\n' +
                'Per un totale fatture di ' + totFatture.toFixed(2) + '.\n' +
                'Tutti i dati sono riassunti nel PDF allegato.';

            email.send({
                author: author,
                recipients: recipients,
                subject: subject,
                body: body,
                attachments: [allegato]
            });
        }
        /**
         * Defines the function that is executed when a GET request is sent to a RESTlet.
         * @param {Object} requestParams - Parameters from HTTP request URL; parameters passed as an Object (for all supported
         *     content types)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        const get = (requestParams) => { }

        /**
         * Defines the function that is executed when a PUT request is sent to a RESTlet.
         * @param {string | Object} requestBody - The HTTP request body; request body are passed as a string when request
         *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
         *     the body must be a valid JSON)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        const put = (requestBody) => { }

        /**
         * Defines the function that is executed when a POST request is sent to a RESTlet.
         * @param {string | Object} requestBody - The HTTP request body; request body is passed as a string when request
         *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
         *     the body must be a valid JSON)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */


        const post = (requestBody) => {

            var arrInvoice = requestBody.openInvoices;
            var arrAmounts = requestBody.totAmounts;
            var arrTax = requestBody.tax;
            var arrAmountNetTax = requestBody.totAmounNetTax;
            var arrDocNumber = requestBody.docNumber;
            var totaleAmounts = 0;
            var totaleTax = 0;
            var totaleAmountNet = 0;
            log.debug({
                title: 'arrAmounts:',
                details: arrAmounts
            });
            log.debug({
                title: 'arrTax:',
                details: arrTax
            });
            log.debug({
                title: 'arrAmountNetTax:',
                details: arrAmountNetTax
            });
            // Definisco array e oggetti di linea per il pdf/XML
            var arrLines = [];
            var objLine = {};
            // Ciclo sulle invoice
            for (var i = 0; i < arrInvoice.length; i++) {
                // AGGIORNO I RECORD:
                var invRec = record.load({
                    type: 'invoice',
                    id: arrInvoice[i],
                    isDynamic: true,
                    ignoreMandatoryFields: true
                });
                log.debug({
                    title: 'trandate:',
                    details: requestBody.dataApproved
                });
                var customerInv = invRec.getText({fieldId: 'entity'});
                log.debug({
                    title: 'customerInv:',
                    details: invRec.getText({fieldId: 'entity'})
                });
                // alert(invRec);
                if (requestBody.dataApproved) {
                    invRec.setValue({ fieldId: 'trandate', value: new Date(requestBody.dataApproved) });
                }
                else {
                    invRec.setValue({ fieldId: 'trandate', value: new Date() });
                }
                // invRec.setValue({ fieldId: 'trandate', value: new Date() });
                invRec.setValue({ fieldId: 'approvalstatus', value: '2' });
                var idSaved = invRec.save();
                log.debug({
                    title: 'Invoice Approvata:',
                    details: idSaved
                });
                totaleAmounts += arrAmounts[i]; // AGGIORNO IL TOTALE
                totaleTax += arrTax[i];
                totaleAmountNet += arrAmountNetTax[i];
                // Popolo i campi del pdf del report
                objLine = {
                    id: arrInvoice[i],
                    docNum: arrDocNumber[i],
                    customer: customerInv,
                    amount: arrAmounts[i],
                    tax: arrTax[i],
                    amountNet: arrAmountNetTax[i]
                }
                arrLines.push(objLine);
            } // For arrInvoice

            // CREO L'ARRAY DELLE TABELLE DI TESTATA:
            var arrayElementsHead = [];
            // ciascun elemento è composto dall'alias e dall'oggetto vero e proprio
            arrayElementsHead.push({
                obj: {
                    date: (requestBody.dataApproved ? requestBody.dataApproved : new Date().toLocaleDateString("en-US")),
                    nInvoices: arrInvoice.length,
                    totImport: totaleAmounts,
                    totaleTax: totaleTax,
                    totaleAmountNet: totaleAmountNet
                },
                alias: 'testata'
            });
            log.debug({
                title: "arrayElementsHead:",
                details: arrayElementsHead
            });
            
            var recItems = { items: arrLines };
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
            // Genera il pdf:
            try {
                // Lancio la funzione che popola il template:
                var idFile = module_xml_pdf.popolaAdvancedTemplate('SuiteScripts/GPI/Custom_Form_Invoice/templates/Resume_Approved_Invoices.html', // Attenzione: NON mettere lo "/" all'inizio del path. Il percorso parte dalla root del file cabinet
                    arrayElementsHead,
                    arrayElementsLines,
                    '/SuiteScripts/GPI/Custom_Form_Invoice/OUTPUT_FILES',
                    'Resume_Invoices_Approved_'+(new Date().toLocaleDateString("en-US"))
                );
                log.debug("File ID...", idFile);
                var fileXML = file.load({
                    id: idFile
                });
                var xmlContent = fileXML.getContents();
                log.debug("xml...", xmlContent);
                var idFilePDF = module_xml_pdf.generatePdfFileFromRawXml(xmlContent, 'Resume_Invoices_Approved_'+(new Date()), '/SuiteScripts/GPI/Custom_Form_Invoice/OUTPUT_FILES')
                log.debug("File ID PDF...", idFilePDF);
            } catch (e) {
                log.error({
                    title: e.title,
                    details: e.message
                });
            }
            
            // REcupero il pdf:
            var filePdf = file.load({
                id: idFilePDF
            });
            log.debug({
                title: 'Prima di inviare email:',
                details: 'n fatture: ' + arrInvoice.length
            });

            EmailRiepilogo(filePdf, arrInvoice.length, totaleAmounts, arrInvoice);
            log.debug({
                title: 'Dopo invio email:'
            });
        }


        return { get, put, post }

    });