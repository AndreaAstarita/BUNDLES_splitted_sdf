/* eslint-disable no-restricted-syntax */
/* eslint-disable eqeqeq */
/* eslint-disable guard-for-in */
/* eslint-disable no-lonely-if */
/* eslint-disable camelcase */
/* eslint-disable no-loop-func */
/* eslint-disable block-scoped-var */
/* eslint-disable brace-style */
/* eslint-disable no-redeclare */
/**
 * @NApiVersion 2.x
 * @NScriptType Restlet
 * @NModuleScope SameAccount
 */
define(['N/log', 'N/record', 'N/query','N/search', 'N/file', 'N/runtime'],
/**
 * @param {log} log
 * @param {record} record
 */

    function(log, record, query, search, file, runtime) {

        /*
       class Rectangle {
            constructor(height, width) {
                this.height = height;
                this.width = width;
            }
            // Method
            calcArea() {
                return this.height * this.width;
            }
        }
        */
    
    // Funzione che estrae l'internal ID a partire dall'external ID
        function cercaID(extID) {
            var sql = 'SELECT '
            + '  s.id' // ATTENZIONE: SE SCRIVO internalid non lo prende perch� non � una saved search. ignoro il motivo.
            + ' FROM '
            + '  customer as s'
            + ' WHERE '
            + "  s.externalid = '" + extID + "'";

            var results = query.runSuiteQL({
                query: sql
            });
            var intId = '';
            // Per usare una query bisogna usare la funzione iterator()
            results.iterator().each(function(row) {
                intId = row.value.getValue(0);
                log.debug('InternalId corrispondente: ' + row.value.getValue(0));
                return true;
            });
            return intId;
        }

        function EuropeoAnglosassone(dataSearch){
            log.debug('dataSearch: ' + dataSearch);
            var cmdArray = dataSearch.split("/");
            for (var i = 0; i < cmdArray.length; i++){
                  msgText = cmdArray[i];
            }
            newDate= String(cmdArray[1]+'/'+cmdArray[0]+'/'+cmdArray[2]);
            log.debug('newDate: ' + newDate);
            
            return newDate;
        }

        function searchIntID(recType, extId){
            var customerSearchObj = search.create({
                type: recType,
                filters:
                [
                   ["externalidstring","is",extId]
                ],
                columns:
                [
                   search.createColumn({name: "internalid", label: "Internal ID"})
                ]
             });
             var internalId = '';
             var searchResultCount = customerSearchObj.runPaged().count;
             log.debug("customerSearchObj result count",searchResultCount);
             customerSearchObj.run().each(function(result){
                internalId = result.getValue({ name: 'internalid' });
                // .run().each has a limit of 4,000 results
                return true;
             });
            return internalId;
        }
        


        // Funzione che assegna i campi in base alla tipologia:
        function testi_liste_date(K, F, rec, typesObj) {
            // Simple Field:
            if (typesObj.select.indexOf(K) === -1 && typesObj.date.indexOf(K) === -1) {
                rec.setValue({ fieldId: K, value: F });
                log.debug({
                    title: K,
                    details: rec.getValue({ fieldId: K })
                });
            } else if (typesObj.select.indexOf(K) !== -1) {
                rec.setValue({ fieldId: K, value: F.internalId });
                // ECCEZIONE VIENE FATTA PER IL CAMREC DATA: ad esso deve essere associata la funzione data
            } else if (typesObj.date.indexOf(K) !== -1 && F !=='') {
                rec.setValue({ fieldId: K, value: new Date(EuropeoAnglosassone(F)) });
                log.debug({
                    title: 'Data inserita nel sistema: ',
                    details: rec.getValue({ fieldId: K })
                });
            }
        }
        function testi_liste_date_sub(list, K, F, rec, typesObj) {
            if (typesObj.select.indexOf(K) === -1 && typesObj.date.indexOf(K) === -1) {
                rec.setValue({ sublistId: list, fieldId: K, value: F });
                log.debug({
                    title: K,
                    details: rec.getValue({ fieldId: K })
                });
            } else if (typesObj.select.indexOf(K) !== -1) {
                rec.setValue({ sublistId: list, fieldId: K, value: F.internalId });
                // ECCEZIONE VIENE FATTA PER IL CAMREC DATA: ad esso deve essere associata la funzione data
            } else if (typesObj.date.indexOf(K) !== -1 && F !=='') {
                rec.setValue({ sublistId: list, fieldId: K, value: new Date(EuropeoAnglosassone(F)) });
                log.debug({
                    title: 'Data inserita nel sistema: ',
                    details: rec.getValue({ fieldId: K })
                });
            }
        }

        function getFieldTypes(allFields, record, fieldObj) {
            var fieldDate=new Array();
            var fieldString=new Array();
            var fieldSelect=new Array();             
            // var fieldNumber=[]; // rate => is the type of number

            for (var index = 0; index < allFields.length; index++) {
                if(record.getField(allFields[index]) !== null){
                    var t= record.getField(allFields[index]).type;
                    if(t === 'date'){ 
                        fieldDate.push(allFields[index]);
                    }
                    if(t === 'select'){   
                        fieldSelect.push(allFields[index]);
                    }
                    if(t === 'text'){
                        fieldString.push(allFields[index]);
                    }
                }
            }
            fieldObj.date = fieldDate;
            fieldObj.select = fieldSelect;
            fieldObj.string = fieldString;
            return fieldObj;
        } 

        // Funzione di creazione dei record:
        function CreateNetSuiteRecord(requestBody, recty) {
            log.debug('Post body', requestBody);
            try {
            // Cerca l'External ID: e restituisce l'Internal ID
                var Int_ID = searchIntID(recty, requestBody.externalid);
                
                // SONO IN CREAZIONE:
                if (Int_ID === '') {
                    var REC = record.create({
                        type: recty,
                        isDynamic: true
                    });
                }
                // SONO IN UPDATE:
                else {
                    var REC = record.load({
                        type: recty,
                        id: Int_ID,
                        isDynamic: false
                    });
                }
                // GET ALL FIELDS OF RECORD TYPE:
                var fieldNames = REC.getFields();
                // Inizialize field type array:
                /*
                var fieldDate=[];
                var fieldString=[];
                var fieldSelect=[];
                var fieldNumber=[];
                // Fullfill array:
                for (var index = 0; index < fieldNames.length; index++) {
                    if(REC.getField(fieldNames[index]) !== null){
                        var t= REC.getField(fieldNames[index]).type;
                        if(t === 'date'){ 
                            fieldDate.push(fieldNames[index]);
                        }
                        if(t === 'select'){   
                            fieldSelect.push(fieldNames[index]);
                        }
                        if(t === 'text'){
                            fieldString.push(fieldNames[index]);
                        }
                    }
                }
                */
                var fieldObjHead = {
                    date:new Array(),
                    select:new Array(),
                    string:new Array()
                };
                
                fieldObjHead = getFieldTypes(fieldNames, REC, fieldObjHead);

                log.debug({
                    title: 'fieldDate',
                    details: fieldObjHead.date
                });
                log.debug({
                    title: 'fieldString',
                    details: fieldObjHead.string
                });
                log.debug({
                    title: 'fieldSelect',
                    details: fieldObjHead.select
                });

                // var jsonstring = JSON.parse(requestBody);

                for (var key in requestBody) {
                    /*
                    log.debug({
                        title: key,
                        details: requestBody[key]
                    });
                    */
                    // let jsTyp = typeof j[keysbyindex[cKey]]; // 'string', 'object', 'number'
	                // let jsArr = Array.isArray(requestBody[key]); 
                    // LE PARENTESI QUADRE '[' IN UN JSON INDICANO UN SOTTOGRUPREC DI CAMPI E DI CONSEGUENZA DEI CAMPI DI LINEA
                    // QUINDI RECNGO LA CONDIZIONE CHE DIFFERENZIA I CAMPI TESTATA DAI CAMPI DI LINEA
                    //if (JSON.stringify(requestBody[key]).indexOf('[') == -1) {
                      if (Array.isArray(requestBody[key]) !== true) { 
                        // ALL'INTERNO C� UNA CONDIZIONE SULLE PARENTESI GRAFFE '{' CHE INDICANO QUEI CAMPI SOGGETTI A DELLE LISTE,
                        // I QUALI VANNO IDENTIFICATI CON UN INTERNAL_ID
                        testi_liste_date(key, requestBody[key], REC, fieldObjHead);
                    } else {
                        if (Int_ID == '') {
                            REC.selectNewLine({
                                sublistId: key
                            });
                            var lines = requestBody[key];

                            log.debug({
                                title: 'Cominciano gli items'
                            });

                            // Get typeFields in lines:
                            var fieldNamesSublist = REC.getSublistFields({sublistId:key});
                            var fieldObjLines = {
                                date:new Array(),
                                select:new Array(),
                                string:new Array()
                            };
                            
                            fieldObjLines = getFieldTypes(fieldNamesSublist, REC, fieldObjLines);

                            // CICLO SULLE LINEE:
                            lines.forEach(function(item) {
                                // CICLO SUGLI ELEMENTI DELLA SINGOLA LINEA:
                                for (var lineakey in item) {
                                    /*
                                    log.debug({
                                        title: lineakey,
                                        details: item[lineakey]
                                    });
                                    */
                                    // SE NON HO SUBRECORDS:
                                    // if (JSON.stringify(item[lineakey]).indexOf('[') == -1) {
                                        if (Array.isArray(item[lineakey]) !== true) { 
                                        // CONDIZIONE PER I CAMPI DI TIPO LISTA
                                        testi_liste_date_sub(key, lineakey, item[lineakey], REC, fieldObjLines);
                                        // testi_liste_date(lineakey,item[lineakey],REC);
                                    }
                                    // Se invece ho dei subrecords:
                                    else {
                                        var subrecordInvDetail = REC.getCurrentSublistSubrecord({
                                            sublistId: key,
                                            fieldId: lineakey
                                        });
                                        // Get fields Subrecord:
                                        var fieldNamesSubrecord = REC.getFields({fieldId:lineakey});
                                        var fieldObjSubrec = {
                                            date:new Array(),
                                            select:new Array(),
                                            string:new Array()
                                        };
                                        
                                        fieldObjSubrec = getFieldTypes(fieldNamesSubrecord, REC, fieldObjSubrec);
                                        log.debug({
                                            title: 'fieldObjSubrec.date',
                                            details: fieldObjSubrec.date
                                        });
                                        log.debug({
                                            title: 'fieldObjSubrec.string',
                                            details: fieldObjSubrec.string
                                        });
                                        log.debug({
                                            title: 'fieldObjSubrec.select',
                                            details: fieldObjSubrec.select
                                        });

                                        var subLines = item[lineakey];
                                        subLines.forEach(function(subrec) {
                                            for (var subreckey in subrec) {
                                                /*
                                                log.debug({
                                                    title: subreckey,
                                                    details: subrec[subreckey]
                                                });
                                                */
                                                testi_liste_date(subreckey, subrec[subreckey], subrecordInvDetail, fieldObjSubrec);
                                            }
                                        });
                                    }
                                } // FINE CAMPI DEGLI ITEMS

                                REC.commitLine({
                                    sublistId: key
                                });
                            });
                        } // FINE CREAZIONE
                        else {
                            var lines = requestBody[key];
                            log.debug({
                                title: 'Cominciano gli items'
                            });

                            // CICLO SULLE LINEE:
                            lines.forEach(function(item) {
                                // CICLO SUGLI ELEMENTI DELLA SINGOLA LINEA:
                                for (var lineakey in item) {
                                    /*
                                    log.debug({
                                        title: lineakey,
                                        details: item[lineakey]
                                    });
                                    */
                                    // SE NON HO SUBRECORDS:
                                    if (JSON.stringify(item[lineakey]).indexOf('[') == -1) {
                                        // CONDIZIONE PER I CAMPI DI TIPO LISTA
                                        if (JSON.stringify(item[lineakey]).indexOf('{') == -1) {
                                            REC.setSublistValue({
                                                sublistId: key,
                                                fieldId: lineakey,
                                                value: item[lineakey],
                                                line: 0
                                            });
                                        } else {
                                        // eslint-disable-next-line block-scoped-var
                                            REC.setSublistValue({
                                                sublistId: key,
                                                fieldId: lineakey,
                                                value: item[lineakey].internalId,
                                                line: 0
                                            });
                                        }
                                        // eslint-disable-next-line brace-style
                                    }
                                    // Se invece ho dei subrecords:
                                    else {
                                    // eslint-disable-next-line block-scoped-var
                                        var subrecordInvDetail = REC.getSublistSubrecord({
                                            sublistId: key,
                                            fieldId: lineakey,
                                            line: 0
                                        });
                                        var subLines = item[lineakey];
                                        subLines.forEach(function(subrec) {
                                            for (var subreckey in subrec) {
                                                /*
                                                log.debug({
                                                    title: subreckey,
                                                    details: subrec[subreckey]
                                                });
                                                */
                                                testi_liste_date(subreckey, subrec[subreckey], subrecordInvDetail, fieldObjLines);
                                            }
                                        });
                                    }
                                } // FINE CAMPI DEGLI ITEMS
                            });
                        } // FINE MODIFICA LINEA 0
                    } // FINE ITEMS
                } // FINE ASSEGNAZIONE CAMPI

                log.debug('REC: ', REC);
                var id = REC.save({});
                log.debug('record save with id', id);

                return { internalId: id, success: true };
            } catch (e) {
                var errorStack = e.stack;
                log.debug({
                    title: 'ERRORE ESTESO:',
                    details: errorStack
                });
                log.error({
                    title: e.name,
                    details: e.message
                });
                if (!e.message) {
                    var error = e;
                    log.debug('e.message is undefined. Set error to e');
                } else {
                    var error = e.message;
                    log.debug('e.message is defined. Set error to e.message');
                }
                // return { error: error, success: false };
                /* MODIFICA ERRORE: 22/04/2022 */
                return {
                    error: {
                        code: e.name,
                        message: e.message
                    }
                };
            }
        }

        /**
     * Function called upon sending a GET request to the RESTlet.
     *
     * @param {Object} requestParams - Parameters from HTTP request URL; parameters will be passed into function as an Object (for all supported content types)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.1
     */
        function doGet(requestParams) {
        // Sviluppo futuro: il cliente passa un ID e il servizio GET gli restituisce il Json con tutti i dati del record corrispondente
        }

        /**
     * Function called upon sending a PUT request to the RESTlet.
     *
     * @param {string | Object} requestBody - The HTTP request body; request body will be passed into function as a string when request Content-Type is 'text/plain'
     * or parsed into an Object when request Content-Type is 'application/json' (in which case the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
        function doPut(requestBody) {

        }

        /**
     * Function called upon sending a RECST request to the RESTlet.
     *
     * @param {string | Object} requestBody - The HTTP request body; request body will be passed into function as a string when request Content-Type is 'text/plain'
     * or parsed into an Object when request Content-Type is 'application/json' (in which case the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
        function doPost(requestBody) {
            var scriptObj = runtime.getCurrentScript();
            var recType = scriptObj.getParameter({ name: 'custscript_rl_recordtype' });
            log.debug('Script parameter: ' + scriptObj.getParameter({ name: 'custscript_rl_recordtype' }));
            
            var REC = CreateNetSuiteRecord(requestBody, recType);
                if (REC.success) {
                    log.debug('REC: ', REC);
                    return REC;
                }
                log.debug('REC: ', 'Fail');
                return REC;
        }

        /**
     * Function called upon sending a DELETE request to the RESTlet.
     *
     * @param {Object} requestParams - Parameters from HTTP request URL; parameters will be passed into function as an Object (for all supported content types)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
        function doDelete(requestParams) {

        }

        return {
        /* 'get': doGet,
        put: doPut, */
            post: doPost/* ,
        'delete': doDelete */
        };
    });
