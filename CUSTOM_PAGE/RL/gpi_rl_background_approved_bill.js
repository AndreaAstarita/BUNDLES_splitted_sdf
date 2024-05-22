/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/log', 'N/record', 'N/recordContext', 'N/search', "N/task", "N/runtime", "N/https", 'N/url', 'N/email', 'N/file', './../../BUNDLES/FILES/MODULE_XML_PDF', './../../BUNDLES/FILES/FILES_MODULE'],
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
    (log, record, recordContext, search, task, runtime, https, url, email, file, module_xml_pdf, module_csv) => {
        // email con gli errori:
        function EmailRiepilogo(allegatoPDF, allegatoCSV, nRec, totFatture, arrId) {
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
                'Le fatture sottoposte al processo di approvazione sono:\n' +
                arrId.join('\n') + '\n' +
                'Per un totale fatture di ' + totFatture.toFixed(2) + '.\n' +
                'Tutti i dati totali e di dettaglio sono riassunti nel PDF e nel CSV allegati.';

            email.send({
                author: author,
                recipients: recipients,
                subject: subject,
                body: body,
                attachments: [allegatoPDF, allegatoCSV]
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

            var scriptObj = runtime.getCurrentScript();
            var nameTemplatePDF = scriptObj.getParameter({ name: 'custscript_template_report_pdf' });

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
            var datiDett = [];
            var approvato;
            var nAppr = 0;
            // Ciclo sulle invoice
            for (var i = 0; i < arrInvoice.length; i++) {
                // Resetto il nuovo DocNumber:
                var newDocNumber = '';

                // AGGIORNO I RECORD:
                var invRec = record.load({
                    type: 'vendorbill',
                    id: arrInvoice[i],
                    isDynamic: true,
                    ignoreMandatoryFields: true
                });
                log.debug({
                    title: 'trandate:',
                    details: requestBody.dataApproved
                });
                var customerInv = invRec.getText({ fieldId: 'entity' });
                log.debug({
                    title: 'customerInv:',
                    details: invRec.getText({ fieldId: 'entity' })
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
                // SUDDIVIDO LE EMAIL IN INVOICE APPROVATE E NON APPROVATE
                // in base alla presenza o meno dell'errore decido come inserire le invoice nei report di riepilogo.
                // La tabella dei totali deve contenere solo i totali delle fatture approvate mentre quella dei dettagli le contiene tutte.
                // Alcuni campi saranno presenti solo per le fatture approvate e viene aggiunto un campo che indica APPROVATE/NON APPROVATE
                try {
                    var idSaved = invRec.save();
                    log.debug({
                        title: 'vendorbill Approvata:',
                        details: idSaved
                    });
                    approvato = 1;
                    nAppr++;
                } catch (errAprovazione) {
                    log.debug({
                        title: 'errAprovazione:',
                        details: errAprovazione
                    });
                    var errTitleMessage = errAprovazione.name+': '+errAprovazione.message;
                    log.debug({
                        title: 'errTitleMessage:',
                        details: errTitleMessage
                    });
                    approvato = 0;
                }
                // ---------- AGGIORNAMENTO ANDATO A BUON FINE ----------- //
                if (approvato === 1) {
                    var invApproved = record.load({
                        type: 'vendorbill',
                        id: idSaved,
                        isDynamic: true,
                        ignoreMandatoryFields: true
                    });
                    var newDocNumber = invApproved.getValue({
                        fieldId: 'tranid'
                    })

                    totaleAmounts += arrAmounts[i]; // AGGIORNO IL TOTALE
                    totaleTax += arrTax[i];
                    totaleAmountNet += arrAmountNetTax[i];
                    // Popolo i campi del pdf del report
                    objLine = {
                        id: arrInvoice[i],
                        docNum: arrDocNumber[i],
                        docNumNew: newDocNumber,
                        customer: customerInv,
                        amountNet: arrAmountNetTax[i],
                        tax: arrTax[i],
                        amount: arrAmounts[i]
                    }
                    arrLines.push(objLine);

                    log.debug({
                        title: 'arrDocNumber[i]:',
                        details: arrDocNumber[i]
                    });

                    // Creo il body del csv di dettaglio:
                    datiDett.push(
                        [
                            { label: 'ID Interno', value: arrInvoice[i] },
                            { label: 'Document Number (pre-approvazione)', value: arrDocNumber[i] },
                            { label: 'Document Number (post-approvazione)', value: newDocNumber },
                            { label: 'Customer', value: customerInv },
                            { label: 'Imponibile', value: arrAmountNetTax[i] },
                            { label: 'Imposta', value: arrTax[i] },
                            { label: 'Totale Fattura', value: arrAmounts[i] },
                            { label: 'Errore Approvazione', value: 'No' }
                        ]
                    );
                } //---------- FINE AGGIORNAMENTO A BUON FINE (!errAprovazione)
                else if(approvato === 0) {
                    // Popolo i campi del pdf del report
                    objLine = {
                        id: arrInvoice[i],
                        docNum: arrDocNumber[i],
                        docNumNew: 'BILL NON APPROVATA',
                        customer: customerInv,
                        amountNet: arrAmountNetTax[i],
                        tax: arrTax[i],
                        amount: arrAmounts[i]
                    }
                    arrLines.push(objLine);
                    // Creo il body del csv di dettaglio:
                    datiDett.push(
                        [
                            { label: 'ID Interno', value: arrInvoice[i] },
                            { label: 'Document Number (pre-approvazione)', value: arrDocNumber[i] },
                            { label: 'Document Number (post-approvazione)', value: 'BILL NON APPROVATA' },
                            { label: 'Customer', value: customerInv },
                            { label: 'Imponibile', value: arrAmountNetTax[i] },
                            { label: 'Imposta', value: arrTax[i] },
                            { label: 'Totale Fattura', value: arrAmounts[i] },
                            { label: 'Errore Approvazione', value: errTitleMessage }
                        ]
                    );
                }
            } // For arrInvoice

            // CREO L'ARRAY DELLE TABELLE DI TESTATA:
            var arrayElementsHead = [];
            // ciascun elemento è composto dall'alias e dall'oggetto vero e proprio
            arrayElementsHead.push({
                obj: {
                    date: (requestBody.dataApproved ? requestBody.dataApproved : new Date().toLocaleDateString("en-US")),
                    nInvoices: nAppr,
                    totaleAmountNet: totaleAmountNet,
                    totaleTax: totaleTax,
                    totImport: totaleAmounts
                },
                alias: 'testata'
            });
            log.debug({
                title: "arrayElementsHead:",
                details: arrayElementsHead
            });
            //Imponibile, Imposta e Totale Fattura.
            // Creo l'array di testata del csv:
            var datiTot = [
                [
                    { label: 'N Fatture', value: nAppr },
                    { label: 'Data Approvazione', value: (requestBody.dataApproved ? requestBody.dataApproved : new Date().toLocaleDateString("en-US")) },
                    { label: 'Imponibile', value: totaleAmountNet },
                    { label: 'Imposta', value: totaleTax },
                    { label: 'Totale Fattura', value: totaleAmounts }
                ]
            ];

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

            // GENERA CSV:

            var testataTot = ['N Fatture', 'Data Approvazione', 'Imponibile', 'Imposta', 'Totale Fattura'];
            var testataDett = ['ID Interno', 'Document Number (pre-approvazione)', 'Document Number (post-approvazione)', 'Customer', 'Imponibile', 'Imposta', 'Totale Fattura', 'Errore Approvazione'];

            var reportCsvTotali = module_csv.creaCSV(testataTot, datiTot, ';');
            var reportCsvDettagli = module_csv.creaCSV(testataDett, datiDett, ';');
            var csvCompleto = reportCsvTotali + "\r\n\r\n" + reportCsvDettagli;

            log.debug({
                title: "csvCompleto:",
                details: csvCompleto
            });

            // Salvo il file csv
            try {
                var csvFile = file.create({
                    name: 'Resume_Bills_Approved_' + (new Date().toLocaleDateString("en-US")) + '.csv',
                    fileType: file.Type.CSV,
                    contents: csvCompleto,
                    folder: module_xml_pdf.generateFolderFromPath('/SuiteScripts/GPI/Custom_Form_Bill/OUTPUT_FILES')
                });
                var fileCsvId = csvFile.save();
                log.debug({
                    title: "File ID CSV:",
                    details: fileCsvId
                });
            } catch (e) {
                log.error({
                    title: e.title,
                    details: e.message
                });
            }

            var idTemplatePDF = module_xml_pdf.findFile(nameTemplatePDF, module_xml_pdf.generateFolderFromPath('/SuiteScripts/GPI/Custom_Form_Bill/templates')); // il nome del template deve essere univoco per ciascun ambiente, altrimenti la SS mi restituisce più ID per uno stesso nome file
            
            // Genera il pdf:
            try {
                // Lancio la funzione che popola il template:
                var idFile = module_xml_pdf.popolaAdvancedTemplate(
                    idTemplatePDF, // Attenzione: NON mettere lo "/" all'inizio del path. Il percorso parte dalla root del file cabinet
                    arrayElementsHead,
                    arrayElementsLines,
                    '/SuiteScripts/GPI/Custom_Form_Bill/OUTPUT_FILES',
                    'Resume_Bills_Approved_' + (new Date().toLocaleDateString("en-US"))
                );
                log.debug("File ID...", idFile);
                var fileXML = file.load({
                    id: idFile
                });
                var xmlContent = fileXML.getContents();
                log.debug("xml...", xmlContent);
                var idFilePDF = module_xml_pdf.generatePdfFileFromRawXml(xmlContent, 'Resume_Bills_Approved_' + (new Date()), '/SuiteScripts/GPI/Custom_Form_Bill/OUTPUT_FILES')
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
            // REcupero il csv:
            var fileCsv = file.load({
                id: fileCsvId
            });
            EmailRiepilogo(filePdf, fileCsv, arrInvoice.length, totaleAmounts, arrInvoice);
            log.debug({
                title: 'Dopo invio email:'
            });
        }


        return { get, put, post }

    });