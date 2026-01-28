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
define(['N/log', 'N/record', 'N/query','N/search', 'N/file', 'N/runtime','./MODULE_RL_V2'],
/**
 * @param {log} log
 * @param {record} record
 */

    function(log, record, query, search, file, runtime, module_rl) {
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
            var recType = scriptObj.getParameter({ name: 'custscript_recordtype' });
            log.debug('Script parameter recType: ' + scriptObj.getParameter({ name: 'custscript_recordtype' }));
            var recordTypeLineID = scriptObj.getParameter({ name: 'custscript_line_key_field' });
            log.debug('Script parameter recordTypeLineID: ' + scriptObj.getParameter({ name: 'custscript_line_key_field' }));
            var keyfield = scriptObj.getParameter({ name: 'custscript_record_key_field' });
            log.debug('Script parameter keyField: ' + scriptObj.getParameter({ name: 'custscript_record_key_field' }));
            var recordParent = scriptObj.getParameter({ name: 'custscript_parent_record' });
            log.debug('Script parameter recordParent: ' + scriptObj.getParameter({ name: 'custscript_parent_record' }));
            var recordParentKeyField = scriptObj.getParameter({ name: 'custscript_parent_record_key_field' });
            log.debug('Script parameter recordParentKeyField: ' + scriptObj.getParameter({ name: 'custscript_parent_record_key_field' }));
            

            /* 
            ISTRUZIONI MODULO RESTLET:
                insieme di funzioni con lo scopo di standardizzare la creazione e l'update di record a partire da una chiamata restlet
                PARAMETRI: getDataRecord(inputDatas, recordType, recordTypeLineID, keyField)
                    inputDatas: payload in formato JSON inviato dal cliente contenente tutti i dati
                    recordType: il record type sul quale si deve agire
                    recordTypeLineID: campo che identifica univocamente le linee (nel caso siano presenti campi di linea)
                    keyField: campo che identifica univocamente il record (solitamente o l'internalId o l'externalId)
                    recordParent: identifica il record type di origine, nel caso il record type da inserire sia frutto di una trasformazione (REC = record.transform({}) )
                    recordParentKeyField: identifica il campo che collega il record parent al record da inserire, nel caso il record type da inserire sia frutto di una trasformazione
            */
            var recordId = module_rl.getDataRecord(requestBody, recType, recordTypeLineID, keyfield, recordParent, recordParentKeyField);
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
