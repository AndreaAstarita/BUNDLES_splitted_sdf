/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log', 'N/ui/serverWidget', 'N/encode', 'N/search', 'N/redirect', 'N/url', 'N/file', 'N/https', 'N/translation', 'N/format', 'N/runtime', './../../SAVED_SEARCH/SS_MODULE_V4', './../LIB/underscore_ns'],
    /**
     * @param {log} log
     */
    (log, serverWidget, encode, search, redirect, url, file, https, translation, format, runtime, ssModule, _) => {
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

        // Campi calcolati e SS: (eventuali campi calcolati da aggiungere alla form) 
        function getOperationsToData(f, excel_flag, ssMain) {
            if (f.length > 0) {
                res = ssModule.ssResults(ssMain, f);
                log.debug({
                    title: "Ho dei filtri"
                });
            } else {
                res = ssModule.ssResults(ssMain, []);
                log.debug({
                    title: "non ho filtri"
                });
            }
            /*
                        log.debug({
                            title: "RISULTATO GREZZO ssModule.ssResults",
                            details: res
                        });
            */
            // Parte riguardante i campi calcolati. Potrebbe non servire.
            /*
        for (j = 0; j < res.length; j++) {
            
            var impOrdinato = res[j].find(oI => oI['label'] === 'Importo Ordinato');
            var costiFattura = res[j].find(oI => oI['label'] === 'Costi da Fattura');
            var costiNoteSpese = res[j].find(oI => oI['label'] === 'Costi da Note Spese');
            var ricaviOrdini = res[j].find(oI => oI['label'] === 'Ricavi da Ordini');
            var ricaviFatture = res[j].find(oI => oI['label'] === 'Ricavi da Fatture');
            var ricevutoNonFatturato = res[j].find(oI => oI['label'] === 'Ricevuto non Fatturato');
            var costiGL = res[j].find(oI => oI['label'] === 'Costi GL');
            var ricaviGL = res[j].find(oI => oI['label'] === 'Ricavi GL');
            var ricaviTot = parseFloat(ricaviOrdini.value) + parseFloat(ricaviFatture.value) + parseFloat(ricaviGL.value);
            var costiTot = parseFloat(costiFattura.value) + parseFloat(costiNoteSpese.value) + parseFloat(costiGL.value) + parseFloat(impOrdinato.value) + parseFloat(ricevutoNonFatturato.value);
            var margine = (parseFloat(ricaviTot) - parseFloat(costiTot)).toFixed(2);

            
            var n = res[j].length;
            // Inserisco nell'array le colonne aggiuntive.
            res[j][n] = {
                name: "ricaviTot",
                label: "Ricavi Totali",
                value: format.parse({
                    type: format.Type.FLOAT,
                    value: ricaviTot
                })
            };
            res[j][n + 1] = {
                name: "costiTot",
                label: "Costi Totali",
                value: format.parse({
                    type: format.Type.FLOAT,
                    value: costiTot
                })
            };
            res[j][n + 2] = {
                name: "margine",
                label: "Margine",
                value: format.parse({
                    type: format.Type.FLOAT,
                    value: margine
                })
            };
            

        }*/
            return res;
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
        function creaSubtub(form, arrReports, ssArr) {
            log.debug('sono in CREASUBTAB');
            for (var itab = 0; itab < arrReports.length; itab++) {
                log.debug('Tab' + itab, 'Label: ' + ssArr[itab].subtab);
                const element = arrReports[itab];
                form.addSubtab({
                    id: 'custpage_asof_resulttab' + itab,
                    label: ssArr[itab].subtab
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
        const onRequest = (scriptContext) => {
            // Get Connection Parameters:
            var scriptObj = runtime.getCurrentScript();
            // var ssMain = scriptObj.getParameter({ name: 'custscript_ss_rif1' });
            // var ss2 = scriptObj.getParameter({ name: 'custscript_ss_rif2' });
            var ssArr = JSON.parse(scriptObj.getParameter({ name: 'custscript_ss_rif1' }));
            // PArametri da trasformare in Array:
            var campiData = scriptObj.getParameter({ name: 'custscript_campi_datass' }).split(',');
            var campiNum = scriptObj.getParameter({ name: 'custscript_campi_numss' }).split(',');
            var campiString = scriptObj.getParameter({ name: 'custscript_campi_string'}).split(',');
            // campiLink == > Deve essere passato in formato oggetto
            var campiLink = JSON.parse(scriptObj.getParameter({ name: 'custscript_campi_linkss' }));
            var campiListNoLink = (scriptObj.getParameter({ name: 'custscript_campi_list_nolinkss' }) ? scriptObj.getParameter({ name: 'custscript_campi_list_nolinkss' }).split(',') :'');
            
            var nomeExcel = scriptObj.getParameter({ name: 'custscript_nome_excel' });
            // Imposto i filtri che corrispondono ai campi che voglio inserire nella form
            var filtriObj = JSON.parse(scriptObj.getParameter({ name: 'custscript_oggetto_filtro' }));
            var pageTitle = scriptObj.getParameter({ name: 'custscript_pageTitle' });
            var csAssociato = scriptObj.getParameter({ name: 'custscript_clientScript' });
            var templateHtml = scriptObj.getParameter({ name: 'custscript_templatehtmltest' });
            var templateExcel = scriptObj.getParameter({ name: 'custscript_templateExcel' });


            log.debug('PARAMETRI DEPLOYMENT:<br>ssMain<br>campiData<br>campiNum<br>campiLink<br>nomeExcel',
                '<br>' + campiData + '<br>' + campiNum + '<br>' + campiLink + '<br>' + nomeExcel);
            // log.debug('campiLink:', JSON.parse(campiLink));
            var params = scriptContext.request.parameters;
            log.debug('params GET:', params);
            log.debug('Oggetto filtro:', filtriObj);
            log.debug('Oggetto filtro[0]:', filtriObj[0]);
            log.debug('Oggetto SS:', ssArr);

            // if (scriptContext.request.method === 'GET') {
            // log.debug('GET', "sono nel get");
            // Richiamo i parametri passati

            // Creo gli oggetti filtri dai parametri passati:
            const filtriPagina = {};

            // var iiii = 0;
            for (let chiave in params) {
                if (chiave.startsWith("custpage_")) {
                    filtriPagina[chiave] = params[chiave]; // Solo per visualizzare
                    // Assegno il valore al filtro corrispondente: i campi devono corrispondere ai valori 'name' del filtro
                    if (filtriObj.find(oI => oI['name'] === chiave.split('custpage_')[1])) {
                        filtriObj.find(oI => oI['name'] === chiave.split('custpage_')[1]).values = params[chiave];
                        log.debug('Chiave:<br>param[chiave]:', chiave + '<br>' + params[chiave]);
                    }
                }
            }
            log.debug('filtriPagina:', filtriPagina);


            // Eccezione: un parametro che non sia un filtro: devo considerare anche questa possibilità
            var tipoReport = params.custpage_details_totals;

            //var filters = addFilters(subsidiary, date, location);
            // var filters = addFiltersNew(filtriObj);
            // log.debug("I filtri che ho impostato:", filters);
            /*
            if (filters.length > 0) {
                res = ssModule.ssResults(ssDatiFido, filters);
                log.debug({
                    title: "Ho dei filtri"
                });
            } else {
                res = ssModule.ssResults(ssDatiFido, []);
                log.debug({
                    title: "non ho filtri"
                });
            }
            */
            // params["filters"] = filters;
            var resData = [];
            for (var iss = 0; iss < ssArr.length; iss++) {
                var fSS = [];
                if (filtriObj.length > 0) {
                    for (let ifl = 0; ifl < filtriObj.length; ifl++) {
                        if (filtriObj[ifl].ss === ssArr[iss].name) {
                            log.debug({
                                title: "filtriObj[" + ifl + "].ss:<br>ssArr[" + iss + "].name:",
                                details: filtriObj[ifl].ss + "<br>" + ssArr[iss].name
                            });
                            fSS.push(filtriObj[ifl]);
                            log.debug({
                                title: "fSS: " + iss + '<br>SS: ' + ssArr[iss].name,
                                details: fSS[iss]
                            });
                        }
                    } // End Loop sui filtri;
                    log.debug({
                        title: "addFiltersNew(fSS):",
                        details: addFiltersNew(fSS)
                    });
                    resData.push(ssModule.ssResults(ssArr[iss].name, addFiltersNew(fSS)));

                    // Esporto la funzione che esegue le operazioni sui campi fuori dalla libreria, perchè può essere complicata a pieacere.
                    // Diversamente i filtri devono essere suddivisi sulle diverse SS.
                    // Per adesso la disattivo per vedere come si comporta solo con i filtri:
                    // resData.push(getOperationsToData(filters, params['custpage_asof_generate_excel'], ssArr[iss].name));
                    /*
                                        log.debug({
                                            title: "resData[" + iss + ']',
                                            details: resData[iss]
                                        });
                    */
                } else {
                    resData.push(ssModule.ssResults(ssArr[iss].name, []));
                }
            } // End Loop sulle search



            // Devo rimuovere alcuni elementi dell'array in base a ciò che voglio rappresentato nel report
            // myArray.splice(1, n); // Elimino n elementi a partire dall'indice indicato
            /* Per ora elimino le rappresentazioni con le somme. Ma NON CANCELLARE QUESTA PARTE!!!!!
            for (i = 0; i < resData2.length; i++) {
                for (j = 0; j < resData2[i].length; j++) {
                    if (tipoReport === 'totale') {
                        if (resData2[i][j].label === 'Importo Ordinato') {
                            var scarti = resData2[i].splice(j, 8);
                        }
                    } else if (tipoReport === 'dettaglio') {
                        if (resData2[i][j].label === 'Ricavi Totali') {
                            var scarti = resData2[i].splice(j, 2);
                        }
                    }
                }
            }
            log.debug({
                title: "Scarti:",
                details: scarti
            });
            
            log.debug({
                title: "resData2 - scremato",
                details: resData2
            });
            */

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
            /*
            var field = form.addField({
                id: 'custpage_text',
                type: serverWidget.FieldType.TEXT,
                label: 'Text',
                container: 'custpage_filters'
            }).defaultValue = "campo di test per verificare l'interazione tra SL e CL";
            */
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
            /*
                        var res_SS2 = ssModule.ssResults(ss2, []);
                        log.debug({
                            title: "res_SS2",
                            details: res_SS2
                        });
            */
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
                for (var iss = 0; iss < ssArr.length; iss++) {
                    // Se ottengo dei dati dalla mia SS, allora creo il template
                    if (resData[iss][0]) {
                        log.debug({
                            title: "resData[" + iss + "] non è vuoto",
                            details: resData[iss]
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
                                urls: urls,
                                dataType: dataType,
                                values: resData[iss]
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
                        log.debug({
                            title: 'data[iss]:',
                            details: data[iss]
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
                            title: "resData2 è vuoto. Non genero il report"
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
            creaSubtub(form, renderedReport, ssArr);
            // Campo fittizio HIDDEN che serve per abilitare il report in excel: 
            // se viene settato a T il report viene abilitato, altrimenti no. 
            form.addField({
                id: 'custpage_asof_generate_excel',
                type: serverWidget.FieldType.CHECKBOX,
                label: "abilito report excel"
            }).updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN }).defaultValue = 'F';

            form.addSubmitButton({
                label: 'Invoice Not Approved'
            });
            form.addButton({
                label: 'Excel',
                id: 'custpage_generate_excel_button',
                functionName: 'generateExcel'
            });
            form.addButton({
                label: 'Approve Invoices',
                id: 'custpage_approved_invoices_button',
                functionName: 'statusApproved'
            });

            var today = new Date();

            // Distinzione tra caricamento della pagina e creazione dell'excel, basato sul campo fittizio
            if (params['custpage_asof_generate_excel'] === 'T') {
                log.debug({
                    title: "Creazione pagina:",
                    details: "REPORT EXCEL"
                });
                log.debug({
                    title: "Dati nel report Excel:",
                    details: renderedReport
                });
                scriptContext.response.writeFile({
                    file: generateExcel(renderedReport, getAgingDateFormats(today).sysDateStr, nomeExcel)
                });
            } else {
                log.debug({
                    title: "Creazione pagina:",
                    details: "PAGINA HTML"
                });
                scriptContext.response.writePage(form);
            }

            // scriptContext.response.writePage(form);

            // Richiamo Il client Script associato: SOLO CON IL GET
            // form.clientScriptModulePath = './../CS/my_cs_manage_page.js';
            //} // FINE GET

        }

        return {
            onRequest: onRequest
        };
    });
