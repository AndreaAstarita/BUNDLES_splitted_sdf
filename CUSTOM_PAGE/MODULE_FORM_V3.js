/**
* CLASS_RL.js
* @NApiVersion 2.1
*/
define(['N/log', 'N/ui/serverWidget', 'N/encode', 'N/search', 'N/redirect', 'N/url', 'N/file', 'N/https', 'N/translation', 'N/format', 'N/runtime', './LIB/underscore_ns', 'N/query', './../SAVED_SEARCH/SS_MODULE_V5'],
    /**
     * @param {log} log
     */
    (log, serverWidget, encode, search, redirect, url, file, https, translation, format, runtime, _, query, ssModule) => {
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
                    // Check the join conditions and the formula conditions
                    if (fEl.join) {
                        // Handle join conditions
                        filtri.push(
                            search.createFilter({
                                name: fEl.name,
                                operator: fEl.operator,
                                join: fEl.join,
                                values: fEl.values
                            })
                        );
                    } else if (fEl.name === 'formulatext'
                        || fEl.name === 'formulanumeric'
                        || fEl.name === 'formuladate'
                        || fEl.name === 'formulacurrency') {
                        // Handle formula conditions
                        filtri.push(
                            search.createFilter({
                                name: fEl.name,
                                operator: fEl.operator,
                                formula: fEl.formula,
                                values: fEl.values
                            })
                        );
                    } else {
                        filtri.push(
                            search.createFilter({
                                name: fEl.name,
                                operator: fEl.operator,
                                values: fEl.values
                            })
                        );
                    }
                }
                // DEVO AGGIUNGERE I FILTRI CON LE JOIN E CON LE FORMULE!!!!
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

        // Funzione per convertire le Etichette dei filtri in campi custpage da utilizzare nella form
        function formatString(str) {
            return str
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9\s_]/g, '') // remove special chars except underscore
                .replace(/\s+/g, '_'); // replace spaces with underscore
        }


        // Aggiungo i campi: (parametrizzati in base allo stesso parametro)
        function creaMascheraFiltri(form, filtriObj, campiData, campiNum, campiLink, campiListNoLink, campiString) {
            for (let ii = 0; ii < filtriObj.length; ii++) {
                log.debug({
                    title: "N Filtri:<br>campiData:<br>campiNum:<br>campiLink:",
                    details: filtriObj.length + '<br>' + campiData + '<br>' + campiNum + '<br>' + campiLink
                });

                if (campiLink.includes(filtriObj[ii].label)) {
                    log.debug({
                        title: "Filtro Select:",
                        details: filtriObj[ii].label + '<br>' + 'custpage_' + formatString(filtriObj[ii].label)
                    });
                    form.addField({
                        id: 'custpage_' + formatString(filtriObj[ii].label),
                        type: serverWidget.FieldType.SELECT,
                        label: filtriObj[ii].label,
                        source: filtriObj[ii].source,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');

                } else if (campiListNoLink.includes(filtriObj[ii].label)) {
                    log.debug({
                        title: "Filtro Select No Link:",
                        details: filtriObj[ii].label + '<br>' + 'custpage_' + formatString(filtriObj[ii].label)
                    });
                    form.addField({
                        id: 'custpage_' + formatString(filtriObj[ii].label),
                        type: serverWidget.FieldType.SELECT,
                        label: filtriObj[ii].label,
                        source: filtriObj[ii].source,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');

                } else if (campiData.includes(filtriObj[ii].label)) {
                    log.debug({
                        title: "Filtro Date:",
                        details: filtriObj[ii].label + '<br>' + 'custpage_' + formatString(filtriObj[ii].label)
                    });
                    // Date Project:
                    form.addField({
                        id: 'custpage_' + filtriObj[ii].name,
                        type: serverWidget.FieldType.DATE,
                        label: filtriObj[ii].label,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');


                } else if (campiNum.includes(filtriObj[ii].label)) {
                    log.debug({
                        title: "Filtro Number:",
                        details: filtriObj[ii].label + '<br>' + 'custpage_' + formatString(filtriObj[ii].label)
                    });
                    // Date Project:
                    form.addField({
                        id: 'custpage_' + formatString(filtriObj[ii].label),
                        type: serverWidget.FieldType.FLOAT,
                        label: filtriObj[ii].label,
                        container: 'custpage_filters'
                    }).defaultValue = ((filtriObj[ii].values !== null && filtriObj[ii].values !== '') ? filtriObj[ii].values : '');


                } else if (campiString.includes(filtriObj[ii].label)) {
                    log.debug({
                        title: "Filtro String:",
                        details: filtriObj[ii].label + '<br>' + 'custpage_' + formatString(filtriObj[ii].label)
                    });
                    // Date Project:
                    form.addField({
                        id: 'custpage_' + formatString(filtriObj[ii].label),
                        type: serverWidget.FieldType.TEXT,
                        label: filtriObj[ii].label,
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
        function creaPaginaDaSS(
            ssArr,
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
            actionButtons,
            joinFields,
            params
        ) {

            log.debug('params GET:', params);
            log.debug('Oggetto filtro:', filtriObj);
            log.debug('Oggetto filtro[0]:', filtriObj[0]);
            log.debug('Oggetto SS:', ssArr);


            // Creo gli oggetti filtri dai parametri passati:
            const filtriPagina = {};

            // var iiii = 0;
            for (let chiave in params) {
                if (chiave.startsWith("custpage_")) {
                    filtriPagina[chiave] = params[chiave]; // Solo per visualizzare
                    // Assegno il valore al filtro corrispondente:
                    if (filtriObj.find(oI => formatString(oI['label']) === chiave.split('custpage_')[1])) {
                        filtriObj.find(oI => formatString(oI['label']) === chiave.split('custpage_')[1]).values = params[chiave];
                        log.debug('Chiave:<br>param[chiave]:', chiave + '<br>' + params[chiave]);
                    }
                }
            }
            log.debug('filtriPagina:', filtriPagina);
            // Eccezione: un parametro che non sia un filtro: devo considerare anche questa possibilità
            // var tipoReport = params.custpage_details_totals;

            // Modifico la funzione che assegna i risultati della Search, in modo da adattarla a quella in SQL:
            var resData = [];
            for (var iss = 0; iss < ssArr.length; iss++) {
                var fSS = {};
                if (filtriObj.length > 0) {
                    // create a loop for each elements of array ssArr[iss].name
                    ssArr[iss].name.forEach((savedSearchId, i) => {
                        fSS[savedSearchId] = [];
                        for (let ifl = 0; ifl < filtriObj.length; ifl++) {
                            if (filtriObj[ifl].ss === savedSearchId) {
                                log.debug({
                                    title: "filtriObj[" + ifl + "].ss:<br>ssArr[" + iss + "].name[" + i + "]:",
                                    details: filtriObj[ifl].ss + "<br>" + savedSearchId
                                });
                                fSS[savedSearchId].push(filtriObj[ifl]);
                                log.debug({
                                    title: "fSS[" + savedSearchId + "]: " + ifl + '<br>SS: ' + savedSearchId,
                                    details: fSS[ifl]
                                });
                            }
                        } // End Loop sui filtri;
                    });

                    // ---------------------    GESTIONE DELLE JOIN ------------------------- //
                    log.debug('Filters');
                    var joinedResData = [];
                    ssArr[iss].name.forEach((savedSearchId, i) => {
                        log.debug({
                            title: "addFiltersNew(" + fSS[savedSearchId] + "):",
                            details: addFiltersNew(fSS[savedSearchId])
                        });
                        joinedResData.push(ssModule.ssResults(savedSearchId, addFiltersNew(fSS[savedSearchId])));
                    });
                    while (joinedResData.length > 1) {
                        log.debug('sono nel while delle join con filtri: ' + joinedResData.length);
                        // Check if an element in joinFields with subtab = ssArr[iss].subtab exists
                        if (joinFields.some(oI => oI.subtab === ssArr[iss].subtab)) {
                            var joinField = joinFields.find(oI => oI.subtab === ssArr[iss].subtab);
                            // Eseguo la join tra  
                            var joinResData = [];
                            var joinResData = ssModule.getJoin(joinedResData[0], joinedResData[1], joinField.campi, joinField.tipo);
                            // Elimino i primi 2 elementi dell'array e inserisco il risultato della join
                            // Facendo questo ricorsivamente, alla fine ho solo la join finale
                            joinedResData.shift();
                            joinedResData.shift();
                            joinedResData.unshift(joinResData); // Viene messo come prima riga e quindi rispetta la direzione della join
                        }
                    }
                    resData.push(joinedResData[0]);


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
                    log.debug('No Filters');
                    // ---------------------    GESTIONE DELLE JOIN ------------------------- //
                    var joinedResData = [];
                    ssArr[iss].name.forEach((savedSearchId, i) => {
                        log.debug({
                            title: "addFiltersNew(" + fSS[savedSearchId] + "):",
                            details: addFiltersNew(fSS[savedSearchId])
                        });
                        joinedResData.push(ssModule.ssResults(savedSearchId, []));
                    });
                    while (joinedResData.length > 1) {
                        log.debug('sono nel while delle join con filtri: ' + joinedResData.length);
                        // Check if an element in joinFields with subtab = ssArr[iss].subtab exists
                        if (joinFields.some(oI => oI.subtab === ssArr[iss].subtab)) {
                            var joinField = joinFields.find(oI => oI.subtab === ssArr[iss].subtab);
                            // Eseguo la join tra  
                            var joinResData = [];
                            var joinResData = ssModule.getJoin(joinedResData[0], joinedResData[1], joinField.campi, joinField.tipo);
                            // Elimino i primi 2 elementi dell'array e inserisco il risultato della join
                            // Facendo questo ricorsivamente, alla fine ho solo la join finale
                            joinedResData.shift();
                            joinedResData.shift();
                            joinedResData.unshift(joinResData); // Viene messo come prima riga e quindi rispetta la direzione della join
                        }
                    }
                    resData.push(joinedResData[0]); // DEvo usare solo il primo elemento perchè di fatti in questo momento sto usando un array singolo, vale a dire l'array delle join

                    // resData.push(ssModule.ssResults(ssArr[iss].name, []));
                }
            } // End Loop sulle search

            log.debug({
                title: "resData.length:",
                details: resData.length
            });
            log.debug({
                title: "resData[0]:",
                details: resData[0]
                // details: resData[0].length
            });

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
                for (var iss = 0; iss < ssArr.length; iss++) {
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
                        // Verifica che i dati non siano null o undefined
                        if (!data[iss] || !data[iss].values) {
                            log.error('Data Error', 'I dati passati al template sono null o undefined');
                            return;
                        }

                        // Aggiungi log per verificare i dati passati al template
                        log.debug('Data passed to template', JSON.stringify(data[iss]));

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
                            title: "data[iss]:",
                            details: data[iss]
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



            creaMascheraFiltri(form, filtriObj, campiData, campiNum, arrCampiLink, campiListNoLink, campiString); // Popolo la maschera con i filtri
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
                label: 'Visualizza Dati'
            });
            form.addButton({
                label: 'Excel',
                id: 'custpage_generate_excel_button',
                functionName: 'generateExcel'
            });

            for (let ibt = 0; ibt < actionButtons.length; ibt++) {
                form.addButton(actionButtons[ibt]);
                // form.addButton({
                //     label: actionButtons[ibt].label,
                //     id: actionButtons[ibt].id,
                //     functionName: actionButtons[ibt].functionName
                // });
            }


            // form.addButton({
            //     label: 'Esegui operazione sui dati2',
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
            creaPaginaDaSS: creaPaginaDaSS
        };
    });
