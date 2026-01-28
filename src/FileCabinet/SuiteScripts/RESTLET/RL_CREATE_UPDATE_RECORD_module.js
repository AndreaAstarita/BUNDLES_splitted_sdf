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
define(['N/log', 'N/record', 'N/query','N/search', 'N/file', 'N/runtime','./MODULE_RL'],
/**
 * @param {log} log
 * @param {record} record
 */

    function(log, record, query, search, file, runtime, module_rl) {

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
        
        let a= new Rectangle(2,4);
        */
/*
        class ManageFields {
            // Method
            getInputFields(K, F, rec, typesObj) {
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
            insertInputSublistFields(list, K, F, rec, typesObj) {
                if (typesObj.select.indexOf(K) === -1 && typesObj.date.indexOf(K) === -1) {
                    rec.setValue({ sublistId: list, fieldId: K, value: F });
                    log.debug({
                        title: K,
                        details: rec.getValue({ fieldId: K })
                    });
                } else if (typesObj.select.indexOf(K) !== -1) {
                    rec.setValue({ sublistId: list, fieldId: K, value: F.internalId });
                } else if (typesObj.date.indexOf(K) !== -1 && F !=='') {
                    rec.setValue({ sublistId: list, fieldId: K, value: new Date(EuropeoAnglosassone(F)) });
                    log.debug({
                        title: 'Data inserita nel sistema: ',
                        details: rec.getValue({ fieldId: K })
                    });
                }
            }
            updateInputSublistFields(list, K, F, rec, typesObj, nline) {
                if (typesObj.select.indexOf(K) === -1 && typesObj.date.indexOf(K) === -1) {
                    rec.setValue({ sublistId: list, fieldId: K, value: F, line: nline});
                    log.debug({
                        title: K,
                        details: rec.getValue({ fieldId: K })
                    });
                } else if (typesObj.select.indexOf(K) !== -1) {
                    rec.setValue({ sublistId: list, fieldId: K, value: F.internalId , line: nline});
                } else if (typesObj.date.indexOf(K) !== -1 && F !=='') {
                    rec.setValue({ sublistId: list, fieldId: K, value: new Date(EuropeoAnglosassone(F)) , line: nline});
                    log.debug({
                        title: 'Data inserita nel sistema: ',
                        details: rec.getValue({ fieldId: K })
                    });
                }
            }
            getFieldTypes(allFields, record, fieldObj) {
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
            EuropeoAnglosassone(dataSearch){
                log.debug('dataSearch: ' + dataSearch);
                var cmdArray = dataSearch.split("/");
                for (var i = 0; i < cmdArray.length; i++){
                      msgText = cmdArray[i];
                }
                newDate= String(cmdArray[1]+'/'+cmdArray[0]+'/'+cmdArray[2]);
                log.debug('newDate: ' + newDate);
                
                return newDate;
            }
            
        }; // END CLASS MANAGE FIELDS

        class SubmitData{
            constructor(inputDatas, recordType, recordTypeLineID) {
                this.inputDatas = inputDatas;
                this.recordType = recordType;
                this.recordTypeLineID = recordTypeLineID;

            }
            searchIntID(recType, extId){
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
            searchLinesID(recType, intID, lineIdFIeld){
                var invoiceSearchObj = search.create({
                    type: recType,
                    filters:
                    [ 
                       ["mainline","is","F"], 
                       "AND", 
                       ["internalid","anyof",intID]
                    ],
                    columns:
                    [
                       search.createColumn({
                          name: "ordertype",
                          sort: search.Sort.ASC,
                          label: "Order Type"
                       }),
                       search.createColumn({name: "line"}),
                       search.createColumn({name: lineIdFIeld})
                    ]
                 });
                 var lineId = [];
                 var searchResultCount = invoiceSearchObj.runPaged().count;
                 log.debug("invoiceSearchObj result count",searchResultCount);
                 invoiceSearchObj.run().each(function(result){
                    lineId.push(result.getValue({ name: lineIdFIeld }));
                    return true;
                 });
                 return lineId;
            }
            
            // Funzione di salvataggio record:
            getDataRecord(){
                try {
                    var Int_ID = this.searchIntID(this.recordType, this.inputDatas.externalid);
                    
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
                    var fieldObjHead = {
                        date:   new Array(),
                        select: new Array(),
                        string: new Array()
                    };
                    fieldObjHead = this.getFieldTypes(fieldNames, REC, fieldObjHead);
                    // Crea l'oggetto di gestione campi
                    var fieldOperations = new ManageFields()         
                    for (var key in this.inputDatas) {
                        if (Array.isArray(this.inputDatas[key]) !== true) { 
                            fieldOperations.getInputFields(key, this.inputDatas[key], REC, fieldObjHead);
                        } else {
                            // REcord nuovo con nuovi subrecord:
                            if (Int_ID == '') {
                                REC.selectNewLine({
                                    sublistId: key
                                });
                                var lines = this.inputDatas[key];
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
                                fieldObjLines = fieldOperations.getFieldTypes(fieldNamesSublist, REC, fieldObjLines);
                                // CICLO SULLE LINEE:
                                lines.forEach(function(item) {
                                    // CICLO SUGLI ELEMENTI DELLA SINGOLA LINEA:
                                    for (var lineakey in item) {
                                        // SE NON HO SUBRECORDS:
                                        if (Array.isArray(item[lineakey]) !== true) { 
                                            fieldOperations.insertInputSublistFields(key, lineakey, item[lineakey], REC, fieldObjLines);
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
                                            fieldObjSubrec = fieldOperations.getFieldTypes(fieldNamesSubrecord, REC, fieldObjSubrec);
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
                                                    fieldOperations.getInputFields(subreckey, subrec[subreckey], subrecordInvDetail, fieldObjSubrec);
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
                                var lines = this.inputDatas[key];
                                log.debug({
                                    title: 'Cominciano gli items'
                                });
                                // CICLO SULLE LINEE:
                                lines.forEach(function(item) {
                                    // ULTERIORE SUDDIVIDIONE DELLA PROCEDURA IN BASE AL FATTO CHE LA LINEA VENGA CREATA OPPURE AGGIORNATA:
                                    var linesID = searchLinesID(recType, intID, this.recordTypeLineID);
                                    // Se la linea è NUOVA (creazione): quindi l'elemento cercato NON è presente nell'array
                                    var nLine = linesID.indexOf(item[this.recordTypeLineID]);
                                    // CICLO SUGLI ELEMENTI DELLA SINGOLA LINEA:
                                    for (var lineakey in item) {  
                                        // SE NON HO SUBRECORDS:
                                        if (Array.isArray(item[lineakey]) !== true){
                                            if (nLine == -1){
                                                fieldOperations.insertInputSublistFields(key, lineakey, item[lineakey],REC,fieldObjLines);
                                            }
                                            else{
                                                fieldOperations.updateInputSublistFields(key, lineakey, item[lineakey],REC,fieldObjLines, nLine);
                                            }  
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
                                            fieldObjSubrec = fieldOperations.getFieldTypes(fieldNamesSubrecord, REC, fieldObjSubrec);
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
                                                    fieldOperations.getInputFields(subreckey, subrec[subreckey], subrecordInvDetail, fieldObjSubrec);
                                                }
                                            });
                                        }
                                    } // FINE CAMPI LINEA    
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
                    return {
                        error: {
                            code: e.name,
                            message: e.message
                        }
                    };
                } // END CATCH
            } // END FUNCTION
        }; // END CLASS
*/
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
            var recType = scriptObj.getParameter({ name: 'custscript_rl_recordtype_mod' });
            log.debug('Script parameter recType: ' + scriptObj.getParameter({ name: 'custscript_rl_recordtype_mod' }));
            var recordTypeLineID = scriptObj.getParameter({ name: 'custscript_rl_recordtypelineid_mod' });
            log.debug('Script parameter recordTypeLineID: ' + scriptObj.getParameter({ name: 'custscript_rl_recordtypelineid_mod' }));
            var keyfield = scriptObj.getParameter({ name: 'custscript_rl_keyfield_mod' });
            log.debug('Script parameter keyField: ' + scriptObj.getParameter({ name: 'custscript_rl_keyfield_mod' }));
            

            /* 
            ISTRUZIONI MODULO RESTLET:
                insieme di funzioni con lo scopo di standardizzare la creazione e l'update di record a partire da una chiamata restlet
                PARAMETRI: getDataRecord(inputDatas, recordType, recordTypeLineID, keyField)
                    inputDatas: payload in formato JSON inviato dal cliente contenente tutti i dati
                    recordType: il record type sul quale si deve agire
                    recordTypeLineID: campo che identifica univocamente le linee (nel caso siano presenti campi di linea)
                    keyField: campo che identifica univocamente il record (solitamente o l'internalId o l'externalId)
            */
            var recordId = module_rl.getDataRecord(requestBody, recType, recordTypeLineID, keyfield);
            if (recordId.success) {
                log.debug('REC: ', recordId);
                return recordId;
            }
            log.debug('recordId: ', 'Fail');
            return recordId;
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
