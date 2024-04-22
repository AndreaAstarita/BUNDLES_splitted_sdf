/**
        *@NApiVersion 2.x
        *@NScriptType ClientScript
        */

define(['N/currentRecord', 'N/record', 'N/ui/dialog', 'N/format', 'N/url', './../../BUNDLES/SAVED_SEARCH/SS_MODULE_V4', 'N/https', 'N/ui/message'],
    function (currentRecord, record, dialog, format, url, ss_module, https, message) {
        function dataFormatoStandard(dataSearch) { // RITORNA: YYYY-MM-DD
            log.debug('dataSearch: ' + dataSearch);
            var cmdArray = dataSearch.split("/");
            for (var i = 0; i < cmdArray.length; i++) {
                msgText = cmdArray[i];
            }
            newDate = String(cmdArray[2] + '-' + cmdArray[1] + '-' + cmdArray[0]);
            log.debug('newDate: ' + newDate);

            return newDate;
        }
        // Funzione che fa il check sulle date, per verificare che la data inserita sia superiore a quella max per ciascun Numbering Flow
        function checkDateNumFlow(numberingFlow, inputDate) {
            var invoiceSearchObj = search.create({
                type: "invoice",
                filters:
                    [
                        ["type", "anyof", "CustInvc"],
                        "AND",
                        ["custbody_nexil_numb_flowref", "anyof", numberingFlow]
                    ],
                columns:
                    [
                        search.createColumn({
                            name: "trandate",
                            summary: "MAX",
                            label: "Date"
                        })
                    ]
            });
            var searchResultCount = invoiceSearchObj.runPaged().count;
            log.debug("invoiceSearchObj result count", searchResultCount);
            var maxDate = '';
            invoiceSearchObj.run().each(function (result) {
                console.log("la data max è: " + result.getValue({ name: "trandate", summary: "MAX" }));
                maxDate = result.getValue({ name: "trandate", summary: "MAX" });
                return true;
            });
            return (new Date(dataFormatoStandard(inputDate)) >= new Date(dataFormatoStandard(maxDate)));
        }

        function backgroundProcess(restletScriptId, restletDeploymentId, requestBody) {
            log.debug({
                title: 'Richiamo la RESTLET:'
            });
            log.debug({
                title: 'Parametri di chiamata:',
                details: requestBody
            });
            //Inizializzo un response negativo
            var response = { "code": 400 };
            try {
                // LINK RELATIVO: evita di dover fare la modifica da sandbox a produzione
                var urlDinamico = url.resolveScript({
                    scriptId: restletScriptId,
                    deploymentId: restletDeploymentId,
                    returnExternalUrl: false
                });

                // Inizio Promise:
                var headerObj = {
                    name: 'Accept-Language',
                    value: 'en-us'
                };
                https.post.promise({
                    url: urlDinamico,
                    body: requestBody,
                    headers: headerObj
                }).then(function (response) {
                    log.debug({
                        title: 'Response Promise',
                        details: response
                    });
                }).catch(function onRejected(reason) {
                    log.debug({
                        title: 'Invalid Request: ',
                        details: reason
                    });
                });
                // Fine Promise
                /*
                                response = https.post({
                                    url: urlDinamico,
                                    body: requestBody
                                });
                
                                //TODO: gestione dell'errore
                                if (response.code == 200) {
                                    //change status on function called
                                    //send a message to user
                                    var myMsg = message.create({
                                        title: 'INFORMATION',
                                        message: 'A background task is started, reload the page',
                                        type: message.Type.INFORMATION,
                                        duration: 20000
                                    });
                                    myMsg.show(); // will disappear after 20s
                                    setTimeout(function () {
                                        window.location.reload()
                                    }, 1900);
                                }
                                else {
                                    var myMsg = message.create({
                                        title: 'ERROR',
                                        message: 'An internal error has occurred',
                                        type: message.Type.ERROR
                                    });
                                    myMsg.show(); // will stay up until hide is called.
                                    setTimeout(function () {
                                        window.location.reload()
                                    }, 1900);
                                }
                                */
                // console.log(response.body);
            } catch (e) {
                //TODO deve essere salvato come error message del nostro record batch
                log.error(e.name);
                log.debug({
                    title: e.name,
                    details: e.message
                });
                alert('errore \n ' + e);
            }
            log.debug({
                title: 'response.code:',
                details: response.code
            });
            return response;
        }

        /**
         * Funzione per gestire l'evento di cambio scheda (tab).
         */
        function handleTabChange() {
            // Inserisci qui la logica che vuoi eseguire quando l'utente cambia scheda.
            alert("L'utente ha cambiato scheda!");
        }


        function pageInit(scriptContext) {
          
        }
        
        function getInvoice(docNum) {
            var invoiceSearchObj = search.create({
                type: "invoice",
                filters:
                    [
                        ["numbertext", "anyof", docNum],
                        "AND",
                        ["mainline", "is", "T"],
                        "AND",
                        ["type", "anyof", "CustInvc"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "entity", label: "Name" }),
                        search.createColumn({ name: "tranid", label: "Document Number" }),
                        search.createColumn({ name: "statusref", label: "Status" }),
                        search.createColumn({ name: "internalid", label: "Internal ID" })
                    ]
            });
            var searchResultCount = invoiceSearchObj.runPaged().count;
            log.debug("invoiceSearchObj result count", searchResultCount);
            var idInvoice = '';
            invoiceSearchObj.run().each(function (result) {
                // .run().each has a limit of 4,000 results
                idInvoice = result.getValue({
                    name: 'internalid'
                });
                return true;
            });

            return idInvoice;
        }

        // Funzione che cambia lo stato delle fatture:
        function statusApproved() {

            // REcupero i flag dei record che costruisco nella tabella e posso usarli per eseguire delle operazioni sui record
            var numberOfRows = document.querySelectorAll('input[class="rowCheckbox"]').length;
            // alert('Numero righe:' + numberOfRows);
            // Ciclo su tutte le righe della tabella:
            var checkboxId = '';
            var checkboxElement = '';
            var tranidRows = '';
            // var tranidRowsElement = '';
            // var internalidRowsElement = '';
            var linkElement = '';
            var codiceFattura = '';
            var amount = '';

            // Nel caso dei campi della form, utilizzo la funzione currentRecord.get() perchè per qualche motivo che mi sfugge, l'estrazione dei campi per ID non funziona
            // Questo significa che il classico comando document.getElementById usato per i campi della tabella NON FUNZIONA
            try {
                var rec = currentRecord.get();
                var dataApproved = rec.getValue({ fieldId: "custpage_approved_date" });
                // alert('dataApproved: ' + dataApproved + '\nData anglosassone: '+dataApproved.toLocaleDateString("en-US"));
            } catch (e) {
                alert('Non riesco recuperare la data: ' + e);
            }
            var arrInvoices = [];
            var arrTotAmount = [];
            var arrTax = [];
            var arrAmountNetTax = [];
            var arrTranid = [];
            for (var i = 0; i < numberOfRows; i++) {
                checkboxId = 'rowCheckbox' + i;
                checkboxElement = document.getElementById(checkboxId);
                // alert('il flag alla riga ' + i + ' è: ' + checkboxElement.checked);
                tranidRows = 'tranid_' + i;
                internalidRows = 'internalid_' + i;
                tranidRowsElement = document.getElementById(tranidRows).textContent;
                //internalidRowsElement = document.getElementById(internalidRows);
                // alert('la fattura alla riga TEXT' + i + ' è: ' + tranidRowsElement.textContent);

                linkElement = document.getElementById('href_internalid_' + i); // estraggo l'ID dall'elemento dell'href
                codiceFattura = linkElement.textContent;
                //alert('ID Fattura: ' + codiceFattura.trim());
                amount = document.getElementById('total_' + i).textContent;
                // oltre all'ammontare complessivo aggiungo anche l'ammontare netto e l'ammontare delle tasse
                amountTax = document.getElementById('taxtotal_' + i).textContent;
                amountNetTax = document.getElementById('netamountnotax_' + i).textContent;
                // Se le fatture sono selezionate:
                if (checkboxElement.checked) {
                    // alert('fattura selezionata');
                    try {
                        // Metodo per assegnare i campi ad un record senza dover per forza caricare il record stesso.
                        // Primo test su questa istruzione: tempo esecuzione 1 fattura: 20625 s
                        var start = new Date();
                        // PRIMA DELLO STATO devo impostare la data PERCHè 
                        // NON POSSO SALVARE UNA INVOICE CON UNA DATA SUPERIORE ALL'ULTIMA DATA PERLO STESSO [NEXIL] NUMBERING FLOW 
                        /*
                        record.submitFields({
                            type: 'invoice',
                            id: codiceFattura.trim(),
                            values: {
                                'trandate': new Date()
                            },
                            options: {
                                enableSourcing: false,
                                ignoreMandatoryFields: true // FONDAMENTALE: altrimenti chiede di inserire tutti i campi obbligatori
                            }
                        });
                        // Ora assegno lo stato ad Approved:
                        record.submitFields({
                            type: 'invoice',
                            id: codiceFattura.trim(),
                            values: {
                                'approvalstatus': "2"
                            },
                            options: {
                                enableSourcing: false,
                                ignoreMandatoryFields: true // FONDAMENTALE: altrimenti chiede di inserire tutti i campi obbligatori
                            }
                        });
                        */
                        // metodo classico: tempo di esecuzione 15600 s ==> ci mette meno tempo rispetto al metodo precedente
                        /*
                        var invRec = record.load({
                            type: 'invoice',
                            id: codiceFattura.trim(),
                            isDynamic: true,
                            ignoreMandatoryFields: true
                        });
                        // alert(invRec);
                        if(dataApproved){
                            invRec.setValue({ fieldId: 'trandate', value: dataApproved });
                        }
                        else{
                            invRec.setValue({ fieldId: 'trandate', value: new Date() });
                        }
                        // invRec.setValue({ fieldId: 'trandate', value: new Date() });
                        invRec.setValue({ fieldId: 'approvalstatus', value: '2' });
                        invRec.save();
                        */
                        var end = new Date();
                    } catch (e) {
                        alert('Non riesco ad aggiornare il record: ' + e);
                    }
                    var seconds = parseInt(end - start);
                    // alert('Tempo di esecuzione: ' + seconds);

                    // Creo l'array con i parametri da passare alla RestLet
                    arrInvoices.push(codiceFattura.trim());
                    amount = amount.split(".").join(""); // SOSTITUISCE TUTTE LE OCCORRENZE DEL PUNTO!!
                    amountTax = amountTax.split(".").join(""); // SOSTITUISCE TUTTE LE OCCORRENZE DEL PUNTO!!
                    amountNetTax = amountNetTax.split(".").join(""); // SOSTITUISCE TUTTE LE OCCORRENZE DEL PUNTO!!
                    // alert('Amount: ' + amount);
                    arrTotAmount.push(parseFloat(amount.replace(',', '.')));
                    arrTax.push(parseFloat(amountTax.replace(',', '.')));
                    arrAmountNetTax.push(parseFloat(amountNetTax.replace(',', '.')));
                    arrTranid.push(tranidRowsElement);
                }
                // alert('indice ciclo:'+ i);
            }
            // alert('arrInvoices.push: ' + arrInvoices + '\nlength: ' + arrInvoices.length);
            // alert('Amount: ' + amount + '\ntype: '+typeof(amount)+'\narrTotAmount: ' + arrTotAmount + '\nlength: ' + arrTotAmount.length);

            // alert('Fine ciclo Invoice');

            try {
                if (dataApproved) {
                    var params = {
                        "openInvoices": arrInvoices,
                        "dataApproved": dataApproved.toLocaleDateString("en-US"),
                        "totAmounts": arrTotAmount,
                        "tax": arrTax,
                        "totAmounNetTax": arrAmountNetTax,
                        "docNumber": arrTranid
                    };
                } else {
                    var params = {
                        "openInvoices": arrInvoices,
                        "dataApproved": '',
                        "totAmounts": arrTotAmount,
                        "tax": arrTax,
                        "totAmounNetTax": arrAmountNetTax,
                        "docNumber": arrTranid
                    };
                }

                // alert('params: ' + params);
                var scriptId = "customscript_gpi_rl_background_approved";
                var deploymentId = "customdeploy_gpi_rl_background_approved";

                var response = backgroundProcess(scriptId, deploymentId, params);
                // alert('response: ' + response);
                // alert("L'approvazione delle fatture è in corso tramite un processo in background.\nAl termine del processo riceverai una email riepilogativa.");

                var myMsg = message.create({
                    title: 'APPROVAZIONE FATTURE',
                    message: "L'approvazione delle fatture è in corso tramite un processo in background.\nAl termine del processo riceverai una email riepilogativa.",
                    type: message.Type.INFORMATION,
                    duration: 20000
                });
                myMsg.show();

            } catch (e) {
                alert('Non riesco a passare alla restlet: ' + e);
            }

            return true;

        }
        function generateExcel() {
            debugger;
            var baseUrl = url.resolveScript({
                scriptId: 'customscript_sl_custom_page_sql',
                deploymentId: 'customdeploy_sl_custom_page_sql',
            });

            var rec = currentRecord.get();
            // Assegno un array di parametri Vero/Falso per ciascuno dei campi della form
            var params = {};
            ['custpage_fulfillmentstatus'].forEach(function (e) {
                var v = rec.getValue(e);
                // alert(e + ": " + v + " typeof: " + typeof (v));
                // Controllo sui Booleani: devono essere settati a 'T' o 'F' anche se vengono letti come true o false. 
                // è una delle follie di NetSuite
                if (typeof (v) != 'number' && typeof (v) != 'string') { // con questa condizione evito che il programma interpreti il valore 1 come true e il valore 0 come false
                    if (v == true && v !== 1) { v = 'T' };
                    if (v == false && v !== 0) { v = 'F' };
                }
                params[e] = v;
                // alert("params[e]: " + params[e]);
            });
            // Assegno un altro array solo con i campi data
            ['custpage_date_commesse_to', 'custpage_date_commesse_from', 'custpage_start_date', 'custpage_end_date'].forEach(function (e) {
                var v = rec.getValue(e);
                if (v != null && v != '') {
                    v = format.format({ type: format.Type.DATE, value: v });
                }
                params[e] = v;
            })
            params.custpage_asof_generate_excel = 'T';
            // Lancio la Suitelet con l'array di parametri associati
            baseUrl += '&' + jQuery.param(params);
            // Probabilmente lanciandola in questo modo apre l'excel invece di aprire il report
            window.open(baseUrl, "_newEx");
        }

        function saveRecord(scriptContext) {

        }

        return {
            pageInit: pageInit,
            /*setValTestFunc: setValTestFunc,*/
            //fieldChanged:fieldChanged,
            generateExcel: generateExcel,
            statusApproved: statusApproved
        }
    });