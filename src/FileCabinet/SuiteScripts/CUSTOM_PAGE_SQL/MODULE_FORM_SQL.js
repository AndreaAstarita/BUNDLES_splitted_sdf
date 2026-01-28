/**
* CLASS_RL.js
* @NApiVersion 2.1
*/
define(['N/log', 'N/ui/serverWidget', 'N/encode', 'N/search', 'N/redirect', 'N/url', 'N/file', 'N/https', 'N/translation', 'N/format', 'N/runtime', './LIB/underscore_ns', 'N/query'],
    /**
     * @param {log} log
     */
    (log, serverWidget, encode, search, redirect, url, file, https, translation, format, runtime, _, query) => {
        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         * @since 2015.2
         */

        /*     
             function getExcelDate(date) {
                 if (date && date != '') {
                     return formatDateToFormula(format.parse({ type: format.Type.DATE, value: date })) + "T00:00:00.000"
                 }
                 return '';
             }
        */

        // Controllo sui campi di tipo data, per verificare se abbiamo il tipo corretto:
        function isValidDate(dateString) {
            var d = new Date(dateString);
            return !isNaN(d.getTime());
        }
        function getExcelDate(date) {
            if (date && date != '') {
                if (isValidDate(date)) {
                    return formatDateToFormula(format.parse({ type: format.Type.DATE, value: date })) + "T00:00:00.000"
                } else {
                    return ''; // Gestisci il caso in cui la data non sia valida
                }
            }
            return '';
        }

        // --------------------------------------------------------------------- //


        function getExcelCurrency(amount) {
            if (!amount || amount == '') return '';
            return "" + format.parse({ type: format.Type.CURRENCY, value: amount })
        }
        function getAgingDateFormats(date) {
            if (!date) return undefined;
            var dObjec = {
                date: date,
                sysDateStr: format.format({
                    value: date,
                    type: format.Type.DATE
                }),
                formulaDateStr: formatDateToFormula(date)
            }

            log.debug('getAgingDateFormats', dObjec);

            return dObjec;
        }

        function formatDateToFormula(date) {
            if (typeof date === "string") date = new Date(date);
            return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
        }

        function generateExcel(xmlStr, dateStr, nomeExcel) {
            var strXmlEncoded = encode.convert({
                string: xmlStr,
                inputEncoding: encode.Encoding.UTF_8,
                outputEncoding: encode.Encoding.BASE_64
            });
            var objXlsFile = file.create({
                name: nomeExcel + '_' + dateStr + '.xls',
                fileType: file.Type.EXCEL,
                contents: strXmlEncoded
            });
            return objXlsFile;
        }

        // Costruisco i filtri dinamici e li parametrizzo: (parametro esterno allo script)
        /* var filtriDinamici = [
             {
                 name: "subsidiary",
                 operator: search.Operator.ANYOF,
                 values: 12
             },
             {
                 name: "createdby",
                 operator: search.Operator.ANYOF,
                 values: 1
             },
         ]; 
         */
        function addFiltersNew(fObj) {
            var filtri = [];
            for (let index = 0; index < fObj.length; index++) {
                var fEl = fObj[index];
                if (fEl.values) {
                    filtri.push(
                        search.createFilter({
                            name: fEl.name,
                            operator: fEl.operator,
                            values: fEl.values
                        })
                    );
                }

            } // End loop filtri
            return filtri;
        }
        // Creazione filtri sql, come condizioni WHERE:
        function addWhereConditions(fObj, query) {
            //var queryFiltered = '';
            for (let index = 0; index < fObj.length; index++) {
                var fEl = fObj[index];
                // Questa condizione è FONDAMENTALE: indica la presenza o meno di filtri.
                if (fEl.values) {
                    // Concateno i filtri alla query: Semplice concatenazione di stringhe
                    query = query + " " + fEl.filter + "'" + fEl.values + "'";
                }
            } // End loop filtri
            return query;
        }


        // Metti tutto upcase
        function upCaseArray(arr) {
            // set upcase every element of array campiLink
            arr = arr.map(function (element) {
                return element.toUpperCase();
            });
            return arr;
        }

        // Aggiungo i campi: (parametrizzati in base allo stesso parametro)
        function creaMascheraFiltri(form, filtriObj, campiData, campiNum, campiLink, campiString) {
            for (let ii = 0; ii < filtriObj.length; ii++) {
                log.debug({
                    title: "N Filtri:<br>campiData:<br>campiNum:<br>campiLink:",
                    details: filtriObj.length + '<br>' + campiData + '<br>' + campiNum + '<br>' + campiLink
                });

                if (campiLink.includes(filtriObj[ii].name)) {
                    log.debug({
                        title: "Filtro Select:",
                        details: filtriObj[ii].name
                    });
                    form.addField({
                        id: 'custpage_' + filtriObj[ii].name,
                        type: serverWidget.FieldType.SELECT,
                        label: filtriObj[ii].name,
                        source: filtriObj[ii].source,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');

                } else if (campiData.includes(filtriObj[ii].name)) {
                    log.debug({
                        title: "Filtro Date:",
                        details: filtriObj[ii].name
                    });
                    // Date Project:
                    form.addField({
                        id: 'custpage_' + filtriObj[ii].name,
                        type: serverWidget.FieldType.DATE,
                        label: filtriObj[ii].name,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');


                } else if (campiNum.includes(filtriObj[ii].name)) {
                    log.debug({
                        title: "Filtro Number:",
                        details: filtriObj[ii].name
                    });
                    // Date Project:
                    form.addField({
                        id: 'custpage_' + filtriObj[ii].name,
                        type: serverWidget.FieldType.FLOAT,
                        label: filtriObj[ii].name,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');


                } else if (campiString.includes(filtriObj[ii].name)) {
                    log.debug({
                        title: "Filtro String:",
                        details: filtriObj[ii].name
                    });
                    // Date Project:
                    form.addField({
                        id: 'custpage_' + filtriObj[ii].name,
                        type: serverWidget.FieldType.TEXT,
                        label: filtriObj[ii].name,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');

                }

            }
        }
        function creaSubtub(form, arrReports, subTab) {
            log.debug('sono in CREASUBTAB');
            for (var itab = 0; itab < arrReports.length; itab++) {
                log.debug('Tab' + itab, 'Label: ' + subTab[itab]);
                const element = arrReports[itab];
                form.addSubtab({
                    id: 'custpage_asof_resulttab' + itab,
                    label: subTab[itab]
                });
                form.addField({
                    id: 'custpage_html_template' + itab,
                    type: serverWidget.FieldType.INLINEHTML,
                    label: 'Report data',
                    container: 'custpage_asof_resulttab' + itab
                }).defaultValue = arrReports[itab];
            }
        }

        // FUNZIONE PRINCIPALE:
        function creaPaginaDaSql(
            arrQuery,
            subTab,
            campiData,
            campiNum,
            campiString,
            campiLink,
            campiListNoLink,
            filtriObj,
            csAssociato,
            templateHtml,
            templateExcel,
            pageTitle,
            params
        ) {

            // Nel caso in cui abbia alcuni array vuoti:
            // remove empty elements and the elements equal to "" by array arrQuery
            arrQuery = arrQuery.filter(function (el) {
                return (el != null && el != "");
            });

            log.debug('arrQuery no empty:', arrQuery);

            // Questo pezzo andrà dopo i filtri:
            // for (let index = 0; index < arrQuery.length; index++) {
            //     const element = arrQuery[index];
            //     if (element) {
            //         // Estrai la chiave e il valore
            //         var results = query.runSuiteQL({
            //             query: element
            //         });
            //         log.debug('results:'+index, results);
            //     }
            // }

            // Creo gli oggetti filtri dai parametri passati:
            const filtriPagina = {};

            // var iiii = 0;
            for (let chiave in params) {
                if (chiave.startsWith("custpage_")) {
                    filtriPagina[chiave] = params[chiave]; // Solo per visualizzare
                    // Assegno il valore al filtro corrispondente:
                    if (filtriObj.find(oI => oI['name'] === chiave.split('custpage_')[1])) {
                        filtriObj.find(oI => oI['name'] === chiave.split('custpage_')[1]).values = params[chiave];
                        log.debug('Chiave:<br>param[chiave]:', chiave + '<br>' + params[chiave]);
                    }
                }
            }
            log.debug('filtriPagina:', filtriPagina);

            // Modifico la funzione che assegna i risultatidella Search, in modo da adattarla a quella in SQL:
            var resData = [];
            // Ciclo su tutte le query invece che sulle SS:
            for (var iss = 0; iss < arrQuery.length; iss++) {
                var fSS = [];
                if (filtriObj.length > 0) {
                    for (let ifl = 0; ifl < filtriObj.length; ifl++) {
                        if (filtriObj[ifl].n_query === iss) {
                            log.debug({
                                title: "filtriObj[" + ifl + "].n_query:<br>filtriObj[" + ifl + "].filter<br>arrQuery[" + iss + "]:",
                                details: filtriObj[ifl].n_query + "<br>" + filtriObj[ifl].filter + "<br>" + arrQuery[iss]
                            });
                            fSS.push(filtriObj[ifl]);
                        }
                    } // End Loop sui filtri;

                    // Aggiungo i filtri alla query se presenti
                    arrQuery[iss] = addWhereConditions(fSS, arrQuery[iss])

                    // DEVO IMPLEMENTARE LA SUDDIVISIONE PER PAGINE PER SUPERARE IL LIMITE DEI 5000 RECORD VISUALIZZATI
                    var resultIterator = query.runSuiteQLPaged({
                        query: arrQuery[iss],
                        pageSize: 1000
                    }).iterator();

                    var results = new Array();
                    resultIterator.each(function (page) {
                        // log.debug({
                        //     title: "page.value.data:",
                        //     details: page.value.data
                        // });
                        var pageRes = page.value.data;
                        var pageResMap = pageRes.asMappedResults();
                        // log.debug({
                        //     title: "pageResMap:",
                        //     details: pageResMap
                        // });
                        results = results.concat(pageResMap);
                        return true;
                    });
                    // --------------------------------- Fine Implemetazione paginazione ------------------------------ //


                    // Lancio la query
                    // var results = query.runSuiteQL({
                    //     query: arrQuery[iss]
                    // });

                    // log.debug('results:', results);
                    
                    // log.debug('results Mapped con filtri:', results.asMappedResults()); // DATI MAPPATI: molto interessante
                    // resData.push(results.asMappedResults());
                    resData.push(results);
                } else {
                     // DEVO IMPLEMENTARE LA SUDDIVISIONE PER PAGINE PER SUPERARE IL LIMITE DEI 5000 RECORD VISUALIZZATI
                     var resultIterator = query.runSuiteQLPaged({
                        query: arrQuery[iss],
                        pageSize: 1000
                    }).iterator();

                    var results = new Array();
                    resultIterator.each(function (page) {
                        // ATTENZIONE: questi log, pur essendo molto utili, devono rimanere commentati perchè per grandi moli di dati rischiano di far andare il programma in errore-
                        // nello specifico l'errore: TypeError: Do not know how to serialize a BigInt [at JSON.stringify (native), at Object.creaPaginaDaSql
                        // log.debug({
                        //     title: "page.value.data:",
                        //     details: page.value.data
                        // });
                        var pageRes = page.value.data;
                        var pageResMap = pageRes.asMappedResults();
                        // log.debug({
                        //     title: "pageResMap:",
                        //     details: pageResMap
                        // });
                        results = results.concat(pageResMap);
                        return true;
                    });
                    // --------------------------------- Fine Implemetazione paginazione ------------------------------ //

                    // Se non ho filtri, lancio la query semplicemente
                    // var results = query.runSuiteQL({
                    //     query: arrQuery[iss]
                    // });
                    // log.debug('results:' + index, results);
                    // resData.push(results.asMappedResults());
                    // // Mappatura dei campi che dovrebbe darci le etichette saparate da '_' COME CONVENZIONE.
                    // // il problema resta solo sui campi link
                    // log.debug('results Mapped NoFiltri:', results.asMappedResults());
                    
                    
                    // log.debug('results Mapped NoFiltri:', results);
                    resData.push(results);
                }
            } // End Loop sulle search

            // ------------------------------ CREAZIONE DELLA FORM ------------------------- // 
            var form = serverWidget.createForm({
                title: pageTitle
            });

            var filtergroup = form.addFieldGroup({
                id: 'custpage_filters',
                label: 'Filtri da selezionare'
            });
            filtergroup.isSingleColumn = false;

            var reportgroup = form.addFieldGroup({
                id: 'custpage_reports',
                label: 'Report'
            });
            reportgroup.isSingleColumn = true;
            // Parametrizzo anche questo:
            form.clientScriptModulePath = csAssociato; // ES: './../CS/gpi_cs_invoice_approved.js';

            var template;
            // Parametrizzo anche i template: 2 template, uno per l'excel e uno per l'html
            if (params['custpage_asof_generate_excel'] === 'T') {
                template = file.load({
                    id: templateExcel // ES: './../templates/template_excel_invoice.xml'
                }).getContents();
            } else {
                template = file.load({
                    id: templateHtml // ES: './../templates/template_html_invoice.html'
                }).getContents();
            }

            var urls = {};
            // RICORDA: nell'array "campiLink" la chiave è il campo della SS al quale il link farà riferimento, 
            // mentre il valore è il recordType al quale si collega il campo
            var arrCampiLink = [];
            var arrLinkFilters = [];
            for (const key in campiLink) {
                if (campiLink.hasOwnProperty(key)) {
                    urls[key] = url.resolveRecord({
                        recordType: campiLink[key]
                    });
                    arrCampiLink.push(key);
                    arrLinkFilters.push(campiLink[key]);
                }
            }
            log.debug({
                title: "urls:",
                details: urls
            });
            log.debug({
                title: "arrCampiLink:",
                details: arrCampiLink
            });

            if (filtriObj.length > 0) {
                log.debug({
                    title: "HO FILTRI",
                    details: filtriObj
                });
                var data = [];
                var renderedReport = [];

                // CICLO SULLE DIVERSE SS:
                for (var iss = 0; iss < arrQuery.length; iss++) {
                    // Se ottengo dei dati dalla mia SS, allora creo il template
                    if (resData[iss][0]) {
                        log.debug({
                            title: "resData[" + iss + "] non è vuoto"
                        });
                        // var data = { values: resData };


                        // Aggiungo ai campi passati anche le tipologie di dati in modo che la rappresentazione sia parametrica:
                        var dataType = {
                            campiData: campiData,
                            campiNum: campiNum,
                            campiLink: arrCampiLink,
                            campiListNoLink: campiListNoLink
                        };
                        // Aggiungo i pezzi di data
                        data.push(
                            {
                                values: resData[iss],
                                urls: urls,
                                dataType: dataType
                            }
                        );

                        // data.urls // Aggiungo le urls per i collegamenti href della tabella html

                        log.debug({
                            title: 'template:',
                            details: template
                        });

                        // uso la libreria underscore_ns per popolare il template html con l'oggetto resData
                        //var compiled = _.template(htmlFile.getContents(), { 'variable': 'dataReport' });
                        // Uso la libreria underscore_ns.js perchè crea anche gli excel:
                        var compiled = _.template(template);
                        log.debug({
                            title: 'compiled:<br>getExcelDate:<br>getExcelCurrency:',
                            details: compiled + '<br>' + getExcelDate + '<br>' + getExcelCurrency
                        });
                        // Aggiungo la formattazione per creare il report Excel:
                        renderedReport.push(compiled({
                            data: data[iss],
                            format: format,
                            getExcelDate: getExcelDate,
                            getExcelCurrency: getExcelCurrency
                        }));
                        log.debug({
                            title: "renderedReport:",
                            details: renderedReport[iss]
                        });

                    } else {
                        log.debug({
                            title: "resData è vuoto. Non genero il report"
                        });
                        renderedReport.push("Nessun risultato per i filtri inseriti");
                    }
                }

            } else {
                // Decido che senza filtri non ho alcun tipo di rappresentazione.
                log.debug({
                    title: "NON HO FILTRI"
                });
                var renderedReport = '';
            } // Fine condizione sui filtri: solo se ho dei filtri allora 



            creaMascheraFiltri(form, filtriObj, campiData, campiNum, arrLinkFilters, campiString); // Popolo la maschera con i filtri
            /*
                        form.getField({
                            id: 'custpage_details_totals'
                        }).defaultValue = ((tipoReport) ? tipoReport : 'completo');
            */
            // --------------------------------------------- //

            // Assegno il pezzo di html parametrizzato dentro un container dei report
            /*
                        form.addField({
                            id: 'custpage_html_template',
                            type: serverWidget.FieldType.INLINEHTML,
                            label: 'Report data',
                            container: 'custpage_reports'
                        }).defaultValue = renderedReport;
            */
            // Per rendere la tabella della larghezza della pagina non devo usare un container ma una subtab
            // Lancio la funzione che genera tutti i tab e i subtab che contengono le SS.
            creaSubtub(form, renderedReport, subTab);
            // Campo fittizio HIDDEN che serve per abilitare il report in excel: 
            // se viene settato a T il report viene abilitato, altrimenti no. 
            form.addField({
                id: 'custpage_asof_generate_excel',
                type: serverWidget.FieldType.CHECKBOX,
                label: "abilito report excel"
            }).updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN }).defaultValue = 'F';

            form.addSubmitButton({
                label: 'Visualizza Dati'
            });
            form.addButton({
                label: 'Excel',
                id: 'custpage_generate_excel_button',
                functionName: 'generateExcel'
            });

            // form.addButton({
            //     label: 'Esegui operazione sui dati',
            //     id: 'custpage_approved_invoices_button',
            //     functionName: 'statusApproved'
            // });

            var today = new Date();

            // Distinzione tra caricamento della pagina e creazione dell'excel, basato sul campo fittizio
            if (params['custpage_asof_generate_excel'] === 'T') {
                log.debug({
                    title: "Creazione pagina:",
                    details: "REPORT EXCEL"
                });
                log.debug({
                    title: "Dati nel report Excel:",
                    details: renderedReport[0]
                });
                return generateExcel(renderedReport[0], getAgingDateFormats(today).sysDateStr, pageTitle);
                // scriptContext.response.writeFile({
                //     file: generateExcel(renderedReport[0], getAgingDateFormats(today).sysDateStr, pageTitle)
                // });
            } else {
                log.debug({
                    title: "Creazione pagina:",
                    details: "PAGINA HTML"
                });
                return form;
                // scriptContext.response.writePage(form);
            }

            // scriptContext.response.writePage(form);

            // Richiamo Il client Script associato: SOLO CON IL GET
            // form.clientScriptModulePath = './../CS/my_cs_manage_page.js';
            //} // FINE GET

        }

        return {
            creaPaginaDaSql: creaPaginaDaSql
        };
    });
