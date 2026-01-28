/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log', 'N/ui/serverWidget', 'N/encode', 'N/search', 'N/redirect', 'N/url', 'N/file', 'N/https', 'N/translation', 'N/format', 'N/runtime', './../../SAVED_SEARCH/SS_MODULE_V4', './../LIB/underscore_ns', 'N/query',
'./../MODULE_FORM_SQL'],
    /**
     * @param {log} log
     */
    (log, serverWidget, encode, search, redirect, url, file, https, translation, format, runtime, ssModule, _, 
        query, module_form_sql) => {
        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         * @since 2015.2
         */

        // FUNZIONE PRINCIPALE:
        const onRequest = (scriptContext) => {
            // Get Connection Parameters:
            var scriptObj = runtime.getCurrentScript();
            var sqlQuery = scriptObj.getParameter({ name: 'custscript_sql_query_module' });
            var sqlQuery2 = scriptObj.getParameter({ name: 'custscript_sql_query2_module' });
            var sqlQuery3 = scriptObj.getParameter({ name: 'custscript_sql_query3_module' });
            var arrQuery = [sqlQuery, sqlQuery2, sqlQuery3];
            var subTab = scriptObj.getParameter({ name: 'custscript_subtab_module' }).split(',');
            // PArametri da trasformare in Array:
            var campiData = scriptObj.getParameter({ name: 'custscript_campi_data_sql_module' }).split(',');
            var campiNum = scriptObj.getParameter({ name: 'custscript_campi_num_sql_module' }).split(',');
            var campiString = scriptObj.getParameter({ name: 'custscript_campi_string_sql_module' }).split(',');
            // campiLink == > Deve essere passato in formato oggetto
            var campiLink = JSON.parse(scriptObj.getParameter({ name: 'custscript_campi_link_sql_module' }));
            var campiListNoLink = scriptObj.getParameter({ name: 'custscript_campi_list_sql_module' }).split(',');

           // Imposto i filtri che corrispondono ai campi che voglio inserire nella form
            var filtriObj = JSON.parse(scriptObj.getParameter({ name: 'custscript_filtri_sql_module' }));
            var pageTitle = scriptObj.getParameter({ name: 'custscript_pagetitle_sql_module' });
            var csAssociato = scriptObj.getParameter({ name: 'custscript_client_script_module' });
            var templateHtml = scriptObj.getParameter({ name: 'custscript_templatehtml_module' });
            var templateExcel = scriptObj.getParameter({ name: 'custscript_template_excel_module' });

            var params = scriptContext.request.parameters;
            log.debug('params GET:', params);
            log.debug('Oggetto Script:', scriptObj);
            log.debug('arrQuery:', arrQuery);

            var resReport = module_form_sql.creaPaginaDaSql(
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
            );
            if (params['custpage_asof_generate_excel'] === 'T'){
                scriptContext.response.writeFile({
                    file: resReport
                });
            }else{
                scriptContext.response.writePage(resReport);
            }
            

        }

        return {
            onRequest: onRequest
        };
    });
